# S10 Requirements: Close the Initial Mode gaps (I-15 follow-ups and I-16a)
Roadmap: I-15, I-16a. Mode: Initial.
Approval: given in the autonomous run. The owner approved this sprint through the blanket approval recorded in `raw_references/2026-12-02_handover-4.md` section 8 (the task list in section 9, items 2 to 10) and was NOT present when this spec was written. The owner may review it in the PR and ask for changes. The owner also asked to see all options considered before one is chosen, so `design.md` lists the options for each decision. No push, no deploy, no live AI call. Node 24.22.1 only. Never run `netlify login`, `link`, `init` or `deploy`.

## 1. Objective
Close the gaps the owner listed after S9a so that Initial Mode can be declared complete by the owner: test the tablet breakpoint and two more browser engines, put the approved Bix sprite on the map, work on the map frame rate, fix the walking-totals undercount, replace a fragile test, clean up the lock file, write the README, and prove the Netlify configuration locally.

## 2. User problem
- The owner cannot tell whether the layout holds between 561 and 820 px, or in Firefox and Safari engines.
- The map still shows a placeholder disc where Bix should be, and the proxy frame rate (23.2 fps, 14.2 fps at 4x CPU) is below the 30 fps budget.
- The completion screen can show less walking than the shopper did (decision 0023 item 5).
- One e2e spec rewrites the built `graph-*.js` chunk by string match and can break on any bundler change.
- There is no README and the Netlify setup has never been built or served.

## 3. Scope
In: the nine tasks below. Out: I-16b (the real deploy and the Netlify facts, owner step), I-17b, Final Mode work (Bix companion, sticker comparison, F-01 motions, F-06), the licence file (deferred by the owner), real devices, real Safari, screen readers.

## 4. Functional requirements
- FR1 (task 1, tablet) A `tablet` Playwright project at 768 x 1024 with touch. A journey spec checks: no horizontal overflow on each screen, two-column grids where `design-system-screens.md` section 8 says so (561 to 820 px), header progress, route summary, navigation panel, completion. An axe scan runs at tablet width. Default `npm run test:e2e` includes it.
- FR2 (task 2, cross-browser) `firefox` and `webkit` projects. They are opt-in (`MALLWISP_BROWSERS=cross`), not part of the default run, because of runtime and because the host may lack system libraries. The suite is run in each engine. Failures are fixed when they are real app defects. Where an engine legitimately lacks a feature (for example WebGL in software), the spec asserts that the fallback renders instead of skipping. If an engine cannot launch on this host, the result is recorded as "could not launch" with the error text, never as a pass. These are Playwright builds, not real Safari, real Firefox on a device, or real phones, and every report says so.
- FR3 (task 3, Bix on the map) The placeholder disc at the last confirmed node is replaced by the approved Bix sprite: 32 to 48 px tall with a ring (`bix.md` sections 7 and 12), at the last confirmed node only, never at a guessed position, in both the 3D renderer and the SVG fallback. Only a pose approved on night may be used. Never drawn from code primitives. It has alt text, is static under reduced motion, and carries no information alone (the steps list and panel still give the position as text). Its file is under 100 KB and is lazy loaded with the map chunk.
- FR4 (task 4, frame rate) Measure the stacked-floors case before any change (throttled Chromium, 4x CPU, software GL), change only what measurably helps, and keep the look identical. Record before and after as proxy numbers in `docs/testing/s10-perf.json`. Do not claim 30 fps unless a measurement shows it, and never present a proxy as a phone result.
- FR5 (task 5, walking totals) Fix the undercount in decision 0023 item 5 under the model chosen in `design.md` section 5. Numbers stay labelled "walking, estimated". Nothing is invented: only distances between positions the shopper confirmed are added.
- FR6 (task 6, test seam) The disconnected-route spec uses a documented, test-only seam instead of rewriting a built chunk. The seam exists only in the `gallery` build mode and is absent from the production `dist` (checked by grep).
- FR7 (task 7, lock cleanup) FEAT-002 already cleaned `package-lock.json` (libc churn). This sprint records the result and checks `npm ci` still works on Node 24.
- FR8 (task 8, README) `README.md`: summary (the reference mall is never named), setup, scripts, layout, testing and browser support stated honestly, licences and credits (Plinth by Uiverse Design with the original creator credited as in the design pack, Space Grotesk and Inter, Lucide ISC, `@axe-core/playwright` MPL-2.0 dev only, main libraries), Bix art rights note, "licence pending". No `LICENSE` file is added.
- FR9 (task 9, I-16a) With the Netlify CLI (not added to `package.json`), build and serve locally without an account. Check security headers, CSP, the SPA redirect and that `netlify/functions/*.mts` bundle. Real browser run against the served build to find CSP violations (fonts, images, workers, WebP, blob). Write `docs/setup/deployment-readiness.md` with the environment variables, a readiness checklist and the I-16b owner steps. Any step that needs an account is skipped and recorded as skipped.

## 5. Data and AI
No data change. No AI call; the scripted provider only. The seam in FR6 swaps graph data for a test; it never touches `data/`.

## 6. Edge cases
- Firefox or WebKit cannot start on this host (system libraries missing, `apt-get` unavailable): try a cheap local-prefix library download; if still impossible, record it and leave the task Partial. Do not mark it passed.
- WebGL missing in an engine: the SVG fallback and the steps list must still complete the journey.
- Relocation to a node unreachable from the last confirmed node: add nothing and keep the existing message.
- Reduced motion: the Bix map marker has no animation.

## 7. Acceptance criteria
- AC1 `npm run ci:build`, `npm run validate:data`, `npm run check:sizes` and the default `npm run test:e2e` (mobile, desktop, tablet) exit 0 on Node 24.
- AC2 Tablet journey and axe pass at 768 x 1024.
- AC3 Firefox and WebKit: counts of passed, failed, skipped, or "could not launch" with cause, per project, in `docs/testing/s10-verification.md`.
- AC4 No placeholder disc remains; one Bix sprite at the confirmed node; unit and e2e assertions for alt text and count.
- AC5 `docs/testing/s10-perf.json` holds before and after numbers labelled proxy; screenshots unchanged; `check:sizes` passes.
- AC6 Unit tests for abandoned legs fail on the old code and pass on the new; a completion e2e assertion covers it.
- AC7 No spec rewrites a built chunk; `grep` of `dist/` finds no seam marker.
- AC8 README exists; `git ls-files LICENSE` is empty; the reference mall name is not in it.
- AC9 Netlify checks recorded as pass, fail, or skipped with reason; no login, link, init or deploy command was run.
- AC10 Owner checks listed: real phones, real Safari and iOS, screen reader, I-16b, and declaring Initial Mode complete. I-15 stays In review unless every check doable here passes.

## 8. Dependencies
S9a (I-15 specs and helpers `e2e/quality-support.ts`, `e2e/trip-support.ts`), S3 map, S7 navigation, S8 completion, decisions 0016, 0022, 0023, 0024. FEAT-001 finding: the Firefox and WebKit browsers download, but the host lacks many system libraries.
