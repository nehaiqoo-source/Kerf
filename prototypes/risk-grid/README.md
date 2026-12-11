# Kerf Pocket — Token Trail

**A second look before you swap.** A mobile-first local Solana token game with live CoinGecko market receipts, read-only Jupiter quote comparisons, Easy/Hard modes, and separate Devnet/Mainnet prize ledgers.

This remains a browser preview, not a native APK or a completed mobile-track submission. The existing Kerf dashboard, worker, credentials and separate Trading submission are unchanged.

## Run locally

Node 22.13+ is required for SQLite. Start the existing price/quote backend:

```sh
cd /Users/ankitkhandelwal/Kerf
npm run dev
```

In another terminal:

```sh
cd /Users/ankitkhandelwal/Kerf/prototypes/risk-grid
npm install
npm run dev
```

Open **http://localhost:3002**. This separate package serves its own local read APIs and proxies the original quote guard to port 3000. For the production artifact, run `npm run build`, stop its dev server, then `npm run preview` on port 3002. Nothing is pushed, deployed or submitted.

## Play

The arbitrary collection ladder is BONK → WIF → POPCAT → PYTH → JUP → RAY → ORCA → JTO → HNT → RENDER → SOL. Identical icons merge into the next piece. This never exchanges actual tokens, doubles prices or pays out SOL. Reaching the SOL tile corresponds to the internal 2048 goal.

Use mobile swipe, mouse drag, arrow buttons, keyboard arrows or WASD. Tap a tile/collection icon to open its market receipt. Mobile has Back to game. Best score is stored locally.

- **Easy:** local practice; Undo and Quick case are available. No USDC or NFT rewards, including through the old reward-start endpoint.
- **Hard:** requires wallet message-signing to authenticate. Moves run on the server with fresh cryptographic spawn randomness, a 35% chance of four-point/WIF spawns, no Undo or Quick case, one move in flight, a 250ms minimum move interval and a 30-minute run lifetime. Client-reported scores/boards are never accepted for prize ranking. Server-issued run state can be resumed after reconnect/reload.

## Proposed Hard-mode prize contest

The current proposed rules are a **one-time 100-USDC pool per network**, first **10 eligible wallets** to reach **at least 1,000 points**, **10 USDC each**. The equal split and one-time structure are awaiting the operator's confirmation; all ranked contests default to disabled.

Devnet and Mainnet are selectable in the header. They use separate sign-in messages/sessions, games, leaderboards, official USDC mints, prize budgets and claims. A Devnet win cannot claim Mainnet funds. Devnet USDC has no monetary value. CoinGecko/Jupiter market observations remain mainnet data regardless of the chosen reward network.

The server reserves first-arrival ranks atomically in SQLite, once per wallet per network/campaign and at most ten wallets. Arrival means the server committed the qualifying move, not a client clock or submitted score. There is no entry payment and no lottery. Wallet uniqueness does not establish unique human players, and server control is not proof of bot resistance. Add appropriate participant verification/anti-bot controls before offering a public monetary competition.

### Funding and activation

Copy this package's placeholder-only `.env.example` to `.env.local`. Existing CoinGecko/Jupiter credentials are inherited server-side from the parent `.env.local`; do not duplicate or publish them.

After confirming the rules, the operator can configure:

- `KERF_CONTEST_RULES_CONFIRMED=true`
- `KERF_DEVNET_PRIZE_WALLET` and/or `KERF_MAINNET_PRIZE_WALLET`: **public wallet addresses only**.
- Fund that wallet's associated account with the correct network's USDC. A fully unpaid campaign needs 100 USDC; after confirmed payments, the remaining budget requirement decreases accordingly. The wallet also needs SOL for transaction/account fees.
- Set `KERF_DEVNET_CONTEST_ENABLED=true` and/or `KERF_MAINNET_CONTEST_ENABLED=true`, then restart the local app.

Rules confirmation, explicit activation and a successful onchain funding check are required for new ranked entries. Otherwise Hard runs are visibly **Preview / payouts inactive**; preview milestones never consume real prize slots or reserve real rewards. Preview boards may contain automated test-wallet entries; they are not paid winners. The two networks can be activated independently. The current local configuration has neither campaign funded/activated.

