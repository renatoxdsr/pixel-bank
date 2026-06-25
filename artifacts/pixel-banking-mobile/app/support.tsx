import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/auth";
import { useColors } from "@/hooks/useColors";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  cached?: boolean;
  piiDetected?: boolean;
}

const QUICK_REPLIES = [
  "How do I check my balance?",
  "How do I make a payment?",
  "Tell me about savings goals",
  "I suspect fraud on my account",
  "What's my credit score?",
  "What account types do you offer?",
];

// ─── Base URL helper (mirrors lib/api.ts) ─────────────────────────────────────
const getBaseUrl = () =>
  process.env.EXPO_PUBLIC_DOMAIN
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
    : "";

// ─── Message bubble ───────────────────────────────────────────────────────────
function MessageBubble({ msg, colors }: { msg: ChatMsg; colors: any }) {
  const isUser = msg.role === "user";
  const showCursor = msg.streaming && msg.content.length > 0;

  return (
    <View style={[styles.row, isUser ? styles.rowRight : styles.rowLeft]}>
      {!isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.navy }]}>
          <Feather name="cpu" size={14} color="#fff" />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? [styles.bubbleUser, { backgroundColor: colors.primary }]
            : [styles.bubbleBot, { backgroundColor: colors.card, borderColor: colors.border }],
          { maxWidth: "78%" },
        ]}
      >
        {msg.streaming && msg.content === "" ? (
          <View style={styles.typingDots}>
            {[0, 1, 2].map(i => (
              <View key={i} style={[styles.dot, { backgroundColor: colors.mutedForeground }]} />
            ))}
          </View>
        ) : (
          <Text
            style={[
              styles.bubbleText,
              { color: isUser ? "#fff" : colors.foreground },
            ]}
          >
            {msg.content}
            {showCursor ? (
              <Text style={{ color: colors.mutedForeground }}>▌</Text>
            ) : null}
          </Text>
        )}
        {!isUser && !msg.streaming && msg.content.length > 0 && (msg.cached || msg.piiDetected) && (
          <View style={styles.tagRow}>
            {msg.cached && (
              <View style={[styles.tag, { backgroundColor: colors.muted }]}>
                <Text style={[styles.tagText, { color: colors.mutedForeground }]}>CACHED</Text>
              </View>
            )}
            {msg.piiDetected && (
              <View style={[styles.tag, { backgroundColor: "#FEF3C7" }]}>
                <Text style={[styles.tagText, { color: "#D97706" }]}>PII REDACTED</Text>
              </View>
            )}
          </View>
        )}
      </View>
      {isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Feather name="user" size={14} color="#fff" />
        </View>
      )}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function SupportScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [mode, setMode] = useState<"gpt" | "rule-based" | null>(null);
  const listRef = useRef<FlatList>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Fetch mode status
  useEffect(() => {
    fetch(`${getBaseUrl()}/api/chat/status`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(r => r.json())
      .then(d => setMode(d.mode))
      .catch(() => setMode("rule-based"));
  }, [token]);

  // Welcome message
  useEffect(() => {
    const greeting = user?.firstName
      ? `Hi ${user.firstName}! 👋 I'm Pixel, your banking assistant. How can I help you today?`
      : "Hi there! 👋 I'm Pixel, your Pixel Banking assistant. How can I help today?";
    setMessages([{ id: "welcome", role: "assistant", content: greeting }]);
  }, [user?.firstName]);

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const send = useCallback(
    async (text: string) => {
      const msg = text.trim();
      if (!msg || streaming) return;
      setInput("");

      const userMsg: ChatMsg = { id: Date.now().toString(), role: "user", content: msg };
      const assistantId = (Date.now() + 1).toString();

      setMessages(prev => [
        ...prev,
        userMsg,
        { id: assistantId, role: "assistant", content: "", streaming: true },
      ]);
      setStreaming(true);
      scrollToBottom();

      abortRef.current = new AbortController();

      try {
        const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
        const res = await fetch(`${getBaseUrl()}/api/chat/stream`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ message: msg, history }),
          signal: abortRef.current.signal,
          // @ts-ignore — React Native fetch streaming
          reactNative: { textStreaming: true },
        });

        if (!res.ok) throw new Error("Stream error");

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No reader");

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
                const snap = fullContent;
                setMessages(prev =>
                  prev.map(m =>
                    m.id === assistantId ? { ...m, content: snap, streaming: true } : m
                  )
                );
                scrollToBottom();
              }
              if (data.correction) {
                fullContent = data.correction;
                const snap = fullContent;
                setMessages(prev =>
                  prev.map(m => (m.id === assistantId ? { ...m, content: snap } : m))
                );
              }
              if (data.done) {
                isCached = data.cached ?? false;
                piiDetected = data.pii_detected ?? false;
              }
            } catch {}
          }
        }

        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: fullContent, streaming: false, cached: isCached, piiDetected }
              : m
          )
        );
        scrollToBottom();
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    "Sorry, I'm having trouble connecting right now. Please call 0800 123 4567 for urgent help.",
                  streaming: false,
                }
              : m
          )
        );
      } finally {
        setStreaming(false);
        scrollToBottom();
      }
    },
    [messages, streaming, token]
  );

  const reset = () => {
    abortRef.current?.abort();
    const greeting = user?.firstName
      ? `Hi ${user.firstName}! 👋 Starting a new conversation — how can I help?`
      : "Hi! Starting a new conversation — how can I help?";
    setMessages([{ id: Date.now().toString(), role: "assistant", content: greeting }]);
    setStreaming(false);
  };

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      backgroundColor: colors.navy,
      paddingTop: insets.top,
      paddingBottom: 12,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    headerBack: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.1)",
    },
    headerAvatarWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    headerInfo: { flex: 1 },
    headerTitle: {
      fontFamily: "Inter_600SemiBold",
      fontSize: 15,
      color: "#fff",
    },
    headerSub: {
      fontFamily: "Inter_400Regular",
      fontSize: 11,
      color: "rgba(255,255,255,0.55)",
      marginTop: 1,
    },
    headerActions: { flexDirection: "row", gap: 8 },
    headerBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.1)",
    },
    list: { flex: 1 },
    listContent: { paddingVertical: 12, paddingHorizontal: 16, gap: 10 },
    quickWrap: { paddingHorizontal: 16, paddingBottom: 8 },
    quickTitle: {
      fontFamily: "Inter_500Medium",
      fontSize: 11,
      color: colors.mutedForeground,
      marginBottom: 6,
    },
    quickScroll: { gap: 6 },
    quickChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      marginRight: 6,
    },
    quickChipText: {
      fontFamily: "Inter_500Medium",
      fontSize: 12,
      color: colors.foreground,
    },
    inputBar: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.card,
      paddingHorizontal: 12,
      paddingTop: 10,
      paddingBottom: insets.bottom + 10,
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
    },
    inputWrap: {
      flex: 1,
      minHeight: 40,
      maxHeight: 100,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 14,
      paddingVertical: 10,
      justifyContent: "center",
    },
    inputText: {
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      color: colors.foreground,
      margin: 0,
      padding: 0,
    },
    sendBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    sendBtnDisabled: { opacity: 0.4 },
    modeBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 4,
      gap: 4,
      backgroundColor: colors.muted,
    },
    modeDot: { width: 5, height: 5, borderRadius: 3 },
    modeText: {
      fontFamily: "Inter_400Regular",
      fontSize: 10,
      color: colors.mutedForeground,
    },
  });

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.headerBack} onPress={() => router.back()}>
          <Feather name="chevron-left" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={s.headerAvatarWrap}>
          <Feather name="cpu" size={18} color="#fff" />
        </View>
        <View style={s.headerInfo}>
          <Text style={s.headerTitle}>Pixel Support</Text>
          <Text style={s.headerSub}>
            {mode === "gpt" ? "⚡ GPT-powered" : "🤖 Smart assistant"} · Online
          </Text>
        </View>
        <View style={s.headerActions}>
          <TouchableOpacity style={s.headerBtn} onPress={reset}>
            <Feather name="refresh-cw" size={14} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Mode bar */}
      <View style={s.modeBar}>
        <View style={[s.modeDot, { backgroundColor: "#22C55E" }]} />
        <Text style={s.modeText}>
          {mode === "gpt" ? "GPT-powered responses" : "Smart rule-based assistant"} · End-to-end encrypted
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          style={s.list}
          contentContainerStyle={s.listContent}
          renderItem={({ item }) => <MessageBubble msg={item} colors={colors} />}
          onContentSizeChange={scrollToBottom}
        />

        {/* Quick replies — show only at start */}
        {messages.length <= 1 && !streaming && (
          <View style={s.quickWrap}>
            <Text style={s.quickTitle}>SUGGESTED QUESTIONS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.quickScroll}>
              {QUICK_REPLIES.map(q => (
                <Pressable key={q} style={s.quickChip} onPress={() => send(q)}>
                  <Text style={s.quickChipText}>{q}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Input bar */}
        <View style={s.inputBar}>
          <View style={s.inputWrap}>
            <TextInput
              style={s.inputText}
              placeholder="Ask a banking question…"
              placeholderTextColor={colors.mutedForeground}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={2000}
              editable={!streaming}
              onSubmitEditing={() => send(input)}
              returnKeyType="send"
              blurOnSubmit={false}
            />
          </View>
          <TouchableOpacity
            style={[s.sendBtn, (!input.trim() || streaming) && s.sendBtnDisabled]}
            onPress={() => send(input)}
            disabled={!input.trim() || streaming}
          >
            {streaming ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather name="send" size={16} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 2 },
  rowRight: { justifyContent: "flex-end" },
  rowLeft: { justifyContent: "flex-start" },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  bubbleUser: { borderBottomRightRadius: 4 },
  bubbleBot: { borderBottomLeftRadius: 4, borderWidth: 1 },
  bubbleText: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  typingDots: { flexDirection: "row", gap: 4, paddingVertical: 3, paddingHorizontal: 2 },
  dot: { width: 7, height: 7, borderRadius: 4, opacity: 0.6 },
  tagRow: { flexDirection: "row", gap: 4, marginTop: 5, flexWrap: "wrap" },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  tagText: { fontFamily: "Inter_600SemiBold", fontSize: 9, letterSpacing: 0.3 },
});
