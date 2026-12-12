# Kerf Pocket — native Android

**A second look before you swap.**

A native Solana token puzzle: swipe matching tokens, explore live CoinGecko market missions, inspect a token from a camera QR or mint address, and sign a local game receipt with your Android wallet. Kotlin + Jetpack Compose, scaffolded with the official `solana-mobile` CLI. This v0.4 app has no WebView.

[Download installable APK](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.4.1/kerf-native.apk) · [Release and checksum](https://github.com/nehaiqoo-source/Kerf/releases/tag/v0.4.1) · [Demo script](NATIVE-DEMO.md) · [Validation](NATIVE-VALIDATION.md)

## Full narrated walkthrough

[Watch or download the current 2:53 demo](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.4.1/kerf-v04-full-demo-hinglish.mp4?download=1). Actual app capture with synthetic Hinglish narration and English chapter labels: gameplay, live prices/missions, native camera/mint evidence, network selection, official Fake Wallet connect/sign, automated real Hard moves and an actual devnet token/NFT claim. [Recording method and transcript](demo/README.md).

## Install and play

1. Download `kerf-native.apk` on Android 9 or newer. Open it, allow installation from your download app if prompted, and install Kerf Pocket.
2. Swipe the board. Matching token tiles merge; points come from merges. Tap **Demo board** in Easy practice for a reproducible starting position; one left swipe earns 116 points.
3. Tap a tile or **Market** for its price, provider timestamp, retrieval timestamp and mint. Tap **Inspect** for live mint permissions, price and sampled pool reserves.
4. **Scan** opens the native QR camera, or accepts a pasted Solana mint. Camera frames stay on the phone. Only the decoded mint goes to the proxy.
5. **Wallet** selects devnet/mainnet, connects through native Seeker Connect / Mobile Wallet Adapter and signs a receipt. Android needs a compatible wallet. The app verifies Ed25519 locally against the connected key and exact message.

This is a **debug-signed test APK**, suitable for direct hackathon testing, not a Solana dApp Store release. If a previous prototype has a conflicting signing key, uninstall it first; uninstalling clears its local progress. No laptop, local server or USB forwarding is required for the downloaded APK.

## Claim devnet test rewards

1. Open Wallet, select **devnet**, connect, and refresh claim status.
2. Open Play, choose **Hard**, scroll to Devnet rewards and tap **Start Hard reward run**. This starts a new server-ticketed game. Earlier local practice points do not qualify.
3. Reach **1,000 points**. The reward progress card appears above the board for an eligible run. Tap **Claim tokens + NFT**, then approve the exact claim message in your wallet.
4. Wait for **Reward claimed on devnet**. The card links the confirmed transaction and winning NFT. It also shows the KERF test mint. If confirmation is interrupted, use Refresh claim status before retrying.

Each eligible claim issues **10 KERF TEST tokens and one Metaplex Core winning NFT** on Solana devnet. It is not real USDC or $10 of value. The isolated service issuer sponsors devnet rent/fees, so the recipient needs no devnet SOL. First ten confirmed claims per campaign; one claim per wallet. This is one wallet, not verified one person. Validation claims consume slots too; the app reports the actual count.

The server replays every move against its signed seed, verifies the wallet signature and checks the devnet genesis hash. Wallet and slot marker accounts, SPL minting and NFT creation commit together in one transaction; a duplicate or concurrent retry cannot deliver a second reward. Those markers persist across server restarts and NFT transfers/burns. No database is required for claim deduplication. Local transcript checks do not prove a human played; bot/Sybil resistance is limited.

Current devnet test mint: `9r8j3cc93QseZiEy9T7QeHfLQHgMd72y5f7QGBi1EYvg`. No mainnet payment endpoint is provided. The planned mainnet milestone-token reward remains inactive.

## What is live

The APK calls `https://kerf-native-proxy.vercel.app`. Its public read-only market endpoints are `/api/health`, `/api/market`, and `/api/token?mint=...`. `/api/rewards` additionally supports devnet-only ticket/claim requests; `/api/badge` serves collectible metadata/images. CoinGecko credentials exist only in Vercel's server environment. No key is embedded in the APK. Errors remain visible; live mode never substitutes fixtures.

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

`build:android` compiles Kotlin, runs 12 JVM tests and Android lint, then writes `mobile/artifacts/kerf-native.apk` and its SHA-256. `mobile/native/gradle.properties` contains only the public proxy URL (`KERF_API_BASE`), never a secret. `KERF_API_BASE` may be overridden with a Gradle property for a different HTTPS origin. SDK `local.properties` is ignored.

For the live emulator flow, boot exactly one **test emulator**, install the official Fake Wallet, then run:

```sh
npx solana-mobile@latest device install fakewallet --device emulator-5554
npm --prefix mobile run test:android
```

The test approves only official Fake Wallet, verifies the native UI/market/evidence and completes an actual sponsored devnet reward claim from a server-replayed Hard win. It consumes a campaign slot and issuer test SOL. Never target a personal phone or rerun casually. Live APIs must be available.

Proxy setup (existing deployment is already configured):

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

The earlier browser game informed the design. Native v0.4 newly implements the puzzle engine in Kotlin, Compose screens, animated tile colors, touch/haptic controls, persistent local progress, CoinGecko-backed missions, QR/mint evidence, native wallet connection, independently verified message receipts, the deployed read-only proxy, native tests and screenshots. Version 0.4 adds server-ticketed Hard games, replay verification, sponsored devnet SPL/NFT issuance, atomic claim markers and claim recovery. Historical browser/webshell code is retained separately and excluded from the mobile entry. No Trading submission was modified.

## Devnet issuer configuration

`mobile/proxy/.env.example` lists server-only placeholders: `KERF_DEVNET_ISSUER` (base64 64-byte devnet-only key), `KERF_DEVNET_MINT`, `KERF_REWARD_SECRET` and optional `KERF_DEVNET_RPC_URL`. Never put them in Gradle, Android assets, source, chat or client variables. `scripts/setup-devnet.mjs` creates a separate test issuer and writes mode-600 private configuration outside the repo at `~/.local/share/kerf-pocket/native-devnet.env`. It checks the devnet genesis before mint setup, tries a test-SOL airdrop and stops if funding is unavailable. It never uses or transfers mainnet SOL. Existing issuers must be backed up; do not rotate issuer/campaign/HMAC secret casually, because they determine persistent claim addresses. No publisher/store wallet is created.

The deployed devnet issuer was funded with 0.1 **test SOL** from the existing local wallet's **devnet** balance after the faucet failed. No mainnet transaction was performed. Rent/fees reduce that test balance; refill only on devnet. The app is centrally operated and not a trustless prize protocol. The operator controls the test mint authority.

`rpc-websockets`'s transitive `uuid` is pinned to CommonJS-compatible 11.1.0 for Vercel Node 24. The Solana SDK dependency tree still reports npm audit advisories; this test service is not claimed as an audited mainnet payout system.

## Limits

Easy and un-ticketed Hard are practice. Only a server-ticketed Hard devnet run qualifies, and a slot is reserved on confirmation. No real-value reward or NFT mainnet issuance is implemented. A profile receipt alone proves wallet control, not gameplay validity. Native v0.4 has no background wallet watcher, AI investigator, swap execution, or Jupiter UI. Those earlier research workflows are separate. Physical camera decoding and Seeker hardware have not been tested; emulator wallet testing uses official Fake Wallet on devnet. Mainnet selection is implemented but real-wallet mainnet signing was not tested.

## Devnet claim screenshots

| Ready at 1,000 | Confirmed tokens and NFT |
| --- | --- |
| ![Claim ready](screenshots/native/05-devnet-claim-ready.png) | ![Claim confirmed](screenshots/native/06-devnet-claimed.png) |

## Native screenshots

| Game | Live market |
| --- | --- |
| ![Native token puzzle](screenshots/native/01-play.png) | ![Live CoinGecko market](screenshots/native/02-market.png) |
| Mint evidence | Verified wallet receipt |
| ![Native token evidence](screenshots/native/03-evidence.png) | ![Verified wallet signature](screenshots/native/04-signed-receipt.png) |

The [legacy webshell](LEGACY-WEBSHELL.md) is historical and is not the APK linked above.
