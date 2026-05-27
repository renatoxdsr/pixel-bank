import random
from datetime import datetime
from fastapi import APIRouter, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import CreditScoreReport, CreditScoreFactor, CreditScoreHistoryPoint

router = APIRouter(prefix="/api")


def _band(score: int) -> str:
    if score >= 881: return "excellent"
    if score >= 721: return "good"
    if score >= 561: return "fair"
    if score >= 281: return "poor"
    return "very_poor"


def _factor_status(pct: float) -> str:
    if pct >= 0.7: return "good"
    if pct >= 0.4: return "fair"
    return "poor"


@router.get("/credit-score", response_model=CreditScoreReport)
def get_credit_score(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM credit_scores WHERE user_id = %s", (user_id,))
    if not rows:
        execute(
            "INSERT INTO credit_scores (user_id, score, band, last_updated) VALUES (%s, %s, %s, NOW()) ON CONFLICT (user_id) DO NOTHING",
            (user_id, 650, "fair"),
        )
        rows = query("SELECT * FROM credit_scores WHERE user_id = %s", (user_id,))

    record = rows[0]
    score = record["score"]

    accounts = query("SELECT * FROM accounts WHERE user_id = %s", (user_id,))
    cards = query("SELECT * FROM credit_cards WHERE user_id = %s", (user_id,))

    account_age = 0
    if accounts:
        oldest = min(accounts, key=lambda a: a["created_at"])
        delta = datetime.utcnow() - oldest["created_at"].replace(tzinfo=None)
        account_age = delta.days // 30

    total_limit = sum(float(c["credit_limit"]) for c in cards) or 1
    total_balance = sum(float(c["current_balance"]) for c in cards)
    utilization = total_balance / total_limit

    factors = [
        CreditScoreFactor(
            factor="Payment History",
            score=round(score * 0.35),
            maxScore=round(999 * 0.35),
            status=_factor_status(score / 999),
            tip="Make all payments on time to improve this factor significantly." if score < 700
                else "You have a strong payment history. Keep it up.",
        ),
        CreditScoreFactor(
            factor="Credit Utilisation",
            score=round(score * 0.30 * (1 - min(utilization, 1))),
            maxScore=round(999 * 0.30),
            status="good" if utilization < 0.3 else ("fair" if utilization < 0.6 else "poor"),
            tip="Keep credit utilisation below 30% of your total limit." if utilization >= 0.3
                else "Your credit utilisation is healthy (below 30%).",
        ),
        CreditScoreFactor(
            factor="Account Age",
            score=min(account_age * 5, round(999 * 0.15)),
            maxScore=round(999 * 0.15),
            status="good" if account_age > 24 else ("fair" if account_age > 12 else "poor"),
            tip="Keep your accounts open longer to improve this factor." if account_age <= 24
                else "Your accounts have a solid age history.",
        ),
        CreditScoreFactor(
            factor="Credit Mix",
            score=round(999 * 0.10) if (len(accounts) >= 2 and len(cards) >= 1) else round(999 * 0.05),
            maxScore=round(999 * 0.10),
            status="good" if (len(accounts) >= 2 and len(cards) >= 1) else "fair",
            tip="Having a mix of current accounts, savings, and credit cards demonstrates responsible management.",
        ),
        CreditScoreFactor(
            factor="New Credit Applications",
            score=round(999 * 0.10 * 0.8),
            maxScore=round(999 * 0.10),
            status="fair",
            tip="Avoid making too many credit applications in a short period — each one leaves a mark.",
        ),
    ]

    now = datetime.utcnow()
    history = []
    for i in range(6):
        m = datetime(now.year, now.month, 1)
        offset = (5 - i)
        month_num = m.month - offset
        year = m.year + (month_num - 1) // 12
        month_num = ((month_num - 1) % 12) + 1
        d = datetime(year, month_num, 1)
        variance = random.randint(-10, 10)
        history.append(CreditScoreHistoryPoint(
            month=d.strftime("%b %y"),
            score=max(300, min(999, score - 30 + i * 6 + variance)),
        ))

    return CreditScoreReport(
        score=score, band=_band(score),
        lastUpdated=record["last_updated"],
        factors=factors, history=history,
    )
