# S11 Owner changes: design

Roadmap: I-18, I-19, I-20, I-21, I-22, I-23. Initial Mode. Steering used: `design-system*.md`, `bix.md`, `engineering-practices.md`, `product.md`, `deployment.md` (secrets), `documentation-governance.md`. Previews touched: `design/previews/09-navigate.html` (new option page), `design/previews/bix-cutouts.html` (face crop review). Each change below lists the files it touches; nothing else is refactored.

## 1. Shell: Bix face brand mark (I-18)

- **Asset:** add a `face` entry to `scripts/bix-cutout/config.ts`: source `Bix_2.jpeg`, crop box around the head (ears, glasses and mouth inside, no hand), the same `edgeClean` and `neutral` settings as friendly-wave, sizes `[64, 128]` (32 px tile at 2x and 4x), alt "Bix's face". The crop box is found with `npm run bix:cutout -- --measure` and shown on `bix-cutouts.html`. Output `src/assets/bix/bix-face-64.webp` and `-128.webp`; the manifest entry starts with `approved: false`.
- **Pose type:** `face` is added to the pose union in the cutout schema and manifest, but the companion and `BixSprite` pose pickers do not offer it (it is a brand asset, not an expression).
- **BrandMark:** the 34 px primary face tile shows the face image (`object-fit: contain`, about 30 px) when the manifest says approved, else the current "Bix mark" text. The image is decorative (`alt=""`), the tile stays `aria-hidden`. CSS Modules only; the press offset is unchanged.

## 2. Product images (I-19)

- **Source:** Openverse (`https://api.openverse.org/v1/images/`), anonymous, about 1 request per second, page size up to 20. Query parameters: `q`, `license=cc0,pdm,by`, `page_size=20`, `mature=false`. Pexels was dropped (needs a key; owner answer).
- **Script:** `scripts/product-photos/` (dev only, `npm run photos:fetch`, never imported from `src/`). Reads `products.json` and `categories.json`, builds a query per product from generic words: subcategory or category label, then colour and material (for example "black running shoe", "white cotton shirt", "ganesha idol brass"). Brand and model words are never used. Responses are cached in `scripts/product-photos/.cache/` (git-ignored); a stopped run resumes. Requests are spaced at least 1.1 s apart; HTTP 429 or 5xx waits and retries up to 3 times. The first unused result that passes the filters wins; used ids are tracked so no photo repeats. Filters: licence in the allowed set, width and height at least 400 px, no title or tag words that point at logos or adverts ("logo", "advert", "store front", "sign").
- **Download and resize:** the full image URL is downloaded (timeout 20 s), then `sharp` makes `public/products/{productId}.webp` at 480 px square (cover crop, quality search 80 down to 55 to stay under 40 KB).
- **Manifest:** `src/assets/products/photos.json` (generated, committed): `{ [productId]: { file, openverseId, title, sourceUrl, creator, creatorUrl, license, licenseVersion, licenseUrl, query, approved } }`. `approved` starts `false`; the owner approves on the review sheet (a `--approve-all` flag sets every remaining entry after review).
- **Review:** the script writes `design/previews/product-photos.html` (grid: product name, query, photo, licence, credit) and a contact-sheet PNG for Kiro's own first pass. Kiro drops clearly wrong picks with `--swap PR-...` (next result) or `--drop PR-...`; the owner then reviews the page.
- **App:** a `ProductPhoto` component in `src/features/discover/` reads the manifest (validated with Zod) and renders `<img loading="lazy" decoding="async" width height alt="">` for approved photos, or the current placeholder; a load error falls back to the placeholder. Used on `ProductTile` and `CompareView`. "Details" shows the credit for CC BY photos and a short "Public domain photo" line for CC0 and PDM, with links (`rel="noopener noreferrer"`, new tab). The footer honesty row adds "Product photos are openly licensed; credits are in each product's details".
- **Budget:** images live in `public/` and are not in the JS bundle. The manifest (about 219 entries) is dynamically imported with the catalogue, not in the initial chunk. `check:sizes` confirms.
- **CSP:** images are same-origin, so `netlify.toml` needs no change.
- **Licences in the README:** CC BY 2.0 and 4.0 photos are listed with their credits through the manifest; the README points at it.

## 3. Planning, Screen 5 (I-20)

- New `src/features/planning/timing.ts` holds every tunable value: `STAGE_MS` (600 → 1200), `STOP_REVEAL_MS` (1000 per stop), `LANE_SCROLL_S` (18 → 36). `MIN_STAGE_MS` in `planner.ts` re-exports `STAGE_MS` so existing callers and tests keep working.
- `usePlanner` waits on the arranging stage until every stop has had its reveal slot, so the last stop is in place before "Planning floor changes" starts. With four stops that is about 1.2 + 4 + 1.2 + 1.2 ≈ 7.6 s; three stops ≈ 6.6 s (in the 5 to 7 s target for the demo trip of three stores). Values can be changed in one file.
- Each `.order li` gets `style="--i: n"` and the `in` class slides it from 12 px below with opacity, `transition-delay: calc(var(--i) * STOP_REVEAL_MS)`. Reduced motion: no transition, all in place. "Skip animation" already jumps to the final stage.

## 4. Route summary, Screen 8 (I-21)

