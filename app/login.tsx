import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useSignIn } from "@clerk/expo";
import { KExpressLogo } from "@/components/KExpressLogo";
import { useAuth } from "@/context/AuthContext";
import { base44 } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, fetchStatus } = useSignIn();
  const {
    signInWithGoogle,
    signInWithFacebook,
    signInWithToken,
    error: authError,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hidePassword, setHidePassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleEmailContinue = async () => {
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError("Please enter your email address.");
      return;
    }
    if (!password) {
      setLocalError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Try Clerk Email/Password sign-in first
      if (signIn && fetchStatus === "idle") {
        try {
          const { error: clerkErr } = await signIn.password({
            emailAddress: trimmedEmail,
            password,
          });
          if (!clerkErr && signIn.status === "complete") {
            await signIn.finalize();
            router.replace("/(tabs)/account");
            return;
          }
        } catch {
          // Fall back to Base44 email/password
        }
      }

      // 2. Fallback to Base44 Email/Password
      const res = await base44.auth.loginViaEmailPassword(trimmedEmail, password);
      if (res?.access_token) {
        await signInWithToken(res.access_token);
        router.replace("/(tabs)/account");
      } else {
        setLocalError("Sign in failed. Check your email & password or use Google Sign-In.");
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Sign in failed. Check credentials or use Google.";
      setLocalError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGooglePress = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) {
        router.replace("/(tabs)/account");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Google sign-in failed.";
      setLocalError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFacebookPress = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      const ok = await signInWithFacebook();
      if (ok) {
        router.replace("/(tabs)/account");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Facebook sign-in failed.";
      setLocalError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
          </Pressable>
          <KExpressLogo variant="header" />
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.shieldBanner}>
          <Ionicons name="shield-checkmark" size={16} color={COLORS.commitmentGreen} />
          <Text style={styles.shieldText}>Your information is protected</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.welcomeCard}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.welcomeTitle}>Welcome to KCD Express</Text>
              <View style={styles.perkRow}>
                <Ionicons name="cube-outline" size={14} color={COLORS.ink} />
                <Text style={styles.perkText}>Delivery guarantee</Text>
              </View>
              <View style={styles.perkRow}>
                <Ionicons name="refresh-outline" size={14} color={COLORS.ink} />
                <Text style={styles.perkText}>Easy returns & support</Text>
              </View>
            </View>
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>Welcome{"\n"}deals</Text>
            </View>
          </View>

          {displayError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={COLORS.inkLight}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <View style={styles.passwordWrap}>
            <TextInput
              style={[styles.input, { flex: 1, borderWidth: 0 }]}
              placeholder="Password"
              placeholderTextColor={COLORS.inkLight}
              secureTextEntry={hidePassword}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable
              onPress={() => setHidePassword((v) => !v)}
              hitSlop={8}
              style={{ paddingHorizontal: 10 }}
            >
              <Ionicons
                name={hidePassword ? "eye-outline" : "eye-off-outline"}
                size={20}
                color={COLORS.inkMuted}
              />
            </Pressable>
          </View>

          <Pressable
            style={[
              styles.continueBtn,
              email.trim().length > 0 && styles.continueBtnActive,
            ]}
            disabled={submitting}
            onPress={() => void handleEmailContinue()}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.continueBtnText}>Continue</Text>
            )}
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.accountLinks}>
            <Pressable onPress={() => router.push("/password-recovery")}>
              <Text style={styles.accountLinkText}>Forgot password?</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/register")}>
              <Text style={styles.accountLinkText}>Create account</Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.providerBtn}
            disabled={submitting}
            onPress={() => void handleGooglePress()}
          >
            <View style={styles.googleIconWrap}>
              <Text style={styles.googleG}>G</Text>
            </View>
            <Text style={styles.providerText}>Continue with Google</Text>
          </Pressable>

          <Pressable
            style={styles.providerBtn}
            disabled={submitting}
            onPress={() => void handleFacebookPress()}
            accessibilityRole="button"
          >
            <Ionicons name="logo-facebook" size={20} color="#1877F2" />
            <Text style={styles.providerText}>Continue with Facebook</Text>
          </Pressable>

          <Text style={styles.locationText}>Location: Sri Lanka (LKR)</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  shieldBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.commitmentBg,
    paddingVertical: 7,
  },
  shieldText: { fontSize: 12.5, color: COLORS.ink, fontWeight: "500" },
  content: { padding: 20, gap: 14 },
  accountLinks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  accountLinkText: { color: COLORS.brandRed, fontSize: 13.5, fontWeight: "700" },
  welcomeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.brandPinkBg,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  welcomeTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  perkRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  perkText: { fontSize: 12.5, color: COLORS.inkMuted, fontWeight: "500" },
  promoBadge: {
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    transform: [{ rotate: "-5deg" }],
  },
  promoBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
  },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  errorText: { color: "#B91C1C", fontSize: 13 },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: COLORS.ink,
    backgroundColor: COLORS.surface,
  },
  continueBtn: {
    backgroundColor: "#D1D5DB",
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  continueBtnActive: {
    backgroundColor: COLORS.brandRed,
  },
  continueBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 4 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { fontSize: 13, color: COLORS.inkSubtle, fontWeight: "500" },
  providerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 18,
    gap: 10,
    backgroundColor: COLORS.surface,
  },
  googleIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  googleG: { fontSize: 14, fontWeight: "900", color: "#EA4335" },
  providerText: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  locationText: {
    marginTop: 18,
    textAlign: "center",
    fontSize: 13,
    color: COLORS.inkSubtle,
  },
});
