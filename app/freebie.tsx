import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import {
  StoreProduct,
  formatLkr,
  getProductImage,
  getProductPrice,
  getProductTitle,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";

export default function FreebieScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFreebies = useCallback(async () => {
    setLoading(true);
    try {
      const { products: loaded } = await fetchStoreProducts(20);
      setProducts(loaded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFreebies();
  }, [loadFreebies]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.heroHeader}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </Pressable>
          <View style={styles.rightPills}>
            <View style={styles.sidePill}>
              <Text style={styles.sidePillText}>Freebie Record</Text>
            </View>
            <View style={styles.sidePill}>
              <Text style={styles.sidePillText}>Rules</Text>
            </View>
          </View>
        </View>

        <View style={styles.heroBanner}>
          <Text style={styles.heroSmall}>KCD EXPRESS</Text>
          <Text style={styles.heroBig}>FREEBIE</Text>
        </View>

        <View style={styles.stepsStrip}>
          <Text style={styles.stepText}>1 Choose Freebie</Text>
          <Text style={styles.arrow}>›››</Text>
          <Text style={styles.stepText}>2 Share To Cut Price</Text>
          <Text style={styles.arrow}>›››</Text>
          <Text style={styles.stepText}>3 Get Freebie</Text>
        </View>
      </View>

      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>Choose Your Freebie</Text>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#EC4899" />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.list}>
            {products.map((item) => {
              const img = getProductImage(item);
              const price = getProductPrice(item);
              return (
                <View key={item.id} style={styles.itemRow}>
                  {img ? (
                    <Image source={{ uri: img }} style={styles.thumb} resizeMode="cover" />
                  ) : (
                    <View style={[styles.thumb, styles.placeholder]} />
                  )}
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {getProductTitle(item)}
                    </Text>
                    <View style={styles.bottomRow}>
                      <View>
                        <Text style={styles.freeText}>FREE</Text>
                        <Text style={styles.oldPrice}>{formatLkr(price)}</Text>
                      </View>
                      <Pressable
                        style={styles.getBtn}
                        onPress={() =>
                          Alert.alert("Freebie Selected", `Selected "${getProductTitle(item)}"!`)
                        }
                      >
                        <Text style={styles.getBtnText}>Get it!</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#5B21B6" },
  heroHeader: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 14, gap: 10 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rightPills: { gap: 4, alignItems: "flex-end" },
  sidePill: {
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sidePillText: { color: "#FFFFFF", fontSize: 10.5, fontWeight: "700" },
  heroBanner: { alignItems: "center", gap: 2 },
  heroSmall: { color: "#FDE047", fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  heroBig: { color: "#FFFFFF", fontSize: 34, fontWeight: "900", letterSpacing: 1 },
  stepsStrip: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  stepText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  arrow: { color: "#C4B5FD", fontSize: 11, fontWeight: "800" },
  sheet: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#DB2777",
    textAlign: "center",
    marginBottom: 10,
  },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 14, paddingBottom: 24, gap: 14 },
  itemRow: {
    flexDirection: "row",
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  thumb: { width: 92, height: 92, borderRadius: 10 },
  placeholder: { backgroundColor: COLORS.surfaceMuted },
  itemName: { fontSize: 14.5, fontWeight: "700", color: COLORS.ink },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 4,
  },
  freeText: { fontSize: 17, fontWeight: "900", color: "#EC4899" },
  oldPrice: { fontSize: 12, color: COLORS.inkLight, textDecorationLine: "line-through" },
  getBtn: {
    backgroundColor: "#EC4899",
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 9,
  },
  getBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
