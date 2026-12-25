import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";
import {
  StoreProduct,
  formatLkr,
  getProductDiscountPercent,
  getProductImage,
  getProductPrice,
  getProductTitle,
  isProductOnDeal,
  matchesProductSearch,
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
  { id: "Electronics", icon: "phone-portrait" as const, color: "#374151" },
  { id: "Home Supply", icon: "bed" as const, color: "#16A34A" },
  { id: "Automotive", icon: "car-sport-outline" as const, color: "#374151" },
  { id: "Toys & Games", icon: "happy" as const, color: "#F59E0B" },
];

const BANNER_FALLBACKS = [
  { title: "Shop products", detail: "Browse the catalog", path: "/(tabs)/shop" },
  { title: "Bundle deals", detail: "Explore bundle ideas", path: "/freebie" },
  { title: "Rewards", detail: "Explore your rewards", path: "/gems" },
] as const;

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
  const [showShopNow, setShowShopNow] = useState(true);
  const [fabVisible, setFabVisible] = useState(true);
  const fabTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    return () => {
      if (fabTimer.current !== null) {
        clearTimeout(fabTimer.current);
      }
    };
  }, []);

  const bundleItem = products[0];
  const bundleSoldCount =
    typeof bundleItem?.sold_count === "string"
      ? bundleItem.sold_count.trim()
      : typeof bundleItem?.sold_count === "number" && bundleItem.sold_count > 0
        ? String(bundleItem.sold_count)
        : "";
  const bundleRating =
    typeof bundleItem?.rating === "number" && bundleItem.rating > 0 && bundleItem.rating <= 5
      ? bundleItem.rating.toFixed(1)
      : null;
  const featuredDealItems = products
    .filter(isProductOnDeal)
    .slice(0, 3);
  const bannerItems = featuredDealItems.length > 0 ? featuredDealItems : products.slice(0, 3);
  const bannerMaxDiscount = bannerItems.reduce((maxDiscount, product) => {
    const discount = getProductDiscountPercent(product);
    return discount && discount <= 100 ? Math.max(maxDiscount, discount) : maxDiscount;
  }, 0);
  const superDealItem = featuredDealItems[0] ?? null;

  const feedProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk =
        selectedCat === "For you" ||
        String(p.category ?? "").toLowerCase().includes(selectedCat.toLowerCase());
      return catOk && matchesProductSearch(p, search);
    });
  }, [products, search, selectedCat]);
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
    const next = y > 620;
    if (next !== isScrolled) {
      setIsScrolled(next);
    }
    setFabVisible(false);
    if (fabTimer.current !== null) {
      clearTimeout(fabTimer.current);
    }
    fabTimer.current = setTimeout(() => setFabVisible(true), 600);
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
                <Text style={styles.coinLabel}>10 to claim ›</Text>
              </Pressable>
              <Pressable
                style={styles.bellBtn}
                onPress={() => router.push("/notifications")}
                accessibilityLabel="Notifications"
              >
                <Ionicons name="notifications-outline" size={23} color={COLORS.ink} />
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.searchBarWrap}>
          <View style={styles.searchBar}>
            <Ionicons name="camera-outline" size={20} color={COLORS.inkMuted} />
            <View style={styles.searchDivider} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products and more"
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

        <ProductSearchSuggestions
          products={products}
          query={search}
          onSelectProduct={openProductSuggestion}
          onSeeAll={openShopSearch}
        />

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
            onPress={() => router.push(featuredDealItems.length > 0 ? "/(tabs)/deals" : "/(tabs)/shop")}
          >
            <View style={styles.saleCopy}>
              <Text style={styles.saleEyebrow}>
                {bannerMaxDiscount > 0 ? `UP TO ${bannerMaxDiscount}% OFF` : "KCD EXPRESS"}
              </Text>
              <Text style={styles.saleEnds}>Shop deals now</Text>
              <View style={styles.upToRow}>
                <Text style={styles.upToPrefix}>
                  {featuredDealItems.length > 0
                    ? "Explore selected offers"
                    : "Explore the collection"}
                </Text>
                <Ionicons name="arrow-forward-circle" size={21} color="#FFFFFF" />
              </View>
            </View>

            <View style={styles.promoIconGrid}>
              <View style={[styles.promoIconBadge, styles.promoIconGreen]}>
                <Ionicons name="headset-outline" size={16} color="#16A34A" />
              </View>
              <View style={[styles.promoIconBadge, styles.promoIconPink]}>
                <Ionicons name="game-controller-outline" size={16} color="#E11D48" />
              </View>
              <View style={[styles.promoIconBadge, styles.promoIconCentered]}>
                <Ionicons name="phone-portrait-outline" size={16} color="#E11D48" />
              </View>
            </View>
          </Pressable>

          <View style={styles.couponRow}>
            {bannerItems.length > 0
              ? bannerItems.map((product) => {
                  const discount = getProductDiscountPercent(product);
                  return (
                    <Pressable
                      key={product.id}
                      style={styles.couponTile}
                      onPress={() => router.push(`/product/${product.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`Shop ${getProductTitle(product)} for ${formatLkr(getProductPrice(product))}`}
                    >
                      <Text style={styles.couponOfferBadge} numberOfLines={1}>
                        {discount && discount <= 100 ? `${discount}% OFF` : "FEATURED"}
                      </Text>
                      <Text style={styles.couponOfferTitle} numberOfLines={1}>
                        {getProductTitle(product)}
                      </Text>
                      <Text style={styles.couponOfferPrice} numberOfLines={1}>
                        {formatLkr(getProductPrice(product))}
                      </Text>
                      <Text style={styles.couponGet}>Shop now</Text>
                    </Pressable>
                  );
                })
              : BANNER_FALLBACKS.map((item) => (
                  <Pressable
                    key={item.title}
                    style={styles.couponTile}
                    onPress={() => router.push(item.path)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}: ${item.detail}`}
                  >
                    <Text style={styles.couponOfferBadge}>EXPLORE</Text>
                    <Text style={styles.couponOfferTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.couponOfferPrice} numberOfLines={1}>
                      {item.detail}
                    </Text>
                    <Text style={styles.couponGet}>Explore</Text>
                  </Pressable>
                ))}
          </View>
        </View>

        <View style={styles.dualDealsRow}>
          <Pressable style={styles.dualCard} onPress={() => router.push("/freebie")}>
            <Text style={styles.dualTitle}>Bundle deals</Text>
            <Text style={styles.dualSubRed}>Explore bundle ideas</Text>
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
            {bundleItem ? (
              <>
                <View style={styles.dualPriceRow}>
                  <Text style={styles.dualPriceRed}>
                    {formatLkr(getProductPrice(bundleItem))}
                  </Text>
                </View>
                {bundleSoldCount || bundleRating ? (
                  <View style={styles.dualMetaRow}>
                    {bundleSoldCount ? (
                      <Text style={styles.dualSold}>{bundleSoldCount} sold</Text>
                    ) : null}
                    {bundleSoldCount && bundleRating ? (
                      <Ionicons name="ellipse" size={3} color={COLORS.inkLight} />
                    ) : null}
                    {bundleRating ? (
                      <View style={styles.dualRatingRow}>
                        <Ionicons name="star" size={10} color="#F59E0B" />
                        <Text style={styles.dualSold}>{bundleRating}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </>
            ) : null}
          </Pressable>

          <Pressable
            style={[styles.dualCard, styles.superDealCard]}
            onPress={() => router.push(superDealItem ? `/(tabs)/deals` : "/(tabs)/shop")}
          >
            <Text style={styles.dualTitle}>SuperDeals</Text>
            <Text style={styles.dualSubMuted}>
              {superDealItem && getProductDiscountPercent(superDealItem)
                ? `Up to ${getProductDiscountPercent(superDealItem)}% off`
                : "Explore our top offers"}
            </Text>
            {superDealItem && getProductImage(superDealItem) ? (
              <View style={[styles.dualImgBox, isMobile && styles.mobileDualImgBox]}>
                <Image
                  source={{ uri: getProductImage(superDealItem) }}
                  style={styles.dualImg}
                  resizeMode="cover"
                />
              </View>
            ) : !superDealItem && products[1] && getProductImage(products[1]) ? (
              <View style={[styles.dualImgBox, isMobile && styles.mobileDualImgBox]}>
                <Image
                  source={{ uri: getProductImage(products[1]) }}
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
            ) : products[1] ? (
              <View style={styles.dualPriceRow}>
                <Text style={styles.dualPriceDark}>
                  {formatLkr(getProductPrice(products[1]))}
                </Text>
              </View>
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
                <View style={styles.catIconWrap}>
                  <Ionicons name={cat.icon} size={32} color={cat.color} />
                </View>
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

      {isMobile && showShopNow && fabVisible ? (
        <View style={styles.shopNow}>
          <Pressable
            style={styles.shopNowClose}
            onPress={() => setShowShopNow(false)}
            accessibilityRole="button"
            accessibilityLabel="Close shop promotion"
          >
            <Ionicons name="close" size={15} color="#FFFFFF" />
          </Pressable>
          <Pressable
            style={styles.shopNowButton}
            onPress={() => router.push("/(tabs)/shop")}
            accessibilityRole="button"
            accessibilityLabel="Shop now"
          >
            <Ionicons name="bag-outline" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}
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
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: "#FFF4D8",
    borderWidth: 1,
    borderColor: "#F5E4B7",
  },
  coinLabel: { fontSize: 12, fontWeight: "800", color: "#805B1E" },
  bellBtn: { padding: 4, position: "relative" },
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
    borderRadius: 20,
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 8,
    minHeight: 48,
    backgroundColor: COLORS.surface,
  },
  searchDivider: {
    width: 1,
    height: 22,
    backgroundColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14.5, color: COLORS.ink, paddingVertical: 4 },
  clearSearchBtn: { padding: 3 },
  searchBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  compactCatStrip: {
    paddingHorizontal: 14,
    paddingRight: 60,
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
  scrollContent: { paddingBottom: 18, gap: 14 },
  saleBanner: {
    backgroundColor: "#3D9BEA",
    marginHorizontal: 0,
    marginTop: 4,
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 10,
    borderRadius: 0,
    gap: 9,
    overflow: "hidden",
  },
  saleBannerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 78,
  },
  saleCopy: { flex: 1, gap: 2, paddingRight: 4, minWidth: 0 },
  saleEyebrow: { color: "#E5F3FF", fontSize: 9, fontWeight: "900", letterSpacing: 0.7 },
  saleEnds: { color: "#FFFFFF", fontSize: 23, lineHeight: 27, fontWeight: "900" },
  upToRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1 },
  upToPrefix: { color: "#F1FFF6", fontSize: 10, fontWeight: "700" },
  promoIconGrid: {
    width: 66,
    height: 65,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignContent: "center",
    gap: 5,
  },
  promoIconBadge: {
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  promoIconGreen: { backgroundColor: "#E3F8EA" },
  promoIconPink: { backgroundColor: "#FFE8EF" },
  promoIconCentered: { backgroundColor: "#FFE8EF" },
  couponRow: { flexDirection: "row", gap: 6 },
  couponTile: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    minHeight: 76,
    paddingHorizontal: 5,
    paddingVertical: 7,
    justifyContent: "space-between",
    gap: 3,
  },
  couponOfferBadge: {
    color: "#3D9BEA",
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "900",
  },
  couponOfferTitle: { color: "#374151", fontSize: 9, lineHeight: 11, fontWeight: "600" },
  couponOfferPrice: { color: "#27352C", fontSize: 10, lineHeight: 12, fontWeight: "900" },
  couponGet: { fontSize: 9, fontWeight: "800", color: "#3D9BEA" },
  dualDealsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 10 },
  dualCard: {
    flex: 1,
    backgroundColor: "#FBF5E9",
    borderRadius: 14,
    padding: 8,
    gap: 3,
    borderWidth: 1,
    borderColor: "#F0EFEC",
  },
  superDealCard: { backgroundColor: "#F7F1F0" },
  dualTitle: { fontSize: 17, fontWeight: "900", color: COLORS.ink, textAlign: "center" },
  dualSubRed: { fontSize: 10.5, color: COLORS.brandRed, fontWeight: "700", textAlign: "center" },
  dualSubMuted: { fontSize: 10.5, color: COLORS.inkSubtle, fontWeight: "600", textAlign: "center" },
  dualImgBox: {
    width: "100%",
    height: 128,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    marginTop: 3,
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
  dualPriceRed: { fontSize: 14, fontWeight: "900", color: COLORS.brandRed },
  dualPriceDark: { fontSize: 14, fontWeight: "900", color: COLORS.ink },
  dualStrike: { fontSize: 11, color: COLORS.inkLight, textDecorationLine: "line-through" },
  dualPctRed: { fontSize: 12, fontWeight: "800", color: COLORS.brandRed },
  dualSold: { fontSize: 11.5, color: COLORS.inkSubtle, textAlign: "center" },
  dualMetaRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  dualRatingRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  catStrip: { gap: 18, paddingHorizontal: 14, paddingRight: 60, paddingTop: 2 },
  catItem: {
    alignItems: "center",
    gap: 6,
    minWidth: 68,
  },
  catIconWrap: {
    width: 48,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  catLabel: { fontSize: 12.5, color: COLORS.inkMuted, fontWeight: "500" },
  catLabelActive: { color: COLORS.ink, fontWeight: "800" },
  catIndicator: { width: 18, height: 2.5, borderRadius: 2, backgroundColor: "transparent" },
  catIndicatorActive: { backgroundColor: COLORS.ink },
  shopNow: {
    position: "absolute",
    right: 12,
    bottom: 104,
    zIndex: 15,
  },
  shopNowClose: {
    position: "absolute",
    top: -8,
    left: -8,
    zIndex: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(80, 80, 80, 0.72)",
  },
  shopNowButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3D9BEA",
    elevation: 4,
  },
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
