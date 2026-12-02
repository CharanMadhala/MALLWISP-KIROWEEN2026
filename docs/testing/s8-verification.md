# S8 verification: store checklist and completion (Screens 11 and 12), roadmap I-12
Date: 3 December 2026. Node v24.22.1. Mode: Initial.

## Results (all ran)
| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, 103 unit files with 1045 tests, validate:data, build) | exit 0 |
| `npm run validate:data` | exit 0 |
| `npm run test:e2e` (mobile 390x844 and desktop 1280x800) | 311 passed, 43 skipped (explicit-run screenshot specs), 0 failed |
| Initial JS gzipped | 187.2 KB (budget 200 KB); map renderer chunk 250.7 KB gzipped (budget 600 KB), still lazy |

## Coverage against the spec
- AC1 (unit): `src/domain/navigation/navigation.test.ts` (checklist ticks independent of store done, arrival ticks nothing, walking totals on arrival and re-plan, `guideToExit` cheapest entrance, never a fire exit, reaching the exit, no entrance); `session-schema.test.ts` (version 5 rejected, new fields bounded, duplicates, types); `StoreView.test.tsx`, `DoneView.test.tsx`, `NavigationView.test.tsx` (exit card).
- AC2 (e2e, both viewports, console errors fail): `e2e/checklist.spec.ts` covers arrival at its own address with nothing ticked and no horizontal overflow, tick and store-complete independent and persisted across refresh, guard for an unreached store, add a facility stop and choose another store from the store, pause from the store, summary values, remaining items, Start a new list, the exit walk back to `/done`, and a full demo walk with every item bought. `journey.spec.ts` now walks the real screens from `/` to `/done`; `navigation.spec.ts` covers the arrival redirect.
- AC3: commands above.
- AC4: screenshots in `docs/testing/s8-screenshots/` (`{mobile,desktop}-store-*`, `-done-*` next to `*-preview-*`), captured with `S8_SHOTS=1 npx playwright test completion-screenshots`, compared by eye.

## Not done
- Comparison with the previews is by eye; no pixel diff. The preview's "including shopping" time caption became "walking, estimated" (decision 0023 item 5).
- Walking totals ignore the unconfirmed part of an abandoned leg, so they can undercount.
- Bix celebrating sits on a lilac tile in the midnight hero because the pose is not approved on night.
- No rule-based accessibility audit and no screen reader pass on Screens 11 and 12.
- No live AI call was made. No deploy. Real-device performance not measured.
- "Guide me to an exit" is offered only from `/done`, not mid-journey.
