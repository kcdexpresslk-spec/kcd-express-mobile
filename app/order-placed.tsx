import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  StoreProduct,
  formatLkr,
  getProductImage,
  getProductPrice,
  getProductTitle,
} from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function OrderPlacedScreen() {
  const { orderId, total, method, address } = useLocalSearchParams<{
    orderId?: string;
    total?: string;
    method?: string;
    address?: string;
  }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const [moreItems, setMoreItems] = useState<StoreProduct[]>([]);

  const loadMore = useCallback(async () => {
    const { products: loaded } = await fetchStoreProducts(10);
    setMoreItems(loaded);
  }, []);

  useEffect(() => {
    void loadMore();
  }, [loadMore]);

  const numericTotal = Number(total ?? 0);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.replace("/(tabs)")} hitSlop={8}>
          <Ionicons name="close" size={24} color={COLORS.ink} />
        </Pressable>
        <Pressable onPress={() => router.replace("/(tabs)")}>
          <Text style={styles.homeLink}>Home</Text>
        </Pressable>
      </View>

      <FlatList
        data={moreItems}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={styles.confirmCard}>
              <Text style={styles.heading}>Pay at your address</Text>
              <View style={styles.amountRow}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Ionicons name="cash-outline" size={18} color="#2563EB" />
                  <Text style={styles.methodLabel}>{method || "Cash on Delivery"}:</Text>
                </View>
                <Text style={styles.amountVal}>{formatLkr(numericTotal)}</Text>
              </View>
              <Text style={styles.hint}>Please have this amount ready on delivery day.</Text>

              <View style={styles.addrRow}>
                <Ionicons name="location-outline" size={16} color="#2563EB" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrTitle}>Shipping Address</Text>
                  <Text style={styles.addrSub}>{address || "Saved delivery address"}</Text>
                </View>
              </View>

              <Pressable
                style={styles.viewOrderBtn}
                onPress={() =>
                  orderId
                    ? router.replace(`/order/${orderId}`)
                    : router.replace("/(tabs)/account")
                }
              >
                <Text style={styles.viewOrderText}>View Order</Text>
              </Pressable>
            </View>

            <View style={styles.gemsCard}>
              <Ionicons name="diamond" size={34} color="#A855F7" />
              <View style={{ flex: 1 }}>
                <Text style={styles.gemsTitle}>
                  Congrats! You've won <Text style={{ color: "#EC4899" }}>2500 Gems!</Text>
                </Text>
                <Text style={styles.gemsSub}>Save up to 50% off with Gems</Text>
              </View>
              <Pressable style={styles.collectBtn} onPress={() => router.push("/gems")}>
                <Text style={styles.collectText}>Collect</Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const img = getProductImage(item);
          return (
            <Pressable
              style={styles.recCard}
              onPress={() => router.push(`/product/${item.id}`)}
            >
              {img ? (
                <Image source={{ uri: img }} style={styles.recImg} resizeMode="cover" />
              ) : (
                <View style={[styles.recImg, styles.placeholder]} />
              )}
              <View style={{ padding: 8, gap: 4 }}>
                <Text style={styles.recTitle} numberOfLines={2}>
                  {getProductTitle(item)}
                </Text>
                <View style={styles.recBottom}>
                  <Text style={styles.recPrice}>{formatLkr(getProductPrice(item))}</Text>
                  <Pressable
                    style={styles.plusBtn}
                    onPress={(e) => {
                      e.stopPropagation();
                      addToCart(item);
                    }}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
  },
  homeLink: { fontSize: 15, fontWeight: "600", color: COLORS.inkMuted },
  content: { padding: 12, gap: 10, paddingBottom: 24 },
  gridRow: { gap: 10 },
  confirmCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  heading: { fontSize: 22, fontWeight: "900", color: COLORS.ink },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  methodLabel: { fontSize: 14.5, fontWeight: "700", color: COLORS.ink },
  amountVal: { fontSize: 16.5, fontWeight: "900", color: "#EC4899" },
  hint: { fontSize: 12.5, color: COLORS.inkSubtle },
  addrRow: {
    flexDirection: "row",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  addrTitle: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  addrSub: { fontSize: 12.5, color: COLORS.inkSubtle },
  viewOrderBtn: {
    marginTop: 6,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  viewOrderText: { fontSize: 14.5, fontWeight: "700", color: COLORS.ink },
  gemsCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  gemsTitle: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  gemsSub: { fontSize: 11.5, color: COLORS.inkSubtle },
  collectBtn: {
    backgroundColor: "#EC4899",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  collectText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  recCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    overflow: "hidden",
  },
  recImg: { width: "100%", height: 140 },
  placeholder: { backgroundColor: COLORS.surfaceMuted },
  recTitle: { fontSize: 12.5, fontWeight: "600", color: COLORS.ink, minHeight: 32 },
  recBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  recPrice: { fontSize: 14, fontWeight: "900", color: "#EC4899" },
  plusBtn: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: "#EC4899",
    alignItems: "center",
    justifyContent: "center",
  },
});
