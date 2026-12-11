# Kerf validation — persistent risk-monitor extension

Validated 11 December 2026 in `/Users/ankitkhandelwal/Kerf`, Node 26.14.0, npm 11.21.3. This workspace has no Git repository: `git status --short` reported “not a git repository.” No repository was initialized, no unrelated/Trading submission files were accessed or changed, and nothing was committed, pushed, deployed, or submitted.

## Automated and replay checks

| Check | Actual final result |
| --- | --- |
| `npm test` | PASS: 94 tests across 4 files |
| `npm run typecheck` | PASS |
| `npm run build` | PASS: production Next.js build with dashboard, monitor/health APIs, and `/quote` |
| `npm run test:e2e` | PASS: 11 Chromium/API tests with a separate real worker and isolated SQLite directory |
| `npm run smoke:replay` | PASS: automatic replay delivery with no dashboard opened; worker stop/restart kept one event and one incident |
| `docker compose config --quiet` | PASS: configuration validated; container image/runtime was not built or run |
| Configured-key scan of client assets and delivered docs | PASS: no configured credential found |
| `.env.example` | PASS: placeholder-only values; real `.env.local` preserved |

Decision tests cover PASS, exact/over threshold, decimal conversion, invalid/missing/stale evidence, quote expiry, malformed responses, HTTP failures/timeouts, HOLD gating, and browser Watch stop/no overlap. The new monitor tests cover owner-based raw balance detection, internal-transfer netting, explicit new-account baselines, missing ownership/status, ambiguous account reuse, signature/event deduplication, persisted pagination, missing cursor continuity, interrupted lease recovery, singleton worker ownership, deferred parsed transactions, missing evidence, no-alert reasons, tool selection on receipt/quote events, evidence-based follow-ups, HTTP tool protocol, tool/runtimes/retry limits, unknown tools, off-event inputs, ungrounded summaries, narrative-policy conflicts, model/API failures, independent trigger/evidence/driver labeling, and attempted paper-HOLD override.

Browser tests prove Start Watch once creates an automatic replay incident after leaving the dashboard, returning shows the full trace, queued quote HOLD persists without advancing a paper intent, missing live model remains incomplete, replay-with-live-AI never falls back to a scripted driver, malformed/cross-origin mutations are rejected, and the original quote UI still works on desktop/mobile with reduced-motion support.

The first browser pass exposed a legitimate browser-origin request being compared to Next's internal listener URL. The validation now uses the allowed loopback Host and rejects external origins; both the unit regression and real browser Start Watch flow pass. Final browser screenshots were visually reviewed on desktop/mobile.

The last parser hardening change (missing transaction execution status → ambiguous, not an assumed failed/no-alert transaction) passed the full 94-test unit suite, typecheck, and production build. The 11 browser tests passed on the same UI/workflow implementation before that isolated parser change; replay browser tests do not exercise live transaction parsing.

## Actual live provider checks

These are real network calls, separate from fixtures and mock model tests.

| Live check | Observed result |
| --- | --- |
| Confirmed Solana slot and parsed mint account | HTTP 200; confirmed slot and USDC decimals verified |
| CoinGecko Solana mint-address prices | HTTP 200; both SOL/USD and USDC/USD returned |
| CoinGecko token pool endpoint | HTTP 200; USDC pool data returned |
| CoinGecko holder endpoint access | HTTP 200 for USDC; access and typed holder parsing verified; coverage for other mints is not guaranteed |
| Typed `inspect_mint`, `get_token_price`, `get_pool_liquidity`, `get_holders` adapters | All returned `ok`, mode LIVE, with source facts |
| Actual watcher baseline against RPC | PASS: owned-token-account enumeration, cursor establishment and subsequent poll succeeded |
| Actual confirmed transaction parsing sample | PASS: an unambiguous positive USDC owner-balance delta was detected from a real confirmed parsed transaction |
| Jupiter V2 `/order`, no taker | Real quote returned through the unchanged guard; no transaction requested |
| Immediate quote smoke | HOLD / exit 3 because provider price time is unknown; no paper/simulated advancement |

Artifacts: [provider-smoke.json](provider-smoke.json), [tools-smoke.json](tools-smoke.json), [watcher-smoke.json](watcher-smoke.json), [live-smoke.txt](live-smoke.txt).

