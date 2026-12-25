import "@/lib/cryptoPolyfill";
import { Platform } from "react-native";
import { createClient } from "@base44/sdk";
import {
  BASE44_APP_ID,
  BASE44_WEB_URL,
  ENTITY_NAMES,
  PREVIEW_PRODUCTS,
  StoreProduct,
} from "@/config/storefront";
import {
  getPlatformStorageItem,
  removePlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";

const TOKEN_STORAGE_KEY = "kcd_express_base44_token";

export const base44 = createClient({
  appId: BASE44_APP_ID,
  appBaseUrl: BASE44_WEB_URL,
  options: {
    onError: (error) => {
      console.warn("[Base44 SDK Error]", error?.message ?? error);
    },
  },
});

export async function saveAuthToken(token: string): Promise<void> {
  await setPlatformStorageItem(TOKEN_STORAGE_KEY, token);
  base44.auth.setToken(token, Platform.OS === "web");
}

export async function loadSavedAuthToken(): Promise<string | null> {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(
      window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash
    );
    const urlToken =
      params.get("access_token") ||
      params.get("token") ||
      hashParams.get("access_token") ||
      hashParams.get("token");
    if (urlToken) {
      await saveAuthToken(urlToken);
      params.delete("access_token");
      params.delete("token");
      hashParams.delete("access_token");
      hashParams.delete("token");
      const cleanQuery = params.toString();
      const cleanHash = hashParams.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${cleanHash ? `#${cleanHash}` : ""}`
      );
      return urlToken;
    }
    const stored = await getPlatformStorageItem(TOKEN_STORAGE_KEY);
    if (stored) {
      base44.auth.setToken(stored, true);
    }
    return stored;
  }

  const token = await getPlatformStorageItem(TOKEN_STORAGE_KEY);
  if (token) {
    base44.auth.setToken(token, false);
  }
  return token;
}

export async function clearAuthToken(): Promise<void> {
  await removePlatformStorageItem(TOKEN_STORAGE_KEY);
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

interface ProductsResult {
  products: StoreProduct[];
  isPreview: boolean;
  error?: string;
}

let cachedProductsResult: ProductsResult | null = null;
let cachedProductsLimit = 0;
let inflightProductsFetch: { limit: number; promise: Promise<ProductsResult> } | null = null;
let productCacheGeneration = 0;

export function clearStoreProductCache(): void {
  productCacheGeneration += 1;
  cachedProductsResult = null;
  cachedProductsLimit = 0;
}

/**
 * Caches product requests for the session while allowing later screens to
 * request a larger catalog.
 */
export async function fetchStoreProducts(
  limit = 60,
  forceRefresh = false
): Promise<ProductsResult> {
  if (!forceRefresh && cachedProductsResult && cachedProductsLimit >= limit) {
    return cachedProductsResult;
  }
  if (inflightProductsFetch) {
    if (!forceRefresh && inflightProductsFetch.limit >= limit) {
      return inflightProductsFetch.promise;
    }
    await inflightProductsFetch.promise;
    return fetchStoreProducts(limit, forceRefresh);
  }

  const request = (async (): Promise<ProductsResult> => {
    const cacheGeneration = productCacheGeneration;
    let catalogError = "No products are currently available.";
    try {
      const entity = getEntityClient<StoreProduct>(ENTITY_NAMES.Product);
      const list = await entity.list("-created_date", limit, 0);
      if (Array.isArray(list) && list.length > 0) {
        const result: ProductsResult = { products: list, isPreview: false };
        if (cacheGeneration === productCacheGeneration) {
          cachedProductsResult = result;
          cachedProductsLimit = limit;
        }
        return result;
      }
      if (!Array.isArray(list)) {
        catalogError = "Unable to load the product catalog. Please try again.";
      }
    } catch (error) {
      console.warn("[Product catalog] Base44 request failed.", error);
      catalogError = "Unable to load the product catalog. Please try again.";
    }
    const result = __DEV__
      ? { products: PREVIEW_PRODUCTS, isPreview: true }
      : { products: [], isPreview: false, error: catalogError };
    if (cacheGeneration === productCacheGeneration) {
      cachedProductsResult = result;
      cachedProductsLimit = limit;
    }
    return result;
  });

  inflightProductsFetch = { limit, promise: request() };
  try {
    return await inflightProductsFetch.promise;
  } finally {
    inflightProductsFetch = null;
  }
}

export async function fetchStoreProductById(id: string): Promise<StoreProduct | null> {
  const previewMatch = PREVIEW_PRODUCTS.find((p) => p.id === id);
  if (__DEV__ && previewMatch) {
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
  } catch (error) {
    console.warn(`[Product catalog] Could not load product ${id}.`, error);
  }
  return null;
}
