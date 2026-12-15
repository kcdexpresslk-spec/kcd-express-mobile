import "@/lib/cryptoPolyfill";
import { Platform } from "react-native";
import { createClient } from "@base44/sdk";
import * as SecureStore from "expo-secure-store";
import {
  BASE44_APP_ID,
  ENTITY_NAMES,
  PREVIEW_PRODUCTS,
  StoreProduct,
} from "@/config/storefront";

const TOKEN_STORAGE_KEY = "kcd_express_base44_token";

export const base44 = createClient({
  appId: BASE44_APP_ID,
  options: {
    onError: (error) => {
      console.warn("[Base44 SDK Error]", error?.message ?? error);
    },
  },
});

export async function saveAuthToken(token: string): Promise<void> {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    base44.auth.setToken(token, true);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
  base44.auth.setToken(token, false);
}

export async function loadSavedAuthToken(): Promise<string | null> {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("access_token") || params.get("token");
    if (urlToken) {
      await saveAuthToken(urlToken);
      params.delete("access_token");
      params.delete("token");
      const cleanQuery = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`
      );
      return urlToken;
    }
    const stored = window.localStorage?.getItem(TOKEN_STORAGE_KEY) ?? null;
    if (stored) {
      base44.auth.setToken(stored, true);
    }
    return stored;
  }

  const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  if (token) {
    base44.auth.setToken(token, false);
  }
  return token;
}

export async function clearAuthToken(): Promise<void> {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  }
  try {
    base44.auth.logout(Platform.OS === "web" ? undefined : "kcdexpress://auth");
  } catch {
    // Ignore browser redirect errors in React Native runtime.
  }
}

export function getEntityClient<T = Record<string, unknown>>(entityName: string) {
  const entities = base44.entities as unknown as Record<
    string,
    {
      list: (sort?: string, limit?: number, skip?: number) => Promise<T[]>;
      filter: (
        query: Record<string, unknown>,
        sort?: string,
        limit?: number,
        skip?: number
      ) => Promise<T[]>;
      get: (id: string) => Promise<T>;
      create: (data: Partial<T>) => Promise<T>;
      update: (id: string, data: Partial<T>) => Promise<T>;
      delete: (id: string) => Promise<unknown>;
    }
  >;
  return entities[entityName];
}

let cachedProductsResult: { products: StoreProduct[]; isPreview: boolean } | null = null;
let inflightProductsFetch: Promise<{ products: StoreProduct[]; isPreview: boolean }> | null = null;

/**
 * Fetches products from Base44 once and caches for the session to avoid
 * repeated failing entity requests on every tab switch.
 */
export async function fetchStoreProducts(
  limit = 60,
  forceRefresh = false
): Promise<{
  products: StoreProduct[];
  isPreview: boolean;
}> {
  if (!forceRefresh && cachedProductsResult) {
    return cachedProductsResult;
  }
  if (!forceRefresh && inflightProductsFetch) {
    return inflightProductsFetch;
  }

  inflightProductsFetch = (async () => {
    try {
      const entity = getEntityClient<StoreProduct>(ENTITY_NAMES.Product);
      const list = await entity.list("-created_date", limit, 0);
      if (Array.isArray(list) && list.length > 0) {
        cachedProductsResult = { products: list, isPreview: false };
        return cachedProductsResult;
      }
    } catch {
      // Fall back to showcase catalog when Product entity is missing or private.
    }
    cachedProductsResult = { products: PREVIEW_PRODUCTS, isPreview: true };
    return cachedProductsResult;
  })().finally(() => {
    inflightProductsFetch = null;
  });

  return inflightProductsFetch;
}

export async function fetchStoreProductById(id: string): Promise<StoreProduct | null> {
  const previewMatch = PREVIEW_PRODUCTS.find((p) => p.id === id);
  if (previewMatch) {
    return previewMatch;
  }
  if (cachedProductsResult) {
    const cached = cachedProductsResult.products.find((p) => p.id === id);
    if (cached) {
      return cached;
    }
  }
  try {
    const entity = getEntityClient<StoreProduct>(ENTITY_NAMES.Product);
    const item = await entity.get(id);
    if (item) {
      return item;
    }
  } catch {
    // Ignore missing item error and return null.
  }
  return null;
}
