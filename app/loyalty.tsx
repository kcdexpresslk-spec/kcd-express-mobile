import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

const LOYALTY_KEY = "kcd_express_loyalty_points";

export default function LoyaltyScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const storageKey = getUserScopedStorageKey(LOYALTY_KEY, user?.id);

  const [points, setPoints] = useState(120);
  const [claimedToday, setClaimedToday] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const load = async () => {
      try {
        const raw = await getPlatformStorageItem(storageKey);
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as { points?: number; lastClaim?: string };
        if (typeof parsed.points === "number") setPoints(parsed.points);
        const today = new Date().toISOString().slice(0, 10);
        if (parsed.lastClaim === today) setClaimedToday(true);
      } catch {
        // ignore
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authLoading, storageKey]);

  const handleDailyClaim = async () => {
    if (claimedToday) return;
    const nextPoints = points + 10;
    const today = new Date().toISOString().slice(0, 10);
    setPoints(nextPoints);
    setClaimedToday(true);
    await setPlatformStorageItem(
      storageKey,
      JSON.stringify({ points: nextPoints, lastClaim: today })
    );
    Alert.alert("Coins Claimed!", "+10 KCD Coins added to your loyalty balance.");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Loyalty & KCD Coins</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.balanceCard}>
          <Ionicons name="diamond" size={32} color="#FACC15" />
          <View style={{ flex: 1 }}>
            <Text style={styles.balanceLabel}>Available KCD Coins</Text>
            <Text style={styles.balanceVal}>{points} Coins</Text>
          </View>
          <Pressable
            style={[styles.claimBtn, claimedToday && styles.claimedBtn]}
            onPress={() => void handleDailyClaim()}
            disabled={claimedToday}
          >
            <Text style={styles.claimText}>
              {claimedToday ? "Claimed ✓" : "+10 Daily"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Redeem Rewards</Text>
          <Pressable style={styles.rewardRow} onPress={() => router.push("/coupons")}>
            <Ionicons name="pricetag" size={20} color={COLORS.brandRed} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rewardTitle}>Rs. 300 Off KCD Voucher</Text>
              <Text style={styles.rewardSub}>Browse & apply in Cart</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
          </Pressable>
          <Pressable style={styles.rewardRow} onPress={() => router.push("/gems")}>
            <Ionicons name="sparkles" size={20} color={COLORS.brandPurple} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rewardTitle}>Gems & Daily Missions</Text>
              <Text style={styles.rewardSub}>Earn bonus coins on orders</Text>
            </View>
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
  balanceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.brandPurple,
    borderRadius: RADII.lg,
    padding: 18,
  },
  balanceLabel: { fontSize: 12, color: "#E9D5FF", fontWeight: "600" },
  balanceVal: { fontSize: 22, fontWeight: "900", color: "#FFFFFF" },
  claimBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  claimedBtn: { backgroundColor: COLORS.commitmentGreen },
  claimText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "800" },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  rewardTitle: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  rewardSub: { fontSize: 12, color: COLORS.inkSubtle },
});
