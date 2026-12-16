import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  formatLkr,
  getProductSearchSuggestions,
  getProductPrice,
  getProductTitle,
  StoreProduct,
} from "@/config/storefront";
import { COLORS } from "@/theme/tokens";

interface ProductSearchSuggestionsProps {
  products: StoreProduct[];
  query: string;
  visible?: boolean;
  onSelectProduct: (product: StoreProduct) => void;
  onSeeAll: () => void;
}

export function ProductSearchSuggestions({
  products,
  query,
  visible = true,
  onSelectProduct,
  onSeeAll,
}: ProductSearchSuggestionsProps) {
  const trimmedQuery = query.trim();
  const suggestions = useMemo(
    () => getProductSearchSuggestions(products, trimmedQuery),
    [products, trimmedQuery]
  );

  if (!visible || !trimmedQuery) return null;

  return (
    <View style={styles.container}>
      {suggestions.length > 0 ? (
        suggestions.map((product) => (
          <Pressable
            key={product.id}
            style={styles.resultRow}
            accessibilityRole="button"
            onPress={() => onSelectProduct(product)}
          >
            <Ionicons name="search-outline" size={17} color={COLORS.inkSubtle} />
            <View style={styles.resultDetails}>
              <Text style={styles.resultTitle} numberOfLines={1}>
                {getProductTitle(product)}
              </Text>
              <Text style={styles.resultCategory} numberOfLines={1}>
                {product.category || "Product"}
              </Text>
            </View>
            <Text style={styles.resultPrice}>{formatLkr(getProductPrice(product))}</Text>
          </Pressable>
        ))
      ) : (
        <Text style={styles.emptyText}>No matching products yet.</Text>
      )}
      <Pressable
        style={styles.allResults}
        onPress={onSeeAll}
        accessibilityRole="button"
        accessibilityLabel={`See all results for ${trimmedQuery}`}
      >
        <Text style={styles.allResultsText} numberOfLines={1}>
          See all results for “{trimmedQuery}”
        </Text>
        <Ionicons name="arrow-forward" size={16} color={COLORS.brandRed} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 12,
    marginBottom: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: "hidden",
    zIndex: 30,
    elevation: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  resultRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  resultDetails: { flex: 1, minWidth: 0, gap: 2 },
  resultTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "700" },
  resultCategory: { color: COLORS.inkSubtle, fontSize: 11 },
  resultPrice: { color: COLORS.brandRed, fontSize: 12, fontWeight: "800" },
  emptyText: { color: COLORS.inkSubtle, fontSize: 13, padding: 14 },
  allResults: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceSoft,
  },
  allResultsText: {
    flex: 1,
    color: COLORS.brandRed,
    fontSize: 12.5,
    fontWeight: "700",
  },
});
