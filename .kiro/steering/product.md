---
inclusion: auto
name: product
description: MallWisp product requirements, screens, user journeys, business rules, acceptance criteria and scope. Use before implementing, changing or removing any user-facing feature, screen or interaction, and when writing specs, tests or data that depend on product behaviour.
---

# MallWisp Product Specification

This is the single source of truth for approved product behaviour: what MallWisp does and why. It deliberately avoids technical implementation detail (see `engineering-standards.md`, `deployment.md`) and visual detail (see `design-system.md`, `design-system-screens.md`, `bix.md`).

Rules for using this file:
- Consult it before implementing, modifying or removing any user-facing feature, even if it was not auto-loaded.
- If a request conflicts with an approved requirement, state the conflict and ask. Never silently change the product.
- Never invent product behaviour, stores, prices, navigation abilities or mall facts.
- Items are tagged **[Approved]**, **[Proposed]**, **[Deferred]** or **[Undecided]**. Only approved items are requirements.
- When the owner approves a product change, update this file in the same change (see `documentation-governance.md`).
- **This file is the live authority** for product behaviour. It was built from `raw_references/project_idea.md` (master plan) and `raw_references/locked_decisions/` (a frozen snapshot of the planning session). Those are historical inputs: when they disagree with this file, this file wins. Approved changes are made here and recorded in `docs/decisions/`.

---

## 1. Product overview and vision [Approved]

| Attribute | Decision |
|---|---|
| Name | MallWisp |
| Tagline | Your Personal Mall Guide: from shopping list to store-by-store directions |
| Hackathon / category | Kiroween 2026, Costume Contest |
| Demo mall | **Hollow Moon Mall** (fictional, five floors, layout inspired by a real mall that is never named in the UI) |
| Platform | Responsive, mobile-first web application (not an Android app); desktop supported for development and demonstration |
| Product type | AI-powered shopping assistant + deterministic indoor navigation |
| Mascot | Bix, a baby-bat companion |
| Visual theme | Friendly Halloween: atmospheric, creative, futuristic. Not horror and not a generic chatbot |
| Team | Two members |

**Vision.** MallWisp understands what a shopper wants to buy, finds suitable products across the mall's stores, organises a multi-store journey, and guides the shopper with interactive indoor navigation. It does not just help people find stores; it helps them complete their shopping efficiently.

**Why a web app.** It avoids Android tooling overhead, works on modern mobile browsers, and still gives a mobile shopping experience. A web app cannot know a shopper's exact indoor position or floor, so MallWisp uses user-confirmed landmarks and checkpoints with manual fallbacks. **There is no QR scanning anywhere in this product.**

## 2. Problem statement and target users [Approved]

**Users.** People shopping in large, multi-floor malls who:
- know what they want but not which stores sell it;
- need to compare products, brands, styles and prices;
- need to visit several stores across floors;
- want to reduce unnecessary walking;
- need to find lifts, washrooms, seating and refreshments.

**Problem.** Mall directories list stores but do not understand individual needs or organise a journey. A shopper may need to find a product type or brand, compare alternatives across stores, know which floor each store is on, plan an efficient route, find facilities along the way, and change plans without starting over. The result is effort, confusion and wasted walking.

**Solution.** Two equally important capabilities:
- *Intelligent shopping assistant:* understands natural-language needs, extracts items and preferences, matches a curated catalogue, recommends products and stores, supports comparison and user selection.
- *Intelligent indoor navigation:* understands the starting point from natural language and landmarks, resolves it against structured mall data, calculates an optimised multi-store route, gives checkpoint-based instructions, and supports rerouting, facility stops, pause and resume.

The assistant decides where the user should consider shopping. The navigation engine decides how to reach the chosen destinations.

## 3. Product goals and success criteria [Approved]

Principles that apply to every feature:
1. Shopping discovery and indoor navigation are the two main differentiators.
2. A functioning end-to-end product, not a static prototype.
3. A polished, intuitive, responsive interface.
4. Halloween styling strengthens identity without reducing usability.
5. AI where language understanding helps; deterministic logic for routing, map positions and location validation.
6. No invented stores, products, prices, coordinates, routes or live availability.
7. Users stay in control of selections and the journey.
8. The first release supports one curated demo mall.
9. Mall-specific data is separate from application logic so other malls can be added later.

