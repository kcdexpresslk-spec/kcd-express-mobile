import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export function getUserScopedStorageKey(key: string, userId?: string): string {
  if (Platform.OS === "web") {
    return `${key}::${userId ? `user:${encodeURIComponent(userId)}` : "guest"}`;
  }

  const scope = userId ? `user.${userId}` : "guest";
  return `${encodeSecureStoreKeyPart(key)}.${encodeSecureStoreKeyPart(scope)}`;
}

function encodeSecureStoreKeyPart(value: string): string {
  let encoded = "";
  for (const character of value) {
    if (/^[A-Za-z0-9.-]$/.test(character)) {
      encoded += character;
      continue;
    }

    const codePoint = character.codePointAt(0);
    if (codePoint === undefined) {
      throw new Error("Could not encode storage key.");
    }
    encoded += `_${codePoint.toString(16)}`;
  }
  return encoded;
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
