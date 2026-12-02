# S6 Design: Start Location, Route Summary, Planning Animation, Taxonomy Wiring
Roadmap: I-09, I-10, I-17a. Mode: Initial.

## 1. Architecture
```
src/domain/location/        pure: normalise, floor words, pillar parse, candidate search, confidence, shortlist
  index.ts types.ts normalise.ts pillar.ts search.ts resolve.ts location.test.ts
src/domain/route-plan/      pure: input from session choices to a routing request and view model
  index.ts build-request.ts view-model.ts route-plan.test.ts
src/features/location/      Screen 7 (lazy data loader, state machine, view, service)
src/features/planning/      Screen 5 (staged planner hook, view)
src/features/route-summary/ Screen 8 (controller, view, mini map)
src/server/handlers/        extract.ts, location.ts (+ real-taxonomy wiring, ID checks)
src/server/ai/taxonomy-source.ts  builds Taxonomy from categories.json for netlify wrappers
netlify/functions/*.mts     thin wrappers pass the taxonomy
```
`src/domain` imports nothing from React, DOM, server or Netlify. Data is loaded by feature loaders and passed into domain functions, as in S5.

## 2. Location resolution (domain)
`resolveLocation(text, index) -> Resolution`, with `index` built once from landmarks, stores and floors (`buildLocationIndex`).
Steps (ai-and-data-integrity section 6):
1. `normalise`: lower case, strip punctuation, collapse spaces, apply alias fixes (`1st`, `ground`).
2. `detectFloor`: words to floor ids (basement, lower ground, ground, upper ground, first, 1st, second, 2nd, top, third, food court floor => TF). Result: a floor id, or none.
3. `parsePillar`: regex for column A-H and row 1-14 with optional "pillar" and separators. If a floor is known, candidate `LM-{floor}-P-{col}{row}` must exist; if not known, collect every floor where it exists.
4. Token and fuzzy match (Dice coefficient on character bigrams, threshold 0.82, whole alias or name) against landmark aliases, landmark names and store names (stores become candidates with the store entrance node). Filter by floor when detected.
5. Classify:
   - `exact`: one candidate with an exact alias, pillar or store-name match on a known or unique floor.
   - `probable`: one candidate by fuzzy match above the threshold.
   - `ambiguous`: 2 to 15 candidates.
   - `none`: no candidate.
   More than 15 candidates is cut to the 15 best by score, deterministic tie-break by id.
Return `{ confidence, candidates: Candidate[], question?: string, needsAi: boolean }`. `needsAi` is true only for `ambiguous` or `probable` with a non-empty shortlist when the shopper has not chosen yet, and the shortlist has 1 to 15 entries. `exact` never needs AI.
A `Candidate` is `{ kind: 'landmark'|'store', id, name, floor, description, nodeId, x, y }`. Fire stairs, fire exits (EXIT) and non-routable landmarks are excluded at index build.
`validateAiChoice(result, shortlist)` keeps only ids in the shortlist, in shortlist order, and returns `none` if empty. Used after the Zod parse.
`snapToNode(point, floor, graph)` for the map tap: nearest non-fire graph node on that floor (Euclidean), rejected if more than 12 m away.

