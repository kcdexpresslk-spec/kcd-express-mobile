import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { StoreProduct } from "@/config/storefront";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  removePlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { useAuth } from "@/context/AuthContext";

const WISHLIST_STORAGE_KEY = "kcd_express_wishlist";

interface WishlistContextValue {
  items: StoreProduct[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: StoreProduct) => void;
  removeWishlistItem: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<StoreProduct[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const storageKey = getUserScopedStorageKey(WISHLIST_STORAGE_KEY, user?.id);
  const hydratedStorageKey = React.useRef<string | null>(null);
  const wishlistChangedBeforeHydration = React.useRef(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setStorageReady(false);
    setItems([]);
    wishlistChangedBeforeHydration.current = false;
    const hydrate = async () => {
      let storageReadSucceeded = false;
      try {
        let saved = await getPlatformStorageItem(storageKey);
        if (!active) return;
        if (!saved) {
          saved = await getPlatformStorageItem(WISHLIST_STORAGE_KEY);
          if (!active) return;
          if (saved) {
            await setPlatformStorageItem(storageKey, saved);
            await removePlatformStorageItem(WISHLIST_STORAGE_KEY);
          }
        }
        if (!active) return;
        if (saved) {
          try {
            const parsed: unknown = JSON.parse(saved);
            if (Array.isArray(parsed)) {
              const validItems = parsed.filter((item): item is StoreProduct =>
                typeof item === "object" && item !== null && typeof (item as StoreProduct).id === "string"
              );
              if (!wishlistChangedBeforeHydration.current) setItems(validItems);
            } else {
              console.warn("[Wishlist storage] Saved wishlist data was not an array.");
            }
          } catch (error) {
            console.error("[Wishlist storage] Could not parse saved wishlist.", error);
          }
        }
        hydratedStorageKey.current = storageKey;
        storageReadSucceeded = true;
      } catch (error) {
        console.error("[Wishlist storage] Could not load saved wishlist.", error);
      } finally {
        if (active && storageReadSucceeded) setStorageReady(true);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [authLoading, storageKey]);

  useEffect(() => {
    if (!storageReady || authLoading || hydratedStorageKey.current !== storageKey) return;
    void setPlatformStorageItem(storageKey, JSON.stringify(items)).catch((error) => {
      console.error("[Wishlist storage] Could not save wishlist.", error);
    });
  }, [items, storageReady, authLoading, storageKey]);

  const currentItems = hydratedStorageKey.current === storageKey ? items : [];

  const isWishlisted = useCallback(
    (productId: string) => currentItems.some((item) => item.id === productId),
    [currentItems]
  );

  const toggleWishlist = useCallback((product: StoreProduct) => {
    wishlistChangedBeforeHydration.current = true;
    setItems((current) => {
      if (current.some((item) => item.id === product.id)) {
        return current.filter((item) => item.id !== product.id);
      }
      return [...current, product];
    });
  }, []);

  const removeWishlistItem = useCallback((productId: string) => {
    wishlistChangedBeforeHydration.current = true;
    setItems((current) => current.filter((item) => item.id !== productId));
  }, []);

  return (
    <WishlistContext.Provider
      value={{ items: currentItems, isWishlisted, toggleWishlist, removeWishlistItem }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider");
  return context;
}
