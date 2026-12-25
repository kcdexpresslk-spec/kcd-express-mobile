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
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

const SUPPORT_TICKETS_KEY = "kcd_express_support_tickets";

const CATEGORIES = [
  "Order Issue",
  "Payment & Refund",
  "Delivery & Courier",
  "Seller / Account",
  "App Feedback",
] as const;

interface SupportTicket {
  id: string;
  category: string;
  orderId?: string;
  subject: string;
  description: string;
  status: "Open" | "In Progress" | "Resolved";
  createdAt: string;
}

export default function SupportScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const storageKey = getUserScopedStorageKey(SUPPORT_TICKETS_KEY, user?.id);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [orderId, setOrderId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const load = async () => {
      try {
        const raw = await getPlatformStorageItem(storageKey);
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setTickets(parsed as SupportTicket[]);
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
    if (!subject.trim() || !description.trim()) {
      Alert.alert("Required fields", "Please enter a subject and describe your issue.");
      return;
    }
    setSubmitting(true);
    try {
      const nextTicket: SupportTicket = {
        id: `TKT-${Date.now().toString().slice(-6)}`,
        category,
        orderId: orderId.trim() || undefined,
        subject: subject.trim(),
        description: description.trim(),
        status: "Open",
        createdAt: new Date().toISOString(),
      };
      const updated = [nextTicket, ...tickets];
      setTickets(updated);
      await setPlatformStorageItem(storageKey, JSON.stringify(updated));
      setSubject("");
      setDescription("");
      setOrderId("");
      Alert.alert(
        "Ticket Created",
        `Support ticket ${nextTicket.id} has been logged. Our team will respond shortly.`
      );
    } catch {
      Alert.alert("Error", "Could not submit your ticket. Please try again.");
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
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroCard}>
          <Ionicons name="headset" size={28} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>KCD Express Customer Care</Text>
            <Text style={styles.heroSub}>
              Need help with an order, delivery, or return? Create a support ticket below.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Create a Support Ticket</Text>

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Order ID (Optional)</Text>
          <TextInput
            style={styles.input}
            value={orderId}
            onChangeText={setOrderId}
            placeholder="e.g. ORD-123456"
            placeholderTextColor={COLORS.inkLight}
          />

          <Text style={styles.label}>Subject *</Text>
          <TextInput
            style={styles.input}
            value={subject}
            onChangeText={setSubject}
            placeholder="Brief summary of your issue"
            placeholderTextColor={COLORS.inkLight}
          />

          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Explain what happened so we can resolve it quickly..."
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
              {submitting ? "Submitting..." : "Submit Ticket"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>My Support Tickets ({tickets.length})</Text>
          {tickets.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubble-ellipses-outline" size={32} color={COLORS.inkLight} />
              <Text style={styles.emptyText}>No support tickets submitted yet.</Text>
            </View>
          ) : (
            tickets.map((t) => (
              <View key={t.id} style={styles.ticketRow}>
                <View style={styles.ticketTop}>
                  <Text style={styles.ticketId}>{t.id} · {t.category}</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>{t.status}</Text>
                  </View>
                </View>
                <Text style={styles.ticketSubject}>{t.subject}</Text>
                <Text style={styles.ticketDesc} numberOfLines={2}>
                  {t.description}
                </Text>
                {t.orderId ? (
                  <Text style={styles.ticketMeta}>Order: {t.orderId}</Text>
                ) : null}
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
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.brandPurple,
    borderRadius: RADII.lg,
    padding: 16,
  },
  heroTitle: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
  heroSub: { fontSize: 12, color: "#E9D5FF", marginTop: 2, lineHeight: 17 },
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
  textArea: { minHeight: 92 },
  submitBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  submitBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  emptyBox: { alignItems: "center", paddingVertical: 20, gap: 6 },
  emptyText: { fontSize: 13, color: COLORS.inkSubtle },
  ticketRow: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: 12,
    gap: 4,
  },
  ticketTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ticketId: { fontSize: 11, fontWeight: "700", color: COLORS.inkSubtle },
  statusPill: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  statusText: { fontSize: 11, fontWeight: "700", color: "#1D4ED8" },
  ticketSubject: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  ticketDesc: { fontSize: 12, color: COLORS.inkMuted },
  ticketMeta: { fontSize: 11, color: COLORS.inkSubtle, marginTop: 2 },
});
