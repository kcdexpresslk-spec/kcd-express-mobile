import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCart, ShippingAddressData } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  removePlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS } from "@/theme/tokens";

const ADDRESS_BOOK_KEY = "kcd_express_address_book";

export default function AddressBookScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { shippingAddress, setShippingAddress } = useCart();
  const [addresses, setAddresses] = useState<ShippingAddressData[]>([]);
  const [addressesLoaded, setAddressesLoaded] = useState(false);
  const addressBookKey = getUserScopedStorageKey(ADDRESS_BOOK_KEY, user?.id);
  const loadedStorageKey = React.useRef<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setAddresses([]);
    setAddressesLoaded(false);
    const loadAddresses = async () => {
      try {
        let saved = await getPlatformStorageItem(addressBookKey);
        if (!active) return;
        if (!saved) {
          saved = await getPlatformStorageItem(ADDRESS_BOOK_KEY);
          if (!active) return;
          if (saved) {
            await setPlatformStorageItem(addressBookKey, saved);
            await removePlatformStorageItem(ADDRESS_BOOK_KEY);
          }
        }
        if (!active) return;
        let loaded: ShippingAddressData[] = [];
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            loaded = parsed.filter(isShippingAddressData);
          } else {
            console.warn("[Address book] Saved address data was not an array.");
          }
        }
        setAddresses(loaded);
        loadedStorageKey.current = addressBookKey;
        setAddressesLoaded(true);
      } catch (error) {
        console.error("[Address book] Could not load addresses.", error);
      }
    };
    void loadAddresses();
    return () => {
      active = false;
    };
  }, [addressBookKey, authLoading]);

  useEffect(() => {
    if (
      !addressesLoaded ||
      !shippingAddress ||
      loadedStorageKey.current !== addressBookKey
    ) return;
    setAddresses((current) => {
      const next = [
        shippingAddress,
        ...current.filter((address) =>
          !(
            address.name === shippingAddress.name &&
            address.street === shippingAddress.street &&
            address.phone === shippingAddress.phone
          )
        ),
      ];
      void setPlatformStorageItem(addressBookKey, JSON.stringify(next)).catch((error) => {
        console.error("[Address book] Could not save addresses.", error);
      });
      return next;
    });
  }, [addressesLoaded, addressBookKey, shippingAddress]);

  const currentAddresses =
    loadedStorageKey.current === addressBookKey ? addresses : [];

  const selectAddress = (address: ShippingAddressData) => {
    setShippingAddress({ ...address, isDefault: true });
  };

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editStreet, setEditStreet] = useState("");
  const [editApt, setEditApt] = useState("");
  const [editArea, setEditArea] = useState("");
  const [editDistrict, setEditDistrict] = useState("");
  const [editProvince, setEditProvince] = useState("");
  const [editZip, setEditZip] = useState("");

  const openEditModal = (index: number, address: ShippingAddressData) => {
    setEditingIndex(index);
    setEditName(address.name);
    setEditPhone(address.phone);
    setEditStreet(address.street);
    setEditApt(address.apt || "");
    setEditArea(address.area);
    setEditDistrict(address.district);
    setEditProvince(address.province);
    setEditZip(address.zip);
  };

  const saveEditModal = () => {
    if (editingIndex === null) return;
    if (!editName.trim() || !editPhone.trim() || !editStreet.trim() || !editArea.trim() || !editZip.trim()) {
      Alert.alert("Required fields", "Please fill in all required address fields.");
      return;
    }
    const existing = currentAddresses[editingIndex];
    if (!existing) return;
    const updatedAddr: ShippingAddressData = {
      ...existing,
      name: editName.trim(),
      phone: editPhone.trim(),
      street: editStreet.trim(),
      apt: editApt.trim(),
      area: editArea.trim(),
      district: editDistrict.trim() || "Colombo",
      province: editProvince.trim() || "Western",
      zip: editZip.trim(),
    };
    const nextList = currentAddresses.map((a, idx) => (idx === editingIndex ? updatedAddr : a));
    setAddresses(nextList);
    void setPlatformStorageItem(addressBookKey, JSON.stringify(nextList));
    if (shippingAddress?.street === existing.street && shippingAddress?.name === existing.name) {
      setShippingAddress(updatedAddr);
    }
    setEditingIndex(null);
  };

  const deleteAddress = (index: number) => {
    const target = currentAddresses[index];
    if (!target) return;
    const nextList = currentAddresses.filter((_, idx) => idx !== index);
    setAddresses(nextList);
    void setPlatformStorageItem(addressBookKey, JSON.stringify(nextList));
    if (
      shippingAddress?.street === target.street &&
      shippingAddress?.name === target.name &&
      nextList[0]
    ) {
      setShippingAddress({ ...nextList[0], isDefault: true });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Address book</Text>
        <Pressable onPress={() => router.push("/shipping-address")}>
          <Ionicons name="add" size={24} color={COLORS.brandRed} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {currentAddresses.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="location-outline" size={44} color={COLORS.inkLight} />
            <Text style={styles.emptyTitle}>No saved addresses</Text>
            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push("/shipping-address")}
            >
              <Text style={styles.primaryText}>Add address</Text>
            </Pressable>
          </View>
        ) : (
          currentAddresses.map((address, index) => (
            <Pressable
              key={`${address.name}-${address.street}-${index}`}
              style={[
                styles.addressCard,
                shippingAddress?.street === address.street && styles.selectedCard,
              ]}
              onPress={() => selectAddress(address)}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{address.name}</Text>
                  {shippingAddress?.street === address.street ? (
                    <Text style={styles.defaultBadge}>Default</Text>
                  ) : null}
                </View>
                <Text style={styles.phone}>{address.phone}</Text>
                <Text style={styles.address}>
                  {address.street}
                  {address.apt ? `, ${address.apt}` : ""}, {address.area},{" "}
                  {address.district}, {address.province}, {address.country}, {address.zip}
                </Text>
              </View>
              <View style={styles.cardActions}>
                <Pressable
                  hitSlop={8}
                  style={styles.iconActionBtn}
                  onPress={() => openEditModal(index, address)}
                  accessibilityLabel="Edit address"
                >
                  <Ionicons name="create-outline" size={18} color={COLORS.inkMuted} />
                </Pressable>
                <Pressable
                  hitSlop={8}
                  style={styles.iconActionBtn}
                  onPress={() => deleteAddress(index)}
                  accessibilityLabel="Delete address"
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.brandRed} />
                </Pressable>
                <Ionicons
                  name={
                    shippingAddress?.street === address.street
                      ? "checkmark-circle"
                      : "checkmark-circle-outline"
                  }
                  size={22}
                  color={
                    shippingAddress?.street === address.street
                      ? COLORS.brandRed
                      : COLORS.inkMuted
                  }
                />
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      <Modal visible={editingIndex !== null} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Address</Text>
              <Pressable onPress={() => setEditingIndex(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalForm}>
              <TextInput
                style={styles.modalInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Full Name *"
              />
              <TextInput
                style={styles.modalInput}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="Phone *"
                keyboardType="phone-pad"
              />
              <TextInput
                style={styles.modalInput}
                value={editStreet}
                onChangeText={setEditStreet}
                placeholder="Street Address *"
              />
              <TextInput
                style={styles.modalInput}
                value={editApt}
                onChangeText={setEditApt}
                placeholder="Apt / Floor (Optional)"
              />
              <TextInput
                style={styles.modalInput}
                value={editArea}
                onChangeText={setEditArea}
                placeholder="City / Area *"
              />
              <TextInput
                style={styles.modalInput}
                value={editDistrict}
                onChangeText={setEditDistrict}
                placeholder="District"
              />
              <TextInput
                style={styles.modalInput}
                value={editProvince}
                onChangeText={setEditProvince}
                placeholder="Province"
              />
              <TextInput
                style={styles.modalInput}
                value={editZip}
                onChangeText={setEditZip}
                placeholder="Postal Code *"
              />
              <Pressable style={styles.primaryButton} onPress={saveEditModal}>
                <Text style={[styles.primaryText, { textAlign: "center" }]}>Save Changes</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function isShippingAddressData(value: unknown): value is ShippingAddressData {
  if (typeof value !== "object" || value === null) return false;
  const address = value as Record<string, unknown>;
  return (
    typeof address.country === "string" &&
    typeof address.name === "string" &&
    typeof address.phone === "string" &&
    typeof address.street === "string" &&
    typeof address.province === "string" &&
    typeof address.district === "string" &&
    typeof address.area === "string" &&
    typeof address.zip === "string" &&
    typeof address.isDefault === "boolean" &&
    (address.apt === undefined || typeof address.apt === "string")
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", padding: 14, gap: 10 },
  empty: { minHeight: 220, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  primaryButton: {
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primaryText: { color: "#FFFFFF", fontWeight: "800" },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
  },
  selectedCard: { borderColor: COLORS.brandRed },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  defaultBadge: { color: COLORS.brandRed, fontSize: 11, fontWeight: "800" },
  phone: { marginTop: 4, color: COLORS.inkMuted, fontSize: 12.5 },
  address: { marginTop: 5, color: COLORS.ink, fontSize: 13, lineHeight: 18 },
  cardActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconActionBtn: { padding: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  modalForm: { gap: 10, paddingBottom: 20 },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.surfaceSoft,
  },
});
