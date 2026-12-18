import { View, Text, Image, ScrollView, Pressable, TextInput, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme";
import Stepper from "@/components/checkout/Stepper";
import { useCheckout } from "@/checkout/store";

export default function ConfirmScreen() {
  const { items, setItems, address, total, shipping } = useCheckout();
  const insets = useSafeAreaInsets();

  const setQty = (i: number, d: number) =>
    setItems(items.map((it, idx) => (idx === i ? { ...it, qty: Math.min(10, Math.max(1, it.qty + d)) } : it)));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top"]}>
      <View style={s.head}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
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
                <Text style={s.bold}>{address.name}  +94 {address.phone}</Text>
                <Text style={s.text}>{address.street}{address.apt ? `, ${address.apt}` : ""},</Text>
                <Text style={s.text}>
                  {address.town}, {address.district}, {address.province}, Sri Lanka, {address.zip}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.text} />
            </View>
          ) : (
            <Text style={{ color: colors.price }}>Add a shipping address</Text>
          )}
        </Pressable>

        <View style={s.section}>
          <View style={s.itemsHead}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={s.choice}> KCD Choice </Text>
              <Text style={s.h}>Shipped by KCD Express</Text>
            </View>
            <Text style={s.text}>View({items.length})</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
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
                    <Ionicons name="remove" size={20} color={it.qty <= 1 ? colors.border : colors.text} />
                  </Pressable>
                  <Text style={s.bold}>{it.qty}</Text>
                  <Pressable onPress={() => setQty(i, 1)} hitSlop={8}>
                    <Ionicons name="add" size={20} color={it.qty >= 10 ? colors.border : colors.text} />
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
          <View style={s.divider} />
          <Text style={s.bold}>Shipping: {shipping === 0 ? "Free shipping" : `Rs.${shipping.toLocaleString()}`}</Text>
          <Text style={s.text}>Delivery: 3 - 7 days</Text>
        </View>

        <View style={s.section}>
          <Text style={s.h}>Promo code</Text>
          <TextInput placeholder="Enter promo code" placeholderTextColor={colors.muted} style={s.promo} />
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 8 }]}>
        <Text style={s.total}>Total:  <Text style={{ fontWeight: "800" }}>Rs.{total.toLocaleString()}</Text></Text>
        <Pressable
          style={[s.btn, (!address || !items.length) && { backgroundColor: colors.disabled }]}
          disabled={!address || !items.length}
          onPress={() => router.push("/checkout/payment")}
        >
          <Text style={s.btnText}>Place order</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 12 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  section: { padding: spacing.md, gap: 10, borderBottomWidth: 8, borderBottomColor: colors.bg },
  h: { fontSize: 18, fontWeight: "800", color: colors.text },
  bold: { fontWeight: "700", fontSize: 16, color: colors.text },
  text: { fontSize: 15, color: colors.text },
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
  promo: { minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, fontSize: 16 },
  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.md,
    borderTopWidth: 1, borderColor: colors.border, backgroundColor: "#fff",
  },
  total: { fontSize: 18, color: colors.text },
  btn: { minHeight: 52, minWidth: 170, borderRadius: 26, backgroundColor: colors.price, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
});
