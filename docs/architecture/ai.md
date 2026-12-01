# AI layer (S4a, roadmap I-06)

Status: built and verified offline on fixtures. No live call was ever made. Code: `src/server/`. Spec: `.kiro/specs/s4a-ai-adapter/`. Choices: `docs/decisions/0014-s4a-ai-adapter-choices.md`. Rules: `ai-and-data-integrity.md`.

**AI is never the database and never the routing engine.** The layer turns text into data that a Zod schema accepts, or fails. It never repairs output.

## Modules

| File | Role |
|---|---|
| `ai/generate.ts` | `generateStructured(schema, prompt, options)`: walks the provider chain, retries, parses JSON, validates, returns `{ ok, data, meta }` or `{ ok: false, error }` |
| `ai/providers/` | Gemini (REST), Gateway and local (OpenAI-compatible), scripted; `index.ts` builds the chain |
| `ai/schemas.ts`, `ai/taxonomy.ts` | Extraction schema built from any taxonomy; location schema built from the supplied candidate IDs; JSON-schema form for providers |
| `ai/http.ts`, `ai/retry.ts` | `AbortController` timeout, status mapping, bounded backoff |
| `ai/env.ts` | Zod environment validation that fails closed to scripted |
| `ai/budget.ts`, `ai/rate-limit.ts` | Per-session call budget plus a global per-instance cap; in-memory client rate limit |
| `ai/log.ts`, `ai/sanitise.ts` | Allow-listed log fields; control character stripping |
| `ai/runtime.ts` | `AiDeps` and `createAiDeps`: what a handler needs |
| `prompts/` | Versioned templates for extraction, clarification and location |
| `handlers/` | `(Request) => Promise<Response>` for extract, location and health |
| `ai/scripted/*.json` | Recorded answers for the demo prompt, one clarification, an unsupported item and an ambiguous location |

`netlify/functions/*.mts` only build the dependencies from `process.env` and call a handler. `src/domain` never imports `src/server` (a test checks this). `tsconfig.node.json` now includes `netlify` and uses `moduleResolution: bundler` so the wrappers type-check against the same extensionless imports as the app.

## Flow

1. The handler checks the method, the client rate limit and the body size, then validates the payload (Zod), sanitises text, and checks the taxonomy and the session budget.
2. It builds a versioned prompt (user text inside a `<user_text>` block that the system prompt calls data) and the schema.
3. Chain: primary provider from `AI_PROVIDER`, then the Gateway when both its variables and \AI_GATEWAY_MODEL\ exist (\AI_MODEL\ is used for the Gateway only when it is the primary), then scripted. Each live provider gets up to 2 retries (backoff 250 ms doubling, plus up to 100 ms jitter, capped at 2 s); invalid output gets 1 retry; config and blocked errors get none; scripted never retries. A total deadline (\AI_TOTAL_TIMEOUT_MS\, default 20 s) covers retries and failover; live providers stop at it and scripted still answers.
4. The answer is parsed as JSON and validated. Anything else is `invalid_output`.
5. `meta` says which provider answered and whether a fallback was used, so the UI can tell the user.

The scripted provider answers only recorded inputs. Any other input is `unavailable`, and the app uses the manual path.

## Security

Keys come only from the environment object, go only in request headers, and never reach logs, errors or responses. Logs carry only: event, error code, schema name, prompt version, provider, attempt, duration, budget kind and count. User text and session IDs are never logged. Prompt injection cannot widen the schema because validation is deterministic and unknown values are rejected.

## Not done yet

The proposed `data/mall/hollow-moon/categories.json` now exists and passes the real-taxonomy tests (`src/server/ai/real-taxonomy.test.ts`), including the scripted answers. The extraction handler is not wired to load it yet (planned for S4), so it still answers `config` when deployed. No live provider, model name, Gateway request shape or function timeout has been checked.
