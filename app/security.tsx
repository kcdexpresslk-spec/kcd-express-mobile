import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { useAuth } from "@/context/AuthContext";
import { base44 } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function SecurityScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordChange = async () => {
    if (!user) {
      router.replace("/login");
      return;
    }
    if (currentPassword.length < 1 || newPassword.length < 8) {
      Alert.alert("Password", "Enter the current password and an 8-character new password.");
      return;
    }
    setSubmitting(true);
    try {
      await base44.auth.changePassword({
        userId: user.id,
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      Alert.alert("Password updated", "Your password was changed successfully.");
    } catch (err: unknown) {
      Alert.alert("Password", err instanceof Error ? err.message : "Password change failed.");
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
        <Text style={styles.headerTitle}>Security</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account password</Text>
          <TextInput
            style={styles.input}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Current password"
            secureTextEntry
            placeholderTextColor={COLORS.inkLight}
          />
          <TextInput
            style={styles.input}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="New password"
            secureTextEntry
            placeholderTextColor={COLORS.inkLight}
          />
          <Pressable
            style={styles.button}
            disabled={submitting}
            onPress={() => void handlePasswordChange()}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Update password</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Two-factor authentication</Text>
              <Text style={styles.settingText}>
              Not configured. Provider setup is required before this can be enabled.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", padding: 14, gap: 12 },
  card: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 14, gap: 12 },
  cardTitle: { fontSize: 15.5, fontWeight: "800", color: COLORS.ink },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    color: COLORS.ink,
  },
  button: {
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  settingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  settingText: { marginTop: 4, color: COLORS.inkMuted, fontSize: 12.5 },
});
