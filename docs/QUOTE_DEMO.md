# Kerf: 90-second demo

Before recording: run `npm run build && npm run start`. Set real server-side keys if available and run `npm run smoke:live`. Use 1 SOL and the default 2% policy. Avoid displaying `.env.local` or terminal secrets.

**0–15 seconds:** “Kerf: a second look before you swap. An agent can get a quote, but it should independently check that quote before proceeding. This demo uses SOL to USDC.” Select **Live**, click **Check Once**.

**15–35 seconds:** If both providers respond, show the live receipt. If freshness timestamps, keys or data are unavailable, show the actual HOLD: “A real quote and prices can still HOLD if their freshness cannot be verified. Kerf holds rather than substituting sample prices.” Never call a fixture a live result. A live HOLD due to missing provider time is also the correct result; explain its reason.

**35–55 seconds:** Explain the receipt: “Expected USDC uses both CoinGecko USD prices, including USDC's actual reference price. We compare that with Jupiter's estimated output. The threshold is an editable demo policy. Retrieval and provider timestamps are shown separately. A quote is not a guaranteed fill.”

**55–70 seconds:** Switch visibly to **Fixture Demo**, choose **PASS · 1% shortfall**, and Check Once. “These prices are synthetic. With this reproducible within-policy quote, only the simulated step advances.”

**70–85 seconds:** Choose **HOLD · 6% shortfall**, Check Once. Point at `SHORTFALL_EXCEEDED` and **Simulated step did not advance**. “The quote fails the 2% policy. HOLD cannot advance. Kerf has not blocked a real on-chain swap.”

**85–90 seconds:** Briefly click Start Watch, then Stop Watch. “The same proposal can be rechecked every 30 seconds, for at most five minutes. No wallet, transaction, or signing is involved.”

Screenshots in `docs/screenshots/` are captured by the browser tests. `04-live-check.png` shows an actual Live-mode attempt, which may be HOLD; consult the validation report before describing it.
