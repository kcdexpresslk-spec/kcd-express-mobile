import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { ENTITY_NAMES, StoreOrder, formatLkr } from "@/config/storefront";
import { getEntityClient } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function OrdersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const entity = getEntityClient<StoreOrder>(ENTITY_NAMES.Order);
      const list = await entity.filter({ user_id: user.id }, "-created_date", 50, 0);
      setOrders(Array.isArray(list) ? list : []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.brandRed} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {!user ? (
            <View style={styles.emptyCard}>
              <Ionicons name="receipt-outline" size={42} color={COLORS.inkLight} />
              <Text style={styles.emptyTitle}>Sign in to view orders</Text>
              <Pressable style={styles.primaryButton} onPress={() => router.push("/login")}>
                <Text style={styles.primaryText}>Sign in</Text>
              </Pressable>
            </View>
          ) : orders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="cube-outline" size={42} color={COLORS.inkLight} />
              <Text style={styles.emptyTitle}>No orders yet</Text>
            </View>
          ) : (
            orders.map((order) => (
              <Pressable
                key={order.id}
                style={styles.orderCard}
                onPress={() => router.push(`/order/${order.id}`)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderId}>Order #{order.id.slice(0, 8)}</Text>
                  <Text style={styles.orderStatus}>{order.status || "Seller to Pack"}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.orderTotal}>
                    {formatLkr(Number(order.total ?? order.total_amount ?? 0))}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", padding: 14, gap: 10 },
  emptyCard: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    gap: 14,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  primaryButton: {
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  primaryText: { color: "#FFFFFF", fontWeight: "800" },
  orderCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 14,
  },
  orderId: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  orderStatus: { marginTop: 4, fontSize: 12.5, color: COLORS.commitmentGreen },
  orderTotal: { marginBottom: 4, fontSize: 14, fontWeight: "800", color: COLORS.ink },
});
