# 0024: S9a end-to-end testing and responsive pass choices
Date: 3 December 2026. Sprint S9a (`s9a-quality`), roadmap I-15 only. S9 is split: S9a is I-15, S9b is I-16 (deployment readiness, not started, needs the owner). Status: accepted under the owner's blanket approval for the I-15 spec; the owner agreed I-15 may be verified in Chromium only.

## Decisions
1. **Accessibility tool.** `@axe-core/playwright` 4.14.1 is added as a dev dependency (`axe-core` 4.14.1 comes in transitively). Licence: MPL-2.0 (file-level copyleft, no effect on our code because the packages are only used by the test runner and are never bundled or shipped). There is no `README.md` yet, so the licence is recorded here and must be added to the README licence list when the README is written. Scan tags: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`. Serious and critical findings fail the run; moderate and minor findings are attached to the report as annotations.
2. **Guide me to an exit.** `guideToExit` now marks every store still on the route as skipped when it re-plans to the exit (facility stops and stores already skipped are not touched). Reason: the route after the exit is only the exit, so the dropped stores were neither reached nor skipped and the stop numbering and counts disagreed. With the change the stored progress is honest. "Still on your list" on the completion screen was already derived from items not bought, so it did not change.
3. **Stop N of M.** `storePosition` (domain) counts only stores that are on the trip: reached stores plus stores still ahead, excluding skipped stops, facility stops and the exit. N is the 1-based position of the store; M is that count. Before this, M also added the skipped stops, and the facility and exit stops could appear in the count.
4. **Review notes S6.** The remove-stop guard and the tap-label cap were extracted unchanged into `remove-guard.ts` and `tap-label.ts` so they can be unit tested. Behaviour is the same.
5. **Real defects fixed (smallest change each, each covered by a spec that now runs on every screen).**
   - WCAG 2.5.3 label in name: the brand link had `aria-label="MallWisp home"` while the visible text is the wordmark. The label was removed; the link now reads "MallWisp" plus a visually hidden " home", so its name is still "MallWisp home". The floor buttons of the side view and location map were named "First Floor, has stops" while the visible text is "FF has stops"; they are now named "FF has stops, First Floor" (the e2e selector was updated).
   - ARIA: the list of items on Screen 3 contained the "Add another item" button as a plain `div`; it is now a list item.
   - Contrast: waiting stops on the planning screen were drawn at 45% opacity (text and sticker below 4.5:1). They are now 70%. The static preview `design/previews/05-planning.html` was changed to match, so the preview stays the visual target. Owner may reconsider the look in Final Mode (F-01).
   - Tap targets: the invisible hit area of chips and tabs was 40 px (the inset is measured from the padding box, inside the 2 px border), now 44 px; the brand link, the "Details" toggle and the not-found links also reach 44 px. Painted sizes are unchanged except the brand link and the not-found link, which are now 44 px tall.
   - Focus: plain links and `summary` showed the browser's 1 px ring; they now use the 3 px ring token.
6. **Disconnected route test.** The e2e spec rewrites the lazily loaded `graph-*.js` chunk in the browser so every lift, escalator and staircase is missing. It exercises the real planning screen. It depends on the shape of the built chunk (`n={floors:` ... `};export{`) and will need updating if the bundler output changes.
7. **Performance proxy.** LCP and map frames per second are measured in headless Chromium with CPU throttling 4x, "Slow 4G" and software GL by the explicit-run spec `quality-perf.spec.ts` (`S9_PERF=1`). They are a proxy only and are labelled that way everywhere. They do not replace a real phone.

## Accepted exceptions
- Tap targets: inline links inside running text are exempt (none are below 44 px at present except text links that carry their own line). Elements covered by a modal sheet or the paused veil are not measured while covered.
- Axe: no rule is disabled. The `EXEMPT_RULES` list in `e2e/quality-a11y.spec.ts` is empty.
- Browsers: Chromium only for I-15 (owner agreed). Safari, Firefox, Edge and Samsung Internet remain owner checks.

## Not decided here
Deployment (I-16); the real README and licence list; rich motion (Final Mode).
