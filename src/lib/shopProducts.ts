import { STANDARD_SHIPPING_FEE } from "@/config/storefront";
import { fetchStoreProductById } from "@/lib/base44";

export type ShopVariant = {
  id: string;
  label: string;
  price: number;
  oldPrice?: number;
  stock?: number;
  image?: string;
};

export type ShopReview = { id: string; user: string; rating: number; date: string; variant?: string; text: string };

export type ShopProduct = {
  id: string;
  title: string;
  images: string[];
  price: number;
  oldPrice?: number;
  rating: number;
  sold: number;
  reviewCount: number;
  shippingFee: number;
  freeShipping: boolean;
  delivery: string;
  description: string;
  storeName: string;
  tags: string[];
  variantLabel?: string;
  variants: ShopVariant[];
  stock?: number;
  maxPerOrder: number;
  available: boolean;
  specs: { label: string; value: string }[];
  reviews: ShopReview[];
};

const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function parseSold(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return 0;
  const cleaned = value.trim().toLowerCase().replace(/,/g, "");
  const thousands = cleaned.match(/^(\d+(?:\.\d+)?)\s*k\+?$/);
  if (thousands) return Math.round(Number(thousands[1]) * 1000);
  const parsed = Number(cleaned.replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function readStock(value: unknown, inStock: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, value);
  if (inStock === false) return 0;
  return undefined;
}

function readSpecs(raw: unknown): { label: string; value: string }[] {
  if (Array.isArray(raw)) {
    return raw.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const row = item as Record<string, unknown>;
      const label = text(row.label);
      const value = text(row.value);
      return label && value ? [{ label, value }] : [];
    });
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>).flatMap(([label, value]) => {
      const printed = text(value) ?? (typeof value === "number" ? String(value) : undefined);
      return printed ? [{ label, value: printed }] : [];
    });
  }
  return [];
}

function readReviews(raw: unknown): ShopReview[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const body = text(row.text) ?? text(row.comment);
    if (!body) return [];
    return [{
      id: String(row.id ?? index),
      user: text(row.user) ?? text(row.user_name) ?? "Shopper",
      rating: num(row.rating),
      date: text(row.date) ?? text(row.created_date) ?? "",
      variant: text(row.variant),
      text: body,
    }];
  });
}

export function normalizeProduct(r: Record<string, unknown>): ShopProduct {
  const imageList = Array.isArray(r.images)
    ? r.images.filter((image): image is string => typeof image === "string" && image.length > 0)
    : [];
  const singles = [text(r.image), text(r.image_url)].filter((image): image is string => Boolean(image));
  const images = imageList.length > 0 ? imageList : singles;
  const price = num(r.price);
  const oldRaw = num(r.oldPrice || r.original_price || r.compare_at_price);
  const oldPrice = oldRaw > price ? oldRaw : undefined;
  const freeShipping = typeof r.free_shipping === "boolean"
    ? r.free_shipping
    : typeof r.free_shipping_eligible === "boolean"
      ? r.free_shipping_eligible
      : typeof r.shipping_fee === "number" && r.shipping_fee === 0;
  const variants: ShopVariant[] = Array.isArray(r.variants)
    ? r.variants.map((entry, index) => {
        const variant = (entry ?? {}) as Record<string, unknown>;
        const variantPrice = num(variant.price, price);
        const variantOld = num(variant.oldPrice || variant.original_price);
        return {
          id: String(variant.id ?? index),
          label: text(variant.label) ?? `Option ${index + 1}`,
          price: variantPrice,
          oldPrice: variantOld > variantPrice ? variantOld : undefined,
          stock: readStock(variant.stock, variant.in_stock),
          image: text(variant.image),
        };
      })
    : [];
  const tags = Array.isArray(r.tags) ? r.tags.filter((tag): tag is string => typeof tag === "string") : [];
  if (r.is_choice === true && !tags.includes("Choice")) tags.push("Choice");
  if (r.is_super_deal === true && !tags.includes("SuperDeals")) tags.push("SuperDeals");
  if (oldPrice && !tags.includes("Sale")) tags.push("Sale");
  const reviews = readReviews(Array.isArray(r.reviews) ? r.reviews : r.review_items);
  const status = text(r.status) ?? "Active";

  return {
    id: String(r.id),
    title: text(r.name) ?? text(r.title) ?? "Untitled product",
    images,
    price,
    oldPrice,
    rating: num(r.rating),
    sold: parseSold(r.sold ?? r.sold_count),
    reviewCount: typeof r.review_count === "number"
      ? r.review_count
      : typeof r.reviews === "number"
        ? r.reviews
        : reviews.length,
    shippingFee: freeShipping ? 0 : num(r.shipping_fee, STANDARD_SHIPPING_FEE),
    freeShipping,
    delivery: text(r.delivery) ?? "3 - 7 days",
    description: text(r.description) ?? "",
    storeName: text(r.store_name) ?? text(r.store) ?? "KCD Express",
    tags,
    variantLabel: text(r.variantLabel),
    variants,
    stock: readStock(r.stock, r.in_stock),
    maxPerOrder: Math.max(1, num(r.max_per_order, 5)),
    available: status === "Active" && r.active !== false && r.in_stock !== false,
    specs: readSpecs(r.specs),
    reviews,
  };
}

export async function getShopProduct(id: string): Promise<ShopProduct> {
  const record = await fetchStoreProductById(id);
  if (!record) throw new Error("Product not found");
  return normalizeProduct(record as unknown as Record<string, unknown>);
}
