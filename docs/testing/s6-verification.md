# S6 Verification Report

Sprint S6 (`s6-location-and-route`), roadmap **I-09**, **I-10**, **I-17a**. Mode: Initial. Decision record: `docs/decisions/0021-s6-location-and-route-choices.md`.

**Result in one line: Screens 7, 5 and 8 and the taxonomy wiring pass every automated check on Node 24. No live AI call, no real phone, no screen reader and no browser other than Chromium were used (section 6).**

**Environment.** Linux sandbox, Node **v24.22.1** (via nvm), Chromium from the Playwright cache. Branch `feature/s6-location-and-route`. No AI model or network service was called; every test uses the scripted provider or fakes. Nothing was pushed or deployed.

## 1. Commands

| Command | Exit | Notes |
|---|---|---|
| `node --version` | 0 | v24.22.1 |
| `npm run ci:build` | 0 | typecheck, lint (max-warnings 0), Vitest 98 files / **960 tests** passed, `validate:data` OK (53 stores, 13 kiosks, 219 products, 467 nodes, 460 edges, 64 connectors, 0 warnings), `vite build` |
| `npm run test:e2e` | 0 | **251 passed, 33 skipped, 0 failed**, projects `mobile` (390x844) and `desktop` (1280x800) |
| `node scripts/check-sizes.mjs` | 0 | initial JS 167.7 KB gzip (budget 200), no Three.js in the initial scripts; map chunk 243.6 KB gzip (budget 600) |

The 33 skipped tests are the explicit-run specs (screenshot specs, `map-perf`, touch-only and phone-only cases). Logs: `.agents/s6-logs/ci.log` and `e2e.log`. Vite reports one 560 KB (173 KB gzip) entry chunk and the 941 KB (251 KB gzip) lazy map chunk; both are inside the budgets.

## 2. Review findings and what was done

| Review issue | Result |
|---|---|
| 1 Lift list dropped UGF lifts | Fixed: round-robin across floors plus a "add a floor" question; real-data regression test in `src/domain/location/location.test.ts` (every floor with lifts is represented) |
| 2 AI narrower than spec 4.5 | Spec amended and justified (decision 0021 item 2); `needsAi` contract and comment fixed; tests updated |
| 3 Planning stages are presentation | Documented honestly: spec 4.12 and 9.7 amended, comment in `planner.ts` corrected (decision 0021 item 7, section 4 here) |
| 4 Remove guard counted unrouted stops | Fixed: counts the routed stores; **no new test** (the guard is in the screen component and the existing e2e still passes). Weak point, see section 6 |
| 5 Tap label far from the tap | Fixed: names a place only within 15 m. No new test (screen-level code) |
| 6 Manual list cut at 40 silently | Fixed: hint "N more not shown"; `listOptionsPage` unit test |
| 7 Unrelated churn | Named in decision 0021 item 13 for the pull request description |
| 8 `ai-endpoints.md` corruption | Fixed (`rate_limited` is plain text again) |
| 9 Bookkeeping | Done in this report, decision 0021, tasks ticks and the roadmap |

## 3. Results per area (validation checklist)

| Area | Result | Evidence |
|---|---|---|
| Unit: location resolution | Pass | `src/domain/location/location.test.ts` on the real data (SC-PILLAR-01, SC-AMBIG-01, store with floor, misspelling, none, pillar errors, snap) |
| Unit: route plan | Pass | `src/domain/route-plan/*.test.ts`: demo trip, preferences, manual order, remove, too many, unreachable, under 100 ms |
| Integration: selection to routing | Pass | e2e `route.spec.ts` seeds session v4 through `trip-support.ts` and checks the plan, recalculation, reorder, remove and reload |
| Journey Welcome to `/route` | Pass in two parts | `location.spec.ts` runs Welcome, demo list, choose, Continue to `/start`; resolve and confirm; `/planning` to `/route` (`location.spec.ts`, `route.spec.ts`). There is no single test that clicks through all screens without seeded data |
| Regression | Pass | whole e2e and unit suites above; S4 and S5 specs unchanged and passing |
| Responsive 390 and 1280 | Pass (automated) | no horizontal overflow, controls named; screenshots in `docs/testing/s6-screenshots/` (README lists the deliberate differences from the previews) |
| Accessibility | Pass (automated only) | keyboard-only path to Start, radios with arrow keys, live regions, reduced motion; 44 px targets |
| Data integrity | Pass | `validate:data` OK; the location handler rejects ids not in `landmarks.json` or `stores.json`; fire stairs and exits never offered (e2e) |
| No fabricated ids | Pass | candidates come only from the index; `TAP-` ids stay local and are never sent to the AI or server |
| AI boundary | Pass | Zod envelope, `validateAiChoice`, `loadKnownIds`; AI used only for one `probable` candidate; failure keeps the text; no live model |
| Labels and claims | Pass | "Prototype data" footer, "Schematic map", no tracking claims; e2e confirms no QR, camera or microphone control |
| Performance | Pass | initial JS 167.7 KB gzip, map chunk 243.6 KB gzip, 8-stop plan under 100 ms (unit test) |

## 4. What the planning stages are

`runPlanner` plans once, synchronously. The four stages display that one result and are revealed on 600 ms timers (Skip jumps to the end). A stage tick therefore does not mean a separate piece of work finished, and a failure is shown at stage 0 or 1 only. The recalculation loader on Screen 8 is a 250 ms timer over a synchronous computation. There are no fake percentages.

## 5. Preview comparison

Screens 5, 7 and 8 were compared with `design/previews/05-planning.html`, `07-start.html` and `08-route.html` at 390 and 1280 px (Screens 5 and 8 in `docs/testing/s6-screenshots/`). Differences are listed in that folder's README. Screen 7 has no screenshot pair in the folder; it was checked by the e2e specs and by eye during the build, not by a stored comparison.

## 6. Not done

- **I-17b:** no live-provider extraction, clarification or location check (needs the owner's key and approval). No live model was ever called.
- A real phone: no touch test on a device; the map tap was tested with Playwright clicks only.
- Screen reader testing (NVDA, VoiceOver, TalkBack) and a human keyboard pass.
- Browsers other than Chromium (Firefox, Safari, Samsung Internet), and the WebGL-unavailable fallback on Screen 7.
- A single end-to-end click-through from Welcome to `/route` without seeded session data.
- Unit or e2e tests for the review fixes 4 (remove guard with an unrouted stop) and 5 (tap label cap).
- A stored screenshot comparison for Screen 7.
- Facility stops, navigation, store arrival and completion (S7, S8).
- Deployment checks and measurement from India.
