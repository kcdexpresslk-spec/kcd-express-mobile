import React, { useState } from "react";
import { Image, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  StoreProduct,
  formatLkr,
  getProductDiscountPercent,
  getProductImage,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
  hasFreeShipping,
} from "@/config/storefront";
import { COLORS } from "@/theme/tokens";

interface ProductCardProps {
  product: StoreProduct;
  onPress: () => void;
  countdownLabel?: string;
  aspectRatio?: number;
  masonry?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function ProductCard({
  product,
  onPress,
  countdownLabel,
  aspectRatio = 1,
  masonry = false,
  containerStyle,
}: ProductCardProps) {
  const [naturalAspectRatio, setNaturalAspectRatio] = useState<number | null>(null);
  const imageUrl = getProductImage(product);
  const price = getProductPrice(product);
  const originalPrice = getProductOriginalPrice(product);
  const discountPct = getProductDiscountPercent(product);
  const rating =
    typeof product.rating === "number" && product.rating > 0 && product.rating <= 5
      ? product.rating.toFixed(1)
      : null;
  const soldCount =
    typeof product.sold_count === "string"
      ? product.sold_count.trim()
      : typeof product.sold_count === "number" &&
          Number.isFinite(product.sold_count) &&
          product.sold_count >= 0
        ? String(product.sold_count)
        : "";
  const soldLabel = soldCount ? `${soldCount} sold` : null;
  const reviewCount =
    typeof product.review_count === "number" && product.review_count > 0
      ? product.review_count
      : null;
  const isSale = Boolean(originalPrice || discountPct || product.is_super_deal);
  const imageWrapAspectRatio = masonry
    ? naturalAspectRatio ?? aspectRatio
    : aspectRatio;

  return (
    <Pressable style={[styles.card, containerStyle]} onPress={onPress}>
      <View style={[styles.imageWrap, { aspectRatio: imageWrapAspectRatio }]}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="contain"
            onLoad={(event) => {
              if (!masonry) return;
              const source = event.nativeEvent.source;
              if (!source) return;
              const { width, height } = source;
              if (width <= 0 || height <= 0) return;
              const ratio = Math.min(1.3, Math.max(0.72, width / height));
              setNaturalAspectRatio((current) => (current === ratio ? current : ratio));
            }}
          />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Ionicons name="cube-outline" size={28} color={COLORS.inkLight} />
          </View>
        )}

        {countdownLabel ? (
          <View style={styles.timerPill}>
            <Ionicons name="time" size={11} color={COLORS.brandRed} />
            <Text style={styles.timerText}>{countdownLabel}</Text>
          </View>
        ) : null}

        {discountPct ? (
          <View style={styles.discountRibbon}>
            <Text style={styles.discountRibbonText}>-{discountPct}%</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.inlineTitleRow}>
          {isSale ? (
            <View style={styles.saleBadge}>
              <Text style={styles.saleBadgeText}>Sale</Text>
            </View>
          ) : null}
          {product.is_choice === true ? (
            <View style={styles.choiceBadge}>
              <Text style={styles.choiceText}>Choice</Text>
            </View>
          ) : null}
          {product.is_super_deal ? (
            <View style={styles.dealBadge}>
              <Text style={styles.dealText}>SuperDeals</Text>
            </View>
          ) : null}
          <Text style={styles.title} numberOfLines={masonry ? 3 : 1}>
            {getProductTitle(product)}
          </Text>
        </View>

        {soldLabel || rating || reviewCount ? (
          <View style={styles.metaRow}>
            {soldLabel ? <Text style={styles.soldText}>{soldLabel}</Text> : null}
            {soldLabel && (rating || reviewCount) ? (
              <Text style={styles.sep}>|</Text>
            ) : null}
            {rating || reviewCount ? (
              <View style={styles.starRow}>
                {rating ? (
                  <>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Ionicons
                        key={star}
                        name={star <= Math.round(Number(rating)) ? "star" : "star-outline"}
                        size={9.5}
                        color={star <= Math.round(Number(rating)) ? "#F59E0B" : COLORS.inkLight}
                      />
                    ))}
                    <Text style={styles.ratingText}>{rating}</Text>
                  </>
                ) : null}
                {reviewCount ? (
                  <Text style={styles.ratingText}>
                    {rating ? `(${reviewCount})` : `${reviewCount} reviews`}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {hasFreeShipping(product) ? (
          <View style={styles.freeShipRow}>
            <Ionicons name="car-outline" size={14} color={COLORS.commitmentGreen} />
            <Text style={styles.freeShipText} numberOfLines={1}>
              Free shipping
            </Text>
          </View>
        ) : null}

        <View style={styles.voucherRow}>
          <View style={styles.voucherIcon}>
            <Text style={styles.voucherIconText}>%</Text>
          </View>
          <Text style={styles.voucherText} numberOfLines={1}>
            Promotions may be available at checkout
          </Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatLkr(price)}</Text>
          {originalPrice ? (
            <View style={styles.discPill}>
              <Text style={styles.discPillText} numberOfLines={1}>
                Disc.: {formatLkr(originalPrice)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minWidth: 0,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  imageWrap: {
    position: "relative",
    width: "100%",
    backgroundColor: COLORS.surfaceMuted,
  },
  image: { width: "100%", height: "100%" },
  placeholder: { alignItems: "center", justifyContent: "center" },
  timerPill: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255,255,255,0.94)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  timerText: { fontSize: 10, fontWeight: "700", color: COLORS.ink },
  discountRibbon: {
    position: "absolute",
    right: 0,
    bottom: 8,
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
  },
  discountRibbonText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  body: { padding: 8, gap: 4 },
  inlineTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  saleBadge: {
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  saleBadgeText: { fontSize: 9.5, fontWeight: "800", color: "#FFFFFF" },
  choiceBadge: {
    backgroundColor: COLORS.choiceYellow,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  choiceText: { fontSize: 9.5, fontWeight: "800", color: COLORS.ink },
  dealBadge: {
    backgroundColor: "#E0E7FF",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  dealText: { fontSize: 9.5, fontWeight: "700", color: "#3730A3" },
  title: {
    flexShrink: 1,
    fontSize: 12.5,
    lineHeight: 16,
    color: COLORS.ink,
    fontWeight: "500",
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" },
  soldText: { fontSize: 10.5, color: COLORS.inkSubtle },
  sep: { fontSize: 10, color: COLORS.inkLight },
  starRow: { flexDirection: "row", alignItems: "center", gap: 1 },
  ratingText: { fontSize: 10.5, fontWeight: "600", color: COLORS.inkMuted, marginLeft: 2 },
  freeShipRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  freeShipText: { fontSize: 10.5, fontWeight: "600", color: COLORS.commitmentGreen, flex: 1 },
  voucherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.brandPinkBg,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignSelf: "flex-start",
  },
  voucherIcon: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 3,
    paddingHorizontal: 3,
  },
  voucherIconText: { color: "#FFFFFF", fontSize: 9, fontWeight: "900" },
  voucherText: { fontSize: 10, color: COLORS.brandRedDark, fontWeight: "700" },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 2,
    gap: 5,
  },
  price: { fontSize: 15, fontWeight: "900", color: COLORS.ink },
  discPill: {
    backgroundColor: COLORS.brandPinkBg,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.brandRed,
  },
});
