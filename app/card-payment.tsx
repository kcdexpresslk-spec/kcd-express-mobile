import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

export default function CardPaymentScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.title}>Card payments</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <Ionicons name="card-outline" size={42} color={COLORS.inkSubtle} />
        <Text style={styles.message}>Card payments are coming soon.</Text>
        <Text style={styles.details}>
          KCD Express does not collect or process card details yet. Return to checkout to use Cash
          on Delivery.
        </Text>
        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Back to checkout</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  message: { fontSize: 20, fontWeight: "800", color: COLORS.ink, textAlign: "center" },
  details: { maxWidth: 420, fontSize: 14, lineHeight: 21, color: COLORS.inkMuted, textAlign: "center" },
  button: {
    marginTop: 8,
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
