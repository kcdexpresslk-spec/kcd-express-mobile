import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  removePlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";

const RECENT_PRODUCTS_KEY = "kcd_express_recently_viewed";
const MAX_RECENT_PRODUCTS = 50;

export async function getRecentlyViewedProductIds(userId?: string): Promise<string[]> {
  const key = getUserScopedStorageKey(RECENT_PRODUCTS_KEY, userId);
  const saved = await getPlatformStorageItem(key);
  if (!saved) return [];

  try {
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      console.warn("[Recently viewed] Saved history is not a list.");
      return [];
    }
    return Array.from(new Set(parsed.filter((id): id is string => typeof id === "string")))
      .slice(0, MAX_RECENT_PRODUCTS);
  } catch (error: unknown) {
    console.error("[Recently viewed] Could not read history.", error);
    return [];
  }
}

export async function recordRecentlyViewedProduct(
  productId: string,
  userId?: string
): Promise<void> {
  const key = getUserScopedStorageKey(RECENT_PRODUCTS_KEY, userId);
  const current = await getRecentlyViewedProductIds(userId);
  const next = [productId, ...current.filter((id) => id !== productId)]
    .slice(0, MAX_RECENT_PRODUCTS);
  await setPlatformStorageItem(key, JSON.stringify(next));
}

export async function clearRecentlyViewedProducts(userId?: string): Promise<void> {
  const key = getUserScopedStorageKey(RECENT_PRODUCTS_KEY, userId);
  await removePlatformStorageItem(key);
}
