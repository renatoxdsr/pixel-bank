import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCreditCards } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}

function maskCard(num: string) {
  const parts = num.split(" ");
  if (parts.length === 4) return `•••• •••• •••• ${parts[3]}`;
  return `•••• •••• •••• ${num.slice(-4)}`;
}

const STATUS_COLORS: Record<string, string> = {
  active: "#22C55E", pending: "#F59E0B", frozen: "#3B82F6", cancelled: "#EF4444",
};

export default function CardsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: cards, isLoading, refetch } = useCreditCards();
  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + webTopPad + 16, paddingHorizontal: 20, paddingBottom: 16 },
    title: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.foreground, letterSpacing: -0.5 },
    cardWrap: { marginHorizontal: 20, marginBottom: 20 },
    card: {
      borderRadius: 20, padding: 24, marginBottom: 16,
      shadowColor: "#000", shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25, shadowRadius: 16, elevation: 8,
      overflow: "hidden",
    },
    cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 },
    cardBrand: { fontSize: 16, fontFamily: "Inter_700Bold", color: "rgba(255,255,255,0.9)", letterSpacing: 2 },
    statusPill: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
    statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", textTransform: "capitalize" },
    cardNumber: { fontSize: 19, fontFamily: "Inter_500Medium", color: "#FFFFFF", letterSpacing: 3, marginBottom: 24 },
    cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
    cardHolder: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: 1, textTransform: "uppercase" },
    expiry: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginTop: 2 },
    typeTag: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: 2, textTransform: "uppercase" },
    detailBox: { backgroundColor: colors.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border, marginBottom: 4 },
    detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    detailLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    detailVal: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    progressBg: { height: 6, backgroundColor: colors.muted, borderRadius: 3, marginTop: 6, marginBottom: 2 },
    progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
    progressRow: { flexDirection: "row", justifyContent: "space-between" },
    progressLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    emptyBox: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 80, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    emptySubText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
  });

  const CARD_GRADIENTS = ["#0A1628", "#142236", "#1E3A5F", "#2563EB"];

  return (
    <ScrollView
      style={s.root}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={s.header}>
        <Text style={s.title}>Cards</Text>
      </View>

      {!isLoading && (cards ?? []).length === 0 && (
        <View style={s.emptyBox}>
          <Feather name="credit-card" size={40} color={colors.mutedForeground} />
          <Text style={s.emptyText}>No cards yet</Text>
          <Text style={s.emptySubText}>Request a card from your profile</Text>
        </View>
      )}

      {(cards ?? []).map((card, idx) => {
        const utilization = card.creditLimit > 0 ? card.currentBalance / card.creditLimit : 0;
        const bg = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
        return (
          <Pressable
            key={card.id}
            style={s.cardWrap}
            onPress={() => Haptics.selectionAsync()}
          >
            <View style={[s.card, { backgroundColor: bg }]}>
              <View style={s.cardTop}>
                <Text style={s.cardBrand}>PIXEL BANK</Text>
                <View style={[s.statusPill, { backgroundColor: STATUS_COLORS[card.status] ?? "#6B7280" }]}>
                  <Text style={s.statusText}>{card.status}</Text>
                </View>
              </View>
              <Text style={s.cardNumber}>{maskCard(card.cardNumber)}</Text>
              <View style={s.cardBottom}>
                <View>
                  <Text style={s.cardHolder}>{card.cardHolder}</Text>
                  <Text style={s.expiry}>{String(card.expiryMonth).padStart(2, "0")}/{card.expiryYear}</Text>
                </View>
                <Text style={s.typeTag}>{card.cardType}</Text>
              </View>
            </View>

            <View style={s.detailBox}>
              <View style={s.detailRow}>
                <Text style={s.detailLabel}>Credit limit</Text>
                <Text style={s.detailVal}>{fmt(card.creditLimit)}</Text>
              </View>
              <View style={s.detailRow}>
                <Text style={s.detailLabel}>Current balance</Text>
                <Text style={s.detailVal}>{fmt(card.currentBalance)}</Text>
              </View>
              <View style={s.detailRow}>
                <Text style={s.detailLabel}>Available credit</Text>
                <Text style={[s.detailVal, { color: colors.success }]}>{fmt(card.availableCredit)}</Text>
              </View>
              <View style={s.progressBg}>
                <View style={[s.progressFill, { width: `${Math.min(utilization * 100, 100)}%` as any, backgroundColor: utilization > 0.7 ? colors.destructive : colors.primary }]} />
              </View>
              <View style={s.progressRow}>
                <Text style={s.progressLabel}>Utilisation: {Math.round(utilization * 100)}%</Text>
                {utilization > 0.7 && <Text style={[s.progressLabel, { color: colors.destructive }]}>High</Text>}
              </View>
            </View>
          </Pressable>
        );
      })}
      <View style={{ height: Platform.OS === "web" ? 84 : 100 }} />
    </ScrollView>
  );
}
