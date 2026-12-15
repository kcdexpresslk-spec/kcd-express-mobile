import React, { useState } from "react";
import {
  Alert,
  Image,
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
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { COLORS } from "@/theme/tokens";

const PAYMENT_OPTIONS = [
  { id: "Add a new card", label: "Add a new card", icon: "card-outline" as const, badges: true },
  { id: "PayPal", label: "PayPal", icon: "logo-paypal" as const, badges: false },
  { id: "Apple Pay", label: "Apple Pay", icon: "logo-apple" as const, badges: false },
  { id: "Cash on Delivery", label: "Cash on Delivery", icon: "cash-outline" as const, badges: false },
];

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { selectedItems, items, subtotal, shippingAddress, updateQuantity, placeOrder } =
    useCart();

  const checkoutItems = selectedItems.length > 0 ? selectedItems : items;
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [promoCode, setPromoCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shippingFee = subtotal >= 3780 || subtotal === 0 ? 0 : 373.84;
  const total = subtotal + shippingFee;

  const handlePlaceOrder = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (!shippingAddress) {
      router.push("/shipping-address");
      return;
    }
    if (paymentMethod === "Add a new card") {
      router.push({ pathname: "/card-payment", params: { total: String(total) } });
      return;
    }

    setSubmitting(true);
    try {
      const addrStr = `${shippingAddress.street}, ${shippingAddress.area}, ${shippingAddress.district}, ${shippingAddress.province}, ${shippingAddress.zip}`;
      const res = await placeOrder({
        shippingAddress: {
          name: shippingAddress.name,
          phone: shippingAddress.phone,
          address: addrStr,
        },
        paymentMethod,
        promoCode: promoCode.trim(),
        shippingFee,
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
        <Pressable onPress={() => router.back()} hitSlop={8}>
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
          <Text style={styles.stepTextMuted}>Add your shipping address</Text>
        </Pressable>
        <View style={styles.stepDash} />
        <View style={styles.stepItem}>
          <View style={styles.step2Circle}>
            <Text style={styles.step2Num}>2</Text>
          </View>
          <Text style={styles.stepTextBold}>Confirm order and pay</Text>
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
              Shipping: {shippingFee === 0 ? "Free shipping" : formatLkr(shippingFee)}
            </Text>
            <Text style={styles.deliverySub}>Delivery: 5 - 12 business days</Text>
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

          {PAYMENT_OPTIONS.map((opt) => {
            const active = paymentMethod === opt.id;
            return (
              <Pressable
                key={opt.id}
                style={styles.payRow}
                onPress={() => setPaymentMethod(opt.id)}
              >
                <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                  {active ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Ionicons name={opt.icon} size={20} color={COLORS.ink} />
                    <Text style={styles.payLabel}>{opt.label}</Text>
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
        </View>

        <View style={styles.card}>
          <View style={styles.promoRow}>
            <Text style={styles.sectionTitle}>Promo code</Text>
            <TextInput
              style={styles.promoInput}
              placeholder="Enter code ›"
              placeholderTextColor={COLORS.inkLight}
              value={promoCode}
              onChangeText={setPromoCode}
            />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.totalLabel}>
          Total: <Text style={styles.totalValue}>{formatLkr(total)}</Text>
        </Text>
        <Pressable
          style={[styles.placeBtn, submitting && { opacity: 0.65 }]}
          disabled={submitting}
          onPress={() => void handlePlaceOrder()}
        >
          <Text style={styles.placeBtnText}>
            {submitting ? "Placing..." : "Place order"}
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
  stepItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  stepDash: { flex: 1, height: 1.5, backgroundColor: COLORS.brandRed },
  stepTextMuted: { fontSize: 11, color: COLORS.inkMuted, fontWeight: "600" },
  step2Circle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  step2Num: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  stepTextBold: { fontSize: 11.5, color: COLORS.ink, fontWeight: "800" },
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
  brandRow: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
  brandChip: {
    backgroundColor: "#EFF6FF",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  brandChipText: { fontSize: 9.5, fontWeight: "800", color: "#1D4ED8" },
  promoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  promoInput: { flex: 1, textAlign: "right", fontSize: 13.5, color: COLORS.ink },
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