## 3. Route plan (domain)
`buildRouteRequest({ stops, start, preference, manualOrder, removedStoreIds, places })` maps stores to place ids (a store's place id is its graph place). Unrouted stops (no place) are reported and not sent. `planRoute` from `src/domain/routing` runs; `toViewModel(route, graph, catalogue)` groups legs by floor, lists connectors with human text ("Escalator up to First Floor"), adds per-stop added distance and totals. Optimised order when `manualOrder` is null, else `order: 'manual'` with the stored order filtered to remaining stores plus any new stop appended. Errors map to plain messages. More than 8 stops returns `too_many_stops` before calling the engine.

## 4. Session v4
Add to `SessionSchema`: `start: z.strictObject({ nodeId, label, floor }).nullable()`, `preference: z.enum(['lift','escalator','stairs'])`, `manualOrder: z.array(storeId).max(8).nullable()`, `removedStoreIds: z.array(storeId).max(20)`. Defaults: null, `escalator`, null, []. `SCHEMA_VERSION = 4`. Actions: `setStart(start)` (completes `start` after truncating `planning`), `clearStart()`, `setPreference(p)` (truncates `route`), `setManualOrder`, `removeStop(storeId)`, `restoreStop`, `completePlanning()`, `confirmRoute()`. Any change to list or choices clears start-dependent route inputs (manualOrder, removedStoreIds) and truncates from `list` or `discover` as today; changing the start truncates from `planning`. Ids are re-validated against loaded data at use; a stale start node returns the shopper to `/start` with a short message. Update every e2e spec that seeds `localStorage` (`journey.spec.ts`, `discover.spec.ts`, `discover-screenshots.spec.ts`) and the unit tests that write version 3 sessions.

## 5. Screen 7 state machine
States: `idle`, `resolving`, `candidates`, `needs-detail`, `ai-unavailable`, `confirm`, `confirmed`. Pure reducer in `location-state.ts` with tests. The service interface `LocationService.interpret(text, shortlist)` has an HTTP implementation (same pattern as `assistant/http-service.ts`: 8 s timeout, typed failures, Zod envelope) and a fake for tests. `attemptKey` increments per submit; `sessionId` shared with the assistant. Manual panels: landmark list (grouped by floor, with search) and tap map (floor tabs plus the S3 `MapView` with a click handler that returns a floor point; if `MapView` has no click hook, add a minimal `onFloorPoint` prop to the renderer interface and the Three renderer, with a test). The confirm map shows one `start` marker.

## 6. Screen 5 planning
`usePlanner` runs the pure planner stages as async steps with a minimum 600 ms display per stage (skippable), exposing `{ stage, stops, status, error }`. Stages: find stores (build graph and places), arrange (order), floor changes (connectors), checkpoints (extract). Status `done` calls `completePlanning()`. Unmount cancels timers. Reduced motion detected with the existing hook.

## 7. Screen 8
`RouteSummaryScreen` loads data lazily, computes the view model with `useMemo` keyed on session inputs, and shows an inline loader while recomputing (always at least one frame). Components: `FloorSection`, `StopCard` (move up and down, remove, switch store), `ConnectorPill`, `TripSummary` (four totals, preference radios, mini map, Start navigation), `MobileBar`. Mini map is the lazy S3 `MapView` in a fixed-height card with the route and markers.

## 8. I-17a wiring
`src/server/ai/taxonomy-source.ts` exports `loadTaxonomy(raw: unknown)` returning the parsed taxonomy or undefined; wrappers import `categories.json` (Netlify bundles JSON) and pass `createAiDeps(process.env, { taxonomy })`. Location handler gets optional `knownIds` in deps (from landmarks and stores) and rejects shortlist ids outside it with `bad_request`. Tests: `handlers.test.ts` additions using real taxonomy, `scripted` provider, plus a wrapper-import test that the `.mts` files reference the taxonomy source. `docs/api/` updated.

## 9. Error handling
Every service failure is typed; nothing throws into the UI. Loader failures show retry. Graph build failure or unreachable stops show the message and the next actions. Stored start validated on use.

## 10. Testing
Unit: location pipeline (table of inputs from scenarios and product.md examples, property: never returns an id outside the index; fire exits never returned), validateAiChoice, snapToNode, route-plan (demo scenario, preference change, manual order kept, remove stop, too many stops, unreachable), session v4 schema, store actions and truncation, location state reducer, planner stage logic, handler tests with the real taxonomy. Component static-render tests for the three views. Playwright (mobile and desktop): pillar start, ambiguous lift, AI unavailable fallback to list, map tap, planning to route, preference change, reorder, remove, guards and refresh on `/route`, console errors fail tests. Screenshot comparison with the previews at 390 and 1280.

## 11. Decisions to record (0021)
Session v4 shape; AI only on shortlist; confidence thresholds; store names as start inputs; stops removable but not addable on Screen 8; I-17 split; no new dependency (state which if one is added).
