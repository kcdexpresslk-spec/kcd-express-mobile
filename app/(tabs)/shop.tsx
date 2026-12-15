import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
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
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";

const DEFAULT_SIDEBAR_CATS = [
  "For you",
  "Tools & Home Improvement",
  "Cell Phones & Accessories",
  "Electronics",
  "Toys & Games",
  "Home & Living",
  "Office & School Supplies",
  "Automotive",
  "Appliances",
];

export default function ShopScreen() {
  const router = useRouter();
  const { addToCart } = useCart();
  const { width, productColumns, isMobile } = useResponsiveLayout();
  const sidebarWidth = width < 600 ? 88 : 104;
  const productPaneWidth = width - (isMobile ? 0 : sidebarWidth) - 20;
  const gridItemWidth = getGridItemWidth(productPaneWidth, productColumns, 8);
  const miniImageHeight = Math.min(132, Math.max(100, width * 0.32));

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("For you");
  const [filterChip, setFilterChip] = useState<"For you" | "Deals" | "Trends">("For you");
  const [sortBy, setSortBy] = useState<"default" | "priceLow" | "priceHigh" | "rating">("default");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setError(null);
    try {
      const { products: loaded } = await fetchStoreProducts(100);
      setProducts(loaded);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load catalog. Verify Product entity name in Base44.";
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const categories = useMemo(() => {
    const merged = new Set<string>(DEFAULT_SIDEBAR_CATS);
    for (const p of products) {
      if (typeof p.category === "string" && p.category.trim().length > 0) {
        merged.add(p.category.trim());
      }
    }
    return Array.from(merged);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatches =
        selectedCategory === "For you" ||
        String(p.category ?? "").toLowerCase() === selectedCategory.toLowerCase();
      const title = getProductTitle(p).toLowerCase();
      const desc = String(p.description ?? "").toLowerCase();
      const queryMatches = !q || title.includes(q) || desc.includes(q);
      const priceMatches = maxPrice === null || getProductPrice(p) <= maxPrice;
      const ratingMatches = Number(p.rating ?? 0) >= minRating;
      const stockMatches =
        !inStockOnly || p.in_stock !== false && (typeof p.stock !== "number" || p.stock > 0);
      const chipMatches =
        filterChip === "For you" ||
        (filterChip === "Deals" ? Boolean(p.is_super_deal || p.original_price) : true);
      return catMatches && queryMatches && priceMatches && ratingMatches && stockMatches && chipMatches;
    });
    if (sortBy === "priceLow") return [...list].sort((a, b) => getProductPrice(a) - getProductPrice(b));
    if (sortBy === "priceHigh") return [...list].sort((a, b) => getProductPrice(b) - getProductPrice(a));
    if (sortBy === "rating") return [...list].sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
    return list;
  }, [products, search, selectedCategory, filterChip, maxPrice, minRating, inStockOnly, sortBy]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <View style={styles.searchPill}>
          <Ionicons name="camera-outline" size={18} color={COLORS.inkMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={COLORS.inkSubtle}
            value={search}
            onChangeText={setSearch}
          />
          <View style={styles.searchIconBtn}>
            <Ionicons name="search" size={16} color="#FFFFFF" />
          </View>
        </View>
        <Pressable style={styles.bellWrap} onPress={() => router.push("/(tabs)/deals")}>
          <Ionicons name="notifications-outline" size={22} color={COLORS.ink} />
          <View style={styles.bellBadge}>
            <Text style={styles.bellBadgeText}>9</Text>
          </View>
        </Pressable>
      </View>

      <View style={styles.countdownStrip}>
        <Text style={styles.countdownTitle}>SPECIAL DEALS</Text>
        <Text style={styles.countdownEnds}>Ends:</Text>
        <View style={styles.timeBox}>
          <Text style={styles.timeText}>19</Text>
        </View>
        <Text style={styles.colon}>:</Text>
        <View style={styles.timeBox}>
          <Text style={styles.timeText}>42</Text>
        </View>
        <Text style={styles.colon}>:</Text>
        <View style={styles.timeBox}>
          <Text style={styles.timeText}>14</Text>
        </View>
      </View>

      {isMobile ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mobileCategoryRow}
        >
          {categories.map((cat) => {
            const active = cat === selectedCategory;
            return (
              <Pressable
                key={cat}
                style={[styles.mobileCategoryChip, active && styles.mobileCategoryChipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  style={[styles.mobileCategoryText, active && styles.mobileCategoryTextActive]}
                  numberOfLines={1}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.splitBody}>
        {!isMobile ? (
          <ScrollView
            style={[styles.sidebar, { width: sidebarWidth, maxWidth: sidebarWidth }]}
            showsVerticalScrollIndicator={false}
          >
            {categories.map((cat) => {
              const active = cat === selectedCategory;
              return (
                <Pressable
                  key={cat}
                  style={[styles.sideItem, active && styles.sideItemActive]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text
                    style={[styles.sideText, active && styles.sideTextActive]}
                    numberOfLines={2}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.rightPane}>
          <View style={styles.chipsRow}>
            {(["For you", "Deals", "Trends"] as const).map((chip) => {
              const active = chip === filterChip;
              return (
                <Pressable
                  key={chip}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setFilterChip(chip)}
                >
                  {chip === "Deals" ? (
                    <Ionicons name="pricetag" size={12} color={COLORS.brandRed} />
                  ) : chip === "Trends" ? (
                    <Ionicons name="trending-up" size={12} color={COLORS.brandRed} />
                  ) : null}
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {chip}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBar}
          >
            {([
              { id: "default", label: "Recommended" },
              { id: "priceLow", label: "Price: Low" },
              { id: "priceHigh", label: "Price: High" },
              { id: "rating", label: "Top rated" },
            ] as const).map((sort) => (
              <Pressable
                key={sort.id}
                style={[styles.filterChip, sortBy === sort.id && styles.filterChipActive]}
                onPress={() => setSortBy(sort.id)}
              >
                <Text
                  style={[styles.filterChipText, sortBy === sort.id && styles.filterChipTextActive]}
                >
                  {sort.label}
                </Text>
              </Pressable>
            ))}
            <Pressable
              style={[styles.filterChip, minRating === 4 && styles.filterChipActive]}
              onPress={() => setMinRating((current) => current === 4 ? 0 : 4)}
            >
              <Text style={styles.filterChipText}>Rating 4+</Text>
            </Pressable>
            <Pressable
              style={[styles.filterChip, inStockOnly && styles.filterChipActive]}
              onPress={() => setInStockOnly((current) => !current)}
            >
              <Text style={styles.filterChipText}>In stock</Text>
            </Pressable>
            <Pressable
              style={[styles.filterChip, maxPrice === 5000 && styles.filterChipActive]}
              onPress={() => setMaxPrice((current) => current === 5000 ? null : 5000)}
            >
              <Text style={styles.filterChipText}>Under Rs.5,000</Text>
            </Pressable>
          </ScrollView>

          {loading ? (
            <ProductGridSkeleton columns={productColumns} rows={4} />
          ) : error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <FlatList
              key={productColumns}
              data={filtered}
              keyExtractor={(item) => item.id}
              numColumns={productColumns}
              columnWrapperStyle={styles.paneRow}
              contentContainerStyle={styles.paneContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    setRefreshing(true);
                    void loadProducts();
                  }}
                />
              }
              ListEmptyComponent={
                <View style={styles.centered}>
                  <Text style={styles.emptyText}>No items in "{selectedCategory}".</Text>
                </View>
              }
              renderItem={({ item }) => {
                const img = getProductImage(item);
                return (
                  <Pressable
                    style={[
                      styles.miniCard,
                      {
                        width: gridItemWidth,
                        maxWidth: gridItemWidth,
                        flexGrow: 0,
                        flexShrink: 1,
                      },
                    ]}
                    onPress={() => router.push(`/product/${item.id}`)}
                  >
                    {img ? (
                      <Image
                        source={{ uri: img }}
                        style={[styles.miniImg, { height: miniImageHeight }]}
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={[
                          styles.miniImg,
                          { height: miniImageHeight },
                          styles.miniPlaceholder,
                        ]}
                      >
                        <Ionicons name="cube-outline" size={22} color={COLORS.inkLight} />
                      </View>
                    )}
                    <Text style={styles.miniTitle} numberOfLines={2}>
                      {getProductTitle(item)}
                    </Text>
                    <View style={styles.miniFooter}>
                      <Text style={styles.miniPrice}>{formatLkr(getProductPrice(item))}</Text>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          addToCart(item);
                        }}
                      >
                        <Ionicons name="add-circle" size={20} color={COLORS.brandRed} />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  searchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 3,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink, paddingVertical: 4 },
  searchIconBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bellWrap: { position: "relative", padding: 4 },
  bellBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 4,
    minWidth: 15,
    alignItems: "center",
  },
  bellBadgeText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "800" },
  countdownStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  countdownTitle: { fontSize: 12.5, fontWeight: "900", color: COLORS.ink },
  countdownEnds: { fontSize: 11.5, color: COLORS.inkSubtle },
  timeBox: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  timeText: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "800" },
  colon: { fontWeight: "800", color: COLORS.ink },
  splitBody: { flex: 1, flexDirection: "row" },
  mobileCategoryRow: { paddingHorizontal: 10, paddingVertical: 8, gap: 8 },
  mobileCategoryChip: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  mobileCategoryChipActive: {
    backgroundColor: COLORS.brandRed,
    borderColor: COLORS.brandRed,
  },
  mobileCategoryText: { color: COLORS.inkMuted, fontSize: 12, fontWeight: "600" },
  mobileCategoryTextActive: { color: COLORS.surface, fontWeight: "800" },
  sidebar: {
    width: 104,
    maxWidth: 104,
    backgroundColor: COLORS.surfaceMuted,
  },
  sideItem: {
    paddingHorizontal: 10,
    paddingVertical: 14,
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
  },
  sideItemActive: {
    backgroundColor: COLORS.surface,
    borderLeftColor: COLORS.brandRed,
  },
  sideText: { fontSize: 12, color: COLORS.inkMuted, fontWeight: "500", lineHeight: 16 },
  sideTextActive: { color: COLORS.brandRed, fontWeight: "800" },
  rightPane: { flex: 1, backgroundColor: COLORS.surface },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterChipActive: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.brandRed,
  },
  filterChipText: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted },
  filterChipTextActive: { color: COLORS.brandRed, fontWeight: "800" },
  paneContent: { padding: 10, gap: 10 },
  filterBar: { paddingHorizontal: 10, paddingBottom: 8, gap: 6 },
  paneRow: { gap: 8 },
  miniCard: {
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 10,
    padding: 8,
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  miniImg: { width: "100%", borderRadius: 8 },
  miniPlaceholder: {
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  miniTitle: { fontSize: 12, color: COLORS.ink, fontWeight: "500", minHeight: 32 },
  miniFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  miniPrice: { fontSize: 13, fontWeight: "800", color: COLORS.brandRed },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  emptyText: { color: COLORS.inkSubtle, fontSize: 13, textAlign: "center" },
  errorBox: { margin: 12, padding: 12, backgroundColor: "#FEF2F2", borderRadius: 10 },
  errorText: { color: "#B91C1C", fontSize: 12.5 },
});
