import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme";

type Props = { onChat: () => void; onCart: () => void; onAdd: () => void; onBuy: () => void };

export default function BottomBar({ onChat, onCart, onAdd, onBuy }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: insets.bottom + 8 }]}>
      <Pressable onPress={onChat} style={s.icon}>
        <Ionicons name="chatbubble-ellipses-outline" size={26} color={colors.text} />
      </Pressable>
      <Pressable onPress={onCart} style={s.icon}>
        <Ionicons name="cart-outline" size={26} color={colors.text} />
      </Pressable>
      <Pressable onPress={onAdd} style={[s.btn, s.outline]}>
        <Text style={s.outlineText}>Add to cart</Text>
      </Pressable>
      <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: colors.price }]}>
        <Text style={s.buyText}>Buy now</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md,
    paddingTop: 8, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border,
  },
  icon: { padding: 6 },
  btn: { flex: 1, minHeight: 48, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  outline: { borderWidth: 1.5, borderColor: colors.text },
  outlineText: { fontWeight: "800", fontSize: 16, color: colors.text },
  buyText: { fontWeight: "800", fontSize: 16, color: "#fff" },
});
