import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Keyboard,
  Image,
  Modal,
  Pressable,
  Share,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
} from "react-native";
import * as Linking from "expo-linking";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "@/components/ProductCard";
import { ProductSearchSuggestions } from "@/components/ProductSearchSuggestions";
import {
  StoreProduct,
  FREE_SHIPPING_THRESHOLD,
  formatLkr,
  getProductDiscountPercent,
  getProductImages,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
  hasFreeShipping,
} from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { fetchStoreProductById, fetchStoreProducts } from "@/lib/base44";
import { COLORS } from "@/theme/tokens";
import { getGridItemWidth, useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { useWishlist } from "@/context/WishlistContext";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";
import { useAuth } from "@/context/AuthContext";
import { recordRecentlyViewedProduct } from "@/lib/recentProducts";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart, itemCount, subtotal } = useCart();
  const { user, loading: authLoading } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { width: screenWidth, height: screenHeight, isDesktop } = useResponsiveLayout();

  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [related, setRelated] = useState<StoreProduct[]>([]);
  const [searchCatalog, setSearchCatalog] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cartToastVisible, setCartToastVisible] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const viewerScrollRef = useRef<ScrollViewInstance | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(12)).current;

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerIntent, setPickerIntent] = useState<"cart" | "buy">("cart");
  const [selectedVariant, setSelectedVariant] = useState<string>("Standard");
  const [quantity, setQuantity] = useState(1);

  const loadProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [item, { products: list }] = await Promise.all([
        fetchStoreProductById(String(id)),
        fetchStoreProducts(60),
      ]);
      setProduct(item);
      setProductSearch(item ? getProductTitle(item) : "");
      setSearchCatalog(list);
      if (item?.variants?.[0]?.label) {
        setSelectedVariant(item.variants[0].label);
      }
      setRelated(list.filter((p) => p.id !== item?.id).slice(0, 6));
    } catch (error: unknown) {
      setProduct(null);
      setLoadError(
        error instanceof Error ? error.message : "Unable to load this product."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    if (!product || authLoading) return;
    void recordRecentlyViewedProduct(product.id, user?.id).catch((error: unknown) => {
      console.error("[Recently viewed] Could not save product history.", error);
    });
  }, [product?.id, user?.id, authLoading]);

  useEffect(() => {
    if (!cartToastVisible) return;
    const useNativeDriver = Platform.OS !== "web";
    Animated.parallel([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver,
      }),
      Animated.spring(toastTranslateY, {
        toValue: 0,
        speed: 24,
        bounciness: 4,
        useNativeDriver,
      }),
    ]).start();
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver,
        }),
        Animated.timing(toastTranslateY, {
          toValue: 12,
          duration: 180,
          useNativeDriver,
        }),
      ]).start(({ finished }) => {
        if (finished) setCartToastVisible(false);
      });
    }, 1800);
    return () => clearTimeout(timer);
  }, [cartToastVisible, toastOpacity, toastTranslateY]);

  const images = useMemo(() => (product ? getProductImages(product) : []), [product]);
  const variantOptions = useMemo(() => {
    if (product?.variants && product.variants.length > 0) {
      return product.variants;
    }
    return [{ label: "Standard", image: images[0] }];
  }, [product, images]);

  const openPicker = (intent: "cart" | "buy") => {
    setPickerIntent(intent);
    setPickerVisible(true);
  };

  const confirmPicker = () => {
    if (!product) return;
    addToCart(product, quantity, selectedVariant);
    setPickerVisible(false);
    if (pickerIntent === "buy") {
      router.push("/checkout");
    } else {
      toastOpacity.setValue(0);
      toastTranslateY.setValue(12);
      setCartToastVisible(true);
    }
  };

  const searchProducts = () => {
    const query = productSearch.trim();
    Keyboard.dismiss();
    setShowProductSuggestions(false);
    router.push(
      query
        ? { pathname: "/(tabs)/shop", params: { search: query } }
        : "/(tabs)/shop"
    );
  };

  const shareProduct = useCallback(async () => {
    if (!product) return;
    const title = getProductTitle(product);
    const url =
      Platform.OS === "web" && typeof window !== "undefined"
        ? `${window.location.origin}/product/${encodeURIComponent(product.id)}`
        : Linking.createURL(`product/${encodeURIComponent(product.id)}`);

    try {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        if (typeof navigator.share === "function") {
          await navigator.share({ title, text: title, url });
        } else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          window.alert("Product link copied to clipboard.");
        } else {
          window.prompt("Copy this product link", url);
        }
        return;
      }

      await Share.share({
        title,
        message: `${title}\n${url}`,
        url,
      });
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") return;
      console.error("[Product sharing] Could not share product.", error);
      const message = "Could not share this product. Please try again.";
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert(message);
      } else {
        Alert.alert("Unable to share", message);
      }
    }
  }, [product]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.topSearchHeader}>
          <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Go back">
            <Ionicons name="chevron-back" size={23} color={COLORS.ink} />
          </Pressable>
          <View style={[styles.topSearchPill, styles.loadingSearch]} />
        </View>
        <ScrollView contentContainerStyle={styles.loadingContent}>
          <ProductGridSkeleton columns={1} rows={1} />
          <View style={styles.loadingInfo}>
            <View style={styles.loadingLine} />
            <View style={[styles.loadingLine, styles.loadingLineShort]} />
            <View style={[styles.loadingLine, styles.loadingPrice]} />
          </View>
        </ScrollView>
        <View style={styles.bottomDock}>
          <View style={styles.loadingActions}>
            <View style={styles.loadingButton} />
            <View style={[styles.loadingButton, styles.loadingButtonPrimary]} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorTitle}>{loadError ? "Product unavailable" : "Product not found"}</Text>
        {loadError ? <Text style={styles.errorMessage}>{loadError}</Text> : null}
        {loadError ? (
          <Pressable style={styles.backFallback} onPress={() => void loadProduct()}>
            <Text style={styles.backFallbackText}>Try again</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.backFallback} onPress={() => router.back()}>
          <Text style={styles.backFallbackText}>Go Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const price = getProductPrice(product);
  const originalPrice = getProductOriginalPrice(product);
  const discountPct = getProductDiscountPercent(product);
  const productRating =
    typeof product.rating === "number" &&
    Number.isFinite(product.rating) &&
    product.rating >= 0 &&
    product.rating <= 5
      ? product.rating
      : null;
  const soldCount =
    typeof product.sold_count === "string"
      ? product.sold_count.trim()
      : typeof product.sold_count === "number" &&
          Number.isFinite(product.sold_count) &&
          product.sold_count >= 0
        ? String(product.sold_count)
        : "";
  const specEntries = product.specs ? Object.entries(product.specs) : [];
  const storeName =
    typeof product.store_name === "string" && product.store_name.trim().length > 0
      ? product.store_name.trim()
      : "KCD Official Store";
  const freeShipThreshold = FREE_SHIPPING_THRESHOLD;
  const freeShipProgress = Math.min(1, subtotal / freeShipThreshold);
  const galleryHeight = Math.min(
    360,
    Math.max(220, Math.min(screenWidth * 0.85, screenHeight * 0.45))
  );
  const relatedItemWidth = getGridItemWidth(screenWidth - 24, 2, 10);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topSearchHeader}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={23} color={COLORS.ink} />
        </Pressable>
        <View style={styles.topSearchPill}>
          <TextInput
            style={styles.topSearchPlaceholder}
            value={productSearch}
            onChangeText={(value) => {
              setProductSearch(value);
              setShowProductSuggestions(Boolean(value.trim()));
            }}
            onFocus={() => setShowProductSuggestions(Boolean(productSearch.trim()))}
            placeholder="Search products..."
            placeholderTextColor={COLORS.inkSubtle}
            returnKeyType="search"
            onSubmitEditing={searchProducts}
            accessibilityLabel="Search products"
          />
          <Pressable
            style={styles.topSearchIcon}
            onPress={searchProducts}
            accessibilityLabel="Submit product search"
          >
            <Ionicons name="search" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
        <Pressable
          onPress={() => void shareProduct()}
          hitSlop={8}
          accessibilityLabel="Share product"
        >
          <Ionicons name="share-social-outline" size={21} color={COLORS.ink} />
        </Pressable>
        <Pressable style={styles.coinMini} onPress={() => router.push("/gems")}>
          <Ionicons name="diamond" size={13} color="#A855F7" />
          <Text style={styles.coinMiniText}>10</Text>
        </Pressable>
      </View>

      <ProductSearchSuggestions
        products={searchCatalog}
        query={productSearch}
        visible={showProductSuggestions}
        onSelectProduct={(suggestedProduct) => {
          Keyboard.dismiss();
          setShowProductSuggestions(false);
          router.push(`/product/${suggestedProduct.id}`);
        }}
        onSeeAll={searchProducts}
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
        <View style={styles.galleryWrap}>
          {images.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
                setActiveImageIdx(idx);
              }}
            >
              {images.map((uri, i) => (
                <Pressable
                  key={`${uri}-${i}`}
                  style={{ width: screenWidth, height: galleryHeight }}
                  onPress={() => {
                    setActiveImageIdx(i);
                    setViewerVisible(true);
                  }}
                  accessibilityLabel={`View product image ${i + 1} of ${images.length}`}
                >
                  <Image
                    source={{ uri }}
                    style={[styles.heroImage, { width: screenWidth, height: galleryHeight }]}
                    resizeMode="contain"
                  />
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View
              style={[
                styles.heroImage,
                { width: screenWidth, height: galleryHeight },
                styles.heroPlaceholder,
              ]}
            >
              <Ionicons name="cube-outline" size={54} color={COLORS.inkLight} />
            </View>
          )}

          <View style={styles.socialProofOverlay}>
            <View style={styles.proofPill}>
              <Ionicons name="flame" size={12} color={COLORS.brandRed} />
              <Text style={styles.proofText}>Positive reviews</Text>
            </View>
            <View style={styles.proofPill}>
              <Ionicons name="thumbs-up" size={12} color={COLORS.brandYellow} />
              <Text style={styles.proofText}>Popular in cart</Text>
            </View>
          </View>

          <View style={styles.galleryFooter}>
            <View style={styles.itemCountPill}>
              <Text style={styles.itemCountText}>
                Item {Math.min(activeImageIdx + 1, Math.max(images.length, 1))}/
                {Math.max(images.length, 1)} | Review
              </Text>
            </View>
            <Pressable
              style={styles.heartBtn}
              onPress={() => toggleWishlist(product)}
              accessibilityLabel={
                isWishlisted(product.id) ? "Remove from wishlist" : "Add to wishlist"
              }
            >
              <Ionicons
                name={isWishlisted(product.id) ? "heart" : "heart-outline"}
                size={20}
                color={isWishlisted(product.id) ? COLORS.brandRed : COLORS.ink}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.mainBlock}>
          <Text style={styles.title}>{getProductTitle(product)}</Text>

          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name={productRating !== null && star <= Math.round(productRating) ? "star" : "star-outline"}
                size={13}
                color={productRating !== null && star <= Math.round(productRating) ? "#F59E0B" : COLORS.inkLight}
              />
            ))}
            {productRating !== null || soldCount ? (
              <Text style={styles.ratingValue}>
                {productRating !== null ? productRating.toFixed(1) : ""}
                {productRating !== null && soldCount ? " | " : ""}
                {soldCount ? `${soldCount} sold` : ""}
              </Text>
            ) : null}
          </View>

          <View style={styles.choiceStrip}>
            <View style={styles.choiceBadge}>
              <Text style={styles.choiceText}>Choice</Text>
            </View>
            <Text style={styles.choiceStripText}>
              {hasFreeShipping(product)
                ? "Free shipping"
                : `Free shipping over ${formatLkr(freeShipThreshold)}`}
            </Text>
          </View>

          <View style={styles.priceBlock}>
            <Text style={styles.price}>{formatLkr(price)}</Text>
            {discountPct ? (
              <View style={styles.offPill}>
                <Text style={styles.offText}>{discountPct}% off</Text>
              </View>
            ) : null}
            {originalPrice ? (
              <Text style={styles.strike}>{formatLkr(originalPrice)}</Text>
            ) : null}
          </View>

          <Text style={styles.taxHint}>Tax excluded, add at checkout if applicable</Text>

          <View style={styles.offerRows}>
            <View style={styles.offerLine}>
              <View style={styles.pctTag}>
                <Text style={styles.pctTagText}>%</Text>
              </View>
              <Text style={styles.offerRedText}>Promotions may be available at checkout</Text>
              <Ionicons name="chevron-forward" size={15} color={COLORS.inkLight} />
            </View>
            <Pressable style={styles.offerLine} onPress={() => router.push("/choice-zone")}>
              <Ionicons name="pricetag-outline" size={15} color={COLORS.brandRed} />
              <Text style={styles.offerRedText}>Special offer</Text>
              <Ionicons name="chevron-forward" size={15} color={COLORS.inkLight} />
            </Pressable>
          </View>
        </View>

        <View style={styles.commitCard}>
          <View style={styles.commitRow}>
            <Ionicons name="car-outline" size={18} color={COLORS.commitmentGreen} />
            <View style={{ flex: 1 }}>
              <Text style={styles.commitBold}>
                {hasFreeShipping(product)
                  ? "Free shipping"
                  : `Free shipping over ${formatLkr(freeShipThreshold)}`}
              </Text>
              <Text style={styles.commitGreenSub}>Fastest delivery in 6 days</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.inkLight} />
          </View>
          <Pressable
            style={styles.commitRow}
            onPress={() => router.push("/legal/returns")}
            accessibilityRole="button"
            accessibilityLabel="Read the return and refund policy"
          >
            <Ionicons name="refresh-outline" size={18} color={COLORS.commitmentGreen} />
            <Text style={[styles.commitBold, { flex: 1 }]}>Return & refund policy</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.inkLight} />
          </Pressable>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionTop}>
            <Text style={styles.sectionTitle}>Reviews</Text>
            <Text style={styles.verifiedTag}>✓ All from verified purchases</Text>
          </View>
          <View style={styles.reviewScoreRow}>
            <Text style={styles.reviewScoreBig}>
              {productRating !== null ? productRating.toFixed(1) : "—"}
            </Text>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name={productRating !== null && star <= Math.round(productRating) ? "star" : "star-outline"}
                size={14}
                color={productRating !== null && star <= Math.round(productRating) ? "#F59E0B" : COLORS.inkLight}
              />
            ))}
            <Text style={styles.ratingCountText}>
              {typeof product.review_count === "number" && product.review_count > 0
                ? `${product.review_count} ratings`
                : "No ratings yet"}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reviewChipRow}>
            <View style={styles.reviewChip}>
              <Text style={styles.reviewChipText}>Performance : Fast</Text>
            </View>
            <View style={styles.reviewChip}>
              <Text style={styles.reviewChipText}>Compatibility : Verified</Text>
            </View>
          </ScrollView>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionTop}>
            <Text style={styles.sectionTitle}>Q&A</Text>
            <Text style={styles.mutedLink}>Ask shoppers ›</Text>
          </View>
          <View style={styles.qaBox}>
            <Text style={styles.qaQ}>Q: Is this covered by KCD Express buyer protection?</Text>
            <Text style={styles.qaA}>A: Yes, includes verified shipping and return support.</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.storeHeaderRow}>
            <View style={styles.storeAvatar}>
              <Ionicons name="storefront" size={18} color={COLORS.brandPurple} />
            </View>
            <Text style={styles.storeName}>{storeName}</Text>
            <Pressable
              style={styles.visitStoreBtn}
              onPress={() => router.push(`/store/${encodeURIComponent(storeName)}`)}
            >
              <Text style={styles.visitStoreText}>Visit store</Text>
            </Pressable>
          </View>
          <View style={styles.storeBadges}>
            <View style={styles.storeStatChip}>
              <Ionicons name="flame" size={12} color={COLORS.ink} />
              <Text style={styles.storeStatText}>9,000+ Sold</Text>
            </View>
            <View style={styles.storeStatChip}>
              <Ionicons name="thumbs-up" size={12} color={COLORS.ink} />
              <Text style={styles.storeStatText}>98.1% positive</Text>
            </View>
            <View style={styles.storeStatChip}>
              <Ionicons name="star" size={12} color={COLORS.ink} />
              <Text style={styles.storeStatText}>5.0 store rating</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Product details</Text>
          {specEntries.length > 0 ? (
            <View style={styles.specTable}>
              {specEntries.map(([k, v]) => (
                <View key={k} style={styles.specRow}>
                  <Text style={styles.specKey}>{k}</Text>
                  <Text style={styles.specVal}>{v}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <Text style={styles.description}>
            {product.description ||
              "Authentic item supplied by KCD Express partner store, tested before shipment."}
          </Text>
        </View>

        {related.length > 0 ? (
          <View style={styles.moreSection}>
            <Text style={styles.sectionTitle}>More to love</Text>
            <View style={styles.relatedGrid}>
              {related.map((item) => (
                <View
                  key={item.id}
                  style={[styles.relatedCol, { width: relatedItemWidth }]}
                >
                  <ProductCard
                    product={item}
                    onPress={() => router.replace(`/product/${item.id}` as any)}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.bottomDock}>
        <Pressable
          style={styles.freeShipBar}
          onPress={() => router.push("/(tabs)/shop")}
        >
          <View style={styles.freeShipTop}>
            <Ionicons name="checkmark-circle" size={14} color={COLORS.brandRed} />
            <Text style={styles.freeShipPrompt}>Free shipping on Choice items</Text>
            <Text style={styles.addMoreText}>Add more ›</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(12, freeShipProgress * 100)}%` }]} />
          </View>
        </Pressable>

        <View style={styles.bottomBar}>
          <Pressable
            style={styles.iconAction}
            onPress={() => router.push(`/store/${encodeURIComponent(storeName)}`)}
          >
            <Ionicons name="storefront-outline" size={21} color={COLORS.ink} />
          </Pressable>
          <Pressable style={styles.iconAction} onPress={() => router.push("/(tabs)/account")}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.ink} />
          </Pressable>
          <Pressable style={styles.iconAction} onPress={() => router.push("/(tabs)/cart")}>
            <Ionicons name="cart-outline" size={22} color={COLORS.ink} />
            {itemCount > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{itemCount}</Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable style={styles.addCartPill} onPress={() => openPicker("cart")}>
            <Text style={styles.addCartText}>Add to cart</Text>
          </Pressable>
          <Pressable style={styles.buyNowSmall} onPress={() => openPicker("buy")}>
            <Text style={styles.buyNowText}>Buy now</Text>
          </Pressable>
        </View>
      </View>

      {cartToastVisible ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.cartToast,
            {
              opacity: toastOpacity,
              transform: [{ translateY: toastTranslateY }],
            },
          ]}
        >
          <Ionicons name="checkmark-circle" size={19} color="#FFFFFF" />
          <Text style={styles.cartToastText}>Added to cart</Text>
        </Animated.View>
      ) : null}

      <Modal
        visible={viewerVisible}
        animationType="fade"
        onRequestClose={() => setViewerVisible(false)}
        onShow={() => {
          requestAnimationFrame(() => {
            viewerScrollRef.current?.scrollTo({
              x: activeImageIdx * screenWidth,
              animated: false,
            });
          });
        }}
      >
        <SafeAreaView style={styles.viewerSafe}>
          <View style={styles.viewerHeader}>
            <Pressable
              onPress={() => setViewerVisible(false)}
              hitSlop={10}
              accessibilityLabel="Close image viewer"
            >
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.viewerCount}>
              {activeImageIdx + 1} / {images.length}
            </Text>
            <View style={styles.viewerHeaderSpacer} />
          </View>
          <ScrollView
            ref={viewerScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              setActiveImageIdx(
                Math.min(
                  images.length - 1,
                  Math.max(0, Math.round(event.nativeEvent.contentOffset.x / screenWidth))
                )
              );
            }}
          >
            {images.map((uri, i) => (
              <View
                key={`${uri}-viewer-${i}`}
                style={[styles.viewerImagePage, { width: screenWidth }]}
              >
                <Image source={{ uri }} style={styles.viewerImage} resizeMode="contain" />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Select option & quantity</Text>
              <Pressable onPress={() => setPickerVisible(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>

            <View style={styles.saleStrip}>
              <Text style={styles.saleLabel}>Sale</Text>
              <Text style={styles.salePrice}>{formatLkr(price)}</Text>
            </View>

            <Text style={styles.variantHeading}>Option: {selectedVariant}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.variantRow}>
              {variantOptions.map((v) => {
                const active = selectedVariant === v.label;
                return (
                  <Pressable
                    key={v.label}
                    style={[styles.variantTile, active && styles.variantTileActive]}
                    onPress={() => setSelectedVariant(v.label)}
                  >
                    {v.image ? <Image source={{ uri: v.image }} style={styles.variantImg} /> : null}
                    <Text style={styles.variantLabel}>{v.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.qtySection}>
              <Text style={styles.variantHeading}>Qty</Text>
              <View style={styles.stepper}>
                <Pressable
                  style={styles.stepBtn}
                  onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Text style={styles.stepSymbol}>-</Text>
                </Pressable>
                <Text style={styles.stepVal}>{quantity}</Text>
                <Pressable style={styles.stepBtn} onPress={() => setQuantity((q) => q + 1)}>
                  <Text style={styles.stepSymbol}>+</Text>
                </Pressable>
              </View>
            </View>

            <Pressable style={styles.continueModalBtn} onPress={confirmPicker}>
              <Text style={styles.continueModalText}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorTitle: { fontSize: 18, fontWeight: "700", color: COLORS.ink, textAlign: "center" },
  errorMessage: { maxWidth: 320, textAlign: "center", fontSize: 13, color: COLORS.inkMuted },
  backFallback: {
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  backFallbackText: { color: "#FFFFFF", fontWeight: "700" },
  topSearchHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topSearchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    gap: 6,
  },
  topSearchPlaceholder: { flex: 1, fontSize: 13, color: COLORS.ink },
  topSearchIcon: {
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  coinMini: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  coinMiniText: { fontSize: 11.5, fontWeight: "800", color: COLORS.ink },
  scrollContent: { paddingBottom: 18, gap: 8 },
  loadingSearch: { height: 34, backgroundColor: COLORS.surfaceMuted, borderWidth: 0 },
  loadingContent: { paddingBottom: 12 },
  loadingInfo: { padding: 14, gap: 10 },
  loadingLine: { height: 14, width: "90%", backgroundColor: "#E5E7EB", borderRadius: 8 },
  loadingLineShort: { width: "55%" },
  loadingPrice: { width: "38%", height: 22, marginTop: 6 },
  loadingActions: { flexDirection: "row", gap: 10, padding: 12 },
  loadingButton: { flex: 1, height: 42, borderRadius: 999, backgroundColor: "#E5E7EB" },
  loadingButtonPrimary: { backgroundColor: "#FBCAD3" },
  viewerSafe: { flex: 1, backgroundColor: "#111827" },
  viewerHeader: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  viewerCount: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  viewerHeaderSpacer: { width: 28 },
  viewerImagePage: { flex: 1, alignItems: "center", justifyContent: "center" },
  viewerImage: { width: "100%", height: "100%" },
  galleryWrap: { position: "relative", backgroundColor: COLORS.surface },
  heroImage: { height: 320 },
  heroPlaceholder: {
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  socialProofOverlay: {
    position: "absolute",
    left: 12,
    bottom: 52,
    gap: 6,
  },
  proofPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(31, 41, 55, 0.72)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  proofText: { color: "#FFFFFF", fontSize: 11, fontWeight: "600" },
  galleryFooter: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemCountPill: {
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  itemCountText: { fontSize: 11.5, fontWeight: "700", color: COLORS.ink },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  mainBlock: { backgroundColor: COLORS.surface, padding: 14, gap: 7 },
  title: { fontSize: 15.5, fontWeight: "600", color: COLORS.ink, lineHeight: 21 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingValue: { fontSize: 12.5, color: COLORS.inkMuted, fontWeight: "600", marginLeft: 4 },
  choiceStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEFCE8",
    padding: 7,
    borderRadius: 6,
  },
  choiceBadge: {
    backgroundColor: COLORS.choiceYellow,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  choiceText: { fontSize: 11, fontWeight: "800", color: COLORS.ink },
  choiceStripText: { fontSize: 12.5, fontWeight: "600", color: COLORS.ink },
  priceBlock: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  price: { fontSize: 25, fontWeight: "900", color: COLORS.brandRed },
  offPill: {
    backgroundColor: COLORS.brandPinkBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  offText: { fontSize: 12, fontWeight: "800", color: COLORS.brandRed },
  strike: { fontSize: 14, color: COLORS.inkLight, textDecorationLine: "line-through" },
  taxHint: { fontSize: 12, color: COLORS.inkSubtle },
  offerRows: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  offerLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  pctTag: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  pctTagText: { color: "#FFFFFF", fontSize: 10, fontWeight: "900" },
  offerRedText: { flex: 1, color: COLORS.brandRed, fontSize: 13, fontWeight: "600" },
  commitCard: { backgroundColor: COLORS.surface, padding: 14, gap: 12 },
  commitRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  commitBold: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  commitGreenSub: { fontSize: 12.5, fontWeight: "600", color: COLORS.commitmentGreen },
  sectionCard: { backgroundColor: COLORS.surface, padding: 14, gap: 10 },
  sectionTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 16.5, fontWeight: "800", color: COLORS.ink },
  verifiedTag: { fontSize: 11.5, color: COLORS.commitmentGreen, fontWeight: "600" },
  reviewScoreRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  reviewScoreBig: { fontSize: 22, fontWeight: "900", color: COLORS.ink, marginRight: 4 },
  ratingCountText: { fontSize: 12.5, color: COLORS.inkSubtle, marginLeft: 4 },
  reviewChipRow: { gap: 8 },
  reviewChip: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  reviewChipText: { fontSize: 12, color: COLORS.ink, fontWeight: "500" },
  mutedLink: { fontSize: 12.5, color: COLORS.inkSubtle },
  qaBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  qaQ: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  qaA: { fontSize: 12.5, color: COLORS.inkMuted },
  storeHeaderRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  storeAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.brandPinkBg,
    alignItems: "center",
    justifyContent: "center",
  },
  storeName: { flex: 1, fontSize: 15.5, fontWeight: "800", color: COLORS.ink },
  visitStoreBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  visitStoreText: { fontSize: 12.5, fontWeight: "700", color: COLORS.ink },
  storeBadges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  storeStatChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  storeStatText: { fontSize: 11.5, fontWeight: "600", color: COLORS.ink },
  specTable: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, overflow: "hidden" },
  specRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: COLORS.border },
  specKey: {
    width: "42%",
    backgroundColor: COLORS.surfaceMuted,
    padding: 9,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  specVal: { flex: 1, padding: 9, fontSize: 12.5, color: COLORS.ink, fontWeight: "500" },
  description: { fontSize: 13.5, color: COLORS.inkMuted, lineHeight: 19 },
  moreSection: { paddingHorizontal: 12, gap: 10 },
  relatedGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  relatedCol: {},
  bottomDock: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cartToast: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 116,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: "#111827",
    zIndex: 20,
  },
  cartToastText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700" },
  freeShipBar: {
    backgroundColor: COLORS.commitmentBg,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 6,
    gap: 5,
  },
  freeShipTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  freeShipPrompt: { flex: 1, fontSize: 12, fontWeight: "700", color: COLORS.ink },
  addMoreText: { fontSize: 12, fontWeight: "700", color: COLORS.ink },
  progressTrack: {
    height: 4,
    backgroundColor: "#E5E7EB",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: { height: 4, backgroundColor: COLORS.brandRed, borderRadius: 2 },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  iconAction: { padding: 6, position: "relative" },
  cartBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 4,
    minWidth: 16,
    alignItems: "center",
  },
  cartBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  addCartPill: {
    flex: 1.2,
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  addCartText: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  buyNowSmall: {
    flex: 0.9,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: "center",
  },
  buyNowText: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    gap: 14,
  },
  modalTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  saleStrip: {
    backgroundColor: COLORS.brandPinkBg,
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  saleLabel: { fontSize: 13, fontWeight: "800", color: COLORS.brandRed },
  salePrice: { fontSize: 20, fontWeight: "900", color: COLORS.ink },
  variantHeading: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  variantRow: { gap: 10 },
  variantTile: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 6,
    alignItems: "center",
    minWidth: 74,
    gap: 4,
  },
  variantTileActive: { borderColor: COLORS.ink, backgroundColor: COLORS.surfaceSoft },
  variantImg: { width: 52, height: 52, borderRadius: 6 },
  variantLabel: { fontSize: 12, fontWeight: "600", color: COLORS.ink },
  qtySection: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 6,
  },
  stepBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  stepSymbol: { fontSize: 18, fontWeight: "700", color: COLORS.ink },
  stepVal: { minWidth: 28, textAlign: "center", fontWeight: "700", fontSize: 14 },
  continueModalBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  continueModalText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});
