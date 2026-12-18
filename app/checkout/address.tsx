import { useState } from "react";
import { View, Text, ScrollView, Pressable, Switch, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";
import Stepper from "@/components/checkout/Stepper";
import { Field, SelectField } from "@/components/checkout/Fields";
import { useCheckout, Address } from "@/checkout/store";
import { PROVINCES, REGIONS } from "@/config/sriLanka";

export default function AddressScreen() {
  const { address, setAddress } = useCheckout();
  const insets = useSafeAreaInsets();
  const [f, setF] = useState<Address>(
    address ?? { name: "", phone: "", street: "", apt: "", province: "Western", district: "Kalutara", town: "", zip: "" }
  );
  const [isDefault, setDefault] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: keyof Address) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = "Please enter a contact name.";
    if (!/^0?7\d{8}$/.test(f.phone.replace(/\s/g, ""))) e.phone = "Enter a valid mobile number (e.g. 77 123 4567).";
    if (!f.street.trim()) e.street = "Please enter your street / house number.";
    if (!f.town.trim()) e.town = "Please enter your area / town.";
    if (!/^\d{5}$/.test(f.zip)) e.zip = "ZIP code must be 5 digits.";
    setErr(e);
    if (Object.keys(e).length) return;
    setAddress({ ...f, phone: f.phone.replace(/\s/g, "").replace(/^0/, "") });
    router.push("/checkout/confirm");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top"]}>
      <View style={s.head}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View>
          <Text style={s.title}>Order confirmation</Text>
          <Text style={s.safe}>✓ All information is encrypted</Text>
        </View>
      </View>
      <Stepper current={1} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
          <Text style={s.h}>Country/region</Text>
          <View style={s.pad}>
            <View style={s.country}><Text style={s.countryText}>🇱🇰  Sri Lanka</Text></View>
          </View>

          <Text style={s.h}>Contact information</Text>
          <View style={[s.pad, { gap: 12 }]}>
            <Field placeholder="Contact name*" value={f.name} onChangeText={set("name")} error={err.name} />
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={s.code}><Text style={s.countryText}>+94</Text></View>
              <View style={{ flex: 1 }}>
                <Field placeholder="Mobile number*" keyboardType="phone-pad" value={f.phone} onChangeText={set("phone")} error={err.phone} />
              </View>
            </View>
          </View>

          <Text style={s.h}>Address</Text>
          <View style={[s.pad, { gap: 12 }]}>
            <Field placeholder="Street, house/apartment/unit*" value={f.street} onChangeText={set("street")} error={err.street} />
            <Field placeholder="Apt, suite, unit, etc (optional)" value={f.apt} onChangeText={set("apt")} />
            <SelectField
              placeholder="Province"
              value={f.province}
              options={PROVINCES}
              onChange={(v) => setF((p) => ({ ...p, province: v, district: REGIONS[v][0] }))}
            />
            <SelectField placeholder="District" value={f.district} options={REGIONS[f.province] ?? []} onChange={set("district")} />
            <Field placeholder="Area/Town*" value={f.town} onChangeText={set("town")} error={err.town} />
            <Field placeholder="ZIP code*" keyboardType="number-pad" maxLength={5} value={f.zip} onChangeText={set("zip")} error={err.zip} />
          </View>

          <View style={s.defaultRow}>
            <Text style={{ fontSize: 16, color: colors.text }}>Set as default shipping address</Text>
            <Switch value={isDefault} onValueChange={setDefault} trackColor={{ true: colors.success }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={s.btn} onPress={submit}>
          <Text style={s.btnText}>Confirm</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  safe: { color: colors.success, fontSize: 14 },
  h: { fontSize: 18, fontWeight: "800", color: colors.text, padding: spacing.md, paddingBottom: 10 },
  pad: { paddingHorizontal: spacing.md },
  country: { minHeight: 56, borderWidth: 1, borderColor: colors.border, borderRadius: 8, justifyContent: "center", paddingHorizontal: 14 },
  code: { width: 88, minHeight: 56, borderWidth: 1, borderColor: colors.border, borderRadius: 8, justifyContent: "center", paddingHorizontal: 14 },
  countryText: { fontSize: 16, fontWeight: "700", color: colors.text },
  defaultRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.md, marginTop: 8 },
  footer: { padding: spacing.md, borderTopWidth: 1, borderColor: colors.border, backgroundColor: "#fff" },
  btn: { minHeight: 52, borderRadius: 26, backgroundColor: colors.price, alignItems: "center", justifyContent: "center" },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
});
