import React from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { clearStoreProductCache } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

interface SettingsRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
}

function SettingsRow({ label, value, onPress, destructive = false }: SettingsRowProps) {
  const content = (
    <>
      <Text style={[styles.rowLabel, destructive && styles.destructiveText]}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {onPress ? (
        <Ionicons name="chevron-forward" size={19} color={COLORS.inkSubtle} />
      ) : null}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      style={styles.row}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {content}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { shippingAddress } = useCart();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error: unknown) {
      Alert.alert(
        "Sign out",
        error instanceof Error ? error.message : "Unable to sign out right now."
      );
    }
  };

  const appVersion = Constants.expoConfig?.version ?? "1.0.0";
  const destination = shippingAddress?.district
    ? `${shippingAddress.district}, ${shippingAddress.country}`
    : "Sri Lanka";
  const clearCache = () => {
    clearStoreProductCache();
    Alert.alert("Cache cleared", "Temporary catalog data has been cleared.");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.group}>
          <SettingsRow
            label="Profile"
            value={user?.full_name || user?.email || "Guest"}
            onPress={() => router.push(user ? "/(tabs)/account" : "/login")}
          />
          <SettingsRow
            label="Shipping address"
            onPress={() => router.push("/addresses")}
          />
        </View>

        <View style={styles.group}>
          <SettingsRow
            label="Ship to"
            value={destination}
            onPress={() => router.push("/addresses")}
          />
          <SettingsRow label="Currency" value="LKR only" />
          <SettingsRow label="Language" value="English only" />
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>General settings</Text>
          <SettingsRow
            label="Notification Settings"
            onPress={() => router.push("/notifications")}
          />
          <SettingsRow label="Dark mode" value="Light-only theme" />
          <SettingsRow
            label="Viewed"
            value="Recently viewed"
            onPress={() => router.push("/viewed")}
          />
          <SettingsRow label="App Image Quality" value="No CDN support" />
          <SettingsRow label="App Video Preferences" value="No video player" />
          <SettingsRow label="Network acceleration" value="No provider" />
          <SettingsRow
            label="Clear Cache"
            value="Catalog data"
            onPress={clearCache}
          />
        </View>

        <View style={styles.group}>
          <SettingsRow
            label="App Suggestion"
            value="Share feedback"
            onPress={() => router.push("/app-suggestion")}
          />
          <SettingsRow
            label="Privacy Policy"
            onPress={() => router.push("/legal/privacy")}
          />
          <SettingsRow
            label="Legal Information"
            onPress={() => router.push("/legal/terms")}
          />
          <SettingsRow label="Version" value={appVersion} />
        </View>

        <View style={styles.group}>
          <SettingsRow
            label="Delete account"
            value="No deletion API"
            destructive
          />
        </View>

        <Pressable
          style={styles.signOutButton}
          onPress={() => {
            if (user) {
              void handleSignOut();
              return;
            }
            router.push("/login");
          }}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>{user ? "Sign out" : "Sign in"}</Text>
        </Pressable>
        <Text style={styles.brand}>KCD Express</Text>
        <Text style={styles.versionText}>Version {appVersion}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F4F5F7" },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { fontSize: 19, fontWeight: "800", color: COLORS.ink },
  headerSpacer: { width: 24 },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: 14,
    paddingBottom: 32,
    gap: 12,
  },
  group: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
  },
  groupTitle: {
    paddingTop: 16,
    paddingBottom: 8,
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  row: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.surfaceMuted,
  },
  rowLabel: { flex: 1, color: COLORS.ink, fontSize: 14, fontWeight: "600" },
  rowValue: { color: COLORS.inkMuted, fontSize: 13, textAlign: "right" },
  destructiveText: { color: COLORS.brandRed },
  signOutButton: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: COLORS.brandRed,
  },
  signOutText: { color: COLORS.surface, fontSize: 15, fontWeight: "800" },
  brand: {
    marginTop: 6,
    color: COLORS.ink,
    fontSize: 19,
    fontWeight: "900",
    textAlign: "center",
  },
  versionText: { color: COLORS.inkSubtle, fontSize: 12, textAlign: "center" },
});
