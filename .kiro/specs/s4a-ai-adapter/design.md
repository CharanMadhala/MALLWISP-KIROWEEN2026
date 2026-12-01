# Design Document: S4a AI Provider Adapter and Scripted Fallback

Roadmap: I-06. Mode: Initial. Requirements: `requirements.md`. Approved by the owner (batch approval, 2026-12-03).

## 1. Overview

Server-side TypeScript under `src/server/`. No React or DOM import. `src/domain` never imports `src/server`. Expected failures are values (`{ ok: false, error }`), never thrown. Only `zod` and platform `fetch`, `Request`, `Response`, `AbortController` are used. No live call is made in any test or run in this sprint: tests use the scripted provider or an injected fake `fetch`.

## 2. Files

| File | Responsibility |
|---|---|
| `src/server/ai/types.ts` | `AiProvider`, `GenerateOptions`, `AiResult`, `AiMeta`, `AiErrorCode` (`timeout`, `rate_limited`, `unavailable`, `invalid_output`, `config`, `blocked`) |
| `src/server/ai/env.ts` | Zod env schema and `loadAiEnv(source)`; fails closed to scripted for missing or unknown `AI_PROVIDER` (logs one line, no values) |
| `src/server/ai/taxonomy.ts` | `Taxonomy` Zod type (category id, subcategories, allowed attribute keys and values, aliases) |
| `src/server/ai/schemas.ts` | `buildExtractionSchema(taxonomy)`, `buildLocationSchema(candidateIds)`, and the JSON-schema form via `z.toJSONSchema` |
| `src/server/ai/http.ts` | `fetchWithTimeout(fetchImpl, url, init, timeoutMs)` using `AbortController`; maps status to error code (429 `rate_limited`, 5xx and network `unavailable`, abort `timeout`) |
| `src/server/ai/providers/gemini.ts` | REST `generateContent` with `responseMimeType: application/json`; key in the `x-goog-api-key` header, never in a URL or log |
| `src/server/ai/providers/gateway.ts` | Netlify AI Gateway through its OpenAI-compatible URL from `NETLIFY_AI_GATEWAY_URL`, bearer `NETLIFY_AI_GATEWAY_KEY`; only built when both exist |
| `src/server/ai/providers/local.ts` | OpenAI-compatible `/v1/chat/completions` at `LOCAL_AI_BASE_URL` |
| `src/server/ai/providers/scripted.ts` | Looks up a recorded answer by `(promptName, normalised input)` in `src/server/ai/scripted/*.json`; no network, no randomness |
| `src/server/ai/scripted/*.json` | Versioned recorded answers: demo extraction, one clarification, unsupported item, ambiguous location |
| `src/server/ai/generate.ts` | `generateStructured(schema, prompt, options)`: failover chain, retries, parse and validate, `meta` |
| `src/server/ai/retry.ts` | Bounded retry with exponential backoff and jitter (injectable sleep and random) |
| `src/server/ai/budget.ts` | Per-session call counter (1 extraction, 2 clarifications per item, 1 location per attempt) |
| `src/server/ai/rate-limit.ts` | In-memory sliding-window limiter, `AI_RATE_LIMIT_MAX_REQUESTS` (default 20), `AI_RATE_LIMIT_WINDOW_SECONDS` (default 60). A soft limit only: per function instance, not durable |
| `src/server/ai/sanitise.ts` | Strip control characters, trim, enforce length |
| `src/server/ai/log.ts` | `logAi(event)` with an allow-list of fields (code, schema name, prompt version, provider, attempt, ms). Never keys or user text |
| `src/server/prompts/extraction.ts`, `clarification.ts`, `location.ts` | Versioned templates (`PROMPT_VERSION` per file) |
| `src/server/handlers/extract.ts`, `location.ts`, `health.ts` | `(Request) => Promise<Response>`; Zod payload, body cap 8 KB, text cap 1000 chars, rate limit, budget, `{ ok, data }` shape |
| `src/server/handlers/respond.ts` | `ok()` and `fail()` helpers and status mapping |
| `netlify/functions/extract.mts`, `location.mts`, `health.mts` | Thin wrappers: build env, call the handler. No logic |
| `data/fixtures/valid/taxonomy-mini.json`, `taxonomy-alt.json` | Two small test taxonomies |

