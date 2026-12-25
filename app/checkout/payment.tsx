import { useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";
import Stepper from "@/components/checkout/Stepper";
import { useCheckout } from "@/checkout/store";
import { PAYMENT_METHODS } from "@/config/paymentMethods";
import { createOrder } from "@/lib/orders";

export default function PaymentScreen() {
  const { items, address, total, paymentId, setPaymentId } = useCheckout();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  const selectedMethodId = paymentId || "cod";

  const pay = async () => {
    const method = PAYMENT_METHODS.find((m) => m.id === selectedMethodId);
    if (!method || !address) return;
    if (!method.available) {
      Alert.alert("Payment Method", "Online card payments are coming soon. Please select Cash on Delivery.");
      return;
    }
    setBusy(true);
    try {
      const order = await createOrder({ items, address, total, paymentMethod: method.id });
      router.replace({ pathname: "/checkout/success", params: { orderId: String(order.id) } });
    } catch (e: any) {
      Alert.alert("Order failed", e?.message ?? "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top"]}>
      <View style={s.head}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View>
          <Text style={s.title}>Payment methods</Text>
          <Text style={s.safe}>Your payment information is safe with us</Text>
        </View>
      </View>
      <Stepper current={3} />

      <ScrollView>
        {PAYMENT_METHODS.map((m) => {
          const on = selectedMethodId === m.id;
          return (
            <Pressable
              key={m.id}
              style={[s.row, !m.available && { opacity: 0.55 }]}
              onPress={() => {
                if (!m.available) {
                  Alert.alert("Coming Soon", `${m.label} will be available soon. Use Cash on Delivery.`);
                  return;
                }
                setPaymentId(m.id);
              }}
            >
              <View style={[s.radio, on && s.radioOn]}>{on && <View style={s.radioDot} />}</View>
              <View style={s.iconBox}>
                <Ionicons name={m.icon} size={26} color={colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>{m.label}</Text>
                {m.sub ? <Text style={s.sub}>{m.sub}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 8 }]}>
        <Text style={s.total}>Total: <Text style={{ fontWeight: "800" }}>Rs.{total.toLocaleString()}</Text></Text>
        <Pressable
          disabled={busy}
          onPress={pay}
          style={[s.btn, busy && { backgroundColor: colors.disabled }]}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Pay now</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  safe: { color: colors.success, fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.muted, alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: colors.price },
  radioDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.price },
  iconBox: { width: 54, height: 40, borderWidth: 1, borderColor: colors.border, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 17, fontWeight: "700", color: colors.text },
  sub: { fontSize: 13, color: colors.muted },
  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.md,
    borderTopWidth: 1, borderColor: colors.border,
  },
  total: { fontSize: 18, color: colors.text },
  btn: { minHeight: 52, minWidth: 170, borderRadius: 26, backgroundColor: colors.price, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
});
