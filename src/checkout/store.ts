import { useSyncExternalStore } from "react";

export type Address = {
  name: string;
  phone: string;
  street: string;
  apt?: string;
  province: string;
  district: string;
  town: string;
  zip: string;
};

export type Item = {
  productId: string;
  title: string;
  image?: string;
  price: number;
  oldPrice?: number;
  qty: number;
  variant?: string;
};

type State = { items: Item[]; address: Address | null; paymentId: string | null };

let state: State = { items: [], address: null, paymentId: null };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useCheckout() {
  const s = useSyncExternalStore(subscribe, () => state, () => state);
  const shipping = 0;
  const total = s.items.reduce((sum, i) => sum + i.price * i.qty, 0) + shipping;
  return {
    ...s,
    shipping,
    total,
    setItems: (items: Item[]) => set({ items }),
    setAddress: (address: Address) => set({ address }),
    setPaymentId: (paymentId: string) => set({ paymentId }),
  };
}
