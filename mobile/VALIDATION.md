> Current native v0.3 results are in [NATIVE-VALIDATION.md](NATIVE-VALIDATION.md). The content below is historical webshell testing and is not evidence of native eligibility.

# Kerf standalone Android validation — 11 December 2026

## Artifact

- **PASS** `npm run build:android`: web TypeScript/production build, bundled-assets copy, Android `assembleDebug`, Android `lintDebug`.
- Standalone APK: `artifacts/kerf-pocket.apk`, approximately 30 MB; package `com.kerf.pocket`, version **0.2.0** (version code 2), min API 28, target/compile API 37.
- SHA-256: `2af1af631f1954a2196a82409b63e335e8788d8504cc577d6db3cf06dbb13cf3`.
- **PASS** Android APK v2 signature verification, one debug signer. `kerf-pocket-local.apk` is now an identical compatibility copy so earlier download links no longer return the localhost-only version.
- Archive inspection confirms bundled `index.html`, JavaScript, CSS, fonts/OFL licenses, QR decoder and Kerf icon. No `.env`, server code, database or API key is bundled.
- Lint passes with 0 errors; its template dependency/orientation/resource warnings remain in `android/app/build/reports/lint-results-debug.txt`. Web build warns about a JS chunk above 500 kB.

## Actual offline native Android test

**PASS** `npm run test:android`, one native instrumentation smoke test, zero failures/errors, on Android 15/API 35 ARM64 emulator `kerf_api35`.

Before testing, the script removes the port-3002 USB reverse and disables emulator Wi-Fi and mobile data. It restores connectivity in a finally block. The actual APK then:

- Opens Home at **`https://appassets.androidplatform.net/index.html`**, not localhost.
- Shows the standalone/offline service boundary and a secure browser context.
- Discovers Mobile Wallet Adapter as a wallet option without authorizing it.
- Handles Android Back for its dialog.
- Plays a native WebView touch swipe in the Easy Quick case, reaching **116** points.
- Reloads the app content, reopens Play, and restores the saved score **116**.
- Shows no invented dollar prices while services are unavailable.
- Returns Home with Android Back.

Native screenshots were retrieved from the test emulator: `screenshots/kerf-standalone-home.png` and `screenshots/kerf-standalone-game.png`. These are actual offline Android screenshots, not browser mockups. The APK was reinstalled and reopened after Gradle removed its temporary test installation. Installation no longer forwards any backend port.

The earlier preinstalled API 37 emulator failed to boot; API 35 was used successfully. No API 37 runtime success is claimed.

## Unit/browser verification

- **PASS** 68 prototype unit tests, including explicit unavailable-service behavior with no network calls, HTTPS-origin validation, cookie/redirect restrictions, malformed checkpoint recovery and saved progress.
- **PASS** browser Home regression test using explicit provider/event mocks: Start/Stop/Resume, inbox/trace updates, ticker and mobile layout.
- **PASS** browser control regression test: mouse, keyboard, direction buttons, touch and cancellation.
- Earlier v0.1 Android-profile tests remain a separate browser check; the native test above verifies the new bundled origin and offline behavior directly.

## Remaining online work

No public HTTPS backend has been deployed. CoinGecko/Jupiter live calls, wallet monitoring, ranked Hard play and reward payments are **not** claimed to work offline or against a deployed service. The service adapter accepts a future explicit HTTPS API origin, but the existing loopback-only servers still need a reviewed hosted authentication/CORS/rate-limit setup and deployment approval. See `hosting/README.md`.

Physical phone/Seeker installation, actual wallet authorization/signature, physical camera scan, AI completion, NFT mint and funded token/USDC payouts remain unverified. There was no production signing, deployment, push notification service or dApp Store submission. Existing browser backend and worker processes remain separate.
