# Barcode Compare

A polished, deterministic React Native mobile app built with Expo (managed workflow) and TypeScript to scan product barcodes, verify against personal calorie goals and allergen restrictions, and rank products side by side to surface the **Best fit**.

---

## Features

- **User Authentication**:
  - Sign Up (full name, email, password, confirm password) and Log In backed by Node.js, Express, MongoDB/Mongoose, `bcrypt`, and JWT.
  - Encrypted token persistence via `expo-secure-store` (iOS Keychain / Android Keystore) with automatic session restoration (`GET /api/auth/me`) and protected routes.
  - Log out option on the Dashboard clearing the stored token and active session.
- **Smarter Nutrition & Ingredient Analysis**:
  - **Macro Goals**: Optional secondary goals (`Maximize protein`, `Minimize sugar`, `Minimize salt`) weighted alongside calorie proximity.
  - **Dietary Preferences**: Filter by `Vegan`, `Vegetarian`, `Halal`, `Kosher`, and `Palm-oil free` using Open Food Facts `labels_tags` and `ingredients_analysis_tags`.
  - **Expandable Ingredients & NOVA**: Tap any `ResultCard` to view the full ingredient breakdown with matched allergen triggers highlighted, plus `NOVA 4 · Ultra-processed` warnings and additives.
- **Open Food Facts API**: Uses Open Food Facts v2 API with 10s timeout, cached in `AsyncStorage` under `product:{barcode}`.
- **Robust Barcode Scanning**:
  - `CameraView` with restricted symbology (`ean13`, `ean8`, `upc_a`, `upc_e`).
  - Scan lock with 1.5s debounce and in-flight request deduplication.
  - Haptic feedback on successful new product addition.
  - Manual barcode entry modal for damaged barcodes or testing in simulators.
  - Torch toggle for real-world lighting.
- **Allergen & Safety Logic**:
  - 9 major allergen chips (Milk, Eggs, Peanuts, Tree nuts, Gluten, Soy, Fish, Shellfish, Sesame) + custom allergen text input.
  - Verdicts: `safe`, `caution` (traces or missing allergen data), and `blocked` (allergen match).
  - Products with missing allergen data (`allergenDataKnown === false`) are **never** shown as safe.
- **Smart Calorie Basis**:
  - Automatically defaults to `serving` if every product has serving calorie data, otherwise `100g`.
  - Manual segmented toggle between "Per serving" and "Per 100g".
- **User-Specific History & Dashboard**:
  - Saved comparisons and dashboard statistics (`Products Scanned`, `Saved Compares`, `Safe Results`, `Allergen Flags`) are stored in MongoDB (`ScanHistory` linked by `userId`) and served exclusively per authenticated user via `GET /api/dashboard` and `/api/history`.
  - Switching accounts or logging out clears in-memory history and loads only the signed-in user's records.
  - Note: Legacy unowned sessions stored locally in `AsyncStorage` prior to authentication are never assigned to an arbitrary user and are ignored once signed in.
- **Fluid UI & Animations**:
  - Smooth screen transitions with `react-native-reanimated`.
  - Minimalistic, clean typography and spacing based on a single unified theme file.
  - Light and Dark mode support.

---

## Tech Stack

- **Framework**: Expo (SDK 58, managed workflow)
- **Navigation**: Expo Router (v58, file-based routing)
- **Language**: TypeScript (strict mode)
- **State Management**: Zustand
- **Persistence**: `@react-native-async-storage/async-storage`
- **Camera & Scanning**: `expo-camera` (`CameraView`)
- **Haptics**: `expo-haptics`
- **Animations**: `react-native-reanimated` (v4, with `useReducedMotion` support)
- **Testing**: Jest + `jest-expo`

---

## Architecture & Project Structure

```text
app/
  _layout.tsx             # Root stack navigator with modal presentation
  (tabs)/
    _layout.tsx           # Bottom tab bar with custom elevated center (+) button
    index.tsx             # Dashboard: Start card + last 3 sessions
    history.tsx           # History: List of all saved comparison sessions
    compare-placeholder.tsx
  compare.tsx             # Compare session modal (Setup -> Scan -> Results)
  history/
    [id].tsx              # Read-only saved comparison results view
src/
  components/
    Badge.tsx             # Allergen verdict, Nutri-Score, and Best fit badges
    Button.tsx            # Styled pressable button with scale animation
    Chip.tsx              # Selectable allergen chip with press animation
    EmptyState.tsx        # Dashboard and History empty states
    ProductRow.tsx        # Scanned product row with remove action & thumbnail
    ResultCard.tsx        # Ranked product card with dimming for blocked items
    StepResults.tsx       # Step 3: Results screen with basis toggle & save
    StepScan.tsx          # Step 2: CameraView, torch, manual input, & list
    StepSetup.tsx         # Step 1: Calorie input & allergen selector
    Toast.tsx             # Animated slide-in toast notifications
  hooks/
    useThemeColors.ts     # Light/Dark mode dynamic theme hook
  lib/
    allergens.ts          # Allergen chips to Open Food Facts tag mapping
    openFoodFacts.ts      # OFF API fetcher, parsing, typing, & caching
    ranking.ts            # Deterministic pure function ranking logic
  store/
    history.ts            # Persisted comparison history store (AsyncStorage)
    session.ts            # Active compare session store
  theme.ts                # Unified color, spacing, radius, and font theme
  types.ts                # TypeScript interfaces and domain types
__tests__/
  ranking.test.ts         # Jest unit tests covering all allergen & ranking rules
README.md
```

---

## Getting Started

### 1. Prerequisites
- Node.js (v18+ recommended)
- npm or yarn

### 2. Installation
```bash
npm install
npm --prefix backend install
```

### 3. Configure & Start the Auth Backend
Ensure MongoDB is running locally (default `mongodb://127.0.0.1:27017/barcode_compare`), then copy `backend/.env.example` to `backend/.env` and set a strong `JWT_SECRET`:

```bash
npm --prefix backend start
```

### 4. Running Unit & API Tests
```bash
npm test
npm --prefix backend test
```
Runs the Jest frontend test suites (`ranking.test.ts`, `auth.test.ts`) and the backend API tests (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` against MongoDB).

### 5. Running the App
To start the Expo development server:
```bash
npm start
```

> **Backend URL note:** In Expo Go on a physical phone on the same Wi-Fi, the app automatically resolves your dev machine's LAN IP on port `5000`. You can also set `EXPO_PUBLIC_API_URL` in a root `.env` file (see `.env.example`).

- Press `a` for Android emulator or device
- Press `i` for iOS simulator
- Scan the displayed QR code with the **Expo Go** app on your physical phone.

---

## Test Barcodes for Quick Testing

You can use the **⌨ Enter barcode manually** option during the Scan step to test with real products:

- `737628064502` - Thai Peanut Noodles (contains peanuts)
- `3017620422003` - Nutella (contains milk, hazelnuts/nuts, soy)
- `5449000000996` - Coca-Cola Original (vegan, allergen-free)
- `3229820787015` - Evian Mineral Water (zero calories, allergen-free)
