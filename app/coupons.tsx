import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatLkr } from "@/config/storefront";
import { setPlatformStorageItem } from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

export const APPLIED_COUPON_KEY = "kcd_express_applied_coupon";

export interface CouponItem {
  code: string;
  title: string;
  discountType: "fixed" | "free_shipping";
  amount: number;
  minSpend: number;
  expires: string;
  seller?: string;
}

const AVAILABLE_COUPONS: CouponItem[] = [
  {
    code: "KCDWELCOME",
    title: "New Shopper Welcome Voucher",
    discountType: "fixed",
    amount: 300,
    minSpend: 1500,
    expires: "Valid on all KCD Express orders",
  },
  {
    code: "KCDFREESHIP",
    title: "Islandwide Free Delivery",
    discountType: "free_shipping",
    amount: 373.84,
    minSpend: 2000,
    expires: "Applies to standard shipping",
  },
  {
    code: "ELECTRO500",
    title: "Electronics Super Deal",
    discountType: "fixed",
    amount: 500,
    minSpend: 5000,
    expires: "Valid on Electronics & Accessories",
    seller: "KCD Official Store",
  },
];

export default function CouponsScreen() {
  const router = useRouter();
  const [appliedCode, setAppliedCode] = useState<string | null>(null);

  const handleApply = async (coupon: CouponItem) => {
    setAppliedCode(coupon.code);
    await setPlatformStorageItem(APPLIED_COUPON_KEY, JSON.stringify(coupon));
    Alert.alert(
      "Voucher Applied",
      `${coupon.code} is selected! Go to your Cart to review your savings.`,
      [
        { text: "Stay Here", style: "cancel" },
        { text: "Go to Cart", onPress: () => router.push("/(tabs)/cart") },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Coupons & Vouchers</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.gemsBanner}>
          <Ionicons name="pricetag" size={22} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>KCD Express Savings</Text>
            <Text style={styles.bannerSub}>
              Apply a voucher below before checking out in your cart.
            </Text>
          </View>
        </View>

        {AVAILABLE_COUPONS.map((coupon) => {
          const isApplied = appliedCode === coupon.code;
          return (
            <View key={coupon.code} style={styles.couponCard}>
              <View style={styles.leftStub}>
                <Text style={styles.discountVal}>
                  {coupon.discountType === "free_shipping"
                    ? "FREE"
                    : formatLkr(coupon.amount).replace(".00", "")}
                </Text>
                <Text style={styles.discountType}>
                  {coupon.discountType === "free_shipping" ? "SHIPPING" : "OFF"}
                </Text>
              </View>

              <View style={styles.rightBody}>
                <Text style={styles.couponTitle}>{coupon.title}</Text>
                <Text style={styles.couponMeta}>
                  Min. spend {formatLkr(coupon.minSpend)} · Code: {coupon.code}
                </Text>
                <Text style={styles.couponExp}>
                  {coupon.seller ? `${coupon.seller} · ` : ""}
                  {coupon.expires}
                </Text>

                <View style={styles.actionRow}>
                  <Pressable
                    style={[styles.applyBtn, isApplied && styles.appliedBtn]}
                    onPress={() => void handleApply(coupon)}
                  >
                    <Text style={[styles.applyBtnText, isApplied && styles.appliedBtnText]}>
                      {isApplied ? "Applied ✓" : "Apply Voucher"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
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
  gemsBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.lg,
    padding: 16,
  },
  bannerTitle: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
  bannerSub: { fontSize: 12, color: "#FFE4E6", marginTop: 2 },
  couponCard: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  leftStub: {
    width: 96,
    backgroundColor: COLORS.brandPinkBg,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: "#FECDD3",
  },
  discountVal: { fontSize: 16, fontWeight: "900", color: COLORS.brandRed, textAlign: "center" },
  discountType: { fontSize: 11, fontWeight: "800", color: COLORS.brandRedDark, marginTop: 2 },
  rightBody: { flex: 1, padding: 12, gap: 4 },
  couponTitle: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  couponMeta: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted },
  couponExp: { fontSize: 11, color: COLORS.inkSubtle },
  actionRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 6 },
  applyBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  appliedBtn: { backgroundColor: COLORS.commitmentBg },
  applyBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  appliedBtnText: { color: COLORS.commitmentGreen },
});
