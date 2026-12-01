Roadmap: I-06
Mode: Initial

> **Status: Approved by the owner** (batch approval of the sprint plan and "yes, continue", 2026-12-03). Decisions: S4 is split so I-06 is its own sprint `s4a-ai-adapter`; scripted provider only in tests and autonomous runs; `zod` only, no Gemini SDK, no `@netlify/functions` (plain `fetch`, `Request`, `Response`); rate-limit variable names `AI_RATE_LIMIT_MAX_REQUESTS` and `AI_RATE_LIMIT_WINDOW_SECONDS` finalised here (defaults 20 requests per 60 s per client, in-memory soft limit only); local model documented only (owner has 16 GB RAM, no GPU: Ollama with a 3B to 4B instruct model on CPU; an 8B model is too slow; nothing is downloaded or run in this sprint). Record: `docs/decisions/0014-s4a-ai-adapter-choices.md`.

**Verification scope.** I-03 (taxonomy) is not built. Schemas are verified against a small test taxonomy fixture only. I-06 is verified on fixtures only and stays unticked until the real-taxonomy test passes after S1.

# Requirements Document: S4a AI Provider Adapter and Scripted Fallback

## Introduction

Roadmap I-06. Builds the server-side AI layer: one adapter interface with Gemini, Netlify AI Gateway, local and scripted providers, failover, schemas generated from the taxonomy, timeouts, bounded retries, rate limiting and call-budget logging. Rules: `ai-and-data-integrity.md` sections 1, 2, 4, 8, 9, 10 and 11; `engineering-practices.md` sections 9, 10 and 11; `deployment.md`. Multi-agent workflow is allowed for this sprint. **AI is never the database and never the routing engine.**

### Objective

Give the app a safe, testable way to call a language model for extraction and clarification, with a scripted provider that answers the fixed demo scenario with no AI, so the demo and every automated test work offline.

### Dependencies and blockers

- I-02 parent: needs S0c (I-02c) for the app side only. The server code under `src/server/` does not need the router, so it can start after S0b.
- Taxonomy (`categories.json`, from I-03). **Planned approach (plan question 3):** the schema generator takes any taxonomy object. This sprint uses a small valid taxonomy fixture in `data/fixtures/valid/` and switches to the real file when S1 is verified. The sprint is not ticked until the real-taxonomy test passes.
- **Local development model:** documented only (see status note). Never downloaded or run here.
- New dependencies: `zod` (locked stack). No Gemini SDK: providers use `fetch` against REST endpoints, to keep the dependency list small and to make the scripted and fake-fetch tests simple (plan question 7).
- No live AI call in any test, CI run or autonomous run. Live checks are manual and owner-run.
- Netlify function timeout, credit quota and rate-limit availability are unverified (I-16). This sprint uses the 8 s default and a code-level rate limiter, and records both as unverified.

### Out of scope

The assistant UI and screens (I-07), the welcome screen (I-13), landmark resolution pipeline (I-09; this sprint ships only the provider call and the location schema), catalogue matching, routing, prompts for features not yet specified beyond the extraction and clarification examples, deploy, any Netlify configuration change, and any provider key in the repository.

## Requirements

### Requirement 1: Adapter interface

1. THE module SHALL expose `generateStructured(schema, prompt, options)` in `src/server/ai/`, returning a typed result `{ ok: true, data, meta } | { ok: false, error }` where `meta` has provider name, model, attempt count and duration, and where the error code is one of `timeout`, `rate_limited`, `unavailable`, `invalid_output`, `config`, `blocked`.
2. THE business logic SHALL depend on the interface only, never on a provider.

### Requirement 2: Providers

1. THE module SHALL provide four adapters: Gemini (REST, `MALLWISP_GEMINI_API_KEY`), Netlify AI Gateway (`NETLIFY_AI_GATEWAY_KEY`, `NETLIFY_AI_GATEWAY_URL`), local OpenAI-compatible (`LOCAL_AI_BASE_URL`) and scripted.
2. THE scripted provider SHALL answer the fixed demo prompt and a small set of recorded examples (extraction, one clarification, an unsupported request, an ambiguous location) from versioned fixture files, with no network and no randomness, and SHALL return `invalid_output`-free typed data.
3. THE provider choice SHALL come from `AI_PROVIDER` and `AI_MODEL` as listed in `ai-and-data-integrity.md` section 8, and a missing or unknown value SHALL fail closed to the scripted provider with a log line, never to a live provider.

