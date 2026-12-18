import { View, Text, StyleSheet } from "react-native";
import { colors, radius, spacing } from "@/theme";

type Props = { price: number; oldPrice?: number };

export default function PriceBlock({ price, oldPrice }: Props) {
  const off = oldPrice && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
  return (
    <View style={s.row}>
      <Text style={s.price}>Rs.{price.toLocaleString()}</Text>
      {off > 0 && (
        <View style={s.offBox}>
          <Text style={s.offText}>{off}% off</Text>
        </View>
      )}
      {off > 0 && <Text style={s.old}>Rs.{oldPrice!.toLocaleString()}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  price: { fontSize: 30, fontWeight: "800", color: colors.price },
  offBox: { backgroundColor: colors.priceBg, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  offText: { color: colors.price, fontWeight: "700" },
  old: { color: colors.muted, textDecorationLine: "line-through" },
});
