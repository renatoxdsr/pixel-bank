import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCreditScore } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

const BAND_COLORS: Record<string, string> = {
  excellent: "#22C55E", good: "#3B82F6", fair: "#F59E0B", poor: "#F97316", very_poor: "#EF4444",
};
const BAND_LABELS: Record<string, string> = {
  excellent: "Excellent", good: "Good", fair: "Fair", poor: "Poor", very_poor: "Very Poor",
};

export default function CreditScoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: report } = useCreditScore();
  const webTopPad = Platform.OS === "web" ? 67 : 0;
  const bandColor = BAND_COLORS[report?.band ?? "fair"] ?? colors.primary;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + webTopPad + 8, paddingHorizontal: 20, paddingBottom: 16, flexDirection: "row", alignItems: "center", gap: 12 },
    headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    hero: { alignItems: "center", paddingVertical: 32, backgroundColor: colors.navy, marginHorizontal: 20, borderRadius: 20, marginBottom: 20 },
    scoreNum: { fontSize: 64, fontFamily: "Inter_700Bold", letterSpacing: -2, marginBottom: 4 },
    scoreBand: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
    scoreMax: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)" },
    progressOuter: { width: "80%", height: 8, backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 4, marginTop: 16 },
    progressInner: { height: 8, borderRadius: 4 },
    section: { paddingHorizontal: 20, marginBottom: 20 },
    sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 12 },
    factorCard: { backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
    factorTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    factorName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    factorStatus: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
    factorBar: { height: 6, backgroundColor: colors.muted, borderRadius: 3, marginBottom: 6 },
    factorFill: { height: 6, borderRadius: 3 },
    factorScoreRow: { flexDirection: "row", justifyContent: "space-between" },
    factorScore: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    factorTip: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 6, lineHeight: 16 },
    historyRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
    historyBar: { flex: 1, alignItems: "center" },
    historyFill: { width: "100%", borderRadius: 4, backgroundColor: colors.primary, marginBottom: 4 },
    historyLabel: { fontSize: 10, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center" },
    historyVal: { fontSize: 9, fontFamily: "Inter_500Medium", color: colors.primary, textAlign: "center", marginBottom: 2 },
  });

  const FACTOR_STATUS_COLORS: Record<string, string> = { good: "#22C55E", fair: "#F59E0B", poor: "#EF4444" };

  return (
    <ScrollView style={s.root} contentInsetAdjustmentBehavior="automatic">
      <View style={s.header}>
        <Pressable onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Credit Score</Text>
      </View>

      {report && (
        <>
          <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
            <View style={s.hero}>
              <Text style={[s.scoreNum, { color: bandColor }]}>{report.score}</Text>
              <Text style={[s.scoreBand, { color: bandColor }]}>{BAND_LABELS[report.band]}</Text>
              <Text style={s.scoreMax}>out of 999 (Experian scale)</Text>
              <View style={s.progressOuter}>
                <View style={[s.progressInner, { width: `${(report.score / 999) * 100}%` as any, backgroundColor: bandColor }]} />
              </View>
            </View>
          </View>

          <View style={s.section}>
            <Text style={s.sectionTitle}>Score history</Text>
            <View style={[s.historyRow, { height: 80 }]}>
              {report.history.map((h, i) => {
                const pct = h.score / 999;
                return (
                  <View key={i} style={s.historyBar}>
                    <Text style={s.historyVal}>{h.score}</Text>
                    <View style={[s.historyFill, { height: Math.max(pct * 56, 8) }]} />
                    <Text style={s.historyLabel}>{h.month}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={s.section}>
            <Text style={s.sectionTitle}>Score factors</Text>
            {report.factors.map(f => {
              const pct = f.maxScore > 0 ? f.score / f.maxScore : 0;
              const fc = FACTOR_STATUS_COLORS[f.status] ?? colors.primary;
              return (
                <View key={f.factor} style={s.factorCard}>
                  <View style={s.factorTop}>
                    <Text style={s.factorName}>{f.factor}</Text>
                    <Text style={[s.factorStatus, { color: fc }]}>{f.status}</Text>
                  </View>
                  <View style={s.factorBar}>
                    <View style={[s.factorFill, { width: `${pct * 100}%` as any, backgroundColor: fc }]} />
                  </View>
                  <View style={s.factorScoreRow}>
                    <Text style={s.factorScore}>{f.score} / {f.maxScore} pts</Text>
                  </View>
                  <Text style={s.factorTip}>{f.tip}</Text>
                </View>
              );
            })}
          </View>
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}
