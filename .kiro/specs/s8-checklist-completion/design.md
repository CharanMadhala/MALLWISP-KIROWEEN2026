# S8 Design: Store checklist and completion
Roadmap: I-12. Mode: Initial.

## 1. Architecture
- `src/domain/navigation` (pure): `NavProgress` gains `purchasedItemIds`, `doneStoreIds`, `walkedM`, `walkedMs`, `exiting`. New functions `setPurchased`, `setStoreDone` and `guideToExit`. `deriveView` exposes `walkedSinceAnchor`. `confirmCheckpoint` adds the whole first leg on arrival and `replan` adds the confirmed part of the leg, so every re-anchor keeps the walking already done.
- `guideToExit(graph, progress, preference)`: for each place with facility type `entrance`, `planRoute` from the confirmed position; the lowest `totalCostMs` wins; the result re-plans with `order: [exitId]` and `exiting: true`. Fire exits are not places in the graph, so they can never be chosen.
- `src/app/session-schema.ts`: `NavigationSchema` extended, `SCHEMA_VERSION = 6`. Checklist state lives inside `navigation` so a fresh navigation (`confirmRoute`, Back to route) starts with an empty checklist and no extra top-level field changes every seed.
- `src/features/store/`: `StoreScreen` (controller: loads trip data, builds rows from `stopsForTrip` and the catalogue, edits progress, owns the next and facility sheets, reuses `NextSheet` and `FacilitySheet` from navigation) and `StoreView` (pure).
- `src/features/completion/`: `DoneScreen` (controller: builds the lists and tiles, runs `guideToExit`) and `DoneView` (pure).
- `NavigationScreen`: an effect opens `/store/:id` (replace) when `arrivedStopId` is a store and the trip is not exiting. Facility and exit arrivals keep the panel card; the exit card reads "Exit reached" with "Back to summary".
- Routes: `/store/:storeId` and `/done` registered in `routes.tsx`. The guard is unchanged (journey step `navigate` and `done`); the store controller adds the "reached" check and `DoneScreen` the "has progress" check. `DoneScreen` completes the `done` step.

## 2. Data flow
Arrive: `confirmCheckpoint` sets `arrivedStopId`, `reachedStopIds`, walking totals. Store: tick or complete writes `navigation`. Next: `continueAfterArrival` then `/navigate`. Finish: `completeStep('navigate')`, `/done`. Exit: `guideToExit` then `/navigate`; arrival there returns to `/done` through Finish.

## 3. Summary values
- Stores: reached stops whose place kind is `store`, of routed stops not removed.
- Bought: items in `purchasedItemIds`. Still on your list: every other list item.
- Walked and Time: `roundDistanceM(walkedM)` and `minutesRoundedUp(walkedMs)`. Estimated.

## 4. Visual
Tokens and components from `src/ui` (Card, Badge, Checkbox, Button, Notice, StoreSticker, Bubble, NightScope, BixSprite). Summary tiles are local to `DoneScreen.module.css` (soft rainbow tints, 4px white ring, 2px ink outline, hard 6px offset shadow, alternating tilt, no press base; tilt off for reduced motion). Bought items use ink names and a `#CFC6B8` border (decision 0006). Header variant for `/store` stays `night` per the route table; the page body is light.

## 5. Error handling
Trip data failure: error panel with retry on both screens. Unreachable exit: message on `/done`, progress unchanged. Unknown ids in stored progress are already rejected by `deriveView` on `/navigate`.

## 6. Testing
Unit: `navigation.test.ts` additions, `session-schema.test.ts` rows, `StoreView.test.tsx`, `DoneView.test.tsx`, `NavigationView.test.tsx` exit card. E2E: `checklist.spec.ts`, updated `journey.spec.ts` and `navigation.spec.ts`.
