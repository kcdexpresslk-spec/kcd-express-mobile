import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { COLORS } from "@/theme/tokens";

export default function ShippingAddressScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { shippingAddress, setShippingAddress } = useCart();

  const [name, setName] = useState(shippingAddress?.name || user?.full_name || "");
  const [phone, setPhone] = useState(shippingAddress?.phone || "");
  const [street, setStreet] = useState(shippingAddress?.street || "");
  const [apt, setApt] = useState(shippingAddress?.apt || "");
  const [province, setProvince] = useState(shippingAddress?.province || "Western");
  const [district, setDistrict] = useState(shippingAddress?.district || "Kalutara");
  const [area, setArea] = useState(shippingAddress?.area || "");
  const [zip, setZip] = useState(shippingAddress?.zip || "");
  const [isDefault, setIsDefault] = useState(shippingAddress?.isDefault ?? true);

  useEffect(() => {
    if (!shippingAddress) return;
    setName(shippingAddress.name);
    setPhone(shippingAddress.phone);
    setStreet(shippingAddress.street);
    setApt(shippingAddress.apt || "");
    setProvince(shippingAddress.province);
    setDistrict(shippingAddress.district);
    setArea(shippingAddress.area);
    setZip(shippingAddress.zip);
    setIsDefault(shippingAddress.isDefault);
  }, [shippingAddress]);

  const handleSave = () => {
    if (!name.trim() || !phone.trim() || !street.trim() || !area.trim() || !zip.trim()) {
      Alert.alert("Required fields", "Please fill in all fields marked with *.");
      return;
    }
    setShippingAddress({
      country: "Sri Lanka",
      name: name.trim(),
      phone: phone.trim().startsWith("+94") ? phone.trim() : `+94 ${phone.trim()}`,
      street: street.trim(),
      apt: apt.trim(),
      province: province.trim() || "Western",
      district: district.trim() || "Kalutara",
      area: area.trim(),
      zip: zip.trim(),
      isDefault,
    });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <View style={{ alignItems: "center" }}>
          <Text style={styles.headerTitle}>Order confirmation</Text>
          <View style={styles.encryptedRow}>
            <Ionicons name="checkmark" size={13} color={COLORS.commitmentGreen} />
            <Text style={styles.encryptedText}>All information is encrypted</Text>
          </View>
        </View>
        <Ionicons name="help-circle-outline" size={22} color={COLORS.inkMuted} />
      </View>

      <View style={styles.stepperBar}>
        <View style={styles.stepActiveCircle}>
          <Text style={styles.stepActiveNum}>1</Text>
        </View>
        <Text style={styles.stepActiveLabel}>Add your shipping address</Text>
        <View style={styles.stepLine} />
        <View style={styles.stepInactiveCircle}>
          <Text style={styles.stepInactiveNum}>2</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Country/region</Text>
        <View style={styles.selectBox}>
          <Text style={styles.countryText}>🇱🇰  Sri Lanka</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
        </View>

        <Text style={styles.sectionTitle}>Contact information</Text>
        <TextInput
          style={styles.input}
          placeholder="Contact name*"
          placeholderTextColor={COLORS.inkLight}
          value={name}
          onChangeText={setName}
        />
        <Text style={styles.helperText}>Please enter a contact name.</Text>

        <View style={styles.phoneRow}>
          <View style={styles.codeBox}>
            <Text style={styles.codeText}>+94</Text>
          </View>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Mobile number*"
            placeholderTextColor={COLORS.inkLight}
            keyboardType="phone-pad"
            value={phone.replace(/^\+94\s*/, "")}
            onChangeText={setPhone}
          />
        </View>

        <Text style={styles.sectionTitle}>Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Street, house/apartment/unit*"
          placeholderTextColor={COLORS.inkLight}
          value={street}
          onChangeText={setStreet}
        />
        <TextInput
          style={styles.input}
          placeholder="Apt, suite, unit, etc (optional)"
          placeholderTextColor={COLORS.inkLight}
          value={apt}
          onChangeText={setApt}
        />
        <TextInput
          style={styles.input}
          placeholder="Province (e.g. Western)"
          placeholderTextColor={COLORS.inkLight}
          value={province}
          onChangeText={setProvince}
        />
        <TextInput
          style={styles.input}
          placeholder="District (e.g. Kalutara)"
          placeholderTextColor={COLORS.inkLight}
          value={district}
          onChangeText={setDistrict}
        />
        <TextInput
          style={styles.input}
          placeholder="Area/Town*"
          placeholderTextColor={COLORS.inkLight}
          value={area}
          onChangeText={setArea}
        />
        <TextInput
          style={styles.input}
          placeholder="ZIP code*"
          placeholderTextColor={COLORS.inkLight}
          keyboardType="number-pad"
          value={zip}
          onChangeText={setZip}
        />

        <View style={styles.defaultRow}>
          <Text style={styles.defaultText}>Set as default shipping address</Text>
          <Switch value={isDefault} onValueChange={setIsDefault} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save</Text>
        </Pressable>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  keyboardAvoid: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTitle: { fontSize: 16.5, fontWeight: "800", color: COLORS.ink },
  encryptedRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  encryptedText: { fontSize: 11.5, color: COLORS.commitmentGreen, fontWeight: "600" },
  stepperBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.brandPinkBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  stepActiveCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
  stepActiveNum: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  stepActiveLabel: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  stepLine: { flex: 1, height: 1.5, backgroundColor: "#E5E7EB" },
  stepInactiveCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.inkLight,
    alignItems: "center",
    justifyContent: "center",
  },
  stepInactiveNum: { color: COLORS.inkMuted, fontSize: 12, fontWeight: "700" },
  content: { padding: 14, gap: 10, paddingBottom: 18 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  selectBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  countryText: { fontSize: 14.5, fontWeight: "600", color: COLORS.ink },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  helperText: { fontSize: 11.5, color: COLORS.inkSubtle, marginTop: -4 },
  phoneRow: { flexDirection: "row", gap: 10 },
  codeBox: {
    width: 90,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  codeText: { fontSize: 14.5, fontWeight: "700", color: COLORS.ink },
  defaultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  defaultText: { fontSize: 14, color: COLORS.ink, fontWeight: "500" },
  footer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});
