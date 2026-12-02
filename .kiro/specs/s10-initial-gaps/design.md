# S10 Design: Close the Initial Mode gaps
Roadmap: I-15, I-16a. Mode: Initial. Choices below are proposals under the blanket approval; the owner asked to see all options, so each decision lists them. The chosen option is marked CHOSEN and is recorded in decision 0025.

## 1. Approach
Tests and small fixes first, then the visible map work, then docs. Each task is a separate commit. Existing specs stay. New specs reuse `e2e/quality-support.ts` and `e2e/trip-support.ts` (console-error watcher, session reader, journey helpers). Every defect found is fixed with the smallest change plus a regression test; anything needing a redesign goes to "Open items" in the report.

## 2. Browser projects (tasks 1 and 2)
`playwright.config.ts` today has `mobile` (390 x 844) and `desktop` (1280 x 800).
- Add `tablet`: Chromium, 768 x 1024, `hasTouch: true`. Always on.
- Add `firefox` (desktop viewport) and `webkit` (desktop viewport; a WebKit mobile-like project only if it is cheap).
- Options for cross-browser: (a) default on: slow, and fails on hosts lacking libraries; (b) opt-in by environment variable; (c) separate npm script only. CHOSEN (b): `MALLWISP_BROWSERS=cross` adds the two projects, plus an npm script `test:e2e:cross` that sets it, so the default run stays sane and the owner's PC can run both.
- Specs that branch on `testInfo.project.name` or `isMobile` are reviewed deliberately: tablet is not "mobile" for bottom sheets (sheets apply at 560 px and below only), so project-name checks become viewport-width checks.
- Launch honesty: try launching each engine first. If a library is missing, try a cheap fix (download the .deb libraries into a local prefix and set `LD_LIBRARY_PATH` for the run). If that is not cheap, record "could not launch" with the error. Never count a launch failure as a pass.
- WebGL: in engines without WebGL the capability check in `map/capability.ts` must choose the isometric SVG renderer. Specs assert that the fallback and the steps list render; they do not skip.
- Tablet checks: `document.scrollingElement.scrollWidth <= innerWidth` on every screen; grid column counts via computed style on the discovery, list and completion grids; focus and tap targets are covered by the existing a11y spec.

## 3. Bix sprite on the map (task 3)
Today `MarkerLayer.tsx` draws `bixPlaceholderTexture()` for markers of kind `bix`, and the SVG fallback has its own disc.
- Pose options: friendly-wave, flying-wave, flying, thinking (the only poses approved on night; the map is a dark panel and `BixSprite` shows a placeholder for any other pose on night). Thinking implies processing, flying implies live movement (which contradicts "last confirmed position, never a live guess", `bix.md` section 6), flying-wave is a big greeting pose whose wings widen the silhouette at 32 to 48 px. CHOSEN friendly-wave: a still, upright pose that reads as "you are here" at small size, and its 512 px WebP is the right resolution for a 48 px sprite at 2x DPR. If review finds the silhouette unclear at 40 px, the fallback choice is thinking.
- Source: the existing manifest and `BixSprite` URL map. Export one small helper from `src/ui/BixSprite/` that returns the URL and alt text for a pose and surface so the 3D layer and the SVG layer use the same file and the same approval rule (no second copy of the approval logic, no import from `design/`).
- 3D renderer: load the URL as a texture inside the lazy map chunk, drawn as a screen-facing sprite at the confirmed node with the existing ring, `renderOrder` above route and pins, size 40 px target (clamped to 32 to 48 by the camera zoom). Texture is created once and disposed on unmount.
- SVG fallback: an `<image>` with the same file inside the existing marker group, plus a `<title>` as alt text.
- Accessibility: a WebGL canvas has no per-object alt text, so the map wrapper holds a visually hidden element with `data-testid="bix-marker"` and the text "Bix marks your last confirmed position: <landmark or store name>" (one per map, not per floor). Position is also stated in the instruction panel and steps list, so the sprite is never the only signal.
- Reduced motion: the sprite is static (no hop animation is added in this sprint).
- If the sprite file fails to load, the existing placeholder disc is used as a visible fallback so the position is never lost; this is a runtime fallback only and is covered by a unit test.
- Size budget: the sprite is already in `src/assets/bix` (under 100 KB); `check:sizes` must still pass.

