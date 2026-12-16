import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";
import {
  StoreProduct,
  formatLkr,
  getProductImage,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
  isProductOnDeal,
  matchesProductSearch,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";

function getSoldCount(value: StoreProduct["sold_count"]): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;
  const normalized = value.trim().toUpperCase().replace(/,/g, "");
  const amount = Number.parseFloat(normalized);
  if (!Number.isFinite(amount)) return 0;
  if (normalized.endsWith("K")) return amount * 1000;
  if (normalized.endsWith("M")) return amount * 1_000_000;
  return amount;
}

export default function StorefrontScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, productColumns } = useResponsiveLayout();
  const gridItemWidth = getGridItemWidth(width - 24, productColumns, 10);

  const storeName = decodeURIComponent(name || "KCD Official Store");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [following, setFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState<"home" | "all" | "new" | "sale">("home");
  const [bottomNav, setBottomNav] = useState<"home" | "items" | "categories" | "contact">("home");
  const [subFilter, setSubFilter] = useState<"hot" | "added" | "reviews">("hot");
  const [sortBy, setSortBy] = useState<"best" | "popular" | "price">("best");
  const [loading, setLoading] = useState(true);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

  const loadStoreProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { products: loaded } = await fetchStoreProducts(80);
      setProducts(loaded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStoreProducts();
  }, [loadStoreProducts]);

  const storeProducts = useMemo(() => {
    const normalizedStoreName = storeName.trim().toLowerCase();
    return products.filter((p) => {
      const productStoreName =
        typeof p.store_name === "string" && p.store_name.trim()
          ? p.store_name.trim()
          : "KCD Official Store";
      return productStoreName.toLowerCase() === normalizedStoreName;
    });
  }, [products, storeName]);

  const filtered = useMemo(() => {
    const list = storeProducts.filter((p) => {
      if (!matchesProductSearch(p, search)) return false;
      if (activeTab === "sale") {
        return isProductOnDeal(p);
      }
      if (activeTab === "new") {
        return typeof p.created_date === "string" && Number.isFinite(Date.parse(p.created_date));
      }
      return true;
    });
    if (activeTab === "new") {
      list.sort(
        (a, b) => Date.parse(String(b.created_date)) - Date.parse(String(a.created_date))
      );
      return list;
    }
    if (sortBy === "price") {
      return [...list].sort((a, b) => getProductPrice(a) - getProductPrice(b));
    }
    if (sortBy === "popular") {
      return [...list].sort((a, b) => getSoldCount(b.sold_count) - getSoldCount(a.sold_count));
    }
    if (sortBy === "best") {
      return [...list].sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
    }
    return list;
  }, [storeProducts, search, activeTab, sortBy]);

  const topThree = useMemo(() => {
    const base = [...filtered];
    if (subFilter === "reviews") {
      base.sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
    } else if (subFilter === "added") {
      base.reverse();
    }
    return base.slice(0, 3);
  }, [filtered, subFilter]);
  const rankBadgeColors = [COLORS.brandRed, "#F97316", "#EAB308"];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.banner}>
        <View style={styles.searchRow}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={23} color="#FFFFFF" />
          </Pressable>
          <View style={styles.searchPill}>
            <TextInput
              style={styles.searchInput}
              placeholder={`Search in ${storeName}`}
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
              style={styles.searchBtn}
              onPress={() => {
                Keyboard.dismiss();
                setShowSearchSuggestions(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Search this store"
            >
              <Ionicons name="search" size={14} color="#FFFFFF" />
            </Pressable>
          </View>
          <Ionicons name="ellipsis-vertical" size={19} color="#FFFFFF" />
        </View>

        <ProductSearchSuggestions
          products={storeProducts}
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

        <View style={styles.storeIdentityRow}>
          <View style={styles.avatar}>
            <Ionicons name="storefront" size={20} color={COLORS.brandRed} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.storeTitle} numberOfLines={1}>
              {storeName}
            </Text>
            <View style={styles.followerRow}>
              <View style={styles.silverTag}>
                <Text style={styles.silverText}>Silver</Text>
              </View>
              <Text style={styles.followers}>6.3K followers</Text>
            </View>
          </View>
          <Pressable
            style={styles.chatCircle}
            onPress={() => Alert.alert(storeName, "Store chat is ready for your questions.")}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={COLORS.ink} />
          </Pressable>
          <Pressable
            style={[styles.followBtn, following && styles.followingBtn]}
            onPress={() => setFollowing((f) => !f)}
          >
            <Text style={styles.followText}>{following ? "Following" : "+ Follow"}</Text>
          </Pressable>
        </View>

        <View style={styles.metricsCard}>
          <View style={styles.metricCol}>
            <Text style={styles.metricVal}>
              5.0 <Text style={styles.metricTop}>Top</Text>
            </Text>
            <Text style={styles.metricLabel}>store rating</Text>
          </View>
          <View style={styles.metricCol}>
            <Text style={styles.metricVal}>
              4.8 <Text style={styles.metricTop}>Top</Text>
            </Text>
            <Text style={styles.metricLabel}>Communication</Text>
          </View>
          <View style={styles.metricCol}>
            <Text style={styles.metricVal}>
              98.1% <Text style={styles.metricTop}>Top</Text>
            </Text>
            <Text style={styles.metricLabel}>positive reviews</Text>
          </View>
        </View>

        <Pressable style={styles.rankStrip} onPress={() => router.push("/top-stores")}>
          <Ionicons name="trophy-outline" size={14} color="#D97706" />
          <Text style={styles.rankText}>Top 4 · Nominated in KCD Express Store List</Text>
          <Ionicons name="chevron-forward" size={14} color={COLORS.inkMuted} />
        </Pressable>
      </View>

      <View style={styles.tabsBar}>
        {(
          [
            { id: "home", label: "Home" },
            { id: "all", label: "All items" },
            { id: "new", label: "New arrivals" },
            { id: "sale", label: "Sale" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              style={[styles.tabItem, active && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.brandRed} />
        </View>
      ) : (
        <FlatList
          key={productColumns}
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={productColumns}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          ListHeaderComponent={
            activeTab === "home" ? (
              <View style={styles.storeListSection}>
                <Text style={styles.sectionTitle}>Store List</Text>
                <View style={styles.filterPills}>
                  {(
                    [
                      { id: "hot", label: "Hot deals", icon: "flame" as const },
                      { id: "added", label: "Most added", icon: "thumbs-up" as const },
                      { id: "reviews", label: "Best reviews", icon: "star" as const },
                    ] as const
                  ).map((pill) => {
                    const active = subFilter === pill.id;
                    return (
                      <Pressable
                        key={pill.id}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() => setSubFilter(pill.id)}
                      >
                        <Ionicons
                          name={pill.icon}
                          size={12}
                          color={active ? "#FFFFFF" : COLORS.ink}
                        />
                        <Text
                          style={[styles.filterPillText, active && styles.filterPillTextActive]}
                        >
                          {pill.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.topThreeRow}>
                  {topThree.map((item, idx) => {
                    const orig = getProductOriginalPrice(item);
                    return (
                      <Pressable
                        key={`rank-${item.id}`}
                        style={styles.rankCard}
                        onPress={() => router.push(`/product/${item.id}`)}
                      >
                        <View
                          style={[
                            styles.rankNumBadge,
                            { backgroundColor: rankBadgeColors[idx] ?? COLORS.brandRed },
                          ]}
                        >
                          <Text style={styles.rankNumText}>{idx + 1}</Text>
                        </View>
                        {getProductImage(item) ? (
                          <Image
                            source={{ uri: getProductImage(item) }}
                            style={styles.rankImg}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={[styles.rankImg, styles.placeholder]} />
                        )}
                        <View style={styles.specBar}>
                          <Text style={styles.specBarText} numberOfLines={1}>
                            {item.spec_badge || "Choice"}
                          </Text>
                        </View>
                        <Text style={styles.rankTitle} numberOfLines={2}>
                          {getProductTitle(item)}
                        </Text>
                        <View style={styles.soldFlameRow}>
                          <Ionicons name="flame" size={11} color="#EA580C" />
                          <Text style={styles.soldFlameText}>
                            {item.sold_count ?? "131"} sold
                          </Text>
                        </View>
                        <Text style={styles.rankPrice}>{formatLkr(getProductPrice(item))}</Text>
                        {orig ? <Text style={styles.rankOrig}>{formatLkr(orig)}</Text> : null}
                      </Pressable>
                    );
                  })}
                </View>

                <Pressable style={styles.viewMoreBtn} onPress={() => setActiveTab("all")}>
                  <Text style={styles.viewMoreText}>View more ›</Text>
                </Pressable>

                <Text style={styles.sectionTitle}>Picked for you</Text>
              </View>
            ) : activeTab === "all" ? (
              <View style={styles.allControls}>
                <View style={styles.sortRow}>
                  {(
                    [
                      { id: "best", label: "Best matches" },
                      { id: "popular", label: "Popular" },
                      { id: "price", label: "Price" },
                    ] as const
                  ).map((s) => (
                    <Pressable key={s.id} onPress={() => setSortBy(s.id)}>
                      <Text style={[styles.sortText, sortBy === s.id && styles.sortTextActive]}>
                        {s.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : activeTab === "new" ? (
              <Text style={styles.dateHeading}>Latest Arrivals</Text>
            ) : undefined
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              containerStyle={{
                width: gridItemWidth,
                maxWidth: gridItemWidth,
                flexGrow: 0,
                flexShrink: 1,
              }}
              onPress={() => router.push(`/product/${item.id}`)}
            />
          )}
        />
      )}

      <View style={[styles.floatingNav, { bottom: Math.max(insets.bottom, 12) }]}>
        {(
          [
            { id: "home", label: "Home", icon: "storefront-outline" as const },
            { id: "items", label: "Items", icon: "bag-outline" as const },
            { id: "categories", label: "Categories", icon: "grid-outline" as const },
            { id: "contact", label: "Contact", icon: "headset-outline" as const },
          ] as const
        ).map((nav) => {
          const active = bottomNav === nav.id;
          return (
            <Pressable
              key={nav.id}
              style={styles.floatingNavItem}
              onPress={() => {
                setBottomNav(nav.id);
                if (nav.id === "home") setActiveTab("home");
                if (nav.id === "items") setActiveTab("all");
                if (nav.id === "categories") router.push("/(tabs)/shop");
                if (nav.id === "contact") {
                  Alert.alert(storeName, "Store support is available for order inquiries.");
                }
              }}
            >
              <Ionicons
                name={nav.icon}
                size={18}
                color={active ? COLORS.brandRed : COLORS.inkMuted}
              />
              <Text style={[styles.floatingNavText, active && styles.floatingNavTextActive]}>
                {nav.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  banner: {
    backgroundColor: "#6B141A",
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 3,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: COLORS.ink, paddingVertical: 4 },
  searchBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  storeIdentityRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  storeTitle: { fontSize: 15.5, fontWeight: "800", color: "#FFFFFF" },
  followerRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  silverTag: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  silverText: { fontSize: 10.5, fontWeight: "700", color: "#1E293B" },
  followers: { fontSize: 11.5, color: "#FECACA" },
  chatCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  followBtn: {
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  followingBtn: { backgroundColor: "#374151" },
  followText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "800" },
  metricsCard: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 10,
    paddingVertical: 10,
  },
  metricCol: { alignItems: "center" },
  metricVal: { fontSize: 16, fontWeight: "900", color: "#FFFFFF" },
  metricTop: { fontSize: 10.5, fontWeight: "700", color: "#FDBA74" },
  metricLabel: { fontSize: 10.5, color: "#FECACA" },
  rankStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFBEB",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  rankText: { flex: 1, fontSize: 12, fontWeight: "700", color: COLORS.ink },
  tabsBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabItem: { paddingVertical: 11, borderBottomWidth: 2.5, borderBottomColor: "transparent" },
  tabItemActive: { borderBottomColor: COLORS.ink },
  tabLabel: { fontSize: 13.5, color: COLORS.inkSubtle, fontWeight: "600" },
  tabLabelActive: { color: COLORS.ink, fontWeight: "800" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  gridContent: { padding: 12, gap: 10, paddingBottom: 88 },
  gridRow: { gap: 10 },
  storeListSection: { gap: 10, marginBottom: 4 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  filterPills: { flexDirection: "row", gap: 8 },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterPillActive: { backgroundColor: COLORS.ink },
  filterPillText: { fontSize: 12, fontWeight: "700", color: COLORS.ink },
  filterPillTextActive: { color: "#FFFFFF" },
  topThreeRow: { flexDirection: "row", gap: 7 },
  rankCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 10,
    padding: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: "relative",
  },
  rankNumBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 2,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  rankNumText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  rankImg: { width: "100%", height: 88, borderRadius: 6 },
  placeholder: { backgroundColor: COLORS.surfaceMuted },
  specBar: {
    backgroundColor: "#1F2937",
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  specBarText: { color: "#FDE68A", fontSize: 10, fontWeight: "800" },
  rankTitle: { fontSize: 11, color: COLORS.ink, fontWeight: "500", minHeight: 28 },
  soldFlameRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  soldFlameText: { fontSize: 10, color: COLORS.inkMuted, fontWeight: "600" },
  rankPrice: { fontSize: 12.5, fontWeight: "900", color: COLORS.brandRed },
  rankOrig: { fontSize: 10, color: COLORS.inkLight, textDecorationLine: "line-through" },
  viewMoreBtn: { alignItems: "center", paddingVertical: 4 },
  viewMoreText: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkSubtle },
  allControls: { paddingBottom: 6 },
  sortRow: { flexDirection: "row", gap: 18, paddingVertical: 4 },
  sortText: { fontSize: 13, color: COLORS.inkMuted, fontWeight: "600" },
  sortTextActive: { color: COLORS.brandRed, fontWeight: "800" },
  dateHeading: { fontSize: 15, fontWeight: "800", color: COLORS.ink, paddingVertical: 4 },
  floatingNav: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 12,
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "rgba(255,255,255,0.97)",
    borderRadius: 999,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  floatingNavItem: { alignItems: "center", gap: 2 },
  floatingNavText: { fontSize: 10.5, fontWeight: "600", color: COLORS.inkMuted },
  floatingNavTextActive: { color: COLORS.brandRed, fontWeight: "800" },
});
