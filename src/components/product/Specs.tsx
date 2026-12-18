import { View, Text, StyleSheet } from "react-native";
import { colors, spacing } from "@/theme";

export default function Specs({
  specs, description,
}: { specs: { label: string; value: string }[]; description: string }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Text style={s.head}>Product details</Text>
      {specs.length > 0 && (
        <View style={s.table}>
          {specs.map((x) => (
            <View key={x.label} style={s.row}>
              <Text style={s.label}>{x.label}</Text>
              <Text style={s.value}>{x.value}</Text>
            </View>
          ))}
        </View>
      )}
      {!!description && <Text style={s.desc}>{description}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  head: { fontSize: 20, fontWeight: "800", color: colors.text },
  table: { borderTopWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: colors.border },
  label: { width: "40%", backgroundColor: "#EEF2F6", padding: 12, color: colors.text },
  value: { flex: 1, padding: 12, color: colors.text, fontWeight: "600" },
  desc: { color: colors.muted, lineHeight: 22 },
});
