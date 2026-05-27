import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccounts } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}

export default function AccountsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: accounts, isLoading, refetch } = useAccounts();
  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const ACCOUNT_COLORS: Record<string, string> = {
    current: colors.navy,
    savings: "#1D4ED8",
    isa: "#1E40AF",
  };

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: insets.top + webTopPad + 16, paddingHorizontal: 20,
      paddingBottom: 16, backgroundColor: colors.background,
    },
    title: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.foreground, letterSpacing: -0.5 },
    card: {
      marginHorizontal: 20, marginBottom: 16, borderRadius: 20, padding: 22,
      shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1, shadowRadius: 12, elevation: 4,
    },
    cardTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 },
    cardTypeBadge: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
    cardTypeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", textTransform: "uppercase", letterSpacing: 0.5 },
    statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#22C55E", marginTop: 6 },
    balanceLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginBottom: 4 },
    balance: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: -0.5, marginBottom: 16 },
    infoRow: { flexDirection: "row", gap: 24 },
    infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginBottom: 2 },
    infoVal: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
    viewBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 20, paddingVertical: 10, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 10, gap: 6 },
    viewBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  });

  return (
    <ScrollView
      style={s.root}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={s.header}>
        <Text style={s.title}>Accounts</Text>
      </View>
      {(accounts ?? []).map(acc => (
        <View key={acc.id} style={[s.card, { backgroundColor: ACCOUNT_COLORS[acc.type] ?? colors.navy }]}>
          <View style={s.cardTopRow}>
            <View style={s.cardTypeBadge}>
              <Text style={s.cardTypeText}>{acc.type === "savings" ? "ISA Savings" : acc.type === "isa" ? "Cash ISA" : "Current Account"}</Text>
            </View>
            <View style={s.statusDot} />
          </View>
          <Text style={s.balanceLabel}>Available balance</Text>
          <Text style={s.balance}>{fmt(acc.balance)}</Text>
          <View style={s.infoRow}>
            <View>
              <Text style={s.infoLabel}>Account number</Text>
              <Text style={s.infoVal}>{acc.accountNumber}</Text>
            </View>
            <View>
              <Text style={s.infoLabel}>Sort code</Text>
              <Text style={s.infoVal}>{acc.sortCode}</Text>
            </View>
            {acc.interestRate && (
              <View>
                <Text style={s.infoLabel}>Interest</Text>
                <Text style={s.infoVal}>{acc.interestRate}% AER</Text>
              </View>
            )}
          </View>
          <Pressable style={({ pressed }) => [s.viewBtn, pressed && { opacity: 0.8 }]} onPress={() => router.push(`/account/${acc.id}`)}>
            <Text style={s.viewBtnText}>View transactions</Text>
            <Feather name="arrow-right" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
      ))}
      <View style={{ height: Platform.OS === "web" ? 84 : 100 }} />
    </ScrollView>
  );
}
