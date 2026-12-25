
import { Ionicons } from "@expo/vector-icons";

export type PaymentMethodId = "cod" | "bank" | "ewallet";

export type PayMethod = {
  id: PaymentMethodId;
  label: string;
  sub?: string;
  icon: keyof typeof Ionicons.glyphMap;
  available: boolean;
  badges?: boolean;
};

// Later: load this list from the Admin Dashboard (Base44)
export const PAYMENT_METHODS: PayMethod[] = [
  {
    id: "cod",
    label: "Cash on Delivery",
    sub: "Pay when you receive",
    icon: "cash-outline",
    available: true,
  },
  {
    id: "bank",
    label: "Bank Transfer",
    sub: "Upload the slip after paying",
    icon: "business-outline",
    available: false,
  },
  {
    id: "ewallet",
    label: "E-wallet (eZ Cash / mCash / FriMi)",
    icon: "phone-portrait-outline",
    available: false,
  },
];
