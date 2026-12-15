import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  StoreProduct,
  formatLkr,
  getProductImage,
  getProductPrice,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

interface StoreGroup {
  name: string;
  rating: string;
  positiveFigures: string;
  products: StoreProduct[];
}

export default function TopStoresScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [activeTab, setActiveTab] = useState<"sales" | "repeat" | "reviews">("reviews");
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { products: loaded } = await fetchStoreProducts(60);
      setProducts(loaded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const stores = useMemo<StoreGroup[]>(() => {
    const map = new Map<string, StoreProduct[]>();
    for (const p of products) {
      const rawName =
        typeof p.store_name === "string" && p.store_name.trim().length > 0
          ? p.store_name.trim()
          : "KCD Official Store";
      const list = map.get(rawName) ?? [];
      list.push(p);
      map.set(rawName, list);
    }
    if (map.size === 0) {
      return [];
    }
    const entries = Array.from(map.entries()).map(([name, items], idx) => ({
      name,
      rating: idx === 0 ? "5.0 · 6-year store" : "4.9 · 5-year store",
      positiveFigures: idx === 0 ? "8,117 Positive review figures" : "8,109 Positive review figures",
      products: items,
    }));
    if (activeTab === "sales") {
      return [...entries].reverse();
    }
    return entries;
  }, [products, activeTab]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color="#FDE68A" />
          </Pressable>
          <Text style={styles.headerLabel}>Top stores on KCD Express</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.titleRow}>
          <Ionicons name="leaf" size={22} color="#FDE68A" />
          <Text style={styles.mainTitle}>Featured Stores{"\n"}Ranking List</Text>
          <Ionicons name="leaf" size={22} color="#FDE68A" style={{ transform: [{ scaleX: -1 }] }} />
        </View>
        <Text style={styles.subTitle}>Store positive reviews ranking in the last 90 days</Text>

        <View style={styles.tabRow}>
          {(
            [
              { id: "sales", label: "Top sales" },
              { id: "repeat", label: "Top repeat sales" },
              { id: "reviews", label: "Top reviews" },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <Pressable
                key={t.id}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
                onPress={() => setActiveTab(t.id)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#FDE68A" />
          </View>
        ) : stores.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No stores loaded yet.</Text>
          </View>
        ) : (
          stores.map((store, idx) => {
            const mainItem = store.products[0];
            const sideItems = store.products.slice(1, 3);
            const isGold = idx === 0;
            return (
              <View
                key={store.name}
                style={[styles.storeCard, isGold ? styles.storeCardGold : styles.storeCardSlate]}
              >
                <View style={styles.rankBar}>
                  <View style={[styles.topBadge, isGold ? styles.topBadgeGold : styles.topBadgeSlate]}>
                    <Text style={styles.topBadgeText}>Top{idx + 1}</Text>
                  </View>
                  <View style={styles.reviewPill}>
                    <Ionicons name="thumbs-up" size={12} color="#F59E0B" />
                    <Text style={styles.reviewPillText}>{store.positiveFigures}</Text>
                  </View>
                </View>

                <View style={styles.storeInfoRow}>
                  <View style={styles.storeLogo}>
                    <Ionicons name="storefront" size={18} color={COLORS.ink} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.storeName} numberOfLines={1}>
                      {store.name}
                    </Text>
                    <Text style={styles.storeMeta}>★ {store.rating}</Text>
                  </View>
                  <Pressable
                    style={styles.visitBtn}
                    onPress={() => router.push(`/store/${encodeURIComponent(store.name)}`)}
                  >
                    <Text style={styles.visitBtnText}>Visit store</Text>
                  </Pressable>
                </View>

                <View style={styles.showcaseRow}>
                  {mainItem ? (
                    <Pressable
                      style={styles.bigTile}
                      onPress={() => router.push(`/product/${mainItem.id}`)}
                    >
                      {getProductImage(mainItem) ? (
                        <Image
                          source={{ uri: getProductImage(mainItem) }}
                          style={styles.bigImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={[styles.bigImg, styles.imgPlaceholder]} />
                      )}
                      <View style={styles.priceOverlay}>
                        <Text style={styles.priceOverlayText}>
                          {formatLkr(getProductPrice(mainItem))}
                        </Text>
                      </View>
                    </Pressable>
                  ) : null}

                  <View style={styles.sideCol}>
                    {sideItems.map((item) => (
                      <Pressable
                        key={item.id}
                        style={styles.smallTile}
                        onPress={() => router.push(`/product/${item.id}`)}
                      >
                        {getProductImage(item) ? (
                          <Image
                            source={{ uri: getProductImage(item) }}
                            style={styles.smallImg}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={[styles.smallImg, styles.imgPlaceholder]} />
                        )}
                        <View style={styles.priceOverlaySmall}>
                          <Text style={styles.priceOverlayTextSmall}>
                            {formatLkr(getProductPrice(item))}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#1C140D" },
  header: { paddingHorizontal: 14, paddingTop: 8, gap: 10 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLabel: { fontSize: 16, fontWeight: "800", color: "#FEF3C7" },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    marginTop: 4,
  },
  mainTitle: {
    fontSize: 21,
    fontWeight: "900",
    color: "#FEF3C7",
    textAlign: "center",
    lineHeight: 26,
  },
  subTitle: { fontSize: 12, color: "#D6D3D1", textAlign: "center" },
  tabRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.12)",
    marginTop: 4,
  },
  tabBtn: { paddingVertical: 10, borderBottomWidth: 2.5, borderBottomColor: "transparent" },
  tabBtnActive: { borderBottomColor: "#FDE68A" },
  tabText: { fontSize: 13.5, color: "#A8A29E", fontWeight: "600" },
  tabTextActive: { color: "#FFFFFF", fontWeight: "800" },
  content: { padding: 12, gap: 12, paddingBottom: 28 },
  centered: { paddingVertical: 40, alignItems: "center" },
  emptyBox: { padding: 24, alignItems: "center" },
  emptyText: { color: "#D6D3D1", fontSize: 14 },
  storeCard: { borderRadius: 16, padding: 12, gap: 10 },
  storeCardGold: { backgroundColor: "#8C6D46" },
  storeCardSlate: { backgroundColor: "#64748B" },
  rankBar: { flexDirection: "row", alignItems: "center", gap: 8 },
  topBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  topBadgeGold: { backgroundColor: "#FDE68A" },
  topBadgeSlate: { backgroundColor: "#E2E8F0" },
  topBadgeText: { fontSize: 12.5, fontWeight: "900", color: COLORS.ink },
  reviewPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.22)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  reviewPillText: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "600" },
  storeInfoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  storeLogo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  storeName: { fontSize: 15, fontWeight: "800", color: "#FFFFFF" },
  storeMeta: { fontSize: 12, color: "#FEF3C7", fontWeight: "600" },
  visitBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  visitBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  showcaseRow: { flexDirection: "row", gap: 8, height: 196 },
  bigTile: {
    flex: 1.5,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    position: "relative",
  },
  bigImg: { width: "100%", height: "100%" },
  sideCol: { flex: 1, gap: 8 },
  smallTile: {
    flex: 1,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    position: "relative",
  },
  smallImg: { width: "100%", height: "100%" },
  imgPlaceholder: { backgroundColor: COLORS.surfaceMuted },
  priceOverlay: {
    position: "absolute",
    left: 8,
    bottom: 8,
    backgroundColor: "rgba(17,24,39,0.78)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priceOverlayText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  priceOverlaySmall: {
    position: "absolute",
    left: 6,
    bottom: 6,
    backgroundColor: "rgba(17,24,39,0.78)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  priceOverlayTextSmall: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
});
