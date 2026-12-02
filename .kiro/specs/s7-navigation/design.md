# S7 Design
## Architecture
- `src/domain/navigation/` (pure TS): `types.ts`, `state.ts` (reducer: confirmInstruction, confirmCheckpoint, skip, changeNext, insertFacility, relocate, pause, resume), `session.ts` (derive current route from graph + stored progress: remaining stops from confirmed node via `planRoute`/`rerouteFrom`, `insertFacilityStop`), `facilities.ts` (facility groups from graph places). Idempotent actions; derived data recomputed, only compact progress is stored.
- Session v5: `navigation: { active, positionNodeId, confirmedCheckpoints, instructionsDone, reachedStopIds, skippedStopIds, facilityStopIds } | null`. Zod strict, bounded arrays; validated again against the graph at use.
- `src/features/navigation/` screen: `NavigationScreen.tsx` (controller hook `useNavigation`), `InstructionPanel`, `StepsList`, `ActionSheet` (overflow), `FacilityFilter` chips + `ShowOnMapPanel` (phones), `ResumeDialog`/relocate reuse of `src/features/location` views, `FloorTransition` (Bix flying). Map via the existing lazy `MapView`; map markers: Bix at confirmed node, destinations, start. CSS Modules; tokens from `src/ui/`.
- Register `/navigate` in `src/app/routes.tsx` SCREENS; compact header, no footer per route-table variant. `useLeaveNavigationPrompt` already blocks leaving; "Pause" sets `paused` and navigation stays restorable.
## Data flow
Graph (bundled data via existing loader) + session choices -> `planFromChoices` -> route; navigation progress selects current leg/checkpoint/instruction; confirmations update stored progress; reroute actions recompute from `positionNodeId` and remaining stops (manual order kept).
## Errors
Plan failure keeps previous progress and shows an inline notice with next action. Stored progress that fails validation clears `navigation` and returns to `/route`.
## Testing
Vitest for domain and components; Playwright (mobile and desktop) incl. WebGL-disabled steps list; screenshots to `docs/testing/s7-screenshots/`.
## Decisions
Stored state is progress only (not the route), so data changes cannot leave a stale route. No new dependency.
