# MEMORY.md - FormAI Mobile App

Inter-session project memory. Keep this file concise (about 50 lines); never store credentials.

## Current status (2026-11-28)
- Migrated (owner approved) from bare React Native CLI 0.87.1 to Expo SDK 58 managed workflow: React Native 0.88.1; React 19.3.0, Tailwind 4.3.3 and Uniwind 1.12.0 unchanged.
- `ios/`, `android/`, Gemfile, vendor and react-native.config.js removed; native folders come from `npx expo prebuild` and are gitignored. Expo config and plugins live in `app.json`.
- Verified in Expo Go (iOS 27 simulator, iPhone 18 Pro) against the local API: client sign-in; Scan with a gallery photo recognized as "Prensa de pierna 45°" at 97 %; guide opens and the MP4 animation plays.
- 253 tests in 32 suites; `npm run typecheck`, `npm run lint`, `npm test` and `npm run doctor` (20/20) pass. CI (`.github/workflows/ci.yml`, Node 22) runs npm ci, lint, typecheck and test.
- Released v0.3.0 (Expo SDK 58) and v0.3.1 (push reminders) on 2026-11-29; work branches come from `develop`.
- Android has not been verified since the migration (no record).

## Decisions
- Expo managed workflow: `npx expo start` with Expo Go for quick checks; `npm run ios` / `npm run android` (expo run:*) for dev builds.
- Notifications: push reminders from the API (push-registration.service registers the Expo token on sign-in, unregisters on sign-out; EAS projectId 79be1b2f-… in app.json, owner gonzaloqu3dena) plus local reminders. Push verified on iPhone with Expo Go; Android Expo Go has no remote push (needs a dev build).
- Photos: expo-image-picker + expo-image-manipulator re-encode every photo to JPEG up to 1600 px, because iPhone produces HEIC/PNG. Recognition uploads only multipart `photo` with `reuseAuthorized=false`.
- Video guides: expo-video (`useVideoPlayer` + `VideoView`). Fonts: expo-font `useFonts` in App.tsx.
- API URL: `process.env.EXPO_PUBLIC_API_URL`; if empty in development, `http://<Metro host IP>:8080/api/v1` from expo-constants hostUri. It includes /api/v1; paths start at the resource. Relative animation URLs resolve against the API origin, without /api/v1.
- Deep links: `formai://`, `https://formai.app` and `Linking.createURL('/')` (exp:// in Expo Go).
- Architecture: App → Screens → Components; Screens → Hooks → Services → apiClient. Screens never import services; components stay presentational.
- Exact JSON resources in DESIGN_BRIEF are authoritative. UsageGuide has no name/group; enrich from recognizable-machines.
- targetLoadKg is number | null; zero is an assigned load; free load starts empty; formatTargetLoad centralizes display. Recorded loadKg stays numeric and mandatory.
- A day is the client's own date: HTTP sends X-Client-Timezone (valid IANA zone); the API schedules by it.
- Session refresh: one shared request after the first 401/403, retried once; a 403 after the retry is access denied.
- Recognition: UNCERTAIN candidate[0] confirms; RECOGNIZED "yes" confirms, "no" routes to correction. Guide views fire once per opening, not on retries.
- Never fabricate a missing trainer name, equipment subtitle or session duration; progress DTOs stay authoritative.

## Pitfalls
- The local API needs `JWT_COOKIE_SECURE=false`: native cookie stores drop Secure cookies over HTTP, so sign-in can return 200 without a session.
- Uniwind 1.12–1.14 replaces `react-native` with a proxy without `AssetRegistry` (new in RN 0.88): expo-asset and expo-font fail with "getAssetByID of undefined". `index.js` defines the getter from `react-native/asset-registry`; keep it until Uniwind exports it.
- Expo fetch/FormData rejects RN `{uri,name,type}` parts ("Unsupported FormDataPart implementation"). Send `new File(uri)` from expo-file-system; the .jpg extension gives image/jpeg.
- Button defaults to self-start; overlays use self-center.
- className works only on RN core components; Android requires `tablist`, not `tabbar`.
- Absolute BottomNav reports its measured height; TabScreenLayout reserves that height plus the bottom safe-area inset.
- Tests mock native modules and CSS. tokens.css must stay byte-identical to the web app.

## Known limits / next work
- Release distribution: API URL, signing and HTTPS values are not documented after the migration; private values stay outside the repository.
- HTTPS recovery links need domain associations; only the custom scheme was exercised.
- Android verification after the Expo migration is pending.
- Public history may contain older demo values; cleaning the current tree does not rewrite history.
