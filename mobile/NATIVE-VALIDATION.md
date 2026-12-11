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
