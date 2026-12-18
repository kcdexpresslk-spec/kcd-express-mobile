import { useState } from "react";
import { View, Text, TextInput, Pressable, Modal, FlatList, StyleSheet, TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius } from "@/theme";

export function Field({ error, ...props }: TextInputProps & { error?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[s.input, !!error && { borderColor: colors.price }]}
      />
      {!!error && <Text style={s.err}>{error}</Text>}
    </View>
  );
}

export function SelectField({
  placeholder, value, options, onChange, error,
}: {
  placeholder: string; value?: string; options: string[]; onChange: (v: string) => void; error?: string;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={() => setOpen(true)} style={[s.input, s.select, !!error && { borderColor: colors.price }]}>
        <Text style={{ fontSize: 16, color: value ? colors.text : colors.muted, fontWeight: value ? "700" : "400" }}>
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      {!!error && <Text style={s.err}>{error}</Text>}
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }} onPress={() => setOpen(false)} />
        <View style={[s.sheet, { paddingBottom: insets.bottom }]}>
          <FlatList
            data={options}
            keyExtractor={(o) => o}
            renderItem={({ item }) => (
              <Pressable style={s.opt} onPress={() => { onChange(item); setOpen(false); }}>
                <Text style={{ fontSize: 16, color: colors.text, fontWeight: item === value ? "800" : "400" }}>{item}</Text>
                {item === value && <Ionicons name="checkmark" size={20} color={colors.price} />}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  input: {
    minHeight: 56, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 14, fontSize: 16, color: colors.text, backgroundColor: "#fff",
  },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  err: { color: colors.price, fontSize: 13 },
  sheet: { backgroundColor: "#fff", maxHeight: "60%", borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  opt: { padding: 16, flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderColor: colors.border },
});
