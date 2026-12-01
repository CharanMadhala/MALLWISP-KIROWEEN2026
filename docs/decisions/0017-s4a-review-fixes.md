# 0017: S4a review fixes

- **Date:** 1 December 2026
- **Status:** Accepted (owner chose "all as recommended" on 1 December 2026). Roadmap I-06, follow-up to the S4a review (handover 2, section 5E).

## Decisions

1. **Total deadline.** `AI_TOTAL_TIMEOUT_MS` (default 20 s, 1 to 60 s) covers retries and failover. Each attempt's timeout is cut to the time left. After the deadline only the scripted provider runs. Worst case was about 50 s before.
2. **Gateway model.** New `AI_GATEWAY_MODEL`, used only by the Gateway. When the Gateway is the primary provider and the variable is blank, `AI_MODEL` is used. As a fallback behind another provider, the Gateway is skipped unless `AI_GATEWAY_MODEL` is set.
3. **Call budget.** A global per-instance cap (300 calls per 10 minutes) sits behind the per-session budget, so a client that invents session IDs is still limited. It is in memory per function instance, so real protection still needs Netlify rate-limiting rules (I-16).
4. **Refunds.** The budget slot is given back only for timeout, unavailable and rate-limited failures. If any provider returned a reply that failed validation, the slot stays spent, even when the scripted provider then fails last.
5. **Header.** All function responses carry `x-content-type-options: nosniff`.

## Consequences

- `AiEnv` gains `gatewayModel` and `totalTimeoutMs`; `AiResult` failures gain an optional `badReply`.
- The numbers (20 s, 300 per 10 minutes) are proposed defaults, not measured. The Netlify function timeout is still unverified (I-16).