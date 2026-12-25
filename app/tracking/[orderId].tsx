import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADII } from "@/theme/tokens";

const TRACK_EVENTS = [
  {
    title: "Out for Delivery",
    detail: "Courier Kasun (KCD Express) is on the way to your address.",
    time: "Today, 09:20 AM",
    done: true,
  },
  {
    title: "Arrived at Destination Hub",
    detail: "Colombo South Delivery Hub",
    time: "Today, 06:45 AM",
    done: true,
  },
  {
    title: "In Transit",
    detail: "Departed KCD Central Sorting Hub",
    time: "Yesterday, 11:10 PM",
    done: true,
  },
  {
    title: "Picked Up from Seller",
    detail: "Collected by KCD Express pickup rider",
    time: "Yesterday, 04:30 PM",
    done: true,
  },
];

export default function ShipmentTrackingScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const id = String(orderId || "ORD-0001");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Shipment Tracking</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Ionicons name="car" size={26} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Order #{id.slice(0, 12)}</Text>
            <Text style={styles.heroSub}>Carrier: KCD Express · Waybill KCD-{id.slice(0, 6)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Tracking Timeline</Text>
          {TRACK_EVENTS.map((ev, idx) => (
            <View key={idx} style={styles.row}>
              <View style={styles.rail}>
                <View style={[styles.dot, idx === 0 && styles.dotActive]} />
                {idx < TRACK_EVENTS.length - 1 ? <View style={styles.line} /> : null}
              </View>
              <View style={styles.body}>
                <Text style={styles.evTitle}>{ev.title}</Text>
                <Text style={styles.evDetail}>{ev.detail}</Text>
                <Text style={styles.evTime}>{ev.time}</Text>
              </View>
            </View>
          ))}
        </View>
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
  content: { padding: 14, gap: 12 },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.brandPurple,
    borderRadius: RADII.lg,
    padding: 16,
  },
  heroTitle: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
  heroSub: { fontSize: 12, color: "#E9D5FF", marginTop: 2 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  row: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center", width: 16 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.commitmentGreen, marginTop: 4 },
  dotActive: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.brandRed },
  line: { width: 2, flex: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  body: { flex: 1, paddingBottom: 12, gap: 2 },
  evTitle: { fontSize: 14, fontWeight: "800", color: COLORS.ink },
  evDetail: { fontSize: 12.5, color: COLORS.inkMuted },
  evTime: { fontSize: 11, color: COLORS.inkSubtle, marginTop: 2 },
});
