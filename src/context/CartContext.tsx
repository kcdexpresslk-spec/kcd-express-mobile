import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FREE_SHIPPING_THRESHOLD,
  PREVIEW_PRODUCTS,
  STANDARD_SHIPPING_FEE,
  ENTITY_NAMES,
  StoreProduct,
  getProductImage,
  getProductOriginalPrice,
  getProductPrice,
  getProductTitle,
  hasFreeShipping,
} from "@/config/storefront";
import { getEntityClient } from "@/lib/base44";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  removePlatformStorageItem,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { useAuth } from "@/context/AuthContext";
import {
  SellerCartGroup,
  buildSubOrders,
  groupCartItemsBySeller,
} from "@/lib/multiSellerCart";

const CART_STORAGE_KEY = "kcd_express_cart";
const SHIPPING_ADDRESS_STORAGE_KEY = "kcd_express_shipping_address";

export interface CartItemEntry {
  key: string;
  productId: string;
  name: string;
  price: number;
  originalPrice?: number | null;
  image?: string;
  variant?: string;
  storeName?: string;
  freeShipping?: boolean;
  quantity: number;
  selected: boolean;
  stock?: number;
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
  shippingFee?: number;
}

interface CartContextValue {
  items: CartItemEntry[];
  sellerGroups: SellerCartGroup[];
  selectedItems: CartItemEntry[];
  allSelected: boolean;
  itemCount: number;
  selectedCount: number;
  subtotal: number;
  savedAmount: number;
  shippingFee: number;
  remainingForFreeShipping: number;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCartItemEntry(value: unknown): value is CartItemEntry {
  if (!isRecord(value)) return false;
  return (
    typeof value.key === "string" &&
    typeof value.productId === "string" &&
    typeof value.name === "string" &&
    typeof value.price === "number" &&
    Number.isFinite(value.price) &&
    typeof value.quantity === "number" &&
    Number.isFinite(value.quantity) &&
    value.quantity > 0 &&
    typeof value.selected === "boolean" &&
    (value.freeShipping === undefined || typeof value.freeShipping === "boolean")
  );
}

function isShippingAddressData(value: unknown): value is ShippingAddressData {
  if (!isRecord(value)) return false;
  return (
    typeof value.country === "string" &&
    typeof value.name === "string" &&
    typeof value.phone === "string" &&
    typeof value.street === "string" &&
    typeof value.province === "string" &&
    typeof value.district === "string" &&
    typeof value.area === "string" &&
    typeof value.zip === "string" &&
    typeof value.isDefault === "boolean"
  );
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItemEntry[]>([]);
  const [shippingAddress, setShippingAddress] = useState<ShippingAddressData | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const storageQueue = useRef<Promise<void>>(Promise.resolve());
  const cartChangedBeforeHydration = useRef(false);
  const addressChangedBeforeHydration = useRef(false);
  const hydratedStorageKey = useRef<string | null>(null);
  const cartStorageKey = getUserScopedStorageKey(CART_STORAGE_KEY, user?.id);
  const addressStorageKey = getUserScopedStorageKey(SHIPPING_ADDRESS_STORAGE_KEY, user?.id);

  const updateShippingAddress = useCallback((address: ShippingAddressData) => {
    addressChangedBeforeHydration.current = true;
    setShippingAddress(address);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let active = true;

    const hydrate = async () => {
      setStorageReady(false);
      cartChangedBeforeHydration.current = false;
      addressChangedBeforeHydration.current = false;
      setItems([]);
      setShippingAddress(null);
      try {
        let [savedItems, savedAddress] = await Promise.all([
          AsyncStorage.getItem(cartStorageKey),
          getPlatformStorageItem(addressStorageKey),
        ]);
        if (!active) return;
        if (!savedItems) {
          savedItems = await AsyncStorage.getItem(CART_STORAGE_KEY);
          if (!active) return;
          if (savedItems) {
            await AsyncStorage.setItem(cartStorageKey, savedItems);
            await AsyncStorage.removeItem(CART_STORAGE_KEY);
          }
        }
        if (!savedAddress) {
          savedAddress = await getPlatformStorageItem(SHIPPING_ADDRESS_STORAGE_KEY);
          if (!active) return;
          if (savedAddress) {
            await setPlatformStorageItem(addressStorageKey, savedAddress);
            await removePlatformStorageItem(SHIPPING_ADDRESS_STORAGE_KEY);
          }
        }
        if (!active) return;

        if (savedItems) {
          try {
            const parsed: unknown = JSON.parse(savedItems);
            if (Array.isArray(parsed)) {
              const validItems = parsed
                .filter(isCartItemEntry)
                .map((item) => ({ ...item, freeShipping: item.freeShipping === true }));
              if (validItems.length !== parsed.length) {
                console.warn("[Cart storage] Ignored invalid saved cart entries.");
              }
              if (!cartChangedBeforeHydration.current) setItems(validItems);
            } else {
              console.warn("[Cart storage] Saved cart data was not an array.");
            }
          } catch (error) {
            console.error("[Cart storage] Could not parse saved cart data.", error);
          }
        }

        if (savedAddress) {
          try {
            const parsed: unknown = JSON.parse(savedAddress);
            if (isShippingAddressData(parsed)) {
              if (!addressChangedBeforeHydration.current) setShippingAddress(parsed);
            } else {
              console.warn("[Address storage] Ignored invalid saved address data.");
            }
          } catch (error) {
            console.error("[Address storage] Could not parse saved address data.", error);
          }
        }
        hydratedStorageKey.current = cartStorageKey;
      } catch (error) {
        console.error("[Cart storage] Could not load saved cart or address.", error);
      } finally {
        if (active) setStorageReady(true);
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, [authLoading, cartStorageKey, addressStorageKey]);

  useEffect(() => {
    if (
      !storageReady ||
      authLoading ||
      hydratedStorageKey.current !== cartStorageKey
    ) return;
    const savedItems = JSON.stringify(items);
    const savedAddress = shippingAddress ? JSON.stringify(shippingAddress) : null;

    storageQueue.current = storageQueue.current
      .then(async () => {
        await AsyncStorage.setItem(cartStorageKey, savedItems);
        if (savedAddress) {
          await setPlatformStorageItem(addressStorageKey, savedAddress);
        } else {
          await removePlatformStorageItem(addressStorageKey);
        }
      })
      .catch((error: unknown) => {
        console.error("[Cart storage] Could not save cart or address.", error);
      });
  }, [items, shippingAddress, storageReady, authLoading, cartStorageKey, addressStorageKey]);

  const addToCart = useCallback((product: StoreProduct, qty = 1, variant?: string) => {
    cartChangedBeforeHydration.current = true;
    const key = variant ? `${product.id}::${variant}` : product.id;
    const orig = getProductOriginalPrice(product);
    const stock = typeof product.stock === "number" ? product.stock : undefined;
    const requestedQuantity = stock === undefined ? Math.max(1, qty) : Math.max(1, Math.min(qty, stock));
    const storeName =
      typeof product.store_name === "string" && product.store_name.trim().length > 0
        ? product.store_name.trim()
        : "KCD Official Store";
    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity:
                  stock === undefined
                    ? item.quantity + requestedQuantity
                    : Math.min(stock, item.quantity + requestedQuantity),
                selected: true,
              }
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
          freeShipping: hasFreeShipping(product),
          quantity: requestedQuantity,
          selected: true,
          stock,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    cartChangedBeforeHydration.current = true;
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      return prev.map((item) =>
        item.key === key
          ? {
              ...item,
              quantity:
                typeof item.stock === "number"
                  ? Math.max(1, Math.min(quantity, item.stock))
                  : quantity,
            }
          : item
      );
    });
  }, []);

  const toggleSelect = useCallback((key: string) => {
    cartChangedBeforeHydration.current = true;
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, selected: !item.selected } : item))
    );
  }, []);

  const currentItems = hydratedStorageKey.current === cartStorageKey ? items : [];
  const currentShippingAddress =
    hydratedStorageKey.current === cartStorageKey ? shippingAddress : null;
  const allSelected = useMemo(
    () => currentItems.length > 0 && currentItems.every((item) => item.selected),
    [currentItems]
  );

  const toggleSelectAll = useCallback(() => {
    cartChangedBeforeHydration.current = true;
    setItems((prev) => {
      const next = !prev.every((i) => i.selected);
      return prev.map((item) => ({ ...item, selected: next }));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    cartChangedBeforeHydration.current = true;
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const removeSelected = useCallback(() => {
    cartChangedBeforeHydration.current = true;
    setItems((prev) => prev.filter((item) => !item.selected));
  }, []);

  const clearCart = useCallback(() => {
    cartChangedBeforeHydration.current = true;
    setItems([]);
  }, []);

  const selectedItems = useMemo(
    () => currentItems.filter((item) => item.selected),
    [currentItems]
  );

  const sellerGroups = useMemo(
    () => groupCartItemsBySeller(currentItems),
    [currentItems]
  );

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );

  const nonFreeShippingSubtotal = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) =>
          item.freeShipping ? sum : sum + item.price * item.quantity,
        0
      ),
    [selectedItems]
  );

  const remainingForFreeShipping = useMemo(() => {
    if (selectedItems.length === 0) return FREE_SHIPPING_THRESHOLD;
    if (nonFreeShippingSubtotal === 0) return 0;
    return Math.max(0, FREE_SHIPPING_THRESHOLD - nonFreeShippingSubtotal);
  }, [selectedItems.length, nonFreeShippingSubtotal]);

  const shippingFee = remainingForFreeShipping === 0 ? 0 : STANDARD_SHIPPING_FEE;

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
    () => currentItems.reduce((sum, item) => sum + item.quantity, 0),
    [currentItems]
  );

  const selectedCount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const placeOrder = useCallback(
    async (input?: PlaceOrderInput) => {
      const orderItems = selectedItems;
      if (orderItems.length === 0) {
        return { ok: false, message: "Select at least one item before placing an order." };
      }
      if (!user) {
        return { ok: false, message: "Please sign in before placing an order." };
      }
      if (orderItems.some((item) => PREVIEW_PRODUCTS.some((product) => product.id === item.productId))) {
        return { ok: false, message: "Demo products cannot be ordered." };
      }

      const orderShippingFee = input?.shippingFee ?? shippingFee;
      const orderSubtotal = orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const total = Math.max(0, orderSubtotal + orderShippingFee);

      try {
        const orderEntity = getEntityClient<{ id: string }>(ENTITY_NAMES.Order);
        const subOrders = buildSubOrders(orderItems);
        const created = await orderEntity.create({
          user_email: user.email,
          user_id: user.id,
          status: "Seller Confirmation",
          total,
          shipping_fee: orderShippingFee,
          payment_method: input?.paymentMethod ?? "Cash on Delivery",
          shipping_address: input?.shippingAddress,
          sub_orders: subOrders,
          items: orderItems.map((item) => ({
            product_id: item.productId,
            name: item.name,
            image: item.image,
            variant: item.variant,
            quantity: item.quantity,
            price: item.price,
            store_name: item.storeName || "KCD Official Store",
            free_shipping: item.freeShipping === true,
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
    [selectedItems, shippingFee, user]
  );

  return (
    <CartContext.Provider
      value={{
        items: currentItems,
        sellerGroups,
        selectedItems,
        allSelected,
        itemCount,
        selectedCount,
        subtotal,
        savedAmount,
        shippingFee,
        remainingForFreeShipping,
        shippingAddress: currentShippingAddress,
        setShippingAddress: updateShippingAddress,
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
