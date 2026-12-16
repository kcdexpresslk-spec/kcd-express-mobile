# KCD Express Mobile — Project Audit Report

## Summary

The project is an Expo/React Native storefront using Expo Router and Base44. The audit covered the customer-facing flows and the recent responsive UI, catalog, shipping, auth, and persistence changes. The fixes listed below are included in the repository; external provider configuration, live payment processing, and physical-device behavior still require separate verification.

## Fixes made

- **Catalog search and filters:** Shop search now matches categories as well as product names and descriptions. The Deals filter only includes actual discounts or products explicitly marked as deals.
- **Free shipping and checkout totals:** Shipping eligibility is retained with cart items and the same shipping calculation is used in cart and checkout. Free-shipping items no longer incorrectly trigger a shipping charge; the threshold applies to eligible non-free-shipping items.
- **Catalog demo data safety:** Preview products are now limited to development builds. A missing or unavailable production catalog shows an empty/error state rather than silently presenting demo products, and demo items cannot be submitted as orders.
- **Unverified storefront claims:** Removed hard-coded sales counters, expired deal timers, discount amounts, and default product sales/ratings. Product cards now show popularity and ratings only when the catalog provides usable values.
- **Account data separation:** Cart, saved address, address book, and wishlist storage use account-scoped keys. Legacy unscoped values are migrated once, and stale asynchronous loads are cancelled when the active account changes.
- **Address validation and copy:** Saved address data is validated before use, and the shipping-address page no longer makes an unsupported blanket claim that all information is encrypted.
- **Authentication copy:** The account page no longer describes the session as Google-only; login and registration provide Google and Facebook options.
- **Responsive UI:** Existing responsive catalog/product-card layouts, scrollable filters, home-feed layout, safe-area navigation, and product search suggestions were included in the review and preserved.

## Verification completed

- TypeScript check: `npm run typecheck`
- Web export: `npx expo export --platform web`
- Whitespace/error check: `git diff --check` and `git diff --cached --check`
- Browser smoke checks previously covered 24 routes at a 320px viewport, plus Shop filter/sort behavior at widths 320, 375, 430, 768, and 1440px.
- Focused browser checks previously verified category search and free-shipping totals for free-only and mixed carts.
- Final exported-web smoke at 320px confirmed Home and Shop have no horizontal overflow and the Price: Low sort chip remains visible. The exported app showed an empty-catalog state when no products were available, rather than a demo catalog.

Browser/export checks validate the web runtime, not native rendering on physical iOS or Android devices. The final typecheck and web export passed after the persistence, catalog, and product-card changes.

## Known issues and external dependencies

- **OAuth:** Google and Facebook provider buttons are present, but provider enablement, allowed callback URLs, and real provider sign-in must be configured and tested in the Base44 dashboard.
- **Payments:** Checkout currently submits an order with the selected payment method; a live payment processor is not verified by this project audit.
- **Backend enforcement:** Client-side validation is not a substitute for server-side authorization, price/stock verification, and duplicate-order protection in Base44. Confirm those rules before accepting real orders.
- **Shipping configuration:** The standard shipping charge and free-shipping threshold are prototype storefront values. Confirm them against the actual delivery policy before launch.
- **Legal content:** Terms and privacy pages are drafts and require review for the business and applicable Sri Lankan law.
- **Native verification:** Safe-area, system-navigation overlap, and OAuth callback behavior must still be checked on representative real Android and iOS devices.
- **Dependency advisory:** `npm audit` reported three moderate advisories through Expo's `@expo/fingerprint` → `minimatch` dependency chain. The suggested automatic resolution would downgrade Expo across a major version; no risky automatic downgrade was applied.

## Release checklist

1. Enable and test Google/Facebook OAuth and callback URLs in Base44.
2. Verify Product and Order entity schemas, permissions, server-side price/stock checks, and order idempotency.
3. Configure and test the actual shipping policy and payment provider.
4. Review the legal drafts.
5. Test Android and iOS builds on physical devices, including bottom navigation and short-screen checkout.
6. Re-run the typecheck, web export, and diff checks on the final commit.
