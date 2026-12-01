# S9a Requirements: End-to-end testing and responsive pass (I-15 only)
Roadmap: I-15. Mode: Initial. Approval: blanket owner approval for the I-15 spec (orchestrator briefing, 3 Dec 2026); the owner agreed I-15 may be verified in Chromium only. S9 is split: S9a is I-15 (this spec), S9b is I-16 (deployment readiness, needs the owner and is NOT part of this sprint). No push, no deploy, no live AI call. Node 24 only.

## 1. Objective
Prove the finished Initial Mode app works end to end on the fixed demo scenario, handles the main failure paths, is usable by keyboard, meets the accessibility basics and the measurable performance budgets, and leave a clear list of checks only the owner can do.

## 2. User problem
The owner needs evidence, not claims, that the whole journey holds together before declaring Initial Mode complete.

## 3. Scope
In: Playwright journeys in Chromium at 390 x 844 and 1280 x 800; error paths; automated accessibility pass; keyboard-only completion; reduced motion; 44 px tap targets; focus rings; budget re-measurement; small fixes with regression tests; three open review notes (below).
Out: I-16; real phones; other browsers; screen readers; live AI; redesigns (anything large becomes an open item).

## 4. Functional requirements
- FR1 One journey test from Welcome to `/done` through real screens with no seeded session, using the fixed demo scenario and the scripted/demo AI fallback (AI endpoints blocked), at both viewports. It exercises Assistant, list, discovery (choose a product per item), start (pillar), planning, route, navigation (confirm checkpoints), store (tick items), done.
- FR2 Error paths: AI unavailable (Assistant keeps input, demo fallback works); ambiguous location (candidates shown, no route until confirmed); disconnected route (clear message, navigation cannot start); invalid saved session (notice, fresh start).
- FR3 Automated accessibility: `@axe-core/playwright` (dev only, MPL-2.0, recorded in decision 0024) on every built screen at both viewports, WCAG 2.x A and AA tags; no serious or critical violations. Real defects are fixed minimally; any exemption is recorded with a reason.
- FR4 Keyboard-only: the journey from Welcome to `/done` completes without a pointer; focus is visible (focus ring at least 3 px, contrast at least 3:1) on interactive elements of each screen.
- FR5 Reduced motion: with `prefers-reduced-motion: reduce`, transitions collapse and no looping animation runs on the screens checked.
- FR6 Tap targets: visible interactive elements are at least 44 x 44 px at 390 wide (or recorded exceptions for inline links in text).
- FR7 Budgets (engineering-practices section 7) measured: initial JS, map chunk, route calculation (8 stops), Bix sprites; LCP and frame rate only as a throttled-Chromium proxy and clearly labelled as a proxy.
- FR8 Review notes: (a) unit tests for the S6 remove-stop guard (`routedCount`) and the tap-label cap (`nearestName`), extracted as small pure functions if needed; (b) decide and record what "Guide me to an exit" does with remaining stores (default: the remaining stores are marked skipped so the summary counts and "Still on your list" are honest); (c) fix the "stop N of M" count so skipped, facility and exit stops do not distort it.

## 5. Data and AI
No data change expected. No AI calls; the scripted provider only.

## 6. Edge cases
Refresh mid-journey; Back from navigation; invalid stored session versions; WebGL unavailable fallback is not tested here (owner check).

## 7. Acceptance criteria
- AC1 `npm run ci:build`, `npm run test:e2e`, `npm run validate:data`, `npm run check:sizes` exit 0 on Node 24.
- AC2 The new journey, error, a11y, keyboard, reduced-motion and tap-target specs pass at both viewports, console errors fail.
- AC3 Budgets recorded in `docs/testing/s9a-verification.md` with the method; any breach listed.
- AC4 Owner checks listed: real phones, Safari, Firefox, Edge, Samsung Internet, screen reader, declare Initial Mode complete.

## 8. Dependencies
I-02 to I-14 (verified), I-12 (S8).
