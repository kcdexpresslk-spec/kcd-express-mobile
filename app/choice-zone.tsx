import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Keyboard,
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
  isProductOnDeal,
  matchesProductSearch,
} from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";

const TOP_TABS = ["Choice Deals", "Health & Beauty", "Lifestyle", "Groceries"] as const;
const SUB_PILLS = ["Top Deals", "Below Rs. 2,000", "New Arrivals"] as const;

function matchesChoiceTab(product: StoreProduct, selectedTab: (typeof TOP_TABS)[number]): boolean {
  if (selectedTab === "Choice Deals") return product.is_choice === true;
  const category = String(product.category ?? "").toLowerCase();
  if (selectedTab === "Health & Beauty") {
    return category.includes("health") || category.includes("beauty");
  }
  if (selectedTab === "Lifestyle") {
    return ["lifestyle", "home", "sport", "toy"].some((word) => category.includes(word));
  }
  return category.includes("grocer") || category.includes("food");
}

export default function ChoiceZoneScreen() {
  const router = useRouter();
  const { items, subtotal, addToCart } = useCart();
  const { width } = useResponsiveLayout();
  const isCompact = width < 380;
  const productImageHeight = Math.min(180, Math.max(112, width * 0.34));

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTab, setSelectedTab] = useState<(typeof TOP_TABS)[number]>("Choice Deals");
  const [selectedPill, setSelectedPill] = useState<(typeof SUB_PILLS)[number]>("Top Deals");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { products: loaded } = await fetchStoreProducts(60);
      setProducts(loaded);
    } catch (error: unknown) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load Choice products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const matchesPill = (product: StoreProduct) => {
      if (selectedPill === "Below Rs. 2,000") return getProductPrice(product) <= 2000;
      if (selectedPill === "Top Deals") {
        return isProductOnDeal(product);
      }
      return typeof product.created_date === "string" && Number.isFinite(Date.parse(product.created_date));
    };
    const matchingProducts = products.filter((p) => {
      return matchesProductSearch(p, search) && matchesChoiceTab(p, selectedTab);
    });
    const deals = matchingProducts.filter(matchesPill);
    const result =
      selectedPill === "Top Deals" && deals.length === 0 ? matchingProducts : deals;
    if (selectedPill === "New Arrivals") {
      result.sort(
        (a, b) => Date.parse(String(b.created_date)) - Date.parse(String(a.created_date))
      );
    }
    return result;
  }, [products, search, selectedTab, selectedPill]);
  const searchableProducts = useMemo(
    () => products.filter((product) => matchesChoiceTab(product, selectedTab)),
    [products, selectedTab]
  );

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
              onChangeText={(value) => {
                setSearch(value);
                setShowSearchSuggestions(Boolean(value.trim()));
              }}
              onFocus={() => setShowSearchSuggestions(Boolean(search.trim()))}
              onSubmitEditing={() => {
                Keyboard.dismiss();
                setShowSearchSuggestions(false);
              }}
              returnKeyType="search"
            />
            <Pressable
              style={styles.yellowSearchBtn}
              onPress={() => {
                Keyboard.dismiss();
                setShowSearchSuggestions(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Search Choice products"
            >
              <Ionicons name="search" size={14} color={COLORS.ink} />
            </Pressable>
          </View>
        </View>

        <View style={styles.perkBanner}>
          <Text style={styles.perkBannerText}>
            Buy 4 for Free Shipping  ·  Buy 5 to Get Free Gift
          </Text>
        </View>

        <View style={[styles.voucherCard, isCompact && styles.voucherCardCompact]}>
          <View style={[styles.voucherLeft, isCompact && styles.voucherLeftCompact]}>
            <Text style={styles.voucherOff}>4% OFF</Text>
            <Text style={styles.voucherMin}>Min. Spend Rs. 999</Text>
          </View>
          <View style={styles.voucherInfo}>
            <Text style={styles.voucherTitle} numberOfLines={1} adjustsFontSizeToFit>
              CHOICE Deals Voucher
            </Text>
            <Text style={styles.voucherDates} numberOfLines={1} adjustsFontSizeToFit>
              Valid on Choice items
            </Text>
          </View>
          <Pressable
            style={[
              styles.collectBtn,
              styles.collectBtnDone,
              isCompact && styles.collectBtnCompact,
            ]}
            disabled
          >
            <Text style={styles.collectText} numberOfLines={1} adjustsFontSizeToFit>
              Coming soon
            </Text>
          </Pressable>
        </View>
      </View>

      <ProductSearchSuggestions
        products={searchableProducts}
        query={search}
        visible={showSearchSuggestions}
        onSelectProduct={(product) => {
          Keyboard.dismiss();
          setShowSearchSuggestions(false);
          router.push(`/product/${product.id}`);
        }}
        onSeeAll={() => {
          Keyboard.dismiss();
          setShowSearchSuggestions(false);
        }}
      />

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
          <ProductGridSkeleton columns={2} rows={4} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.gridContent}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  {loadError ?? "No products match these filters. Try another category or filter."}
                </Text>
                {loadError ? (
                  <Pressable style={styles.retryButton} onPress={() => void loadProducts()}>
                    <Text style={styles.retryText}>Try again</Text>
                  </Pressable>
                ) : null}
              </View>
            }
            renderItem={({ item }) => {
              const img = getProductImage(item);
              return (
                <Pressable
                  style={styles.card}
                  onPress={() => router.push(`/product/${item.id}`)}
                >
                  <View style={styles.imgWrap}>
                    {img ? (
                      <Image
                        source={{ uri: img }}
                        style={[styles.cardImg, { height: productImageHeight }]}
                        resizeMode="contain"
                      />
                    ) : (
                      <View
                        style={[
                          styles.cardImg,
                          { height: productImageHeight },
                          styles.placeholder,
                        ]}
                      />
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
  topRow: { flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  brandTitle: { fontSize: 17, fontWeight: "900", color: "#FFFFFF" },
  searchPill: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingLeft: 10,
  },
  searchInput: { flex: 1, minWidth: 0, fontSize: 13, color: COLORS.ink, paddingVertical: 6 },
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
  voucherCardCompact: { padding: 8, gap: 6 },
  voucherLeft: { paddingRight: 10, borderRightWidth: 1, borderRightColor: COLORS.border },
  voucherLeftCompact: { paddingRight: 7 },
  voucherOff: { fontSize: 16, fontWeight: "900", color: "#DB2777" },
  voucherMin: { fontSize: 10.5, color: COLORS.inkSubtle },
  voucherInfo: { flex: 1, minWidth: 0, gap: 3 },
  voucherTitle: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  voucherDates: { fontSize: 11, color: COLORS.inkSubtle },
  collectBtn: {
    backgroundColor: "#EC4899",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  collectBtnDone: { backgroundColor: "#9CA3AF" },
  collectBtnCompact: { paddingHorizontal: 8, paddingVertical: 6 },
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
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  emptyText: { color: COLORS.inkSubtle, fontSize: 14, textAlign: "center" },
  retryButton: {
    backgroundColor: "#EA580C",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  retryText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  gridContent: { flexGrow: 1, paddingHorizontal: 12, paddingBottom: 16, gap: 10 },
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