Success means: the full journey works on the demo scenario; extraction is functional; discovery is grounded in the catalogue; user selection controls destinations; landmark resolution works; routing is deterministic and consistent with the map; checkpoint navigation, route changes and pause/resume work; the UI is polished and recognisably Halloween; the demo works reliably even if AI is unavailable.

## 4. Scope and boundaries

**In scope [Approved]:** the 12-step journey; screens 1-5 and 7-12; demo list; manual list entry; editable list; product discovery and comparison; explicit destination selection; landmark-based start resolution; route optimisation; checkpoint navigation; rerouting; facility stops; pause and resume; shopping checklist; completion summary; scripted demo fallback.

**Out of scope [Approved]:** native Android app; continuous or GPS-style indoor tracking claims; Bluetooth beacons or UWB; physical scanner or shopper-card hardware; live retailer inventory; presenting unverified real mall mapping as official; camera and microphone shopping input; **QR scanning or QR checkpoints in any form**; payments, social features, loyalty features; user accounts; extra AI agents or services without a clear functional benefit; complex animations that do not help the user.

**Deferred [Deferred]:** shopping history; multiple malls; retailer integrations for price and inventory; real-time indoor positioning; personalised recommendations; accessibility-aware routing beyond the lift/escalator/stairs preference; camera and microphone input; physical card concept; real product photography and original costume-character art (Final Mode).

## 5. Business rules and constraints that apply everywhere [Approved]

- **AI boundary.** AI interprets language; deterministic code validates data and calculates routes. Any AI-returned ID not in the dataset is rejected. See `ai-and-data-integrity.md`.
- **User control.** The AI-generated list is never final until the user confirms it. Selecting alternatives for comparison does not make them destinations; only explicitly chosen stores are routed. Example: the user compares Nike and Adidas, chooses Nike; Adidas is not routed unless the user also chooses it.
- **Honest labels.** Prices say "Demo price". Availability is never shown as live inventory. Store data says "Prototype data, not affiliated with any real mall or brand". The map says "Schematic map, not an official floor plan". Navigation never claims automatic tracking. Simulated movement is visibly distinct from real position.
- **Valid data only.** Every route destination and landmark resolves to valid mall data. A store missing from map data is not routed to; the data issue is reported.
- **Consistency.** The same store, product, price and location show identical values on every screen.
- **Currency and language.** Rupees; English.
- **Persistence.** Session data lives in localStorage only. No accounts. No unnecessary personal data.
- **Demo mall naming.** The UI shows Hollow Moon Mall only. Real brand names appear as plain text, no logos.
- **Fire exits** are safety information only and are never offered as shortcuts.
- **Clarification limit.** The assistant asks at most two clarification rounds per item, then continues with a best-effort entry flagged for the user to edit.
- **Journey limits.** Up to 8 store destinations per journey (facility stops are extra). Several items bought at the same store form one stop that lists all of them. The route ends at the last destination; the completion screen offers an optional "Guide me to an exit".
- **Number and price format.** Indian formatting with the rupee symbol and no decimals (for example ₹1,00,000, ₹3,999). Distances in metres, rounded to the nearest 10 m; times in whole minutes, rounded up.
- **Start over.** A "Start over" control is always available in the header. It asks for confirmation, then clears the session.

## 6. Feature catalogue [Approved]

