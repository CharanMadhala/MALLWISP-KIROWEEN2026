# 06 - AI and Data Integrity (Locked)

Feeds `ai-and-data-integrity.md`.

## 1. Responsibility split

| Task | Owner |
|---|---|
| Understand natural-language shopping requests, extract items, ask clarifications | LLM, output validated by schema |
| Interpret product attributes | LLM |
| Match to catalogue and explain | Deterministic filter and ranking over the catalogue; LLM may phrase the explanation using only returned catalogue fields |
| Interpret location descriptions | LLM proposes candidate landmark IDs |
| Validate landmark, floor and node | Deterministic |
| Route, ordering, checkpoints, recalculation | Deterministic routing engine |
| Session progress | Application state |
| Map rendering | Mall data |

The LLM never invents stores, products, prices, floors, landmarks, coordinates, graph edges, routes or inventory.

## 2. Provider adapter

- One adapter interface, selected by an environment variable.
- Default: **own Gemini API key** stored as a server environment variable. Fallback: **Netlify AI Gateway** (used automatically when no own key is set and the Gateway is available).
- Local development: a downloaded local model behind an OpenAI-compatible local endpoint (for example Ollama). The model is chosen in the AI sprint spec based on the developer's hardware. This keeps development from using free-tier credits.
- A scripted demo fallback answers the demo scenario when no AI is reachable.
- Timeouts and bounded retries on every call; no infinite retry loops; on failure keep the user's list and journey state and say what happened.

## 3. Output handling

- Every AI response is untrusted. Parse with Zod schemas; reject malformed or partial responses.
- Any ID not found in the dataset is rejected, and the app asks for clarification or uses the defined fallback.
- AI output never changes route state directly.
- Extraction schema covers: item name, category, subcategory, brand preference, budget, material, style, use case, attributes, and a list of clarification questions.
- Location schema covers: candidate landmark IDs with confidence labels (exact, probable, ambiguous, none) and optional clarifying question.
- At most two clarification rounds per item; then continue with a best-effort entry flagged for the user to edit.

## 4. Location resolution rules

| Input | Behaviour |
|---|---|
| Exact pillar ID | Resolve and show |
| Exact store and floor | Use the store entrance |
| Store with several floors | Ask which floor |
| Approximate description | Present candidates |
| Ambiguous lift or landmark | Ask the user to choose |
| No match | Request more detail |

Always show the resolved location on the map and require confirmation. No QR. Alternative manual fixes: pick a nearby landmark from a list, or tap an approximate spot on the floor map, which snaps to the nearest valid node.

## 5. Catalogue matching

Match on category, attributes, brand preference, budget, style and use case, and store relevance. Ranking respects preferences (preferred brand first, price priority, attribute priority). Distinguish exact from approximate matches. If nothing matches, say "no matching demonstration catalogue entry was found" and offer only real alternatives from the dataset.

## 6. Data integrity labels

Demo prices labelled. No live-inventory claims. Prototype data labelled. Schematic map labelled. Simulated movement distinguishable from real position. No claim of automatic tracking.

## 7. Prompts

Prompts live in `src/server/prompts/`, are versioned, send only the context needed (never the whole catalogue), and have example-based tests.

## 8. Privacy

Send only what an AI request needs. No personal data collection. No logging of user text beyond what debugging needs, and never log keys.

## 9. Tests to prioritise

Extraction accuracy on the demo script, unknown-ID rejection, ambiguous landmarks, unknown locations, malformed or timed-out AI responses, empty catalogue results, price and store consistency across screens.
