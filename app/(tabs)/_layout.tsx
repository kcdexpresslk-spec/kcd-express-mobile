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
          height: 62,
          paddingBottom: 6,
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
        name="deals"
        options={{
          title: "Deals",
          tabBarLabel: () => null,
          tabBarIcon: ({ focused }) => (
            <View style={[styles.centerPill, focused && styles.centerPillActive]}>
              <Text style={[styles.centerPillText, focused && { color: "#FFFFFF" }]}>
                DEALS
              </Text>
            </View>
          ),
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
  centerPill: {
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  centerPillActive: {
    backgroundColor: COLORS.brandRed,
    borderColor: COLORS.brandRed,
  },
  centerPillText: {
    fontSize: 11,
    fontWeight: "900",
    color: COLORS.ink,
    letterSpacing: 0.4,
  },
});
