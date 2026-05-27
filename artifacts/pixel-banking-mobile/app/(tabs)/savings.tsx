import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  Alert, Modal, Platform, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCreateSavingsGoal, useDeleteSavingsGoal, useSavingsGoals } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}

export default function SavingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: goals, isLoading, refetch } = useSavingsGoals();
  const createGoal = useCreateSavingsGoal();
  const deleteGoal = useDeleteSavingsGoal();
  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const [modalVisible, setModalVisible] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [targetAmt, setTargetAmt] = useState("");
  const [currentAmt, setCurrentAmt] = useState("");
  const [deadline, setDeadline] = useState("");

  const handleCreate = async () => {
    if (!goalName.trim() || !targetAmt.trim()) return;
    try {
      await createGoal.mutateAsync({
        name: goalName.trim(),
        targetAmount: parseFloat(targetAmt),
        currentAmount: parseFloat(currentAmt) || 0,
        deadline: deadline.trim() || undefined,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
      setGoalName(""); setTargetAmt(""); setCurrentAmt(""); setDeadline("");
    } catch {}
  };

  const confirmDelete = (id: number, name: string) => {
    Alert.alert("Delete goal", `Delete "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteGoal.mutate(id) },
    ]);
  };

  const GOAL_COLORS = ["#2563EB", "#7C3AED", "#DC2626", "#D97706", "#059669"];

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + webTopPad + 16, paddingHorizontal: 20, paddingBottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    title: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.foreground, letterSpacing: -0.5 },
    addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    card: { marginHorizontal: 20, marginBottom: 14, backgroundColor: colors.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border },
    cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
    goalName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground, flex: 1 },
    deleteBtn: { padding: 4 },
    amtRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    current: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    target: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    progressBg: { height: 8, backgroundColor: colors.muted, borderRadius: 4, marginBottom: 8 },
    progressFill: { height: 8, borderRadius: 4 },
    progressRow: { flexDirection: "row", justifyContent: "space-between" },
    pct: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
    deadline: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    emptyBox: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 100, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
    sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: insets.bottom + 24 },
    sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 20 },
    label: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
    input: { backgroundColor: colors.muted, borderRadius: 10, height: 46, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground, marginBottom: 12 },
    sheetBtn: { backgroundColor: colors.primary, borderRadius: 12, height: 50, alignItems: "center", justifyContent: "center", marginTop: 4 },
    sheetBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
    cancelBtn: { alignItems: "center", marginTop: 12 },
    cancelText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
  });

  return (
    <View style={s.root}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={s.header}>
          <Text style={s.title}>Savings</Text>
          <Pressable style={s.addBtn} onPress={() => setModalVisible(true)}>
            <Feather name="plus" size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        {!isLoading && (goals ?? []).length === 0 && (
          <View style={s.emptyBox}>
            <Feather name="target" size={40} color={colors.mutedForeground} />
            <Text style={s.emptyText}>No savings goals yet</Text>
          </View>
        )}

        {(goals ?? []).map((goal, idx) => {
          const pct = goal.targetAmount > 0 ? Math.min(goal.currentAmount / goal.targetAmount, 1) : 0;
          const color = GOAL_COLORS[idx % GOAL_COLORS.length];
          return (
            <View key={goal.id} style={s.card}>
              <View style={s.cardTop}>
                <Text style={s.goalName}>{goal.name}</Text>
                <Pressable style={s.deleteBtn} onPress={() => confirmDelete(goal.id, goal.name)}>
                  <Feather name="trash-2" size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
              <View style={s.amtRow}>
                <Text style={s.current}>{fmt(goal.currentAmount)}</Text>
                <Text style={s.target}>of {fmt(goal.targetAmount)}</Text>
              </View>
              <View style={s.progressBg}>
                <View style={[s.progressFill, { width: `${pct * 100}%` as any, backgroundColor: color }]} />
              </View>
              <View style={s.progressRow}>
                <Text style={[s.pct, { color }]}>{Math.round(pct * 100)}% saved</Text>
                {goal.deadline && <Text style={s.deadline}>by {new Date(goal.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</Text>}
              </View>
            </View>
          );
        })}
        <View style={{ height: Platform.OS === "web" ? 84 : 100 }} />
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <Pressable style={s.overlay} onPress={() => setModalVisible(false)}>
          <Pressable onPress={() => {}}>
            <View style={s.sheet}>
              <Text style={s.sheetTitle}>New savings goal</Text>
              <Text style={s.label}>Goal name</Text>
              <TextInput style={s.input} value={goalName} onChangeText={setGoalName} placeholder="e.g. Holiday fund" placeholderTextColor={colors.mutedForeground} />
              <Text style={s.label}>Target amount (£)</Text>
              <TextInput style={s.input} value={targetAmt} onChangeText={setTargetAmt} placeholder="5000" placeholderTextColor={colors.mutedForeground} keyboardType="numeric" />
              <Text style={s.label}>Already saved (£)</Text>
              <TextInput style={s.input} value={currentAmt} onChangeText={setCurrentAmt} placeholder="0" placeholderTextColor={colors.mutedForeground} keyboardType="numeric" />
              <Text style={s.label}>Deadline (YYYY-MM-DD, optional)</Text>
              <TextInput style={s.input} value={deadline} onChangeText={setDeadline} placeholder="2025-12-31" placeholderTextColor={colors.mutedForeground} />
              <Pressable style={({ pressed }) => [s.sheetBtn, pressed && { opacity: 0.85 }]} onPress={handleCreate} disabled={createGoal.isPending}>
                <Text style={s.sheetBtnText}>{createGoal.isPending ? "Creating…" : "Create goal"}</Text>
              </Pressable>
              <Pressable style={s.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={s.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
