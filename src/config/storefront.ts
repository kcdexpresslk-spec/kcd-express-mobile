export const BASE44_APP_ID = "6b1e8ef17876abdc843cf554";
export const BASE44_WEB_URL = "https://kcd-express-mobile.base44.app";
export const BASE44_SERVER_URL = "https://base44.app";
export const FREE_SHIPPING_THRESHOLD = 3780;
export const STANDARD_SHIPPING_FEE = 373.84;

/**
 * Update these entity names if your Base44 app uses different schema names.
 */
export const ENTITY_NAMES = {
  Product: "Product",
  CartItem: "CartItem",
  Order: "Order",
} as const;

export const PRODUCT_ENTITY_CANDIDATES = [
  "Product",
  "Products",
  "Item",
  "Items",
  "Catalog",
] as const;

export interface StoreProductVariant {
  id?: string;
  label: string;
  image?: string;
  price?: number;
}

export interface StoreProduct {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  price?: number;
  original_price?: number;
  compare_at_price?: number;
  discount_percent?: number;
  image_url?: string;
  image?: string;
  images?: string[];
  category?: string;
  store_name?: string;
  rating?: number;
  sold_count?: number | string;
  review_count?: number;
  is_choice?: boolean;
  is_super_deal?: boolean;
  free_shipping?: boolean;
  shipping_fee?: number;
  in_stock?: boolean;
  stock?: number;
  spec_badge?: string;
  variants?: StoreProductVariant[];
  specs?: Record<string, string>;
  [key: string]: unknown;
}

export interface StoreOrder {
  id: string;
  created_date?: string;
  status?: string;
  total?: number;
  total_amount?: number;
  shipping_address?: {
    name?: string;
    phone?: string;
    address?: string;
  };
  payment_method?: string;
  items?: Array<{
    product_id: string;
    name: string;
    quantity: number;
    price: number;
    image?: string;
    variant?: string;
  }>;
  [key: string]: unknown;
}

export function getProductTitle(product: StoreProduct): string {
  return String(product.name || product.title || "Untitled Product");
}

export function matchesProductSearch(product: StoreProduct, query: string): boolean {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;

  return [
    getProductTitle(product),
    String(product.category ?? ""),
    String(product.description ?? ""),
  ].some((value) => value.toLowerCase().includes(normalizedQuery));
}

export function getProductSearchSuggestions(
  products: StoreProduct[],
  query: string,
  limit = 5
): StoreProduct[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  return products
    .map((product, index) => {
      const title = getProductTitle(product).toLowerCase();
      const rank = title.startsWith(normalizedQuery) ? 0 : title.includes(normalizedQuery) ? 1 : 2;
      return { product, index, rank, matches: matchesProductSearch(product, normalizedQuery) };
    })
    .filter((entry) => entry.matches)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, Math.max(0, Math.floor(limit)))
    .map((entry) => entry.product);
}

export function getProductPrice(product: StoreProduct): number {
  const value = Number(product.price ?? 0);
  return Number.isFinite(value) ? value : 0;
}

export function getProductOriginalPrice(product: StoreProduct): number | null {
  const raw = product.original_price ?? product.compare_at_price;
  const val = Number(raw);
  const price = getProductPrice(product);
  if (Number.isFinite(val) && val > price) {
    return val;
  }
  return null;
}

export function getProductDiscountPercent(product: StoreProduct): number | null {
  if (typeof product.discount_percent === "number" && product.discount_percent > 0) {
    return Math.round(product.discount_percent);
  }
  const orig = getProductOriginalPrice(product);
  const price = getProductPrice(product);
  if (orig && orig > price && price > 0) {
    return Math.round(((orig - price) / orig) * 100);
  }
  return null;
}

export function isProductOnDeal(product: StoreProduct): boolean {
  return product.is_super_deal === true || getProductDiscountPercent(product) !== null;
}

export function getProductImage(product: StoreProduct): string | undefined {
  if (Array.isArray(product.images) && typeof product.images[0] === "string" && product.images[0]) {
    return product.images[0];
  }
  const url = product.image_url || product.image;
  return typeof url === "string" && url.length > 0 ? url : undefined;
}

export function hasFreeShipping(product: StoreProduct): boolean {
  if (typeof product.free_shipping === "boolean") {
    return product.free_shipping;
  }
  return typeof product.shipping_fee === "number" && product.shipping_fee === 0;
}

