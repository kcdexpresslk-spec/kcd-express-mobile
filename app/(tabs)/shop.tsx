import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  hasFreeShipping,
  isProductOnDeal,
  matchesProductSearch,
} from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";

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
  const { search: searchParam } = useLocalSearchParams<{ search?: string }>();
  const { addToCart } = useCart();
  const { width, productColumns } = useResponsiveLayout();
  const sidebarWidth = width < 360 ? 84 : width < 600 ? 96 : 116;
  const productPaneWidth = width - sidebarWidth - 20;
  const gridItemWidth = getGridItemWidth(productPaneWidth, productColumns, 8);
  const miniImageHeight = Math.min(132, Math.max(100, width * 0.32));

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState(
    typeof searchParam === "string" ? searchParam : ""
  );
  const [selectedCategory, setSelectedCategory] = useState("For you");
  const [filterChip, setFilterChip] = useState<"For you" | "Deals" | "Trends">("For you");
  const [sortBy, setSortBy] = useState<"default" | "priceLow" | "priceHigh" | "rating">("default");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setError(null);
    try {
      const { products: loaded, error: catalogError } = await fetchStoreProducts(100);
      setProducts(loaded);
      setError(catalogError ?? null);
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

  useEffect(() => {
    setSearch(typeof searchParam === "string" ? searchParam : "");
  }, [searchParam]);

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
    const list = products.filter((p) => {
      const catMatches =
        selectedCategory === "For you" ||
        String(p.category ?? "").toLowerCase() === selectedCategory.toLowerCase();
      const queryMatches = matchesProductSearch(p, search);
      const priceMatches = maxPrice === null || getProductPrice(p) <= maxPrice;
      const ratingMatches = Number(p.rating ?? 0) >= minRating;
      const stockMatches =
        !inStockOnly || p.in_stock !== false && (typeof p.stock !== "number" || p.stock > 0);
      const chipMatches =
        filterChip === "For you" ||
        (filterChip === "Deals" ? isProductOnDeal(p) : true);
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
            style={styles.searchIconBtn}
            onPress={() => {
              Keyboard.dismiss();
              setShowSearchSuggestions(false);
            }}
            accessibilityRole="button"
            accessibilityLabel="Search products"
          >
            <Ionicons name="search" size={16} color="#FFFFFF" />
          </Pressable>
        </View>
        <Pressable
          style={styles.bellWrap}
          onPress={() => router.push("/notifications")}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Ionicons name="notifications-outline" size={22} color={COLORS.ink} />
        </Pressable>
      </View>

      <ProductSearchSuggestions
        products={products}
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

      <View style={styles.countdownStrip}>
        <Text style={styles.countdownTitle}>Browse the catalog</Text>
      </View>

      <View style={styles.splitBody}>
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
                <Text style={[styles.sideText, active && styles.sideTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.rightPane}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.chipsRow}
          >
            {([
              { label: "For you", icon: "heart" as const },
              { label: "Deals", icon: "pricetag" as const },
              { label: "Trends", icon: "trending-up" as const },
            ] as const).map((chip) => {
              const active = chip.label === filterChip;
              return (
                <Pressable
                  key={chip.label}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setFilterChip(chip.label)}
                >
                  <Ionicons
                    name={chip.icon}
                    size={18}
                    color={active ? COLORS.brandRed : COLORS.inkMuted}
                  />
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.sortScroll}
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
                accessibilityRole="button"
                accessibilityState={{ selected: sortBy === sort.id }}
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
              style={styles.productList}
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
                        resizeMode="contain"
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
                    {hasFreeShipping(item) ? (
                      <View style={styles.miniFreeShip}>
                        <Ionicons
                          name="car-outline"
                          size={13}
                          color={COLORS.commitmentGreen}
                        />
                        <Text style={styles.miniFreeShipText}>Free shipping</Text>
                      </View>
                    ) : null}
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
  rightPane: { flex: 1, minWidth: 0, backgroundColor: COLORS.surface },
  chipsScroll: { height: 44, flexGrow: 0, flexShrink: 0 },
  chipsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sortScroll: { height: 44, flexGrow: 0, flexShrink: 0 },
  filterChip: {
    minHeight: 32,
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterChipActive: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.brandRed,
  },
  filterChipText: { fontSize: 13, fontWeight: "600", color: COLORS.inkMuted },
  filterChipTextActive: { color: COLORS.brandRed, fontWeight: "800" },
  paneContent: { padding: 10, gap: 10 },
  filterBar: {
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
  },
  productList: { flex: 1, minHeight: 0 },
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
  miniFreeShip: { flexDirection: "row", alignItems: "center", gap: 4 },
  miniFreeShipText: { color: COLORS.commitmentGreen, fontSize: 11, fontWeight: "700" },
  miniFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  miniPrice: { fontSize: 13, fontWeight: "800", color: COLORS.brandRed },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  emptyText: { color: COLORS.inkSubtle, fontSize: 13, textAlign: "center" },
  errorBox: { margin: 12, padding: 12, backgroundColor: "#FEF2F2", borderRadius: 10 },
  errorText: { color: "#B91C1C", fontSize: 12.5 },
});
