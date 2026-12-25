import React, { useEffect, useState } from "react";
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
import { useUser as useClerkUser } from "@clerk/expo";
import { useAuth } from "@/context/AuthContext";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

const PROFILE_STORAGE_KEY = "kcd_express_customer_profile";

type LanguageCode = "en" | "si" | "ta";

interface CustomerProfileData {
  fullName: string;
  phone: string;
  language: LanguageCode;
  updatedAt: string;
}

const LANGUAGES: Array<{ code: LanguageCode; label: string; native: string }> = [
  { code: "en", label: "English", native: "English" },
  { code: "si", label: "Sinhala", native: "සිංහල" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { user: clerkUser } = useClerkUser();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const storageKey = getUserScopedStorageKey(PROFILE_STORAGE_KEY, user?.id);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const raw = await getPlatformStorageItem(storageKey);
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<CustomerProfileData>;
          setFullName(parsed.fullName || user?.full_name || "");
          setPhone(parsed.phone || "");
          if (parsed.language === "en" || parsed.language === "si" || parsed.language === "ta") {
            setLanguage(parsed.language);
          }
        } else {
          setFullName(user?.full_name || "");
        }
      } catch {
        setFullName(user?.full_name || "");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, [authLoading, storageKey, user?.full_name]);

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert("Name required", "Please enter your full name.");
      return;
    }
    setSaving(true);
    try {
      const payload: CustomerProfileData = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        language,
        updatedAt: new Date().toISOString(),
      };
      await setPlatformStorageItem(storageKey, JSON.stringify(payload));
      if (clerkUser) {
        const parts = fullName.trim().split(/\s+/);
        const firstName = parts[0] || "";
        const lastName = parts.slice(1).join(" ");
        try {
          await clerkUser.update({ firstName, lastName });
        } catch {
          // ignore if Clerk update not permitted
        }
      }
      await refreshUser();
      Alert.alert("Profile saved", "Your profile preferences have been updated.");
    } catch {
      Alert.alert("Save failed", "Could not save your profile right now.");
    } finally {
      setSaving(false);
    }
  };

  const initials = (fullName || user?.email || "K")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>My Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.brandRed} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.avatarCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.displayName}>{fullName || "KCD Shopper"}</Text>
              <Text style={styles.displayEmail}>{user?.email || "Guest session"}</Text>
              <View style={styles.badgeRow}>
                <View style={styles.verifiedPill}>
                  <Ionicons name="shield-checkmark" size={13} color={COLORS.commitmentGreen} />
                  <Text style={styles.verifiedText}>
                    {user ? "Signed in" : "Guest mode"}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Personal Information</Text>

            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              placeholderTextColor={COLORS.inkLight}
            />

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={user?.email || "Not signed in"}
              editable={false}
            />

            <Text style={styles.label}>Mobile Number (Sri Lanka)</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+94 77 123 4567"
              placeholderTextColor={COLORS.inkLight}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Preferred Language</Text>
            <View style={styles.langRow}>
              {LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <Pressable
                    key={lang.code}
                    style={[styles.langChip, active && styles.langChipActive]}
                    onPress={() => setLanguage(lang.code)}
                  >
                    <Text style={[styles.langNative, active && styles.langTextActive]}>
                      {lang.native}
                    </Text>
                    <Text style={[styles.langSub, active && styles.langTextActive]}>
                      {lang.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Quick Shortcuts</Text>
            <Pressable style={styles.linkRow} onPress={() => router.push("/addresses")}>
              <Ionicons name="location-outline" size={20} color={COLORS.ink} />
              <Text style={styles.linkText}>Manage Address Book</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
            </Pressable>
            <Pressable style={styles.linkRow} onPress={() => router.push("/security")}>
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.ink} />
              <Text style={styles.linkText}>Password & Security</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
            </Pressable>
            <Pressable style={styles.linkRow} onPress={() => router.push("/support")}>
              <Ionicons name="help-buoy-outline" size={20} color={COLORS.ink} />
              <Text style={styles.linkText}>Customer Support</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
            </Pressable>
          </View>

          <Pressable
            style={[styles.saveBtn, saving && { opacity: 0.65 }]}
            onPress={() => void handleSave()}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save Profile"}</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  content: { padding: 14, gap: 12, paddingBottom: 32 },
  avatarCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.brandPinkBg,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 24, fontWeight: "900", color: COLORS.brandRed },
  displayName: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  displayEmail: { fontSize: 13, color: COLORS.inkSubtle, marginTop: 2 },
  badgeRow: { flexDirection: "row", marginTop: 6 },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.commitmentBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  verifiedText: { fontSize: 11, fontWeight: "700", color: COLORS.commitmentGreen },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink, marginBottom: 2 },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.inkMuted, marginTop: 4 },
  input: {
    backgroundColor: COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  inputDisabled: { color: COLORS.inkSubtle, backgroundColor: COLORS.surfaceMuted },
  langRow: { flexDirection: "row", gap: 8 },
  langChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: COLORS.surfaceSoft,
  },
  langChipActive: {
    borderColor: COLORS.brandRed,
    backgroundColor: COLORS.brandPinkBg,
  },
  langNative: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  langSub: { fontSize: 11, color: COLORS.inkSubtle, marginTop: 2 },
  langTextActive: { color: COLORS.brandRed },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  linkText: { flex: 1, fontSize: 14, fontWeight: "600", color: COLORS.ink },
  saveBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  saveBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
});
