import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing } from "@/theme";

export type Review = { id: string; user: string; rating: number; date: string; variant?: string; text: string };

export default function Reviews({ rating, count, items }: { rating: number; count: number; items: Review[] }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Text style={s.head}>Reviews</Text>
      <View style={s.row}>
        <Text style={s.big}>{rating.toFixed(1)}</Text>
        <Ionicons name="star" size={20} color={colors.text} />
        <Text style={s.muted}>{count} ratings</Text>
      </View>
      {items.map((r) => (
        <View key={r.id} style={{ gap: 4 }}>
          <View style={s.row}>
            {Array.from({ length: r.rating }).map((_, i) => (
              <Ionicons key={i} name="star" size={14} color={colors.text} />
            ))}
            <Text style={s.muted}>  {r.user}  {r.date}</Text>
          </View>
          {r.variant ? <Text style={s.muted}>{r.variant}</Text> : null}
          <Text style={s.text} numberOfLines={4}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  head: { fontSize: 20, fontWeight: "800", color: colors.text },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  big: { fontSize: 32, fontWeight: "800", color: colors.text },
  muted: { color: colors.muted },
  text: { fontSize: 15, color: colors.text },
});
