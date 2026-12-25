import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import { ENTITY_NAMES, StoreOrder, StoreProduct, formatLkr } from "@/config/storefront";
import { useAuth } from "@/context/AuthContext";
import { fetchStoreProducts, getEntityClient } from "@/lib/base44";
import { getPlatformStorageItem, getUserScopedStorageKey } from "@/lib/platformStorage";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";

export default function AccountScreen() {
  const router = useRouter();
  const { width, productColumns } = useResponsiveLayout();
  const gridItemWidth = getGridItemWidth(width - 24, productColumns, 10);
  const { user, loading, signOut, refreshUser } = useAuth();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [recommended, setRecommended] = useState<StoreProduct[]>([]);
  const [savedDisplayName, setSavedDisplayName] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const { products } = await fetchStoreProducts(12);
    setRecommended(products);

    if (!user) {
      setOrders([]);
      setSavedDisplayName(null);
      return;
    }
    try {
      const profileKey = getUserScopedStorageKey("kcd_express_customer_profile", user.id);
      const rawProfile = await getPlatformStorageItem(profileKey);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as { fullName?: string };
        setSavedDisplayName(parsed.fullName?.trim() || null);
      } else {
        setSavedDisplayName(null);
      }
    } catch {
      setSavedDisplayName(null);
    }
    setOrdersLoading(true);
    try {
      const orderEntity = getEntityClient<StoreOrder>(ENTITY_NAMES.Order);
      const list = await orderEntity.filter({ user_id: user.id }, "-created_date", 10, 0);
      setOrders(Array.isArray(list) ? list : []);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <ActivityIndicator size="large" color={COLORS.brandRed} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <FlatList
        key={productColumns}
        data={recommended}
        keyExtractor={(item) => item.id}
        numColumns={productColumns}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.topActions}>
              <Text style={styles.countryPill}>LK · LKR</Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Pressable onPress={() => void refreshUser()} hitSlop={8}>
                  <Ionicons name="refresh-outline" size={20} color={COLORS.ink} />
                </Pressable>
                <Pressable
                  onPress={() => router.push("/settings")}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Settings"
                >
                  <Ionicons name="settings-outline" size={20} color={COLORS.ink} />
                </Pressable>
              </View>
            </View>

            {!user ? (
              <View style={styles.userCard}>
                <View style={styles.avatarCircle}>
                  <Ionicons name="person" size={28} color={COLORS.brandRed} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.userName}>Welcome to KCD Express</Text>
                  <Text style={styles.userSub}>Sign in for orders & Gems</Text>
                </View>
                <Pressable style={styles.signInPill} onPress={() => router.push("/login")}>
                  <Text style={styles.signInPillText}>Sign in</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable style={styles.userCard} onPress={() => router.push("/profile")}>
                <View style={styles.avatarCircle}>
                  <Text style={{ fontSize: 22, fontWeight: "900", color: COLORS.brandRed }}>
                    {(savedDisplayName || user.full_name || user.email || "K")
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}>
                    {savedDisplayName || user.full_name || "KCD Shopper"}
                  </Text>
                  <Text style={styles.userSub}>{user.email}</Text>
                  <Text style={{ fontSize: 11.5, color: COLORS.brandRed, fontWeight: "700", marginTop: 2 }}>
                    View & Edit Profile ›
                  </Text>
                </View>
                <Pressable
                  style={styles.signOutBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    void signOut();
                  }}
                >
                  <Text style={styles.signOutText}>Sign Out</Text>
                </Pressable>
              </Pressable>
            )}

            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>My Orders</Text>
                <Pressable onPress={() => router.push(user ? "/orders" : "/login")}>
                  <Text style={styles.viewAllText}>View All ›</Text>
                </Pressable>
              </View>
              <View style={styles.fourColRow}>
                {[
                  { label: "To pay", icon: "card-outline" as const, route: "/orders" },
                  { label: "To ship", icon: "cube-outline" as const, route: "/orders" },
                  { label: "Shipped", icon: "car-outline" as const, route: "/orders" },
                  { label: "To review", icon: "chatbox-ellipses-outline" as const, route: "/orders" },
                  { label: "Returns", icon: "return-down-back-outline" as const, route: "/return-request" },
                ].map((status) => (
                  <Pressable
                    key={status.label}
                    style={styles.statusItem}
                    onPress={() =>
                      status.route === "/return-request"
                        ? router.push("/return-request")
                        : orders[0]
                          ? router.push(`/order/${orders[0].id}`)
                          : !user
                            ? router.push("/login")
                            : router.push("/orders")
                    }
                  >
                    <Ionicons name={status.icon} size={22} color={COLORS.ink} />
                    <Text style={styles.statusLabel}>{status.label}</Text>
                  </Pressable>
                ))}
              </View>

              {ordersLoading ? (
                <ActivityIndicator color={COLORS.brandRed} />
              ) : (
                orders.map((order) => (
                  <Pressable
                    key={order.id}
                    style={styles.orderRow}
                    onPress={() => router.push(`/order/${order.id}`)}
                  >
                    <View>
                      <Text style={styles.orderId}>Order #{order.id.slice(0, 8)}</Text>
                      <Text style={styles.orderTotal}>
                        {formatLkr(Number(order.total ?? order.total_amount ?? 0))}
                      </Text>
                    </View>
                    <View style={styles.orderStatusPill}>
                      <Text style={styles.orderStatusText}>
                        {order.status || "Seller to Pack"} ›
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>

            <Pressable
              style={[styles.card, { backgroundColor: "#FFF1F2", flexDirection: "row", alignItems: "center" }]}
              onPress={() => router.push("/gems")}
            >
              <Ionicons name="diamond" size={24} color="#D97706" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: "800", color: COLORS.ink }}>
                  Coins +10 · Claim Daily Gems
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.inkMuted }}>
                  Collect coins & redeem KCD vouchers
                </Text>
              </View>
              <View style={{ backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}>
                <Text style={{ fontSize: 12.5, fontWeight: "800", color: COLORS.ink }}>Collect</Text>
              </View>
            </Pressable>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>My Rewards & Stores</Text>
              <View style={styles.fourColRow}>
                <Pressable style={styles.statusItem} onPress={() => router.push("/gems")}>
                  <View style={[styles.iconBg, { backgroundColor: "#F3E8FF" }]}>
                    <Ionicons name="diamond" size={20} color="#9333EA" />
                  </View>
                  <Text style={styles.statusLabel}>Gems</Text>
                </Pressable>
                <Pressable style={styles.statusItem} onPress={() => router.push("/freebie")}>
                  <View style={[styles.iconBg, { backgroundColor: "#FCE7F3" }]}>
                    <Ionicons name="gift" size={20} color="#EC4899" />
                  </View>
                  <Text style={styles.statusLabel}>Freebie</Text>
                </Pressable>
                <Pressable style={styles.statusItem} onPress={() => router.push("/choice-zone")}>
                  <View style={[styles.iconBg, { backgroundColor: "#FFEDD5" }]}>
                    <Ionicons name="pricetag" size={20} color="#EA580C" />
                  </View>
                  <Text style={styles.statusLabel}>Choice</Text>
                </Pressable>
                <Pressable style={styles.statusItem} onPress={() => router.push("/top-stores")}>
                  <View style={[styles.iconBg, { backgroundColor: "#FEF3C7" }]}>
                    <Ionicons name="trophy" size={20} color="#D97706" />
                  </View>
                  <Text style={styles.statusLabel}>Top Stores</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>My Account</Text>
              <View style={styles.accountMenuGrid}>
                {[
                  {
                    label: "Profile",
                    icon: "person-outline" as const,
                    route: "/profile",
                  },
                  {
                    label: "Addresses",
                    icon: "location-outline" as const,
                    route: "/addresses",
                  },
                  {
                    label: "All Orders",
                    icon: "receipt-outline" as const,
                    route: "/orders",
                  },
                  {
                    label: "Coupons",
                    icon: "pricetag-outline" as const,
                    route: "/coupons",
                  },
                  {
                    label: "Returns",
                    icon: "refresh-circle-outline" as const,
                    route: "/return-request",
                  },
                  {
                    label: "Support",
                    icon: "help-buoy-outline" as const,
                    route: "/support",
                  },
                  {
                    label: "Reviews",
                    icon: "star-outline" as const,
                    route: "/reviews",
                  },
                  {
                    label: "Loyalty Coins",
                    icon: "diamond-outline" as const,
                    route: "/loyalty",
                  },
                  {
                    label: "Security",
                    icon: "shield-checkmark-outline" as const,
                    route: "/security",
                  },
                  {
                    label: "Wishlist",
                    icon: "heart-outline" as const,
                    route: "/wishlist",
                  },
                  {
                    label: "Legal & Policies",
                    icon: "document-text-outline" as const,
                    route: "/legal/terms",
                  },
                ].map((item) => (
                  <Pressable
                    key={item.label}
                    style={styles.accountMenuItem}
                    onPress={() => router.push(item.route as any)}
                  >
                    <Ionicons name={item.icon} size={21} color={COLORS.ink} />
                    <Text style={styles.accountMenuText}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable
              style={styles.storeBannerCard}
              onPress={() => router.push("/store/KCD%20Official%20Store" as any)}
            >
              <Ionicons name="storefront" size={20} color="#FFFFFF" />
              <Text style={styles.storeBannerText}>Visit KCD Official Supplier Store</Text>
              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </Pressable>

            <Pressable
              style={[styles.storeBannerCard, { backgroundColor: "#0F172A" }]}
              onPress={() => router.push("/seller-center")}
            >
              <Ionicons name="briefcase-outline" size={20} color="#FFFFFF" />
              <Text style={styles.storeBannerText}>Seller Center · Manage Store & Orders</Text>
              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </Pressable>

            <Pressable
              style={[styles.storeBannerCard, { backgroundColor: COLORS.brandPurple }]}
              onPress={() => router.push("/logistics")}
            >
              <Ionicons name="car-outline" size={20} color="#FFFFFF" />
              <Text style={styles.storeBannerText}>KCD Express Logistics · Track & Driver Hub</Text>
              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </Pressable>

            <Pressable
              style={[styles.storeBannerCard, { backgroundColor: "#1E293B" }]}
              onPress={() => router.push("/admin")}
            >
              <Ionicons name="shield-outline" size={20} color="#FFFFFF" />
              <Text style={styles.storeBannerText}>Admin Dashboard · Operations & Approvals</Text>
              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </Pressable>

            <Text style={styles.moreTitle}>More to love</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            containerStyle={{
              width: gridItemWidth,
              maxWidth: gridItemWidth,
              flexGrow: 0,
              flexShrink: 1,
            }}
            onPress={() => router.push(`/product/${item.id}`)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 12, gap: 10, paddingBottom: 24 },
  gridRow: { gap: 10 },
  headerBlock: { gap: 10 },
  topActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 2,
  },
  countryPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.brandPinkBg,
    alignItems: "center",
    justifyContent: "center",
  },
  userName: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  userSub: { fontSize: 12, color: COLORS.inkSubtle },
  signInPill: {
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  signInPillText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  signOutBtn: {
    backgroundColor: COLORS.brandPinkBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  signOutText: { color: COLORS.brandRed, fontWeight: "800", fontSize: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 15.5, fontWeight: "800", color: COLORS.ink },
  viewAllText: { fontSize: 12.5, color: COLORS.inkSubtle, fontWeight: "600" },
  fourColRow: { flexDirection: "row", justifyContent: "space-between" },
  accountMenuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },
  accountMenuItem: {
    width: "25%",
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  accountMenuText: { fontSize: 11.5, fontWeight: "700", color: COLORS.ink },
  statusItem: { flex: 1, alignItems: "center", gap: 6 },
  statusLabel: { fontSize: 11.5, fontWeight: "600", color: COLORS.ink },
  iconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  orderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    paddingTop: 10,
  },
  orderId: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  orderTotal: { fontSize: 12.5, color: COLORS.inkSubtle },
  orderStatusPill: {
    backgroundColor: COLORS.brandPinkBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  orderStatusText: { color: COLORS.brandRed, fontSize: 11.5, fontWeight: "700" },
  storeBannerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#6B141A",
    borderRadius: 12,
    padding: 13,
  },
  storeBannerText: { flex: 1, color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
  moreTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
});