export function getProductImages(product: StoreProduct): string[] {
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images.filter((img): img is string => typeof img === "string" && img.length > 0);
  }
  const single = getProductImage(product);
  return single ? [single] : [];
}

export function formatLkr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `Rs.${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Fallback showcase catalog used only when the Base44 backend returns 0 items
 * or entity permissions/names haven't been configured yet, so every UI screen
 * remains inspectable and testable.
 */
export const PREVIEW_PRODUCTS: StoreProduct[] = [
  {
    id: "preview-1",
    name: "USB / Type-C 3-in-1 SD & TF Card Reader Adapter",
    category: "Electronics",
    store_name: "KCD Official Store",
    price: 745.06,
    original_price: 1027.11,
    discount_percent: 27,
    rating: 4.7,
    review_count: 184,
    sold_count: "2,000+",
    is_choice: true,
    is_super_deal: true,
    free_shipping: true,
    spec_badge: "USB 3.0",
    image_url: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=600&q=80",
    variants: [{ label: "White Type-C" }, { label: "Black Type-C" }],
    specs: { Interface: "USB 3.0 / Type-C", Compatibility: "Windows, macOS, Android" },
  },
  {
    id: "preview-2",
    name: "Dual Mode Wireless Bluetooth 5.0 + 2.4G Silent Mouse",
    category: "Electronics",
    store_name: "KCD Official Store",
    price: 1939.2,
    original_price: 2450.0,
    discount_percent: 21,
    rating: 4.8,
    review_count: 96,
    sold_count: "1,000+",
    is_choice: true,
    is_super_deal: true,
    free_shipping: true,
    spec_badge: "4000 DPI",
    image_url: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80",
    variants: [{ label: "Matte Black" }, { label: "Silver Grey" }],
    specs: { DPI: "800-4000", Connection: "Bluetooth 5.0 + 2.4GHz" },
  },
  {
    id: "preview-3",
    name: "Lenovo Wireless Earbuds Stereo Subwoofer In-Ear",
    category: "Cell Phones & Accessories",
    store_name: "KCD Audio Store",
    price: 2928.54,
    original_price: 6973.36,
    discount_percent: 58,
    rating: 4.6,
    review_count: 330,
    sold_count: "10K+",
    is_choice: true,
    is_super_deal: true,
    free_shipping: true,
    spec_badge: "BT 5.3",
    image_url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80",
    variants: [{ label: "Pearl White" }, { label: "Midnight Black" }],
    specs: { Battery: "24h with case", Charging: "USB-C Fast Charge" },
  },
  {
    id: "preview-4",
    name: "Universal Portable Aluminum Laptop Cooling Stand",
    category: "Office & School Supplies",
    store_name: "KCD Official Store",
    price: 2582.88,
    original_price: 3490.0,
    discount_percent: 26,
    rating: 4.5,
    review_count: 64,
    sold_count: "342",
    is_choice: true,
    free_shipping: false,
    spec_badge: "Alloy Stand",
    image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80",
    variants: [{ label: "Silver" }, { label: "Space Grey" }],
    specs: { Material: "Aluminum Alloy", Support: "11-17 inch laptops" },
  },
  {
    id: "preview-5",
    name: "Rechargeable Magnetic LED Desk Reading Lamp",
    category: "Home Supply",
    store_name: "KCD Home Living",
    price: 2886.94,
    original_price: 3205.95,
    discount_percent: 10,
    rating: 4.8,
    review_count: 20,
    sold_count: "67",
    is_choice: true,
    is_super_deal: true,
    free_shipping: true,
    spec_badge: "3 Modes",
    image_url: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80",
    variants: [{ label: "Warm/Cool 3-Color" }, { label: "Remote Edition" }],
    specs: { Certification: "CE, RoHS", Mounting: "Magnetic Base" },
  },
  {
    id: "preview-6",
    name: "Men Breathable Mesh Cushion Running Sneakers",
    category: "Automotive",
    store_name: "KCD Sport Hub",
    price: 2482.26,
    original_price: 5396.0,
    discount_percent: 54,
    rating: 4.4,
    review_count: 142,
    sold_count: "2K+",
    is_choice: true,
    is_super_deal: true,
    free_shipping: true,
    spec_badge: "Ultra Light",
    image_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
    variants: [{ label: "Mint / Orange" }, { label: "All Black" }],
    specs: { Upper: "Breathable Mesh", Sole: "Shock Absorbing EVA" },
  },
];
