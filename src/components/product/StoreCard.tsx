import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors, radius, spacing } from "@/theme";

type Props = { name: string; chips?: string[]; onVisit: () => void };

export default function StoreCard({ name, chips = [], onVisit }: Props) {
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={s.top}>
        <Text style={s.name}>{name}</Text>
        <Pressable style={s.visit} onPress={onVisit}>
          <Text style={s.visitText}>Visit store</Text>
        </Pressable>
      </View>
      {chips.length > 0 && (
        <View style={s.chips}>
          {chips.map((c) => (
            <Text key={c} style={s.chip}>{c}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  name: { fontSize: 18, fontWeight: "800", color: colors.text, flex: 1 },
  visit: { borderWidth: 1, borderColor: colors.text, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 8 },
  visitText: { fontWeight: "700", color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: colors.bg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm, color: colors.text, overflow: "hidden" },
});
