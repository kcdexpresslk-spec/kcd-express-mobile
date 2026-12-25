import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSignUp } from "@clerk/expo";
import { useAuth } from "@/context/AuthContext";
import { base44 } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp, fetchStatus } = useSignUp();
  const { signInWithFacebook, error: authError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    setError(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      if (signUp && fetchStatus === "idle") {
        const { error: clerkErr } = await signUp.password({
          emailAddress: normalizedEmail,
          password,
        });
        if (!clerkErr) {
          await signUp.verifications.sendEmailCode();
          router.replace({
            pathname: "/otp-verification",
            params: { email: normalizedEmail, provider: "clerk" },
          });
          return;
        }
      }
      await base44.auth.register({ email: normalizedEmail, password });
      router.replace({ pathname: "/otp-verification", params: { email: normalizedEmail } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration could not be completed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFacebookPress = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const ok = await signInWithFacebook();
      if (ok) {
        router.replace("/");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Facebook sign-up failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error || authError;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>Create account</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.introCard}>
            <Ionicons name="person-add-outline" size={28} color={COLORS.brandRed} />
            <View style={{ flex: 1 }}>
              <Text style={styles.introTitle}>Join KCD Express</Text>
              <Text style={styles.introText}>Create an account with your email and password.</Text>
            </View>
          </View>

          {displayError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor={COLORS.inkLight}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <View style={styles.passwordWrap}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              placeholder="Password"
              placeholderTextColor={COLORS.inkLight}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable
              style={styles.eyeButton}
              onPress={() => setShowPassword((value) => !value)}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={COLORS.inkMuted}
              />
            </Pressable>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Confirm password"
            placeholderTextColor={COLORS.inkLight}
            secureTextEntry={!showPassword}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          <Pressable
            style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
            disabled={submitting}
            onPress={() => void handleRegister()}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Continue</Text>
            )}
          </Pressable>

          <View style={styles.socialDividerRow}>
            <View style={styles.socialDividerLine} />
            <Text style={styles.socialDividerText}>Or continue with</Text>
            <View style={styles.socialDividerLine} />
          </View>

          <Pressable
            style={styles.facebookButton}
            disabled={submitting}
            onPress={() => void handleFacebookPress()}
            accessibilityRole="button"
          >
            <Ionicons name="logo-facebook" size={20} color="#1877F2" />
            <Text style={styles.facebookButtonText}>Continue with Facebook</Text>
          </Pressable>

          <Text style={styles.legalText}>
            By creating an account, you agree to our{" "}
            <Text
              style={styles.legalLink}
              accessibilityRole="link"
              onPress={() => router.push("/legal/terms")}
            >
              Terms & Conditions
            </Text>{" "}
            and{" "}
            <Text
              style={styles.legalLink}
              accessibilityRole="link"
              onPress={() => router.push("/legal/privacy")}
            >
              Privacy Policy
            </Text>
            . Draft policies are pending legal review.
          </Text>

          <Pressable onPress={() => router.replace("/login")}>
            <Text style={styles.signInText}>Already have an account? Sign in</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  content: { width: "100%", maxWidth: 520, alignSelf: "center", padding: 20, gap: 14 },
  introCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.brandPinkBg,
    borderRadius: 12,
    padding: 16,
  },
  introTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  introText: { marginTop: 3, fontSize: 13, color: COLORS.inkMuted },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 8,
    padding: 10,
  },
  errorText: { color: "#991B1B", fontSize: 13 },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 15,
    color: COLORS.ink,
  },
  passwordWrap: { position: "relative" },
  passwordInput: { paddingRight: 48 },
  eyeButton: { position: "absolute", right: 12, top: 16 },
  primaryButton: {
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
  },
  primaryButtonDisabled: { opacity: 0.6 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  socialDividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  socialDividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  socialDividerText: { color: COLORS.inkSubtle, fontSize: 13 },
  facebookButton: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
  },
  facebookButtonText: { color: COLORS.ink, fontSize: 15, fontWeight: "700" },
  legalText: { color: COLORS.inkMuted, fontSize: 12, lineHeight: 18, textAlign: "center" },
  legalLink: { color: COLORS.brandRed, fontWeight: "700" },
  signInText: { color: COLORS.brandRed, textAlign: "center", fontWeight: "700" },
});
