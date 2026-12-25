import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSignUp } from "@clerk/expo";
import { base44 } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function OtpVerificationScreen() {
  const router = useRouter();
  const { signUp } = useSignUp();
  const { email, provider } = useLocalSearchParams<{ email?: string; provider?: string }>();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleVerify = async () => {
    if (!email || !/^\d{4,8}$/.test(code)) {
      setError("Enter the OTP code sent to your email.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      if (provider === "clerk" && signUp) {
        const { error: verifyErr } = await signUp.verifications.verifyEmailCode({ code });
        if (verifyErr) {
          setError(verifyErr.message || "Invalid verification code.");
          return;
        }
        if (signUp.status === "complete") {
          await signUp.finalize();
          router.replace("/(tabs)/account");
          return;
        }
      }
      await base44.auth.verifyOtp({ email, otpCode: code });
      router.replace("/login");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setError(null);
    setSubmitting(true);
    try {
      if (provider === "clerk" && signUp) {
        await signUp.verifications.sendEmailCode();
        setMessage("A new verification code has been sent.");
        return;
      }
      await base44.auth.resendOtp(email);
      setMessage("A new OTP code has been sent.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not resend OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Verify email</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.content}>
        <Ionicons name="mail-outline" size={44} color={COLORS.brandRed} />
        <Text style={styles.title}>Enter verification code</Text>
        <Text style={styles.subtitle}>We sent a code to {email || "your email"}.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <TextInput
          style={styles.codeInput}
          value={code}
          onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 8))}
          keyboardType="number-pad"
          placeholder="OTP code"
          placeholderTextColor={COLORS.inkLight}
        />
        <Pressable
          style={styles.primaryButton}
          disabled={submitting}
          onPress={() => void handleVerify()}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryText}>Verify</Text>
          )}
        </Pressable>
        <Pressable disabled={submitting} onPress={() => void handleResend()}>
          <Text style={styles.resendText}>Resend code</Text>
        </Pressable>
      </View>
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
  content: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    alignItems: "center",
    padding: 24,
    gap: 14,
  },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.ink },
  subtitle: { fontSize: 14, color: COLORS.inkMuted, textAlign: "center" },
  error: { color: "#991B1B", backgroundColor: "#FEF2F2", padding: 10, width: "100%" },
  message: { color: COLORS.commitmentGreen, backgroundColor: COLORS.commitmentBg, padding: 10, width: "100%" },
  codeInput: {
    width: "100%",
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 22,
    letterSpacing: 8,
    color: COLORS.ink,
  },
  primaryButton: {
    width: "100%",
    height: 52,
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  resendText: { color: COLORS.brandRed, fontWeight: "700" },
});
