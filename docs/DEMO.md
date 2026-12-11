# Kerf judge demo — 2 minutes 45 seconds

Prepare: start app and worker on the same persistent SQLite directory. Run provider/tool smoke commands. For real AI, configure a tool-capable model and run `npm run smoke:ai` first; never claim an AI success if that report is blocked or incomplete. The wallet-monitor dashboard is `/`; the independent quote console is `/quote`.

**0:00–0:25 — Start once**

“Kerf gives public Solana activity a second look. It monitors risk, not profit, and cannot sign or move funds.” Show worker heartbeat and its last successful cycle. Paste a public wallet and click **Start Watch** in LIVE. Explain that initial setup records the cursor instead of alerting on old balances.

If waiting for a real receipt would slow the demo, switch visibly to **REPLAY**. With a verified model key, enable **Investigate replay trigger with real AI and LIVE evidence**; show the trigger/evidence/driver labels. Without a model key, leave deterministic replay selected and explicitly say: “This is a deterministic integration replay, not AI.” Do not present it as the final real-agent demonstration.

**0:25–0:50 — Event arrives without another click**

Click Start Watch once for the replay wallet. Navigate away from the dashboard briefly. Return after the next worker cycle. The worker emits the synthetic receipt automatically and persists its investigation. Point out that the worker, not a browser timer, delivered the event. For repeat demonstrations use a clean isolated demo data directory; a replay watch intentionally emits only once across restarts.

**0:50–1:45 — Open investigation and incident**

Open the investigation. Show the structured trigger, the driver label, the actual chosen tool sequence, and a numeric fact with its source link, LIVE/REPLAY badge, retrieval time, and provider time. “The model chooses relevant tools and follow-ups. Code computes and enforces policy. Missing ownership or evidence becomes Insufficient Data, not a safe-token label.” Show any authority/liquidity/concentration finding and the incident. A no-alert case is also recorded, with its limited meaning explained.

For replay with real AI, show the live provider facts and the synthetic trigger independently. For deterministic replay, point to “not AI.” If a model request fails, show its incomplete status and partial trace rather than narrating a fabricated result.

**1:45–2:25 — Quote HOLD as the second workflow**

Queue a quote investigation, or open `/quote` for an immediate receipt. Explain expected USDC uses both CoinGecko USD prices and Jupiter's raw quote with correct mint decimals. Show an actual LIVE HOLD (freshness is currently unavailable) or visibly select Fixture Demo/REPLAY for the reproducible excessive-shortfall HOLD. Point out “No paper intent advanced” or “Simulated step did not advance.” No actual wallet transaction was blocked.

**2:25–2:45 — Reliability and limits**

Show persisted event IDs and worker health. Explain restart-safe cursors and incident deduplication; the isolated worker smoke report demonstrates delivery without a dashboard and no duplicate after restart. “Every figure has evidence. Missing data stays missing. No keys or funds enter the workflow.”
