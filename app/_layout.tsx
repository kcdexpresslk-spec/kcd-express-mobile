import "@/lib/cryptoPolyfill";
import React from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { SplashOverlay } from "@/components/SplashOverlay";
import { WishlistProvider } from "@/context/WishlistContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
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
              <Stack.Screen name="register" options={{ presentation: "card" }} />
              <Stack.Screen name="otp-verification" options={{ presentation: "card" }} />
              <Stack.Screen name="password-recovery" options={{ presentation: "card" }} />
              <Stack.Screen name="security" options={{ presentation: "card" }} />
              <Stack.Screen name="notifications" options={{ presentation: "card" }} />
              <Stack.Screen name="settings" options={{ presentation: "card" }} />
              <Stack.Screen name="viewed" options={{ presentation: "card" }} />
              <Stack.Screen name="app-suggestion" options={{ presentation: "card" }} />
              <Stack.Screen name="orders" options={{ presentation: "card" }} />
              <Stack.Screen name="wishlist" options={{ presentation: "card" }} />
              <Stack.Screen name="addresses" options={{ presentation: "card" }} />
              <Stack.Screen name="legal/[document]" options={{ presentation: "card" }} />
            </Stack>
            <SplashOverlay />
            </View>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
