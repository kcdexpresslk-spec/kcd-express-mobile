import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatLkr } from "@/config/storefront";
import { useCart } from "@/context/CartContext";
import { COLORS } from "@/theme/tokens";

export default function CardPaymentScreen() {
  const { total } = useLocalSearchParams<{ total?: string }>();
  const router = useRouter();
  const { subtotal, shippingAddress, placeOrder } = useCart();

  const [cardNumber, setCardNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [saveCard, setSaveCard] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const parsed = Number(total);
  const amount = Number.isFinite(parsed) && parsed > 0 ? parsed : subtotal;

  const handlePay = async () => {
    if (!cardNumber.trim() || !holderName.trim() || !expiry.trim() || !cvv.trim()) {
      Alert.alert("Card details", "Please complete all card fields.");
      return;
    }
    setSubmitting(true);
    try {
      const addrStr = shippingAddress
        ? `${shippingAddress.street}, ${shippingAddress.area}, ${shippingAddress.district}, ${shippingAddress.province}, ${shippingAddress.zip}`
        : "Sri Lanka";
      const res = await placeOrder({
        shippingAddress: {
          name: shippingAddress?.name || holderName.trim(),
          phone: shippingAddress?.phone || "+94",
          address: addrStr,
        },
        paymentMethod: "Credit/Debit Card",
      });
      if (res.ok) {
        router.replace({
          pathname: "/order-placed",
          params: {
            orderId: res.orderId || "",
            total: String(amount),
            method: "Credit/Debit Card",
            address: addrStr,
          },
        });
      } else {
        Alert.alert("Payment Error", res.message);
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
          <Text style={styles.headerTitle}>Credit/Debit Card</Text>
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
        <View style={styles.brandRow}>
          {["VISA", "MC", "UnionPay", "AMEX", "JCB"].map((b) => (
            <View key={b} style={styles.brandChip}>
              <Text style={styles.brandChipText}>{b}</Text>
            </View>
          ))}
          <View style={styles.fullListPill}>
            <Text style={styles.fullListText}>Full List ›</Text>
          </View>
        </View>

        <View style={styles.inputBox}>
          <Ionicons name="card-outline" size={18} color={COLORS.inkSubtle} />
          <TextInput
            style={styles.input}
            placeholder="Card number"
            placeholderTextColor={COLORS.inkLight}
            keyboardType="number-pad"
            value={cardNumber}
            onChangeText={setCardNumber}
          />
        </View>

        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            placeholder="Cardholder name"
            placeholderTextColor={COLORS.inkLight}
            value={holderName}
            onChangeText={setHolderName}
          />
        </View>

        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            placeholder="MM/YY"
            placeholderTextColor={COLORS.inkLight}
            value={expiry}
            onChangeText={setExpiry}
          />
        </View>

        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            placeholder="CVV"
            placeholderTextColor={COLORS.inkLight}
            keyboardType="number-pad"
            secureTextEntry
            value={cvv}
            onChangeText={setCvv}
          />
          <Ionicons name="help-circle-outline" size={18} color={COLORS.inkMuted} />
        </View>

        <View style={styles.saveRow}>
          <Text style={styles.saveText}>Save card details</Text>
          <Switch value={saveCard} onValueChange={setSaveCard} />
        </View>

        <View style={styles.trustSection}>
          <View style={styles.trustHeader}>
            <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.ink} />
            <Text style={styles.trustTitle}>KCD Express protects your payment information</Text>
          </View>
          {[
            "We follow Payment Card Industry Data Security Standard (PCI DSS) when handling card data",
            "All information remains secure and uncompromised",
            "All data is encrypted",
            "Your card information will never be mishandled or sold",
          ].map((line) => (
            <View key={line} style={styles.trustBullet}>
              <Ionicons name="checkmark" size={15} color={COLORS.commitmentGreen} />
              <Text style={styles.trustLine}>{line}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.totalText}>
          Total: <Text style={styles.totalBold}>{formatLkr(amount)} ⌄</Text>
        </Text>
        <Pressable
          style={[styles.payBtn, submitting && { opacity: 0.65 }]}
          disabled={submitting}
          onPress={() => void handlePay()}
        >
          <Text style={styles.payBtnText}>{submitting ? "Paying..." : "Pay now"}</Text>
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
  content: { padding: 14, gap: 12, paddingBottom: 80 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  brandChip: {
    backgroundColor: "#EFF6FF",
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  brandChipText: { fontSize: 10.5, fontWeight: "800", color: "#1D4ED8" },
  fullListPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  fullListText: { fontSize: 11.5, fontWeight: "600", color: COLORS.inkMuted },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  input: { flex: 1, fontSize: 14.5, color: COLORS.ink },
  saveRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  saveText: { fontSize: 15, fontWeight: "600", color: COLORS.ink },
  trustSection: { gap: 8, marginTop: 6 },
  trustHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  trustTitle: { fontSize: 14, fontWeight: "800", color: COLORS.ink, flex: 1 },
  trustBullet: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  trustLine: { flex: 1, fontSize: 12.5, color: COLORS.inkSubtle, lineHeight: 17 },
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
  payBtnText: { color: "#FFFFFF", fontSize: 15.5, fontWeight: "800" },
});
