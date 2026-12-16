import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import { StoreProduct } from "@/config/storefront";
import { useAuth } from "@/context/AuthContext";
import { fetchStoreProducts } from "@/lib/base44";
import {
  clearRecentlyViewedProducts,
  getRecentlyViewedProductIds,
} from "@/lib/recentProducts";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";

export default function ViewedProductsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width, productColumns } = useResponsiveLayout();
  const itemWidth = getGridItemWidth(width - 24, productColumns, 10);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadViewedProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ids = await getRecentlyViewedProductIds(user?.id);
      if (ids.length === 0) {
        setProducts([]);
        return;
      }

      const catalog = await fetchStoreProducts(100);
      const productsById = new Map(catalog.products.map((product) => [product.id, product]));
      setProducts(ids.map((id) => productsById.get(id)).filter(
        (product): product is StoreProduct => product !== undefined
      ));
      if (catalog.error) setError(catalog.error);
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load viewed products."
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadViewedProducts();
  }, [loadViewedProducts]);

  const clearHistory = async () => {
    try {
      await clearRecentlyViewedProducts(user?.id);
      setProducts([]);
      setError(null);
    } catch (clearError: unknown) {
      setError(
        clearError instanceof Error ? clearError.message : "Unable to clear viewed products."
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.title}>Recently viewed</Text>
        <Pressable
          onPress={() => void clearHistory()}
          disabled={products.length === 0 || loading}
          accessibilityRole="button"
          accessibilityLabel="Clear viewed history"
        >
          <Text
            style={[
              styles.clearText,
              (products.length === 0 || loading) && styles.clearTextDisabled,
            ]}
          >
            Clear
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.brandRed} />
        </View>
      ) : error && products.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => void loadViewedProducts()}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          key={productColumns}
          data={products}
          keyExtractor={(item) => item.id}
          numColumns={productColumns}
          columnWrapperStyle={productColumns > 1 ? styles.gridRow : undefined}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>
                {error ?? "Products you view will appear here."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              containerStyle={{
                width: itemWidth,
                maxWidth: itemWidth,
                flexGrow: 0,
                flexShrink: 1,
              }}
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
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { color: COLORS.ink, fontSize: 17, fontWeight: "800" },
  clearText: { color: COLORS.brandRed, fontSize: 13, fontWeight: "700" },
  clearTextDisabled: { color: COLORS.inkLight },
  listContent: { flexGrow: 1, padding: 12, paddingBottom: 24, gap: 10 },
  gridRow: { gap: 10 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 12 },
  emptyText: { color: COLORS.inkSubtle, fontSize: 14, textAlign: "center" },
  retryButton: {
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryText: { color: COLORS.surface, fontSize: 13, fontWeight: "800" },
});
