import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  ENTITY_NAMES,
  StoreProduct,
  getProductImage,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
} from "@/config/storefront";
import { getEntityClient } from "@/lib/base44";
import { useAuth } from "@/context/AuthContext";

export interface CartItemEntry {
  key: string;
  productId: string;
  name: string;
  price: number;
  originalPrice?: number | null;
  image?: string;
  variant?: string;
  storeName?: string;
  quantity: number;
  selected: boolean;
}

export interface ShippingAddressData {
  country: string;
  name: string;
  phone: string;
  street: string;
  apt?: string;
  province: string;
  district: string;
  area: string;
  zip: string;
  isDefault: boolean;
}

export interface PlaceOrderInput {
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
  };
  paymentMethod: string;
  promoCode?: string;
  shippingFee?: number;
}

interface CartContextValue {
  items: CartItemEntry[];
  selectedItems: CartItemEntry[];
  allSelected: boolean;
  itemCount: number;
  selectedCount: number;
  subtotal: number;
  savedAmount: number;
  shippingAddress: ShippingAddressData | null;
  setShippingAddress: (addr: ShippingAddressData) => void;
  addToCart: (product: StoreProduct, qty?: number, variant?: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  toggleSelect: (key: string) => void;
  toggleSelectAll: () => void;
  removeFromCart: (key: string) => void;
  removeSelected: () => void;
  clearCart: () => void;
  placeOrder: (
    input?: PlaceOrderInput
  ) => Promise<{ ok: boolean; message: string; orderId?: string }>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItemEntry[]>([]);
  const [shippingAddress, setShippingAddress] = useState<ShippingAddressData | null>(null);

  const addToCart = useCallback((product: StoreProduct, qty = 1, variant?: string) => {
    const key = variant ? `${product.id}::${variant}` : product.id;
    const orig = getProductOriginalPrice(product);
    const storeName =
      typeof product.store_name === "string" && product.store_name.trim().length > 0
        ? product.store_name.trim()
        : "KCD Official Store";
    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + qty, selected: true }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: getProductTitle(product),
          price: getProductPrice(product),
          originalPrice: orig,
          image: getProductImage(product),
          variant,
          storeName,
          quantity: qty,
          selected: true,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      return prev.map((item) => (item.key === key ? { ...item, quantity } : item));
    });
  }, []);

  const toggleSelect = useCallback((key: string) => {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, selected: !item.selected } : item))
    );
  }, []);

  const allSelected = useMemo(
    () => items.length > 0 && items.every((item) => item.selected),
    [items]
  );

  const toggleSelectAll = useCallback(() => {
    setItems((prev) => {
      const next = !prev.every((i) => i.selected);
      return prev.map((item) => ({ ...item, selected: next }));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const removeSelected = useCallback(() => {
    setItems((prev) => prev.filter((item) => !item.selected));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const selectedItems = useMemo(() => items.filter((item) => item.selected), [items]);

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );

  const savedAmount = useMemo(
    () =>
      selectedItems.reduce((sum, item) => {
        if (item.originalPrice && item.originalPrice > item.price) {
          return sum + (item.originalPrice - item.price) * item.quantity;
        }
        return sum;
      }, 0),
    [selectedItems]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const selectedCount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const placeOrder = useCallback(
    async (input?: PlaceOrderInput) => {
      const orderItems = selectedItems.length > 0 ? selectedItems : items;
      if (orderItems.length === 0) {
        return { ok: false, message: "Your cart is empty." };
      }
      if (!user) {
        return { ok: false, message: "Please sign in with Google before placing an order." };
      }

      const shippingFee = input?.shippingFee ?? 0;
      const total = Math.max(0, subtotal + shippingFee);

      try {
        const orderEntity = getEntityClient<{ id: string }>(ENTITY_NAMES.Order);
        const created = await orderEntity.create({
          user_email: user.email,
          user_id: user.id,
          status: "Seller to Pack",
          total,
          shipping_fee: shippingFee,
          payment_method: input?.paymentMethod ?? "Cash on Delivery",
          promo_code: input?.promoCode || undefined,
          shipping_address: input?.shippingAddress,
          items: orderItems.map((item) => ({
            product_id: item.productId,
            name: item.name,
            image: item.image,
            variant: item.variant,
            quantity: item.quantity,
            price: item.price,
          })),
        } as Partial<{ id: string }>);
        setItems((prev) => prev.filter((item) => !item.selected));
        return {
          ok: true,
          message: "Order placed successfully!",
          orderId: created?.id,
        };
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Order failed. Verify Order entity name and permissions in Base44.";
        return { ok: false, message };
      }
    },
    [items, selectedItems, subtotal, user]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        selectedItems,
        allSelected,
        itemCount,
        selectedCount,
        subtotal,
        savedAmount,
        shippingAddress,
        setShippingAddress,
        addToCart,
        updateQuantity,
        toggleSelect,
        toggleSelectAll,
        removeFromCart,
        removeSelected,
        clearCart,
        placeOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
