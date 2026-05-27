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
import { useSignupMutation } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

export default function SignupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const signupMutation = useSignupMutation();
  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [nationality, setNationality] = useState("");
  const [salary, setSalary] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleNext = () => {
    if (step === 0) {
      if (!firstName.trim() || !lastName.trim() || !email.trim() || !address.trim()) {
        setError("Please fill in all fields."); return;
      }
    }
    setError("");
    setStep(1);
  };

  const handleSignup = async () => {
    if (!nationality.trim() || !password.trim()) {
      setError("Please fill in all fields."); return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters."); return;
    }
    setError("");
    try {
      const result = await signupMutation.mutateAsync({
        firstName: firstName.trim(), lastName: lastName.trim(),
        email: email.trim(), password, address: address.trim(),
        nationality: nationality.trim(), salary: parseFloat(salary) || 0,
      });
      await login(result.token, result.user);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e.message || "Could not create account.");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.navy },
    scroll: { flexGrow: 1 },
    inner: { flex: 1, paddingHorizontal: 28, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 },
    backRow: { flexDirection: "row", alignItems: "center", marginBottom: 32 },
    backText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.7)", marginLeft: 6 },
    stepRow: { flexDirection: "row", marginBottom: 32, gap: 6 },
    stepDot: { flex: 1, height: 3, borderRadius: 2 },
    title: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#FFFFFF", marginBottom: 6, letterSpacing: -0.5 },
    subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginBottom: 28 },
    label: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.7)", marginBottom: 8, letterSpacing: 0.5, textTransform: "uppercase" },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 12,
      borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", marginBottom: 14, paddingHorizontal: 16,
    },
    input: { flex: 1, height: 50, fontSize: 15, fontFamily: "Inter_400Regular", color: "#FFFFFF" },
    iconBtn: { padding: 4 },
    error: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#FCA5A5", marginBottom: 12, textAlign: "center" },
    btn: { backgroundColor: colors.primary, borderRadius: 12, height: 52, alignItems: "center", justifyContent: "center", marginTop: 8 },
    btnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  });

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.inner}>
          <Pressable style={s.backRow} onPress={() => step === 0 ? router.back() : setStep(0)}>
            <Feather name="arrow-left" size={20} color="rgba(255,255,255,0.7)" />
            <Text style={s.backText}>{step === 0 ? "Back" : "Personal details"}</Text>
          </Pressable>

          <View style={s.stepRow}>
            {[0, 1].map(i => (
              <View key={i} style={[s.stepDot, { backgroundColor: i <= step ? colors.primary : "rgba(255,255,255,0.15)" }]} />
            ))}
          </View>

          {step === 0 ? (
            <>
              <Text style={s.title}>Personal details</Text>
              <Text style={s.subtitle}>Step 1 of 2</Text>
              <Text style={s.label}>First name</Text>
              <View style={s.inputRow}><TextInput style={s.input} value={firstName} onChangeText={setFirstName} placeholder="Alex" placeholderTextColor="rgba(255,255,255,0.3)" /></View>
              <Text style={s.label}>Last name</Text>
              <View style={s.inputRow}><TextInput style={s.input} value={lastName} onChangeText={setLastName} placeholder="Morgan" placeholderTextColor="rgba(255,255,255,0.3)" /></View>
              <Text style={s.label}>Email</Text>
              <View style={s.inputRow}><TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="rgba(255,255,255,0.3)" keyboardType="email-address" autoCapitalize="none" /></View>
              <Text style={s.label}>Home address</Text>
              <View style={s.inputRow}><TextInput style={s.input} value={address} onChangeText={setAddress} placeholder="1 Example Street, London" placeholderTextColor="rgba(255,255,255,0.3)" /></View>
              {!!error && <Text style={s.error}>{error}</Text>}
              <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={handleNext}>
                <Text style={s.btnText}>Continue</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={s.title}>Security & details</Text>
              <Text style={s.subtitle}>Step 2 of 2</Text>
              <Text style={s.label}>Nationality</Text>
              <View style={s.inputRow}><TextInput style={s.input} value={nationality} onChangeText={setNationality} placeholder="British" placeholderTextColor="rgba(255,255,255,0.3)" /></View>
              <Text style={s.label}>Annual salary (optional)</Text>
              <View style={s.inputRow}><TextInput style={s.input} value={salary} onChangeText={setSalary} placeholder="45000" placeholderTextColor="rgba(255,255,255,0.3)" keyboardType="numeric" /></View>
              <Text style={s.label}>Password</Text>
              <View style={s.inputRow}>
                <TextInput style={s.input} value={password} onChangeText={setPassword} placeholder="Min. 8 characters" placeholderTextColor="rgba(255,255,255,0.3)" secureTextEntry={!showPassword} autoCapitalize="none" />
                <Pressable style={s.iconBtn} onPress={() => setShowPassword(!showPassword)}>
                  <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="rgba(255,255,255,0.4)" />
                </Pressable>
              </View>
              {!!error && <Text style={s.error}>{error}</Text>}
              <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={handleSignup} disabled={signupMutation.isPending}>
                <Text style={s.btnText}>{signupMutation.isPending ? "Creating account…" : "Create account"}</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
