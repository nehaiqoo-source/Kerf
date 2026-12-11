# Online service handoff — not deployed

The standalone game is packaged and does not require hosting. Enabling the online features requires a separately approved deployment. The operator's earlier instruction was: “Do not push, deploy, or submit without approval.” No public URL, paid resource or production credential was created.

## Service contract

| Routes | Existing implementation | Persistence |
| --- | --- | --- |
| `/api/check`, `/api/inspect` | Root Next server; bounded read-only tools | No extra database |
| `/api/monitor` | Root Next server plus separate worker | `KERF_DATA_DIR` SQLite persistent volume |
| `/market-api/*` | Pocket server market plugin | Bounded cache |
| `/contest-api/*`, `/reward-api/*` | Pocket server game/reward plugins | Separate reward/contest SQLite volume |

A reviewed deployment needs one stable HTTPS API origin routing these paths, a persistent worker and both SQLite stores on persistent volumes. The root Dockerfile/compose are a local deployment starting point, not a public authentication boundary. Pocket currently uses Vite server plugins, not a production public API gateway.

Before exposing it:

1. Choose the hosting account/provider, cost limit and HTTPS domain with the operator.
2. Add authenticated single-operator access for watch/event APIs and verify wallet authentication/replay protections for contest routes. CORS or an Android origin alone is not authentication. Do not embed a shared server secret in the APK.
3. Replace the current loopback-only checks with a reviewed HTTPS/proxy/origin configuration; allow the Android asset origin explicitly for CORS, including preflight and required methods/headers. Keep response and request size/rate/concurrency limits. Do not simply remove the local guards or change CORS to `*`.
4. Put CoinGecko/Jupiter/RPC/model credentials in server environment only. Configure persistent paths/backups and worker health/restarts. Keep contests disabled unless prize rules, funding and operator wallet approval are separately ready.
5. Verify live endpoint access and authentication from a physical Android/Seeker device before setting the public `VITE_KERF_API_BASE_URL` and rebuilding the APK.

The app's service adapter is prepared for an HTTPS origin, but it is not a claim that the current local services are production ready or already hosted. APK installation and offline play do not depend on completing this handoff.
