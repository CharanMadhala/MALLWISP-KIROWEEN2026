# S7 verification: navigation (Screens 9 and 10), roadmap I-11
Date: 3 December 2026. Node v24.22.1. Mode: Initial.

## Results (all ran)
| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, 101 unit files with 1013 tests, validate:data, build) | exit 0 |
| `npm run test:e2e` (mobile 390x844 and desktop 1280x800) | 285 passed, 39 skipped (explicit-run screenshot specs), 0 failed on the final run after one journey-spec fix |
| Initial JS gzipped | 182.6 KB (budget 200 KB); map renderer chunk 250.8 KB gzipped (budget 600 KB), still lazy |

## Coverage against the spec
- AC1 (unit): `src/domain/navigation/navigation.test.ts` covers instruction versus arrival, idempotent double tap, arrival at the destination checkpoint, skip (including the last stop), change next, facility insertion (including 8 stores plus a facility, cap, unknown type), relocate (kept and re-optimised order), restore validation, and reroute under 100 ms. Session schema 5, store persistence and rejection of version 4 are in `src/app/session-*.test.ts` and `session-navigation.test.ts`. `extraStops` has a regression test in `plan-route.test.ts`. View and sheet states are in `NavigationView.test.tsx`.
- AC2 (e2e, both viewports): `e2e/navigation.spec.ts` covers the confirm flow, floor-change confirmation with Not yet and Yes, refresh at the same checkpoint, steps list, reaching every stop then Finish to `/done`, skip, change next, facility stop, I'm somewhere else, pause, refresh and resume, resume as moved, the leave prompt, WebGL blocked (steps list and controls work), filters, and a stale saved navigation. Every test fails on a console or page error.
- AC5: `e2e/navigation-a11y.spec.ts`: keyboard reaches both confirm buttons, More actions and Pause with a visible focus ring; arrow keys on the panel tabs; the sheet traps focus and returns it; reduced motion. No axe library is installed, so no automated rule-based audit was run.
- AC4: screenshots in `docs/testing/s7-screenshots/` (`{mobile,desktop}-nav-*.png` next to `*-preview-09-*.png`), captured with `S7_SHOTS=1 npx playwright test navigation-screenshots`.
- AC6: the map stays a lazy chunk; budgets above.

## Not done
- The preview's chips overlay the map; built as a row under the map (decision 0022 item 8). The panel Bix is a real sprite where the preview shows a placeholder box.
- The map marker for Bix is the existing placeholder disc, not the sprite.
- No rule-based accessibility audit and no screen reader pass.
- In headless software rendering the 3D map draws small in the stage; its camera framing is unchanged S3 behaviour and was not tuned here. Real-device frame rate was not measured.
- The floor change shows the flying Bix and a confirmation, not a lift animation. Final Mode.
- Store checklist and completion screens (S8); Finish opens the `/done` placeholder.
- No live AI call was made; the location service in tests resolves deterministically or is blocked.
- The preview comparison is by eye from screenshots; there is no pixel diff.
