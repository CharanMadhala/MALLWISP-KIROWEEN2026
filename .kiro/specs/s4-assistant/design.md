# S4 Design: Welcome, Shopping Assistant and Editable List

Roadmap: I-07, I-13. Mode: Initial. Requirements: `requirements.md` (section numbers are cited as R x.y).

## 1. Visual source (locked, copy never link)

| Screen | Preview to rebuild | Check at |
|---|---|---|
| 1 Welcome | `design/previews/01-welcome.html` (states: Normal, Assets failed) | 390px and 1280px |
| 2 Assistant | `design/previews/02-assistant.html` (Normal, Empty, AI working, Clarification, Unmatched, AI unavailable) | 390px and 1280px |
| 3 List | `design/previews/03-list.html` (Normal, Best-effort, Invalid budget, Empty; list plus editor, decision 0004) | 390px and 1280px |

Tokens and classes come from `src/ui/tokens.css` and the shared components in `src/ui/` (Button, Card, Chip, Field, Switch, Notice, Loader, Badge, Tile, BixSprite, Icon, RadioGroup). Page-specific styles live in CSS Modules next to each screen. Nothing is imported from `design/`. The only deviation from the previews is clarification answers as text instead of radios (R assumption A).

If `src/ui/` has no bottom sheet, task 1 adds a small `Sheet` built on `<dialog>` (focus trapped by the native modal, `Esc` closes, scrim, grab handle, as in the preview's `.sheet`). It is shared UI, reusable by later screens.

## 2. Files

```
src/features/welcome/        WelcomeScreen.tsx, WelcomeScreen.module.css, welcome.test.tsx
src/features/assistant/      AssistantScreen.tsx (+css), ClarificationCard.tsx, ManualEntry.tsx,
                             use-assistant.ts (state machine hook), assistant-service.ts,
                             http-service.ts, demo-list.ts, map-extraction.ts, *.test.ts(x)
src/features/list-review/    ListScreen.tsx (+css), ItemCard.tsx, ItemEditor.tsx, validate-item.ts,
                             format.ts, *.test.ts(x)
src/domain/shopping/         types.ts, normalise.ts (demo-prompt match, budget parse)   // pure TS
src/app/                     session-schema.ts, session-store.ts, journey.ts (edits), routes.tsx
src/ui/Sheet/                only if missing
```

`src/domain/shopping` has no React, DOM or server imports (existing boundary tests apply). `src/features/*` never imports from `src/server`. The extraction response shape is re-declared as a small Zod schema in `assistant-service.ts` (the server schema is taxonomy-generated and server-side); this is the client trust boundary.

## 3. Domain types (`src/domain/shopping/types.ts`)

```ts
export type ItemSource = 'ai' | 'demo' | 'manual';
export interface ShoppingItem {
  id: string;                // 'item-<n>' unique within the list
  name: string;              // 1..100
  category: string;          // taxonomy id | 'unsupported' | 'unknown'
  subcategory?: string;
  brands: string[];          // 0..10, each 1..60
  budgetRupees?: number;     // integer 1..10_000_000
  useCase?: string;          // <= 200
  notes?: string;            // <= 500
  attributes: Record<string, string>;
  flagged: boolean;          // best guess, show badge and notice
  source: ItemSource;
}
export const MAX_ITEMS = 20;
```

`normalise.ts` exports `isDemoPrompt(text)` (lowercase, collapse whitespace, strip trailing punctuation, compare to the demo prompt) and `parseBudget(text): { ok: true; value?: number } | { ok: false }` (accepts `4000`, `4,000`, `₹4,000`, empty means no budget; rejects decimals, negatives, zero, text, over 10,000,000).

## 4. Session changes

`session-schema.ts`: `SCHEMA_VERSION = 2`; strict schema adds `shoppingList: z.array(ShoppingItemSchema).max(20)` and `assistantDraft: z.string().max(1000)`. Item ids must be unique (refine). `emptySession()` gives `[]` and `''`.

`session-store.ts` adds state and actions, persisted through the existing change detection:

| Action | Behaviour |
|---|---|
| `setDraft(text)` | Updates `assistantDraft` (truncated to 1,000). |
| `setShoppingList(items, source)` | Replaces the list and truncates the journey from `list` (R2.11). |
| `updateItem(id, patch)`, `addItem(item)`, `removeItem(id)` | Edit the list; each truncates the journey from `list` when `list` was complete (R3.8). `addItem` refuses a 21st item and returns false. |
| `confirmList()` | Allowed only when the list is non-empty; calls `completeStep('list')`. |
| `reset()` | Also clears list and draft. |

`journey.ts` gains `truncateFrom(completed, step)`: removes `step` and every later step (always a valid set). Unit-tested with the existing validity helper. `restoreNotice` behaviour for schema 1 data is unchanged (loader discards non-matching versions with the notice).

Existing Playwright and unit tests that write `schemaVersion: 1` sessions are updated to the new shape (task 2).

## 5. Routes

`routes.tsx` maps `/` to `WelcomeScreen`, `/assistant` to `AssistantScreen`, `/list` to `ListScreen`; every other path keeps `RoutePlaceholder`. Guards are unchanged. `PLACEHOLDER_ACTIONS` entries for `/`, `/assistant` and `/list` are removed with their now-dead references (and the tests that rely on them updated). Screen titles come from `ROUTE_TABLE`.

Welcome actions: `completeStep('welcome')`, optionally `setDraft(DEMO_PROMPT)`, then `navigateWithoutPause(() => navigate('/assistant'))`. Assistant success: `setShoppingList`, `completeStep('assistant')`, navigate `/list`. List confirm: `confirmList()`, navigate `/discover` (the S5 placeholder). When `/discover` is not yet built the placeholder's own continue buttons keep working.

## 6. Assistant service

```ts
export type AssistantFailure = 'unavailable' | 'timeout' | 'rate_limited' | 'invalid' | 'blocked' | 'bad_request';
export type ExtractOutcome =
  | { ok: true; items: ShoppingItem[]; unsupported: string[]; questions: Record<string, string[]> }
  | { ok: false; reason: AssistantFailure };
export interface AssistantService {
  extract(text: string, signal?: AbortSignal): Promise<ExtractOutcome>;
  clarify(item: ShoppingItem, answer: string, signal?: AbortSignal): Promise<ClarifyOutcome>;
}
```

`http-service.ts` posts JSON to `/.netlify/functions/extract` using `fetch` with an `AbortController` (8 s). It parses `{ ok, data | error }` with Zod; any non-OK status, network error, JSON error or schema mismatch maps to a failure reason. The response `result.items` are validated again client-side (name length, budget positive, string arrays, size limits) and mapped by `map-extraction.ts`: ids assigned locally, `source: 'ai'`, `clarifications` become `questions[itemId]` (max 3 shown one at a time), `category: 'unsupported'` items kept with `flagged: true` and counted as unmatched, `unsupported[]` names become unmatched notes (`category: 'unsupported'`, `flagged: true`). The session id is a `crypto.randomUUID()` stored in `sessionStorage` (not in the persisted session) so it is stable per tab and matches `^[A-Za-z0-9_-]{8,64}$`.

`demo-list.ts` exports `DEMO_PROMPT` and `DEMO_ITEMS` (three items, ids `item-1..3`, `source: 'demo'`). A test asserts the categories and attribute values exist in `data/mall/hollow-moon/categories.json` and that the items match `src/server/ai/scripted/extraction-demo.json` (same names, budgets, brands), so the two cannot drift.

## 7. Assistant state machine (`use-assistant.ts`)

States: `idle` (empty or filled), `loading`, `clarifying` (holds `pending: {itemId, round}[]`), `failed` (reason), and a derived `unmatchedCount`. Transitions:

```
idle --understand--> loading --ok, no questions--> done (commit list, complete step, navigate)
                           --ok, questions-----> clarifying
                           --fail, isDemoPrompt-> done via demo items + fallback notice
                           --fail--------------> failed (draft kept, retry/demo list shown)
clarifying --answer--> loading(clarify) --ok, still unclear, round<2--> clarifying (round+1)
                                         --ok otherwise--------------> next question or done
                                         --fail--> failed (keeps clarifying context; Try again re-sends)
clarifying --skip--> item flagged, next question or done
```

Rules: a request counter makes stale responses (after unmount, Back, or a newer request) ignored; the `loading` state disables Understand, Use demo list and example chips that would start a competing call; the draft is saved to the session on each change (debounced by simply writing on change; the store write is cheap). On `done` the list is committed once. During `clarifying` the committed list is not changed until finished (the pending list lives in hook state), so leaving the screen mid-question loses nothing from the confirmed list and keeps the draft.

The fallback notice "Using demo answers because AI is unavailable" is shown at the top of Screen 3 once (carried in navigation state, not persisted).

## 8. Screen composition

**Welcome:** `night-panel` section, hero grid (1.15fr / 0.85fr above 821px), `Eyebrow chip`, `h1.display` with highlighted span, lede, two Buttons (primary lg with arrow-right, secondary lg with sparkles), honesty line, art column (bubble, `BixSprite` friendly-wave 220px high, `surface="night"`, backdrop made of CSS shapes: moon, a few stars, simple floor-slab bars, two bat silhouettes, all `aria-hidden`, animation only inside `@media (prefers-reduced-motion: no-preference)`). The asset-failed Notice shows when the sprite's `onError` fires. "How it works" is three `Tile`s (middle `accent`).

**Assistant:** two-column grid (1fr and 280px above 821px). Left stack: clarification card, error or unmatched Notices, prompt Card (label, textarea with hint, example Chips, divider, Switch, manual entry row, action row or loading row with `aria-live`). Right: Bix aside with bubble by state and pose by state (friendly wave, thinking, confused). The textarea has `maxLength` 1000 and a visible "n of 1,000" hint when above 900. Manual entry rows add to a small list shown under the manual fields (name, budget, remove) before "Continue to my list", which commits the manual items (replacing the list) and opens `/list`.

**List:** header with title and small Bix (friendly wave 84px); flagged Notice; `.split` grid (340px list and editor above 821px, sticky editor). `ItemCard` is a button with `aria-pressed`/`aria-current`, never nests a press button. Phones: `Sheet` with the editor and Done. Sticky action bar (Back ghost, Confirm primary, count and status text). Empty-state card. The editor fields use `Field` with hints and error hints. Committing edits: each field applies on change with a local text state for the budget (so "4,0" while typing is not rejected mid-edit); validity is evaluated on blur and before Confirm, and the invalid text stays visible with the error until fixed.

Formatting: `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.

## 9. Error handling summary

| Case | Result |
|---|---|
| Network down, 503 `config`, 5xx, 429, timeout, bad JSON, schema mismatch | `failed` with plain message; draft kept; Try again and Use demo list |
| Demo prompt and failure | Demo items plus fallback notice (R2.8) |
| Over-long or empty text | Button disabled; hint explains |
| Storage unavailable | Existing persistence handles it; the app runs unsaved |
| Stale response | Ignored |
| 21st item | Blocked with inline message |

## 10. Accessibility

Heading order h1 then card titles; labelled fields; `aria-invalid` and `aria-describedby` for errors; `role="status"` on the loader and `aria-live="polite"` on the working row and notices that change; focus moves to the clarification card heading when it appears, and to the editor heading when a sheet opens; sheet returns focus to the item card; list cards reachable by keyboard in order; no information only in Bix's pose; reduced motion removes backdrop animation and Bix bob.

## 11. Testing

Unit (Vitest, jsdom): `parseBudget`, `isDemoPrompt`, `map-extraction` (valid, unsupported, over-limit, malformed), `http-service` with a mocked `fetch` (success, 503 config, timeout, bad JSON), the assistant state machine with a fake service (success, questions, two rounds, skip, failure, demo fallback, stale response), session schema and store actions (add, edit, remove, 21st item, truncate on edit, reset, schema 1 discarded), `journey.truncateFrom`, demo list versus `categories.json` and the scripted file, component tests for the three screens (render states, actions, validation, empty state, asset-failure notice, keyboard).
Playwright: mobile (390x844) and desktop (1280x800) journey `/` to Start shopping to demo prompt to `/list` (the function does not exist under Vite, so the fallback path is exercised) to edit a budget to Confirm to `/discover` placeholder; Try demo shopping list pre-fills; Use demo list; invalid budget blocks Confirm; reload keeps list and draft; edit after confirm blocks `/discover`; empty list; no console errors; `/assistant` and `/list` guards. Screenshot comparison against the previews is a manual check at 390 and 1280, recorded in the report. No live AI test, no network beyond the dev server (existing no-real-network test stays green).

## 12. Documentation touched

`docs/roadmap.md` (I-07, I-13 only, plus the next-sprint hand-off note), `docs/testing/s4-verification.md`, `docs/decisions/0019-s4-assistant-choices.md` (assumptions A to D, session schema 2, text clarification answers, fallback behaviour), `docs/architecture` note only if a stale statement exists, `docs/api/ai-endpoints.md` (client usage paragraph), `docs/kiro-setup-overview.txt` if it lists specs.

## 13. Risks

The fallback means the real endpoint path is untested end to end until the next sprint (recorded, not hidden). Clarification UI is verified with a fake service only. The Sheet may need a focus-return fix across browsers (checked in Playwright on Chromium only, as for the rest of the suite).
