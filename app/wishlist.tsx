import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { COLORS } from "@/theme/tokens";

export default function WishlistScreen() {
  const router = useRouter();
  const { items, removeWishlistItem } = useWishlist();
  const { width, productColumns } = useResponsiveLayout();
  const gridItemWidth = getGridItemWidth(width - 20, productColumns, 8);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Wishlist ({items.length})</Text>
        <View style={{ width: 24 }} />
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={44} color={COLORS.inkLight} />
          <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
          <Pressable style={styles.shopButton} onPress={() => router.push("/(tabs)/shop")}>
            <Text style={styles.shopButtonText}>Explore products</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          key={productColumns}
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={productColumns}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.content}
          renderItem={({ item }) => (
            <View style={{ width: gridItemWidth, maxWidth: gridItemWidth, flexShrink: 1 }}>
              <ProductCard
                product={item}
                containerStyle={{ width: "100%" }}
                onPress={() => router.push(`/product/${item.id}`)}
              />
              <Pressable
                style={styles.removeButton}
                onPress={() => removeWishlistItem(item.id)}
              >
                <Ionicons name="heart-dislike-outline" size={16} color={COLORS.brandRed} />
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  shopButton: {
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  shopButtonText: { color: "#FFFFFF", fontWeight: "800" },
  content: { padding: 10, gap: 10 },
  gridRow: { gap: 8 },
  removeButton: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  removeText: { color: COLORS.brandRed, fontSize: 12.5, fontWeight: "700" },
});
