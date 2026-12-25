import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ENTITY_NAMES, StoreOrder, formatLkr } from "@/config/storefront";
import { fetchStoreProducts, getEntityClient } from "@/lib/base44";
import { getPlatformStorageItem } from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

const SUPPLIER_STORAGE_KEY = "kcd_express_supplier_profile";

interface SupplierProfile {
  store_name: string;
  owner_name: string;
  category: string;
  district: string;
  status: "active" | "pending";
}

const NEXT_STATUS: Record<string, string> = {
  "Seller Confirmation": "Processing",
  "Seller to Pack": "Processing",
  Processing: "Ready for Pickup",
  "Ready for Pickup": "Shipped",
};

export default function SellerCenterScreen() {
  const router = useRouter();
  const [supplier, setSupplier] = useState<SupplierProfile | null>(null);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadSellerData = useCallback(async () => {
    setLoading(true);
    try {
      const raw = await getPlatformStorageItem(SUPPLIER_STORAGE_KEY);
      if (raw) {
        setSupplier(JSON.parse(raw) as SupplierProfile);
      }
      const { products } = await fetchStoreProducts(50);
      setProductCount(products.length);

      try {
        const orderEntity = getEntityClient<StoreOrder>(ENTITY_NAMES.Order);
        const list = await orderEntity.list("-created_date", 15, 0);
        setOrders(Array.isArray(list) ? list : []);
      } catch {
        setOrders([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSellerData();
  }, [loadSellerData]);

  const advanceOrderStatus = (order: StoreOrder) => {
    const current = order.status || "Seller Confirmation";
    const next = NEXT_STATUS[current];
    if (!next) {
      Alert.alert("Status Updated", `Order #${order.id.slice(0, 8)} is already ${current}.`);
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: next } : o))
    );
    Alert.alert("Order Updated", `Order #${order.id.slice(0, 8)} moved to "${next}".`);
  };

  const totalRevenue = orders.reduce(
    (sum, o) => sum + Number(o.total ?? o.total_amount ?? 0),
    0
  );
  const pendingPack = orders.filter((o) => {
    const s = (o.status || "").toLowerCase();
    return s.includes("pack") || s.includes("confirm") || s.includes("process");
  }).length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>KCD Seller Center</Text>
        <Pressable onPress={() => void loadSellerData()} hitSlop={8}>
          <Ionicons name="refresh-outline" size={20} color={COLORS.ink} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.brandRed} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.storeBanner}>
            <View style={styles.storeIcon}>
              <Ionicons name="storefront" size={26} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.storeName}>
                {supplier?.store_name || "KCD Seller Hub"}
              </Text>
              <Text style={styles.storeMeta}>
                {supplier
                  ? `${supplier.category} · ${supplier.district} · ${
                      supplier.status === "active" ? "Verified Seller" : "Verification Pending"
                    }`
                  : "Register your store to list products & manage payouts"}
              </Text>
            </View>
            <Pressable
              style={styles.setupBtn}
              onPress={() => router.push("/supplier-register")}
            >
              <Text style={styles.setupBtnText}>
                {supplier ? "Add Item" : "Register"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Gross Sales</Text>
              <Text style={styles.kpiVal}>{formatLkr(totalRevenue)}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Orders to Pack</Text>
              <Text style={[styles.kpiVal, { color: COLORS.brandRed }]}>{pendingPack}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Catalog Items</Text>
              <Text style={styles.kpiVal}>{productCount}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Commission Rate</Text>
              <Text style={[styles.kpiVal, { color: COLORS.commitmentGreen }]}>5.0%</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Seller Tools</Text>
            <View style={styles.toolsRow}>
              <Pressable
                style={styles.toolTile}
                onPress={() => router.push("/supplier-register")}
              >
                <Ionicons name="add-circle-outline" size={22} color={COLORS.brandRed} />
                <Text style={styles.toolText}>Add Product</Text>
              </Pressable>
              <Pressable
                style={styles.toolTile}
                onPress={() => router.push("/logistics")}
              >
                <Ionicons name="cube-outline" size={22} color={COLORS.brandPurple} />
                <Text style={styles.toolText}>Dispatch Pickup</Text>
              </Pressable>
              <Pressable
                style={styles.toolTile}
                onPress={() =>
                  Alert.alert(
                    "Payout Summary",
                    `Estimated net payout after 5% platform fee: ${formatLkr(totalRevenue * 0.95)}`
                  )
                }
              >
                <Ionicons name="wallet-outline" size={22} color={COLORS.commitmentGreen} />
                <Text style={styles.toolText}>Payouts</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Recent Seller Orders ({orders.length})</Text>
            {orders.length === 0 ? (
              <Text style={styles.emptyText}>No seller orders found yet.</Text>
            ) : (
              orders.map((order) => {
                const status = order.status || "Seller Confirmation";
                const canAdvance = Boolean(NEXT_STATUS[status]);
                return (
                  <View key={order.id} style={styles.orderRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.orderId}>Order #{order.id.slice(0, 8)}</Text>
                      <Text style={styles.orderMeta}>
                        {formatLkr(Number(order.total ?? order.total_amount ?? 0))} ·{" "}
                        {order.payment_method || "COD"}
                      </Text>
                      <Text style={styles.orderStatus}>{status}</Text>
                    </View>
                    {canAdvance ? (
                      <Pressable
                        style={styles.advanceBtn}
                        onPress={() => advanceOrderStatus(order)}
                      >
                        <Text style={styles.advanceBtnText}>
                          {NEXT_STATUS[status]}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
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
  storeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#0F172A",
    borderRadius: RADII.lg,
    padding: 16,
  },
  storeIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  storeName: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
  storeMeta: { fontSize: 12, color: "#CBD5E1", marginTop: 2 },
  setupBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  setupBtnText: { fontSize: 12, fontWeight: "800", color: "#0F172A" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard: {
    width: "48%",
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 14,
    gap: 4,
  },
  kpiLabel: { fontSize: 12, color: COLORS.inkSubtle, fontWeight: "600" },
  kpiVal: { fontSize: 18, fontWeight: "900", color: COLORS.ink },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  toolsRow: { flexDirection: "row", gap: 10 },
  toolTile: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: 14,
  },
  toolText: { fontSize: 12, fontWeight: "700", color: COLORS.ink },
  emptyText: { fontSize: 13, color: COLORS.inkSubtle },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: 12,
  },
  orderId: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  orderMeta: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  orderStatus: { fontSize: 11.5, fontWeight: "700", color: COLORS.brandRed, marginTop: 2 },
  advanceBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  advanceBtnText: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "800" },
});