The confirmed parsing sample was selected explicitly for a smoke test. It is **not claimed as a newly arrived transaction for a user watch or as an AI-selected investigation**. The live baseline address is a deterministic demo public address; the requests and returned cursor are actual mainnet RPC data. No transaction was sent to create activity.

CoinGecko's simple-price response omitted per-token last-trade timestamps; the pool response did not expose its underlying update time. Kerf preserves those gaps. Successful retrieval is not proof of fresh market data. The quote guard holds, and wallet investigations can report Insufficient Data. No freshness policy was weakened.

## Real AI validation — deferred

The user explicitly chose to add model credentials later. No model key/name/base is configured. `npm run smoke:ai` actually returned **BLOCKED**, exit 2, `MODEL_NOT_CONFIGURED`, `liveAiValidated: false`. See [ai-smoke.json](ai-smoke.json).

The HTTP model adapter and bounded function loop are implemented and tested with clearly identified mock model responses. Deterministic replay is labeled `deterministic_replay (not AI)`. Neither is passed off as a live model result. A configured model can investigate a replay trigger with LIVE evidence, allowing verification without waiting for a real wallet receipt; this path currently remains incomplete rather than falling back.

After adding `KERF_MODEL_API_KEY`, `KERF_MODEL_BASE_URL`, and `KERF_MODEL_NAME`, restart app and worker and run `npm run smoke:ai`. Actual compatibility, model-selected tool order, output validity, and provider behavior still need that real test. No submission-readiness or real AI success is claimed before it passes.

## Persistent worker proof

[replay-worker-smoke.json](replay-worker-smoke.json) records an isolated worker-only run: no dashboard was opened; a replay receipt automatically arrived, used the three replay read tools, and created an ALERT incident. A second worker start on the same SQLite file left one event and one incident. Crashed in-flight lease recovery is separately verified in the unit suite with an expired lease.

The local app and worker were also started against the workspace's persistent `data/kerf.sqlite`. A labeled REPLAY watch was added once; it automatically generated one `replay:1:receipt-v1` event and one incident, with every tool source labeled replay and driver deterministic replay. Existing credentials were not changed. The worker remains a separate process from the Next.js app.

## Screenshots and demo

- [Immediate fixture PASS](screenshots/01-fixture-pass.png)
- [Immediate fixture HOLD](screenshots/02-fixture-hold.png)
- [Mobile quote HOLD](screenshots/03-mobile-hold.png)
- [Actual Live quote attempt](screenshots/04-live-check.png)
- [Automatic wallet replay and investigation trace](screenshots/05-wallet-replay.png)
- [Mobile wallet replay](screenshots/06-wallet-mobile.png)
- [2-minute-45-second demo script](DEMO.md)

Screenshot facts belong to the modes visibly labeled in each capture. The wallet screenshots come from isolated browser-test storage, not a fabricated live event or live AI run.

## Files changed in this extension

- Root dashboard: `app/page.tsx`, `app/globals.css`, `app/layout.tsx`; existing quote UI retained at `app/quote/page.tsx`.
- APIs: `app/api/monitor/route.ts`, `app/api/health/route.ts`; existing `app/api/check/route.ts` retained.
- Core: `lib/monitor/{types,store,rpc,detect,watcher,tools,policy,agent,replay,http}.ts`.
- Worker: `worker/main.ts`.
- Packaging: `package.json`, `package-lock.json`, `.env.example`, `.gitignore`, `.dockerignore`, `Dockerfile`, `compose.yaml`, `playwright.config.ts`.
- Tests: `tests/monitor.test.ts`, `tests/e2e/monitor.spec.ts`, quote tests updated for `/quote`.
- Smoke commands: `scripts/{provider-smoke.mjs,tools-smoke.ts,watcher-smoke.ts,replay-smoke.ts,model-smoke.ts}`; existing live-quote smoke retained.
- Documentation: `README.md`, this report, `docs/DEMO.md`, previous quote demo retained as `docs/QUOTE_DEMO.md`, live/replay smoke artifacts, refreshed quote captures and two new wallet captures.

Private `.env.local`, `data/`, build output, dependencies, and test storage are ignored and are not submission source artifacts. Persistent-volume backup, deployment hardening, full transaction/extension coverage, and a real model smoke remain limits described in the README. No Docker deployment was performed.
