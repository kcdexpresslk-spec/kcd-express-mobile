import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";
import Gallery from "@/components/product/Gallery";
import InfoBlock from "@/components/product/InfoBlock";
import PriceBlock from "@/components/product/PriceBlock";
import ShippingBox from "@/components/product/ShippingBox";
import Reviews from "@/components/product/Reviews";
import StoreCard from "@/components/product/StoreCard";
import Specs from "@/components/product/Specs";
import BottomBar from "@/components/product/BottomBar";
import VariantSheet from "@/components/product/VariantSheet";
import { useCheckout } from "@/checkout/store";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import {
  PREVIEW_PRODUCTS,
  STANDARD_SHIPPING_FEE,
  StoreProduct,
  getProductImage,
  getProductImages,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
  hasFreeShipping,
} from "@/config/storefront";
import { fetchStoreProducts } from "@/lib/base44";
import { getPlatformStorageItem, setPlatformStorageItem } from "@/lib/platformStorage";
import { recordRecentlyViewedProduct } from "@/lib/recentProducts";
import { SAMPLE_PRODUCT } from "@/lib/sampleProduct";

interface QaEntry {
  id: string;
  question: string;
  answer: string;
}

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setItems } = useCheckout();
  const { addToCart, itemCount } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [storeProduct, setStoreProduct] = useState<StoreProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<null | "buy" | "cart">(null);
  const [qaList, setQaList] = useState<QaEntry[]>([]);
  const [newQuestion, setNewQuestion] = useState("");

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const { products } = await fetchStoreProducts(80);
      const targetId = String(id || "");
      const found =
        products.find((p) => p.id === targetId) ??
        PREVIEW_PRODUCTS.find((p) => p.id === targetId) ??
        products[0] ??
        null;
      setStoreProduct(found);
      if (found) {
        void recordRecentlyViewedProduct(found.id);
      }

      const qaRaw = await getPlatformStorageItem(`kcd_qa_${targetId}`);
      if (qaRaw) {
        const parsed = JSON.parse(qaRaw);
        if (Array.isArray(parsed)) setQaList(parsed as QaEntry[]);
      }
    } catch {
      setStoreProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const title = storeProduct ? getProductTitle(storeProduct) : SAMPLE_PRODUCT.title;
  const price = storeProduct ? getProductPrice(storeProduct) : SAMPLE_PRODUCT.price;
  const oldPrice = storeProduct
    ? getProductOriginalPrice(storeProduct) ?? undefined
    : SAMPLE_PRODUCT.oldPrice;
  const images = useMemo(() => {
    if (!storeProduct) return SAMPLE_PRODUCT.images;
    const list = getProductImages(storeProduct);
    return list.length > 0 ? list : SAMPLE_PRODUCT.images;
  }, [storeProduct]);
  const storeName =
    (typeof storeProduct?.store_name === "string" && storeProduct.store_name.trim()) ||
    "KCD Official Store";
  const rating =
    typeof storeProduct?.rating === "number" && storeProduct.rating > 0
      ? storeProduct.rating
      : Number(SAMPLE_PRODUCT.rating) || 4.7;
  const soldText =
    storeProduct?.sold_count !== undefined && storeProduct?.sold_count !== null
      ? `${storeProduct.sold_count} sold`
      : SAMPLE_PRODUCT.sold;
  const freeShip = storeProduct ? hasFreeShipping(storeProduct) : true;
  const shippingFee = freeShip ? 0 : STANDARD_SHIPPING_FEE;
  const variants = useMemo(() => {
    if (storeProduct?.variants?.length) {
      return storeProduct.variants.map((v) => ({
        name: v.label,
        image: v.image || images[0],
      }));
    }
    return SAMPLE_PRODUCT.variants;
  }, [storeProduct, images]);

  const specsList = useMemo(() => {
    if (storeProduct?.specs && Object.keys(storeProduct.specs).length > 0) {
      return Object.entries(storeProduct.specs).map(([label, value]) => ({
        label,
        value: String(value),
      }));
    }
    return SAMPLE_PRODUCT.specs;
  }, [storeProduct]);

  const liked = storeProduct ? isWishlisted(storeProduct.id) : false;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${title} - Rs.${price.toLocaleString()} on KCD Express`,
      });
    } catch {
      // user cancelled
    }
  };

  const handleAskQuestion = async () => {
    if (!newQuestion.trim()) return;
    const entry: QaEntry = {
      id: `qa-${Date.now()}`,
      question: newQuestion.trim(),
      answer: `Thank you for asking! ${storeName} ships this item islandwide with KCD Buyer Protection.`,
    };
    const next = [entry, ...qaList];
    setQaList(next);
    setNewQuestion("");
    await setPlatformStorageItem(`kcd_qa_${id}`, JSON.stringify(next));
  };

  const openSellerChat = () => {
    const img = storeProduct ? getProductImage(storeProduct) : images[0];
    router.push(
      `/chat/${encodeURIComponent(storeName)}?productId=${encodeURIComponent(
        storeProduct?.id || String(id || "")
      )}&productName=${encodeURIComponent(title)}&productPrice=${encodeURIComponent(
        String(price)
      )}&productImage=${encodeURIComponent(img || "")}` as any
    );
  };

  if (loading) {
    return (
      <View style={[s.outer, { justifyContent: "center" }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={colors.price} />
      </View>
    );
  }

  return (
    <View style={s.outer}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={s.page}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Gallery images={images} />

          <View style={s.section}>
            <View style={s.titleHeartRow}>
              <View style={{ flex: 1 }}>
                <InfoBlock
                  title={title}
                  rating={rating}
                  sold={
                    typeof storeProduct?.sold_count === "number"
                      ? storeProduct.sold_count
                      : Number.parseInt(
                          String(storeProduct?.sold_count ?? SAMPLE_PRODUCT.sold).replace(/,/g, ""),
                          10
                        ) || undefined
                  }
                />
              </View>
              {storeProduct ? (
                <Pressable
                  style={s.heartBtn}
                  onPress={() => toggleWishlist(storeProduct)}
                  hitSlop={8}
                >
                  <Ionicons
                    name={liked ? "heart" : "heart-outline"}
                    size={22}
                    color={liked ? colors.price : colors.text}
                  />
                </Pressable>
              ) : null}
            </View>
            <PriceBlock price={price} oldPrice={oldPrice} />
            <Pressable style={s.voucherRow} onPress={() => router.push("/coupons")}>
              <Ionicons name="pricetag" size={14} color={colors.price} />
              <Text style={s.voucherText}>Rs.300.00 off over Rs.1,500 · Collect voucher</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.muted} />
            </Pressable>
          </View>

          <View style={s.section}>
            <View style={s.commitHeader}>
              <Ionicons name="shield-checkmark" size={17} color="#059669" />
              <Text style={s.commitTitle}>KCD Shopper Commitment</Text>
            </View>
            <ShippingBox fee={shippingFee} delivery="Est. Delivery: 2 - 5 business days" />
            <Pressable style={s.policyRow} onPress={() => router.push("/legal/returns")}>
              <Ionicons name="refresh-circle-outline" size={17} color="#059669" />
              <Text style={s.policyText}>Return & refund policy · 7-day protection</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.muted} />
            </Pressable>
            <Pressable style={s.policyRow} onPress={() => router.push("/legal/privacy")}>
              <Ionicons name="lock-closed-outline" size={17} color="#059669" />
              <Text style={s.policyText}>Security & Privacy · Safe payments</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.muted} />
            </Pressable>
          </View>

          <View style={s.section}>
            <Reviews
              rating={rating}
              count={Number(storeProduct?.review_count ?? SAMPLE_PRODUCT.reviews.length)}
              items={SAMPLE_PRODUCT.reviews}
            />
          </View>

          <View style={s.section}>
            <View style={s.qaHead}>
              <Text style={s.qaTitle}>Q&A ({qaList.length})</Text>
            </View>
            <View style={s.qaInputRow}>
              <TextInput
                style={s.qaInput}
                value={newQuestion}
                onChangeText={setNewQuestion}
                placeholder="Ask a question about this product..."
                placeholderTextColor={colors.muted}
              />
              <Pressable style={s.qaAskBtn} onPress={() => void handleAskQuestion()}>
                <Text style={s.qaAskText}>Ask</Text>
              </Pressable>
            </View>
            {qaList.map((qa) => (
              <View key={qa.id} style={s.qaCard}>
                <Text style={s.qaQ}>Q: {qa.question}</Text>
                <Text style={s.qaA}>A: {qa.answer}</Text>
              </View>
            ))}
          </View>

          <View style={s.section}>
            <StoreCard
              name={storeName}
              onVisit={() => router.push(`/store/${encodeURIComponent(storeName)}` as any)}
            />
          </View>

          <View style={s.section}>
            <Specs
              specs={specsList}
              description={String(storeProduct?.description || SAMPLE_PRODUCT.description)}
            />
          </View>
        </ScrollView>

        <View style={[s.topBar, { top: insets.top + 8 }]}>
          <Pressable style={s.floatBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Pressable style={s.searchPill} onPress={() => router.push("/search")}>
            <Ionicons name="search" size={16} color={colors.muted} />
            <Text style={s.searchPillText} numberOfLines={1}>
              {title}
            </Text>
          </Pressable>
          <Pressable style={s.floatBtn} onPress={() => void handleShare()}>
            <Ionicons name="share-social-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        <BottomBar
          onChat={openSellerChat}
          onCart={() => router.push("/(tabs)/cart")}
          onAdd={() => setSheet("cart")}
          onBuy={() => setSheet("buy")}
          cartCount={itemCount}
        />

        <VariantSheet
          visible={!!sheet}
          onClose={() => setSheet(null)}
          price={price}
          oldPrice={oldPrice}
          image={images[0]}
          variants={variants}
          onContinue={(variant, qty) => {
            if (sheet === "buy") {
              setItems([
                {
                  productId: storeProduct?.id || String(id || SAMPLE_PRODUCT.id),
                  title,
                  image: images[0],
                  price,
                  oldPrice,
                  qty,
                  variant,
                },
              ]);
              setSheet(null);
              router.push("/checkout/confirm");
            } else if (storeProduct) {
              addToCart(storeProduct, qty, variant);
              setSheet(null);
              Alert.alert("Added to Cart", `${title} (x${qty}) added to your cart.`);
            } else {
              setSheet(null);
            }
          }}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  outer: { flex: 1, backgroundColor: "#fff", alignItems: "center" },
  page: { flex: 1, width: "100%", maxWidth: 560, backgroundColor: "#fff" },
  section: {
    padding: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 8,
    borderBottomColor: colors.bg,
  },
  topBar: {
    position: "absolute",
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  floatBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  searchPill: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.92)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 6,
  },
  searchPillText: { flex: 1, fontSize: 13, color: colors.text },
  titleHeartRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  heartBtn: { padding: 4, marginTop: 2 },
  voucherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF1F2",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  voucherText: { flex: 1, fontSize: 12.5, fontWeight: "700", color: colors.price },
  commitHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  commitTitle: { fontSize: 15, fontWeight: "800", color: "#059669" },
  policyRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  policyText: { flex: 1, fontSize: 13, fontWeight: "600", color: colors.text },
  qaHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  qaTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  qaInputRow: { flexDirection: "row", gap: 8 },
  qaInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.text,
  },
  qaAskBtn: {
    backgroundColor: colors.text,
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  qaAskText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  qaCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  qaQ: { fontSize: 13, fontWeight: "700", color: colors.text },
  qaA: { fontSize: 12.5, color: colors.muted },
});
