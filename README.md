# KCD Express Mobile (React Native / Expo)

Expo Router + TypeScript mobile storefront connected to Base44 App ID `6b1e8ef17876abdc843cf554` (`https://kcd-express.base44.app`).

## Screens Included
- `/` — `app/(tabs)/index.tsx` (Home & Featured Products)
- `/shop` — `app/(tabs)/shop.tsx` (Search, Category Filter, Catalog)
- `/cart` — `app/(tabs)/cart.tsx` (Cart management & Order submission)
- `/account` — `app/(tabs)/account.tsx` (Account session & Order history)
- Sign in and registration include email/password, Google, and Facebook options.

## Setup

Install the dependencies from this repository:
   ```powershell
   npm install
   ```

Check types and start Expo:
   ```powershell
   npm run typecheck
   npx expo start --clear
   ```

## Base44 configuration

- The Base44 app ID and web URL are configured in `src/config/storefront.ts`.
- The app expects the `Product` and `Order` entities by default. Change `ENTITY_NAMES` there if your Base44 app uses different names, and ensure the signed-in user has the required entity permissions.
- Enable Google and Facebook OAuth in the Base44 dashboard and configure the provider redirect URLs for web and the `kcdexpress://auth` app scheme. Provider setup and real OAuth callbacks must be verified in the Base44 dashboard; they cannot be confirmed by this repository's local checks.
- Preview catalog items are development-only and cannot be ordered. Production builds require a working Product catalog.
- Cart, wishlist, shipping address, and address-book data are stored on-device in account-scoped keys. Existing unscoped data migrates once to the account active on first use; browser/device storage is not a substitute for server-side access control.
