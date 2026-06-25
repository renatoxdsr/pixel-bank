import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, X, Send, Bot, User, Wifi, WifiOff, Minimize2, RefreshCw } from "lucide-react";
import { useGetMe } from "@workspace/api-client-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  cached?: boolean;
  piiDetected?: boolean;
}

const QUICK_REPLIES = [
  "What's my credit score?",
  "How do I make a payment?",
  "Tell me about savings goals",
  "I suspect fraud on my account",
  "How do I download a statement?",
  "What are your account types?",
];

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3 py-2.5">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: "0.8s" }}
        />
      ))}
    </div>
  );
}

function MarkdownText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex gap-1.5 items-start">
              <span className="mt-1 w-1.5 h-1.5 rounded-full bg-current shrink-0 opacity-60" />
              <span dangerouslySetInnerHTML={{ __html: renderInline(line.replace(/^[-•]\s*/, "")) }} />
            </div>
          );
        }
        if (line.startsWith("🚨") || line.startsWith("📞") || line.startsWith("📧") || line.startsWith("💬")) {
          return <div key={i} dangerouslySetInnerHTML={{ __html: renderInline(line) }} className="mt-1" />;
        }
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <div key={i} dangerouslySetInnerHTML={{ __html: renderInline(line) }} />;
      })}
    </div>
  );
}

function renderInline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code class='bg-black/10 px-1 rounded text-xs font-mono'>$1</code>");
}

export function ChatSupport() {
  const { data: user } = useGetMe();
  const [open, setOpen] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [mode, setMode] = useState<"gpt" | "rule-based" | null>(null);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Fetch chat status on mount
  useEffect(() => {
    const token = localStorage.getItem("pbg_token");
    if (!token) return;
    fetch("/api/chat/status", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setMode(d.mode))
      .catch(() => setMode("rule-based"));
  }, []);

  // Add welcome message when opened for first time
  useEffect(() => {
    if (open && messages.length === 0) {
      const greeting = user?.firstName
        ? `Hi ${user.firstName}! 👋 I'm **Pixel**, your banking assistant. How can I help you today?`
        : "Hi there! 👋 I'm **Pixel**, your Pixel Banking assistant. How can I help you today?";
      setMessages([{
        id: "welcome",
        role: "assistant",
        content: greeting,
      }]);
    }
    if (open) {
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, user?.firstName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = useCallback(async (text: string) => {
    const msg = text.trim();
    if (!msg || streaming) return;
    setInput("");

    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: msg };
    const assistantId = (Date.now() + 1).toString();

    setMessages(prev => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    setStreaming(true);

    const token = localStorage.getItem("pbg_token");
    abortRef.current = new AbortController();

    try {
      const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
      const res = await fetch("/api/chat/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: msg, history }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error("Stream failed");

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";
      let isCached = false;
      let piiDetected = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          try {
            const data = JSON.parse(jsonStr);
            if (data.token !== undefined) {
              fullContent += data.token;
              setMessages(prev => prev.map(m =>
                m.id === assistantId
                  ? { ...m, content: fullContent, streaming: true }
                  : m
              ));
            }
            if (data.correction) {
              fullContent = data.correction;
              setMessages(prev => prev.map(m =>
                m.id === assistantId
                  ? { ...m, content: fullContent }
                  : m
              ));
            }
            if (data.done) {
              isCached = data.cached ?? false;
              piiDetected = data.pii_detected ?? false;
            }
          } catch { /* skip malformed */ }
        }
      }

      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: fullContent, streaming: false, cached: isCached, piiDetected }
          : m
      ));
      if (!open) setUnread(u => u + 1);

    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: "Sorry, I'm having trouble connecting. Please try again or call 0800 123 4567.", streaming: false }
          : m
      ));
    } finally {
      setStreaming(false);
    }
  }, [messages, streaming, open]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); }
  };

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setStreaming(false);
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => { setOpen(o => !o); setMinimised(false); }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#0A1628] text-white shadow-2xl flex items-center justify-center hover:bg-[#1a2f4a] transition-all active:scale-95 md:bottom-8 md:right-8"
        aria-label="Open support chat"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          className={`fixed bottom-24 right-4 md:right-8 z-50 w-[calc(100vw-2rem)] max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col transition-all duration-200 ${minimised ? "h-14" : "h-[520px]"}`}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-[#0A1628] rounded-t-2xl shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#2563EB] flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-white text-sm">Pixel Support</div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                <span className="text-[10px] text-gray-300">
                  {mode === "gpt" ? "GPT-powered" : "Smart assistant"} · Online
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={reset} className="p-1.5 text-gray-400 hover:text-white rounded-lg transition-colors" title="New conversation">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setMinimised(m => !m)} className="p-1.5 text-gray-400 hover:text-white rounded-lg transition-colors">
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setOpen(false)} className="p-1.5 text-gray-400 hover:text-white rounded-lg transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!minimised && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "assistant" && (
                      <div className="w-6 h-6 rounded-full bg-[#0A1628] flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#2563EB] text-white rounded-tr-sm"
                        : "bg-gray-50 text-gray-800 border border-gray-100 rounded-tl-sm"
                    }`}>
                      {msg.role === "assistant" && msg.content === "" && msg.streaming
                        ? <TypingDots />
                        : msg.role === "assistant"
                          ? <MarkdownText text={msg.content} />
                          : <span>{msg.content}</span>
                      }
                      {msg.role === "assistant" && !msg.streaming && msg.content && (
                        <div className="flex items-center gap-1.5 mt-1.5 pt-1 border-t border-gray-100">
                          {msg.cached && (
                            <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-medium">CACHED</span>
                          )}
                          {msg.piiDetected && (
                            <span className="text-[9px] text-amber-500 bg-amber-50 px-1.5 py-0.5 rounded font-medium">PII REDACTED</span>
                          )}
                        </div>
                      )}
                      {msg.streaming && msg.content && (
                        <span className="inline-block w-0.5 h-3.5 bg-gray-500 ml-0.5 animate-pulse align-middle" />
                      )}
                    </div>
                    {msg.role === "user" && (
                      <div className="w-6 h-6 rounded-full bg-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Quick replies */}
              {messages.length <= 1 && !streaming && (
                <div className="px-4 pb-2 flex gap-1.5 flex-wrap">
                  {QUICK_REPLIES.map(q => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-gray-200 text-gray-600 hover:bg-[#0A1628] hover:text-white hover:border-[#0A1628] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="px-3 pb-3 pt-2 border-t border-gray-100 shrink-0">
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl border border-gray-200 px-3 py-2 focus-within:border-[#2563EB] focus-within:bg-white transition-colors">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKey}
                    placeholder="Ask a banking question…"
                    className="flex-1 bg-transparent text-sm outline-none text-gray-800 placeholder-gray-400"
                    disabled={streaming}
                    maxLength={2000}
                  />
                  <button
                    onClick={() => send(input)}
                    disabled={!input.trim() || streaming}
                    className="w-7 h-7 rounded-lg bg-[#2563EB] text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#1d4ed8] transition-colors shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-1.5 px-1">
                  <span className="text-[9px] text-gray-300">
                    {mode === "gpt"
                      ? <><Wifi className="w-2.5 h-2.5 inline mr-0.5 text-green-400" />GPT-powered</>
                      : <><WifiOff className="w-2.5 h-2.5 inline mr-0.5" />Smart mode</>
                    }
                  </span>
                  <span className="text-[9px] text-gray-300">Pixel Bank · Encrypted</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
