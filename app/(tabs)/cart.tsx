import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import { FREE_SHIPPING_THRESHOLD, StoreProduct, formatLkr } from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";

export default function CartScreen() {
  const router = useRouter();
  const { width, productColumns } = useResponsiveLayout();
  const gridItemWidth = getGridItemWidth(width - 20, productColumns, 10);
  const {
    items,
    sellerGroups,
    selectedItems,
    allSelected,
    itemCount,
    selectedCount,
    subtotal,
    savedAmount,
    shippingAddress,
    remainingForFreeShipping,
    updateQuantity,
    toggleSelect,
    toggleSelectAll,
    removeSelected,
  } = useCart();

  const [moreItems, setMoreItems] = useState<StoreProduct[]>([]);
  const [activeFilter, setActiveFilter] = useState("Choice Free shipping");

  const loadMore = useCallback(async () => {
    const { products } = await fetchStoreProducts(10);
    setMoreItems(products);
  }, []);

  useEffect(() => {
    void loadMore();
  }, [loadMore]);

  const remainingForFreeShip = remainingForFreeShipping;
  const progress = Math.min(
    1,
    (FREE_SHIPPING_THRESHOLD - remainingForFreeShip) / FREE_SHIPPING_THRESHOLD
  );
  const locationLabel = shippingAddress?.district || "Sri Lanka";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cart ({itemCount})</Text>
        <View style={styles.headerRight}>
          <Pressable
            style={styles.locPill}
            onPress={() => router.push("/shipping-address")}
          >
            <Ionicons name="location-outline" size={14} color={COLORS.ink} />
            <Text style={styles.locText}>{locationLabel}</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/(tabs)/shop")} hitSlop={6}>
            <Ionicons name="search-outline" size={21} color={COLORS.ink} />
          </Pressable>
          <Pressable onPress={removeSelected} hitSlop={6}>
            <Ionicons name="trash-outline" size={20} color={COLORS.ink} />
          </Pressable>
        </View>
      </View>

      <FlatList
        key={productColumns}
        style={{ flex: 1 }}
        data={moreItems}
        keyExtractor={(item) => item.id}
        numColumns={productColumns}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.topSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterChipsRow}
            >
              {[
                { label: "Choice Free shipping", icon: "checkmark-circle" as const },
                { label: "Added in the last 7 days", icon: "time" as const },
                { label: "Reduced price", icon: "pricetag" as const },
              ].map((chip) => {
                const active = activeFilter === chip.label;
                return (
                  <Pressable
                    key={chip.label}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setActiveFilter(chip.label)}
                  >
                    <Ionicons name={chip.icon} size={13} color={COLORS.brandRed} />
                    <Text style={styles.filterChipText}>{chip.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {items.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="cart-outline" size={48} color={COLORS.inkLight} />
                <Text style={styles.emptyTitle}>Your shopping cart is empty</Text>
                <Pressable
                  style={styles.shopBtn}
                  onPress={() => router.push("/(tabs)/shop")}
                >
                  <Text style={styles.shopBtnText}>Explore Shop</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <View style={styles.groupCard}>
                  <View style={styles.groupHeader}>
                    <Pressable style={styles.checkWrap} onPress={toggleSelectAll}>
                      <Ionicons
                        name={allSelected ? "checkmark-circle" : "ellipse-outline"}
                        size={22}
                        color={allSelected ? COLORS.brandRed : COLORS.inkLight}
                      />
                    </Pressable>
                    <View style={styles.choiceBadge}>
                      <Text style={styles.choiceText}>All Sellers</Text>
                    </View>
                    <Text style={styles.shippedBy}>
                      {sellerGroups.length} {sellerGroups.length === 1 ? "store" : "stores"} · KCD Express
                    </Text>
                  </View>

                  {remainingForFreeShip > 0 ? (
                    <Pressable
                      style={styles.saveFeeBanner}
                      onPress={() => router.push("/choice-zone")}
                    >
                      <Text style={styles.saveFeeText}>
                        Add eligible products worth{" "}
                        <Text style={{ color: COLORS.brandRed, fontWeight: "800" }}>
                          {formatLkr(remainingForFreeShip)}
                        </Text>{" "}
                        more to unlock free shipping ›
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {sellerGroups.map((group) => (
                  <View key={group.sellerName} style={styles.groupCard}>
                    <Pressable
                      style={styles.groupHeader}
                      onPress={() =>
                        router.push(`/store/${encodeURIComponent(group.sellerName)}` as any)
                      }
                    >
                      <Ionicons name="storefront-outline" size={18} color={COLORS.ink} />
                      <Text style={styles.shippedBy}>{group.sellerName}</Text>
                      <Ionicons name="chevron-forward" size={15} color={COLORS.inkLight} />
                      <View style={{ flex: 1 }} />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "700",
                          color: group.shippingFee === 0 ? COLORS.commitmentGreen : COLORS.inkMuted,
                        }}
                      >
                        {group.shippingFee === 0 ? "Free Ship" : formatLkr(group.shippingFee)}
                      </Text>
                    </Pressable>

                    {group.items.map((item) => (
                      <View key={item.key} style={styles.itemRow}>
                        <Pressable
                          style={styles.checkWrap}
                          onPress={() => toggleSelect(item.key)}
                        >
                          <Ionicons
                            name={item.selected ? "checkmark-circle" : "ellipse-outline"}
                            size={22}
                            color={item.selected ? COLORS.brandRed : COLORS.inkLight}
                          />
                        </Pressable>

                        <Pressable
                          style={styles.thumbWrap}
                          onPress={() => router.push(`/product/${item.productId}`)}
                        >
                          {item.image ? (
                            <Image source={{ uri: item.image }} style={styles.thumb} />
                          ) : (
                            <View style={[styles.thumb, styles.thumbPlaceholder]} />
                          )}
                          <View style={styles.almostSoldBadge}>
                            <Text style={styles.almostSoldText}>Almost sold out</Text>
                          </View>
                        </Pressable>

                        <View style={styles.itemInfo}>
                          <Text style={styles.itemTitle} numberOfLines={2}>
                            {item.name}
                          </Text>
                          <Text style={styles.variantChip}>
                            {item.variant || "Standard"} ›
                          </Text>

                          <View style={styles.priceStepRow}>
                            <View style={styles.priceCol}>
                              <Text style={styles.itemPrice}>{formatLkr(item.price)}</Text>
                              {item.originalPrice ? (
                                <Text style={styles.itemStrike}>
                                  {formatLkr(item.originalPrice)}
                                </Text>
                              ) : null}
                            </View>
                            <View style={styles.stepper}>
                              <Pressable
                                style={styles.stepBtn}
                                onPress={() => updateQuantity(item.key, item.quantity - 1)}
                              >
                                <Text style={styles.stepSymbol}>-</Text>
                              </Pressable>
                              <Text style={styles.stepVal}>{item.quantity}</Text>
                              <Pressable
                                style={styles.stepBtn}
                                onPress={() => updateQuantity(item.key, item.quantity + 1)}
                              >
                                <Text style={styles.stepSymbol}>+</Text>
                              </Pressable>
                            </View>
                          </View>

                          <View style={styles.couponEligiblePill}>
                            <Text style={styles.couponEligibleText}>Coupons eligible</Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.moreTitle}>More to love</Text>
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
            onPress={() => router.push(`/product/${item.id}`)}
          />
        )}
      />

      <View style={styles.bottomDock}>
        <Pressable style={styles.freeShipBar} onPress={() => router.push("/choice-zone")}>
          <View style={styles.freeShipRow}>
            <Ionicons name="car-outline" size={15} color={COLORS.brandRed} />
            <Text style={styles.freeShipLabel}>
              {remainingForFreeShip > 0 ? (
                <>
                  Add eligible products worth{" "}
                  <Text style={{ color: COLORS.brandRed, fontWeight: "800" }}>
                    {formatLkr(remainingForFreeShip)}
                  </Text>{" "}
                  more to unlock free shipping
                </>
              ) : (
                "Free shipping unlocked!"
              )}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.inkSubtle} />
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${Math.max(8, progress * 100)}%` }]}
            />
          </View>
        </Pressable>

        <View style={styles.checkoutBar}>
          <Pressable style={styles.allSelectBtn} onPress={toggleSelectAll}>
            <Ionicons
              name={allSelected ? "checkmark-circle" : "ellipse-outline"}
              size={22}
              color={allSelected ? COLORS.brandRed : COLORS.inkLight}
            />
            <Text style={styles.allText}>All</Text>
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={styles.totalAmount}>{formatLkr(subtotal)}</Text>
            {savedAmount > 0 ? (
              <Text style={styles.savedText}>Saved: {formatLkr(savedAmount)}</Text>
            ) : null}
          </View>

          <Pressable
            style={[
              styles.checkoutBtn,
              selectedItems.length === 0 && styles.checkoutDisabled,
            ]}
            disabled={selectedItems.length === 0}
            onPress={() => router.push("/checkout")}
          >
            <Text style={styles.checkoutBtnText}>Checkout ({selectedCount})</Text>
            <Text style={styles.checkoutSubText}>Almost sold out!</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 20, fontWeight: "900", color: COLORS.ink },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  locPill: { flexDirection: "row", alignItems: "center", gap: 3 },
  locText: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  listContent: { paddingHorizontal: 10, paddingBottom: 18, gap: 10 },
  gridRow: { gap: 10 },
  topSection: { gap: 10 },
  filterChipsRow: { gap: 8, paddingVertical: 8 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { borderColor: COLORS.ink },
  filterChipText: { fontSize: 12, fontWeight: "600", color: COLORS.ink },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  shopBtn: {
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
  },
  shopBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13.5 },
  groupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  groupHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkWrap: { padding: 2 },
  choiceBadge: {
    backgroundColor: COLORS.choiceYellow,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  choiceText: { fontSize: 11, fontWeight: "800", color: COLORS.ink },
  shippedBy: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  saveFeeBanner: {
    backgroundColor: "#FFF7ED",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  saveFeeText: { fontSize: 12, color: COLORS.ink, fontWeight: "600" },
  itemRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  thumbWrap: { position: "relative", borderRadius: 10, overflow: "hidden" },
  thumb: { width: 92, height: 92 },
  thumbPlaceholder: { backgroundColor: COLORS.surfaceMuted },
  almostSoldBadge: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(17,24,39,0.72)",
    paddingVertical: 3,
    alignItems: "center",
  },
  almostSoldText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "700" },
  itemInfo: { flex: 1, gap: 4 },
  itemTitle: { fontSize: 13.5, fontWeight: "600", color: COLORS.ink },
  variantChip: { fontSize: 12, color: COLORS.inkSubtle },
  priceStepRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
  },
  priceCol: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  itemPrice: { fontSize: 15.5, fontWeight: "900", color: COLORS.ink },
  itemStrike: { fontSize: 11, color: COLORS.inkLight, textDecorationLine: "line-through" },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
  },
  stepBtn: { width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  stepSymbol: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  stepVal: { minWidth: 20, textAlign: "center", fontSize: 13, fontWeight: "700" },
  couponEligiblePill: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#FECDD3",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  couponEligibleText: { fontSize: 10.5, color: COLORS.brandRed, fontWeight: "700" },
  storeLink: { fontSize: 12, color: COLORS.inkSubtle, fontWeight: "600" },
  moreTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  bottomDock: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  freeShipBar: {
    backgroundColor: COLORS.commitmentBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 5,
  },
  freeShipRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  freeShipLabel: { flex: 1, fontSize: 12, color: COLORS.ink, fontWeight: "600" },
  progressTrack: { height: 4, backgroundColor: "#E5E7EB", borderRadius: 2, overflow: "hidden" },
  progressFill: { height: 4, backgroundColor: COLORS.brandRed, borderRadius: 2 },
  checkoutBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  allSelectBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  allText: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  totalAmount: { fontSize: 17.5, fontWeight: "900", color: COLORS.ink },
  savedText: { fontSize: 11.5, fontWeight: "700", color: COLORS.brandRed },
  checkoutBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 8,
    alignItems: "center",
  },
  checkoutDisabled: { opacity: 0.45 },
  checkoutBtnText: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "800" },
  checkoutSubText: { color: "#FFE4E6", fontSize: 10, fontWeight: "700" },
});
