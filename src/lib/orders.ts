import type { Address, Item } from "@/checkout/store";

// TODO: connect to the Base44 Order entity. For now this only pretends to save.
export async function createOrder(p: {
  items: Item[];
  address: Address;
  total: number;
  paymentMethod: string;
}): Promise<{ id: string }> {
  await new Promise((r) => setTimeout(r, 600));
  return { id: String(Date.now()).slice(-6) };
}
