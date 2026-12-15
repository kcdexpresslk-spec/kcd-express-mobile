export const PAYMENT_METHODS = [
  {
    id: "Credit/Debit Card",
    label: "Credit/Debit Card",
    icon: "card-outline",
    badges: true,
    available: false,
  },
  {
    id: "PayPal",
    label: "PayPal",
    icon: "logo-paypal",
    badges: false,
    available: false,
  },
  {
    id: "Apple Pay",
    label: "Apple Pay",
    icon: "logo-apple",
    badges: false,
    available: false,
  },
  {
    id: "Cash on Delivery",
    label: "Cash on Delivery",
    icon: "cash-outline",
    badges: false,
    available: true,
  },
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];
