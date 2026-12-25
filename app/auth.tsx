import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { COLORS } from "@/theme/tokens";

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ access_token?: string; token?: string }>();
  const { signInWithToken, refreshUser } = useAuth();

  useEffect(() => {
    let active = true;
    const finishAuth = async () => {
      const token =
        (typeof params.access_token === "string" && params.access_token) ||
        (typeof params.token === "string" && params.token) ||
        null;
      try {
        if (token) {
          await signInWithToken(token);
        } else {
          await refreshUser();
        }
      } catch {
        // handled in AuthContext
      } finally {
        if (active) {
          router.replace("/(tabs)/account");
        }
      }
    };
    void finishAuth();
    return () => {
      active = false;
    };
  }, [params.access_token, params.token, refreshUser, router, signInWithToken]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.brandRed} />
      <Text style={styles.text}>Completing sign-in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
  },
  text: { fontSize: 14, fontWeight: "600", color: COLORS.inkMuted },
});
