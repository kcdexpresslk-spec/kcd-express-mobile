import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCart, ShippingAddressData } from "@/context/CartContext";
import {
  getPlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS } from "@/theme/tokens";

const ADDRESS_BOOK_KEY = "kcd_express_address_book";

export default function AddressBookScreen() {
  const router = useRouter();
  const { shippingAddress, setShippingAddress } = useCart();
  const [addresses, setAddresses] = useState<ShippingAddressData[]>([]);

  useEffect(() => {
    let active = true;
    void getPlatformStorageItem(ADDRESS_BOOK_KEY).then((saved) => {
      if (!active) return;
      try {
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        setAddresses(Array.isArray(parsed) ? parsed as ShippingAddressData[] : []);
      } catch (error) {
        console.error("[Address book] Could not load addresses.", error);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!shippingAddress) return;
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
      void setPlatformStorageItem(ADDRESS_BOOK_KEY, JSON.stringify(next)).catch((error) => {
        console.error("[Address book] Could not save addresses.", error);
      });
      return next;
    });
  }, [shippingAddress]);

  const selectAddress = (address: ShippingAddressData) => {
    setShippingAddress({ ...address, isDefault: true });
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
        {addresses.length === 0 ? (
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
          addresses.map((address, index) => (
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
              <Ionicons name="checkmark-circle-outline" size={22} color={COLORS.inkMuted} />
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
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
});
