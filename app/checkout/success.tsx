import { View, Text, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";

export default function Success() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24, backgroundColor: "#fff" }}>
      <Ionicons name="checkmark-circle" size={88} color={colors.success} />
      <Text style={{ fontSize: 22, fontWeight: "800", color: colors.text }}>Order placed!</Text>
      <Text style={{ color: colors.muted }}>Order #{orderId}</Text>
      <Pressable
        onPress={() => router.replace("/")}
        style={{ marginTop: 12, backgroundColor: colors.price, borderRadius: 26, paddingHorizontal: 32, minHeight: 50, justifyContent: "center" }}
      >
        <Text style={{ color: "#fff", fontWeight: "800" }}>Continue shopping</Text>
      </Pressable>
    </View>
  );
}