| ID | Feature | Screens | Purpose |
|---|---|---|---|
| F1 | Welcome and demo entry | 1 | Introduce MallWisp and Bix; start or load the demo list |
| F2 | Natural-language shopping extraction | 2 | Turn text into structured items with preferences |
| F3 | Manual list entry and demo list | 2 | Alternatives to free text |
| F4 | Clarification | 2 | Resolve ambiguity with targeted questions |
| F5 | Editable shopping list | 3 | Let the user validate and correct the AI's understanding |
| F6 | Product and store discovery | 4 | Find matching products, with attributes and explanations |
| F7 | Comparison and destination selection | 4 | Compare alternatives; choose real destinations |
| F8 | Start-location resolution | 7 | Resolve natural-language location to a known landmark and confirm it |
| F9 | Route generation and optimisation | 5, 8 | Multi-stop, multi-floor route with preferences |
| F10 | Route review and editing | 8 | Reorder, remove, switch store (Discovery for that item, then straight back to the route with the start kept; decision 0029), change transition preference |
| F11 | Interactive three-quarter map | 9 | Floor layout, route, facilities, confirmed position |
| F12 | Checkpoint navigation | 9 | Instruction by instruction guidance with confirmed progress |
| F13 | In-journey controls | 9 (10) | Position correction, skip, change next, facility stop, pause, resume |
| F14 | Store arrival checklist | 11 | Track purchases and store visits |
| F15 | Journey completion summary | 12 | Close the experience |
| F16 | Bix companion | 1-12 | Character guidance, feedback and delight |
| F17 | Scripted demo fallback | 1, 2 | A reliable demo when AI is unavailable |

## 7. End-to-end journey [Approved]

1. **Welcome:** introduce MallWisp and Bix; start shopping or use the demo.
2. **Describe requirements:** natural-language text, manual entry or demo list.
3. **AI understands:** extract items, budgets, brands, attributes, preferences; ask questions if needed.
4. **Review list:** user reviews, edits, adds, removes.
5. **Discover products and stores:** search the curated catalogue; show products, styles and store alternatives.
6. **Select products and destinations:** user decides which alternatives become destinations.
7. **Identify start location:** user describes where they are; MallWisp resolves and the user confirms.
8. **Generate route:** the routing engine calculates an efficient multi-store route across floors.
9. **Review route:** destinations, order, distance, transitions, preferences.
10. **Navigate:** checkpoint-based instructions, map updates, Bix guidance.
11. **Adapt:** skip, change next stop, add facility stop, pause, resume.
12. **Complete:** mark destinations and purchases; see the journey summary.

Dependencies: the dataset feeds routing, the map and discovery; extraction feeds the editable list, which feeds discovery; landmark resolution feeds route generation; everything depends on one shared ID scheme (see `mall-data.md`).

### 7.1 Moving between screens, refresh and start over [Approved]

- Each screen has its own address (URL), so the browser back button works.
- **Back** returns to the previous step without losing entered data. Going back from navigation asks whether to pause the journey.
- **Refresh or reopen:** the app restores the saved session from the device and returns to the same step. If the saved data is invalid or from an older version, the app explains this and starts a fresh session.
- **Jumping ahead** (opening a later screen directly) redirects to the earliest step that is not yet complete; for example routing is impossible without a confirmed list and a confirmed start location.
- **Start over** (header) asks for confirmation, then clears the session and returns to the welcome screen.
- A journey progress indicator in the header shows: Describe, Review, Discover, Start point, Route, Navigate, Done.

---

## 8. Screen specifications

Screen numbers follow the master plan. **Screen 6 does not exist.** Related interactions stay on the same screen where practical. Every screen must provide loading, empty, error, disabled, selected and success states as relevant; the exact visuals come from `web-architect.md` and `design-system-screens.md`.

### Screen 1: Welcome / landing [Approved]

- **Purpose:** introduce MallWisp and establish its identity.
- **UI elements:** MallWisp logo (wordmark plus Bix-face brand mark, designed in the web-architect phase) and tagline; Bix as the main visual; short welcome message and explanation; primary action "Start shopping"; secondary action "Try demo shopping list"; subtle animated mall or floor/building backdrop; friendly cartoon characters in Halloween costumes in the background (original art in Final Mode; Initial Mode uses Bix and simple original shapes); data-honesty footer note.
- **User actions:** start shopping; load the demo list.
- **System response:** "Start" opens Screen 2 empty; "Demo" opens Screen 2 pre-filled with the fixed demo scenario.
- **Visual direction:** midnight foundation with moonlit highlights; feels like entering a magical, futuristic mall, not a horror game.
- **States:** loading (assets), error (asset failure still shows text actions), reduced-motion.
- **Acceptance:** both actions work; demo content is the fixed scenario; text meets contrast on the midnight background; works without AI.

