# Kerf Pocket

**A second look before you swap.**

The current **Seeker Mobile Apps** entry is a native Kotlin/Jetpack Compose token puzzle with live CoinGecko market missions, camera/mint evidence and wallet-signed game receipts.

- [Install the native Android APK](https://github.com/nehaiqoo-source/Kerf/releases/download/v0.4.0/kerf-native.apk)
- [Native app setup, CoinGecko/Solana Mobile usage and screenshots](mobile/README.md)
- [Actual native validation](mobile/NATIVE-VALIDATION.md) · [Demo script](mobile/NATIVE-DEMO.md) · [Submission fields](docs/MOBILE-SUBMISSION.md)

The native APK uses a deployed read-only HTTPS proxy; no laptop is needed. Hard reward runs can claim devnet test KERF tokens and a winning NFT after 1,000 server-verified points; mainnet payouts remain inactive. It is a debug-signed test APK. The historical webshell is excluded from the mobile entry. The earlier AI-monitor research dashboard is preserved below; its model key is not configured and it is not claimed as the native app's functionality. Only one mobile-track entry is being prepared. No Trading submission was changed.

---

# Kerf research dashboard (earlier workflow)

**A second look before you swap.**

Kerf monitors public Solana wallets and investigates new confirmed SPL token receipts. A separate worker persists activity in SQLite, chooses bounded read tools through a configured model, and records an incident or the reason no alert was needed. The dashboard can be closed while the worker runs.

The independent SOL → USDC quote guard remains a second workflow. It compares Jupiter's estimate against **both** CoinGecko USD prices. PASS may advance a paper intent; HOLD cannot. Kerf monitors risk, not profit opportunities. There is no wallet connection, private key, signing, broadcast, payment, or real execution endpoint.

Built for the **Superteam × CoinGecko Long Tail AI Agents** track, separately from the existing Trading submission. No Trading project files were accessed or modified.

## Setup: app and worker

Requires **Node.js 22.13+**, npm, and a local filesystem that supports SQLite locking. Validated with Node 26.14.0. Keep the demo bound to loopback; this is a single-operator MVP without multi-user authentication.

```sh
cd /Users/ankitkhandelwal/Kerf
npm ci
# Only create the environment file if you don't already have one:
test -f .env.local || cp .env.example .env.local
```

Edit `.env.local`; keep credentials out of chat, screenshots, and version control:

| Variable | Purpose |
| --- | --- |
| `COINGECKO_API_KEY` | CoinGecko Pro key with on-chain access; sent only to `pro-api.coingecko.com` in its auth header |
| `JUPITER_API_KEY` | Jupiter server key in `x-api-key`; quote-only keyless access may also work |
| `KERF_MODEL_API_KEY` | Key for your selected tool-capable model provider |
| `KERF_MODEL_BASE_URL` | OpenAI-compatible API base, including `/v1` where your provider requires it; HTTPS, or loopback HTTP for local development |
| `KERF_MODEL_NAME` | Your provider's tool-capable model ID |
| `SOLANA_RPC_URL` | Optional RPC HTTP URL; unset/placeholder uses public Solana mainnet RPC |
| `KERF_DATA_DIR` | Optional persistent directory; unset/placeholder uses `./data` |
| `KERF_POLL_INTERVAL_MS` | Optional worker interval, bounded to 3–60 seconds; default 15000 |

No credentials use `NEXT_PUBLIC_`. `.env.example` contains placeholders only. The compatible model must support Chat Completions function tools, `tool_choice: auto`, tool response messages, and JSON-object output. Unsupported model/provider behavior produces a visible incomplete run, not a scripted fallback. `OPENAI_API_KEY` is an optional key fallback when `KERF_MODEL_API_KEY` is unset. Configure the model name explicitly.

Run in two terminals:

```sh
npm run dev -- --hostname 127.0.0.1
```

```sh
npm run worker
```

Open [localhost:3000](http://localhost:3000). Add a public wallet and click **Start Watch** once. Initial setup records current cursors. Later receipts arrive automatically. Stop pauses a watch; already-claimed read-only investigations may finish. Browser closure does not stop the worker. Stop the worker process to stop background work. Restart **both processes** after changing environment credentials.

For a production build locally:

```sh
npm run build
npm run start -- --hostname 127.0.0.1
# Separate terminal:
npm run worker
```

The original immediate checker is at [/quote](http://localhost:3000/quote). On the dashboard, **Quote investigation** queues a proposal for the agent; its code-enforced outcome is also stored in `paper_intents`.

## Persistent volume

App and worker must use the **same** `KERF_DATA_DIR`, e.g. `/absolute/path/kerf-data`. SQLite uses WAL, foreign keys, a busy timeout, and atomic job/cursor/result writes. The dashboard is not a worker or scheduler.

`compose.yaml` provides app and worker services sharing the named `kerf-data` volume, local-only port publication, and `restart: unless-stopped`:

```sh
docker compose up --build
```

Container startup is provided as a runnable configuration; consult validation notes for whether it was actually tested. Do not put the SQLite file in `.next`, a temporary serverless filesystem, a public directory, or an unreliable network filesystem. Do not scale this SQLite demo to multiple worker replicas. The database worker lease rejects concurrent workers; after a hard crash, its ownership lease may take 30 seconds to expire. A claimed investigation becomes recoverable after its 90-second job lease.

## Watcher, detection, and recovery

- Polls confirmed `getSignaturesForAddress`, fetches `getTransaction` with `jsonParsed` and transaction version support through v0. Tracks the wallet **and discovered owned token accounts** for both SPL Token programs. Polling only the wallet would miss some SPL transfers.
- Initial setup records each existing stream's cursor without treating historical balances as new receipts. Newly discovered accounts scan from the watch's baseline slot. Closed known accounts remain tracked.
- Signature pages are staged durably. The scan head and `before` pagination checkpoint survive restarts; the main cursor advances only after the old cursor or a verified initial floor is reached. Missing continuity raises an error instead of silently skipping history.
- Computes net raw balance changes per mint across owned accounts with BigInt. Internal transfers between the wallet's own accounts do not create net receipts. Token balance ownership must be explicit. A newly appearing owned account needs a zero pre-lamport baseline; ambiguous parsing/ownership is recorded as Insufficient Data rather than guessed.
- Wallet/signature transaction IDs and event IDs are unique. Staging and cursor advancement are atomic. Incidents and paper intents are unique per event. Repeated pages and worker retries do not duplicate them.
- Parsed activity without a relevant receipt records its reason in the activity audit. Temporarily unavailable transactions stay queued with persisted exponential backoff, capped at five minutes between attempts. Unsupported or unavailable evidence is never called safe.
- Investigations have durable claims, partial tool traces, and bounded retries. Crashed claims are recovered after lease expiry; earlier runs remain marked interrupted. At most three automatic investigation attempts, with backoff, then an explicit Retry action is available.
- Worker heartbeat is separate from each wallet's last successful poll. The UI also shows model availability, actual holder endpoint access, poll errors, and pending activity.

Demo limits: five active watches, 24 currently owned token accounts per wallet, one signature page per known stream per cycle, up to 12 parsed transaction jobs and two investigation jobs per cycle. An account-limit error stops that watch's successful-poll status; it does not silently claim full coverage.

## Real agent loop

One server-configured model receives a structured event and typed function definitions. It chooses tool order and follow-ups with `tool_choice: auto`; there is no fixed live tool script. Arguments are validated and restricted to the event's mint or unchanged proposal amount. The only investigation tools are:

| Read tool | Evidence |
| --- | --- |
| `inspect_mint` | Confirmed mint/freeze authorities, decimals, token program, and observed slot from Solana RPC |
| `get_token_price` | CoinGecko on-chain USD price and provider trade time when present |
| `get_pool_liquidity` | Up to 20 sampled CoinGecko pools and largest reported reserve; not total liquidity or executable depth |
| `get_holders` | Top reported holder concentration and provider update time, when endpoint access/coverage permits |
| `check_quote` | Existing SOL → USDC Jupiter/CoinGecko deterministic guard |

Receipt investigations need authority and pool evidence. Optional price or holder follow-ups are chosen by the model. Quote proposals permit only the unchanged quote check; they do not routinely call every token tool. The tool runner rejects external write operations and arbitrary URLs/mints. RPC methods themselves are allowlisted read methods.

Limits: **6 tool calls, 8 model turns, 45 seconds**, one retry per model request, 12-second model-request and 8-second provider-request timeouts. A stop/timeout never becomes a successful run. Trace steps are persisted as they finish.

Provider metadata is untrusted data. Token/pool names, holder labels, and arbitrary provider text are not forwarded as instructions; typed parsers retain only needed fields. The model is instructed to treat all tool/event content as data. Structured summaries and citations are validated. Model prose cannot introduce numeric quantities, invented fact references, safety guarantees, or a direct contradiction of a HOLD. All figures are rendered from validated code facts, with source links, LIVE/REPLAY labels, retrieval time, and provider time separately.

Code computes risk thresholds and final policy. Demo review signals are active mint/freeze authority, largest sampled pool reserve below **10000 USD**, or a reported holder at/above **35%**. Holder addresses may be pools, treasuries, or programs; concentration does not prove malicious intent. Holder evidence older than 15 minutes is incomplete. Token-2022 extension behavior is not comprehensively assessed. Missing evidence or timestamps produce **Insufficient Data**, not a safety label. A no-alert result says only that no configured threshold triggered in the collected checks.

The model cannot override the policy or advance a HOLD. A paper proposal is re-evaluated at the database write, so a quote that expires while the model is working cannot advance. No real funds move.

## LIVE and REPLAY

Mode is recorded independently on the **trigger**, **each evidence source**, and the **investigation driver**.

- **LIVE watch:** confirmed chain activity, real providers, real model. If the model is not configured or fails, the run is visibly incomplete. No fallback to scripted AI.
- **REPLAY, default:** automatically delivers a labeled synthetic receipt after the worker establishes the watch. Tools return synthetic evidence and the deterministic replay driver is explicitly **not AI**. It is reproducible without a model key. One synthetic receipt is emitted per replay watch and is not re-emitted on restart.
- **REPLAY with real AI and LIVE evidence:** enable the checkbox. The trigger is still explicitly synthetic, with a separate demo wallet and USDC target. The configured real model chooses actual provider tools. Every fact is labeled LIVE; absent model access remains incomplete. This allows judging the real agent without waiting for a new on-chain transfer. It is never presented as a newly observed wallet receipt.

Synthetic receipt fixture: 25000000 raw units, six decimals; active synthetic mint authority, sampled reserve 500 USD, and reported holder concentration 42%. Quote replay uses synthetic SOL/USD 150 and USDC/USD 0.999, with 6% shortfall before base-unit rounding. Relative fixture timestamps use the replay clock and are not live market observations. The in-app fixture specification discloses these values.

## How CoinGecko API is used

[Data provided by CoinGecko](https://www.coingecko.com/en/api).

The server uses the Solana network and mint addresses:

```text
GET /api/v3/onchain/simple/networks/solana/token_price/{mints}
GET /api/v3/onchain/networks/solana/tokens/{mint}/pools
GET /api/v3/onchain/networks/solana/tokens/{mint}/top_holders
Host: pro-api.coingecko.com
Header: x-cg-pro-api-key
```

Prices drive the independent swap comparison; pools and holder concentration provide investigation evidence. Holder access is probed and displayed before exposing it as a usable model tool. Endpoint access was actually confirmed for USDC with the available key; other tokens may have no coverage. Raw provider bodies, keys, and auth headers are not stored in traces.

Provider update/trade time is distinct from retrieval time. The current simple-price response did not supply trade timestamps, and pool reserves did not expose an update timestamp. Kerf preserves that gap and does not claim freshness from a new HTTP fetch. See [live validation](docs/VALIDATION.md), [provider smoke](docs/provider-smoke.json), and [typed live tool smoke](docs/tools-smoke.json).

References: [prices](https://docs.coingecko.com/reference/onchain-simple-price), [token pools](https://docs.coingecko.com/reference/top-pools-contract-address), [holders](https://docs.coingecko.com/reference/top-token-holders-token-address).

## How Solana is used

Confirmed wallet and token-account activity, parsed pre/post token balances, and mint authority inspection come from Solana RPC. Jupiter Swap V2 [GET /order](https://developers.jup.ag/docs/api-reference/swap/order) uses the mainnet mints below, raw amounts, and **no taker**. Non-null transaction payloads are rejected; no execution method exists.

| Asset | Mainnet mint | Decimals |
| --- | --- | --- |
| Wrapped SOL (quote identifier for SOL) | `So11111111111111111111111111111111111111112` | 9 |
| Circle USDC | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | 6 |

The decimals were verified against mainnet parsed mint accounts. Addresses are validated as canonical Solana public keys. No wrapping or token transfer is performed.

The quote guard uses decimal.js with 60 significant digits:

```text
expected USDC = input SOL × CoinGecko SOL/USD ÷ CoinGecko USDC/USD
shortfall % = (expected USDC − quoted USDC) ÷ expected USDC × 100
```

USDC is never assumed to equal $1. The 2% demo threshold is configurable in the immediate checker and fixed at 2% for queued demo proposals; it is not a trading recommendation. Raw normalization uses 9/6 decimals and comparison occurs before display rounding. Quotes expire at provider expiry or Kerf's 30-second local lifetime, whichever is earlier. CoinGecko price trade times must be present and within 120 seconds, retrieval within 30 seconds, with five-second future-clock tolerance. Fetch time is not proof of underlying price freshness. A quote is an estimate, not a guaranteed fill.

## Validation commands

```sh
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
npm run smoke:providers
npm run smoke:tools
npm run smoke:replay
npm run smoke:watcher
npm run smoke:ai
# Requires an app running on port 3000:
npm run smoke:live
```

Browser tests launch their own production app and worker on **port 3001**, use a separate SQLite directory under ignored `test-results/`, and intentionally disable the model key to avoid paid calls. They still exercise an actual worker process. The isolated replay smoke opens no dashboard, stops/restarts the worker, and checks event/incident deduplication.

`smoke:ai` exits 2 if model configuration is absent and does not fake an AI success. When configured, it uses synthetic receipt/quote triggers, the real model, and live read tools; a report preserves the actual selected tool sequence. Incomplete model runs exit 3. `smoke:live` exits 2 on provider retrieval failure and 3 on unresolved quote freshness/validity.

## What was built during the hackathon

The original standalone quote checker, decimal policy, provenance receipt, responsive motion UI, fixtures, and tests were built in this previously empty Kerf workspace. This extension adds the independent background worker, durable SQLite watchlist/cursors/jobs/leases, owned-account receipt detection, real configurable agent loop and read tools, incident/no-alert traces, persistent paper intents, three-way provenance labels, replay delivery, worker health, volume configuration, and restart/browser integration tests. The Trading submission was not reused.

See the [under-three-minute demo](docs/DEMO.md), [validation report](docs/VALIDATION.md), and screenshots in `docs/screenshots/`.

## Known limits and current readiness

The user deferred model credentials. Real provider reads and deterministic replay can be verified now; **a live AI-selected investigation has not been validated without that key**. Missing model access stays visible. Current provider timestamps can also make a genuine live quote HOLD or an investigation Insufficient Data.

This MVP is local and single-operator. It has no Telegram, multi-user auth, billing, extra chains, persistent-volume backups, or comprehensive Solana instruction/extension analysis. RPC pruning, unsupported transaction versions, newly created/closed accounts between polls, indexing delays, and rate limits can limit coverage; no complete risk-detection or safety guarantee is claimed. Keep the worker process/supervisor and volume running; it is not a serverless background task. The UI shows only the latest 30 events/runs and 30 staged transaction audit entries.

No push, deployment, or submission was performed. Container configuration requires its own validation before deployment.

The separate Pocket prototype now connects its Home watch form and live inbox to this app's existing `/api/monitor` service and persistent worker. A read-only `/api/inspect` route reuses the typed mint-authority, token-price and pool-liquidity tools for manual token checks; it is explicitly not an AI investigation or a safety label. See `prototypes/risk-grid/README.md` for the Home/game ticker and browser checks. No Trading submission code, deployment or submission was changed.

Kerf Pocket also has a local Android APK project under [`mobile/`](mobile/README.md), generated with the official Solana Mobile WebView shell. Build with `npm --prefix mobile run build:android`; the result is `mobile/artifacts/kerf-pocket.apk`. It uses Mobile Wallet Adapter, camera permission, game-safe swipes and Android Back handling. The standalone build bundles the screens and Easy game, which work without a laptop or USB. Live services require a separately hosted backend; no public hosting, production signing or store submission has been performed.
