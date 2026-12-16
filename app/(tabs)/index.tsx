import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import {
  StoreProduct,
  formatLkr,
  getProductDiscountPercent,
  getProductImage,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import {
  getGridItemWidth,
  useResponsiveLayout,
} from "@/hooks/useResponsiveLayout";
import { ResponsiveContainer } from "@/components/ResponsiveContainer";

const QUICK_CATS = [
  { id: "For you", icon: "heart" as const, color: COLORS.brandRed },
  { id: "Home Supply", icon: "bed" as const, color: "#16A34A" },
  { id: "Electronics", icon: "phone-portrait" as const, color: "#374151" },
  { id: "Automotive", icon: "aperture-outline" as const, color: "#374151" },
  { id: "Toys & Games", icon: "happy" as const, color: "#F59E0B" },
];

export default function HomeScreen() {
  const router = useRouter();
  const { width, productColumns, isDesktop, isMobile, containerPadding, containerMaxWidth } =
    useResponsiveLayout();

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("For you");
  const [refreshing, setRefreshing] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [feedContainerWidth, setFeedContainerWidth] = useState(0);

  const loadProducts = useCallback(async (forceRefresh = false) => {
    try {
      const { products: loaded, error } = await fetchStoreProducts(60, forceRefresh);
      setProducts(loaded);
      setCatalogError(error ?? null);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts(false);
  }, [loadProducts]);

  const bundleItem = products[0];
  const superDealItem =
    products.find(
      (product) =>
        product.is_super_deal === true ||
        (getProductOriginalPrice(product) ?? 0) > getProductPrice(product)
    ) ?? products[1] ?? products[0];

  const feedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk =
        selectedCat === "For you" ||
        String(p.category ?? "").toLowerCase().includes(selectedCat.toLowerCase());
      const title = getProductTitle(p).toLowerCase();
      const description = String(p.description ?? "").toLowerCase();
      const category = String(p.category ?? "").toLowerCase();
      const qOk = !q || title.includes(q) || description.includes(q) || category.includes(q);
      return catOk && qOk;
    });
  }, [products, search, selectedCat]);
  const searchSuggestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];

    return products
      .map((product, index) => {
        const title = getProductTitle(product).toLowerCase();
        const category = String(product.category ?? "").toLowerCase();
        const description = String(product.description ?? "").toLowerCase();
        const matches = title.includes(query) || category.includes(query) || description.includes(query);
        const rank = title.startsWith(query) ? 0 : title.includes(query) ? 1 : 2;
        return { product, index, matches, rank };
      })
      .filter((entry) => entry.matches)
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .slice(0, 5)
      .map((entry) => entry.product);
  }, [products, search]);
  const fallbackFeedWidth = Math.min(
    isDesktop ? width - containerPadding * 2 : width,
    containerMaxWidth
  );
  const feedWidth = (feedContainerWidth || fallbackFeedWidth) - containerPadding * 2;
  const feedItemWidth = getGridItemWidth(feedWidth, productColumns, 8);

  const openShopSearch = () => {
    const query = search.trim();
    Keyboard.dismiss();
    if (query) {
      router.push({ pathname: "/(tabs)/shop", params: { search: query } });
      return;
    }
    router.push("/(tabs)/shop");
  };

  const openProductSuggestion = (product: StoreProduct) => {
    Keyboard.dismiss();
    setSearch("");
    router.push(`/product/${product.id}`);
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const next = y > 320;
    if (next !== isScrolled) {
      setIsScrolled(next);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.stickyTop}>
        {!isScrolled ? (
          <View style={styles.topHeader}>
            <Text style={styles.brandWordmark}>
              <Text style={{ color: COLORS.brandRed }}>KCD </Text>
              <Text style={{ color: COLORS.ink }}>Express</Text>
            </Text>
            <View style={styles.headerIcons}>
              <Pressable style={styles.coinPill} onPress={() => router.push("/gems")}>
                <Ionicons name="compass" size={16} color="#D97706" />
              </Pressable>
              <Pressable style={styles.bellBtn} onPress={() => router.push("/top-stores")}>
                <Ionicons name="notifications-outline" size={23} color={COLORS.ink} />
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.searchBarWrap}>
          <View style={styles.searchBar}>
            <Ionicons name="camera-outline" size={20} color={COLORS.inkMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search KCD Express..."
              placeholderTextColor={COLORS.inkSubtle}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              onSubmitEditing={openShopSearch}
            />
            {search.length > 0 ? (
              <Pressable
                style={styles.clearSearchBtn}
                onPress={() => setSearch("")}
                accessibilityLabel="Clear search"
              >
                <Ionicons name="close-circle" size={18} color={COLORS.inkSubtle} />
              </Pressable>
            ) : null}
            <Pressable style={styles.searchBtn} onPress={openShopSearch}>
              <Ionicons name="search" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {search.trim().length > 0 ? (
          <View style={styles.searchSuggestions}>
            {searchSuggestions.length > 0 ? (
              searchSuggestions.map((product) => (
                <Pressable
                  key={product.id}
                  style={styles.searchSuggestionRow}
                  accessibilityRole="button"
                  onPress={() => openProductSuggestion(product)}
                >
                  <Ionicons name="search-outline" size={17} color={COLORS.inkSubtle} />
                  <View style={styles.searchSuggestionDetails}>
                    <Text style={styles.searchSuggestionTitle} numberOfLines={1}>
                      {getProductTitle(product)}
                    </Text>
                    <Text style={styles.searchSuggestionCategory} numberOfLines={1}>
                      {product.category || "Product"}
                    </Text>
                  </View>
                  <Text style={styles.searchSuggestionPrice}>
                    {formatLkr(getProductPrice(product))}
                  </Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.noSearchSuggestions}>No matching products yet.</Text>
            )}
            <Pressable style={styles.allSearchResults} onPress={openShopSearch}>
              <Text style={styles.allSearchResultsText}>
                See all results for “{search.trim()}”
              </Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.brandRed} />
            </Pressable>
          </View>
        ) : null}

        {isScrolled ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.compactCatStrip}
          >
            {QUICK_CATS.map((cat) => {
              const active = selectedCat === cat.id;
              return (
                <Pressable
                  key={`sticky-${cat.id}`}
                  style={[styles.compactCatItem, active && styles.compactCatActive]}
                  onPress={() => setSelectedCat(cat.id)}
                >
                  <Ionicons name={cat.icon} size={16} color={cat.color} />
                  <Text style={[styles.compactCatLabel, active && styles.compactCatLabelActive]}>
                    {cat.id}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop ? { paddingHorizontal: containerPadding } : undefined,
        ]}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadProducts(true);
            }}
          />
        }
      >
        <View style={styles.saleBanner}>
          <Pressable
            style={styles.saleBannerTop}
            onPress={() => router.push("/choice-zone")}
          >
            <View>
              <Text style={styles.saleEnds}>Shop deals and bundles</Text>
              <View style={styles.upToRow}>
                <Text style={styles.upToPrefix}>SHOP</Text>
                <Text style={styles.upToPct}>DEALS</Text>
                <View style={styles.arrowCircle}>
                  <Ionicons name="chevron-forward" size={14} color="#0A6A38" />
                </View>
              </View>
            </View>

            <View style={styles.festiveCluster}>
              <View style={[styles.festiveOrb, { backgroundColor: "#DCFCE7" }]}>
                <Ionicons name="headset" size={16} color="#16A34A" />
              </View>
              <View style={[styles.festiveOrb, { backgroundColor: "#FFE4E6" }]}>
                <Ionicons name="game-controller" size={16} color="#E11D48" />
              </View>
              <View style={[styles.festiveOrb, { backgroundColor: "#FCE7F3" }]}>
                <Ionicons name="watch" size={16} color="#DB2777" />
              </View>
            </View>
          </Pressable>

          <View style={styles.couponRow}>
            <View style={styles.couponTile}>
              <Text style={styles.couponOff}>Coupons</Text>
              <Text style={styles.couponMin}>Coming soon</Text>
              <View style={styles.couponDash} />
              <Text style={styles.couponGet}>Offers will appear here</Text>
            </View>
          </View>
        </View>

        <View style={styles.dualDealsRow}>
          <Pressable style={styles.dualCard} onPress={() => router.push("/freebie")}>
            <Text style={styles.dualTitle}>Bundle deals</Text>
            <Text style={styles.dualSubRed}>Bundle offers coming soon ›</Text>
            {bundleItem && getProductImage(bundleItem) ? (
              <View style={[styles.dualImgBox, isMobile && styles.mobileDualImgBox]}>
                <Image
                  source={{ uri: getProductImage(bundleItem) }}
                  style={styles.dualImg}
                  resizeMode="cover"
                />
              </View>
            ) : (
              <View style={[styles.dualImgBox, styles.dualPlaceholder]} />
            )}
          </Pressable>

          <Pressable style={styles.dualCard} onPress={() => router.push("/(tabs)/deals")}>
            <Text style={styles.dualTitle}>SuperDeals</Text>
            <Text style={styles.dualSubMuted}>Explore discounted products</Text>
            {superDealItem && getProductImage(superDealItem) ? (
              <View style={[styles.dualImgBox, isMobile && styles.mobileDualImgBox]}>
                <Image
                  source={{ uri: getProductImage(superDealItem) }}
                  style={styles.dualImg}
                  resizeMode="cover"
                />
              </View>
            ) : (
              <View style={[styles.dualImgBox, styles.dualPlaceholder]} />
            )}
            {superDealItem ? (
              <>
                <View style={styles.dualPriceRow}>
                  <Text style={styles.dualPriceDark}>
                    {formatLkr(getProductPrice(superDealItem))}
                  </Text>
                  {getProductDiscountPercent(superDealItem) ? (
                    <Text style={styles.dualPctRed}>
                      -{getProductDiscountPercent(superDealItem)}%
                    </Text>
                  ) : null}
                </View>
                {typeof superDealItem.stock === "number" && superDealItem.stock > 0 ? (
                  <Text style={styles.dualSold}>{superDealItem.stock} left</Text>
                ) : null}
              </>
            ) : null}
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catStrip}
        >
          {QUICK_CATS.map((cat) => {
            const active = selectedCat === cat.id;
            return (
              <Pressable
                key={cat.id}
                style={styles.catItem}
                onPress={() => setSelectedCat(cat.id)}
              >
                <Ionicons name={cat.icon} size={30} color={cat.color} />
                <Text style={[styles.catLabel, active && styles.catLabelActive]}>
                  {cat.id}
                </Text>
                <View style={[styles.catIndicator, active && styles.catIndicatorActive]} />
              </Pressable>
            );
          })}
        </ScrollView>

        {feedProducts.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyText}>
              {catalogError ?? `No products in "${selectedCat}".`}
            </Text>
          </View>
        ) : (
          productColumns === 2 ? (
            <ResponsiveContainer
              style={styles.masonryGrid}
              onLayout={setFeedContainerWidth}
            >
              {[0, 1].map((column) => (
                <View
                  key={column}
                  style={[styles.masonryColumn, { width: feedItemWidth }]}
                >
                  {feedProducts
                    .filter((_, index) => index % 2 === column)
                    .map((item) => (
                      <ProductCard
                        key={item.id}
                        product={item}
                        aspectRatio={1.1}
                        masonry
                        containerStyle={{ width: "100%" }}
                        onPress={() => router.push(`/product/${item.id}`)}
                      />
                    ))}
                </View>
              ))}
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer
              style={styles.feedGrid}
              onLayout={setFeedContainerWidth}
            >
              {feedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  aspectRatio={isDesktop ? 1.08 : 1.1}
                  containerStyle={{
                    width: feedItemWidth,
                    maxWidth: feedItemWidth,
                    flexGrow: 0,
                    flexShrink: 1,
                  }}
                  onPress={() => router.push(`/product/${item.id}`)}
                />
              ))}
            </ResponsiveContainer>
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  stickyTop: {
    backgroundColor: COLORS.surface,
    zIndex: 10,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 8,
  },
  brandWordmark: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  headerIcons: { flexDirection: "row", alignItems: "center", gap: 10 },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#FEF3C7",
  },
  coinCount: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  bellBtn: { padding: 4, position: "relative" },
  bellBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 4,
    minWidth: 17,
    alignItems: "center",
  },
  bellBadgeText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "800" },
  searchBarWrap: {
    paddingHorizontal: 14,
    paddingBottom: 8,
    paddingTop: 2,
    zIndex: 20,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    gap: 8,
    minHeight: 42,
    backgroundColor: COLORS.surface,
  },
  searchInput: { flex: 1, fontSize: 14.5, color: COLORS.ink, paddingVertical: 4 },
  clearSearchBtn: { padding: 3 },
  searchBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  searchSuggestions: {
    marginHorizontal: 14,
    marginBottom: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: "hidden",
    zIndex: 20,
    elevation: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  searchSuggestionRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  searchSuggestionDetails: { flex: 1, minWidth: 0, gap: 2 },
  searchSuggestionTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "700" },
  searchSuggestionCategory: { color: COLORS.inkSubtle, fontSize: 11 },
  searchSuggestionPrice: { color: COLORS.brandRed, fontSize: 12, fontWeight: "800" },
  noSearchSuggestions: { color: COLORS.inkSubtle, fontSize: 13, padding: 14 },
  allSearchResults: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceSoft,
  },
  allSearchResultsText: { color: COLORS.brandRed, fontSize: 12.5, fontWeight: "700" },
  compactCatStrip: {
    paddingHorizontal: 14,
    gap: 18,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  compactCatItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 8,
    borderBottomWidth: 2.5,
    borderBottomColor: "transparent",
  },
  compactCatActive: { borderBottomColor: COLORS.ink },
  compactCatLabel: { fontSize: 13.5, color: COLORS.inkMuted, fontWeight: "500" },
  compactCatLabelActive: { color: COLORS.ink, fontWeight: "800" },
  scrollContent: { paddingBottom: 18, gap: 10 },
  saleBanner: {
    backgroundColor: "#0A6A38",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  saleBannerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  saleEnds: { color: "#FFFFFF", fontSize: 11, fontWeight: "600" },
  upToRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  upToPrefix: { color: "#FEF08A", fontSize: 10.5, fontWeight: "900", lineHeight: 11 },
  upToPct: { color: "#FEF08A", fontSize: 30, fontWeight: "900", letterSpacing: -0.6 },
  arrowCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  festiveCluster: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 78,
    gap: 6,
    justifyContent: "center",
  },
  festiveOrb: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  couponRow: { flexDirection: "row", gap: 6 },
  couponTile: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 7,
    alignItems: "center",
    gap: 2,
  },
  couponOff: { fontSize: 12, fontWeight: "900", color: COLORS.brandRed },
  couponMin: { fontSize: 9.5, color: COLORS.inkSubtle },
  couponDash: {
    width: "100%",
    height: 1,
    borderBottomWidth: 1,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    marginVertical: 3,
  },
  couponGet: { fontSize: 10.5, fontWeight: "700", color: COLORS.brandRed },
  dualDealsRow: { flexDirection: "row", gap: 8, paddingHorizontal: 10 },
  dualCard: {
    flex: 1,
    backgroundColor: "#FAF9F5",
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  dualTitle: { fontSize: 18, fontWeight: "900", color: COLORS.ink, textAlign: "center" },
  dualSubRed: { fontSize: 11.5, color: COLORS.brandRed, fontWeight: "700", textAlign: "center" },
  dualSubMuted: { fontSize: 11.5, color: COLORS.inkSubtle, fontWeight: "600", textAlign: "center" },
  dualImgBox: {
    width: "100%",
    height: 126,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    marginTop: 4,
  },
  mobileDualImgBox: { height: 100 },
  dualImg: { width: "100%", height: "100%" },
  dualPlaceholder: { backgroundColor: COLORS.surfaceMuted },
  dualPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginTop: 4,
  },
  dualPriceRed: { fontSize: 15, fontWeight: "900", color: COLORS.brandRed },
  dualPriceDark: { fontSize: 15, fontWeight: "900", color: COLORS.ink },
  dualStrike: { fontSize: 11, color: COLORS.inkLight, textDecorationLine: "line-through" },
  dualPctRed: { fontSize: 12, fontWeight: "800", color: COLORS.brandRed },
  dualSold: { fontSize: 11.5, color: COLORS.inkSubtle, textAlign: "center" },
  catStrip: { gap: 20, paddingHorizontal: 14, paddingTop: 4 },
  catItem: {
    alignItems: "center",
    gap: 5,
  },
  catLabel: { fontSize: 12, color: COLORS.inkMuted, fontWeight: "500" },
  catLabelActive: { color: COLORS.ink, fontWeight: "800" },
  catIndicator: { width: 18, height: 2.5, borderRadius: 2, backgroundColor: "transparent" },
  catIndicatorActive: { backgroundColor: COLORS.ink },
  feedGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: 8,
  },
  masonryGrid: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  masonryColumn: {
    flexDirection: "column",
    gap: 8,
  },
  centered: { paddingVertical: 32, alignItems: "center" },
  emptyText: { color: COLORS.inkSubtle, fontSize: 14 },
});
