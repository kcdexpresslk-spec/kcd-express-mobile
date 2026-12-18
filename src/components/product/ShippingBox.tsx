import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing } from "@/theme";

export default function ShippingBox({ fee, delivery }: { fee: number; delivery: string }) {
  return (
    <View style={s.box}>
      <View style={s.headRow}>
        <Ionicons name="shield-checkmark" size={20} color={colors.success} />
        <Text style={s.head}>New Shopper Commitment</Text>
      </View>
      <Text style={s.line}>Shipping: Rs.{fee.toLocaleString()}</Text>
      <Text style={s.sub}>Delivery: {delivery}</Text>
      <View style={s.divider} />
      <Text style={s.line}>Return & refund policy</Text>
      <Text style={s.line}>Security & Privacy</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: "#ECFDF3", borderRadius: radius.md, padding: spacing.md, gap: 6 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  head: { fontSize: 18, fontWeight: "800", color: colors.text },
  line: { fontSize: 15, fontWeight: "600", color: colors.text },
  sub: { fontSize: 14, color: colors.text },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
});