`tsconfig.node.json` `include` gains `netlify` so wrappers are type-checked; `src/server` is covered by `tsconfig.app.json` (`src`). `src/server` imports no `vite/client` types; tests load fixtures with `import.meta.glob`, as S2 does.

## 3. Flow

1. Handler reads the body (size cap before parsing), validates with Zod, sanitises text, checks the rate limit and the session budget.
2. It builds the prompt from a versioned template and the schema from the taxonomy (or the candidate set).
3. `generateStructured` tries providers in order: primary (from `AI_PROVIDER`), Gateway (only if both variables exist and it is not already primary), scripted. Each provider gets up to 2 retries on `timeout`, `rate_limited` or `unavailable`, with backoff `min(2000, 250 * 2^n)` ms plus jitter. `invalid_output` gets one retry, then moves to the next provider. `config` and `blocked` do not retry.
4. The text answer is parsed as JSON, then validated by the Zod schema. Failure is `invalid_output`. Nothing is repaired.
5. `meta` carries provider, model, attempts, duration and `fallbackUsed`.
6. Scripted is the last link and answers only recorded inputs. For any other input it returns `unavailable` and the handler returns `{ ok: false }` so the app uses the manual path.

When the primary provider is `scripted`, the chain is just scripted. With no variables set, `loadAiEnv` yields scripted.

## 4. Schemas

Extraction item: `name`, `category` (enum of taxonomy ids plus `unsupported`), `subcategory` (allowed for that category, optional), `brands` (strings), `budgetRupees` (positive number, optional), `attributes` (record limited to keys and values the category allows), `useCase`, `notes`, and `clarifications` (question strings). Top level: `items`, `unsupported` (strings). The per-category rule uses a discriminated union on `category`, so an unknown key or value fails. Location: `candidates` array of `{ id, confidence }` with `id` limited to the supplied set via `z.enum`, `question` optional. Confidence is `exact | probable | ambiguous | none`. Empty candidate set rejects at build time.

## 5. Security and privacy

Keys come only from the env object passed in, are sent only in headers, and never reach logs, errors or responses. User text is never logged. Untrusted text appears in the prompt inside a delimited block with an instruction to treat it as data. Output is rendered by clients as text only. Prompt injection cannot widen the schema because validation is deterministic.

## 6. Tests (all offline)

Per adapter with a fake `fetch`: success, 429, 500, timeout (fake timers or injected short timeout), malformed JSON, schema-invalid output, unknown category. Chain: order, Gateway skipped without variables, retry counts bounded, scripted last, `fallbackUsed`. Schemas from two taxonomies, unknown-ID rejection. Handlers: oversize body, bad JSON, control characters, rate limit, budget exhaustion, clarification rounds, injection text, no key in any log line (spy on `console`). Env: missing, unknown, valid. Property test with `fast-check`: for any generated taxonomy, any accepted value is an allowed taxonomy value. A grep-style test asserts no `src/domain` file imports `src/server` and no test calls the global `fetch`.

## 7. Local model (documented only)

Owner hardware: 16 GB RAM, no GPU. Recommend Ollama with a 3B to 4B instruct model (for example a Qwen2.5 3B or Llama 3.2 3B instruct build; the exact tag is the owner's to confirm when pulling), CPU only. An 8B model would be too slow. `AI_PROVIDER=local`, `LOCAL_AI_BASE_URL=http://localhost:11434`. Nothing is downloaded or run in this sprint.

## 8. Unverified facts

Netlify function timeout, credit quota and rate-limit rules availability (I-16); the Gemini model name for `AI_MODEL` and the Gateway's exact request shape (the OpenAI-compatible form is assumed from the docs and needs a live check by the owner); India latency. All recorded in docs and the decision file.
