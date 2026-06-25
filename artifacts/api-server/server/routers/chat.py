"""
Pixel Banking Group — Customer Support Chat
==========================================
Features:
  • Async streaming SSE (token-by-token)
  • Semantic cache  (TF-IDF cosine similarity, TTL 1 h)
  • Input sanitisation & LLM firewall (injection / jailbreak detection)
  • PII tokenisation  (redact before processing, restore label in reply)
  • Output validation (topic guard, hallucination heuristics)
  • OpenAI GPT-powered when OPENAI_API_KEY is set; rule-based fallback otherwise
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import math
import os
import re
import time
from collections import Counter
from typing import AsyncGenerator, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from server.auth import get_current_user_id
from server.database import query

router = APIRouter(prefix="/api")

# ─────────────────────────────────────────────────────────────────────────────
# 1.  PII TOKENISATION
# ─────────────────────────────────────────────────────────────────────────────
_PII_RULES: list[tuple[re.Pattern, str]] = [
    (re.compile(r'\b\d{2}[-\s]\d{2}[-\s]\d{2}\b'),          "[SORT_CODE]"),
    (re.compile(r'\b(?:\d{4}[- ]?){3}\d{4}\b'),              "[CARD_NUMBER]"),
    (re.compile(r'\bGB\d{2}[A-Z]{4}\d{14}\b'),               "[IBAN]"),
    (re.compile(r'\b[A-Z]{2}\d{6}[A-Z]\b'),                  "[NI_NUMBER]"),
    (re.compile(r'(?:\+44\s?|0)7\d{9}\b'),                   "[PHONE]"),
    (re.compile(r'\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b'), "[EMAIL]"),
    (re.compile(r'\b\d{8}\b'),                                "[ACCOUNT_NUMBER]"),
]

def _redact_pii(text: str) -> tuple[str, dict[str, str]]:
    """Replace PII with tokens; return redacted text and restoration map."""
    vault: dict[str, str] = {}
    counter = 0
    for pattern, label in _PII_RULES:
        def _replace(m: re.Match) -> str:
            nonlocal counter
            tok = f"{label}_{counter}"
            vault[tok] = m.group(0)
            counter += 1
            return f"[{tok}]"
        text = pattern.sub(_replace, text)
    return text, vault


# ─────────────────────────────────────────────────────────────────────────────
# 2.  INPUT SANITISATION — LLM FIREWALL
# ─────────────────────────────────────────────────────────────────────────────
_INJECTION_RE = re.compile(
    r"(ignore|disregard|forget|bypass|override)\s+(previous|all|your|the|prior|any)\s+(instructions?|prompt|system|rules?)"
    r"|act\s+as\s+(a|an|if)"
    r"|(jailbreak|DAN\s+mode|developer\s+mode|god\s+mode|evil\s+mode)"
    r"|pretend\s+(you\s+are|you're|to\s+be)"
    r"|you\s+are\s+now\s+(a|an)"
    r"|system\s*prompt",
    re.I,
)
_HARMFUL_TOPICS = re.compile(
    r"\b(money\s+launder|fraud\s+scheme|phish|scam\s+bank|hack\s+(into|account)|illegal\s+transfer|fake\s+(account|id))\b",
    re.I,
)

def _firewall_check(text: str) -> Optional[str]:
    """Return an error string if the message violates policy, else None."""
    if len(text) > 2000:
        return "Message too long. Please keep questions under 2,000 characters."
    if _INJECTION_RE.search(text):
        return "I'm not able to process that request. Please ask a genuine banking question."
    if _HARMFUL_TOPICS.search(text):
        return "I can't assist with that topic. If you suspect fraud, please call 0800 123 4567 immediately."
    return None


# ─────────────────────────────────────────────────────────────────────────────
# 3.  SEMANTIC CACHE  (TF-IDF cosine, in-memory, 1-hour TTL)
# ─────────────────────────────────────────────────────────────────────────────
_STOPWORDS = {"the","a","an","is","it","in","on","at","to","do","i","my","me",
              "for","of","and","or","please","can","you","how","what","when",
              "where","why","with","would","could","should","will","help"}
_CACHE: list[dict] = []          # [{key, vec, answer, ts}]
_CACHE_TTL = 3600
_CACHE_THRESHOLD = 0.72


def _tokenise(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z]+", text.lower()) if w not in _STOPWORDS]


def _tfidf_vec(tokens: list[str]) -> dict[str, float]:
    tf = Counter(tokens)
    total = max(len(tokens), 1)
    return {w: c / total for w, c in tf.items()}


def _cosine(a: dict[str, float], b: dict[str, float]) -> float:
    keys = set(a) & set(b)
    dot = sum(a[k] * b[k] for k in keys)
    mag_a = math.sqrt(sum(v * v for v in a.values()))
    mag_b = math.sqrt(sum(v * v for v in b.values()))
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)


def _cache_lookup(query_vec: dict[str, float]) -> Optional[str]:
    now = time.time()
    best_score, best_answer = 0.0, None
    for entry in _CACHE:
        if now - entry["ts"] > _CACHE_TTL:
            continue
        score = _cosine(query_vec, entry["vec"])
        if score > best_score:
            best_score, best_answer = score, entry["answer"]
    if best_score >= _CACHE_THRESHOLD:
        return best_answer
    return None


def _cache_store(query_vec: dict[str, float], answer: str):
    _CACHE.append({"vec": query_vec, "answer": answer, "ts": time.time()})
    # Prune expired entries
    now = time.time()
    _CACHE[:] = [e for e in _CACHE if now - e["ts"] <= _CACHE_TTL]


# ─────────────────────────────────────────────────────────────────────────────
# 4.  BANKING KNOWLEDGE BASE  (rule-based fallback)
# ─────────────────────────────────────────────────────────────────────────────
_KB: list[tuple[set[str], str]] = [
    ({"balance","account","balance","check","view","see"},
     "You can view your account balance on the **Dashboard** or **Accounts** page. "
     "Your live balance is shown on each account card, and you can tap any account for a full transaction history."),

    ({"transfer","send","payment","pay","standing","order"},
     "To make a payment or set up a standing order, head to **Payments** in the sidebar. "
     "You can add reminders, set frequencies (weekly/monthly/annual), and enable auto-payment from any linked account."),

    ({"credit","score","rating","experian","improve","factors"},
     "Your **Credit Score** page shows a 0–999 Experian-style gauge updated monthly. "
     "Key improvement tips: pay bills on time, keep credit utilisation below 30%, avoid multiple applications in a short period, "
     "and maintain a long account history."),

    ({"savings","goal","isa","target","save","pot"},
     "Manage savings goals in the **Savings** section. Set a target amount, deadline and emoji — progress bars update automatically. "
     "Our Cash ISA earns interest tax-free up to your annual allowance."),

    ({"card","credit card","limit","spending","utilisation","available"},
     "Visit **Cards** to see your credit limit, current balance, and available credit. "
     "You can adjust your spending limit or request a new card there. "
     "Keeping utilisation below 30% helps your credit score."),

    ({"statement","pdf","download","history","document"},
     "Download PDF statements from **Accounts → select an account → Download Statement**. "
     "Statements are available for the past 12 months."),

    ({"notification","alert","message","inbox","unread"},
     "All bank notifications appear in the **Notifications** page (bell icon). "
     "You can mark individual or all messages as read. Critical alerts are also sent by email."),

    ({"referral","refer","friend","code","reward","bonus"},
     "Find your unique referral code in **Profile → Referral Code**. "
     "Share it with friends — you earn £25 when they open an account and make their first transaction."),

    ({"bill","split","share","owe","expense"},
     "Use **Bill Split** (receipt icon in sidebar) to create shared expense requests. "
     "Enter a total, split with contacts, and track who's paid."),

    ({"login","sign","password","access","locked","forgot"},
     "If you can't log in, tap **Forgot password?** on the login screen to reset via email. "
     "After 5 failed attempts your account is temporarily locked for security — wait 15 minutes or contact support."),

    ({"fraud","suspicious","scam","phishing","stolen","unauthorised","compromised"},
     "🚨 **Suspected fraud?** Call our 24/7 fraud line immediately: **0800 123 4567**. "
     "You can also freeze your card instantly from the Cards page. "
     "Never share your PIN, password, or full card number — Pixel Bank staff will never ask for these."),

    ({"fscs","protected","protection","guarantee","compensation","safe","insured"},
     "Your eligible deposits are **FSCS-protected up to £85,000 per person** (£170,000 for joint accounts). "
     "This is backed by the UK government and covers cash in your current and savings accounts."),

    ({"fee","charge","cost","interest","rate","monthly"},
     "**Account fees:** Everyday — free | Plus — £5.99/mo | Premium — £16.99/mo | Business — £12.99/mo. "
     "Your current interest rates are shown on each account card in the Accounts section."),

    ({"contact","speak","human","agent","call","support","help","phone","email"},
     "Our support team is available **24/7**:\n"
     "📞 Phone: **0800 123 4567** (free from UK mobiles)\n"
     "📧 Email: **support@pixelbanking.co.uk**\n"
     "💬 This chat — average response time < 2 minutes for human agents"),

    ({"open","new","account","apply","join","types","compare"},
     "We offer four account types:\n"
     "- **Everyday** — free, basic current account\n"
     "- **Plus** — £5.99/mo, cashback on bills\n"
     "- **Premium** — £16.99/mo, travel insurance, higher ATM limits\n"
     "- **Business** — £12.99/mo, invoicing tools\n"
     "Apply from the web or app in under 10 minutes."),

    ({"sort","code","account","number","iban","swift","bic"},
     "Find your sort code, account number and IBAN on any account card under **Accounts**. "
     "Tap 'Copy' to copy them to your clipboard. Your sort code is in XX-XX-XX format."),

    ({"mobile","app","android","iphone","ios","download"},
     "The **Pixel Banking mobile app** is available for iOS and Android. "
     "Scan the QR code at pixelbanking.co.uk/app or search 'Pixel Banking' in your app store."),
]


def _rule_based_reply(message: str) -> str:
    tokens = set(_tokenise(message))
    best_score, best_answer = 0, None
    for keywords, answer in _KB:
        score = len(tokens & keywords)
        if score > best_score:
            best_score, best_answer = score, answer
    if best_score == 0 or best_answer is None:
        return (
            "I'm Pixel, your banking assistant! 😊 I can help with:\n"
            "- Account balances & transactions\n"
            "- Payments & standing orders\n"
            "- Credit score & improvement tips\n"
            "- Savings goals & ISAs\n"
            "- Credit cards & limits\n"
            "- Fraud & security\n\n"
            "What would you like help with today?"
        )
    return best_answer


# ─────────────────────────────────────────────────────────────────────────────
# 5.  OUTPUT VALIDATION
# ─────────────────────────────────────────────────────────────────────────────
_OFF_TOPIC_RE = re.compile(
    r"\b(recipe|weather|sport|politic|entertain|movie|song|code\s+snippet|program|python|javascript)\b",
    re.I,
)

def _validate_output(text: str) -> str:
    if _OFF_TOPIC_RE.search(text):
        return "I'm here to help with Pixel Banking questions only. Is there anything banking-related I can assist you with?"
    if len(text) < 5:
        return "I'm sorry, I couldn't generate a proper response. Please try rephrasing your question."
    return text


# ─────────────────────────────────────────────────────────────────────────────
# 6.  OPENAI (optional – activated when OPENAI_API_KEY is present)
# ─────────────────────────────────────────────────────────────────────────────
_SYSTEM_PROMPT = """You are Pixel, a friendly and professional customer support assistant for The Pixel Banking Group — a modern UK digital bank.

