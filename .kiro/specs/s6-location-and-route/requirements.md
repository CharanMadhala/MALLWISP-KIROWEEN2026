Roadmap: I-09, I-10, I-17a
Mode: Initial
# S6 Requirements: Start Location, Route Summary, Planning Animation, Taxonomy Wiring

## 1. Objective
Replace the placeholders for Screen 7 (`/start`), Screen 5 (`/planning`) and Screen 8 (`/route`) with the locked designs, and wire the real taxonomy into the extraction and location endpoints. After this sprint a shopper who has chosen products can say where they are, confirm it on a map, watch real planning progress, and review an editable multi-floor route. Navigation itself (Screen 9) is S7.

## 2. User problem
The shopper has chosen stores (S5) but MallWisp does not yet know where they stand or in what order to visit the stores. They describe their position in words ("basement near pillar B12"), must see it confirmed on a map before anything is routed, and must be able to review, reorder, drop stores and change lift, escalator or stairs preference.

## 3. Approval and scope (owner, 3 December 2026)
1. The owner's blanket approval covers the S6 spec: requirements, design and tasks are written together and implementation follows. One PR per sprint, stacked, never to main. No deploys. No push by this work (the orchestrator pushes).
2. Roadmap I-17 is split: **I-17a** (this sprint) wires `data/mall/hollow-moon/categories.json` into `netlify/functions/extract.mts` and the `src/server` handlers; no key needed; tests use the scripted provider. **I-17b** (live-provider check) needs the owner's Gemini key and approval; it stays unticked and is **not attempted**. No live AI call is ever made in this sprint, in tests or in CI.
3. Screens are rebuilt from `design/previews/07-start.html`, `08-route.html` and `05-planning.html` (decisions 0004 to 0009). Nothing under `design/` is imported (decision 0007).
4. `scripts/author-data/` is not deleted (owner undecided).
5. Verification is in Chromium only; real-phone checks stay with the owner.

Assumptions (stated so they can be corrected):
- A. The start is stored as a resolved graph node plus a display label, not as free text. The text the shopper typed is not stored.
- B. The route is recomputed from the session each time Screen 8 opens; it is never stored. Only the shopper's inputs are stored: start, preference, manual order, removed stops.
- C. The shopper may remove stops on Screen 8 but cannot add new ones there (Back to discovery does that). "Switch store" means returning to `/discover` with the item focused; no new discovery logic.
- D. The AI is only asked when the deterministic pipeline cannot return one high-confidence candidate, and only with a shortlist of at most 15 candidates. If the AI is unavailable the shopper uses the landmark list or the map tap.
- E. Store names are valid start inputs ("outside Lifestyle on the first floor"); they resolve to the store entrance node.

## 4. Functional requirements

### Screen 7 Start location (I-09)
4.1 Prompt "Where are you in the mall right now?" with a text field, example chips (pillar, store and floor, lift) and the manual alternatives "Choose a landmark" and "Tap the map".
4.2 Deterministic resolution pipeline in `src/domain/location/` (pure TypeScript): normalise text; detect floor words; detect pillar patterns (`B12`, `b-12`, `pillar B 12`) on the detected floor; match store names, facility names and landmark aliases (token and fuzzy) to build candidates; classify confidence (exact, probable, ambiguous, none).
4.3 Exactly one high-confidence candidate: resolve with no AI call. A pillar without a floor resolves only if one floor has that pillar, otherwise it is ambiguous and asks for the floor ("basement" maps to LGF).
4.4 A store on several floors, an ambiguous lift or landmark, or an approximate description yields candidates shown as radio cards (name, floor, description). The shopper picks one.
4.5 Otherwise, when there is a single probable fuzzy candidate (amended in decision 0021: ambiguous lists are shown to the shopper without an AI call), call `/.netlify/functions/location` once per attempt with the text and the shortlist. The response is Zod-validated; any ID not in the shortlist is rejected; failures (timeout, rate limit, invalid, unavailable) fall back to the manual alternatives with a plain message and keep the typed text.
4.6 No match: ask for more detail and offer the manual alternatives.
4.7 Confirmation: a resolved location is shown as a landmark card (name, floor, description) with a marker on a map (S3 renderer, active floor) and the actions "Yes, this is me" and "Not right". No route without confirmation. Confirming stores the start in the session and completes the `start` step.
4.8 Manual fallbacks work without AI: a landmark list grouped by floor (excluding fire stairs and fire exits and individual pillars shown only through a search box), and a tap on the floor map that snaps to the nearest walkable node (not fire nodes).
4.9 Fire stairs and fire exits are never offered as a start. Pillars resolve to the node recorded in `landmarks.json`.
4.10 No QR, camera or microphone input anywhere.
4.11 The AI-unavailable state, the resolving state, candidates, needs-more-detail and confirmed states exist as in the preview.

### Screen 5 Planning animation (I-10)
4.12 Entering `/planning` (after confirming the start) runs the real planner in stages: finding stores, arranging destinations, planning floor changes, preparing checkpoints. The trip is planned in one synchronous call; the four stages show that real result (store count, order, floor changes, checkpoints) and are revealed one by one with a 600 ms minimum so the shopper can read them. A failure stops the display at the stage where it is reported. No fake percentages. (Amended in decision 0021.)
4.13 The "Your stops, in order" lane fills as stops are ordered (store sticker, floor, added distance). The animation never delays beyond real planning time except a fixed minimum of 600 ms per stage so the stage is readable, and the "Skip animation" link ends it immediately.
4.14 On success the "See my route" action completes `planning` and opens `/route`. On failure (disconnected route, data problem) a clear message and next actions (change start, change stores) are shown and `planning` is not completed.
4.15 Reduced motion: stages change without movement; the progress bar is static.

