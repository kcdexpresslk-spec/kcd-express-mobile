import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";

const LABELS = ["Add your shipping address", "Confirm order and pay", "Pay"];

export default function Stepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <View style={s.wrap}>
      <View style={s.row}>
        {LABELS.map((_, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <View key={n} style={s.cell}>
              {i > 0 && <View style={[s.line, n <= current && s.lineOn]} />}
              <View style={[s.dot, active && s.dotActive, done && s.dotDone]}>
                {done ? (
                  <Ionicons name="checkmark" size={16} color={colors.price} />
                ) : (
                  <Text style={[s.num, active && { color: "#fff" }]}>{n}</Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
      <View style={s.row}>
        {LABELS.map((l, i) => (
          <Text key={l} style={[s.label, i === current - 1 && { fontWeight: "700", color: colors.text }]}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: "#F5F5F5", paddingVertical: 14, paddingHorizontal: 12, gap: 8 },
  row: { flexDirection: "row" },
  cell: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  line: { flex: 1, height: 1.5, backgroundColor: colors.border },
  lineOn: { backgroundColor: colors.price },
  dot: {
    width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
  },
  dotActive: { backgroundColor: colors.price, borderColor: colors.price },
  dotDone: { borderColor: colors.price },
  num: { fontWeight: "700", color: colors.muted },
  label: { flex: 1, textAlign: "center", fontSize: 12, color: colors.muted },
});
