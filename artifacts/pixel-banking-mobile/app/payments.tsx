import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import {
  Modal, Platform, Pressable, RefreshControl, ScrollView,
  StyleSheet, Switch, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCreatePaymentReminder, usePaymentReminders } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}
function daysUntil(dateStr: string) {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

const FREQ_LABELS: Record<string, string> = {
  once: "Once", weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", annually: "Annually",
};

export default function PaymentsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: reminders, isLoading, refetch } = usePaymentReminders();
  const createReminder = useCreatePaymentReminder();
  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const [modal, setModal] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [isAuto, setIsAuto] = useState(false);

  const handleCreate = async () => {
    if (!name.trim() || !amount.trim() || !dueDate.trim()) return;
    try {
      await createReminder.mutateAsync({ name: name.trim(), amount: parseFloat(amount), dueDate, frequency, isAutoPayment: isAuto });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModal(false);
      setName(""); setAmount(""); setDueDate(""); setFrequency("monthly"); setIsAuto(false);
    } catch {}
  };

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + webTopPad + 8, paddingHorizontal: 20, paddingBottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
    headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    card: { marginHorizontal: 20, marginBottom: 12, backgroundColor: colors.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
    cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
    cardName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground, flex: 1 },
    cardAmt: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.foreground },
    cardMeta: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
    pill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    pillText: { fontSize: 11, fontFamily: "Inter_500Medium" },
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
    sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: insets.bottom + 24 },
    sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 20 },
    label: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
    input: { backgroundColor: colors.muted, borderRadius: 10, height: 46, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground, marginBottom: 12 },
    freqRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
    freqBtn: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
    freqText: { fontSize: 13, fontFamily: "Inter_500Medium" },
    switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
    switchLabel: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.foreground },
    btn: { backgroundColor: colors.primary, borderRadius: 12, height: 50, alignItems: "center", justifyContent: "center" },
    btnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
    empty: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 80, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
  });

  return (
    <View style={s.root}>
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
          <Text style={s.headerTitle}>Payments</Text>
        </View>
        <Pressable style={s.addBtn} onPress={() => setModal(true)}><Feather name="plus" size={18} color="#FFFFFF" /></Pressable>
      </View>

      <ScrollView refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />} contentInsetAdjustmentBehavior="automatic">
        {!isLoading && (reminders ?? []).length === 0 && (
          <View style={s.empty}>
            <Feather name="calendar" size={40} color={colors.mutedForeground} />
            <Text style={s.emptyText}>No payment reminders</Text>
          </View>
        )}
        {(reminders ?? []).map(r => {
          const days = daysUntil(r.dueDate);
          const urgent = days >= 0 && days <= 3;
          return (
            <View key={r.id} style={s.card}>
              <View style={s.cardTop}>
                <Text style={s.cardName}>{r.name}</Text>
                <Text style={s.cardAmt}>{fmt(r.amount)}</Text>
              </View>
              <View style={s.cardMeta}>
                <View style={[s.pill, { backgroundColor: urgent ? `${colors.destructive}18` : `${colors.primary}15` }]}>
                  <Text style={[s.pillText, { color: urgent ? colors.destructive : colors.primary }]}>
                    {days < 0 ? "Overdue" : days === 0 ? "Due today" : `Due in ${days}d`}
                  </Text>
                </View>
                <View style={[s.pill, { backgroundColor: colors.muted }]}>
                  <Text style={[s.pillText, { color: colors.mutedForeground }]}>{FREQ_LABELS[r.frequency]}</Text>
                </View>
                {r.isAutoPayment && (
                  <View style={[s.pill, { backgroundColor: `${colors.success}18` }]}>
                    <Text style={[s.pillText, { color: colors.success }]}>Auto</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
        <View style={{ height: Platform.OS === "web" ? 84 : 40 }} />
      </ScrollView>

      <Modal visible={modal} animationType="slide" transparent>
        <Pressable style={s.overlay} onPress={() => setModal(false)}>
          <Pressable onPress={() => {}}>
            <View style={s.sheet}>
              <Text style={s.sheetTitle}>New reminder</Text>
              <Text style={s.label}>Name</Text>
              <TextInput style={s.input} value={name} onChangeText={setName} placeholder="e.g. Netflix" placeholderTextColor={colors.mutedForeground} />
              <Text style={s.label}>Amount (£)</Text>
              <TextInput style={s.input} value={amount} onChangeText={setAmount} placeholder="14.99" placeholderTextColor={colors.mutedForeground} keyboardType="numeric" />
              <Text style={s.label}>Due date (YYYY-MM-DD)</Text>
              <TextInput style={s.input} value={dueDate} onChangeText={setDueDate} placeholder="2025-08-01" placeholderTextColor={colors.mutedForeground} />
              <Text style={s.label}>Frequency</Text>
              <View style={s.freqRow}>
                {["once", "weekly", "monthly", "quarterly", "annually"].map(f => (
                  <Pressable key={f} style={[s.freqBtn, { backgroundColor: frequency === f ? colors.primary : colors.muted, borderColor: frequency === f ? colors.primary : colors.border }]} onPress={() => setFrequency(f)}>
                    <Text style={[s.freqText, { color: frequency === f ? "#FFFFFF" : colors.foreground }]}>{FREQ_LABELS[f]}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={s.switchRow}>
                <Text style={s.switchLabel}>Auto-payment</Text>
                <Switch value={isAuto} onValueChange={setIsAuto} trackColor={{ false: colors.muted, true: colors.primary }} />
              </View>
              <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={handleCreate} disabled={createReminder.isPending}>
                <Text style={s.btnText}>{createReminder.isPending ? "Saving…" : "Save reminder"}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
