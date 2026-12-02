# S5 Verification Report

Sprint S5 (`s5-discovery`), roadmap **I-08**. Mode: Initial. Decision record: `docs/decisions/0020-s5-discovery-choices.md`.

**Result in one line: Screen 4 (Discovery and selection) is built from the locked preview (option C, minimal tile) and passes every automated check. A human keyboard pass and screen reader testing were NOT done (see section 7).**

**Environment.** Linux sandbox, Node **v24.22.1** (`node --version` checked first, via nvm). `npm ci` was run first because `node_modules` lacked `sharp`. Chromium from the Playwright cache. No AI model or network service was called; S5 uses no AI at all.

## 1. Commands

| Command | Exit | Notes |
|---|---|---|
| `node --version` | 0 | v24.22.1 |
| `npm ci` | 0 | 264 packages, 0 vulnerabilities |
| `npm run ci:build` (final run, after the new e2e file) | 0 | typecheck, lint (max-warnings 0), Vitest 85 files / 853 tests passed, `validate:data` OK (0 warnings, 0 notes), `vite build` |
| `npm run test:e2e` (full, final run) | 0 | **209 passed, 27 skipped, 0 failed**, projects `mobile` (390x844) and `desktop` (1280x800) |
| `S5_SHOTS=1 npx playwright test e2e/discover-screenshots.spec.ts` | 0 | 8 passed; screenshots retaken in `docs/testing/s5-screenshots/` |
| `npx playwright test e2e/discover-a11y.spec.ts` | 0 | 9 passed, 1 skipped (phone-only test on desktop) |
| `node scripts/check-sizes.mjs` | 0 | initial JS 161.0 KB gzip (budget 200); map chunk 243.4 KB gzip (budget 600) |

The 27 skipped tests are the explicit-run specs (screenshot specs, `map-perf`, one touch-only journey test) and the phone-only sheet test on desktop. An earlier full run before the new a11y spec gave 200 passed, 26 skipped, 0 failed; the handover's 4 earlier failures (test mistakes, already fixed) did not recur.

No dependency was added. Nothing was pushed. The earlier Windows run in the handover (Node v24.22.3) also passed `ci:build`; this report is the Linux re-run.

## 2. Results per requirement

| Requirement | Result | Evidence |
|---|---|---|
| 4.1 to 4.4 Layout, tiles, details, first item selected | Pass | `e2e/discover.spec.ts` (demo order, details unfold); `DiscoverView` static-render tests; screenshots |
| 4.5 to 4.7 Loading, no match, error | Pass | `e2e/discover.spec.ts` (no-match message, skip, Continue not blocked; stale saved choice removed with notice); view tests |
| 4.8 Many results, Show more | Pass | screenshots ("Show more (4 left)"), `e2e/discover.spec.ts` `reveal` helper |
| 4.10 to 4.12 Candidates, grades, default order | Pass | `src/domain/discovery/discovery.test.ts` on the real catalogue; e2e demo order and reload stability |
| 4.13 Sorts Best match, Price, Brand | Pass | domain tests; new e2e `the sort options are reached and changed with the arrow keys`. Spec text corrected from "Floor" (section 6) |
| 4.14, 4.15 Templated explanations, no fabrication | Pass | domain tests; every tile joins `products.json` to `stores.json`; `validate:data` OK (219 products, 53 stores, 13 kiosks) |
| 4.16 to 4.18 Compare, choose, replace, same store | Pass | e2e: compare two and choose from the table; fifth product blocked; second choice replaces the first; same-store note |
| 4.19, 4.20 Bar, Continue gate, Back, persistence | Pass | e2e: Continue blocked with reason; choices survive reload; editing the list clears choices; `/discover` without a list redirects to `/` |
| 4.21 Only chosen products reach routing | Pass (S5 side) | `stopsFromChoices` tests; e2e continue to `/start`. The S6 consumer is not built yet |
| 5.1 Header | Pass | shell and journey e2e |
| 5.2 Touch targets, focus, reduced motion, tabs with arrows | Pass (automated only) | e2e touch size and no horizontal scroll; new `e2e/discover-a11y.spec.ts` (section 4) |
| 5.3 No secrets, no network, no new dependencies | Pass | no `package.json` change; Discovery makes no request |
| 5.4 Matches the preview | Pass with noted differences | section 3 |
| 5.6 Matching speed | Pass | section 5 |
| 5.7 Honesty labels | Pass | screenshots; "Demo price" on every tile, footer labels present |
| 6.1 Session version 3, `chosenProducts` | Pass | persistence unit tests; e2e reload |
| 7 No AI | Pass | S5 has no AI code path. Nothing under `src/features/discover` or `src/domain/discovery` imports `src/server` |

## 3. Preview comparison (`design/previews/04-discover.html`, option C)

Screenshots retaken on this run: `docs/testing/s5-screenshots/{mobile,desktop}-{normal,compare,no-match,approximate,preview}.png`. I compared `*-normal.png` with `*-preview.png` at 390 px and 1280 px.

