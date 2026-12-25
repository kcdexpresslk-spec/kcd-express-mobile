import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatLkr } from "@/config/storefront";
import { PAYMENT_METHODS, PaymentMethodId } from "@/config/paymentMethods";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { COLORS } from "@/theme/tokens";

const PROMO_CODES: Record<string, { discount: number; freeShip?: boolean; label: string }> = {
  KCDWELCOME: { discount: 300, label: "New Shopper Welcome (-Rs.300)" },
  ELECTRO500: { discount: 500, label: "Electronics Super Deal (-Rs.500)" },
  KCDFREESHIP: { discount: 0, freeShip: true, label: "Free Islandwide Shipping" },
};

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    selectedItems,
    sellerGroups,
    subtotal,
    shippingFee,
    shippingAddress,
    updateQuantity,
    placeOrder,
  } = useCart();

  const checkoutItems = selectedItems;
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodId>("cod");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  const promoRule = appliedPromo ? PROMO_CODES[appliedPromo] : undefined;
  const effectiveShipping = promoRule?.freeShip ? 0 : shippingFee;
  const promoDiscount = promoRule ? promoRule.discount : 0;
  const total = Math.max(0, subtotal - promoDiscount + effectiveShipping);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (!PROMO_CODES[code]) {
      Alert.alert("Invalid Promo Code", "Try KCDWELCOME, ELECTRO500, or KCDFREESHIP.");
      return;
    }
    setAppliedPromo(code);
    Alert.alert("Promo Applied", PROMO_CODES[code].label);
  };

  const handlePlaceOrder = async () => {
    if (selectedItems.length === 0) {
      Alert.alert("Cart", "Select at least one item before continuing.");
      return;
    }
    if (!user) {
      router.push("/login");
      return;
    }
    if (!shippingAddress) {
      router.push("/shipping-address");
      return;
    }
    if (paymentMethod !== "cod") {
      setPaymentError("This payment method is not available yet. Choose Cash on Delivery.");
      return;
    }

    setSubmitting(true);
    try {
      const addrStr = [
        shippingAddress.street,
        shippingAddress.apt,
        shippingAddress.area,
        shippingAddress.district,
        shippingAddress.province,
        shippingAddress.country,
        shippingAddress.zip,
      ]
        .filter((part): part is string => Boolean(part?.trim()))
        .join(", ");
      const res = await placeOrder({
        shippingAddress: {
          name: shippingAddress.name,
          phone: shippingAddress.phone,
          address: addrStr,
        },
        paymentMethod,
        shippingFee: effectiveShipping,
      });
      if (res.ok) {
        router.replace({
          pathname: "/order-placed",
          params: {
            orderId: res.orderId || "",
            total: String(total),
            method: paymentMethod,
            address: addrStr,
          },
        });
      } else {
        Alert.alert("Order Error", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => setShowLeaveModal(true)} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Order confirmation</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.stepStrip}>
        <Pressable
          style={styles.stepItem}
          onPress={() => router.push("/shipping-address")}
        >
          <Ionicons
            name={shippingAddress ? "checkmark-circle-outline" : "ellipse-outline"}
            size={18}
            color={COLORS.brandRed}
          />
          <Text style={styles.stepTextMuted} numberOfLines={1} adjustsFontSizeToFit>
            Add your shipping address
          </Text>
        </Pressable>
        <View style={styles.stepDash} />
        <View style={styles.stepItem}>
          <View style={styles.step2Circle}>
            <Text style={styles.step2Num}>2</Text>
          </View>
          <Text style={styles.stepTextBold} numberOfLines={1} adjustsFontSizeToFit>
            Confirm order and pay
          </Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Pressable
          style={styles.card}
          onPress={() => router.push("/shipping-address")}
        >
          <Text style={styles.sectionTitle}>Shipping address</Text>
          {shippingAddress ? (
            <View style={styles.addrRow}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.addrName}>
                  {shippingAddress.name}  {shippingAddress.phone}
                </Text>
                <Text style={styles.addrSub}>
                  {shippingAddress.street}
                  {shippingAddress.apt ? `, ${shippingAddress.apt}` : ""},{" "}
                  {shippingAddress.area}, {shippingAddress.district},{" "}
                  {shippingAddress.province}, {shippingAddress.country},{" "}
                  {shippingAddress.zip}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
            </View>
          ) : (
            <View style={styles.addrRow}>
              <Text style={styles.addAddrPrompt}>+ Add your shipping address</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.brandRed} />
            </View>
          )}
        </Pressable>

        <View style={styles.stripeBar}>
          {Array.from({ length: 18 }).map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.stripeDash,
                { backgroundColor: idx % 2 === 0 ? "#2563EB" : COLORS.brandRed },
              ]}
            />
          ))}
        </View>

        <View style={styles.card}>
          <View style={styles.shippedHeader}>
            <View style={styles.choiceBadge}>
              <Text style={styles.choiceText}>Choice</Text>
            </View>
            <Text style={styles.shippedBy}>Shipped by KCD Express</Text>
            <Text style={styles.viewCount}>View({checkoutItems.length}) ›</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.itemsStrip}
          >
            {checkoutItems.map((item) => (
              <View key={item.key} style={styles.stripCard}>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.stripImg} />
                ) : (
                  <View style={[styles.stripImg, styles.thumbPlaceholder]} />
                )}
                <Text style={styles.stripPrice}>{formatLkr(item.price)}</Text>
                {item.originalPrice ? (
                  <Text style={styles.stripStrike}>{formatLkr(item.originalPrice)}</Text>
                ) : null}
                <View style={styles.qtyPill}>
                  <Pressable
                    onPress={() => updateQuantity(item.key, item.quantity - 1)}
                    style={styles.qtyBtn}
                  >
                    <Text style={styles.qtyBtnText}>-</Text>
                  </Pressable>
                  <Text style={styles.qtyVal}>{item.quantity}</Text>
                  <Pressable
                    onPress={() => updateQuantity(item.key, item.quantity + 1)}
                    style={styles.qtyBtn}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.shippingMeta}>
            <Text style={styles.shippingFee}>
              Shipping: {effectiveShipping === 0 ? "Free shipping" : formatLkr(effectiveShipping)}
            </Text>
            <Text style={styles.deliverySub}>
              {sellerGroups.filter((g) => g.selectedCount > 0).length} seller shipment(s) · Est. Delivery: 2 - 5 business days
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.payHeader}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: "/payment-methods", params: { total: String(total) } })
              }
            >
              <Text style={styles.viewAllLink}>All methods ›</Text>
            </Pressable>
          </View>

          {PAYMENT_METHODS.map((opt) => {
            const active = paymentMethod === opt.id;
            return (
              <Pressable
                key={opt.id}
                style={[styles.payRow, !opt.available && styles.disabledPayRow]}
                disabled={!opt.available}
                accessibilityState={{ disabled: !opt.available, selected: active }}
                onPress={() => {
                  if (opt.available) {
                    setPaymentError(null);
                    setPaymentMethod(opt.id);
                  }
                }}
              >
                <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                  {active ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Ionicons name={opt.icon} size={20} color={COLORS.ink} />
                    <Text style={styles.payLabel}>{opt.label}</Text>
                    {!opt.available ? (
                      <Text style={styles.comingSoon}>Coming soon</Text>
                    ) : null}
                  </View>
                  {opt.badges ? (
                    <View style={styles.brandRow}>
                      {["VISA", "MC", "UnionPay", "AMEX", "JCB"].map((b) => (
                        <View key={b} style={styles.brandChip}>
                          <Text style={styles.brandChipText}>{b}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
          {paymentError ? <Text style={styles.paymentError}>{paymentError}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Promo code</Text>
          <View style={styles.promoInputRow}>
            <TextInput
              style={styles.promoInput}
              placeholder="Enter promo code (e.g. KCDWELCOME)"
              placeholderTextColor={COLORS.inkLight}
              value={promoInput}
              onChangeText={setPromoInput}
              autoCapitalize="characters"
            />
            <Pressable style={styles.promoApplyBtn} onPress={handleApplyPromo}>
              <Text style={styles.promoApplyText}>Apply</Text>
            </Pressable>
          </View>
          {appliedPromo && promoRule ? (
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: COLORS.commitmentGreen }}>
              ✓ Applied: {promoRule.label}
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <Modal visible={showLeaveModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Leaving your order?</Text>
            <Text style={styles.modalSub}>These deals might be gone tomorrow.</Text>
            <Pressable style={styles.continueBtn} onPress={() => setShowLeaveModal(false)}>
              <Text style={styles.continueText}>Continue to checkout</Text>
            </Pressable>
            <Pressable
              style={styles.leaveBtn}
              onPress={() => {
                setShowLeaveModal(false);
                router.back();
              }}
            >
              <Text style={styles.leaveText}>Leave anyway</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        <Text style={styles.totalLabel}>
          Total: <Text style={styles.totalValue}>{formatLkr(total)}</Text>
        </Text>
        <Pressable
          style={[
            styles.placeBtn,
            (submitting || selectedItems.length === 0) && { opacity: 0.65 },
          ]}
          disabled={submitting || selectedItems.length === 0}
          onPress={() => void handlePlaceOrder()}
        >
          <Text style={styles.placeBtnText}>
            {submitting
              ? "Placing..."
              : selectedItems.length === 0
                ? "Select items to continue"
                : "Place order"}
          </Text>
        </Pressable>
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
  headerTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  stepStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.brandPinkBg,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
  },
  stepItem: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 },
  stepDash: { flex: 1, minWidth: 8, height: 1.5, backgroundColor: COLORS.brandRed },
  stepTextMuted: { flexShrink: 1, minWidth: 0, fontSize: 11, color: COLORS.inkMuted, fontWeight: "600" },
  step2Circle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  step2Num: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  stepTextBold: { flexShrink: 1, minWidth: 0, fontSize: 11.5, color: COLORS.ink, fontWeight: "800" },
  content: { padding: 12, gap: 10, paddingBottom: 18 },
  card: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 14, gap: 10 },
  sectionTitle: { fontSize: 15.5, fontWeight: "800", color: COLORS.ink },
  addrRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  addrName: { fontSize: 14.5, fontWeight: "800", color: COLORS.ink },
  addrSub: { fontSize: 12.5, color: COLORS.inkMuted, lineHeight: 18 },
  addAddrPrompt: { flex: 1, fontSize: 14, fontWeight: "700", color: COLORS.brandRed },
  stripeBar: { flexDirection: "row", gap: 6, paddingHorizontal: 4 },
  stripeDash: { flex: 1, height: 3, borderRadius: 2 },
  shippedHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  choiceBadge: {
    backgroundColor: COLORS.choiceYellow,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  choiceText: { fontSize: 11, fontWeight: "800", color: COLORS.ink },
  shippedBy: { flex: 1, fontSize: 14, fontWeight: "800", color: COLORS.ink },
  viewCount: { fontSize: 12.5, color: COLORS.inkSubtle, fontWeight: "600" },
  itemsStrip: { gap: 10, paddingVertical: 4 },
  stripCard: { width: 108, gap: 4 },
  stripImg: { width: 108, height: 108, borderRadius: 8 },
  thumbPlaceholder: { backgroundColor: COLORS.surfaceMuted },
  stripPrice: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  stripStrike: { fontSize: 11, color: COLORS.inkLight, textDecorationLine: "line-through" },
  qtyPill: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  qtyBtn: { width: 26, height: 24, alignItems: "center", justifyContent: "center" },
  qtyBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  qtyVal: { minWidth: 20, textAlign: "center", fontWeight: "700", fontSize: 12.5 },
  shippingMeta: { borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted, paddingTop: 10, gap: 2 },
  shippingFee: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  deliverySub: { fontSize: 12.5, color: COLORS.inkSubtle },
  payHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  viewAllLink: { fontSize: 12.5, fontWeight: "700", color: COLORS.brandRed },
  payRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  disabledPayRow: { opacity: 0.55 },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.inkLight,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterActive: { borderColor: COLORS.brandRed },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.brandRed },
  payLabel: { fontSize: 14.5, fontWeight: "600", color: COLORS.ink },
  comingSoon: { fontSize: 11, color: COLORS.inkSubtle, fontWeight: "600" },
  paymentError: { color: "#B91C1C", fontSize: 12.5 },
  brandRow: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
  brandChip: {
    backgroundColor: "#EFF6FF",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  brandChipText: { fontSize: 9.5, fontWeight: "800", color: "#1D4ED8" },
  promoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  promoInputRow: { flexDirection: "row", gap: 8 },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  promoApplyBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  promoApplyText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  modalSub: { fontSize: 13, color: COLORS.inkSubtle, textAlign: "center" },
  continueBtn: {
    width: "100%",
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  continueText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  leaveBtn: {
    width: "100%",
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  leaveText: { color: COLORS.ink, fontWeight: "700", fontSize: 14 },
  footer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: { fontSize: 15, color: COLORS.ink },
  totalValue: { fontSize: 18, fontWeight: "900", color: COLORS.ink },
  placeBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 34,
    paddingVertical: 13,
  },
  placeBtnText: { color: "#FFFFFF", fontSize: 15.5, fontWeight: "800" },
});
