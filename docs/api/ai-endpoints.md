# AI endpoints (S4a, roadmap I-06)

Status: built and verified offline on fixtures. No live provider has ever been called. Since S6 (roadmap I-17a) `extract.mts` and `health.mts` load the real taxonomy from `data/mall/hollow-moon/categories.json` through `src/server/ai/taxonomy-source.ts` (`loadTaxonomy`); if it fails validation the endpoints answer `config`. `location.mts` passes the landmark and store ids (`loadKnownIds`). Tests use the scripted provider only. The live-provider check (I-17b) is pending the owner's key. Code: `src/server/handlers/`. Wrappers: `netlify/functions/*.mts`. Choices: `docs/decisions/0014-s4a-ai-adapter-choices.md`.

Netlify serves each wrapper at its default path: `/.netlify/functions/extract`, `/.netlify/functions/location` and `/.netlify/functions/health`. No `netlify.toml` change was made, so there is no `/api/...` alias yet.

## Response shape

Success: `{ "ok": true, "data": ... }`. Failure: `{ "ok": false, "error": { "code", "message" } }`. Responses carry `cache-control: no-store`. Messages are plain language and never contain keys, user text or provider details.

| Code | HTTP status | Meaning |
|---|---|---|
| `bad_request` | 400 | Invalid JSON, wrong shape, unknown field, empty or over-long text |
| `method_not_allowed` | 405 | Wrong HTTP method (`allow` header set) |
| `payload_too_large` | 413 | Body over 8 KB |
| `blocked` | 422 | The provider refused the request |
| `rate_limited` | 429 | Client rate limit, provider rate limit, or call budget used up. A `retry-after` header is set for the client limit |
| `invalid_output` | 502 | Every provider answered with output that failed schema validation |
| `unavailable` | 503 | No provider could answer (including the scripted one, for unrecorded input) or the client left |
| `config` | 503 | Missing taxonomy or provider configuration |
| `timeout` | 504 | Providers timed out |

On any failure the app keeps the shopper's input and offers the manual path.

## POST extract

Two request kinds (strict objects, extra fields are rejected):

```json
{ "kind": "extract", "sessionId": "session-0001", "text": "I need running shoes under 4000" }
```

```json
{ "kind": "clarify", "sessionId": "session-0001", "itemKey": "item-1", "itemText": "Gift", "answer": "for my sister" }
```

- `sessionId`: 8 to 64 characters of `A-Z a-z 0-9 _ -`. `itemKey`: 1 to 64 characters of `A-Z a-z 0-9 _ . -`.
- `text` and `answer`: at most 1000 characters. `itemText`: at most 300. Control characters are stripped and whitespace collapsed before use.
- Success `data`: `{ result: { items, unsupported }, meta, promptVersion }`.
  - Item: `name`, `category` (taxonomy ID or `unsupported`), optional `subcategory`, `brands`, optional `budgetRupees`, `attributes` (only keys and values the category allows), optional `useCase` and `notes`, `clarifications`.
  - `meta`: `provider`, `model`, `attempts`, `durationMs`, `fallbackUsed` (true when a later provider answered or the environment failed closed to scripted).
- Budget per session: 1 extraction, 2 clarifications per `itemKey`. A call that fails because the AI timed out, was unavailable or was rate limited is given back, so a retry is possible. A reply that fails validation keeps the slot spent. A global per-instance cap (300 calls per 10 minutes) also applies, so new session IDs cannot bypass the budget; it answers a `rate_limited` busy message.

## POST location

```json
{
  "sessionId": "session-0001",
  "attemptKey": "attempt-1",
  "text": "I am near the lift",
  "candidates": [ { "id": "LM-UGF-LIFT-01", "name": "West lift", "floor": "UGF", "description": "West lift lobby" } ]
}
```

- `candidates`: 1 to 15 unique entries chosen by the caller (the deterministic pipeline of I-09). The answer may only contain these IDs. The handler also answers `bad_request` for any candidate ID that is not a landmark or store in the dataset (when the wrapper supplies the known IDs), and the app validates again against its own data.
- Success `data`: `{ result: { candidates: [{ id, confidence }], question? }, meta, promptVersion }`. `confidence` is `exact`, `probable`, `ambiguous` or `none`.
- Budget: 1 call per `attemptKey`.

## GET health

`data`: `{ status: "ok", provider, failedClosed, taxonomyLoaded }`. No secrets.

## Limits

- Body: 8 KB, read as a stream and cancelled when it passes the limit.
- Rate limit per client (the `x-nf-client-connection-ip` header, else `x-forwarded-for`): `AI_RATE_LIMIT_MAX_REQUESTS` requests (default 20) per `AI_RATE_LIMIT_WINDOW_SECONDS` (default 60). **In memory and per function instance: a soft limit only.** It is lost on a cold start and not shared between instances. Netlify rate-limiting rules are the real protection (availability unverified, I-16).
- Provider timeout: 8 s per request (`AI_TIMEOUT_MS`, 500 to 25000). Up to 2 retries for timeout, rate limit and unavailable; 1 retry for invalid output; none for config or blocked. One total deadline covers all retries and failover (\AI_TOTAL_TIMEOUT_MS\, 1000 to 60000, default 20 s); after it passes, only the scripted provider is tried. Every response carries \x-content-type-options: nosniff\.

## Client use (S4, roadmap I-07)

The assistant screen (src/features/assistant/http-service.ts) posts to `/.netlify/functions/extract` with `kind: extract` or `kind: clarify`, a per-tab session id kept in `sessionStorage` and an 8 second client timeout. It validates every answer again with Zod. Any failure becomes a typed reason (`unavailable`, `timeout`, `rate_limited`, `invalid`, `blocked`, `bad_request`). Only the exact demo prompt falls back to the built-in demo items. The real round trip to a live provider is not verified yet (next sprint).
