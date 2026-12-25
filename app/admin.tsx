import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatLkr } from "@/config/storefront";
import { COLORS, RADII } from "@/theme/tokens";

interface PendingSeller {
  id: string;
  storeName: string;
  owner: string;
  district: string;
  status: "Pending" | "Approved" | "Rejected";
}

const INITIAL_SELLERS: PendingSeller[] = [
  { id: "SEL-101", storeName: "Colombo Tech Hub", owner: "Dinesh Silva", district: "Colombo", status: "Pending" },
  { id: "SEL-102", storeName: "Kandy Fashion House", owner: "Ayesha Perera", district: "Kandy", status: "Pending" },
];

export default function AdminDashboardScreen() {
  const router = useRouter();
  const [sellers, setSellers] = useState<PendingSeller[]>(INITIAL_SELLERS);

  const updateSeller = (id: string, status: "Approved" | "Rejected") => {
    setSellers((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    Alert.alert("Seller Verification", `Seller ${id} marked as ${status}.`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>KCD Admin Dashboard</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Platform GMV</Text>
            <Text style={styles.kpiVal}>{formatLkr(482500)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Active Sellers</Text>
            <Text style={styles.kpiVal}>24</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Pending Payouts</Text>
            <Text style={[styles.kpiVal, { color: COLORS.brandRed }]}>{formatLkr(64200)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Commission (5%)</Text>
            <Text style={[styles.kpiVal, { color: COLORS.commitmentGreen }]}>{formatLkr(24125)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Seller Verification Queue</Text>
          {sellers.map((s) => (
            <View key={s.id} style={styles.sellerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sellerName}>{s.storeName}</Text>
                <Text style={styles.sellerMeta}>{s.owner} · {s.district} · {s.status}</Text>
              </View>
              {s.status === "Pending" ? (
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Pressable
                    style={styles.approveBtn}
                    onPress={() => updateSeller(s.id, "Approved")}
                  >
                    <Text style={styles.btnText}>Approve</Text>
                  </Pressable>
                  <Pressable
                    style={styles.rejectBtn}
                    onPress={() => updateSeller(s.id, "Rejected")}
                  >
                    <Text style={styles.rejectText}>Reject</Text>
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.doneBadge}>{s.status}</Text>
              )}
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Operations Shortcuts</Text>
          <Pressable style={styles.linkRow} onPress={() => router.push("/seller-center")}>
            <Ionicons name="storefront-outline" size={20} color={COLORS.ink} />
            <Text style={styles.linkText}>Seller Center & Payouts</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
          </Pressable>
          <Pressable style={styles.linkRow} onPress={() => router.push("/logistics")}>
            <Ionicons name="car-outline" size={20} color={COLORS.ink} />
            <Text style={styles.linkText}>KCD Express Logistics & Hubs</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
          </Pressable>
          <Pressable style={styles.linkRow} onPress={() => router.push("/support")}>
            <Ionicons name="headset-outline" size={20} color={COLORS.ink} />
            <Text style={styles.linkText}>Customer Support & Disputes</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
          </Pressable>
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
  content: { padding: 14, gap: 12 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard: { width: "48%", backgroundColor: COLORS.surface, borderRadius: RADII.lg, padding: 14, gap: 4 },
  kpiLabel: { fontSize: 12, color: COLORS.inkSubtle, fontWeight: "600" },
  kpiVal: { fontSize: 17, fontWeight: "900", color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: 12,
  },
  sellerName: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  sellerMeta: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  approveBtn: { backgroundColor: COLORS.commitmentGreen, borderRadius: RADII.pill, paddingHorizontal: 12, paddingVertical: 6 },
  btnText: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "800" },
  rejectBtn: { borderWidth: 1, borderColor: COLORS.brandRed, borderRadius: RADII.pill, paddingHorizontal: 10, paddingVertical: 6 },
  rejectText: { color: COLORS.brandRed, fontSize: 11.5, fontWeight: "800" },
  doneBadge: { fontSize: 12, fontWeight: "800", color: COLORS.inkSubtle },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  linkText: { flex: 1, fontSize: 14, fontWeight: "600", color: COLORS.ink },
});
