import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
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
  PREVIEW_PRODUCTS,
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

const COUPONS = [
  { off: "Rs.19,500 OFF", min: "orders Rs.160,000+" },
  { off: "Rs.15,000 OFF", min: "orders Rs.120,000+" },
  { off: "Rs.10,500 OFF", min: "orders Rs.84,000+" },
];

export default function HomeScreen() {
  const router = useRouter();
  const { width, productColumns, isDesktop, isMobile, containerPadding, containerMaxWidth } =
    useResponsiveLayout();

  const [products, setProducts] = useState<StoreProduct[]>(PREVIEW_PRODUCTS);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("For you");
  const [refreshing, setRefreshing] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [feedContainerWidth, setFeedContainerWidth] = useState(0);

  const loadProducts = useCallback(async (forceRefresh = false) => {
    try {
      const { products: loaded } = await fetchStoreProducts(60, forceRefresh);
      setProducts(loaded);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts(false);
  }, [loadProducts]);

  const bundleItem = products[0];
  const superDealItem = products[1] ?? products[0];

  const feedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk =
        selectedCat === "For you" ||
        String(p.category ?? "").toLowerCase().includes(selectedCat.toLowerCase());
      const title = getProductTitle(p).toLowerCase();
      const qOk = !q || title.includes(q);
      return catOk && qOk;
    });
  }, [products, search, selectedCat]);
  const fallbackFeedWidth = Math.min(
    isDesktop ? width - containerPadding * 2 : width,
    containerMaxWidth
  );
  const feedWidth = (feedContainerWidth || fallbackFeedWidth) - containerPadding * 2;
  const feedItemWidth = getGridItemWidth(feedWidth, productColumns, 8);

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
                <Text style={styles.coinCount}>10</Text>
              </Pressable>
              <Pressable style={styles.bellBtn} onPress={() => router.push("/top-stores")}>
                <Ionicons name="notifications-outline" size={23} color={COLORS.ink} />
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>55</Text>
                </View>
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
            />
            <Pressable style={styles.searchBtn} onPress={() => router.push("/(tabs)/shop")}>
              <Ionicons name="search" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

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
              <Text style={styles.saleEnds}>Sale Ends: Dec 20, 23:59 GMT+5:30</Text>
              <View style={styles.upToRow}>
                <Text style={styles.upToPrefix}>UP{"\n"}TO</Text>
                <Text style={styles.upToPct}>60% OFF</Text>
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
            {COUPONS.map((c) => (
              <Pressable
                key={c.off}
                style={styles.couponTile}
                disabled
              >
                <Text style={styles.couponOff} numberOfLines={1} adjustsFontSizeToFit>
                  {c.off}
                </Text>
                <Text style={styles.couponMin} numberOfLines={1} adjustsFontSizeToFit>
                  {c.min}
                </Text>
                <View style={styles.couponDash} />
                <Text style={styles.couponGet}>Coming soon</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.dualDealsRow}>
          <Pressable style={styles.dualCard} onPress={() => router.push("/freebie")}>
            <Text style={styles.dualTitle}>Bundle deals</Text>
            <Text style={styles.dualSubRed}>3+ from Rs.900 ›</Text>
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
                  {getProductOriginalPrice(bundleItem) ? (
                    <Text style={styles.dualStrike} numberOfLines={1}>
                      {formatLkr(getProductOriginalPrice(bundleItem) ?? 0)}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.dualSold}>
                  {bundleItem.sold_count ?? "2,000+"} sold ★{" "}
                  {typeof bundleItem.rating === "number" ? bundleItem.rating.toFixed(1) : "4.9"}
                </Text>
              </>
            ) : null}
          </Pressable>

          <Pressable style={styles.dualCard} onPress={() => router.push("/(tabs)/deals")}>
            <Text style={styles.dualTitle}>SuperDeals</Text>
            <Text style={styles.dualSubMuted}>Up to 80% off</Text>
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
                <Text style={styles.dualSold}>Only 7 left</Text>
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
            <Text style={styles.emptyText}>No products in "{selectedCat}".</Text>
          </View>
        ) : (
          <ResponsiveContainer
            style={styles.feedGrid}
            onLayout={setFeedContainerWidth}
          >
            {feedProducts.map((item, idx) => (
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
  searchBarWrap: { paddingHorizontal: 14, paddingBottom: 8, paddingTop: 2 },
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
  searchBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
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
  centered: { paddingVertical: 32, alignItems: "center" },
  emptyText: { color: COLORS.inkSubtle, fontSize: 14 },
});
