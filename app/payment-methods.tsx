import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatLkr } from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { COLORS } from "@/theme/tokens";

const METHODS = [
  { id: "Credit/Debit Card", label: "Credit/Debit Card", icon: "card-outline" as const, badges: true },
  { id: "PayPal", label: "PayPal", icon: "logo-paypal" as const, badges: false },
  { id: "Apple Pay", label: "Apple Pay", icon: "logo-apple" as const, badges: false },
  { id: "Cash on Delivery", label: "Cash on Delivery", icon: "cash-outline" as const, badges: false },
];

export default function PaymentMethodsScreen() {
  const { total } = useLocalSearchParams<{ total?: string }>();
  const router = useRouter();
  const { subtotal, shippingAddress, placeOrder } = useCart();

  const [selected, setSelected] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const parsed = Number(total);
  const amount = Number.isFinite(parsed) && parsed > 0 ? parsed : subtotal;

  const handlePayNow = async () => {
    if (!selected) return;
    if (selected === "Credit/Debit Card") {
      router.push({ pathname: "/card-payment", params: { total: String(amount) } });
      return;
    }
    setSubmitting(true);
    try {
      const addrStr = shippingAddress
        ? `${shippingAddress.street}, ${shippingAddress.area}, ${shippingAddress.district}, ${shippingAddress.province}, ${shippingAddress.zip}`
        : "Sri Lanka";
      const res = await placeOrder({
        shippingAddress: {
          name: shippingAddress?.name || "Customer",
          phone: shippingAddress?.phone || "+94",
          address: addrStr,
        },
        paymentMethod: selected,
      });
      if (res.ok) {
        router.replace({
          pathname: "/order-placed",
          params: {
            orderId: res.orderId || "",
            total: String(amount),
            method: selected,
            address: addrStr,
          },
        });
      } else {
        Alert.alert("Payment", res.message);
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
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Payment methods</Text>
          <View style={styles.safeRow}>
            <Ionicons name="shield-checkmark" size={14} color={COLORS.commitmentGreen} />
            <Text style={styles.safeText}>Your payment information is safe with us</Text>
          </View>
        </View>
      </View>

      <View style={styles.stepHeader}>
        <View style={styles.stepItem}>
          <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.brandRed} />
          <Text style={styles.stepLabel}>Add your{"\n"}shipping{"\n"}address</Text>
        </View>
        <View style={styles.stepLine} />
        <View style={styles.stepItem}>
          <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.brandRed} />
          <Text style={styles.stepLabel}>Confirm order{"\n"}and pay</Text>
        </View>
        <View style={styles.stepLine} />
        <View style={styles.stepItem}>
          <View style={styles.step3Circle}>
            <Text style={styles.step3Text}>3</Text>
          </View>
          <Text style={styles.stepLabelBold}>Pay</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {METHODS.map((m) => {
          const active = selected === m.id;
          return (
            <Pressable
              key={m.id}
              style={styles.methodRow}
              onPress={() => setSelected(m.id)}
            >
              <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                {active ? <View style={styles.radioInner} /> : null}
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={styles.methodTitleRow}>
                  <View style={styles.iconBox}>
                    <Ionicons name={m.icon} size={18} color={COLORS.ink} />
                  </View>
                  <Text style={styles.methodLabel}>{m.label}</Text>
                </View>
                {m.badges ? (
                  <View style={styles.brandBadges}>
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
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.totalText}>
          Total: <Text style={styles.totalBold}>{formatLkr(amount)}</Text>
        </Text>
        <Pressable
          style={[styles.payBtn, (!selected || submitting) && styles.payBtnDisabled]}
          disabled={!selected || submitting}
          onPress={() => void handlePayNow()}
        >
          <Text style={styles.payBtnText}>{submitting ? "Processing..." : "Pay now"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  safeRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  safeText: { fontSize: 12, color: COLORS.commitmentGreen, fontWeight: "600" },
  stepHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    backgroundColor: COLORS.surfaceSoft,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  stepItem: { alignItems: "center", gap: 4 },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.brandRed,
    marginTop: 10,
    marginHorizontal: 4,
  },
  stepLabel: { fontSize: 11, color: COLORS.ink, textAlign: "center" },
  stepLabelBold: { fontSize: 11.5, fontWeight: "800", color: COLORS.ink },
  step3Circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  step3Text: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  content: { padding: 16, gap: 6 },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.inkLight,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterActive: { borderColor: COLORS.brandRed },
  radioInner: { width: 11, height: 11, borderRadius: 5.5, backgroundColor: COLORS.brandRed },
  methodTitleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: {
    width: 34,
    height: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  methodLabel: { fontSize: 15.5, fontWeight: "700", color: COLORS.ink },
  brandBadges: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  brandChip: {
    backgroundColor: "#EFF6FF",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  brandChipText: { fontSize: 10, fontWeight: "800", color: "#1D4ED8" },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalText: { fontSize: 15, color: COLORS.ink },
  totalBold: { fontSize: 17, fontWeight: "900" },
  payBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 42,
    paddingVertical: 13,
  },
  payBtnDisabled: { backgroundColor: "#FDA4AF" },
  payBtnText: { color: "#FFFFFF", fontSize: 15.5, fontWeight: "800" },
});
