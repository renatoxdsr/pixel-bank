import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/auth";
import { useLoginMutation } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const loginMutation = useLoginMutation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    setError("");
    try {
      const result = await loginMutation.mutateAsync({ email: email.trim(), password });
      await login(result.token, result.user);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e.message || "Invalid email or password.");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.navy },
    scroll: { flexGrow: 1 },
    inner: {
      flex: 1, paddingHorizontal: 28,
      paddingTop: insets.top + 60,
      paddingBottom: insets.bottom + 40,
    },
    logo: { marginBottom: 8 },
    logoText: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: -0.5 },
    logoSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginBottom: 48 },
    title: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#FFFFFF", marginBottom: 6, letterSpacing: -0.5 },
    subtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginBottom: 36 },
    label: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.7)", marginBottom: 8, letterSpacing: 0.5, textTransform: "uppercase" },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.08)",
      borderRadius: 12, borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
      marginBottom: 16, paddingHorizontal: 16,
    },
    input: { flex: 1, height: 52, fontSize: 15, fontFamily: "Inter_400Regular", color: "#FFFFFF" },
    iconBtn: { padding: 4 },
    error: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#FCA5A5", marginBottom: 16, textAlign: "center" },
    btn: { backgroundColor: colors.primary, borderRadius: 12, height: 52, alignItems: "center", justifyContent: "center", marginTop: 8 },
    btnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
    divider: { flexDirection: "row", alignItems: "center", marginVertical: 28 },
    dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.12)" },
    dividerText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)", marginHorizontal: 12 },
    signupBtn: { borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", borderRadius: 12, height: 52, alignItems: "center", justifyContent: "center" },
    signupText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
    demoBox: { backgroundColor: "rgba(37,99,235,0.2)", borderRadius: 10, padding: 14, marginTop: 24, borderWidth: 1, borderColor: "rgba(37,99,235,0.3)" },
    demoTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.primary, marginBottom: 4 },
    demoText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", lineHeight: 18 },
  });

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.inner}>
          <View style={s.logo}>
            <Text style={s.logoText}>Pixel Banking</Text>
            <Text style={s.logoSub}>The Pixel Banking Group</Text>
          </View>
          <Text style={s.title}>Welcome back</Text>
          <Text style={s.subtitle}>Sign in to your account</Text>

          <Text style={s.label}>Email</Text>
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor="rgba(255,255,255,0.3)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={s.label}>Password</Text>
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor="rgba(255,255,255,0.3)"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <Pressable style={s.iconBtn} onPress={() => setShowPassword(!showPassword)}>
              <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="rgba(255,255,255,0.4)" />
            </Pressable>
          </View>

          {!!error && <Text style={s.error}>{error}</Text>}

          <Pressable
            style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]}
            onPress={handleLogin}
            disabled={loginMutation.isPending}
          >
            <Text style={s.btnText}>{loginMutation.isPending ? "Signing in…" : "Sign in"}</Text>
          </Pressable>

          <View style={s.divider}>
            <View style={s.dividerLine} />
            <Text style={s.dividerText}>or</Text>
            <View style={s.dividerLine} />
          </View>

          <Pressable
            style={({ pressed }) => [s.signupBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.push("/signup")}
          >
            <Text style={s.signupText}>Create an account</Text>
          </Pressable>

          <View style={s.demoBox}>
            <Text style={s.demoTitle}>Demo account</Text>
            <Text style={s.demoText}>demo@pixelbanking.co.uk{"\n"}Password123!</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
