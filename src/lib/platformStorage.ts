import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export function getUserScopedStorageKey(key: string, userId?: string): string {
  return `${key}::${userId ? `user:${encodeURIComponent(userId)}` : "guest"}`;
}

export async function getPlatformStorageItem(key: string): Promise<string | null> {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    return window.localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

export async function setPlatformStorageItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function removePlatformStorageItem(key: string): Promise<void> {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
