# S8 Requirements: Store checklist and completion (Screens 11 and 12)
Roadmap: I-12. Mode: Initial. Approval: blanket owner approval for the S8 spec (orchestrator briefing, 3 Dec 2026). No push, no deploy, no live AI call. Node 24 only.

## 1. Objective
Replace the `/store/:storeId` and `/done` placeholders with Screen 11 (store arrival and shopping checklist) and Screen 12 (journey completion), built from `design/previews/11-store.html` and `12-done.html` (copy, never import; decision 0007), including the optional "Guide me to an exit".

## 2. User problem
After reaching a store the shopper needs to record what they bought without the app assuming it, move on, and at the end see an honest summary of what was bought, what is left and how far they walked.

## 3. User flow
`/navigate`: confirming the destination checkpoint marks the stop reached and opens `/store/:storeId`. The shopper ticks purchased items, optionally presses "Store visit complete", then picks "Next destination" (back to `/navigate`) or, on the last stop, "Finish journey" (to `/done`). From the store they can also choose another store next, add a facility stop, or pause. `/done` shows Bought and Still on your list, four summary tiles and two actions: "Guide me to an exit" (a short route on `/navigate` that ends back on `/done`) and "Start a new list" (clears the session).

## 4. Functional requirements
- FR1 `/store/:storeId` is reachable only for a store in `reachedStopIds` (not a facility stop). Any other address returns to `/navigate` (replace). `/done` needs the journey guard (all earlier steps complete) and saved navigation progress; without progress it goes to `/route`.
- FR2 Arriving never ticks anything. Purchase ticks and "Store visit complete" are independent, stored, and survive refresh, pause and resume.
- FR3 The checklist lists every item whose chosen product comes from the store, with product name and demo price ("Demo price" wording). An extra stop with no listed items says so.
- FR4 Next destination clears the arrival and opens `/navigate`; on the last stop the action is "Finish journey", which completes `navigate` and opens `/done` without a pause prompt.
- FR5 Decision (record in 0023): from the store the shopper can Choose another store (change next), Add a facility stop and Pause. Skip destination and "I'm somewhere else" are not offered on arrival; they stay one tap away on `/navigate` after Next destination.
- FR6 `/done` shows Bought and Still on your list from the ticks (an item that was never ticked, or has no routed product, is still on the list), and four tiles: stores visited of routed stores, items bought, walking distance, walking time.
- FR7 Distance and time come from route data: the leg walked is added at each arrival and the confirmed part of a leg is added at each re-plan. They are labelled estimated and are not tracking.
- FR8 "Guide me to an exit" plans a route with the S2 engine from the confirmed position to the cheapest entrance place (never a fire exit: those are not places in the graph), sets `exiting`, and opens `/navigate`. Reaching it shows "Exit reached" with "Back to summary" (to `/done`). The exit is not counted as a store.
- FR9 Bix: friendly wave on arrival until something is ticked, then celebrating; celebrating in the completion hero. Sprites only through `BixSprite`; celebrating is approved on light surfaces only, so it sits on a lilac tile inside the midnight hero.
- FR10 Honesty labels: demo prices, no live inventory, estimated distance and time, no tracking.

## 5. UI/UX
Store: accent head card with sticker, name, floor and "stop n of N"; list card; "What next?" card; Bix and bubble beside it on laptop, below on phones. Completion: midnight hero strip, Bought and Still on your list cards, four sticker-style tiles in soft rainbow tints. States: loading, error with retry, arrived, item ticked, store complete, all bought, items remaining, exit available, exit under way, exit reached. Matches the previews at 390 and 1280.

## 6. Data
Session schema 5 to 6. `navigation` gains `purchasedItemIds`, `doneStoreIds`, `walkedM`, `walkedMs`, `exiting`, all bounded and validated; a version 5 session is discarded with the existing notice. Every unit and e2e spec that seeds localStorage moves to 6.

## 7. AI
None.

## 8. Edge cases
Refresh on a store or on `/done`; a store opened by address before arrival; two items from one store (one stop, two rows); a facility stop reached last (panel card, Finish); Back from a store replaces history so it cannot loop to the same arrival; exit unreachable (message, nothing changes); resuming an exit; Start a new list from `/done`.

## 9. Acceptance criteria
- AC1 Unit: checklist state functions, walking totals, `guideToExit` (cheapest entrance, flagged exiting, never a fire exit, unreachable case), schema bounds and rejections, view states.
- AC2 E2E at 390 and 1280, console errors fail: arrival opens the store with nothing ticked; tick and store-complete independent and persisted; guard; add facility and choose another from the store; pause; summary values; remaining items; exit walk; Start a new list; a full demo walk to `/done`.
- AC3 `npm run ci:build`, `npm run test:e2e` and `npm run validate:data` exit 0.
- AC4 Screens compared with the previews at 390 and 1280.

## 10. Dependencies
I-11 (navigation, decision 0022), S2 routing engine, S6 trip data loader.
