import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMarkAllRead, useNotifications } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

const TYPE_ICONS: Record<string, string> = {
  transaction: "arrow-up-right", balance: "trending-up", security: "shield",
  offer: "gift", system: "info", general: "bell",
};
const TYPE_COLORS: Record<string, string> = {
  transaction: "#3B82F6", balance: "#22C55E", security: "#EF4444",
  offer: "#F59E0B", system: "#8B5CF6", general: "#6B7280",
};

function timeAgo(s: string) {
  const diff = Date.now() - new Date(s).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: notifs, isLoading, refetch } = useNotifications();
  const markAll = useMarkAllRead();
  const webTopPad = Platform.OS === "web" ? 67 : 0;
  const unread = (notifs ?? []).filter(n => !n.isRead).length;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + webTopPad + 8, paddingHorizontal: 20, paddingBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
    headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    markAllBtn: { padding: 6 },
    markAllText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.primary },
    notifRow: { flexDirection: "row", paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
    title: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 2, flex: 1 },
    message: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground, lineHeight: 18 },
    time: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 4 },
    unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary, marginTop: 4 },
    empty: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 100, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
  });

  return (
    <View style={s.root}>
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
          <Text style={s.headerTitle}>Notifications {unread > 0 ? `(${unread})` : ""}</Text>
        </View>
        {unread > 0 && (
          <Pressable style={s.markAllBtn} onPress={() => markAll.mutate(undefined)}>
            <Text style={s.markAllText}>Mark all read</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        contentInsetAdjustmentBehavior="automatic"
      >
        {!isLoading && (notifs ?? []).length === 0 && (
          <View style={s.empty}>
            <Feather name="bell-off" size={40} color={colors.mutedForeground} />
            <Text style={s.emptyText}>No notifications</Text>
          </View>
        )}
        {(notifs ?? []).map(n => {
          const typeColor = TYPE_COLORS[n.type] ?? "#6B7280";
          return (
            <View key={n.id} style={[s.notifRow, !n.isRead && { backgroundColor: `${colors.primary}06` }]}>
              <View style={[s.iconBox, { backgroundColor: `${typeColor}18` }]}>
                <Feather name={(TYPE_ICONS[n.type] ?? "bell") as any} size={18} color={typeColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{n.title}</Text>
                <Text style={s.message}>{n.message}</Text>
                <Text style={s.time}>{timeAgo(n.createdAt)}</Text>
              </View>
              {!n.isRead && <View style={s.unreadDot} />}
            </View>
          );
        })}
        <View style={{ height: Platform.OS === "web" ? 84 : 40 }} />
      </ScrollView>
    </View>
  );
}
