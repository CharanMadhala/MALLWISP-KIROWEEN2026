---
inclusion: auto
name: ai-and-data-integrity
description: AI responsibilities, output validation, catalogue matching, landmark resolution, provider adapter, prompts and data trust rules for MallWisp. Use when working on LLM calls, prompts, extraction, product matching, location interpretation, routing validation, fallbacks or any mall or catalogue data.
---

# AI and Data Integrity

Purpose: trustworthy AI behaviour, reliable mall data and correct navigation. **AI is never the database and never the routing engine.** Product behaviour is in `product.md`; dataset rules in `dataset-engineering.md`; mall structure in `mall-data.md`. Locked decisions: `raw_references/locked_decisions/06-ai-and-data-integrity.md`.

## 1. AI architecture and responsibility boundaries

Features that use AI: natural-language shopping extraction; clarification questions; product attribute interpretation; matching explanations; conversational start-location interpretation; user-facing phrasing. Everything else is deterministic.

| Responsibility | Owner |
|---|---|
| Understand natural-language requests | LLM |
| Extract shopping-list items | LLM + schema validation |
| Ask clarification questions | LLM, bounded by rules below |
| Interpret product attributes | LLM |
| Match products to the catalogue | Deterministic filter and ranking over catalogue data; the LLM may phrase explanations using only returned fields |
| Recommend relevant stores | Catalogue-based matching and ranking |
| Interpret conversational landmarks | LLM proposes candidate IDs; application validates |
| Confirm valid store, floor, landmark and node IDs | Application validation |
| Calculate routes and multi-stop order | Deterministic routing engine |
| Validate route connectivity | Deterministic logic |
| Calculate checkpoints and instructions | Deterministic logic |
| Recalculate routes | Deterministic routing engine |
| Session progress | Application state |
| Map rendering | Structured mall data |

AI must never become the authority for facts the application can verify from its own data.

## 2. Absolute rules

- Never invent stores, products, prices, floors, landmarks, coordinates, graph edges, routes or inventory.
- Reject any ID not present in the dataset, then ask for clarification or use the defined fallback.
- AI output never changes route state directly. No LLM approves or creates a route.
- Never claim live inventory or continuous positioning. Label demo prices, prototype store data and the schematic map.
- Make uncertainty visible; do not guess. Accuracy beats a confident-sounding answer.
- Prefer deterministic code when no language understanding is needed. Avoid unnecessary AI calls.
- Keep the user in control: they can correct items, clarify locations and confirm important decisions.
- The same store, product, price and location must never acquire conflicting values across screens.
- Validate at boundaries: user input, AI output, external APIs, stored session data.

## 3. Source of truth for each data category

| Data | Source of truth |
|---|---|
| Mall, floors, stores, facilities | Mall dataset in `data/` |
| Products, attributes, demo prices | Catalogue dataset in `data/` |
| Landmarks, aliases, pillar IDs | Landmark dataset in `data/` |
| Navigation nodes, edges, checkpoints | Graph dataset in `data/` |
| Shopping list, selections, journey progress | Application state (localStorage) |
| AI request and response shapes | Zod schemas in the codebase |

Mall data stays separate from reusable logic. Prices are labelled as demonstration prices. No live-inventory claims. No continuous-tracking claims.

## 4. AI output validation

Treat every AI response as untrusted input.
1. Define a schema for each AI call (Zod). Parse every response; reject malformed, incomplete or off-schema output.
2. Validate IDs against the dataset. Unknown IDs are rejected.
3. Never let invalid output modify critical state. Use safe defaults only where explicitly defined.
4. Request clarification when confidence is insufficient.
5. Log a minimal, privacy-safe record of validation failures for debugging; never log keys.

**Extraction schema:** a list of items, each with name, `category` (an ID from the catalogue taxonomy `categories.json`, or `unsupported`), subcategory (from the taxonomy), brand preference, budget (number in rupees), attributes (only keys and values allowed by the taxonomy for that category), use case, a free-text `notes` field for anything else, and zero or more clarification questions; plus a list of unsupported requirements. The schema enum is generated from the taxonomy, so the AI cannot invent categories and deterministic matching always receives known keys.

**Location schema:** candidate landmark IDs with confidence (exact, probable, ambiguous, none) and an optional clarifying question. The model must choose only from the candidate set supplied in the prompt; the application checks again.

**Clarification rule:** ask when a missing detail changes matching meaningfully; do not ask repeatedly; at most two rounds per item; then continue with a flagged best-effort entry.

## 5. Product and catalogue matching

- Match extracted requirements to the curated catalogue using category, attributes, brand preference, budget, style and use case, and store relevance.
- Support reasonable variation in names and natural-language descriptions (aliases and keywords in the dataset).
- Distinguish exact matches from approximate ones; never present an approximate match as exact.
- Preserve attributes and price information exactly as in the dataset.
- Ranking respects preferences: preferred brand first; price priority orders by price relevance; requested material or style prioritises matching attributes.
- Explain why a result matched using only dataset fields. Explanations are **templated** from the matched fields (for example "Matches: Nike, running, under ₹4,000"); they do not need an AI call.
- If nothing matches: say "no matching demonstration catalogue entry was found", offer alternatives only if they exist in the dataset, and never fabricate.
- Users can review and correct extracted items before discovery.

## 6. Landmark interpretation and location integrity

Interpret descriptions such as nearby stores, pillar numbers, floor names and facilities. Map interpreted landmarks to valid IDs. Use confidence-aware matching.

