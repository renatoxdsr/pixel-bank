import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/auth";
import { useReferrals } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}

interface MenuItem { icon: string; label: string; sub?: string; route?: string; onPress?: () => void; danger?: boolean; }

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { data: referrals } = useReferrals();
  const webTopPad = Platform.OS === "web" ? 67 : 0;

  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();

  const handleShare = async () => {
    if (!referrals?.referralCode) return;
    await Share.share({ message: `Join Pixel Banking with my code ${referrals.referralCode} and we both get £25! https://pixelbanking.co.uk` });
  };

  const handleLogout = () => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: async () => { await logout(); router.replace("/login"); } },
    ]);
  };

  const menuItems: MenuItem[] = [
    { icon: "bar-chart-2", label: "Credit score", sub: "View your Experian score", route: "/credit-score" },
    { icon: "calendar", label: "Payments", sub: "Reminders & auto-pay", route: "/payments" },
    { icon: "bell", label: "Notifications", sub: "Bank messages", route: "/notifications" },
    { icon: "users", label: "Referrals", sub: referrals ? `${fmt(referrals.totalRewards)} earned` : "Earn £25 per friend", onPress: handleShare },
    { icon: "log-out", label: "Sign out", danger: true, onPress: handleLogout },
  ];

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + webTopPad + 24, paddingHorizontal: 20, paddingBottom: 28, backgroundColor: colors.navy, alignItems: "center" },
    avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 12 },
    avatarText: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
    name: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFFFFF", marginBottom: 4 },
    email: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginBottom: 12 },
    codeBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(37,99,235,0.25)", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: "rgba(37,99,235,0.4)" },
    codeLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)" },
    code: { fontSize: 15, fontFamily: "Inter_700Bold", color: colors.primary, letterSpacing: 1 },
    statsRow: { flexDirection: "row", padding: 20, gap: 12 },
    statBox: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.border },
    statVal: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 2 },
    statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center" },
    section: { paddingHorizontal: 20, marginBottom: 8 },
    sectionTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground, textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 8 },
    menuItem: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
    menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 12 },
    menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
    menuSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 1 },
  });

  return (
    <ScrollView style={s.root} contentInsetAdjustmentBehavior="automatic">
      <View style={s.header}>
        <View style={s.avatar}><Text style={s.avatarText}>{initials}</Text></View>
        <Text style={s.name}>{user?.firstName} {user?.lastName}</Text>
        <Text style={s.email}>{user?.email}</Text>
        {referrals?.referralCode && (
          <Pressable style={s.codeBox} onPress={handleShare}>
            <Text style={s.codeLabel}>Referral code</Text>
            <Text style={s.code}>{referrals.referralCode}</Text>
            <Feather name="share-2" size={14} color={colors.primary} />
          </Pressable>
        )}
      </View>

      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statVal}>{referrals?.referrals?.length ?? 0}</Text>
          <Text style={s.statLabel}>Friends referred</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statVal}>{referrals ? fmt(referrals.totalRewards) : "—"}</Text>
          <Text style={s.statLabel}>Rewards earned</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statVal}>{user ? new Date(user.createdAt).getFullYear() : "—"}</Text>
          <Text style={s.statLabel}>Member since</Text>
        </View>
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>Account</Text>
        {menuItems.map(item => (
          <Pressable
            key={item.label}
            style={({ pressed }) => [s.menuItem, pressed && { opacity: 0.7 }]}
            onPress={async () => {
              await Haptics.selectionAsync();
              if (item.route) router.push(item.route as any);
              else item.onPress?.();
            }}
          >
            <View style={[s.menuIcon, { backgroundColor: item.danger ? `${colors.destructive}15` : `${colors.primary}15` }]}>
              <Feather name={item.icon as any} size={18} color={item.danger ? colors.destructive : colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.menuLabel, { color: item.danger ? colors.destructive : colors.foreground }]}>{item.label}</Text>
              {item.sub && <Text style={s.menuSub}>{item.sub}</Text>}
            </View>
            {!item.danger && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
          </Pressable>
        ))}
      </View>
      <View style={{ height: Platform.OS === "web" ? 84 : 100 }} />
    </ScrollView>
  );
}