### Screen 2: Shopping assistant [Approved]

- **Purpose:** understand the user's requirements.
- **Inputs:** free text; manual item entry; predefined demo list. (Camera and microphone input are out of scope.)
- **S12 additions (decision 0034):** the demo sentence is answered on the device, never sent to the AI. "Add items one by one" opens a step-by-step pop-up (category, brands, price) built from the catalogue, plus **Restaurant** and **Pick a store** lists ordered by floor (lowest first). An **Example trip** chip opens a checklist of one store per floor (Giftwala, Skin Ritual, Nike Store, Spice Terrace Restaurant, Game Zone Arcade) that fills the list without the AI. Pressing a selected example chip again clears it. An AI-limits note with "More details" sits above the prompt.
- **Store items (S12):** a picked store that sells demo products becomes "Items from <store>" (Discovery shows only that store's products); a restaurant or a store with nothing to sell becomes a visit-only stop "Visit: <store>" (no product to choose, ticked as Visited, listed under Visited on completion).
- **Example (the fixed demo prompt):** "I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000." Expected extraction:

| Item | Extracted requirements |
|---|---|
| Running shoes | Budget 4,000; Nike or Adidas preferred |
| Formal shirt | Office wear |
| Birthday gift | Budget 2,000 |

- **AI behaviour:** identify separate items; extract brand preference, budget, use case, material, style, design and other attributes; ask targeted clarifying questions when ambiguity matters for matching (max two rounds per item); mark requirements that cannot be matched in the demo catalogue.
- **Per item fields (where relevant):** item name, category, subcategory, brand preference, budget, material, style or design, use case, other attributes.
- **System responses:** a "Bix is thinking" state while the AI runs; clarification questions shown inline; a structured result that opens Screen 3.
- **States:** empty (guidance and examples), loading, clarification needed, partial extraction, AI unavailable (keep input; offer retry or demo list), unmatched request notice.
- **Acceptance:** the demo request yields three correct items; an ambiguous request triggers a question; AI failure never loses the user's input; no extra questions when enough detail exists.

### Screen 3: Editable shopping list [Approved]

- **Purpose:** let users validate the AI's understanding.
- **UI elements:** list of extracted items with their requirements; edit controls for names, requirements, budget, preferences; add item; remove item; missing-detail prompts; "Confirm and continue".
- **Rules:** the AI list is never treated as final without user approval; continuing requires explicit confirmation.
- **States:** empty list, invalid budget input, unsaved edits, error.
- **Acceptance:** edits persist; unconfirmed lists never reach discovery; removing all items is blocked or explained.

### Screen 4: Product discovery and store selection [Approved]

- **Purpose:** discover suitable products across mall stores.
- **Structure:** the shopping list organises the page. Selecting an item shows its matching products and stores.
- **Each result shows:** product or store name; brand; product type and attributes; sample image or visual representation; demonstration price or range (labelled demo); store location and floor; match explanation.
- **Attribute depth:** matching goes beyond category. A Ganesha idol, for example, distinguishes metal, wooden, marble, handmade clay and resin idols, plus designs, sizes and styles. Clothing supports shirts, trousers, jackets and accessories with relevant attributes.
- **Ordering:** respects preferences: preferred brand first; price priority orders by price relevance; a requested material or style prioritises matching attributes.
- **Selection:** several alternatives can be selected for comparison; comparison view shows them side by side; choosing a destination is a separate explicit action; unchosen alternatives are not routed. S12 (decision 0034): an item can have up to 8 chosen products, each possibly at another store; once bought at one store, its other stores say "Already bought, skip it". Price sort is strictly lowest first. Continuing with items that have no store asks first (Cancel, "Yes, continue" or "Choose for <first item>"); those tabs carry a yellow dot. Visit-only items count as chosen.
- **States:** loading, no matches ("no matching demonstration catalogue entry was found", real alternatives only if they exist), approximate matches flagged as approximate, many results, error.
- **Acceptance:** brand and attribute preferences change ordering; comparison works; only chosen stores go to routing; no fabricated stores or products.

### Screen 5: Route-planning animation [Approved]

- **Purpose:** communicate that MallWisp is organising the journey.
- **Elements:** Bix moving, running or flying; selected store or building representations scrolling in the background; a floor-transition animation when the route changes floor; a progress indicator; short status messages such as finding stores, arranging destinations, planning the route.
- **Rules:** the animation reflects real planning progress, not a decorative loop. Stores appear as reusable miniature storefronts or simplified building icons with names; no bespoke art per store.
- **States:** in progress, success (continue), failure (disconnected route, data problem) with a clear next action.
- **Acceptance:** shown stages correspond to actual planning steps; it never delays the user beyond real planning time; reduced motion respected.

### Screen 7: Starting location identification [Approved]

- **Purpose:** identify the shopper's real starting point.
- **Prompt:** "Where are you in the mall right now?"
- **Accepted input:** floor number; store name; pillar number; nearby lift or escalator; food court or another facility; a natural-language description of surroundings.
- **Examples:** "I'm in the basement near pillar B12." "I'm outside Lifestyle on the first floor." "I'm near the lift beside the food court." "I'm on the second floor, close to Reliance Trends." (Names are illustrative; the app uses Hollow Moon Mall data.)
- **Resolution:** the LLM interprets the text and proposes candidates; deterministic code matches them against landmark data. The result must be a known landmark ID, a known floor and a valid map node. The LLM never generates coordinates or nodes.

| User input | Required behaviour |
|---|---|
| Exact pillar ID | Resolve and show the matched location |
| Exact store and floor | Use the store entrance |
| Store with several possible floors | Ask which floor or for more detail |
| Approximate description | Present candidate landmarks |
| Ambiguous lift or landmark | Ask the user to distinguish between candidates |
| No matching landmark | Request more detail |

- **Confirmation:** before routing, show the resolved location, highlight it on the map, show floor and landmark description, and ask the user to confirm or correct. Confirmation establishes the initial navigation position.
- **States:** input, resolving, candidates, needs more detail, confirmed, AI unavailable (fall back to choosing from a landmark list or floor-map tap).
- **Acceptance:** unknown AI IDs are rejected; no route without confirmation; confirmed locations map to valid nodes.

### Screen 8: Route summary and confirmation [Approved]

- **Purpose:** let the user inspect the journey before navigation starts.
- **Shows:** starting location; selected destinations; recommended visit order; floor transitions; estimated total walking distance and time (from route data); the lift, escalator and stairs preference.
- **User actions:** change destination order; remove a destination; select a different store; change lift, escalator or stairs preference; confirm and start navigation.
- **Rule:** any relevant change recalculates the route.
- **States:** calculating, ready, disconnected route (clear message, no navigation), preference change in progress.
- **Acceptance:** distance and time come from route data; recalculation reflects each change; invalid routes cannot be started.

### Screen 9: Main navigation [Approved, flagship]

This is the flagship experience and gets the most design and engineering attention.

**A. Main map.** Elevated three-quarter perspective, roughly 35-45 degrees above the floor. It shows: floor layout from above; vertical height of shop walls and partitions; walkable paths; store entrances; selected store markers; a highlighted route; the last confirmed user position; relevant facilities. It must not be a plain top-down map, front elevation or side elevation.

**B. Floor visibility.** The current floor is fully visible and highlighted. Other floors are not drawn on the map (S12, decision 0034: they were confusing when seen through); the floor tabs and the side view show them. Selected stores are highlighted. The route is visually prominent. Users can inspect other floors.

**C. Facility markers.** Lifts, escalators, stairs, washrooms, food and refreshments, seating areas, fire exits. Users can filter categories to reduce clutter. Fire exits are safety information only, never shortcuts. Washrooms, seating and food use original sticker art in the store-sticker style (S12, decision 0034).

**D. Multi-floor side view.** Shows the current floor and floors that contain selected stores; the active floor highlighted; others at reduced opacity; tapping a floor opens its map.

**E. Instruction panel.** Next destination or store; floor number; next walking instruction; distance to the next checkpoint or destination; next floor transition; remaining destinations; estimated total distance and time. All values come from route data.

**F. Steps list.** A text list of every remaining instruction (with floor and distance), reachable from the panel. It is the accessible alternative to the map and works when the 3D map is unavailable.

- **States:** loading floor, route active, floor change pending confirmation, rerouting, paused, error (data or route problem), map unavailable (fallback map view).
- **Acceptance:** map and routing share IDs; a long straight corridor is one instruction; the route never uses invalid connections; the panel updates after each confirmed checkpoint.

### Screen 10: In-journey controls (inside Screen 9) [Approved]

These are controls within navigation, not pages.

| # | Control | Behaviour |
|---|---|---|
| 1 | ~~I've completed this instruction~~ | Removed by the owner (S11, decision 0029): it did not move the journey on. The ID is kept so the numbers below stay stable |
| 2 | I've reached the checkpoint | Confirms physical arrival at the next landmark or destination |
| 3 | I'm somewhere else | User describes surroundings, selects a nearby landmark, or taps an approximate position on the floor map (no QR). The system resolves the position, asks for confirmation, recalculates the remaining route |
| 4 | Skip destination | Removes the destination and recalculates |
| 5 | Change next destination | Choose a different next store |
| 6 | Add facility stop | Insert refreshments, food, washroom or seating as the very next stop (owner choice, S11, decision 0029), choosing the instance that adds the least walking there; the other stops keep their order and the map moves to the new stop. **Restaurant** (S12, decision 0034): the shopper picks one from a list ordered by floor, each with the minutes it adds; it becomes the next stop |
| 7 | Pause journey | Preserves completed and remaining destinations, route progress and the shopping checklist |
| 8 | Resume journey | Always asks the user to confirm their current location (one tap for "I'm still at {last landmark}", or correct it), then recalculates the remaining route if the position changed |

Action 2 is the only control that moves the journey forward; a checkpoint stays unconfirmed until the shopper says they reached it (action 1 was removed in S11, decision 0029).

### Screen 11: Store arrival and shopping checklist [Approved]

- **Purpose:** track shopping progress.
- **At each store:** show destination arrival; show the selected product or shopping requirement; allow marking an item purchased; allow marking the store visit complete; offer next destination, choose another store, pause journey, or add refreshments.
- **Rule:** reaching a store never auto-marks an item purchased. S12 (decision 0034): leaving with an unticked item opens a checklist pop-up (Continue or Finish saves its ticks, Cancel stays); visit-only items read "Visited".
- **States:** arrived, partially purchased, store complete, nothing purchased.
- **Acceptance:** purchase and store-complete states are independent and persist across pause and resume.

### Screen 12: Journey completion [Approved]

- **Display:** completed stores; purchased items; remaining items if any; total estimated walking distance; estimated journey time; shopping progress summary.
- **Notes:** Bix celebrates. An optional "Guide me to an exit" starts a short route to the nearest mall entrance (never a fire exit). Shopping history is deferred and never outranks the core flow.
- **Acceptance:** totals match recorded actions; remaining items are listed honestly.

---

## 9. Navigation and route rules [Approved]

**Starting location (mandatory model).** Ask where the user is, accept natural language, interpret with the LLM, match against structured landmarks, validate the match against known map nodes and floor IDs, ask clarification when several candidates exist, show the resolved location on the map, ask for confirmation, and use the confirmed node as the route start. The LLM interprets; the structured dataset validates.

**Route calculation.** Up to 8 store destinations (facility stops are extra); several items at the same store form one stop; the route ends at the last destination. "Stairs" means the public staircases beside the atrium; corner fire stairs and fire exits are never routed. Identify the confirmed start node; identify all selected destinations; calculate feasible paths; account for floor transitions; respect lift, escalator and stairs preference; choose an efficient visiting order considering the whole destination set, not just the nearest next store; calculate total distance; extract meaningful checkpoints. Dijkstra or A* are acceptable for shortest paths.

**Checkpoint-based navigation.** Navigation is waypoint-based and user-confirmed. Checkpoints appear at turns, decision intersections, lifts, escalators, floor transitions, important junctions, destination entrances and points where the route diverges. No checkpoints every few metres. At each checkpoint: the user confirms arrival, MallWisp updates the last confirmed location, the map highlights the next segment, Bix moves to the confirmed position, and the next instruction appears. At floor transitions the app names the intended lift, escalator or stairs and asks the user to confirm the floor change.

**Position correction and rerouting.** A persistent "I'm somewhere else" action is always available. When used: request a new description or fallback selection; resolve against known landmarks; confirm the matched position; recalculate the remaining journey. The system never assumes the user followed the route successfully.

**Bix position.** Bix sits at the last confirmed location, never at a guessed live position.

## 10. Smart shopping assistant requirements [Approved]

- **Input and extraction:** convert natural language into structured shopping requirements (fields listed under Screen 2).
- **Clarification:** ask when required details are ambiguous or necessary for meaningful matching; do not ask repeatedly when enough information exists.
- **Catalogue matching:** match against the curated catalogue by category, attributes, brand preference, budget, style and use case, and store relevance. Always explain why a product or store matches. Distinguish exact from approximate matches.
- **Unsupported requests:** state clearly that no matching demonstration catalogue entry was found; offer alternatives only if they exist in the dataset; never fabricate a store or product.
- **Reliability:** AI failure keeps user state and offers retry or the scripted demo; see `ai-and-data-integrity.md`.

## 11. Error handling, fallbacks and edge cases [Approved]

Errors use simple language and give a clear next action.

| Scenario | Expected behaviour |
|---|---|
| Shopping request unclear | Ask a targeted clarification |
| No catalogue match | Explain that no matching demo entry exists |
| Product has multiple alternatives | Show relevant alternatives |
| Store missing from map data | Do not route to it; report the data issue |
| Starting landmark ambiguous | Present candidates and ask |
| Starting landmark unknown | Ask for more details or use the manual fallback |
| Route disconnected | Report that a valid route cannot be generated |
| User changes destination | Recalculate the remaining route |
| User skips a store | Remove it and recalculate |
| User adds a facility stop | Insert it as the next stop of the remaining route (decision 0029) |
| User changes transition preference | Recalculate affected segments |
| User pauses | Preserve shopping and navigation progress |
| User resumes elsewhere | Confirm location, then reroute |
| Instruction confirmed but not arrival | Keep the checkpoint unconfirmed |
| LLM returns an unknown ID | Reject it; ask for clarification or use the fallback |
| AI unavailable or rate-limited | Keep state; offer retry or the scripted demo scenario |

## 12. Product-level non-functional requirements [Approved]

- **Responsiveness:** mobile-first; modern desktop and mobile browsers (support matrix and performance budgets in `engineering-practices.md`); no layout dependent on a specific screen size.
- **Performance:** avoid large images and heavy animation assets; load only the data needed for the active screen or floor; reuse components; keep navigation interactions responsive.
- **Reliability:** consistent session state; progress preserved across pause and resume; user actions validated before changing route state; a reliable predefined demo scenario.
- **Accessibility and usability:** readable text, sufficient contrast, clear labels and touch targets; never rely on colour alone to communicate navigation status; understandable errors.
- **Security:** keys never in frontend code; validate server-side inputs; keep credentials in environment variables; do not store unnecessary personal information.

## 13. Acceptance criteria and definition of done [Approved]

**Shopping tests:** natural-language input yields structured items; manual entry works; clarification works; the list is editable; matching returns grounded results; attributes influence matching; store preferences influence order; comparison works; alternative selection does not add every store to the route.

**Location tests:** an exact pillar description resolves; an exact store and floor resolve; duplicate store names trigger clarification; ambiguous landmarks trigger clarification; unknown landmarks trigger the fallback; confirmed locations map to valid nodes.

**Routing tests:** the route connects the start to the destinations; floor transitions are valid; transition preferences are respected; multi-stop order is calculated; manual ordering works; skipping recalculates; a facility stop recalculates; disconnected paths are handled safely.

**Navigation tests:** the map reflects the confirmed start; the next checkpoint is shown; instruction completion and arrival are separate; the next instruction appears after arrival is confirmed; floor transitions are handled; an incorrect position can be corrected; rerouting uses the new position; pause and resume preserve progress.

**Presentation tests:** Bix appears consistently; the Halloween theme is recognisable; all primary screens are responsive; no critical interaction is broken; the predefined demo completes reliably; no screen claims live inventory or automatic tracking.

**Definition of done (submission readiness):** the complete shopping-to-navigation journey works; natural-language extraction works; the list is editable; discovery and comparison use the curated catalogue; user selections determine destinations; landmark resolution works and ambiguity triggers clarification; the route engine calculates valid multi-floor journeys; checkpoint navigation works; the map reflects the same data as routing; rerouting, facility stops, pause and resume work; Bix is consistent; the Halloween identity is polished; the app is responsive; demo data is clearly labelled; the deployed app is stable (when the owner approves deployment); the demo scenario works reliably; Kiro specs, steering and hooks are documented; testing and the end-to-end demo are complete; the submission and video are ready.

## 14. Hackathon demonstration expectations [Approved]

**Demo scenario (use consistently):** running shoes with a budget and brand preference (Nike or Adidas), a formal office shirt, a birthday gift.

**Sequence:** open MallWisp and meet Bix; enter the request; show the AI-generated list; edit or confirm; show discovery across stores; compare alternatives; select destinations; describe a start using a pillar or landmark; show resolution and confirmation; generate the optimised multi-floor route; show the map and route summary; start navigation and confirm a checkpoint; demonstrate a floor transition; skip a store or add refreshments; show the recalculated route; complete the journey and show the summary.

**The demo must prove:** natural-language understanding works; discovery is grounded in mall data; user selection controls destinations; landmark resolution works; routing is deterministic and connected to the map; navigation is checkpoint-based; route changes work; the UI is polished and Halloween-themed; Kiro was used meaningfully (specs, steering, hooks, tests, decisions). Judging weights potential impact, technological implementation, design, innovation and presentation equally.

## 15. Compliance and originality [Approved]

Bix is an original character. Use original or properly licensed assets. The map is an independently created schematic. Do not copy proprietary floor plans. Do not imply partnership with or endorsement by any real mall or brand. Real brand names are plain text only. Check licences of libraries, fonts, icons, images and animation assets and keep attributions. No copyrighted music, characters or animations in the demo without rights. Third-party stock and website images in `raw_references/` are mood references and are not shipped.

## 16. Future enhancements and explicitly deferred functionality [Deferred]

Multiple malls; verified real-time availability; retailer integrations; real-time indoor positioning; personalised recommendations; accessibility-aware navigation; shopping history and preferences; physical shopper card with mall scanners; camera and microphone input. The architecture must not prevent these, but they must not delay the core deliverable.

## 17. Open questions and unresolved decisions [Undecided]

- Hollow Moon Mall store roster and landmark blueprint pending approval (`mall-data.md`).
- Product imagery beyond category illustrations.
- Original costume-character art for the welcome screen (Final Mode).
- Local AI model for development (decided in the AI sprint spec).

## Related files and references

| File | Why it is referenced |
|---|---|
| `design-system.md`, `design-system-components.md`, `design-system-screens.md` | Visual and interaction rules for every screen |
| `bix.md` | Mascot usage in journeys |
| `ai-and-data-integrity.md` | AI-related product behaviour and data trust |
| `mall-data.md`, `dataset-engineering.md` | Mall structure, IDs and data rules |
| `engineering-standards.md`, `engineering-practices.md` | Engineering constraints |
| `deployment.md` | Hosting constraints |
| `documentation-governance.md` | Documentation ownership and update rules |
| `development-workflow.md`, `sprint-and-spec-guide.md` | Approval flow for changing this file; spec format |
| `web-architect.md` | Whole-site design workflow |
| `raw_references/project_idea.md` | Master plan |
| `raw_references/locked_decisions/01-product-understanding.md` | Confirmed understanding |
