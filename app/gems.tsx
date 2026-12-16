import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Pressable,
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
  matchesProductSearch,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";

export default function GemsScreen() {
  const router = useRouter();
  const balance = 0;
  const [activeTab, setActiveTab] = useState<"gems" | "viewed" | "off50">("gems");
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const { products: loaded } = await fetchStoreProducts(40);
      setProducts(loaded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const searchableProducts =
    activeTab === "off50"
      ? products.filter((product) => Boolean(product.discount_percent && product.discount_percent >= 20))
      : products;
  const filtered = searchableProducts.filter((p) => {
    if (!matchesProductSearch(p, search)) return false;
    if (activeTab === "off50") {
      return Boolean(p.discount_percent && p.discount_percent >= 20);
    }
    return true;
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topHeader}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={23} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.title}>Gems</Text>
        <View style={styles.searchBox}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search Gems deals..."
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
            style={styles.searchPinkBtn}
            onPress={() => {
              Keyboard.dismiss();
              setShowSearchSuggestions(false);
            }}
            accessibilityRole="button"
            accessibilityLabel="Search Gems deals"
          >
            <Ionicons name="search" size={14} color="#FFFFFF" />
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
          router.push({ pathname: "/(tabs)/shop", params: { search: search.trim() } });
        }}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceText}>
                Balance {balance.toLocaleString()} = {formatLkr(Math.round(balance / 100))} discount
              </Text>
              <Ionicons name="diamond" size={15} color="#A855F7" />
            </View>
            <Text style={styles.rewardsNotice}>
              Gems balances and rewards are not active yet.
            </Text>

            <View style={styles.checkInCard}>
              <Text style={styles.checkInHeadline}>
                Win Prizes Everyday on KCD Gems
              </Text>

              <View style={styles.daysRow}>
                {[
                  { label: "Today", gems: 1400, unlocked: true },
                  { label: "Day 2", gems: 1700, unlocked: false },
                  { label: "Day 3", gems: 1800, unlocked: false },
                  { label: "Day 4", gems: 1800, unlocked: false },
                ].map((day) => (
                  <View
                    key={day.label}
                    style={[styles.dayCard, day.unlocked && styles.dayCardActive]}
                  >
                    <Text style={styles.dayLabel}>{day.label}</Text>
                    <Ionicons
                      name="diamond"
                      size={24}
                      color={day.unlocked ? "#9333EA" : "#C084FC"}
                    />
                    <View style={styles.dayGemBar}>
                      <Text style={styles.dayGemText}>{day.gems}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <Pressable
                style={[styles.collectBtn, styles.collectBtnDone]}
                disabled
              >
                <Text style={styles.collectBtnText}>Coming soon</Text>
              </Pressable>
            </View>

            <View style={styles.promoOrange}>
              <Text style={styles.promoOrangeTitle}>UPTO 50% OFF & WIN FREE GIFTS WITH GEMS!</Text>
            </View>

            <View style={styles.tabsRow}>
              {(
                [
                  { id: "gems", label: "Deals with Gems" },
                  { id: "viewed", label: "Viewed" },
                  { id: "off50", label: "UPTO 50% OFF" },
                ] as const
              ).map((t) => {
                const active = activeTab === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      if (t.id === "viewed") {
                        router.push("/viewed");
                        return;
                      }
                      setActiveTab(t.id);
                    }}
                  >
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.todayHeading}>Today's deal for you</Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={COLORS.brandRed} />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const img = getProductImage(item);
          const price = getProductPrice(item);
          return (
            <Pressable
              style={styles.gemCard}
              onPress={() => router.push(`/product/${item.id}`)}
            >
              <View style={styles.gemImgWrap}>
                {img ? (
                  <Image source={{ uri: img }} style={styles.gemImg} resizeMode="cover" />
                ) : (
                  <View style={[styles.gemImg, styles.placeholder]} />
                )}
                <View style={styles.gemsTag}>
                  <Text style={styles.gemsTagText}>GEMS</Text>
                </View>
              </View>
              <Text style={styles.gemTitle} numberOfLines={2}>
                {getProductTitle(item)}
              </Text>
              <Text style={styles.redeemLine}>Redeem 5000 ◆ to save Rs.50</Text>
              <View style={styles.gemPriceRow}>
                <Text style={styles.gemPrice}>{formatLkr(price)}</Text>
                <Text style={styles.gemOff}>2% OFF</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFBEB" },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.ink },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#EC4899",
    paddingLeft: 10,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.ink, paddingVertical: 6 },
  searchPinkBtn: {
    backgroundColor: "#EC4899",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  listContent: { paddingHorizontal: 12, paddingBottom: 24, gap: 10 },
  gridRow: { gap: 10 },
  headerBlock: { gap: 12 },
  balanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FEF3C7",
    borderRadius: 10,
    paddingVertical: 8,
  },
  balanceText: { fontSize: 12.5, fontWeight: "700", color: COLORS.ink },
  rewardsNotice: { fontSize: 12, color: COLORS.inkSubtle, textAlign: "center" },
  checkInCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: "#FBCFE8",
  },
  checkInHeadline: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  daysRow: { flexDirection: "row", gap: 6 },
  dayCard: {
    flex: 1,
    backgroundColor: "#FDF2F8",
    borderRadius: 10,
    alignItems: "center",
    paddingTop: 6,
    gap: 6,
    overflow: "hidden",
  },
  dayCardActive: { borderWidth: 1.5, borderColor: "#EC4899" },
  dayLabel: { fontSize: 11, fontWeight: "700", color: COLORS.ink },
  dayGemBar: {
    width: "100%",
    backgroundColor: "#EC4899",
    paddingVertical: 3,
    alignItems: "center",
  },
  dayGemText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  collectBtn: {
    backgroundColor: "#EC4899",
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  collectBtnDone: { backgroundColor: "#9CA3AF" },
  collectBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  promoOrange: {
    backgroundColor: "#F97316",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  promoOrangeTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },
  tabsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabText: { fontSize: 13, fontWeight: "600", color: COLORS.inkSubtle },
  tabTextActive: { color: COLORS.ink, fontWeight: "900" },
  todayHeading: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  centered: { paddingVertical: 28, alignItems: "center" },
  gemCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gemImgWrap: { position: "relative" },
  gemImg: { width: "100%", height: 130, borderRadius: 8 },
  placeholder: { backgroundColor: COLORS.surfaceMuted },
  gemsTag: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "#9333EA",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  gemsTagText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "900" },
  gemTitle: { fontSize: 12.5, fontWeight: "500", color: COLORS.ink, minHeight: 32 },
  redeemLine: { fontSize: 10.5, fontWeight: "700", color: "#D97706" },
  gemPriceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  gemPrice: { fontSize: 14.5, fontWeight: "900", color: COLORS.ink },
  gemOff: { fontSize: 11, fontWeight: "800", color: "#EA580C" },
});