- **Reveal:** new hook `useRevealOnScroll(containerRef)` in `src/features/route-summary/`. One `IntersectionObserver` with `threshold: [0, 0.5]` watches every element with `data-reveal` inside the timeline (floor header band, start card, stop cards, floor-change pills, walk lines). It sets `data-visible="true"` when `intersectionRatio >= 0.5`, else `false`. CSS: `[data-visible="false"] { opacity: 0; transform: translateY(16px) }` with the screen-change duration and easing tokens. The hook does nothing (all visible) under `prefers-reduced-motion: reduce` or when `IntersectionObserver` is missing. Items taller than twice the viewport use `ratio >= 0.5 of the viewport` instead, so they cannot stay hidden.
- **Focus:** `:focus-within` on a revealed element forces `opacity: 1` so keyboard users never focus an invisible card. Content is never `display: none` or `aria-hidden`.
- **Switch store:** `RouteSummaryScreen` navigates to `/discover` with state `{ itemId, returnTo: 'route' }`. `DiscoverScreen` reads `returnTo`. In return mode `DiscoverView` gets `returnMode`: the item tabs show only that item, the sticky bar shows "Back to route" (primary) instead of Back and Continue. A new session action `returnToRoute()`: requires a choice for every routed item as `continueFromDiscovery` does, requires a stored `start`, then completes `discover`, `start` and `planning` again. If the start is missing it falls back to `/start`. The route guard then allows `/route`. Back without a change also uses `returnToRoute()` (choices are unchanged, so steps are restored as they were).
- Note on history: Discovery's return mode comes from the history entry. Browser Back from `/route` to `/discover` shows the normal Discovery screen (the normal flow), which is acceptable.

## 5. Navigation, Screens 9 and 10 (I-22)

- **Remove the instruction button:** remove the button, the `acknowledged` notice and `onCompleted` from `NavigationView`, and its handler in `NavigationScreen`. `confirmInstruction` stays in the domain only if another caller uses it; otherwise it is removed with its tests. The schema field for confirmed instructions in persisted navigation stays readable (old sessions still load) but is no longer written. `product.md` section "In-journey controls" drops row 1 and is renumbered in the text only.
- **Next-stop facility:** `insertFacilityStop(graph, request, type, { position: 'next' })` limits the search to position 0 (between the current position and the next stop) and picks the instance with the least added time there. `addFacilityStop` in `src/domain/navigation/progress.ts` passes `'next'`. The cheapest-anywhere mode stays the default for other callers. Unit tests cover both. The notice text stays ("Added X. It adds about N minutes of walking.").
- **Map moves to the stop:** `MapRendererProps` gets an optional `focus?: { token: number; floor: FloorId; x: number; y: number }`. `ThreeMapRenderer` passes it to `CameraRig`, which eases the goal to `x`, `z = y` at a closer distance (0.6 of the default fit) when the token changes, using the existing camera ease. `NavigationScreen` sets `floorChoice` to the facility's floor and a new focus token after a successful add. Pointer input still takes over at once.
- **Phone layout (blocked on the owner's choice):** `design/previews/09-navigate-phone-order.html` shows four frames side by side with the preview mock data: Option P (panel pinned at the top, the map scrolls under it) and Option S (panel sits above the map and scrolls with the page), each at 390 px (phone) and 768 px (tablet, which only changes if the 820 px breakpoint is picked). After the owner picks, the CSS change is in `NavigationScreen.module.css` (`order` and, for P, `position: sticky; top: header height` with the night panel background) inside the chosen breakpoint. The map keeps a minimum height of 50vh so it stays usable.

## 6. Completion, Screen 12 (I-23)

- `DoneView` swaps the static sprite for a small `CelebrateBix` component (in `src/features/completion/`): phase `fly` renders `BixSprite pose="flying"` gliding from the left edge of the tile to the centre with a slight arc (Web Animations API, 900 ms, the motion easing); phase `celebrate` renders `pose="celebrating"` with a squash keyframe (scaleY 0.9 → 1.05 → 1, 300 ms); the `Celebration` sparkles start in this phase; then a gentle infinite bob (translateY ±4 px, 2.4 s). Both sprites stay on the lilac tile (flying and celebrating are approved on light and lilac; neither sits on night).
- Reduced motion: phase starts at `celebrate`, no glide, squash or bob.
- The companion stays hidden on this screen because it already shows its own Bix.

## 7. Reminder I-24

Roadmap entry only: "Screen pointing in navigation: owner to explain (Proposed)".

## 8. Testing

- Unit: `insertFacilityStop` next mode; `addFacilityStop` puts the facility first; `returnToRoute` step restore and the start-missing fallback; `useRevealOnScroll` with a fake observer (threshold logic, reduced-motion no-op); `ProductPhoto` approved, unapproved and missing; photos manifest schema; planning timing (reveal order, stage wait); `BrandMark` approved and placeholder; `NavigationView` has no instruction button; the `CelebrateBix` reduced-motion path.
- E2E (Playwright): update the journey tests that click "I've completed this instruction"; add Switch store → Back to route; facility stop becomes next; route reveal at 390 px (scroll and check `data-visible`); completion Bix present. Run the full mobile, desktop and tablet suite at the end.
- Script tests: query builder (no brand words), duplicate avoidance, resume from cache (no network in tests).
- `ci:build`, `check:sizes`, `validate:data`.

## 9. Risks

- Openverse search quality for niche items (idols, ethnic wear) may be poor: those keep the placeholder (R3 allows it).
- Flickr product photos often show logos: owner review is the control.
- Image weight: 219 × about 30 KB is about 6.5 MB on disk, but each tile loads only its own photo lazily.
- The face crop may need a few tries; the placeholder stays until approval.
