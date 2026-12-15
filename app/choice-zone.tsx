import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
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

const TOP_TABS = ["Choice Deals", "Health & Beauty", "Lifestyle", "Groceries"] as const;
const SUB_PILLS = ["Top Deals", "Below Rs. 2,000", "New Arrivals"] as const;

export default function ChoiceZoneScreen() {
  const router = useRouter();
  const { items, subtotal, addToCart } = useCart();

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTab, setSelectedTab] = useState<(typeof TOP_TABS)[number]>("Choice Deals");
  const [selectedPill, setSelectedPill] = useState<(typeof SUB_PILLS)[number]>("Top Deals");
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchesTab = (product: StoreProduct) => {
      if (selectedTab === "Choice Deals") return product.is_choice !== false;
      const category = String(product.category ?? "").toLowerCase();
      if (selectedTab === "Health & Beauty") {
        return category.includes("health") || category.includes("beauty");
      }
      if (selectedTab === "Lifestyle") {
        return ["lifestyle", "home", "sport", "toy"].some((word) => category.includes(word));
      }
      return category.includes("grocer") || category.includes("food");
    };
    const matchesPill = (product: StoreProduct) => {
      if (selectedPill === "Below Rs. 2,000") return getProductPrice(product) <= 2000;
      if (selectedPill === "Top Deals") {
        return Boolean(product.original_price || product.discount_percent || product.is_super_deal);
      }
      return typeof product.created_date === "string" && Number.isFinite(Date.parse(product.created_date));
    };
    const result = products.filter((p) => {
      const title = getProductTitle(p).toLowerCase();
      return (!q || title.includes(q)) && matchesTab(p) && matchesPill(p);
    });
    if (selectedPill === "New Arrivals") {
      result.sort(
        (a, b) => Date.parse(String(b.created_date)) - Date.parse(String(a.created_date))
      );
    }
    return result;
  }, [products, search, selectedTab, selectedPill]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.orangeHeader}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={23} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.brandTitle}>KCD Choice</Text>
          <View style={styles.searchPill}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search Choice..."
              placeholderTextColor={COLORS.inkSubtle}
              value={search}
              onChangeText={setSearch}
            />
            <View style={styles.yellowSearchBtn}>
              <Ionicons name="search" size={14} color={COLORS.ink} />
            </View>
          </View>
        </View>

        <View style={styles.perkBanner}>
          <Text style={styles.perkBannerText}>
            Buy 4 for Free Shipping  ·  Buy 5 to Get Free Gift
          </Text>
        </View>

        <View style={styles.voucherCard}>
          <View style={styles.voucherLeft}>
            <Text style={styles.voucherOff}>4% OFF</Text>
            <Text style={styles.voucherMin}>Min. Spend Rs. 999</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.voucherTitle}>CHOICE Deals Voucher</Text>
            <Text style={styles.voucherDates}>Valid on Choice items</Text>
          </View>
          <Pressable
            style={[styles.collectBtn, styles.collectBtnDone]}
            disabled
          >
            <Text style={styles.collectText}>Coming soon</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.whiteBody}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabStrip}
        >
          {TOP_TABS.map((t) => {
            const active = selectedTab === t;
            return (
              <Pressable
                key={t}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setSelectedTab(t)}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{t}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subStrip}
        >
          {SUB_PILLS.map((p) => {
            const active = selectedPill === p;
            return (
              <Pressable
                key={p}
                style={[styles.subPill, active && styles.subPillActive]}
                onPress={() => setSelectedPill(p)}
              >
                <Text style={[styles.subPillText, active && styles.subPillTextActive]}>{p}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#EA580C" />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.gridContent}
            renderItem={({ item }) => {
              const img = getProductImage(item);
              return (
                <Pressable
                  style={styles.card}
                  onPress={() => router.push(`/product/${item.id}`)}
                >
                  <View style={styles.imgWrap}>
                    {img ? (
                      <Image source={{ uri: img }} style={styles.cardImg} resizeMode="cover" />
                    ) : (
                      <View style={[styles.cardImg, styles.placeholder]} />
                    )}
                    <View style={styles.freeDeliveryRibbon}>
                      <Ionicons name="car" size={11} color="#FFFFFF" />
                      <Text style={styles.freeDeliveryText}>FREE DELIVERY</Text>
                    </View>
                  </View>
                  <View style={styles.cardBody}>
                    <View style={styles.choiceRow}>
                      <View style={styles.choiceTag}>
                        <Text style={styles.choiceTagText}>CHOICE</Text>
                      </View>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {getProductTitle(item)}
                      </Text>
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>{formatLkr(getProductPrice(item))}</Text>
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
        )}
      </View>

      <View style={styles.footerBar}>
        <Text style={styles.footerInfo}>
          Buy 4 for <Text style={{ fontWeight: "800" }}>Free Shipping</Text>, Buy 5 get{" "}
          <Text style={{ fontWeight: "800" }}>1 Free Gift</Text>
        </Text>
        <View style={styles.footerActions}>
          <Pressable
            style={styles.basketBadge}
            onPress={() => router.push("/(tabs)/cart")}
          >
            <Ionicons name="cart" size={20} color={COLORS.ink} />
            <Text style={styles.basketCount}>{items.length}</Text>
          </Pressable>
          <Text style={styles.footerTotal}>{formatLkr(subtotal)}</Text>
          <Pressable
            style={[styles.checkoutBtn, items.length > 0 && styles.checkoutBtnActive]}
            disabled={items.length === 0}
            onPress={() => router.push("/checkout")}
          >
            <Text style={[styles.checkoutText, items.length > 0 && { color: "#FFFFFF" }]}>
              Check Out
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#EA580C" },
  orangeHeader: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 14, gap: 10 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandTitle: { fontSize: 17, fontWeight: "900", color: "#FFFFFF" },
  searchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingLeft: 10,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.ink, paddingVertical: 6 },
  yellowSearchBtn: {
    backgroundColor: COLORS.brandYellow,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  },
  perkBanner: {
    backgroundColor: "#FEF9C3",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  perkBannerText: { fontSize: 11.5, fontWeight: "700", color: COLORS.ink },
  voucherCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  voucherLeft: { paddingRight: 10, borderRightWidth: 1, borderRightColor: COLORS.border },
  voucherOff: { fontSize: 16, fontWeight: "900", color: "#DB2777" },
  voucherMin: { fontSize: 10.5, color: COLORS.inkSubtle },
  voucherTitle: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  voucherDates: { fontSize: 11, color: COLORS.inkSubtle },
  collectBtn: {
    backgroundColor: "#EC4899",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  collectBtnDone: { backgroundColor: "#9CA3AF" },
  collectText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "800" },
  whiteBody: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 10,
  },
  tabStrip: { paddingHorizontal: 12, gap: 8, paddingBottom: 8 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { borderColor: "#EA580C", backgroundColor: "#FFF7ED" },
  catChipText: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkMuted },
  catChipTextActive: { color: "#EA580C", fontWeight: "800" },
  subStrip: { paddingHorizontal: 12, gap: 8, paddingBottom: 10 },
  subPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  subPillActive: { backgroundColor: "#FFEDD5" },
  subPillText: { fontSize: 11.5, color: COLORS.inkMuted, fontWeight: "600" },
  subPillTextActive: { color: "#C2410C", fontWeight: "800" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  gridContent: { paddingHorizontal: 12, paddingBottom: 16, gap: 10 },
  gridRow: { gap: 10 },
  card: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  imgWrap: { position: "relative" },
  cardImg: { width: "100%", height: 132 },
  placeholder: { backgroundColor: COLORS.surfaceMuted },
  freeDeliveryRibbon: {
    position: "absolute",
    left: 0,
    bottom: 0,
    backgroundColor: "#047857",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderTopRightRadius: 6,
  },
  freeDeliveryText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "800" },
  cardBody: { padding: 8, gap: 6 },
  choiceRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  choiceTag: {
    backgroundColor: COLORS.choiceYellow,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  choiceTagText: { fontSize: 9.5, fontWeight: "900", color: COLORS.ink },
  cardTitle: { flex: 1, fontSize: 12.5, fontWeight: "600", color: COLORS.ink },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  price: { fontSize: 14, fontWeight: "900", color: "#EA580C" },
  plusBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  footerBar: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
  },
  footerInfo: { fontSize: 11.5, color: COLORS.ink, textAlign: "center" },
  footerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  basketBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.choiceYellow,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  basketCount: { fontSize: 12, fontWeight: "900", color: COLORS.ink },
  footerTotal: { flex: 1, fontSize: 17, fontWeight: "900", color: "#EA580C" },
  checkoutBtn: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
  },
  checkoutBtnActive: { backgroundColor: COLORS.brandRed },
  checkoutText: { fontSize: 14, fontWeight: "800", color: COLORS.inkLight },
});
