import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { StoreProduct } from "@/config/storefront";
import {
  getPlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";

const WISHLIST_STORAGE_KEY = "kcd_express_wishlist";

interface WishlistContextValue {
  items: StoreProduct[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: StoreProduct) => void;
  removeWishlistItem: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<StoreProduct[]>([]);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    let active = true;
    void getPlatformStorageItem(WISHLIST_STORAGE_KEY).then((saved) => {
      if (!active || !saved) return;
      try {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter((item): item is StoreProduct =>
            typeof item === "object" && item !== null && typeof (item as StoreProduct).id === "string"
          ));
        }
      } catch (error) {
        console.error("[Wishlist storage] Could not parse saved wishlist.", error);
      }
    }).finally(() => {
      if (active) setStorageReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    void setPlatformStorageItem(WISHLIST_STORAGE_KEY, JSON.stringify(items)).catch((error) => {
      console.error("[Wishlist storage] Could not save wishlist.", error);
    });
  }, [items, storageReady]);

  const isWishlisted = useCallback(
    (productId: string) => items.some((item) => item.id === productId),
    [items]
  );

  const toggleWishlist = useCallback((product: StoreProduct) => {
    setItems((current) => {
      if (current.some((item) => item.id === product.id)) {
        return current.filter((item) => item.id !== product.id);
      }
      return [...current, product];
    });
  }, []);

  const removeWishlistItem = useCallback((productId: string) => {
    setItems((current) => current.filter((item) => item.id !== productId));
  }, []);

  return (
    <WishlistContext.Provider value={{ items, isWishlisted, toggleWishlist, removeWishlistItem }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider");
  return context;
}
