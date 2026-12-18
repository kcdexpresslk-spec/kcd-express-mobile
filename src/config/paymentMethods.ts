import { Ionicons } from "@expo/vector-icons";

export type PayMethod = {
  id: string;
  label: string;
  sub?: string;
  icon: keyof typeof Ionicons.glyphMap;
};

// Later: load this list from the Admin Dashboard (Base44)
export const PAYMENT_METHODS: PayMethod[] = [
  { id: "cod", label: "Cash on delivery", sub: "Pay when you receive", icon: "cash-outline" },
  { id: "bank", label: "Bank transfer", sub: "Upload the slip after paying", icon: "business-outline" },
  { id: "ewallet", label: "E-wallet (eZ Cash / mCash / FriMi)", icon: "phone-portrait-outline" },
];
