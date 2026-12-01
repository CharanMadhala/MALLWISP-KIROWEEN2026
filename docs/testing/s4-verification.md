# S4 Verification Report

Sprint S4 (`s4-assistant`), roadmap **I-07** and **I-13**. Mode: Initial.

**Result in one line: Screens 1, 2 and 3 are built from the locked previews and verified with fakes and the demo fallback. No live AI model was called, and the real extract round trip is next-sprint work.**

**Environment.** Owner's Windows machine, PowerShell. Node **v24.22.3** (`node --version` run first, major 24). No API key set, no model run, no AI network call made by any test.

## 1. Commands

| Command | Exit | Notes |
|---|---|---|
| `node --version` | 0 | v24.22.3 |
| `npm run ci:build` | 0 | typecheck, lint (max-warnings 0), Vitest, `validate:data`, `vite build` (initial JS 467 kB raw) |
| `npx vitest run` | 0 | 80 files, 766 tests passed |
| `npm run test:e2e` | 0 | 168 passed, 18 skipped (the existing perf and screenshot specs), `mobile` (390x844) and `desktop` (1280x800) |
| `node scripts/check-sizes.mjs` | 0 | initial JS 139.4 KB gzip (budget 200); map chunk 243.3 KB gzip (budget 600) |

No dependency was added. Nothing was committed or pushed.

## 2. Results per requirement

| Requirement | Result | Evidence |
|---|---|---|
| 1 Welcome (I-13) | Pass | `App.test.tsx`; `e2e/assistant.spec.ts` (Start shopping opens an empty assistant; Try demo shopping list pre-fills the demo prompt; how-it-works and honesty labels; pictures blocked still works with the notice; reduced motion stops the bats; no horizontal scroll at 390) |
| 2.1 to 2.3 Assistant layout, examples, loading | Pass | `AssistantView.test.tsx` (empty, with text, loading, long-text counter); e2e example chips |
| 2.4, 2.5 Request and mapping | Pass on fakes | `http-service.test.ts` (request shape, mapping, unsupported entries, every error code, network error, HTML answer, invalid answer, 21 items, 8 s timeout aborts, out-of-range budget) |
| 2.6 Clarification | Pass on a fake service | `assistant-controller.test.ts` (question, answer replaces item, two-round limit then "Best guess", Skip, failed answer keeps the question and retries) and `AssistantView.test.tsx` (card). Not run against a live provider |
| 2.7 to 2.9 Done, failure, demo | Pass | controller tests (stale and disposed requests ignored, double click ignored, demo fallback only for the demo prompt, Use demo list makes no request, unmatched items wait for Continue); e2e demo fallback gives three items with the notice; other text keeps the draft, shows the error and survives a reload |
| 2.10 Manual entry | Pass | e2e (budget error, add, list, continue) |
| 2.11, 3.8 Un-confirm on edit | Pass | `session-list.test.ts` (edit, remove, add and replace all cut back to before `list`), `journey.test.ts` (`truncateFrom` property), e2e (edit after confirm, then `/discover` redirects to `/list`) |
| 3.1 to 3.7 List screen | Pass | `ListView.test.tsx` (normal, selected, flagged, invalid, empty, fallback notice, phone sheet, note-only, full list); e2e (confirm opens discovery, invalid budget blocks Confirm and Done, new budget saved, edits survive reload, empty name error, remove all shows empty state, Back keeps the text, guard before assistant done) |
| 6 Data and 9 Session | Pass | `session-schema.test.ts`, `session-store.test.ts`, `session-persistence.test.ts`; version 1 sessions discarded with the notice |
| 5.1 to 5.6 Quality | Pass with notes | contrast and tokens reuse the shared components; Bix poses per `bix.md`; reduced motion; focus moves to the heading on route change |

## 3. Preview comparison (390px and 1280px)

Screenshots were taken from the production build and compared by eye with `design/previews/01-welcome.html`, `02-assistant.html`, `03-list.html`.

- Welcome: same structure at both widths (chip, headline with highlight, two buttons, Bix with bubble, backdrop, three tiles).
- Assistant: matches the Normal state (card with chips, switch, two buttons, Bix and bubble at the side, one column on phones).
- List: list plus editor on desktop, bottom sheet on phones, header with small Bix. A first pass showed cards shrinking to their content and Bix wrapping under the lede on phones; both were fixed and re-checked.
- Differences on purpose: clarification answers are text (decision 0019); the backdrop is simple original shapes.
- Not shown in previews and kept simple: item card face padding is the shared card padding (the preview tightens it slightly).

## 4. Not yet done (next sprint)

- Wire the real taxonomy into `netlify/functions/extract.mts` (it still answers `config`).
- A live-provider extraction and clarification check, and the end-to-end call to the real endpoint.
- S5 consumes `shoppingList` and matches `unknown` category (manual) items by name.

## 5. Known limits

- AI path verified with fakes and the scripted demo fallback only.
- Playwright runs on Chromium only, as for the rest of the suite.
- The route-change focus ring on the h1 is visible on first load in some browsers (shell behaviour, unchanged).
