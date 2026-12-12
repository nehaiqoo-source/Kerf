# Current full demo — 2 minutes 55 seconds

[Download the narrated current walkthrough](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.4.1/kerf-v04-full-demo-english.mp4?download=1). Full HD, H.264/AAC with synthetic English voice and English chapter labels. [English narration subtitles](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.4.1/kerf-v04-full-demo-english.en.srt). [Full narration transcript](demo/TRANSCRIPT.en.md).

Covers all four native tabs: touch/arrow puzzle controls and Easy practice; live CoinGecko mission, price and timestamp receipts; camera opening on the emulator and pasted-mint RPC/price/pool evidence; network selection; official Fake Wallet connect and independently verified message signing; server-ticketed Hard play, wallet-approved test-token/NFT claim and confirmed receipt links.

These are genuine app captures across edited live takes. The Easy demo board is synthetic. Hard moves are automated through the actual engine and replayed on the server, with no injected score. The reward is an actual Solana devnet issuance, not mainnet value. Camera opening is shown; physical QR decoding and Seeker hardware remain untested. The voice is stock synthetic narration, not a cloned person. The Fake Wallet prompt reports unverified app-domain association; the later message signature is independently verified.

The successful recording used native 0.4.1 for the wallet/reward flow. Its networking patch sends explicit JSON body lengths, closes idle HTTP connections and permits one bounded retry of read/ticket/prepare requests after IO failure. Minting claims are not blindly retried. Build, 12 Kotlin tests and lint passed; the opt-in native recording test completed a real claim. Earlier market/camera takes use the same unchanged UI from 0.4.0. Three of ten campaign claims were consumed after recording; seven remained at validation time.

[Recorded claim evidence](../docs/evidence/narrated-demo-claim.json). [Reproducible recording workflow](demo/README.md).

Upload this MP4 to **YouTube, Loom or X**, make it viewable by anyone with its link, and use that actual URL in the form. The GitHub download alone is not claimed to satisfy that video-host field. The submission has not been sent.

---

## Earlier demo notes

# Kerf Pocket — demo under 3 minutes

Use the native v0.4 APK. The historical v0.3 [silent emulator recording](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.3.0/kerf-native-demo.mp4) shows real interactions and is slowed for readability, but predates devnet payouts. Use the v0.4 claim screenshots and a fresh recording for the current reward flow. It uses a synthetic practice board, **live** CoinGecko/RPC evidence and the official **Fake Wallet** on devnet. It is not evidence of real rewards or a funded wallet. No transaction is signed.

## Suggested 2-minute narrated walkthrough

- **0:00–0:15:** “Kerf: a second look before you swap. Token Trail is a native Android puzzle that makes Solana token discovery a touch-first experience.” Show Play, swipe matching tiles and explain local merge points.
- **0:15–0:35:** “The Demo board is a reproducible practice position. Prices are live CoinGecko data, independent of the game points.” Load Demo board; swipe left to 116. Tap a token or Market.
- **0:35–0:55:** Show price, 24h move, provider update time and retrieval time. Explain that the market mission uses fresh prices, not a trading recommendation.
- **0:55–1:20:** Tap Inspect. Show Solana mint/freeze authorities and CoinGecko price/pool evidence. “A pool reserve is a sample, not a safe-token certificate.” Scroll the evidence. Scan can also accept a native camera QR or pasted mint.
- **1:20–1:50:** Open Wallet, select devnet, connect and explicitly approve in the wallet. “This is the official test Fake Wallet.” Tap Sign game receipt and approve. Return to Signature verified. Explain the local Ed25519 check and that no funds move.
- **1:50–2:25:** Show a **previously played, ticketed Hard devnet run** at 1,000 points. Tap Claim tokens + NFT, approve the exact message, and show the confirmed transaction/NFT links. Explain: “Ten KERF test tokens and one winning NFT, only on devnet. Mainnet rewards remain inactive. Easy practice never earns rewards.” Do not inject a score or present a prepared run as freshly played.
- **2:25–2:40:** Show the actual campaign claim count and close on the public repo and APK release. Record before all ten slots are claimed; each new wallet consumes a real test slot.

For a physical-phone recording, use a compatible Android wallet and approve only the displayed harmless receipt. Do not record seed phrases or private configuration. Emulator Fake Wallet footage is allowed by the listed track rules, but label it.

## Video-host requirement

The local MP4 and GitHub release download are prepared. The submission form asks for a public-link **YouTube, Loom or X** video. A GitHub MP4 is not claimed to satisfy that field. Upload the prepared clip with narration if desired, verify anyone with the link can view it, then put that actual platform URL in the form. No hosted video URL has been fabricated and no submission has been sent.
