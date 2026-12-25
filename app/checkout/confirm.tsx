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
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme";
import Stepper from "@/components/checkout/Stepper";
import { useCheckout } from "@/checkout/store";

const PROMO_CODES: Record<string, { discount: number; freeShip?: boolean; label: string }> = {
  KCDWELCOME: { discount: 300, label: "New Shopper Welcome (-Rs.300)" },
  ELECTRO500: { discount: 500, label: "Electronics Super Deal (-Rs.500)" },
  KCDFREESHIP: { discount: 0, freeShip: true, label: "Free Islandwide Shipping" },
};

export default function ConfirmScreen() {
  const { items, setItems, address, shipping } = useCheckout();
  const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const insets = useSafeAreaInsets();
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  const setQty = (i: number, d: number) =>
    setItems(
      items.map((it, idx) =>
        idx === i ? { ...it, qty: Math.min(10, Math.max(1, it.qty + d)) } : it
      )
    );

  const itemsOldTotal = items.reduce(
    (sum, it) => sum + (it.oldPrice && it.oldPrice > it.price ? it.oldPrice : it.price) * it.qty,
    0
  );
  const itemDiscount = Math.max(0, itemsOldTotal - subtotal);
  const promoRule = appliedPromo ? PROMO_CODES[appliedPromo] : undefined;
  const effectiveShipping = promoRule?.freeShip ? 0 : shipping;
  const promoDiscount = promoRule ? promoRule.discount : 0;
  const finalTotal = Math.max(0, subtotal - promoDiscount + effectiveShipping);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (!PROMO_CODES[code]) {
      Alert.alert(
        "Invalid Promo Code",
        "Try KCDWELCOME, ELECTRO500, or KCDFREESHIP."
      );
      return;
    }
    setAppliedPromo(code);
    Alert.alert("Promo Applied", PROMO_CODES[code].label);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top"]}>
      <View style={s.head}>
        <Pressable onPress={() => setShowLeaveModal(true)} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={s.title}>Order confirmation</Text>
      </View>
      <Stepper current={2} />

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Pressable style={s.section} onPress={() => router.push("/checkout/address")}>
          <Text style={s.h}>Shipping address</Text>
          {address ? (
            <View style={s.addrRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.bold}>
                  {address.name}  +94 {address.phone}
                </Text>
                <Text style={s.text}>
                  {address.street}
                  {address.apt ? `, ${address.apt}` : ""},
                </Text>
                <Text style={s.text}>
                  {address.town}, {address.district}, {address.province}, Sri Lanka,{" "}
                  {address.zip}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.text} />
            </View>
          ) : (
            <Text style={{ color: colors.price, fontWeight: "700" }}>
              + Add a shipping address
            </Text>
          )}
        </Pressable>

        <View style={s.stripeDivider} />

        <View style={s.section}>
          <View style={s.itemsHead}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={s.choice}> KCD Choice </Text>
              <Text style={s.h}>Shipped by KCD Express</Text>
            </View>
            <Text style={s.text}>View({items.length})</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 14 }}
          >
            {items.map((it, i) => (
              <View key={it.productId + i} style={{ width: 146, gap: 6 }}>
                <Image source={{ uri: it.image }} style={s.img} />
                <Text style={s.price}>Rs.{it.price.toLocaleString()}</Text>
                {it.oldPrice ? (
                  <Text style={s.old}>Rs.{it.oldPrice.toLocaleString()}</Text>
                ) : (
                  <View style={{ height: 18 }} />
                )}
                <View style={s.qty}>
                  <Pressable onPress={() => setQty(i, -1)} hitSlop={8}>
                    <Ionicons
                      name="remove"
                      size={20}
                      color={it.qty <= 1 ? colors.border : colors.text}
                    />
                  </Pressable>
                  <Text style={s.bold}>{it.qty}</Text>
                  <Pressable onPress={() => setQty(i, 1)} hitSlop={8}>
                    <Ionicons
                      name="add"
                      size={20}
                      color={it.qty >= 10 ? colors.border : colors.text}
                    />
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
          <View style={s.divider} />
          <Text style={s.bold}>
            Shipping:{" "}
            {effectiveShipping === 0
              ? "Free shipping"
              : `Rs.${effectiveShipping.toLocaleString()}`}
          </Text>
          <Text style={s.text}>Est. Delivery: 2 - 5 business days</Text>
        </View>

        <View style={s.section}>
          <Text style={s.h}>Promo code</Text>
          <View style={s.promoRow}>
            <TextInput
              placeholder="Enter promo code (e.g. KCDWELCOME)"
              placeholderTextColor={colors.muted}
              value={promoInput}
              onChangeText={setPromoInput}
              autoCapitalize="characters"
              style={[s.promo, { flex: 1 }]}
            />
            <Pressable style={s.applyPromoBtn} onPress={handleApplyPromo}>
              <Text style={s.applyPromoText}>Apply</Text>
            </Pressable>
          </View>
          {appliedPromo && promoRule ? (
            <Text style={{ color: "#059669", fontSize: 13, fontWeight: "700" }}>
              ✓ Applied: {promoRule.label}
            </Text>
          ) : null}
        </View>

        <View style={s.section}>
          <Text style={s.h}>Summary</Text>
          <Pressable
            style={s.sumRow}
            onPress={() => setShowBreakdown((b) => !b)}
          >
            <Text style={s.bold}>Subtotal</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={s.bold}>Rs.{subtotal.toLocaleString()}</Text>
              <Ionicons
                name={showBreakdown ? "chevron-up" : "chevron-down"}
                size={16}
                color={colors.text}
              />
            </View>
          </Pressable>

          {showBreakdown ? (
            <View style={{ gap: 6, paddingLeft: 4 }}>
              <View style={s.sumRow}>
                <Text style={s.mutedLabel}>Items total</Text>
                <Text style={s.mutedLabel}>Rs.{itemsOldTotal.toLocaleString()}</Text>
              </View>
              {itemDiscount > 0 ? (
                <View style={s.sumRow}>
                  <Text style={s.mutedLabel}>Items discount</Text>
                  <Text style={{ color: colors.price, fontSize: 14 }}>
                    -Rs.{itemDiscount.toLocaleString()}
                  </Text>
                </View>
              ) : null}
              {promoDiscount > 0 ? (
                <View style={s.sumRow}>
                  <Text style={s.mutedLabel}>Promo discount ({appliedPromo})</Text>
                  <Text style={{ color: colors.price, fontSize: 14 }}>
                    -Rs.{promoDiscount.toLocaleString()}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={s.sumRow}>
            <Text style={s.text}>Shipping fee</Text>
            <Text style={s.text}>
              {effectiveShipping === 0
                ? "Free"
                : `Rs.${effectiveShipping.toLocaleString()}`}
            </Text>
          </View>
          <View style={s.divider} />
          <View style={s.sumRow}>
            <Text style={s.h}>Total</Text>
            <Text style={s.h}>Rs.{finalTotal.toLocaleString()}</Text>
          </View>
        </View>

        <Pressable
          style={s.section}
          onPress={() => router.push("/legal/privacy")}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="shield-checkmark-outline" size={18} color="#059669" />
            <Text style={[s.bold, { flex: 1 }]}>Security & Privacy</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
          <Text style={s.mutedLabel}>
            Safe payments · Secure personal details
          </Text>
        </Pressable>

        <View style={{ paddingHorizontal: spacing.md, paddingTop: 12 }}>
          <Text style={{ fontSize: 12, color: colors.muted, lineHeight: 17 }}>
            Upon clicking &apos;Place order&apos;, I confirm I have read and acknowledged all terms and policies.
          </Text>
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 8 }]}>
        <Text style={s.total}>
          Total:{" "}
          <Text style={{ fontWeight: "800" }}>Rs.{finalTotal.toLocaleString()}</Text>
        </Text>
        <Pressable
          style={[s.btn, (!address || !items.length) && { backgroundColor: colors.disabled }]}
          disabled={!address || !items.length}
          onPress={() => router.push("/checkout/payment")}
        >
          <Text style={s.btnText}>Place order</Text>
        </Pressable>
      </View>

      <Modal visible={showLeaveModal} transparent animationType="fade">
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Leaving your order?</Text>
            <Text style={s.modalSub}>These deals might be gone tomorrow.</Text>
            <Pressable
              style={s.continueBtn}
              onPress={() => setShowLeaveModal(false)}
            >
              <Text style={s.continueText}>Continue to checkout</Text>
            </Pressable>
            <Pressable
              style={s.leaveBtn}
              onPress={() => {
                setShowLeaveModal(false);
                router.back();
              }}
            >
              <Text style={s.leaveText}>Leave anyway</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setShowLeaveModal(false);
                router.push("/support");
              }}
            >
              <Text style={s.contactText}>
                Any questions or issues?{" "}
                <Text style={{ color: "#2563EB" }}>Contact us</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 12 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  section: { padding: spacing.md, gap: 10, borderBottomWidth: 8, borderBottomColor: colors.bg },
  stripeDivider: { height: 4, backgroundColor: "#E11D48" },
  h: { fontSize: 18, fontWeight: "800", color: colors.text },
  bold: { fontWeight: "700", fontSize: 16, color: colors.text },
  text: { fontSize: 15, color: colors.text },
  mutedLabel: { fontSize: 14, color: colors.muted },
  addrRow: { flexDirection: "row", alignItems: "center" },
  itemsHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  choice: { backgroundColor: colors.choiceBg, fontSize: 13, fontWeight: "800", overflow: "hidden", borderRadius: 4 },
  img: { width: 146, height: 146, borderRadius: radius.sm, backgroundColor: colors.border },
  price: { fontSize: 18, fontWeight: "800", color: colors.text },
  old: { color: colors.muted, textDecorationLine: "line-through" },
  qty: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1,
    borderColor: colors.border, borderRadius: 22, paddingHorizontal: 12, height: 42,
  },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 6 },
  promoRow: { flexDirection: "row", gap: 8 },
  promo: { minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 12, fontSize: 15 },
  applyPromoBtn: {
    backgroundColor: colors.text,
    borderRadius: radius.sm,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  applyPromoText: { color: "#fff", fontWeight: "800", fontSize: 14 },
  sumRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.md,
    borderTopWidth: 1, borderColor: colors.border, backgroundColor: "#fff",
  },
  total: { fontSize: 18, color: colors.text },
  btn: { minHeight: 52, minWidth: 170, borderRadius: 26, backgroundColor: colors.price, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 22,
    alignItems: "center",
    gap: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  modalSub: { fontSize: 14, color: colors.muted, textAlign: "center" },
  continueBtn: {
    width: "100%",
    backgroundColor: "#111827",
    borderRadius: 26,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  continueText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  leaveBtn: {
    width: "100%",
    backgroundColor: "#F3F4F6",
    borderRadius: 26,
    paddingVertical: 14,
    alignItems: "center",
  },
  leaveText: { color: colors.text, fontWeight: "700", fontSize: 15 },
  contactText: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
});
