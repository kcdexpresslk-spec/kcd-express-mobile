import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCart } from "@/context/CartContext";
import { COLORS } from "@/theme/tokens";

export default function TabsLayout() {
  const { itemCount } = useCart();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.brandRed,
        tabBarInactiveTintColor: COLORS.ink,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarLabel: "Home",
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "home" : "home-outline"} size={22} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: "Shop",
          tabBarLabel: "Shop",
          tabBarIcon: ({ focused, color }) => (
            <View style={{ position: "relative" }}>
              <Ionicons name={focused ? "grid" : "grid-outline"} size={22} color={color as string} />
              <View style={styles.shopPctBadge}>
                <Text style={styles.shopPctText}>%</Text>
              </View>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="choice"
        options={{
          title: "Choice",
          tabBarLabel: () => null,
          tabBarAccessibilityLabel: "Choice",
          tabBarIcon: () => (
            <View style={styles.choiceTabPill}>
              <Ionicons name="cube-outline" size={16} color={COLORS.ink} />
              <Text style={styles.choiceTabText}>Choice</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="deals"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarLabel: "Cart",
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: COLORS.brandRed,
            color: "#FFFFFF",
            fontSize: 10,
            fontWeight: "700",
          },
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "cart" : "cart-outline"} size={22} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarLabel: "Account",
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "person" : "person-outline"} size={22} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  shopPctBadge: {
    position: "absolute",
    top: -3,
    right: -7,
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
    paddingHorizontal: 3.5,
    minWidth: 13,
    alignItems: "center",
  },
  shopPctText: { color: "#FFFFFF", fontSize: 8.5, fontWeight: "900" },
  choiceTabPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    width: 72,
    height: 38,
    borderRadius: 20,
    backgroundColor: "#FFE58A",
  },
  choiceTabText: { color: COLORS.ink, fontSize: 9, fontWeight: "800" },
});
