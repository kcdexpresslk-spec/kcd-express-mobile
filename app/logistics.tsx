import React, { useState } from "react";
import {
  Alert,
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
import { formatLkr } from "@/config/storefront";
import { COLORS, RADII } from "@/theme/tokens";

interface DriverStop {
  waybill: string;
  recipient: string;
  address: string;
  codAmount: number;
  status: "Assigned" | "Picked Up" | "Out for Delivery" | "Delivered" | "Failed";
}

const INITIAL_STOPS: DriverStop[] = [
  {
    waybill: "KCD-884210-1",
    recipient: "Kasun Perera · +94 77 412 8890",
    address: "42 Galle Road, Dehiwala, Colombo",
    codAmount: 2928.54,
    status: "Out for Delivery",
  },
  {
    waybill: "KCD-884215-1",
    recipient: "Nimali Silva · +94 71 903 1122",
    address: "18 Kandy Road, Kadawatha, Gampaha",
    codAmount: 0,
    status: "Picked Up",
  },
];

const HUB_EVENTS = [
  { time: "Today, 09:15 AM", hub: "Colombo South Delivery Hub", note: "Out for delivery with courier" },
  { time: "Today, 06:40 AM", hub: "KCD Central Sorting Hub", note: "Sorted & dispatched to destination hub" },
  { time: "Yesterday, 05:20 PM", hub: "Seller Pickup", note: "Parcel collected from seller" },
];

export default function LogisticsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<"track" | "driver">("track");
  const [waybillQuery, setWaybillQuery] = useState("KCD-884210-1");
  const [trackedWaybill, setTrackedWaybill] = useState("KCD-884210-1");
  const [stops, setStops] = useState<DriverStop[]>(INITIAL_STOPS);

  const updateStopStatus = (waybill: string, status: DriverStop["status"]) => {
    setStops((prev) =>
      prev.map((s) => (s.waybill === waybill ? { ...s, status } : s))
    );
    Alert.alert("POD Updated", `Waybill ${waybill} marked as ${status}.`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>KCD Express Logistics</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabBtn, tab === "track" && styles.tabBtnActive]}
          onPress={() => setTab("track")}
        >
          <Text style={[styles.tabText, tab === "track" && styles.tabTextActive]}>
            Track Parcel
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === "driver" && styles.tabBtnActive]}
          onPress={() => setTab("driver")}
        >
          <Text style={[styles.tabText, tab === "driver" && styles.tabTextActive]}>
            Driver Route ({stops.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === "track" ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Courier Waybill Lookup</Text>
              <View style={styles.searchRow}>
                <TextInput
                  style={styles.input}
                  value={waybillQuery}
                  onChangeText={setWaybillQuery}
                  placeholder="Enter KCD Waybill (e.g. KCD-884210-1)"
                  placeholderTextColor={COLORS.inkLight}
                />
                <Pressable
                  style={styles.trackBtn}
                  onPress={() => setTrackedWaybill(waybillQuery.trim() || "KCD-884210-1")}
                >
                  <Text style={styles.trackBtnText}>Track</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.waybillHead}>
                <Ionicons name="car" size={20} color={COLORS.brandRed} />
                <Text style={styles.waybillTitle}>Waybill: {trackedWaybill}</Text>
              </View>
              {HUB_EVENTS.map((ev, idx) => (
                <View key={idx} style={styles.eventRow}>
                  <View style={[styles.eventDot, idx === 0 && styles.eventDotActive]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventHub}>{ev.hub}</Text>
                    <Text style={styles.eventNote}>{ev.note}</Text>
                    <Text style={styles.eventTime}>{ev.time}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          stops.map((stop) => (
            <View key={stop.waybill} style={styles.card}>
              <View style={styles.stopTop}>
                <Text style={styles.waybillTitle}>{stop.waybill}</Text>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{stop.status}</Text>
                </View>
              </View>
              <Text style={styles.stopRecipient}>{stop.recipient}</Text>
              <Text style={styles.stopAddress}>{stop.address}</Text>
              <Text style={styles.stopCod}>
                COD to Collect:{" "}
                <Text style={{ fontWeight: "900", color: COLORS.ink }}>
                  {stop.codAmount > 0 ? formatLkr(stop.codAmount) : "Prepaid (Rs. 0.00)"}
                </Text>
              </Text>

              <View style={styles.driverActions}>
                <Pressable
                  style={styles.podBtn}
                  onPress={() => updateStopStatus(stop.waybill, "Delivered")}
                >
                  <Text style={styles.podBtnText}>Mark Delivered (POD)</Text>
                </Pressable>
                <Pressable
                  style={styles.failBtn}
                  onPress={() => updateStopStatus(stop.waybill, "Failed")}
                >
                  <Text style={styles.failBtnText}>Failed</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  tabBar: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabBtnActive: { borderBottomColor: COLORS.brandRed },
  tabText: { fontSize: 13.5, fontWeight: "700", color: COLORS.inkSubtle },
  tabTextActive: { color: COLORS.brandRed },
  content: { padding: 14, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  searchRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  trackBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.md,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  trackBtnText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
  waybillHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  waybillTitle: { fontSize: 14.5, fontWeight: "800", color: COLORS.ink },
  eventRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 4 },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.border,
    marginTop: 5,
  },
  eventDotActive: { backgroundColor: COLORS.brandRed },
  eventHub: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  eventNote: { fontSize: 12.5, color: COLORS.inkMuted },
  eventTime: { fontSize: 11, color: COLORS.inkSubtle, marginTop: 2 },
  stopTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusPill: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  statusText: { fontSize: 11, fontWeight: "800", color: "#1D4ED8" },
  stopRecipient: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  stopAddress: { fontSize: 12.5, color: COLORS.inkMuted },
  stopCod: { fontSize: 12.5, color: COLORS.inkSubtle },
  driverActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  podBtn: {
    flex: 1,
    backgroundColor: COLORS.commitmentGreen,
    borderRadius: RADII.pill,
    paddingVertical: 10,
    alignItems: "center",
  },
  podBtnText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "800" },
  failBtn: {
    borderWidth: 1,
    borderColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
  },
  failBtnText: { color: COLORS.brandRed, fontSize: 12.5, fontWeight: "800" },
});