Matches: night header, eyebrow and H1, item tabs with icons, sort radios (Best match, Price, Brand), 2-up tile grid on phone and 4-up on laptop, dashed lilac "Picture" placeholder, name, demo price, floor and store, one badge (Exact match, Different brand, Over budget), "Details" toggle, icon-only compare button, Choose button, sticky bar, honesty footer.

Differences (all deliberate or documented):
- Extra "Looking for: ..." requirement line above the grid (spec 4.4). The preview does not show it.
- Eyebrow reads "DISCOVERY" in the app; the preview says "SCREEN 4 · DISCOVERY AND SELECTION" (preview wording is a design label).
- On phones the compare and Choose buttons wrap onto two rows in the app; in the preview they sit on one row and the Choose button overflows the tile edge. The app fix is intentional (handover: "tile buttons wrapping on phones").
- The preview toolbar (State and Design switchers) is never rebuilt.
- The "Details" caret glyph renders as a box in both the app and the preview in headless Chromium (font fallback in this sandbox). It is not an app difference. Not verified on a real device.
- The sticky action bar appears mid-page in full-page screenshots; this is a capture artifact of fixed positioning, as in the preview shot.
- The h1 shows a focus box after navigation because the app focuses the heading on route change (same on the other screens; known).

## 4. Accessibility (automated only)

New `e2e/discover-a11y.spec.ts` (runs on both projects):
- Tabbing 40 times from the item tab reaches Compare toggles, Choose buttons, Show more, Back and Compare, and every focused element has a non-empty outline or box shadow.
- Sort radios take focus and move with the arrow keys.
- A tile can be compared and chosen with Enter alone.
- Phone only: the Comparison sheet opens from the Compare button, Tab stays inside the dialog for 30 presses, Esc closes it and **focus returns to the Compare button**.
- Reduced motion: with `prefers-reduced-motion: reduce`, computed transition and animation durations on buttons and tabs are 0 s or 1 ms.

Existing: tab arrow keys and `aria-selected`; 44 px-class touch targets (test asserts at least 40 px height) and no horizontal scroll at 390 px.

**Not done: screen reader testing (NVDA, VoiceOver, TalkBack) and a human keyboard pass.** Badge contrast was not re-measured by hand here; the colour tokens are covered by `src/ui/contrast.test.ts` only.

## 5. Bundle and timing

| Measure | Value | Budget |
|---|---|---|
| Initial JS (`check-sizes`) | 161.0 KB gzip | 200 KB |
| Main chunk in the build log (`index-*.js`) | 152.42 KB gzip | n/a |
| Catalogue chunks (`products`, `stores`), lazy | 10.38 + 3.37 KB gzip | n/a |
| Map chunk (lazy) | 243.4 KB gzip | 600 KB |
| CSS | 7.8 KB gzip | n/a |
| Matching 20 items against 219 products | **1.5 to 5.5 ms** over 10 runs in Vitest (first run 5.49 ms, then 1.5 to 4.0 ms); the unit test limit is 200 ms and requirement 5.6 says well under 50 ms | pass |

The matching figure was measured with a temporary Vitest file (deleted afterwards) that matched 20 demo-derived items with `matchesForItem(..., 'best')` on the real catalogue, in Node 24 on this sandbox. It is not a browser-on-phone measurement.

## 6. Critical journey and regressions (`mallwisp-validation`)

- Critical journey Welcome to Assistant (demo list) to List (Confirm) to Discovery to `/start`: covered by `e2e/discover.spec.ts` and `e2e/journey.spec.ts`, both projects, passing.
- Regressions: shell (`shell.spec.ts`), router and journey guards (`journey.spec.ts`), assistant and list (`assistant.spec.ts`), map (`map.spec.ts`; `map-perf` and map screenshot specs are explicit-run and skipped), CSP (`csp.spec.ts`), component gallery (`gallery.spec.ts`), smoke, all passing in the full run. Dataset: `validate:data` OK and 853 unit tests pass.
- No fabricated stores or products: every tile is built from `products.json` joined to `stores.json`; unmatched items show "No matching demonstration catalogue entry was found".
- Spec housekeeping: the two "Floor" sort lines in `.kiro/specs/s5-discovery/requirements.md` (4.13) and `design.md` (type `SortKey`, the sort rule and a test line) now say Best match, Price, Brand, matching decision 0020, the preview and the code (`SortKey = 'best' | 'price' | 'brand'`).

## 7. Not done

- **Screen reader testing and a human keyboard pass** (only automated checks above).
- **Other browsers**: only Chromium was run (Firefox, WebKit, Samsung Internet not tested). No real phone.
- **S6 work**: Screen 7 (location), Screen 8 and 5 (route, planning). (Written at the end of S5. Since S6 `/start`, `/planning` and `/route` are real screens and `stopsFromChoices` is used by Screen 8.)
- **I-17**: wiring the extraction handler to the taxonomy and the live-provider check.
- **F-04**: real product pictures (tiles use dashed placeholders).
- **No AI is used in S5.** Matching, ordering and explanations are deterministic, so there is nothing AI-related to validate.
- Deployment and production checks (owner approval needed).
