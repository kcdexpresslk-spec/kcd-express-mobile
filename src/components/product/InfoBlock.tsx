import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing } from "@/theme";

type Props = { title: string; rating?: number; sold?: number };

export default function InfoBlock({ title, rating = 0, sold = 0 }: Props) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={s.title} numberOfLines={2}>{title}</Text>
      <View style={s.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Ionicons
            key={n}
            name={rating >= n ? "star" : rating >= n - 0.5 ? "star-half" : "star-outline"}
            size={16}
            color={colors.text}
          />
        ))}
        <Text style={s.meta}>{rating.toFixed(1)}  |  {sold} sold</Text>
      </View>
      <View style={s.row}>
        <Text style={[s.tag, { backgroundColor: colors.choiceBg }]}>KCD Choice</Text>
        <Text style={[s.tag, { backgroundColor: colors.bg }]}>Free shipping</Text>
        <Text style={[s.tag, { backgroundColor: colors.dealBg, color: colors.price }]}>Super Deals</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  row: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  meta: { color: colors.text, marginLeft: 4 },
  tag: { fontWeight: "700", fontSize: 13, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm, overflow: "hidden" },
});