## 4. Map frame rate (task 4)
Baseline first. `e2e/map-perf.spec.ts` and `e2e/quality-perf.spec.ts` give the stacked-floors case; a new explicit-run `e2e/s10-perf.spec.ts` (skipped by default like the other perf specs) records before and after into `docs/testing/s10-perf.json`, three runs each, median reported, labelled proxy (software GL, 4x CPU throttle, not a phone).
Already in place (from `ThreeMapRenderer.tsx`): `frameloop` is `demand` while visible and `never` when hidden; `dpr={[1, 2]}`; instanced props (S3).
Candidate techniques, each kept only if the median improves and screenshots are unchanged:
1. Merge static geometry per floor (walls, floors, partitions) into one mesh per material.
2. Share materials and reduce the material count; use `MeshBasicMaterial` where lighting adds nothing visible.
3. Cap DPR at 1.5 on touch devices if the look is unchanged at 390 px (the budget in `engineering-practices.md` allows 2).
4. Invalidate only on camera, route, selection or floor change (audit for stray `invalidate` or continuous `useFrame` work).
5. Do not draw labels and facility sprites that are hidden by the current zoom (already toggled by visibility; check they are skipped by the renderer).
6. Simplify non-active floors only where already specified (faded outlines) and only if the image is identical.
Options considered and rejected for now: lower-resolution render target (changes the look), a WebGPU path (not supported on the browser matrix), moving to a worker with OffscreenCanvas (large change, Safari 16 support). Result is reported honestly; if the budget is still missed the report says so and the owner's real-phone check stays open.

## 5. Walking totals model (task 5)
Facts from the code: `NavProgress` stores `walkedM` and `walkedMs`. On arrival the whole first leg is added. On any re-plan (`skipStop`, `changeNext`, `addFacilityStop`, `relocate`, pause and resume elsewhere) `replan` adds `walkedSinceAnchor`, the distance of the leg up to the last confirmed checkpoint. The undercount is the unconfirmed remainder, and in the relocate case the shopper physically walked from the last confirmed node to the node they now confirm.
Options:
- A. Keep as is (confirmed part only). Never invents, but undercounts after relocation.
- B. On relocate, add the shortest walking path from the last confirmed position to the newly confirmed position (planned with the same graph and preference). It is derived only from two positions the shopper confirmed, so it is not invented; it is a lower bound, because the shopper may have walked further. Skip, change next, add facility stop and pause add the confirmed part only, because they confirm no new position and the remainder is unknown.
- C. Estimate the unconfirmed remainder as a fraction of the leg. Invents data. Rejected.
CHOSEN B (implemented as designed; no inconsistency found with the code, and no stored field was added, so `schemaVersion` is unchanged). Details: `relocate` computes `planRoute` from the old position to the new node with no stops beyond that node; if the path is not found (unreachable), it adds nothing and does not fail the relocation. Pause and resume elsewhere uses `relocate`, so it is covered. The caption stays "walking, estimated"; the report and decision say the figure is a lower bound. No stored field is added, so `schemaVersion` does not change and no session migration is needed (if implementation shows a field must be added, the version is bumped with the existing "start fresh" path from `engineering-practices.md` section 3, and seeds are updated). Unit tests in `src/domain/navigation` fail on the old code: relocate across floors adds the connector walk; relocate on the same floor adds the corridor distance; unreachable adds zero; skip adds only the confirmed part. A completion e2e asserts the totals after a relocate.

