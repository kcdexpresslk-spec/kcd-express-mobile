import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

const RETURNS_STORAGE_KEY = "kcd_express_return_requests";

const REASONS = [
  "Damaged or Broken",
  "Wrong Item Received",
  "Defective / Not Working",
  "Not as Described",
  "Missing Parts",
] as const;

const RESOLUTIONS = [
  "Full Refund to Bank / Card",
  "KCD Wallet Credit",
  "Replacement Item",
] as const;

export interface ReturnRequestEntry {
  id: string;
  orderId: string;
  reason: string;
  resolution: string;
  notes: string;
  status: "Return Requested" | "Approved" | "Pickup Scheduled" | "Refunded";
  createdAt: string;
}

export default function ReturnRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string }>();
  const { user, loading: authLoading } = useAuth();
  const storageKey = getUserScopedStorageKey(RETURNS_STORAGE_KEY, user?.id);

  const [requests, setRequests] = useState<ReturnRequestEntry[]>([]);
  const [orderId, setOrderId] = useState(params.orderId ? String(params.orderId) : "");
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [resolution, setResolution] = useState<string>(RESOLUTIONS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (params.orderId) {
      setOrderId(String(params.orderId));
    }
  }, [params.orderId]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const load = async () => {
      try {
        const raw = await getPlatformStorageItem(storageKey);
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRequests(parsed as ReturnRequestEntry[]);
        }
      } catch {
        // ignore invalid saved state
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authLoading, storageKey]);

  const handleSubmit = async () => {
    if (!orderId.trim()) {
      Alert.alert("Order ID required", "Please enter the Order ID you want to return.");
      return;
    }
    if (!notes.trim()) {
      Alert.alert("Details required", "Please explain the issue with the item.");
      return;
    }
    setSubmitting(true);
    try {
      const next: ReturnRequestEntry = {
        id: `RET-${Date.now().toString().slice(-6)}`,
        orderId: orderId.trim(),
        reason,
        resolution,
        notes: notes.trim(),
        status: "Return Requested",
        createdAt: new Date().toISOString(),
      };
      const updated = [next, ...requests];
      setRequests(updated);
      await setPlatformStorageItem(storageKey, JSON.stringify(updated));
      setNotes("");
      Alert.alert(
        "Return Requested",
        `Request ${next.id} submitted for Order #${next.orderId}. KCD Express will review and schedule pickup.`
      );
    } catch {
      Alert.alert("Error", "Could not submit your return request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Returns & Refunds</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.policyBanner}>
          <Ionicons name="shield-checkmark" size={20} color={COLORS.commitmentGreen} />
          <Text style={styles.policyText}>
            7-day KCD Buyer Protection: Request a return or refund for damaged, defective, or wrong items.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Submit Return / Refund Request</Text>

          <Text style={styles.label}>Order ID *</Text>
          <TextInput
            style={styles.input}
            value={orderId}
            onChangeText={setOrderId}
            placeholder="Enter Order ID"
            placeholderTextColor={COLORS.inkLight}
          />

          <Text style={styles.label}>Reason for Return</Text>
          <View style={styles.chipWrap}>
            {REASONS.map((r) => {
              const active = reason === r;
              return (
                <Pressable
                  key={r}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setReason(r)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{r}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Preferred Resolution</Text>
          <View style={styles.chipWrap}>
            {RESOLUTIONS.map((res) => {
              const active = resolution === res;
              return (
                <Pressable
                  key={res}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setResolution(res)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{res}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Issue Details *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Describe the item condition and reason..."
            placeholderTextColor={COLORS.inkLight}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <Pressable
            style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
            onPress={() => void handleSubmit()}
            disabled={submitting}
          >
            <Text style={styles.submitBtnText}>
              {submitting ? "Submitting..." : "Submit Return Request"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>My Return Requests ({requests.length})</Text>
          {requests.length === 0 ? (
            <Text style={styles.emptyText}>No return requests submitted yet.</Text>
          ) : (
            requests.map((req) => (
              <View key={req.id} style={styles.requestRow}>
                <View style={styles.requestTop}>
                  <Text style={styles.requestId}>{req.id} · Order #{req.orderId.slice(0, 10)}</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>{req.status}</Text>
                  </View>
                </View>
                <Text style={styles.requestReason}>{req.reason} → {req.resolution}</Text>
                <Text style={styles.requestNotes}>{req.notes}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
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
  policyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.commitmentBg,
    borderRadius: RADII.lg,
    padding: 12,
  },
  policyText: { flex: 1, fontSize: 12, fontWeight: "600", color: COLORS.commitmentGreen, lineHeight: 17 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.inkMuted, marginTop: 4 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.surfaceSoft,
  },
  chipActive: { borderColor: COLORS.brandRed, backgroundColor: COLORS.brandPinkBg },
  chipText: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted },
  chipTextActive: { color: COLORS.brandRed, fontWeight: "700" },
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
  textArea: { minHeight: 90 },
  submitBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  submitBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  emptyText: { fontSize: 13, color: COLORS.inkSubtle, paddingVertical: 8 },
  requestRow: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: 12,
    gap: 4,
  },
  requestTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  requestId: { fontSize: 11, fontWeight: "700", color: COLORS.inkSubtle },
  statusPill: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  statusText: { fontSize: 11, fontWeight: "700", color: "#B45309" },
  requestReason: { fontSize: 13, fontWeight: "800", color: COLORS.ink },
  requestNotes: { fontSize: 12, color: COLORS.inkMuted },
});
