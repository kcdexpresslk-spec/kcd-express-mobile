import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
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
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import {
  StoreProduct,
  isProductOnDeal,
  matchesProductSearch,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";

function formatCountdown(secondsLeft: number): string {
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

export default function DealsScreen() {
  const router = useRouter();
  const { width, productColumns } = useResponsiveLayout();
  const gridItemWidth = getGridItemWidth(width - 24, productColumns, 10);

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"flash" | "gift">("flash");
  const [voucherTab, setVoucherTab] = useState<"sitewide" | "bank" | "koko">("sitewide");
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(15 * 3600 + 5 * 60 + 47);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 15 * 3600));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const loadDeals = useCallback(async () => {
    try {
      const { products: loaded } = await fetchStoreProducts(60);
      setProducts(loaded);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDeals();
  }, [loadDeals]);

  const dealItems = useMemo(() => {
    return products.filter((p) => {
      if (!matchesProductSearch(p, search)) return false;
      if (activeTab === "gift") {
        return p.is_choice === true;
      }
      return isProductOnDeal(p);
    });
  }, [products, search, activeTab]);
  const searchableProducts = useMemo(
    () =>
      products.filter((product) =>
        activeTab === "gift" ? product.is_choice === true : isProductOnDeal(product)
      ),
    [products, activeTab]
  );

  const timerText = formatCountdown(secondsLeft);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.push("/(tabs)")} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <View style={styles.searchPill}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search deals..."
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
            accessibilityLabel="Search deals"
          >
            <Ionicons name="search" size={16} color="#FFFFFF" />
          </Pressable>
        </View>
        <Ionicons name="share-social-outline" size={22} color={COLORS.ink} />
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

      <View style={styles.heroBanner}>
        <Text style={styles.superTitle}>KCD HOT DEAL · YEAR END SALE</Text>
        <Text style={styles.upToText}>UP TO 90% OFF</Text>
        <Text style={styles.heroSub}>Free Delivery · Voucher Max Deals</Text>
      </View>

      <View style={styles.voucherSection}>
        <Text style={styles.voucherHeading}>SAVE MORE WITH VOUCHERS</Text>
        <View style={styles.voucherTabs}>
          {[
            { id: "sitewide" as const, label: "Sitewide Vouchers" },
            { id: "bank" as const, label: "Bank Vouchers" },
            { id: "koko" as const, label: "KOKO Vouchers" },
          ].map((vt) => (
            <Pressable
              key={vt.id}
              style={[styles.vTab, voucherTab === vt.id && styles.vTabActive]}
              onPress={() => setVoucherTab(vt.id)}
            >
              <Text style={[styles.vTabText, voucherTab === vt.id && styles.vTabTextActive]}>
                {vt.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.voucherStrip}
        >
          {[
            { id: `${voucherTab}-1`, off: "Rs.1,500", title: "Flat Rs. 1,500 Off", min: "Min. Spend Rs. 15,000" },
            { id: `${voucherTab}-2`, off: "Rs.500", title: "Flat Rs. 500 Off", min: "Min. Spend Rs. 5,000" },
            { id: `${voucherTab}-3`, off: "Rs.300", title: "Welcome Rs. 300 Off", min: "Min. Spend Rs. 1,500" },
          ].map((v) => {
            const collected = collectedIds.includes(v.id);
            return (
              <View key={v.id} style={styles.voucherCard}>
                <View>
                  <Text style={styles.vOff}>{v.off}</Text>
                  <Text style={styles.vMin}>{v.min}</Text>
                </View>
                <View style={{ flex: 1, justifyContent: "space-between" }}>
                  <Text style={styles.vTitle}>{v.title}</Text>
                  <Pressable
                    style={[styles.vCollectBtn, collected && styles.vCollectedBtn]}
                    onPress={() => {
                      if (!collected) {
                        setCollectedIds((prev) => [...prev, v.id]);
                        Alert.alert("Voucher Collected", `${v.title} added to your account!`);
                      }
                    }}
                  >
                    <Text style={styles.vCollectText}>
                      {collected ? "Collected ✓" : "Collect"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.segmentRow}>
        <Pressable
          style={[styles.segmentBtn, activeTab === "gift" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("gift")}
        >
          <Ionicons name="gift" size={16} color={COLORS.brandRed} />
          <Text style={[styles.segmentText, activeTab === "gift" && styles.segmentTextActive]}>
            Gift Deals
          </Text>
        </Pressable>

        <Pressable
          style={[styles.segmentBtn, activeTab === "flash" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("flash")}
        >
          <Ionicons name="time" size={16} color={COLORS.brandRed} />
          <Text style={[styles.segmentText, activeTab === "flash" && styles.segmentTextActive]}>
            Flash deals {timerText}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <ProductGridSkeleton columns={productColumns} rows={4} />
      ) : (
        <FlatList
          key={productColumns}
          data={dealItems}
          keyExtractor={(item) => item.id}
          numColumns={productColumns}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadDeals();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>No deal items available yet.</Text>
            </View>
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
              countdownLabel={activeTab === "flash" ? timerText : undefined}
              onPress={() => router.push(`/product/${item.id}`)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  topRow: {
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
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 3,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink, paddingVertical: 4 },
  searchIconBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroBanner: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#EA580C",
    alignItems: "center",
  },
  superTitle: { fontSize: 12.5, fontWeight: "800", color: "#FEF08A" },
  upToText: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.6,
  },
  heroSub: { fontSize: 11.5, fontWeight: "700", color: "#FFEDD5", marginTop: 2 },
  voucherSection: {
    backgroundColor: "#FFF7ED",
    paddingVertical: 10,
    gap: 8,
  },
  voucherHeading: {
    fontSize: 13.5,
    fontWeight: "900",
    color: "#C2410C",
    textAlign: "center",
    letterSpacing: 0.4,
  },
  voucherTabs: {
    flexDirection: "row",
    paddingHorizontal: 12,
    gap: 8,
  },
  vTab: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  vTabActive: { borderColor: "#EA580C", backgroundColor: "#FFF1F2" },
  vTabText: { fontSize: 11, fontWeight: "700", color: COLORS.inkMuted },
  vTabTextActive: { color: "#C2410C", fontWeight: "800" },
  voucherStrip: { paddingHorizontal: 12, gap: 10 },
  voucherCard: {
    width: 230,
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  vOff: { fontSize: 17, fontWeight: "900", color: COLORS.brandRed },
  vMin: { fontSize: 10.5, color: COLORS.inkSubtle, marginTop: 4 },
  vTitle: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  vCollectBtn: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: 6,
  },
  vCollectedBtn: { backgroundColor: COLORS.commitmentGreen },
  vCollectText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  segmentRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    backgroundColor: "#065F46",
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.88)",
  },
  segmentBtnActive: {
    backgroundColor: "#FFFFFF",
  },
  segmentText: { fontSize: 12.5, fontWeight: "700", color: COLORS.inkMuted },
  segmentTextActive: { color: COLORS.brandRed, fontWeight: "800" },
  gridContent: { padding: 12, gap: 10, paddingBottom: 24 },
  gridRow: { gap: 10 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyText: { color: COLORS.inkSubtle, fontSize: 14 },
});
