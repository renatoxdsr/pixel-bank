import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/auth";
import { useDashboard, useNotifications } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 }).format(n);
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

const CATEGORY_ICONS: Record<string, string> = {
  salary: "briefcase", shopping: "shopping-bag", food: "coffee", transport: "navigation",
  entertainment: "tv", utilities: "zap", healthcare: "heart", savings: "target", other: "circle",
};

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { data: dash, isLoading, refetch } = useDashboard();
  const { data: notifs } = useNotifications();
  const unreadCount = notifs?.filter(n => !n.isRead).length ?? 0;

  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      backgroundColor: colors.navy, paddingTop: insets.top + webTopPad + 16,
      paddingHorizontal: 20, paddingBottom: 28,
    },
    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
    greeting: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)" },
    name: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#FFFFFF", marginTop: 2 },
    notifBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
    badge: { position: "absolute", top: -2, right: -2, backgroundColor: colors.primary, borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center" },
    badgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
    balanceLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.55)", marginBottom: 4 },
    balanceAmt: { fontSize: 42, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: -1, marginBottom: 20 },
    statsRow: { flexDirection: "row", gap: 12 },
    statBox: { flex: 1, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 12, padding: 12 },
    statLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.5)", marginBottom: 4 },
    statVal: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
    section: { paddingHorizontal: 20, marginTop: 24 },
    sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
    sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    seeAll: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.primary },
    acctCard: {
      backgroundColor: colors.card, borderRadius: 14, padding: 16, marginRight: 12, width: 160,
      borderWidth: 1, borderColor: colors.border,
    },
    acctType: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
    acctBalance: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 2 },
    acctNum: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    quickRow: { flexDirection: "row", gap: 10, marginTop: 0 },
    quickBtn: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.border },
    quickIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: `${colors.primary}18`, alignItems: "center", justifyContent: "center", marginBottom: 6 },
    quickLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.foreground },
    txRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    txIconBox: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center", marginRight: 12 },
    txDesc: { flex: 1 },
    txName: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground, marginBottom: 2 },
    txDate: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    txAmt: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  });

  return (
    <ScrollView
      style={s.root}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={s.header}>
        <View style={s.headerRow}>
          <View>
            <Text style={s.greeting}>Good day,</Text>
            <Text style={s.name}>{user?.firstName} {user?.lastName}</Text>
          </View>
          <Pressable style={s.notifBtn} onPress={() => router.push("/notifications")}>
            <Feather name="bell" size={18} color="#FFFFFF" />
            {unreadCount > 0 && (
              <View style={s.badge}>
                <Text style={s.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
        <Text style={s.balanceLabel}>Total balance</Text>
        <Text style={s.balanceAmt}>{dash ? fmt(dash.totalBalance) : "—"}</Text>
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statLabel}>Income this month</Text>
            <Text style={s.statVal}>{dash ? fmt(dash.monthlyIncome) : "—"}</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statLabel}>Spent this month</Text>
            <Text style={s.statVal}>{dash ? fmt(dash.monthlySpending) : "—"}</Text>
          </View>
        </View>
      </View>

      <View style={s.section}>
        <View style={s.sectionRow}>
          <Text style={s.sectionTitle}>Accounts</Text>
          <Pressable onPress={() => router.push("/(tabs)/accounts")}><Text style={s.seeAll}>See all</Text></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(dash?.accounts ?? []).map(acc => (
            <Pressable key={acc.id} style={s.acctCard} onPress={() => router.push(`/account/${acc.id}`)}>
              <Text style={s.acctType}>{acc.type === "savings" ? "ISA Savings" : "Current"}</Text>
              <Text style={s.acctBalance}>{fmt(acc.balance)}</Text>
              <Text style={s.acctNum}>•••• {acc.accountNumber.slice(-4)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={[s.section, { marginTop: 20 }]}>
        <Text style={[s.sectionTitle, { marginBottom: 14 }]}>Quick actions</Text>
        <View style={s.quickRow}>
          {([
            { icon: "bar-chart-2", label: "Credit Score", route: "/credit-score" },
            { icon: "bell", label: "Payments", route: "/payments" },
            { icon: "users", label: "Referrals", route: "/(tabs)/profile" },
          ] as const).map(item => (
            <Pressable key={item.label} style={({ pressed }) => [s.quickBtn, pressed && { opacity: 0.7 }]} onPress={() => router.push(item.route as any)}>
              <View style={s.quickIcon}><Feather name={item.icon} size={16} color={colors.primary} /></View>
              <Text style={s.quickLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[s.section, { marginBottom: Platform.OS === "web" ? 84 : 100 }]}>
        <View style={s.sectionRow}>
          <Text style={s.sectionTitle}>Recent transactions</Text>
        </View>
        {(dash?.recentTransactions ?? []).slice(0, 8).map(tx => (
          <View key={tx.id} style={s.txRow}>
            <View style={s.txIconBox}>
              <Feather name={(CATEGORY_ICONS[tx.category ?? "other"] ?? "circle") as any} size={16} color={colors.mutedForeground} />
            </View>
            <View style={s.txDesc}>
              <Text style={s.txName} numberOfLines={1}>{tx.description}</Text>
              <Text style={s.txDate}>{fmtDate(tx.createdAt)}</Text>
            </View>
            <Text style={[s.txAmt, { color: tx.type === "credit" ? colors.success : colors.foreground }]}>
              {tx.type === "credit" ? "+" : "-"}{fmt(tx.amount)}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
