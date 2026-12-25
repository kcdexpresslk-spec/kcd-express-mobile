import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ENTITY_NAMES, StoreOrder, formatLkr } from "@/config/storefront";
import { getEntityClient } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

const ORDER_STEPS = [
  "Pending Payment",
  "Payment Confirmed",
  "Seller Confirmation",
  "Processing",
  "Ready for Pickup",
  "Shipped",
  "In Transit",
  "Out for Delivery",
  "Delivered",
] as const;

function getOrderStepIndex(status?: string): number {
  if (!status) return 2;
  const normalized = status.trim().toLowerCase();
  const exactIdx = ORDER_STEPS.findIndex((s) => s.toLowerCase() === normalized);
  if (exactIdx >= 0) return exactIdx;
  if (normalized.includes("pack")) return 3;
  if (normalized.includes("pickup")) return 4;
  if (normalized.includes("ship")) return 5;
  if (normalized.includes("transit")) return 6;
  if (normalized.includes("delivery")) return 7;
  if (normalized.includes("deliver")) return 8;
  return 2;
}

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<StoreOrder | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const entity = getEntityClient<StoreOrder>(ENTITY_NAMES.Order);
      const doc = await entity.get(String(id));
      setOrder(doc);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.brandRed} />
      </SafeAreaView>
    );
  }

  const total = Number(order?.total ?? order?.total_amount ?? 0);
  const currentStepIdx = getOrderStepIndex(order?.status);
  const subOrders = Array.isArray((order as any)?.sub_orders)
    ? ((order as any).sub_orders as Array<{
        seller_name: string;
        status: string;
        subtotal: number;
        shipping_fee: number;
        tracking_code?: string;
      }>)
    : [];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Order Details</Text>
        <Pressable onPress={() => router.push("/(tabs)/cart")} hitSlop={8}>
          <Ionicons name="cart-outline" size={22} color={COLORS.ink} />
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={styles.statusBanner}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.statusTitle}>{order?.status || "Seller to Pack"}</Text>
            <Text style={styles.statusSub}>
              Payment method: {order?.payment_method || "Cash on Delivery"}.{"\n"}We will be packing your parcel soon!
            </Text>
          </View>
          <Ionicons name="cube-outline" size={44} color="#EA580C" />
        </View>

        <View style={styles.card}>
          <View style={styles.addrRow}>
            <Ionicons name="location-outline" size={17} color="#2563EB" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.addrName}>
                {order?.shipping_address?.name || "Customer"}  {order?.shipping_address?.phone || ""}
              </Text>
              <Text style={styles.addrText}>
                {order?.shipping_address?.address || "Shipping address saved with order"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.storeRow}>
            <Ionicons name="storefront-outline" size={17} color={COLORS.ink} />
            <Text style={styles.storeName}>KCD EXPRESS STORE</Text>
            <Ionicons name="chevron-forward" size={15} color={COLORS.inkLight} />
          </View>

          {(order?.items ?? []).map((item, idx) => (
            <View key={`${item.product_id}-${idx}`} style={styles.itemRow}>
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.placeholder]} />
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.name}
                </Text>
                {item.variant ? (
                  <View style={styles.variantChip}>
                    <Text style={styles.variantChipText}>Option: {item.variant}</Text>
                  </View>
                ) : null}
                <View style={styles.priceQtyRow}>
                  <Text style={styles.itemPrice}>{formatLkr(item.price)}</Text>
                  <Text style={styles.qtyText}>Qty: {item.quantity}</Text>
                </View>
              </View>
            </View>
          ))}

          <View style={styles.actionsRow}>
            <Pressable
              style={styles.cancelBtn}
              onPress={() => Alert.alert("Order Support", "Contact seller to request cancellation.")}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.chatSellerRow}
            onPress={() => router.push("/store/KCD%20Express%20Store")}
          >
            <Ionicons name="chatbubble-ellipses" size={16} color={COLORS.brandRed} />
            <Text style={styles.chatSellerText}>Chat with Seller ›</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.timelineTitle}>Order Tracking Timeline</Text>
          <View style={styles.timelineList}>
            {ORDER_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <View key={step} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        reached && styles.timelineDotActive,
                        isCurrent && styles.timelineDotCurrent,
                      ]}
                    />
                    {idx < ORDER_STEPS.length - 1 ? (
                      <View
                        style={[
                          styles.timelineLine,
                          idx < currentStepIdx && styles.timelineLineActive,
                        ]}
                      />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.timelineLabel,
                      reached && styles.timelineLabelActive,
                      isCurrent && styles.timelineLabelCurrent,
                    ]}
                  >
                    {step}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {subOrders.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.timelineTitle}>Seller Shipments ({subOrders.length})</Text>
            {subOrders.map((sub, idx) => (
              <View key={`${sub.seller_name}-${idx}`} style={styles.subOrderBox}>
                <View style={styles.subOrderTop}>
                  <Text style={styles.subOrderSeller}>{sub.seller_name}</Text>
                  <Text style={styles.subOrderStatus}>{sub.status}</Text>
                </View>
                <Text style={styles.subOrderMeta}>
                  Items: {formatLkr(sub.subtotal)} · Shipping: {sub.shipping_fee === 0 ? "Free" : formatLkr(sub.shipping_fee)}
                </Text>
                {sub.tracking_code ? (
                  <Text style={styles.subOrderTrack}>KCD Express Waybill: {sub.tracking_code}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total</Text>
            <Text style={styles.summaryVal}>{formatLkr(total)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Order No.</Text>
            <Text style={styles.orderNo}>{order?.id || id}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          style={styles.returnBtn}
          onPress={() => router.push(`/tracking/${encodeURIComponent(order?.id || String(id))}` as any)}
        >
          <Text style={styles.returnBtnText}>Track Parcel</Text>
        </Pressable>
        <Pressable
          style={styles.returnBtn}
          onPress={() => router.push(`/return-request?orderId=${encodeURIComponent(order?.id || String(id))}` as any)}
        >
          <Text style={styles.returnBtnText}>Return / Refund</Text>
        </Pressable>
        <Pressable
          style={styles.changeAddrBtn}
          onPress={() => router.push("/support")}
        >
          <Text style={styles.changeAddrText}>Order Support</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  content: { gap: 10, paddingBottom: 18 },
  statusBanner: {
    backgroundColor: "#FFF1F2",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusTitle: { fontSize: 21, fontWeight: "900", color: COLORS.ink },
  statusSub: { fontSize: 12.5, color: COLORS.inkMuted, lineHeight: 18 },
  card: { backgroundColor: COLORS.surface, padding: 14, gap: 10 },
  addrRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  addrName: { fontSize: 14.5, fontWeight: "800", color: COLORS.ink },
  addrText: { fontSize: 13, color: COLORS.inkSubtle },
  storeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  storeName: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  itemRow: { flexDirection: "row", gap: 12 },
  thumb: { width: 78, height: 78, borderRadius: 8 },
  placeholder: { backgroundColor: COLORS.surfaceMuted },
  itemName: { fontSize: 13.5, fontWeight: "600", color: COLORS.ink },
  variantChip: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  variantChipText: { fontSize: 11.5, color: COLORS.inkSubtle },
  priceQtyRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemPrice: { fontSize: 14.5, fontWeight: "800", color: COLORS.ink },
  qtyText: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  actionsRow: { alignItems: "flex-end" },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  cancelBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.inkMuted },
  chatSellerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    paddingTop: 10,
  },
  chatSellerText: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { fontSize: 14, color: COLORS.inkMuted, fontWeight: "600" },
  summaryVal: { fontSize: 16, fontWeight: "900", color: COLORS.ink },
  orderNo: { fontSize: 13, color: COLORS.inkMuted, fontWeight: "600" },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 12,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  returnBtn: {
    borderWidth: 1,
    borderColor: COLORS.brandRed,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  returnBtnText: { fontSize: 13.5, fontWeight: "700", color: COLORS.brandRed },
  timelineTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  timelineList: { marginTop: 4 },
  timelineRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, minHeight: 28 },
  timelineRail: { alignItems: "center", width: 16 },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.border,
    marginTop: 4,
  },
  timelineDotActive: { backgroundColor: COLORS.commitmentGreen },
  timelineDotCurrent: { backgroundColor: COLORS.brandRed, width: 12, height: 12, borderRadius: 6 },
  timelineLine: { width: 2, height: 18, backgroundColor: COLORS.border, marginTop: 2 },
  timelineLineActive: { backgroundColor: COLORS.commitmentGreen },
  timelineLabel: { fontSize: 12.5, color: COLORS.inkLight, fontWeight: "500" },
  timelineLabelActive: { color: COLORS.inkMuted, fontWeight: "600" },
  timelineLabelCurrent: { color: COLORS.brandRed, fontWeight: "800" },
  subOrderBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    gap: 3,
  },
  subOrderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subOrderSeller: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  subOrderStatus: { fontSize: 11.5, fontWeight: "700", color: COLORS.brandRed },
  subOrderMeta: { fontSize: 12, color: COLORS.inkMuted },
  subOrderTrack: { fontSize: 11.5, fontWeight: "700", color: "#2563EB" },
  changeAddrBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  changeAddrText: { fontSize: 13.5, fontWeight: "700", color: COLORS.inkMuted },
});
