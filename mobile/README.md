# Kerf Pocket — native Android

**A second look before you swap.**

A native Solana token puzzle: swipe matching tokens, explore live CoinGecko market missions, inspect a token from a camera QR or mint address, and sign a local game receipt with your Android wallet. Kotlin + Jetpack Compose, scaffolded with the official `solana-mobile` CLI. This v0.3 app has no WebView.

[Download installable APK](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.3.0/kerf-native.apk) · [Release and checksum](https://github.com/nehaiqoo-source/Kerf/releases/tag/v0.3.0) · [Demo script](NATIVE-DEMO.md) · [Validation](NATIVE-VALIDATION.md)

## Install and play

1. Download `kerf-native.apk` on Android 9 or newer. Open it, allow installation from your download app if prompted, and install Kerf Pocket.
2. Swipe the board. Matching token tiles merge; points come from merges. Tap **Demo board** in Easy practice for a reproducible starting position; one left swipe earns 116 points.
3. Tap a tile or **Market** for its price, provider timestamp, retrieval timestamp and mint. Tap **Inspect** for live mint permissions, price and sampled pool reserves.
4. **Scan** opens the native QR camera, or accepts a pasted Solana mint. Camera frames stay on the phone. Only the decoded mint goes to the proxy.
5. **Wallet** selects devnet/mainnet, connects through native Seeker Connect / Mobile Wallet Adapter and signs a receipt. Android needs a compatible wallet. The app verifies Ed25519 locally against the connected key and exact message.

This is a **debug-signed test APK**, suitable for direct hackathon testing, not a Solana dApp Store release. If a previous prototype has a conflicting signing key, uninstall it first; uninstalling clears its local progress. No laptop, local server or USB forwarding is required for the downloaded APK.

## What is live

The APK calls `https://kerf-native-proxy.vercel.app`. Its public read-only endpoints are `/api/health`, `/api/market`, and `/api/token?mint=...`. CoinGecko credentials exist only in Vercel's server environment. No key is embedded in the APK. Errors remain visible; live mode never substitutes fixtures.

Practice gameplay works offline. Prices and evidence need internet. The **Demo board is synthetic gameplay**; its market prices still come from live CoinGecko. Prices always describe Solana mainnet assets, even when the wallet is on devnet. No devnet token is presented as redeemable mainnet value.

## How CoinGecko API is used

[Market data powered by CoinGecko](https://www.coingecko.com/en/api).

- `/coins/markets` batches the curated Solana collection. Prices appear on tiles; the largest absolute 24h move among fresh collection rows sets a market mission. This is game context, not a profit recommendation.
- `/onchain/simple/networks/solana/token_price/{mint}` supplies the inspected token's USD price.
- `/onchain/networks/solana/tokens/{mint}/pools` supplies up to 20 sampled pools. We show the largest reported USD reserve and sample count, not total liquidity or guaranteed execution depth.
- Provider time is distinct from retrieval time. Market missions require provider updates within 180 seconds; unavailable provider times remain unknown. Onchain responses without provider time are explicitly marked as such. No safe-token rating is produced.

The proxy validates identities, mints and positive decimal prices; uses timeouts, GET-only routes, caching, bounded concurrency and a best-effort per-instance rate limit. This limiter is not a distributed abuse control. Holder endpoints are not a native dependency.

## How Solana Mobile is used

Created using:

```sh
npx solana-mobile@latest create mobile/native --template kotlin-compose-minimal --skip-git --skip-install --skip-init
```

Native Compose UI, camera QR input, touch gestures and haptics run on Android. Official Seeker Connect 0.2.0 uses its local Mobile Wallet Adapter transport, with explicit wallet approval. Confirmed Solana RPC reads inspect mint/freeze authorities and token decimals. Wallet receipts include network, connected address, local score, milestone token, nonce and issue time. They authorize no transaction. The SDK returns message plus appended signature; both exact message and signature are checked.

## Build from source

Requires Node 24 for the proxy, JDK 21, Android SDK with platform 37, and internet for Gradle dependencies. The CLI doctor identifies missing tools.

```sh
cd /Users/ankitkhandelwal/Kerf
npm --prefix mobile run doctor
npm --prefix mobile run build:android
# Optional USB installation; users can install the APK directly instead:
npm --prefix mobile run install:android
```

`build:android` compiles Kotlin, runs 11 JVM tests and Android lint, then writes `mobile/artifacts/kerf-native.apk` and its SHA-256. `mobile/native/gradle.properties` contains only the public proxy URL (`KERF_API_BASE`), never a secret. `KERF_API_BASE` may be overridden with a Gradle property for a different HTTPS origin. SDK `local.properties` is ignored.

For the live emulator flow, boot exactly one **test emulator**, install the official Fake Wallet, then run:

```sh
npx solana-mobile@latest device install fakewallet --device emulator-5554
npm --prefix mobile run test:android
```

The test approves only the official Fake Wallet package, signs a harmless message, checks native UI/gameplay/live market/mint evidence and verifies the signature. It never targets a personal phone. Live APIs must be available for this integration test.

Proxy setup:

```sh
npm --prefix mobile/proxy ci
npm --prefix mobile/proxy test
# Copy only if the file does not already exist:
test -f mobile/proxy/.env.local || cp mobile/proxy/.env.example mobile/proxy/.env.local
# Put your CoinGecko Pro key in the private file, or Vercel Production environment.
vercel deploy --prod --cwd mobile/proxy
```

The example contains placeholders only. Native proxy deployment is independent of the original Next.js/SQLite worker. Jupiter is not used by this native build; its original quote guard remains in the local research dashboard.

## What was built during the hackathon

The earlier browser game informed the design. Native v0.3 newly implements the puzzle engine in Kotlin, Compose screens, animated tile colors, touch/haptic controls, persistent local progress, CoinGecko-backed missions, QR/mint evidence, native wallet connection, independently verified message receipts, the deployed read-only proxy, native tests and screenshots. Historical browser/webshell code is retained separately and excluded from the mobile entry. No Trading submission was modified.

## Limits

Easy and Hard are **practice**. Neither reserves a reward. The first-10/$10 milestone-token idea remains inactive: no funded pool, ranked anti-cheat service, eligibility proof, payout or NFT mint is shipped. A signed receipt proves wallet control for its message, not gameplay validity. Native v0.3 has no background wallet watcher, AI investigator, swap execution, or Jupiter UI. Those earlier research workflows are separate. Physical camera decoding and Seeker hardware have not been tested; emulator wallet testing uses official Fake Wallet on devnet. Mainnet selection is implemented but real-wallet mainnet signing was not tested.

## Native screenshots

| Game | Live market |
| --- | --- |
| ![Native token puzzle](screenshots/native/01-play.png) | ![Live CoinGecko market](screenshots/native/02-market.png) |
| Mint evidence | Verified wallet receipt |
| ![Native token evidence](screenshots/native/03-evidence.png) | ![Verified wallet signature](screenshots/native/04-signed-receipt.png) |

The [legacy webshell](LEGACY-WEBSHELL.md) is historical and is not the APK linked above.
