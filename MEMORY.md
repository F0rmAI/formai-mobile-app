# MEMORY.md - FormAI Mobile App

Inter-session project memory. Keep this file concise (about 50 lines); never store credentials.

## Current status (2026-10-08)
- Branch `feature/global-exercises-and-assignment-personalization`, based on develop aligned with main (0.1.1). Local changes only; no commit, push or deployment.
- ActiveRoutine accepts trainerNote and RoutineScreen shows a note card only for nonblank notes. Existing screens display the API's personalized loads/rests.
- 148 tests pass; typecheck and ESLint/Prettier/TSDoc pass. QS audit: no errors or warnings. Tokens remain byte-identical to web.
- Native debug builds pass for iOS and Android. Android activated a client, showed personalized values and recorded a set; the web trainer saw that set. iOS 27 showed the same note and prescriptions.
- iOS 26.4 launches successfully; warm and cold custom-scheme recovery links open the reset screen after the scene lifecycle adaptation.
- Evidence is outside repositories under `formai/validation/2026-10-08-global-exercises`. Requirements are v0.5.0 in canonical OneDrive documents.

## Decisions
- App → Screens → Components and Screens → Hooks → Services → apiClient. Components remain presentational; screens never import services.
- React Native 0.87.1, React 19.3.0 and Tailwind 4.3.3 remain pinned; no Expo or new native dependency was introduced.
- iOS uses SceneDelegate and a scene manifest: SDK 27 traps on launch with only the old AppDelegate lifecycle. AppDelegate retains the React Native factory; the scene owns its window.
- Cold URL contexts/user activities become initial launch options; warm scheme/universal links forward through RCTLinkingManager.
- FormAIAppDependencyProvider excludes only SampleTurboModule from eager setup. RN 0.87.1 codegen lists this sample although its prebuilt iOS framework omits it. Revisit upon an approved RN upgrade.
- A day is the client's own date: HTTP sends X-Client-Timezone when Intl provides a valid IANA zone; the API schedules by it.
- Routine days use lastSessionDate/lastSessionStatus; Today distinguishes an awaiting training session from a real rest day. Progress reloads on focus.
- API_URL includes /api/v1; paths start at the resource. Debug defaults to simulator/emulator localhost; release requires a private build-time value.
- Reminder preferences are local AsyncStorage and delivery is on-device Notifee. No backend reminder endpoint exists.
- Never fabricate missing trainer name, equipment subtitles or session duration. Progress DTOs remain authoritative.
- Session refresh shares one request after 401/403 and retries once; stale copied refresh tokens revoke account sessions.

## Pitfalls
- Local API needs JWT_COOKIE_SECURE=false; sign-in uses application MOBILE_APP. Disable outbound mail on the local API with blank Brevo key/sender.
- iOS automation must tap the editable field rather than its separate label (often index 1). Reveal secure text before typing with Maestro; dismiss Save Password with Not Now.
- Maestro screenshots use relative paths under the run's takeScreenshot directory. Absolute paths outside it fail in CLI 2.11.0.
- iOS openLink can show an Open confirmation; acknowledge it before asserting the target screen.
- Xcode 27 rejects old pod deployment targets; Podfile raises them to min_ios_version_supported.
- className works only on RN core components. Android requires tablist, not tabbar.
- ANDROID_SDK_ROOT may point to a stale directory; use the actual Library/Android/sdk for local builds/emulator.
- Tests mock native modules and CSS. tokens.css must remain byte-identical to web.

## Known limits / next work
- Release distribution still needs private API/signing values. The native validations here used debug builds.
- HTTPS recovery links need domain associations; only the custom scheme was exercised locally.
- Machine recognition remains TB2. Local reminder preview is an in-app mock; no FCM/server push.
- Public history may contain older demo values; cleaning the current tree does not rewrite history.
