# 01 - Confirmed Product Understanding

Status: confirmed by the owner. Source: `project_idea.md` plus the overrides in `00-locked-decisions-index.md`. This file feeds `.kiro/steering/product.md`.

## 1. Product

MallWisp is a responsive, mobile-first web app: an AI shopping assistant plus deterministic indoor navigation. The demo mall is **Hollow Moon Mall** (fictional, five floors). Mascot: **Bix**, a baby bat. Category: Kiroween 2026 Costume Contest, so a friendly Halloween identity is a requirement.

Two rules run through every feature:
- The LLM interprets language only. It never invents stores, products, prices, IDs, coordinates or routes.
- A deterministic engine validates data and calculates routes.

## 2. Journey (12 steps)

Welcome, describe needs, AI extraction, review list, discover products and stores, select destinations, identify start location, generate route, review route, navigate, adapt journey, complete journey.

## 3. Screens (numbers kept from the master plan; Screen 6 does not exist)

| # | Screen | Core behaviour |
|---|---|---|
| 1 | Welcome | Logo, tagline, Bix, "Start shopping", "Try demo shopping list", animated mall backdrop, friendly costume characters (original art, Final Mode). |
| 2 | Shopping assistant | Free text, manual entry or demo list. AI extracts item, category, subcategory, brand, budget, material, style, use case, other attributes. Clarifies when needed (max two rounds per item). Flags unmatched requests. |
| 3 | Editable list | Edit names, requirements, budget, preferences. Add or remove items. Continue only after user confirmation. |
| 4 | Discovery and selection | Per-item matches: product/store name, brand, attributes, image or illustration, demo price, store, floor, match explanation. Preferred brand first, price priority, attribute priority. Several alternatives can be selected for comparison, but only explicitly chosen stores become destinations. |
| 5 | Route-planning animation | Bix moving, selected storefronts scrolling, floor-transition animation, progress indicator, status messages. Tied to real planning progress. |
| 7 | Start location | "Where are you in the mall right now?" Accepts floor, store, pillar, lift/escalator, facility, or free text. LLM resolves to a known landmark ID, floor and node. Confidence-aware. User sees it on the map and confirms or corrects. |
| 8 | Route summary | Start, destinations, order, floor transitions, total distance, walking time, lift/escalator/stair preference. User can reorder, remove, switch store, change preference. Any change recalculates. |
| 9 | Navigation (flagship) | Elevated three-quarter map (35-45 degrees), current floor highlighted, route prominent, last confirmed position, facilities with filters, side multi-floor view, instruction panel. |
| 10 | In-journey controls (inside Screen 9) | See section 4. |
| 11 | Store arrival and checklist | Arrival, selected product or requirement, mark purchased, mark store done, next / other store / pause / refreshments. Never auto-mark purchased. |
| 12 | Completion | Stores completed, items purchased, items remaining, distance, time, progress summary. History is deferred. |

## 4. In-journey controls (Screen 10)

1. I've completed this instruction.
2. I've reached the checkpoint. (Distinct from 1; following an instruction does not prove arrival.)
3. I'm somewhere else: describe surroundings, pick a nearby landmark, or tap an approximate position on the floor map. System resolves, asks for confirmation, recalculates. **No QR.**
4. Skip destination.
5. Change next destination.
6. Add facility stop (food, refreshments, washroom, seating), inserted where it adds the least walking.
7. Pause journey (keeps completed and remaining destinations, route progress, checklist).
8. Resume (asks to re-confirm location if position may be stale, recalculates if needed).

## 5. Navigation rules

- Checkpoint-based and user-confirmed. No claim of continuous tracking.
- Checkpoints only at decisions: turns, junctions, lifts, escalators, stairs, floor changes, entrances. A long straight corridor is one instruction.
- Bix sits at the last confirmed node, never at a guessed live position.
- Other floors are faded by default, with a toggle to hide them.
- Fire exits are safety information only and never used as shortcuts.
- Distance and time come from route data, never invented.

## 6. Locked assumptions

- Currency is rupees. Interface language is English.
- Session data is in localStorage only. No accounts.
- Demo scenario: running shoes under 4,000 rupees (Nike or Adidas preferred), a formal office shirt, a birthday gift under 2,000 rupees.
- Product images start as category illustrations or icon tiles.
- The AI never asks more than two clarification rounds per item; after that it proceeds with a best-effort entry flagged for editing.

## 7. Out of scope

Android app, continuous tracking, beacons/UWB, scanner/card hardware, live inventory, camera and microphone input, **QR scanning in any form**, payments, social or loyalty features, extra AI agents without clear value, accounts, shopping history (deferred).

## 8. Data integrity labels (must appear in the UI)

- Prices: "Demo price".
- Availability: never presented as live inventory.
- Store data: "Prototype data, not affiliated with any real mall or brand".
- Map: "Schematic map, not an official floor plan".
- Movement: simulated movement is distinguishable from real position.