**Deterministic first, AI second.** Resolution runs as a pipeline:
1. Normalise the text (case, punctuation, common misspellings from the alias list).
2. Detect floor words ("basement", "lower ground", "ground", "first", "1st", "second", "top floor", "food court floor") and map them to floor IDs.
3. Detect pillar patterns (for example `B12`, `b-12`, `pillar B 12`) and resolve them directly on the detected floor.
4. Match store names, facility names and landmark aliases (token and fuzzy match) to build a candidate list.
5. If exactly one high-confidence candidate remains, return it **without an AI call**.
6. Otherwise send the user's text plus a shortlist of at most 15 candidates (ID, name, floor, short description) to the AI, which must choose from that shortlist or ask a question.
7. Validate the result against the dataset and show it for confirmation.

| Input | Behaviour |
|---|---|
| Exact pillar ID | Resolve and show |
| Exact store and floor | Use the store entrance |
| Store on several floors | Ask which floor |
| Approximate description | Present candidates |
| Ambiguous lift or landmark | Ask the user to choose |
| No match | Ask for more detail |

Never invent a starting location. Always show the resolved location on the map and require user confirmation before navigation. Keep identifiers consistent between the map and the graph. **No QR.** Manual alternatives only: describe surroundings, choose a nearby landmark from a list, or tap an approximate position on the floor map that snaps to the nearest valid node.

## 7. Deterministic navigation integrity

- Use deterministic algorithms for route calculation and validation.
- Ensure every route connection exists in the approved graph; never allow AI-introduced edges or shortcuts.
- Validate floor transitions and the connector type (lift, escalator, stairs).
- Keep instructions, checkpoints and the map consistent.
- Recalculate when the user changes location or destination.
- Distinguish a completed instruction from a confirmed checkpoint arrival.
- Never claim continuous tracking.
- **Checkpoints and instruction text are deterministic.** They are produced by the routing engine with fixed rules and text templates (rules in `engineering-practices.md`), never by the AI.

## 8. Provider adapter and reliability

- A single adapter interface hides the provider. Selection is by environment variable.
- **Environment variables (server only):**

| Variable | Meaning |
|---|---|
| `AI_PROVIDER` | `gemini`, `gateway`, `local` or `scripted` (primary provider) |
| `AI_MODEL` | Model name for the primary provider (chosen in the AI sprint spec) |
| `MALLWISP_GEMINI_API_KEY` | Own Gemini key. A custom name is used on purpose: the Netlify AI Gateway auto-injects `GEMINI_API_KEY` when none is set, so the standard name cannot tell your key from the Gateway's |
| `NETLIFY_AI_GATEWAY_KEY`, `NETLIFY_AI_GATEWAY_URL` | Injected by Netlify; used for the Gateway fallback |
| `LOCAL_AI_BASE_URL` | OpenAI-compatible local endpoint (for example Ollama) for development |

- **Runtime failover order:** primary provider, then the Netlify AI Gateway (only if its variables exist; it works only after a first production deploy), then the scripted demo provider. Failover happens on timeout, rate limit, server error or invalid output after bounded retries. The UI says when a fallback was used.
- **Local development** uses `AI_PROVIDER=local` with a downloaded model so development does not spend free-tier credits. The exact model is chosen in the AI sprint spec based on the developer's hardware.
- **Automated tests always use the scripted provider.** No test or CI run calls a live model.
- **AI-call budget per journey (normal flow):** 1 extraction call, at most 2 clarification calls per item (batched where possible), at most 1 location call per resolution attempt. Matching, explanations, routing, checkpoints and instructions use no AI. Track the count in development logs.
- A **scripted demo fallback** answers the fixed demo scenario with no AI.
- Handle AI failures as expected conditions: request timeouts; rate limits and service unavailability; malformed and incomplete responses; bounded retries only where useful; no infinite retry loops; clear user messaging; preserve the shopping list and journey state.
- Avoid repeatedly sending the whole catalogue; send only the relevant subset.
- Do not lock a provider into business logic; do not add AI infrastructure beyond what is needed.

## 9. Prompt engineering and versioning

- Prompts live in `src/server/prompts/`, separate from unrelated logic, as reusable templates with explicit response formats.
- Include only necessary context; never the entire catalogue when a subset suffices.
- Version prompts; bump the version when a change materially alters behaviour; keep representative examples and test important changes against them.
- Instruct the model to answer only with the schema, to choose only from supplied IDs, and to ask a question when unsure.

## 10. Privacy and data protection

Send only what a request needs. Keep provider credentials on the server. Do not log unnecessary personal information or full user text. Handle input safely (validate, limit length, strip control characters). Follow provider policies and applicable privacy requirements. Do not collect personal data beyond localStorage session state.

## 11. Testing and verification

Prioritise tests for: shopping-list extraction accuracy on the demo script; product matching and ordering; invalid catalogue and landmark IDs; ambiguous landmark descriptions; unknown locations; invalid navigation connections; AI timeouts, rate limits and malformed responses; empty or unavailable catalogue results; inconsistent product and price data. Keep representative test cases for each AI workflow and run them when prompts change. Never claim a test passed if it was not run.

## 12. Maintenance

Update this file when the approved AI architecture changes. Keep it consistent with `product.md`, `engineering-standards.md` and `dataset-engineering.md`.

## Related files and references

| File | Why it is referenced |
|---|---|
| `product.md` | Approved AI features and expected behaviour |
| `engineering-standards.md`, `engineering-practices.md` | Type safety, validation, security, testing |
| `dataset-engineering.md` | Dataset modelling and validation |
| `mall-data.md` | IDs and mall structure the AI must resolve against |
| `deployment.md` | Server-side keys, rate limiting, AI Gateway facts |
| `documentation-governance.md` | Documenting AI behaviour and data contracts |
| `raw_references/locked_decisions/06-ai-and-data-integrity.md` | Locked decisions |
