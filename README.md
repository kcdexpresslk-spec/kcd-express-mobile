# KCD Express Mobile (React Native / Expo)

Expo Router + TypeScript mobile storefront connected to Base44 App ID `6b1e8ef17876abdc843cf554` (`https://kcd-express.base44.app`).

## Screens Included
- `/` — `app/(tabs)/index.tsx` (Home & Featured Products)
- `/shop` — `app/(tabs)/shop.tsx` (Search, Category Filter, Catalog)
- `/cart` — `app/(tabs)/cart.tsx` (Cart management & Order submission)
- `/account` — `app/(tabs)/account.tsx` (Google Login session & Order history)

## Setup Commands (Run inside this folder)

1. Install Expo & React Native dependencies and the Base44 SDK:
   ```powershell
   npm install expo
   npx expo install expo-router react react-dom react-native react-native-web react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar expo-web-browser expo-secure-store @expo/vector-icons
   npm install @base44/sdk
   ```

2. (Recommended) Verify your Base44 entities & OAuth settings:
   - Update `ENTITY_NAMES` and field accessors in `src/config/storefront.ts` if your Base44 app uses different entity/column names (defaulted to `Product`, `CartItem`, `Order`).
   - Verify the Google OAuth URL / redirect flow in `src/context/AuthContext.tsx` against your installed `@base44/sdk` (`loginWithProvider`) and your Base44 app's auth settings (`kcdexpress://auth`).

3. Start the mobile app:
   ```powershell
   npx expo start
   ```
   Scan the QR code with **Expo Go** on Android/iOS, or press `a` for Android emulator.
