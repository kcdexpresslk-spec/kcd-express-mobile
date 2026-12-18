import { useState } from "react";
import { Modal, View, Text, Image, Pressable, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme";

type Variant = { name: string; image?: string };
type Props = {
  visible: boolean;
  onClose: () => void;
  price: number;
  oldPrice?: number;
  image?: string;
  variants?: Variant[];
  maxQty?: number;
  onContinue: (variant: string | undefined, qty: number) => void;
};

export default function VariantSheet(p: Props) {
  const insets = useSafeAreaInsets();
  const [sel, setSel] = useState(0);
  const [qty, setQty] = useState(1);
  const max = p.maxQty ?? 10;
  const v = p.variants?.[sel];

  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={p.onClose}>
      <Pressable style={s.backdrop} onPress={p.onClose} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable style={s.close} onPress={p.onClose}>
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        <ScrollView>
          <Image source={{ uri: v?.image ?? p.image }} style={s.hero} resizeMode="contain" />

          <View style={s.sale}>
            <View style={s.saleTop}>
              <Text style={s.saleTitle}>Sale</Text>
            </View>
            <View style={s.priceBox}>
              <Text style={s.price}>Rs.{p.price.toLocaleString()}</Text>
              {p.oldPrice ? <Text style={s.old}>Rs.{p.oldPrice.toLocaleString()}</Text> : null}
            </View>
          </View>

          {!!p.variants?.length && (
            <View style={{ padding: spacing.md, gap: 10 }}>
              <Text style={s.h}>Color: {v?.name}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {p.variants.map((x, i) => (
                  <Pressable key={x.name} onPress={() => setSel(i)} style={[s.chip, i === sel && s.chipOn]}>
                    <Image source={{ uri: x.image ?? p.image }} style={s.chipImg} />
                    <Text style={s.chipText}>{x.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={{ padding: spacing.md, gap: 10 }}>
            <Text style={s.h}>Qty</Text>
            <View style={s.qty}>
              <Pressable onPress={() => setQty(Math.max(1, qty - 1))} hitSlop={10}>
                <Ionicons name="remove" size={20} color={qty <= 1 ? colors.border : colors.text} />
              </Pressable>
              <Text style={s.qtyNum}>{qty}</Text>
              <Pressable onPress={() => setQty(Math.min(max, qty + 1))} hitSlop={10}>
                <Ionicons name="add" size={20} color={qty >= max ? colors.border : colors.text} />
              </Pressable>
            </View>
            <Text style={{ color: colors.text }}>Max. {max} pcs/shopper at this price</Text>
          </View>
        </ScrollView>

        <Pressable style={s.btn} onPress={() => p.onContinue(v?.name, qty)}>
          <Text style={s.btnText}>Continue</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "88%" },
  close: { position: "absolute", right: 12, top: 12, zIndex: 5 },
  hero: { width: "100%", height: 260, backgroundColor: "#fff" },
  sale: { marginHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.salePink, overflow: "hidden" },
  saleTop: { backgroundColor: colors.salePink, padding: 10 },
  saleTitle: { color: "#fff", fontWeight: "800" },
  priceBox: { padding: 12, flexDirection: "row", alignItems: "baseline", gap: 10 },
  price: { fontSize: 30, fontWeight: "800", color: colors.text },
  old: { color: colors.muted, textDecorationLine: "line-through" },
  h: { fontSize: 18, fontWeight: "800", color: colors.text },
  chip: { width: 92, borderRadius: radius.sm, backgroundColor: "#F3F4F6", padding: 4, alignItems: "center", borderWidth: 2, borderColor: "transparent" },
  chipOn: { borderColor: colors.text, backgroundColor: "#fff" },
  chipImg: { width: 80, height: 80 },
  chipText: { fontSize: 13, color: colors.text, paddingVertical: 4 },
  qty: {
    flexDirection: "row", alignItems: "center", alignSelf: "flex-start", borderWidth: 1.5, borderColor: colors.text,
    borderRadius: 24, paddingHorizontal: 14, height: 44, gap: 24,
  },
  qtyNum: { fontWeight: "700", fontSize: 16, minWidth: 20, textAlign: "center" },
  btn: { marginHorizontal: spacing.md, minHeight: 52, borderRadius: 26, backgroundColor: colors.price, alignItems: "center", justifyContent: "center" },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
});
