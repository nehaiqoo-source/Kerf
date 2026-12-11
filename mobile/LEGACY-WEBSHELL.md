> Historical v0.2 webshell prototype. Excluded from the Seeker Mobile submission. Use native v0.3.

# Kerf Pocket — standalone Android APK

A second look before you swap.

**Version 0.2.0 packages the app inside the APK.** Install `artifacts/kerf-pocket.apk` directly on Android. Home, the Easy game, controls, fonts, icons/monograms, practice cases and saved game progress work without a laptop, USB forwarding or internet. This is a debug-signed development APK, not a store release.

## Install directly

Transfer `artifacts/kerf-pocket.apk` to your Android phone, open it, allow installation from your chosen file/browser app when Android asks, and install **Kerf Pocket**. Tap **Play Token Trail** or bottom **Play**. Easy progress and Best are saved on that phone. They are not ranked reward points. No computer command is required for direct installation or offline play.

`artifacts/kerf-pocket-local.apk` is retained as a compatibility download name and now contains the same standalone build. The old localhost-loading build has been replaced.

## What needs an online backend

Live CoinGecko prices/pools, Jupiter quote checks, persistent wallet watch/inbox, server-verified Hard games and reward claims need a hosted Kerf service. **No public backend has been deployed.** The bundled app reports `ONLINE_SERVICE_UNCONFIGURED` for these APIs instead of contacting localhost or fabricating live prices. Planned token rewards remain unpriced/unfunded; no reward becomes claimable from local Easy points.

`prototypes/risk-grid/.env.local` may later contain `VITE_KERF_API_BASE_URL` with a reviewed HTTPS API origin. This is a **public URL only**, never an API key. Rebuild the APK after changing it. The current local server is not automatically safe to expose: review [hosting requirements](hosting/README.md), configure authentication/CORS/rate limits, and obtain deployment approval first. Existing browser/local-server workflows continue to work as before.

CoinGecko, Jupiter, RPC credentials and model keys stay in the server's environment. They never belong in APK/VITE variables. Missing model configuration and reward funding remain visible limitations.

## Build and developer checks

Requires Node, JDK 21+, Android SDK and internet to fetch build dependencies:

```sh
cd /Users/ankitkhandelwal/Kerf/mobile
npm run doctor
npm run build:android
npm run test:webshell
npm run test:android
```

`build:android` builds the React app, copies the production `dist` into Android assets, compiles the APK, runs lint and writes the APK plus SHA-256 under `artifacts/`. `test:android` requires exactly one booted test emulator. It removes the old port-3002 reverse, disables emulator Wi-Fi/data for the native test, restores connectivity afterwards, and tests bundled startup, wallet option discovery, touch scoring, saved-game reload and Back behavior. It does not authorize/sign a wallet or move funds. Test screenshots are written only to the test emulator's `Pictures/Kerf` folder.

Optional USB developer installation (not needed by users who install the APK directly):

```sh
npm run install:android
# If multiple authorized devices are attached:
npm run install:android -- DEVICE_SERIAL
```

This installer only installs and opens the app; it does not forward any server port.

## Android integration

- The official Solana Mobile WebView shell loads bundled files through AndroidX `WebViewAssetLoader` at Android's reserved HTTPS asset origin.
- System-bar insets, portrait layout, Kerf launcher/splash branding and a prominent Play action.
- Native Back closes dialogs or returns a section to Home. Downward game swipes cannot reload the page.
- Local Easy checkpoints validate board/amount structure and recover safely from corrupt storage. They never qualify a ranked prize.
- Mobile Wallet Adapter is registered on Android for Devnet/Mainnet; bundled identity is the app name, without pretending to own Android's asset domain. Actual wallet authorization still needs a compatible installed wallet and device approval.
- Camera permission is scoped to the configured app origin/video resource. QR decoding stays local. File/content access and third-party cookies are disabled.
- The app has no private key, embedded AI model, native funds-moving bridge or Android monitoring/push service. A deployed persistent server worker would provide background wallet monitoring.

[VALIDATION.md](VALIDATION.md) separates actual native tests from browser fixtures and unverified real-wallet/device behavior. Native screenshots are in `screenshots/`. CoinGecko attribution and source/timestamp receipts remain in the app; a game score never establishes token safety.