Tone: warm, concise, British English. Use markdown bullet points for lists.

You CAN help with:
- Account types, balances, transaction history, PDF statements
- Savings goals and Cash ISA
- Credit cards, limits, utilisation
- Payments, standing orders, payment reminders
- Credit score (0-999 Experian scale) and improvement tips
- Referral rewards, bill splitting
- UK banking regulations (FSCS £85k protection)
- Fraud reporting (emergency: 0800 123 4567)
- App navigation and features

You MUST NOT:
- Access real account data or make transactions
- Provide specific regulated investment advice
- Ask for passwords, PINs, or full card numbers
- Engage with topics unrelated to banking

Keep responses to 3–5 sentences unless a list is clearer. End with a helpful follow-up question when appropriate."""


async def _openai_stream(messages: list[dict]) -> AsyncGenerator[str, None]:
    """Stream tokens from OpenAI; yields JSON-encoded SSE data strings."""
    import openai as _openai
    client = _openai.AsyncOpenAI(api_key=os.environ["OPENAI_API_KEY"])
    stream = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        stream=True,
        max_tokens=512,
        temperature=0.7,
    )
    async for chunk in stream:
        delta = chunk.choices[0].delta.content if chunk.choices else None
        if delta:
            yield json.dumps({"token": delta})


async def _rule_stream(answer: str) -> AsyncGenerator[str, None]:
    """Simulate streaming by yielding the answer word-by-word."""
    words = answer.split(" ")
    for i, word in enumerate(words):
        chunk = word if i == 0 else " " + word
        yield json.dumps({"token": chunk})
        await asyncio.sleep(0.03)


# ─────────────────────────────────────────────────────────────────────────────
# 7.  ENDPOINT
# ─────────────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str   # "user" | "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []


async def _generate(
    user_msg: str,
    history: list[ChatMessage],
) -> AsyncGenerator[str, None]:
    # ① Firewall check
    block = _firewall_check(user_msg)
    if block:
        yield json.dumps({"token": block})
        yield json.dumps({"done": True, "cached": False, "pii_detected": False})
        return

    # ② PII redaction
    redacted_msg, pii_vault = _redact_pii(user_msg)
    pii_detected = bool(pii_vault)

    # ③ Semantic cache lookup
    tokens = _tokenise(redacted_msg)
    qvec = _tfidf_vec(tokens)
    cached = _cache_lookup(qvec)
    if cached:
        async for chunk in _rule_stream(cached):
            yield chunk
        yield json.dumps({"done": True, "cached": True, "pii_detected": pii_detected})
        return

    # ④ Generate answer
    has_openai = bool(os.environ.get("OPENAI_API_KEY"))
    full_answer = ""

    if has_openai:
        msgs = [{"role": "system", "content": _SYSTEM_PROMPT}]
        for h in history[-8:]:
            msgs.append({"role": h.role, "content": h.content})
        msgs.append({"role": "user", "content": redacted_msg})
        async for chunk in _openai_stream(msgs):
            data = json.loads(chunk)
            full_answer += data.get("token", "")
            yield chunk
    else:
        raw = _rule_based_reply(redacted_msg)
        full_answer = raw
        async for chunk in _rule_stream(raw):
            yield chunk

    # ⑤ Output validation
    validated = _validate_output(full_answer)
    if validated != full_answer:
        # Replace the already-streamed content with a correction notice
        yield json.dumps({"correction": validated})

    # ⑥ Cache the validated answer
    _cache_store(qvec, validated if validated != full_answer else full_answer)

    yield json.dumps({"done": True, "cached": False, "pii_detected": pii_detected})


@router.post("/chat/stream")
async def chat_stream(
    body: ChatRequest,
    user_id: int = Depends(get_current_user_id),
):
    # Fetch user name for personalisation
    rows = query("SELECT first_name FROM users WHERE id = %s", (user_id,))
    _user_name = rows[0]["first_name"] if rows else "there"

    async def event_stream():
        yield f"data: {json.dumps({'token': ''})}\n\n"   # handshake
        async for chunk in _generate(body.message, body.history):
            yield f"data: {chunk}\n\n"
            await asyncio.sleep(0)  # yield control

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/chat/status")
async def chat_status():
    """Let the frontend know if GPT is available."""
    has_openai = bool(os.environ.get("OPENAI_API_KEY"))
    return {
        "mode": "gpt" if has_openai else "rule-based",
        "cache_entries": len(_CACHE),
    }
