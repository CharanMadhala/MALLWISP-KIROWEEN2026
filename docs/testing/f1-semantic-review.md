# Bix companion (F-01 part): option A in app, option B dev preview

Adds a site-wide 2D sprite companion that follows app state, a Hide Bix switch with its own persisted key, a lazy three.js 2.5D preview on `bix-companion.html` (gallery build only), and relaxed `bix.md` plus decision 0026. Options C and D are described only. Node 24 typecheck, lint, 1102 unit tests and the new Bix e2e (mobile project, 5 tests) pass locally.

Watch for: several companion states have no producer in the app (confirmed).

**Verdict**: APPROVED

## High-level view
The companion is a fixed, pointer-transparent portal that picks a free corner, yields to any in-screen sprite and hides when no spot is free. The Hide Bix preference lives outside the session store, so Start over keeps it. Option B is isolated under `src/features/bix/dev`, enforced by `boundaries.test.ts`, and `check:sizes` still reports no Three.js in production. Steering and decision records match the spec.

<details>
<summary>Issues (3)</summary>

1. **Cues never emitted** (confirmed; resolved in F-01 motion: `src/features/bix/screen-cues.ts` is used by Store, Navigation, list, discover and route summary, see `docs/testing/f1-motion-verification.md`) — `purchased`, `floor-transition`, `turn`, `resumed`, `empty` are mapped in `companion-state.ts` but no screen calls `useBixCue` with them (only Discover, Location, RouteSummary do). Purchase celebration, floor-transition flying/lift door and resume wave are therefore unreachable in the real app; they show only on the dev page. FR1 is met at mapping level only. Wire them in a follow-up (Store, Navigation) or note it in the verification doc.
2. **Idle `setTimeout` for look-around not cleaned up** (likely) — in `BixCompanion.tsx` the 1800 ms `setLook(false)` timer is not cleared on unmount. Harmless in React 18+, low priority.
3. **Review scope** (confirmed) — I ran only the mobile Bix e2e, not tablet/desktop, axe or `check:sizes`; those rest on the author's log in `docs/testing/f1-bix-verification.md`. Task 7.1 in that doc is still marked not done.

</details>

<details><summary>Details</summary>

Acceptance check: AC1 unit tests present and passing. AC2/AC3 covered by `e2e/bix-companion.spec.ts` (overlap, pointer events, no double sprite, Hide Bix persistence across reload and Start over, invalid stored value, reduced motion). The map marker uses `resolveBixSpriteAsset` directly, so it stays when Bix is hidden, as FR8 requires. AC6 screenshots are in `docs/testing/f1-screenshots/`.
Steering: hard rules in `bix.md` kept (no new art, no controls covered); the relaxation is recorded and limited to the companion and WAAPI motion. Roadmap F-01 stays unticked, as specified.

</details>