### Requirement 3: Failover, timeouts and retries

1. THE order SHALL be the primary provider, then the Gateway (only if its variables exist), then scripted, on timeout, rate limit, server error or invalid output after bounded retries.
2. EACH request SHALL use an `AbortController` timeout of 8 s by default (configurable), with at most 2 retries and exponential backoff with jitter capped at 2 s, and no infinite loop.
3. THE result `meta` SHALL say which provider answered and whether a fallback was used, so the UI can tell the user.

### Requirement 4: Schemas generated from the taxonomy

1. THE module SHALL build the Zod extraction schema from the taxonomy: `category` is an enum of taxonomy IDs plus `unsupported`; subcategory and attribute keys and values only those allowed for that category; budget a number in rupees; `notes` free text; clarification questions; unsupported requirements list (`ai-and-data-integrity.md` section 4).
2. THE module SHALL build the location schema (candidate IDs, confidence `exact|probable|ambiguous|none`, optional question) with the candidate set supplied per call, and SHALL reject IDs outside it.
3. THE module SHALL also produce the JSON schema form needed by providers that support structured output.

### Requirement 5: Validation of AI output

1. EVERY response SHALL be parsed against its schema and rejected when malformed, incomplete or off-schema. Unknown category, attribute or ID values SHALL be rejected, not repaired.
2. INVALID output SHALL never change application state. The log SHALL hold a minimal privacy-safe record (error code, schema name, prompt version) and never keys or full user text.
3. THE clarification rule (at most two rounds per item) SHALL be enforced in the handler by counting rounds, not by the model.

### Requirement 6: Prompts

1. PROMPTS SHALL live in `src/server/prompts/` as versioned templates with explicit response formats, include only the needed context, tell the model to answer only with the schema, choose only from supplied IDs and ask when unsure, and carry a version constant that is logged.
2. THE sprint SHALL keep representative input and output examples per prompt in test fixtures.

### Requirement 7: Handlers, rate limiting and input safety

1. THE module SHALL provide handlers `(Request) => Promise<Response>` in `src/server/handlers/` for extraction and for location interpretation, with thin wrappers in `netlify/functions/*.mts` and the response shape `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
2. THE handlers SHALL validate payloads with Zod, limit body size and text length, strip control characters, and render nothing as HTML.
3. THE module SHALL rate limit per client in code (best effort, in memory, documented as not durable across function instances), using the variable names proposed in `.env.example`, `AI_RATE_LIMIT_MAX_REQUESTS` (default 20) and `AI_RATE_LIMIT_WINDOW_SECONDS` (default 60), finalised in this sprint.
4. THE module SHALL validate required environment variables at startup with Zod and fail closed.

### Requirement 8: AI-call budget

1. THE module SHALL count calls per journey session ID in development logs: 1 extraction, at most 2 clarifications per item, at most 1 location call per attempt. IF the budget would be exceeded, THEN THE handler SHALL return `rate_limited` and the app uses the manual path.

### Requirement 9: Tests

1. All tests SHALL use the scripted provider or a fake `fetch`. NO test SHALL contact a live model or the network.
2. Unit and integration tests SHALL cover: each adapter against a fake `fetch` (success, 429, 500, timeout, malformed JSON, schema-invalid output); failover order; retry bounds; schema generation from two taxonomies; unknown-ID rejection; clarification round limit; input limits and control character stripping; env validation; budget counter; scripted answers for the demo prompt; no key in any log line.
3. A property test (`fast-check`) SHALL assert: for any generated taxonomy, every value accepted by the generated schema is an allowed taxonomy value.

### Requirement 10: Configuration, documentation, boundaries

1. `.env.example` SHALL list variables with blank values only. No key is committed. Documentation SHALL go to `docs/api/` (contracts), `docs/architecture/ai.md`, and `docs/setup/getting-started.md` (new dependency `zod`, local-model instructions).
2. THE sprint SHALL leave `netlify.toml` unchanged, push nothing, deploy nothing, and tick I-06 only after verification on Node 24.

## Edge cases

Gemini key absent; Gateway variables absent; provider returns an empty string; provider returns valid JSON with an unknown category; prompt injection in user text ("ignore previous instructions", asks for a secret); very long input; request aborted by the client; two simultaneous requests from one session; local model not running.

## Open items for the owner

None blocking. Confirm later: the Gemini model name for `AI_MODEL` (unverified here; no live call is made), the Netlify function timeout and rate-limit availability (I-16), and the real-taxonomy check after S1.