## 6. Disconnected-route test seam (task 6)
Graph data loads through `loadLazyMall()` in `src/features/navigation/map/load-lazy-map-data.ts` via `import.meta.glob`, so there is no network JSON to intercept.
Options:
- A. Route-intercept the built chunk (current spec). Fragile, rejected.
- B. A query flag read in production code. Present in production, rejected.
- C. A named test patch applied after the graph loads, active only in the `gallery` mode: `if (import.meta.env.MODE === 'gallery') graph = applyTestGraphPatch(graph)`. Vite replaces `import.meta.env.MODE` at build time, so the branch and the module import (a dynamic `import('./test-seam')` inside the branch) are removed from `dist`. The patch name comes from `window.__mallwispTestSeam` set by Playwright `addInitScript`. Only named patches exist (initially `no-connectors`), never arbitrary data from the page.
- D. Separate graph file served by a Vite plugin in gallery mode. More moving parts.
CHOSEN C. The seam file lives at `src/features/navigation/map/test-seam.ts` with the marker string `mallwisp-test-seam`. A unit test covers the patch. The spec sets the patch with `addInitScript`, and a second check proves that without the patch the same journey connects (so the spec cannot pass for the wrong reason). `npm run build` followed by `grep -R mallwisp-test-seam dist` must find nothing; this is a task and is recorded in the report. This trades one small, guarded test-only branch in production source for a robust spec; the guard is a build-time constant, so no runtime cost or attack surface ships.

## 7. Lock cleanup (task 7)
Done in FEAT-002 (`chore(deps): clean package-lock libc churn`). This sprint verifies `npm ci` on Node 24 and that `git diff` of the lock shows no churn after `npm install`.

## 8. README (task 8)
Sections: what it is, quick start, requirements (Node 24 via `.nvmrc`), scripts table (from `package.json`), project layout, private reference folders (exist only on `origin/rawfile`, never committed), testing and browser support (states proxy numbers and that the engines are Playwright builds), credits and licences (read from `node_modules/*/package.json` and the `@fontsource` licence files; Plinth credit text read from the design pack with `git show origin/rawfile:...`, never copied into the repo), Bix art rights note (handover section 7 item 4), licence pending (no `LICENSE`). The reference mall name is never written; a grep against the names in the handover section 7 files checks this.

## 9. Local deployment readiness (task 9)
Use `npx netlify-cli` (not in dependencies). Steps, each logged to `.agents/s10-logs/netlify-*.log`:
1. `netlify build --offline` (or the closest offline form) to run `ci:build` and bundle the functions.
2. Serve the built output locally (`netlify dev` or `netlify serve` without login) and `curl -I` for the headers: CSP, `X-Content-Type-Options`, `Referrer-Policy`, frame protection; check a deep link such as `/route` returns the app (SPA redirect), and the functions respond (`/.netlify/functions/health`, extraction with the scripted provider).
3. A real browser (Playwright Chromium) walks the served build and collects CSP violation console messages. Real violations (fonts, images, Bix WebP, workers, blob) are fixed in `netlify.toml` with a decision note; the CSP is never loosened to `unsafe-eval` or wildcards without a recorded reason.
4. Anything that needs an account is skipped and recorded.
Output: `docs/setup/deployment-readiness.md` with variables read from `.env.example` and `src/server` (not recalled from memory), a readiness checklist, and the I-16b owner steps: preview deploy, synchronous function timeout, current free credit quota, rate-limit availability on the Free plan, the client IP header in production, India latency. All stay "not verified".

## 10. Documentation and records
Decision `docs/decisions/0025-s10-initial-gaps-choices.md` records the choices in sections 2 to 6 and 9. Report `docs/testing/s10-verification.md` has real counts per project, perf before and after (proxy), Netlify checks, and "Owner checks left" and "Open items". Roadmap: split I-16 into I-16a (ticked only if verified) and I-16b (open), I-15 stays In review unless every check doable here passes, fix the Stage 3 line to mention S7, S8, S9a and S10, add the README note. `docs/setup/getting-started.md` gains the Firefox and WebKit install and the pointer to the README and readiness doc. `docs/kiro-setup-overview.txt` is updated if the spec or docs list changes.

## 11. Risks
Firefox and WebKit may not launch here (missing system libraries, no apt). Frame rate may not reach 30 fps in software GL. The CSP may need a small fix. The sprite silhouette may read poorly at 32 px. Each is reported honestly if it happens.