### Screen 8 Route summary (I-10)
4.16 Shows, from route data only: start, ordered stops grouped by floor, floor changes with the connector used, total distance (rounded to 10 m) and time (whole minutes rounded up), stops and floors counts.
4.17 Preference radios: lift, escalator, public stairs. Any change recalculates the route and shows an inline loader. Stairs mean public atrium stairs only; fire stairs and exits are never routed.
4.18 Reorder (move up and down buttons) switches to manual order and keeps the shopper's order on recalculation. A "Best order" action returns to the optimised order. Remove a stop recalculates; removing the last stop is blocked with an explanation.
4.19 "Switch store" returns to `/discover` for that item. Removing a stop that shares a store with another item removes the store stop only; the items stay on the list.
4.20 A disconnected or invalid route shows a clear message and no "Start navigation". "Start navigation" completes `route` and opens `/navigate` (placeholder until S7).
4.21 Up to 8 stops. More than 8 chosen stores shows a plain message on Screen 8 asking the shopper to remove stores, and blocks navigation until 8 or fewer remain.
4.22 A mini map shows the route using the S3 renderer in its lazy-loaded form, with the schematic-map honesty label.
4.23 Layout, theme, sticky summary card (laptop), sticky bottom bar (phone), floor-grouped timeline match decisions 0004 and 0006 and the preview.

### Session and guards
4.24 Session schema version 4 adds `start` (node id, label, floor or null), `preference` (default `escalator`), `manualOrder` (store ids or null) and `removedStoreIds`. Version 3 sessions are discarded with the existing notice. Stored data is validated with Zod and node and store ids are re-validated against the data on use.
4.25 Changing the list, the choices or the start truncates the journey from the right step (`start`, `planning`, `route`) and clears the route inputs that no longer apply. Guards redirect `/planning` and `/route` to the earliest incomplete step.

### I-17a Taxonomy wiring
4.26 `netlify/functions/extract.mts` and the other function wrappers build `AiDeps` with the taxonomy from `categories.json`, validated by `parseTaxonomy`. The location handler continues to accept a caller-supplied shortlist and additionally rejects candidate IDs that are not in `landmarks.json` or `stores.json`.
4.27 Wiring does not break the 8 s timeout, the AI budget or the scripted fallback. If the taxonomy fails validation the handlers answer `config` as before.
4.28 Tests (scripted provider only) cover extract and location handlers with the real taxonomy and landmarks. I-17b is recorded as pending.

## 5. UI/UX requirements
Rebuild the three previews at 390 px and 1280 px using `src/ui/` components (Button, Card, Radio, Tabs, Badge, Loader, Bix sprite). Screen 7 and 8 use the themes in `routeTable`. Honesty labels stay visible. Focus moves to the h1 on route change as elsewhere. Tap targets 44 px. Contrast 4.5:1. Reduced motion honoured.

## 6. Data requirements
Reads `landmarks.json`, `graph.json`, `stores.json`, `floors.json` and layouts through lazy loaders with Zod validation (follow `src/features/discover/catalogue.ts` and `src/features/navigation/map/load-real-map-data.ts`). No new data files. No mall values hardcoded in logic.

## 7. AI responsibilities
Only the shortlist call in 4.5. The AI never produces coordinates, nodes, routes or checkpoints. Route, order, distance, time, checkpoints and instruction text are deterministic (S2). Tests use the scripted provider; no live model is ever called.

## 8. Edge cases
Empty text; very long text (limit 1000); control characters; pillar that does not exist (`Z99`, `B15`); a floor word with no match; store present on two floors; two lifts; the AI returns an unknown ID; the AI times out; the shopper edits the list after confirming a start; start equals a stop's entrance (zero-length leg); stop on the same floor as start; graph build failure; disconnected stop; refresh on `/route` (restored from session); session with a stale start node id.

## 9. Acceptance criteria
9.1 "I'm in the basement near pillar B12" resolves to `LM-LGF-P-B12` without any AI call and is shown for confirmation.
9.2 "I am near the lift" presents the lifts as candidates and asks which one.
9.3 An unknown ID from the (scripted) AI is rejected and the shopper gets the manual fallback.
9.4 The demo scenario (start `LM-LGF-P-B12`, stops `ST-FF-001`, `ST-FF-007`, `ST-SF-008`) produces a connected route across LGF, FF and SF whose distance and time match the S2 engine output, in under 100 ms.
9.5 Changing preference, reordering and removing a stop each recalculate; manual order is kept on preference change.
9.6 No route or navigation without a confirmed start; guards enforce it.
9.7 Planning stages show the real planning result stage by stage (one computation, timed reveal); Skip animation works; failure shows next actions.
9.8 Screens match the previews at 390 px and 1280 px (screenshots recorded in the verification report).
9.9 `netlify/functions/extract.mts` loads the real taxonomy; handler tests with the real taxonomy pass with the scripted provider; no network access in tests.
9.10 `npm run ci:build` and `npm run test:e2e` exit 0 on Node 24.

## 10. Dependencies
I-03, I-04, I-05, I-06, I-08 (verified). Decisions 0004 to 0009, 0012, 0013, 0014, 0016, 0019, 0020. S7 consumes the stored start, preference and the route recomputed by the same function.
