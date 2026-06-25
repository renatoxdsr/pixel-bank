import { Feather } from "@expo/vector-icons";
import { router, useSegments } from "expo-router";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/auth";
import { useColors } from "@/hooks/useColors";

/**
 * Persistent floating chat button — renders on top of all authenticated
 * screens except the support screen itself.
 */
export function ChatFAB() {
  const { user } = useAuth();
  const segments = useSegments();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  // Hide when not logged in or already on the support screen
  const isOnSupport = segments.includes("support" as never);
  const isOnAuth = segments.includes("login" as never) || segments.includes("signup" as never);
  const isOnIndex = segments.length === 1 && segments[0] === "index";

  if (!user || isOnSupport || isOnAuth || isOnIndex) return null;

  return (
    <View
      style={[
        styles.container,
        {
          bottom: insets.bottom + 90, // clear the tab bar
          right: 20,
        },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.navy }]}
        onPress={() => router.push("/support")}
        activeOpacity={0.85}
      >
        <Feather name="message-circle" size={22} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    zIndex: 999,
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
});
