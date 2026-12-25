import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from "@/config/storefront";
import type { CartItemEntry } from "@/context/CartContext";

export interface SellerCartGroup {
  sellerName: string;
  items: CartItemEntry[];
  selectedCount: number;
  subtotal: number;
  shippingFee: number;
  allSelected: boolean;
}

export interface SubOrderPayload {
  seller_name: string;
  status: string;
  subtotal: number;
  shipping_fee: number;
  tracking_code: string;
  items: Array<{
    product_id: string;
    name: string;
    image?: string;
    variant?: string;
    quantity: number;
    price: number;
    free_shipping: boolean;
  }>;
}

export function groupCartItemsBySeller(items: CartItemEntry[]): SellerCartGroup[] {
  const bySeller = new Map<string, CartItemEntry[]>();
  for (const item of items) {
    const sellerName = (item.storeName || "KCD Official Store").trim() || "KCD Official Store";
    const existing = bySeller.get(sellerName);
    if (existing) {
      existing.push(item);
    } else {
      bySeller.set(sellerName, [item]);
    }
  }

  const groups: SellerCartGroup[] = [];
  for (const [sellerName, sellerItems] of bySeller.entries()) {
    const selected = sellerItems.filter((i) => i.selected);
    const subtotal = selected.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const nonFreeSubtotal = selected.reduce(
      (sum, i) => (i.freeShipping ? sum : sum + i.price * i.quantity),
      0
    );
    const shippingFee =
      selected.length === 0 || nonFreeSubtotal === 0 || nonFreeSubtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING_FEE;

    groups.push({
      sellerName,
      items: sellerItems,
      selectedCount: selected.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      shippingFee,
      allSelected: sellerItems.length > 0 && sellerItems.every((i) => i.selected),
    });
  }

  return groups;
}

export function buildSubOrders(selectedItems: CartItemEntry[]): SubOrderPayload[] {
  const groups = groupCartItemsBySeller(selectedItems);
  const stamp = Date.now().toString().slice(-6);
  return groups.map((group, idx) => ({
    seller_name: group.sellerName,
    status: "Seller Confirmation",
    subtotal: group.subtotal,
    shipping_fee: group.shippingFee,
    tracking_code: `KCD-${stamp}-${idx + 1}`,
    items: group.items.map((item) => ({
      product_id: item.productId,
      name: item.name,
      image: item.image,
      variant: item.variant,
      quantity: item.quantity,
      price: item.price,
      free_shipping: item.freeShipping === true,
    })),
  }));
}
