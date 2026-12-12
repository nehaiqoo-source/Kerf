# English narration correction — 12 December 2026

The primary hackathon demo is now **English**, 174.94 seconds (2:55), with stock synthetic Samantha US English narration and English narration subtitles. It reuses the genuine recorded app footage and devnet claim; no extra reward claim was issued. All 12 narration chapters were checked for English-only script content. The video contains an AAC audio track and remains under three minutes. The earlier Hinglish cut is historical.

The English edition uses the same disclosures and footage as the validated cut below: edited real takes, synthetic Easy board, automated real Hard moves, official Fake Wallet, actual devnet payout and no USD value. No new app-code change was needed for the language correction.

---

# Native 0.4.1 and narrated demo — 12 December 2026

The installable 0.4.1 patch was built and passed 12 Kotlin tests and Android lint (0 errors). The opt-in recording integration completed the real native connect/sign → server-ticketed Hard game → devnet token/NFT claim → confirmed receipt flow. Network timeouts encountered in earlier takes led to explicit body lengths, fresh HTTP connections and a bounded IO retry for read/ticket/prepare requests. Claim POST is never automatically repeated.

The finished narrated video is 172.72 seconds, 1920×1080, H.264 with 48 kHz stereo AAC. Frames across all chapters were visually reviewed; an audio track and its measured signal were verified. Synthetic speech was generated from the committed Hindi/Hinglish script using macOS stock Lekha. The voice was not cloned; no music was added. Audio was normalized. This environment did not support listening to the returned audio preview, so no listening-based quality claim is made.

Sources are genuine edited emulator captures. The demo explicitly labels synthetic Easy practice, automated actual Hard moves, official Fake Wallet, actual devnet reward issuance and no monetary value. Physical QR decoding and Seeker hardware are not demonstrated. The Fake Wallet prompt's unverified dapp-domain association is distinct from the app's independently verified Ed25519 message signature.

Three actual campaign claims were confirmed after recording; seven slots remained. [Recording claim evidence](../docs/evidence/narrated-demo-claim.json). The video still needs the operator's YouTube/Loom/X upload before the form can be completed. No submission was made.

---

# Native v0.4 validation — 12 December 2026

| Check | Actual result |
| --- | --- |
| Native compilation / JVM / lint | APK build passed; 12 Kotlin tests passed; lint 0 errors, 18 warnings |
| Proxy tests | 14 passed, including seeded Hard replay, ticket tampering/expiry, missing score, invalid transcript/signatures, marker namespace and mainnet-genesis rejection |
| Real devnet token setup | Isolated issuer and six-decimal KERF TEST mint created on verified Solana devnet |
| Real chain smoke | 82-move server-replayed Hard proof received 10 tokens and one Metaplex Core NFT; token balance and NFT owner independently checked |
| Duplicate and restart recovery | Same proof repeated in a fresh process: already claimed; balance stayed 10, no extra token/NFT issuance |
| Public reward API | Anonymous request returned 200, active devnet campaign, confirmed reward receipt and token balance |
| Native Android integration | Passed on Android 15/API35 arm64: swipe/market/evidence/connect/sign, start a ticketed Hard run, 106 valid game-engine moves reach exactly 1000, native Claim button signs, server pays, UI shows confirmed reward and raw token balance 10000000 |
| Mainnet | No mainnet transaction performed; claim service rejects non-devnet genesis and ticket network |

