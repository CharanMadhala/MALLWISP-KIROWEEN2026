# S7 Requirements: Navigation (Screens 9 and 10)
Roadmap: I-11. Mode: Initial. Approval: blanket owner approval for S6, S7, S8, I-15 specs (orchestrator briefing, 2 Dec 2026). No push, no deploy, no live AI call. Node 24 only.

## 1. Objective
Replace the `/navigate` placeholder with the flagship navigation screen and the in-journey controls, built from `design/previews/09-navigate.html` (copy, never import; decision 0007).

## 2. User problem
The shopper has a confirmed route (S6) and needs checkpoint-by-checkpoint guidance that never claims live tracking, and that adapts when plans or position change.

## 3. User flow
`/route` Start navigation -> `/navigate`. Shows the next instruction, distance to checkpoint, remaining stops. Shopper confirms "I've completed this instruction" then "I've reached the checkpoint"; position, Bix marker and next instruction update. Floor change checkpoints ask to confirm the floor. Overflow menu: I'm somewhere else, Skip destination, Change next destination, Add facility stop, Pause. Leaving `/navigate` asks whether to pause (existing ConfirmDialog). Resume asks to confirm location, then reroutes if changed.

## 4. Functional requirements
- FR1 Instructions and checkpoints come from `src/domain/routing` (checkpoints, instructions, rerouting). No AI.
- FR2 Instruction completion and checkpoint arrival are distinct. A checkpoint stays unconfirmed until "I've reached the checkpoint". Instruction completion alone never moves position.
- FR3 Position (Bix marker, route start for rerouting) is the last confirmed node, never a guess.
- FR4 Steps list: every remaining instruction with floor chip and distance, confirmed steps checked, current highlighted. Works with the map absent or WebGL unavailable.
- FR5 I'm somewhere else: reuse the S6 location resolver (text, landmark list, map tap), confirm, reroute remaining stops from the new node.
- FR6 Skip destination: remove the next (or chosen) stop and recalculate.
- FR7 Change next destination: pick any remaining stop to visit next; recalculate; manual order respected.
- FR8 Add facility stop: choose a facility type (refreshments, food, washroom, seating) from graph places; `insertFacilityStop` cheapest insertion; picks the instance with least added cost; shows added time. Facility stops are extra beyond the 8 store limit.
- FR9 Pause preserves progress, remaining stops and position. Pause state is shown with Bix resting. Resume always asks "I'm still at {last landmark}" (one tap) or correct it, then reroutes if changed.
- FR10 Facility filters toggle marker groups (chips on laptop; hamburger "Show on map" panel on phones). Fire exits shown with a distinct safety style and never routed.
- FR11 Floor transitions: floor-change checkpoint names the connector and asks to confirm; simple Bix flying/lift transition (Initial Mode, reduced motion respected).
- FR12 Bix: pointing in the instruction panel, resting when paused, flying at floor transitions, via `BixSprite` only.
- FR13 Arriving at a stop (checkpoint kind destination confirmed) marks the stop reached and opens `/store/:storeId` placeholder path if present, otherwise shows an in-panel "Store reached" state with Next action. Store checklist is S8; do not build it.
- FR14 When all stops are reached, enable "Finish" going to `/done` (placeholder until S8).
- FR15 Honesty labels: "Schematic map, not an official floor plan"; no tracking claims; simulated/confirmed wording.

## 5. UI/UX
Dark map with light instruction panel; bottom sheet on mobile, 360 px side panel on desktop; floor tabs floating above; map controls on one side; header compact, footer hidden on `/navigate`. All states: loading floor, active, floor change pending, rerouting, paused, error, map unavailable (steps list only). Matches preview at 390 and 1280.

## 6. Data
Session schema bumps 4 -> 5 with a strict, validated `navigation` object (confirmed position node id, confirmed checkpoint count, instructions done count, reached, skipped and facility stop ids, active flag). Restore validates against graph data on use; invalid -> safe reset to route summary with a short message. Update every e2e spec that seeds localStorage.

## 7. AI
None. Location resolution may use the S6 AI shortlist fallback only through the existing service; tests use the fake/scripted provider.

## 8. Edge cases
Disconnected after reroute (clear message, keep prior route); skipping last stop; facility with no reachable instance; pause at floor change; refresh mid-navigation restores to same checkpoint; stale stored ids rejected; WebGL unavailable; double-tap confirmations idempotent.

## 9. Acceptance criteria
AC1 Unit tests cover the navigation state machine (instruction vs arrival, skip, change next, facility insert, reroute, pause/resume, restore validation). AC2 e2e on 390x844 and 1280x800 cover confirm flow, floor change, I'm somewhere else, skip, facility stop, pause/resume, leave-prompt, steps list with WebGL disabled, no console errors. AC3 `npm run ci:build` and `npm run test:e2e` exit 0 on Node 24. AC4 Screens compared with preview at 390 and 1280. AC5 Axe/keyboard checks pass. AC6 Map chunk stays lazy and within budget.

## 10. Dependencies
I-04 (routing), I-05 (map), I-10 (route summary, S6 output), session v4.