### Payouts require the operator wallet

Prize funds remain in the configured operator wallet and are **not escrowed**. A reserved rank is not a completed payment. Payouts require manual operator approval; there is no funded server key or automatic payout promise.

Connect the configured prize wallet on the correct network. Eligible unpaid ranked winners expose Approve 10 USDC and Check payment controls. The server prepares only the exact checked USDC transfer to a reserved winner (and token-account creation if necessary). The operator's wallet signs without broadcasting; the server accepts only the unchanged, correctly signed prepared transaction and then submits it. No arbitrary token/recipient/amount is accepted.

The signed transaction signature is persisted before broadcast. Uncertain submissions are held for confirmation rather than regenerated, preventing duplicate payments. Only a confirmed/finalized successful transaction whose message matches the stored payout marks a prize Paid. Failed or uncertain transactions require operator review; automatic reissue is intentionally unavailable. Transaction/account fees are separate from the USDC prize pool.

Canonical mints are from [Circle's official address list](https://developers.circle.com/stablecoins/usdc-contract-addresses):

| Network | USDC mint |
| --- | --- |
| Mainnet | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` |
| Devnet | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` |

## Hard-mode winning NFT

A server-verified Hard-mode **Devnet** run that reaches the SOL/2048 tile can still claim one Metaplex Core collectible with player wallet approval. The server uses authoritative Hard state, never a client score or deterministic replay, for new reward runs. Easy cannot earn an NFT. Mainnet NFT minting remains unavailable; Mainnet contest rewards are USDC only.

Each run has one stable asset-account signer, so mint retries target the same NFT. The game badge's SVG/JSON is embedded in its metadata URI; score/moves/run ID are onchain Attributes. Some wallets/indexers may not render inline artwork. It is a standalone collectible without a verified collection, financial-value or token-safety claim. Player approval and Devnet test SOL are required. No real NFT has been minted during this build's tests.

## CoinGecko and Jupiter

**How CoinGecko API is used:** a batched `/coins/markets` request supplies collection prices, approved CoinGecko image URLs, 24h movement, volume, market cap and provider `last_updated`. The largest absolute 24h mover among fresh collection prices selects a market-discovery mission, not a buy signal. Attribution appears wherever the market data is shown. The 11 collection mints were checked against `/coins/list?include_platform=true` on 11 December 2026. Native SOL uses the official wrapped SOL mint.

Server caching is at most 60 seconds, with shared in-flight requests and timeouts. Sequential client polling stops on unmount. Missing/stale prices are labeled; live errors never substitute fixtures. A fetch timestamp does not establish underlying freshness. A failed image uses a letter fallback.

**Jupiter quote lens:** Preview Jupiter quote requests Swap V2 `/order` without a taker for 0.1 SOL into the chosen token; selecting SOL previews SOL → USDC. Mint decimals come from confirmed Solana `getTokenSupply`. Decimal arithmetic compares output with both CoinGecko USD prices. A 2% demo shortfall threshold, 180-second provider update policy and 30-second quote lifetime yield PASS/HOLD. It is always `advanced:false`: no swap signing, taker or execution endpoint exists.

The original standalone SOL → USDC guard uses onchain last-trade timestamps rather than aggregate market-update timestamps, and may return a different result. Its Live and Fixture modes remain separate. These thresholds are demo policy, not trading recommendations.

**How Solana Mobile is used:** this browser preview uses Wallet Standard to connect compatible Solana wallets and request message or transaction signatures. Native Android MWA/Seeker Connect, an official mobile template and installable APK are still pending. No player seed phrase/private key is collected.

## Other preview flows

- Two separately labeled fictional KITE/GLASS investigation cases demonstrate authority, sampled liquidity, holder, quote and freshness evidence. They are not safety assessments of real collection tokens. Full evidence is visible before playing; no risk warning depends on a game score.
- Start replay watch delivers a synthetic event after roughly seven seconds in the open tab. Local incidents persist/deduplicate. It is not a mobile background worker or push service.
- Camera QR scan uses browser BarcodeDetector when available; paste is the fallback. Frames are not uploaded. Arbitrary-token live risk investigation is not implemented.
- No model is called by this preview; synthetic traces are not presented as AI.

## Storage and security scope

Persistent local data is `~/.local/share/kerf-pocket/rewards.sqlite`, outside the served workspace, in a private directory with a mode-0600 database. It stores challenge/session hashes, games, ranks, public payout details, signed payout wire data and unfunded NFT asset-account seeds. It holds no player private key or funded treasury key. Keep it for restart and claim continuity. Browser tickets/auth sessions are local and network-separated; deleting storage loses local resume credentials. No database is committed or served.

The app accepts localhost same-origin requests only. Public deployment/native access requires a separately reviewed server/auth design. RPC genesis checks enforce the selected network. Provider credentials stay server-side; never use a `VITE_` prefix for a secret. Dependency audit currently reports nine moderate transitive findings in the Umi/web3.js stack without an npm-reported non-breaking fix; review SDK updates before production.

## Checks

```sh
npm test
npm run typecheck
npm run build
npm run test:controls
npm run test:market
npm run test:contest
npm run test:browser
npm run test:resilience
```

Install Chromium once if needed: `npx playwright install chromium`. Browser tests require both servers. `test:wallet` now runs the authenticated Hard contest flow. Tests never sign/broadcast an actual monetary payout.

Actual results this iteration:

- 44 unit tests passed, including wallet challenge signatures/replay rejection, Hard rules, authoritative score, request idempotency, network separation, first-ten/100-USDC caps, preview isolation, exact signed payout validation, duplicate prevention and confirmation-before-paid.
- Browser Hard flow used an explicit mock wallet with real test-key challenge signatures, processed legal server-authoritative moves to 1,000+ points, recorded only a preview milestone and restored state after reload. No user wallet, token transfer or payout was signed/broadcast.
- Easy mouse/touch/keyboard controls passed. Typecheck and production build passed.
- Both live network genesis hashes and official USDC mint decimals (6) were verified read-only. Earlier live CoinGecko collection prices/logos and a read-only Jupiter SOL → JUP comparison succeeded. The standalone onchain guard held missing trade timestamps. A Devnet NFT creation transaction was prepared but not broadcast.
- Real wallet approval, funded Devnet/Mainnet prize activation, a confirmed USDC payout, actual NFT mint, device-camera capture, Android push and APK installation remain unverified.

## What was newly built

Pocket shell and mobile navigation; token-icon puzzle with live market missions and Jupiter receipts; scanner, replay inbox and practice casefiles; browser wallet connection; Hard-only server-controlled play and signed logins; network selector; network-isolated first-ten prize ledger and operator-approved USDC payout preparation/confirmation; Hard Devnet NFT eligibility; tests, screenshots and demo documentation. Native APK and deployment/submission remain separate work.

See [DEMO.md](DEMO.md). Screenshots are in `screenshots/`; fonts/OFL licenses in `public/fonts/`.

## Where the 1,000-point reward appears

On reaching 1,000 current-run points, Token Trail opens a reward-status dialog and keeps a banner directly below the board. Close the dialog to keep playing; **Reward status** reopens it. Best is a local high score, not a prize entitlement.

- **Easy:** achievement only; no USDC or NFT reward.
- **Hard Preview:** verified achievement, explicitly no monetary prize. A preview cannot later be converted into a paid entry.
- **Ranked Hard:** a server reservation for an eligible first-ten wallet shows its rank and prize amount. Reservation is automatic: there is no extra player claim transaction. Payment awaits the configured prize-wallet operator's approval. After submission the player can check confirmation and open the Explorer receipt. Only a confirmed payment displays **Reward paid**.
- Reaching the score without a server reservation shows **No prize reserved**, never a claimable balance. Network and wallet changes clear the visible run eligibility.

The present contest remains inactive until rules, prize wallet funding and activation are configured. Devnet assets are test tokens. These UI changes do not activate or fund a contest.

## Token milestone tracking (token payout proposal)

New runs record the exact merged token that first takes the running score to 1,000 or above. This is the resulting tile of the crossing merge, not the highest token elsewhere on the board. Merge ordering is deterministic: rows top-to-bottom for horizontal moves, columns left-to-right for vertical moves; within each lane, start at the chosen movement edge. If several merges score on one move, the first crossing merge wins. The record includes tier, tile ID, move number, score before and score after. Subsequent moves preserve it. Hard records persist with the authoritative server game across retries and restarts. Old runs without this record say it was not recorded; Kerf does not guess.

The milestone dialog now shows the token identity and its curated mainnet mint. **Token-denominated prizes are a proposal, not an active payout feature.** No $10 token quantity or price is fabricated. The existing payout ledger and operator transaction continue to use USDC pending the operator's choice of price-lock timing, token funding and explicit rule activation. Mainnet token identities cannot be reused as Devnet reward mints; Devnet equivalents would need separate configuration and clear test labels. No automatic Jupiter swap or token purchase was added.

Validation for token tracking: 57 prototype unit tests passed; typecheck and production build passed. Tests cover exact/overshoot crossings, multiple-merge ordering, later-move immutability, old-run honesty and persisted/retried Hard game records. The browser contest test also checks the server-recorded token in the milestone receipt; its screenshot is `screenshots/milestone-token-receipt.png`.

## Functional Home and live workflows

Home now has a playable Token Trail entry, a moving game/reward ticker, a persistent **LIVE wallet watch**, live SOL/JUP/BONK token-check cards, scan/paste, quote guard and a separate collapsible synthetic practice library. The ticker follows the selected reward network, exposes pause/resume, pauses on hover/focus, and respects reduced motion. It explicitly says token-denominated $10 rewards are planned and not claimable.

The wallet form uses the original `/api/monitor` SQLite service and separate worker. Start/Stop/Resume persist server-side, and worker health, last successful cycle, live events and investigation traces refresh without another click. Browser navigation does not stop the worker or the status feed. Keep both the root app (`npm run start` after a build, or `npm run dev`) and root worker (`npm run worker`) running. Public addresses only; the watch form does not sign anything. The original five-active-wallet limit applies. Missing model configuration is visibly degraded; no scripted output is presented as AI.

Mint cards and pasted addresses open `/api/inspect`: manual, allowlisted read tools reused from the original monitor check confirmed mint authorities, CoinGecko onchain prices and a sample of pool reserves. Source links, retrieval times, unknown provider times and missing evidence remain visible. No holders or extensions are assumed assessed, and the screen never calls a token safe. Wrapped SOL's scan shortcut still opens the live quote guard. Camera scanning now falls back to a locally loaded QR decoder when native BarcodeDetector is absent; permission and actual device hardware are still required. Frames are not uploaded.

The `/api` proxy preserves the local browser-facing Host so same-origin POST checks remain enforced. Cross-origin requests are rejected. Keys stay in the root server configuration. The new inspection route accepts only a validated mint, runs at most two concurrent inspections, and has a bounded live-tool deadline.

Validation commands: `npm run test:home`, `npm run test:browser`, `npm run test:resilience`, `npm test`, `npm run typecheck`, `npm run build`. Home tests explicitly mock wallet-event/provider responses to test UI states; they do not create a production watch or fake a real payout. Separate live checks successfully read worker health and JUP mint authorities, CoinGecko token price and pool reserves. A physical camera, a new real inbound wallet transfer, AI completion and funded rewards remain unverified.

## Android APK

The Android project now exists at `../../mobile/android`. Build and install instructions are in [`../../mobile/README.md`](../../mobile/README.md). Android browsers and the official WebView shell register Mobile Wallet Adapter; the wallet signs only after device approval and receives the selected Devnet/Mainnet chain. Android Back closes dialogs or returns a section to Home. `npm run test:mobile` covers the WebView browser profile and is reported separately from a native emulator/device run. The app still uses server-side APIs and the separate worker. The new APK bundles offline screens and the Easy game; no USB is required to play. Live services still need a separately deployed HTTPS backend.
