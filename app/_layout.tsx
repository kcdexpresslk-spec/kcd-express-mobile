import "@/lib/cryptoPolyfill";
import React from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { SplashOverlay } from "@/components/SplashOverlay";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <View style={{ flex: 1 }}>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="product/[id]" options={{ presentation: "card" }} />
              <Stack.Screen name="checkout" options={{ presentation: "card" }} />
              <Stack.Screen name="shipping-address" options={{ presentation: "card" }} />
              <Stack.Screen name="payment-methods" options={{ presentation: "card" }} />
              <Stack.Screen name="card-payment" options={{ presentation: "card" }} />
              <Stack.Screen name="order/[id]" options={{ presentation: "card" }} />
              <Stack.Screen name="order-placed" options={{ presentation: "card" }} />
              <Stack.Screen name="top-stores" options={{ presentation: "card" }} />
              <Stack.Screen name="store/[name]" options={{ presentation: "card" }} />
              <Stack.Screen name="gems" options={{ presentation: "card" }} />
              <Stack.Screen name="freebie" options={{ presentation: "card" }} />
              <Stack.Screen name="choice-zone" options={{ presentation: "card" }} />
              <Stack.Screen name="login" options={{ presentation: "modal" }} />
            </Stack>
            <SplashOverlay />
          </View>
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