Actual native receipt: [public evidence JSON](../docs/evidence/devnet-reward-native.json). [Confirmed native claim](https://explorer.solana.com/tx/4QbHt3ZMi8xK4PwUwhpbt4bzEUZUfvFxy9HPXkC8ZMm1dRUqe8YwYJoAvNgBMo9NjCzTfMtKe2APVhJUvryepyfc?cluster=devnet). It used the official Fake Wallet; the game moves were automated through the real native engine, not a manually played match or an injected score.

Two of ten campaign slots were consumed by actual validation claims; eight remained at validation time. The app reads the current count from devnet and does not show a fabricated empty prize pool.

The public faucet was unavailable. The isolated reward issuer was funded with 0.1 devnet test SOL from the existing local wallet's devnet balance. No mainnet balance was used. Issuer private configuration stays outside the repo and in Vercel server secrets. The NFT uses hosted JSON/SVG metadata; no permanent decentralized metadata-storage claim is made.

Fixed during verification: Kotlin local-function syntax; Vercel Node 24 incompatibility between rpc-websockets and ESM-only uuid (compatible transitive version pinned); integration test scrolling to an off-screen lazy-list action. The final checks above passed after fixes.

Known limits: debug-signed test APK, physical phone/camera/Seeker not tested, centrally operated devnet issuer, one wallet is not one person, replay verification does not stop bots, finite sponsored test SOL, SDK dependency-tree npm audit advisories remain. Mainnet rewards, real USDC payouts and mainnet NFT issuance remain inactive. No hackathon form was submitted.

Reproduce build and offline policy checks:

```sh
npm --prefix mobile/proxy ci
npm --prefix mobile/proxy test
npm --prefix mobile run build:android
```

`npm --prefix mobile run test:android` uses exactly one emulator and official Fake Wallet. It performs a **real devnet claim**, consumes one of the ten campaign slots for a new wallet and spends issuer test SOL. Do not rerun it casually or target a personal phone. The app's native claim proof/run survives normal app restarts; claim deduplication itself uses onchain markers.

---

## Historical v0.3 checks

# Native v0.3 validation — 11 December 2026

These are actual checks, separated from the earlier webshell and dashboard results.

| Check | Actual result |
| --- | --- |
| Official scaffold | `solana-mobile create --template kotlin-compose-minimal` completed |
| Kotlin compilation / APK | `assembleDebug` passed; version 0.3.0, code 3, com.kerf.pocket |
| JVM tests | 11 passed, zero failures: merge/score, exact/crossing milestone, seeded spawn, no-op/dead board, direction, mint decoding, RFC8032 signature/tamper, MWA payload/message validation |
| Android lint | Passed, 0 errors and 18 warnings (including template/dependency/API recommendations) |
| Proxy unit tests | 8 passed: identity/number validation, missing provider time, simulated 429/timeouts, GET/rate limits, sanitized errors |
| Native emulator integration | 1 passed on Android 15/API35 arm64: no WebView, actual swipe scores 116, live price loads, live BONK mint evidence arrives, official Fake Wallet connects on devnet and signs, independent Ed25519 verification succeeds |
| Public production health | Anonymous HTTPS GET returned 200 and configured/live |
| Public production market | Anonymous HTTPS GET returned 200 with 12 CoinGecko collection rows |
| Public production JUP inspection | Anonymous HTTPS GET returned 200/EVIDENCE_COLLECTED: Solana mint authorities, CoinGecko onchain price, sampled pools all ok |
| Native screen capture | Four actual emulator screenshots and a roughly 40-second silent demo, slowed for readability |

Production origin: https://kerf-native-proxy.vercel.app. Live checks occurred at approximately 16:55–16:57 UTC on 11 December 2026. Provider availability and prices can change. Onchain provider times were not supplied and remain unknown. Retrieved timestamps do not establish underlying price freshness.

An earlier signing test failed because the SDK returned the signed message with the signature appended. The parser now checks the original message and extracts the trailing 64 bytes before verifying; unit tests and the real Fake Wallet flow passed after the fix. A separate live-flow test initially selected the wrong token label; the selector was corrected to BONK and the integration test passed. No failures are hidden by fixture fallbacks.

Not tested: physical camera QR decoding, Seeker hardware, a user's real wallet, mainnet wallet signing, adversarial production load, dApp Store release signing. Camera/mint parsing and mainnet selection are implemented; only the emulator/devnet wallet flow is verified. No funds moved. Rewards, NFT minting, ranked gameplay and native AI/watch are not implemented or claimed.

The APK is debug-signed for direct testing. No permanent publisher keystore or publisher wallet was created. The existing webshell APK is not the mobile-track artifact. Root dashboard tests/build were not rerun for this native-only change; their historical results remain in the earlier validation docs.

Reproduce:

```sh
npm --prefix mobile/proxy ci
npm --prefix mobile/proxy test
npm --prefix mobile run build:android
# Boot exactly one test emulator and install the official Fake Wallet first.
npm --prefix mobile run test:android
```
