import { useState } from "react";
import { View, ScrollView, Pressable, StyleSheet } from "react-native";
import { Stack, router } from "expo-router";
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
import { SAMPLE_PRODUCT } from "@/lib/sampleProduct";

export default function ProductScreen() {
  const insets = useSafeAreaInsets();
  const { setItems } = useCheckout();
  const [sheet, setSheet] = useState<null | "buy" | "cart">(null);

  // TODO: later load the real product from Base44 using the id in the URL
  const product = SAMPLE_PRODUCT;

  return (
    <View style={s.outer}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={s.page}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Gallery images={product.images} />

          <View style={s.section}>
            <InfoBlock title={product.title} rating={product.rating} sold={product.sold} />
            <PriceBlock price={product.price} oldPrice={product.oldPrice} />
          </View>
          <View style={s.section}>
            <ShippingBox fee={product.shippingFee} delivery={product.delivery} />
          </View>
          <View style={s.section}>
            <Reviews rating={product.rating} count={product.reviews.length} items={product.reviews} />
          </View>
          <View style={s.section}>
            <StoreCard name={product.storeName} onVisit={() => {}} />
          </View>
          <View style={s.section}>
            <Specs specs={product.specs} description={product.description} />
          </View>
        </ScrollView>

        <Pressable style={[s.floatBtn, { top: insets.top + 8, left: 12 }]} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Pressable style={[s.floatBtn, { top: insets.top + 8, right: 12 }]} onPress={() => {}}>
          <Ionicons name="share-social-outline" size={22} color={colors.text} />
        </Pressable>

        <BottomBar
          onChat={() => {}}
          onCart={() => router.push("/cart")}
          onAdd={() => setSheet("cart")}
          onBuy={() => setSheet("buy")}
        />

        <VariantSheet
          visible={!!sheet}
          onClose={() => setSheet(null)}
          price={product.price}
          oldPrice={product.oldPrice}
          image={product.images[0]}
          variants={product.variants}
          onContinue={(variant, qty) => {
            const item = {
              productId: product.id,
              title: product.title,
              image: product.images[0],
              price: product.price,
              oldPrice: product.oldPrice,
              qty,
              variant,
            };
            if (sheet === "buy") {
              setItems([item]);
              setSheet(null);
              router.push("/checkout/address");
            } else {
              // TODO: connect to the existing cart logic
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
  section: { padding: spacing.md, gap: spacing.sm, borderBottomWidth: 8, borderBottomColor: colors.bg },
  floatBtn: {
    position: "absolute", width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center",
  },
});
