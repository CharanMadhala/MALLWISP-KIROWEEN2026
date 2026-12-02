# 0014 - S4a AI adapter choices

- **Date:** 3 December 2026
- **Status:** Accepted by owner approval (S4a requirements, design and tasks, batch approval of 3 December 2026).

## Context and problem

Roadmap I-06 needs one adapter for Gemini, the Netlify AI Gateway, a local model and a scripted fallback, with schemas generated from the taxonomy, timeouts, bounded retries, rate limiting and a call budget. The taxonomy (I-03) does not exist, and no live model may be called in tests or autonomous runs.

## Options considered

1. **Sprint shape.** (a) Keep S4 whole. (b) Split I-06 into its own sprint S4a.
2. **Provider access.** (a) Vendor SDKs and `@netlify/functions`. (b) Plain `fetch`, `Request`, `Response`.
3. **Taxonomy before I-03.** (a) Wait. (b) Build the schema generator against test fixtures.
4. **Failed call and budget.** (a) Count every call. (b) Give a call back when the AI did not answer.
5. **Rate limit placement.** (a) After payload validation. (b) Before reading the body.

## Decision

- Split: S4a is I-06 only (1b). S4 keeps I-07 and I-13.
- Plain `fetch` and web-standard types, `zod` only, no new dependency (2b).
- Fixtures `data/fixtures/valid/taxonomy-mini.json` and `taxonomy-alt.json` (3b). I-06 stays unticked until the real-taxonomy check passes after S1.
- Budget refund on failure (4b): 1 extraction, 2 clarifications per item and 1 location call per attempt count only calls that produced an answer. The rule in `ai-and-data-integrity.md` is kept for normal flow.
- The client rate limit runs first, before the body is read (5b), to protect free credits cheaply. This differs from the order in design section 3.
- Rate-limit variable names: `AI_RATE_LIMIT_MAX_REQUESTS` (default 20) and `AI_RATE_LIMIT_WINDOW_SECONDS` (default 60), per client, **in memory, a soft limit only**: per function instance, not durable, not shared. Added `AI_TIMEOUT_MS` (default 8000, range 500 to 25000).
- Fail closed: a missing, unknown or incomplete `AI_PROVIDER` selects scripted and logs one line without values. A live provider needs its key (or URL) and `AI_MODEL`.
- Gemini key only in the `x-goog-api-key` header. Gateway through `NETLIFY_AI_GATEWAY_URL` plus `/chat/completions` with a bearer key.
- Scripted answers live in `src/server/ai/scripted/*.json`, keyed by prompt name and normalised input.
- `tsconfig.node.json` gained `netlify` in `include`, and moved from `nodenext` to `ESNext` modules with `bundler` resolution, so the wrappers can import the app's extensionless modules. Netlify bundles the functions with its own bundler.
- Local model recommendation (documented only; nothing was downloaded or run): **Ollama** with a **3B to 4B instruct model** on **CPU only** (owner has 16 GB RAM and no GPU). An 8B model would be too slow. The exact model tag is the owner's to confirm when pulling. Settings: `AI_PROVIDER=local`, `LOCAL_AI_BASE_URL=http://localhost:11434`, `AI_MODEL=<tag>`.

## Unverified facts (nothing here was checked live)

- The Netlify function timeout, the free credit quota and whether Netlify rate-limiting rules exist on the Free plan (roadmap I-16).
- The Gemini model name to use for `AI_MODEL`, and that the `responseJsonSchema` field accepts the schemas produced by `z.toJSONSchema`. Local validation is authoritative either way.
- The Gateway request shape (OpenAI-compatible path `/chat/completions` and `response_format: json_schema`) is assumed from the docs and needs a live check by the owner.
- Whether Ollama's OpenAI-compatible endpoint honours `json_schema` for the chosen model, and whether a 3B to 4B model produces output that passes the schema often enough.
  - Addendum (2 December 2026): checked live with Ollama 0.40.19 and `qwen2.5:3b` on CPU. `json_schema` is honoured and every reply passed Zod, but CPU latency is beyond the 8 s defaults and the content is often wrong. See `docs/testing/ollama-local-check.md`.
- Latency from India to any provider.
- Which header Netlify sets for the client IP in production (`x-nf-client-connection-ip` is assumed).

## Reasoning and trade-offs

- No SDK keeps the dependency list small and makes the fake `fetch` tests simple. Cost: provider request shapes are maintained by hand.
- A soft in-memory limit protects only a single warm instance. It is a courtesy, not a defence.
- The refund makes retry possible after an outage but means a failing provider is not counted in the budget. The budget caps successful answers, and the client rate limit still caps requests.

## Consequences

- `POST extract` needs a taxonomy. Until I-03 the deployed endpoint answers `config` (503) and the app must use the manual path.
- Later sprints use the handlers: I-07 (assistant) and I-09 (location).
- Updated: `docs/api/ai-endpoints.md`, `docs/architecture/ai.md`, `docs/setup/getting-started.md`, `docs/kiro-setup-overview.txt`, `.env.example`, `docs/roadmap.md` (I-06 only).
