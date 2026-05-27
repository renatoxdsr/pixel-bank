import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccountTransactions, useAccounts } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const CAT_ICONS: Record<string, string> = {
  salary: "briefcase", shopping: "shopping-bag", food: "coffee",
  transport: "navigation", entertainment: "tv", utilities: "zap",
  healthcare: "heart", savings: "target", other: "circle",
};

export default function AccountDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const accountId = parseInt(id ?? "0", 10);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: accounts } = useAccounts();
  const { data: txns, isLoading } = useAccountTransactions(accountId);
  const account = accounts?.find(a => a.id === accountId);
  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      backgroundColor: colors.navy, paddingTop: insets.top + webTopPad + 8,
      paddingHorizontal: 20, paddingBottom: 24,
    },
    backRow: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
    backText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.7)", marginLeft: 6 },
    acctType: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.6)", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 },
    balance: { fontSize: 36, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: -0.5, marginBottom: 12 },
    infoRow: { flexDirection: "row", gap: 24 },
    infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginBottom: 2 },
    infoVal: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
    txHeader: { paddingHorizontal: 20, paddingVertical: 14, fontSize: 17, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    txRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    txIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center", marginRight: 12 },
    txName: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground, marginBottom: 2 },
    txDate: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    txStatus: { fontSize: 10, fontFamily: "Inter_500Medium", color: colors.mutedForeground, textTransform: "capitalize" },
    txAmt: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
    empty: { alignItems: "center", justifyContent: "center", padding: 40, gap: 8 },
    emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
  });

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Pressable style={s.backRow} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color="rgba(255,255,255,0.7)" />
          <Text style={s.backText}>Back</Text>
        </Pressable>
        {account && (
          <>
            <Text style={s.acctType}>{account.type === "savings" ? "ISA Savings Account" : "Current Account"}</Text>
            <Text style={s.balance}>{fmt(account.balance)}</Text>
            <View style={s.infoRow}>
              <View>
                <Text style={s.infoLabel}>Account number</Text>
                <Text style={s.infoVal}>{account.accountNumber}</Text>
              </View>
              <View>
                <Text style={s.infoLabel}>Sort code</Text>
                <Text style={s.infoVal}>{account.sortCode}</Text>
              </View>
            </View>
          </>
        )}
      </View>

      <FlatList
        data={txns ?? []}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={<Text style={s.txHeader}>Transactions</Text>}
        ListEmptyComponent={
          !isLoading ? (
            <View style={s.empty}>
              <Feather name="inbox" size={32} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No transactions</Text>
            </View>
          ) : null
        }
        renderItem={({ item: tx }) => (
          <View style={s.txRow}>
            <View style={s.txIcon}>
              <Feather name={(CAT_ICONS[tx.category ?? "other"] ?? "circle") as any} size={16} color={colors.mutedForeground} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.txName} numberOfLines={1}>{tx.description}</Text>
              <Text style={s.txDate}>{fmtDate(tx.createdAt)} · <Text style={s.txStatus}>{tx.status}</Text></Text>
            </View>
            <Text style={[s.txAmt, { color: tx.type === "credit" ? colors.success : colors.foreground }]}>
              {tx.type === "credit" ? "+" : "-"}{fmt(tx.amount)}
            </Text>
          </View>
        )}
        contentInsetAdjustmentBehavior="automatic"
      />
    </View>
  );
}
