**MallWisp — Master Project Plan \& Source of Truth**



| Attribute         | Decision                                                                   |

| ----------------- | -------------------------------------------------------------------------- |

| Project name      | MallWisp                                                               |

| Tagline           | Your Personal Mall Guide — From shopping list to store-by-store directions |

| Hackathon         | Kiroween 2026                                                              |

| Category          | Costume Contest                                                            |

| Primary demo mall | a real Bengaluru mall (layout reference only)                                             |

| Team size         | 2 members                                                                  |

| Platform          | Full-stack responsive web application                                      |

| Product type      | AI-powered shopping assistant + intelligent indoor navigation              |

| Mascot            | Bix — Baby Bat Companion                                                   |

| Visual theme      | Halloween-inspired, atmospheric, friendly, creative and futuristic         |



**1.1 Product vision**

MallWisp is an AI-powered mall shopping companion that understands what shoppers want to purchase, discovers suitable products across mall stores, optimises their multi-store shopping journey and guides them through the mall using interactive indoor navigation.



Core proposition: MallWisp doesn't just help people find stores. It helps them complete their shopping efficiently.



**1.2 Target users**

People shopping in large, multi-floor shopping malls who:

\- Know what they want but don't know which stores sell it.

\- Need to compare products, brands, styles and prices.

\- Need to visit multiple stores across different floors.

\- Want to reduce unnecessary walking.

\- Need help locating facilities such as lifts, washrooms, seating and refreshments.







**# 2. Problem and solution**



**## 2.1 Problem**



Traditional mall directories help shoppers locate stores, but they do not understand individual shopping requirements or organise a complete shopping journey.



A shopper may need to:

\- Find a particular product type or brand.

\- Compare alternatives across different stores.

\- Understand which floor each store is on.

\- Plan an efficient route between multiple destinations.

\- Find facilities during the journey.

\- Change plans without starting over.



This creates unnecessary effort, confusion and walking.



**## 2.2 MallWisp solution**



MallWisp combines two equally important capabilities:



A. Intelligent shopping assistant



\- Understands natural-language shopping requirements.

\- Extracts individual items and preferences.

\- Matches requirements against a curated mall product catalogue.

\- Recommends relevant products and stores.

\- Supports comparison and user selection.



B. Intelligent indoor navigation



\- Understands the user's starting location through natural language and mall landmarks.

\- Resolves that description against structured mall data.

\- Calculates an optimised multi-store route.

\- Provides checkpoint-based navigation instructions.

\- Supports rerouting, facility stops, pause and resume.



The shopping assistant determines where the user should consider shopping. The navigation engine determines how to reach the selected destinations.



**# 3. Product principles and scope**



These principles apply to every feature and implementation decision.



1\. Shopping discovery and indoor navigation are the two primary product differentiators.

2\. The application must be a functioning end-to-end product, not a static UI prototype.

3\. The interface must be polished, intuitive and responsive.

4\. Halloween styling must strengthen the product identity without reducing usability.

5\. AI must be used where language understanding and reasoning are useful.

6\. Routing, map positions and location validation must be deterministic and grounded in data.

7\. No invented stores, products, prices, coordinates, routes or live availability.

8\. Users must remain in control of their shopping selections and journey.

9\. The initial application must support the demo mall through a curated demonstration dataset.

10\. Mall-specific data must be separated from application logic to support future malls.



**## 3.1 Platform decision**



The product will be a full-stack web application, not an Android application.



The web application must:



\- Work on modern mobile browsers.

\- Provide a mobile-first shopping and navigation experience.

\- Support desktop browsers for development and demonstration.

\- Use responsive layouts for different screen sizes.

\- Avoid depending on Android-specific hardware or APIs.



The browser-based approach is appropriate for this project because it avoids the Android Studio and emulator overhead while still providing a mobile shopping experience.



Important limitation: A web application cannot reliably determine a shopper's precise indoor location or floor without suitable mall infrastructure or explicit positioning mechanisms. MallWisp will use user-confirmed landmarks, checkpoints and QR/manual fallbacks instead (QR is out of scope for this project).



**# 4. Complete user journey**



The main journey must follow this sequence:



1. Welcome to MallWisp: Introduce MallWisp and Bix. Provide an option to start shopping or use a demonstration scenario.
2. Describe shopping requirements: User enters a natural-language request, manually adds items or selects the predefined demo list.
3. AI understands the request: MallWisp extracts items, budgets, brands, attributes and preferences. It asks questions if necessary.
4. Review shopping list: User reviews, edits, adds or removes items before proceeding.
5. Discover products and stores: MallWisp searches the curated catalogue and presents matching products, styles and store alternatives.
6. Select products and destinations: User chooses preferred products or stores and decides which alternatives should become actual destinations.
7. Identify starting location: User describes their current location using floor, store, pillar ID or nearby landmark. MallWisp resolves and confirms it.
8. Generate shopping route: The routing engine calculates an efficient multi-store route, accounting for floor transitions and user preferences.
9. &#x20;Review route: User reviews the destinations, route order, estimated walking distance and transitions before starting.
10. Navigate through the mall: MallWisp provides checkpoint-based instructions, interactive map updates and Bix's guidance.
11. Adapt the journey: User can skip a store, change the next destination, add a facility stop, pause or resume.
12. Complete shopping journey: User marks destinations and purchases as completed and receives a journey summary.



**# 5. Screen-by-screen requirements**



The following is the approved functional screen structure. Related interactions should remain within the same screen where practical rather than creating unnecessary pages.



**## Screen 1 — Welcome / Landing**



Purpose: Introduce MallWisp and establish its identity.



Required elements:

\- MallWisp logo and tagline.

\- Bix as the main visual character.

\- Welcome message and short explanation.

\- Primary action: Start shopping.

\- Secondary action: Try demo shopping list.

\- Subtle animated mall environment or floor/building visual.

\-Background can contain group of friendly cartoon characters in haloween constumes (Image references attached)



Visual direction:

\- Dark midnight-blue foundation.

\- Cyan and purple highlights.

\- Atmospheric lighting and subtle Halloween details.

\- Smooth transitions and restrained animation.



The welcome page should feel like entering a magical, futuristic mall—not a horror game.



**## Screen 2 — Shopping assistant**



Purpose: Understand the user's shopping requirements.



Input methods:



\- Natural-language text input.

\- Manual shopping-list entry.

\- Predefined demonstration shopping list.



Camera and microphone-based extraction are not required for the hackathon version (Out of scope for this project).



Example input:



> I need running shoes under ₹4,000, a formal shirt for office and a birthday gift under ₹2,000.



The assistant should extract:



| Item          | Extracted requirements                  |

| ------------- | --------------------------------------- |

| Running shoes | Budget ₹4,000; Nike or Adidas preferred |

| Formal shirt  | Office wear                             |

| Birthday gift | Budget ₹2,000                           |



AI behaviour:



\- Identify separate shopping items.

\- Extract brand preferences.

\- Extract budget constraints.

\- Understand use cases.

\- Extract material, style, design and other relevant attributes.

\- Ask clarifying questions when requirements are ambiguous.

\- Identify requirements that cannot be matched in the demonstration catalogue.



\## Screen 3 — Editable shopping list



Purpose: Let users validate the AI's understanding.



Required functionality:

\- Display extracted shopping items.

\- Edit item names and requirements.

\- Modify budget and preferences.

\- Add or remove items.

\- Add missing details.

\- Continue only after user confirmation.



The system must not treat the AI-generated list as final without user approval.



**## Screen 4 — Product discovery and store selection**



Purpose: Discover suitable products across mall stores.



The interface should organise the shopping list so users can select an item and explore its matching products and stores.



For each shopping item, display:



\- Product/store name.

\- Brand.

\- Product type and attributes.

\- Sample product image or visual representation.

\- Demonstration price or price range.

\- Store location and floor.

\- Match explanation.



\### Product attributes



Product discovery must go beyond basic category matching.



For example, for a Ganesha idol, matching should distinguish:



\- Metal idols.

\- Wooden idols.

\- Marble idols.

\- Handmade clay idols.

\- Resin idols.

\- Different designs, sizes and styles.



Similarly, clothing should support categories such as shirts, trousers, jackets and accessories, with relevant attributes.



\### Store ordering



Results should respect the user's preferences.



Examples:



\- If Nike is preferred, show Nike matches first.

\- If the user prioritises price, order by price relevance.

\- If a particular material or style is requested, prioritise matching attributes.



\### Selection behaviour



Users can select multiple alternatives for comparison.



However, selecting multiple alternatives does not automatically mean visiting every store.



Example:



\- User selects Nike and Adidas shoes for comparison.

\- User compares the alternatives.

\- User chooses Nike as the destination.

\- Adidas is not included in the route unless the user explicitly selects it.



This distinction is mandatory.



**## Screen 5 — Route planning animation**

Purpose: Communicate that MallWisp is organising the shopping journey.



Visual elements:



\- Bix moving, running or flying.

\- Selected store/building representations scrolling in the background.

\- Floor-transition animation when the route moves between floors.

\- Progress indicator.

\- Short status messages such as finding stores, arranging destinations and planning the route.



The animation must correspond to actual route-planning progress. It should not be an unrelated decorative loading screen.



Store representation direction: Use consistent miniature storefront illustrations or simplified building icons with store names. Avoid creating a separate complex illustration for every store unless it materially improves the experience. Reusable visual components are preferred.



**## Screen 7 — Starting location identification**



Purpose: Identify the user's actual starting point within the demonstration mall.



Ask:



> Where are you in the mall right now?



Accept:

\- Floor number.

\- Store name.

\- Pillar number.

\- Nearby lift or escalator.

\- Food court or other facility.

\- Natural-language description of surroundings.



Examples:



\- "I'm in the basement near pillar B12."

\- "I'm outside Lifestyle on the first floor."

\- "I'm near the lift beside the food court."

\- "I'm on the second floor, close to Reliance Trends."



\### Location resolution



The LLM interprets the description and matches it against structured mall landmark data.



It must resolve to:



\- A known landmark ID.

\- A known floor.

\- A valid map node.



It must never generate coordinates or map nodes.



\### Confidence-aware resolution



| User input                               | Required behaviour                               |

| ---------------------------------------- | ------------------------------------------------ |

| Exact pillar ID                          | Resolve and show the matched location            |

| Exact store and floor                    | Use the store entrance                           |

| Store name with multiple possible floors | Ask which floor or other details for clarification |                                 

| Approximate description                  | Present candidate landmarks                      |

| Ambiguous lift/landmark                  | Ask the user to distinguish between candidates   |

| No matching landmark                     | Request more detail 			      |



**### Confirmation**



Before route generation:



1\. Show the resolved location.

2\. Highlight it on the map.

3\. Display the floor and landmark description.

4\. Ask the user to confirm or correct it.



The user's confirmation establishes the initial navigation position.



**## Screen 8 — Route summary and confirmation**



Purpose: Let the user inspect the generated journey before navigation begins.



Display:

\- Starting location.

\- Selected destinations.

\- Recommended store visit order.

\- Floor transitions.

\- Estimated total walking distance.

\- Estimated walking time.

\- Navigation transition preferences.



Users must be able to:

\- Change destination order.

\- Remove a destination.

\- Select a different store.

\- Change lift/escalator/stair preferences.

\- Confirm and start navigation.



Route optimisation must be recalculated whenever a relevant choice changes. 



**## Screen 9 — Main navigation**



Purpose: Provide functional indoor guidance.



This is the flagship experience and must receive significant implementation and design attention.



**### A. Main map — elevated three-quarter perspective**



The map must use an elevated three-quarter camera angle, approximately 35–45 degrees above the floor.



It must show:

\- Floor layout from above.

\- Vertical height of shop walls and partitions.

\- Walkable paths.

\- Store entrances.

\- Selected store markers.

\- Highlighted navigation route.

\- Last confirmed user position.

\- Relevant mall facilities.



It must not be a plain top-down map, front elevation or side elevation.



**### B. Floor visibility**



\- Current floor is fully visible and highlighted.

\- Other floors are faded or transparent. (or completely not show unless the side view is selected)

\- Selected stores are highlighted.

\- Route path is visually prominent.

\- Users can inspect other floors.



**### C. Facility markers**



Include:



\- Lifts.

\- Escalators.

\- Stairs.

\- Washrooms.

\- Food and refreshments.

\- Seating areas.

\- Fire exits.



Users can filter facility categories to reduce map clutter.



Fire exits are safety information only and must never be treated as ordinary shopping shortcuts.



**### D. Multi-floor side view**



A coordinated side view displays:



\- Current floor.

\- Floors containing selected stores.

\- Active floor highlighted.

\- Other floors with reduced opacity.



Users can tap a floor to inspect its map.



**### E. Navigation instruction panel**



Display:

\- Next destination/store.

\- Floor number.

\- Next walking instruction.

\- Distance to the next checkpoint or destination.

\- Next floor transition.

\- Remaining destinations.

\- Estimated total walking distance and time.



Distance and time must be calculated from the route data, not invented.



**## Screen 10 — In-journey controls**



These are controls within the navigation experience, not separate pages.



Required actions:



1\. I've completed this instruction



Confirms that the user has followed the displayed instruction.



2\. I've reached the checkpoint



Confirms physical arrival at the next landmark or destination.



These actions must remain distinct. Following an instruction does not prove that the user has physically reached the destination.



3\. I'm somewhere else



Allows the user to:



\- Describe their current surroundings.

\- Select a nearby landmark.

\- Scan a QR checkpoint.

\- Select an approximate position on the floor map.



The system resolves the new position, asks for confirmation and recalculates the remaining route.



4\. Skip destination



Removes the selected destination and recalculates the route.



5\. Change next destination



Allows the user to choose a different next store.



6\. Add facility stop



Allows the user to add refreshments, food, washroom or seating as an intermediate stop.



7\. Pause journey



Preserves:



\- Completed destinations.

\- Remaining destinations.

\- Previous route progress.

\- Shopping checklist.



8\. Resume journey



Before continuing, ask the user to confirm their current location if the previous position may no longer be reliable. Recalculate the remaining journey if needed.



**## Screen 11 — Store arrival and shopping checklist**



Purpose: Track shopping progress.



At each store:



\- Show destination arrival.

\- Display the selected product or shopping requirement.

\- Allow the user to mark an item as purchased.

\- Allow the user to mark a store visit as completed.

\- Offer next destination, choose another store, pause journey or add refreshments.



The journey should not automatically mark an item as purchased just because the user reached a store.



**## Screen 12 — Journey completion**



Purpose: Close the shopping experience.



Display:

\- Completed stores.

\- Purchased items.

\- Remaining items, if any.

\- Total estimated walking distance.

\- Estimated journey time.

\- Shopping progress summary.



Shopping history can be included if implementation time permits. It is not more important than the core shopping and navigation experience.



**# 6. Smart shopping assistant requirements**



**## 6.1 Input and extraction**



The assistant must understand natural-language requests and convert them into structured shopping requirements.



Each item should support, where relevant:

\- Item name.

\- Product category.

\- Subcategory.

\- Brand preference.

\- Budget.

\- Material.

\- Style/design.

\- Use case.

\- Other relevant attributes.



**## 6.2 Clarification**



The assistant must ask questions when required details are ambiguous or necessary for meaningful catalogue matching.



It should not repeatedly ask unnecessary questions when enough information is available.



**## 6.3 Catalogue matching**



The assistant matches extracted requirements against the curated product catalogue.



Matching should consider:



1\. Product category.

2\. Product attributes.

3\. Brand preferences.

4\. Budget.

5\. Style and use case.

6\. Store relevance.



The assistant must explain why a product or store is a match.



**## 6.4 Unsupported requests**



If the catalogue has no matching entry:



\- Clearly state that no matching demonstration catalogue entry was found.

\- Offer alternatives only when they exist in the dataset.

\- Do not fabricate a store or product.



**# 7. Mall data and architecture requirements**



**## 7.1 Reusable mall architecture**



Mall-specific data must be independent of the application logic.



The application must not be hardcoded exclusively for one mall.



A mall configuration should contain:



| Data area  | Required information                                         |

| ---------- | ------------------------------------------------------------ |

| Mall       | Identity and metadata                                        |

| Floors     | Floor identifiers and map dimensions                         |

| Stores     | Names, categories, floors and map positions                  |

| Products   | Names, brands, models, images and attributes                 |

| Pricing    | Demonstration prices                                         |

| Paths      | Walkable corridors and connections                           |

| Facilities | Lifts, escalators, stairs, washrooms, seating and food       |

| Landmarks  | Pillar IDs, store entrances and other identifiable landmarks |

| Navigation | Graph nodes, edges, floor connections and route weights      |



**## 7.2 Navigation graph**



Represent the mall as a connected indoor navigation graph.



Each floor should include:



\- Store entrances.

\- Corridors.

\- Walking paths.

\- Junctions.

\- Lifts.

\- Escalators.

\- Staircases.

\- Entrances.

\- Public facilities.

\- Identifiable landmarks.



Connections represent walkable paths.



Map and routing data must share stable IDs so that a location shown visually corresponds to the same location used by the routing engine.



**## 7.3 Example identifiers**



These are illustrative examples, not verified coordinates of the reference mall:



| Landmark                 | Example ID | Map node |

| ------------------------ | ---------- | -------- |

| Basement pillar B12      | LM-B12     | B-42     |

| Lifestyle entrance       | ST-101     | F1-18    |

| Lift beside food court   | LM-F1-07   | F1-25    |

| Reliance Trends entrance | ST-205     | F2-12    |



**## 7.4 Product catalogue**



Each product entry should contain:



\- Product ID.

\- Product name.

\- Brand.

\- Model, if applicable.

\- Category and subcategory.

\- Product image or licensed visual asset.

\- Relevant attributes.

\- Demonstration price or price range.

\- Store ID.

\- Floor ID.

\- Store entrance/map node.



**## 7.5 Data integrity rules**



1\. Prices must be labelled as demonstration prices.

2\. Product availability must not be represented as live inventory.

3\. Store information must be identified as prototype data unless independently verified.

4\. Mall maps must be independently created schematic representations.

5\. Navigation must not claim automatic real-world tracking.

6\. Simulated movement must be distinguishable from actual positioning.

7\. Every route destination and landmark must resolve to valid mall data.



Exact numbers of floors, stores, products and landmarks are not yet fixed. They must be established during dataset planning, based on the available verified or clearly labelled prototype information.



**# 8. Navigation and route optimisation specification**



**## 8.1 Starting location resolution**



The enhanced landmark-based model is approved and mandatory.



The complete process is:



1\. Ask the user where they are.

2\. Accept natural-language descriptions.

3\. Interpret the description using the LLM.

4\. Match against the structured landmark database.

5\. Validate the match against known map nodes and floor IDs.

6\. Ask clarification if multiple candidates exist.

7\. Show the resolved location on the map.

8\. Ask the user to confirm.

9\. Use the confirmed node as the route starting point.



The LLM interprets. The structured dataset validates.



**## 8.2 Route calculation**



The routing engine must:



1\. Identify the confirmed starting node.

2\. Identify all selected shopping destinations.

3\. Calculate feasible paths.

4\. Account for floor transitions.

5\. Respect lift, escalator and stair preferences.

6\. Determine an efficient order of store visits.

7\. Calculate total route distance.

8\. Extract meaningful navigation checkpoints.



Shortest-path calculations can use Dijkstra or A\\. Multi-stop ordering must consider the complete destination set rather than simply selecting the nearest next store.



**## 8.3 Checkpoint-based navigation**



Navigation is waypoint-based and user-confirmed.



Meaningful checkpoints include:



\- Turns.

\- Intersections requiring a decision.

\- Lifts and escalators.

\- Floor transitions.

\- Important junctions.

\- Destination entrances.

\- Points where the route diverges.



Do not create unnecessary checkpoints every few metres. A long straight corridor should be represented by one instruction to the next decision point.



At each checkpoint:



1\. User confirms that they have reached it.

2\. MallWisp updates the last confirmed location.

3\. The map highlights the next route segment.

4\. Bix moves to the next confirmed navigation position.

5\. The next instruction is displayed.



At floor transitions, the application must clearly identify the intended lift, escalator or staircase and confirm the floor change.



**## 8.4 Position correction and rerouting**



A persistent I'm somewhere else action must be available.



If the user has deviated:



1\. Request a new location description or fallback selection.

2\. Resolve it against known landmarks.

3\. Confirm the matched position.

4\. Recalculate the remaining journey.



The system must never assume that the user has followed the route successfully.



**## 8.5 QR checkpoints**



QR checkpoints are a complementary fallback, not the primary navigation mechanism.



Potential QR locations:



\- Lift lobbies.

\- Major junctions.

\- Floor entrances.

\- Key landmarks.



For the hackathon, QR scanning can be simulated or supported through a demo checkpoint-selection mechanism if physical QR deployment is not feasible.



**## 8.6 Future hardware concept**



A shopper-held card that interacts with preinstalled mall scanners to establish position remains a future concept.



It is not part of the hackathon implementation scope.



**# 9. AI responsibility boundaries**



The application must use AI thoughtfully, not force an LLM into deterministic engineering tasks.



| Responsibility                           | Owner                        |

| ---------------------------------------- | ---------------------------- |

| Natural-language shopping understanding  | LLM                          |

| Shopping-list extraction                 | LLM                          |

| Clarification questions                  | LLM                          |

| Product attribute interpretation         | LLM                          |

| Catalogue matching and explanation       | LLM + catalogue data         |

| Natural-language location interpretation | LLM                          |

| Landmark and map-node validation         | Deterministic logic          |

| Route calculation                        | Deterministic routing engine |

| Multi-stop optimisation                  | Deterministic routing engine |

| Checkpoint sequencing                    | Deterministic logic          |

| Route recalculation                      | Deterministic routing engine |

| Session progress                         | Application state            |

| Map rendering                            | Structured mall data         |



Mandatory rule: The LLM must never invent map coordinates, graph connections, stores, products, prices, landmarks or live inventory.



If an LLM response contains an unknown ID, the application must reject it and request clarification or use a fallback.



**# 10. Bix — mascot and visual identity**



Bix — Baby Bat Companion



MallWisp's original shopping and navigation companion.



Curious · Intelligent · Playful · Helpful · Friendly



\## 10.1 Character design



The mascot is a baby bat with:



\- Rounded baby-like proportions.

\- Large expressive eyes.

\- Thick dark navy outlines.

\- Blue body.

\- Turquoise wing membranes.

\- White/pale belly.



\## 10.2 Colour palette



\- Main body: deep midnight blue / indigo.

\- Fur highlights: electric blue and subtle cyan.

\- Inner ears and wing accents: blue-violet/purple.

\- Eyes: bright icy cyan-blue.

\- Outlines: deep navy.

\- Belly: soft pale blue-white.



\## 10.3 Approved expressions



The existing nine-expression reference sheet establishes:



1\. Friendly wave.

2\. Thinking with tablet.

3\. Curious/imagining.

4\. Route planning.

5\. Flying.

6\. Floor transition/lift.

7\. Resting upside-down.

8\. Confused.

9\. Celebration.



Use these expressions consistently across the application.



Additional poses should only be created when required by an actual interface interaction.



\## 10.4 Mascot behaviour



Bix should:



\- Welcome the user.

\- Appear while understanding shopping requirements.

\- Accompany product discovery.

\- Participate in route-planning animations.

\- Guide the user through navigation instructions.

\- React to checkpoint confirmation and floor transitions.

\- Celebrate completed shopping journeys.



Bix's position must reflect the last confirmed navigation location, not pretend to know the user's continuously changing physical position.



\## 10.5 Animation



The existing expression sheet is a visual reference, not a rigged animation asset.



The implementation may use static expression changes, CSS animation, GIFs or a dedicated animation runtime. Rive is not a locked requirement.



Animation should be introduced only where it adds value. The character must remain performant and should not delay navigation or shopping actions.



**# 11. Visual design system**



\## 11.1 Overall direction



MallWisp should look like a premium, futuristic shopping companion with a distinctive Halloween identity.



The interface should not resemble a generic chatbot or a horror game.



Design principles:



\- Strong visual hierarchy.

\- Consistent spacing and typography.

\- Clear calls to action.

\- High contrast and readable text.

\- Subtle glow and atmospheric lighting.

\- Consistent card and component styles.

\- Responsive layouts.

\- Restrained, purposeful animations.



\## 11.2 Halloween integration



Use:



\- Midnight and haunted-mall atmosphere.

\- Bix as the signature character.

\- Subtle glowing paths and magical effects.

\- Spooky but friendly illustrations.

\- Themed loading and floor-transition animations.

\- Custom icons and micro-interactions.



Avoid:



\- Excessive pumpkins, skulls or random Halloween decorations.

\- Excessively dark or low-contrast content.

\- Scary elements that undermine the shopping experience.

\- Animation that makes functional actions slower.



The Costume Contest category specifically requires a polished, memorable haunting interface. Halloween styling must be integrated into the product rather than added as an unrelated decoration.





\## 11.3 Design exploration workflow



Design exploration must happen before full functional implementation.



1\. Establish the design system.

2\. Create static frontend mockups.

3\. Explore multiple visual directions.

4\. Review and approve the preferred direction.

5\. Convert the approved direction into reusable components.

6\. Integrate actual application functionality.

7\. Validate responsiveness and consistency.



Do not repeatedly regenerate the entire application to change visual details.



\## 11.4 Store representations



Preferred approach:



\- Reusable miniature storefront illustrations.

\- Simplified building icons where detailed illustrations are unnecessary.

\- Store name labels.

\- Consistent visual style and proportions.



Each store does not need a unique, expensive-to-create illustration. Visual consistency and recognisability matter more.



\# 12. Error handling and edge cases



The application must handle the following scenarios gracefully.



| Scenario                                     | Expected behaviour                            |

| -------------------------------------------- | --------------------------------------------- |

| Shopping request is unclear                  | Ask a targeted clarification                  |

| No catalogue match                           | Explain that no matching demo entry exists    |

| Product has multiple alternatives            | Show relevant alternatives                    |

| Store is missing from map data               | Do not route to it; report the data issue     |

| Starting landmark is ambiguous               | Present candidates and ask the user           |

| Starting landmark is unknown                 | Ask for more details or use fallback          |

| Route is disconnected                        | Report that a valid route cannot be generated |

| User changes destination                     | Recalculate remaining route                   |

| User skips a store                           | Remove it and recalculate                     |

| User adds a facility stop                    | Insert it into the remaining route            |

| User changes transition preference           | Recalculate affected route segments           |

| User pauses                                  | Preserve shopping and navigation progress     |

| User resumes elsewhere                       | Confirm location and reroute                  |

| User confirms an instruction but not arrival | Keep checkpoint unconfirmed                   |

| LLM returns an unknown ID                    | Reject it and request clarification           |



Errors must be communicated in simple language with a clear next action.



\# 13. Non-functional requirements



These requirements apply throughout implementation.



Responsiveness



\- Mobile-first layout.

\- Support modern desktop and mobile browsers.

\- Avoid layouts that depend on a specific screen size.



Performance



\- Avoid unnecessary large images and animation assets.

\- Load only the data required for the active screen or floor.

\- Reuse components and avoid repeated expensive operations.

\- Keep navigation interactions responsive.



Reliability



\- Maintain consistent session state.

\- Preserve progress when pausing and resuming.

\- Validate user actions before changing route state.

\- Provide a reliable predefined demo scenario.



Accessibility and usability



\- Readable text and sufficient contrast.

\- Clear labels and touch targets.

\- Do not rely on colour alone to communicate navigation status.

\- Provide understandable error messages.



Security



\- Never expose API keys or secrets in frontend code.

\- Validate server-side inputs.

\- Keep credentials in environment variables.

\- Do not store unnecessary personal information.



\# 14. Kiro development governance



This section defines how Kiro must work on MallWisp.



Kiro's official development workflow supports structured specs, persistent steering, hooks and reusable skills. These should be used to demonstrate disciplined engineering rather than simply generating code.





\## 14.1 Source-of-truth hierarchy



Kiro must follow this order:

1\. This master project plan.

2\. Approved feature specifications.

3\. Approved architecture and design decisions.

4\. Existing implementation and established code conventions.

5\. New proposals, which require user approval.



If two documents conflict, Kiro must identify the conflict and ask for clarification. It must not silently choose one.



\## 14.2 Required Kiro steering files



Recommended workspace structure:



```

.kiro/

├── steering/

│   ├── product.md

│   ├── design-system.md

│   ├── engineering-standards.md

│   ├── development-workflow.md

│   ├── ai-and-data-integrity.md

│   └── documentation-governance.md

│

├── specs/

│   └── \[feature-name]/

│       ├── requirements.md

│       ├── design.md

│       └── tasks.md

│

└── hooks/

&#x20;   ├── validate-after-task.json

&#x20;   └── documentation-update.json

```



\### `product.md`



Contains:



\- MallWisp identity.

\- Product vision.

\- Target users.

\- Core modules.

\- Approved functionality.

\- Scope and exclusions.



\### `design-system.md`



Contains:



\- Colour palette.

\- Typography.

\- Bix visual guidelines.

\- Component standards.

\- Layout and spacing rules.

\- Animation rules.

\- Responsive design requirements.

\- Halloween integration principles.



\### `engineering-standards.md`



Contains:



\- Code organisation.

\- Naming conventions.

\- Reusable component rules.

\- Error handling.

\- Testing requirements.

\- Security requirements.

\- Data validation.



\### `development-workflow.md`



Contains:



\- Clarification-first behaviour.

\- Approval gates.

\- Spec-driven implementation.

\- Credit-efficiency rules.

\- Testing and review procedures.

\- Task completion requirements.



\### `ai-and-data-integrity.md`



Contains:



\- AI responsibility boundaries.

\- Structured catalogue matching.

\- Landmark resolution rules.

\- No fabricated map data.

\- No invented prices or inventory.

\- Deterministic routing requirements.



\### `documentation-governance.md`



Contains:



\- Source-of-truth hierarchy.

\- Decision log.

\- Progress tracking.

\- Feature documentation format.

\- Change management.

\- Lessons learned.



\## 14.3 Mandatory Kiro behaviour



Kiro must follow these rules in every development interaction:



1\. Clarify before proceeding. If the request has ambiguity, conflicting requirements or missing essential information, ask the user.

2\. Do not invent product, architecture, design or technical decisions.

3\. Do not start implementation before the relevant specification is approved.

4\. Explain material trade-offs before recommending an approach.

5\. Prefer the smallest useful implementation.

6\. Do not modify unrelated features or regenerate entire sections without a reason.

7\. Preserve existing functionality during visual changes.

8\. Keep approved decisions separate from proposals.

9\. Update progress only when work is actually completed and verified.

10\. Report assumptions, limitations, test results and incomplete work.



\## 14.4 Feature specification format



Every significant feature must have a dedicated specification.



```

\# Feature Name



\## 1. Objective

What the feature must achieve.



\## 2. User Problem

What problem this feature solves.



\## 3. User Flow

Step-by-step interaction.



\## 4. Functional Requirements

Detailed feature behaviour.



\## 5. UI/UX Requirements

Layout, components and interactions.



\## 6. Data Requirements

Required inputs, outputs and data structures.



\## 7. AI Responsibilities

What AI does and what it must not do.



\## 8. Edge Cases

Failure scenarios and expected behaviour.



\## 9. Acceptance Criteria

Testable conditions for completion.



\## 10. Dependencies

Related modules and prerequisites.



\## 11. Implementation Tasks

Small, verifiable engineering tasks.



\## 12. Testing

Unit, integration and manual test cases.



\## 13. Completion Status

Not started / In progress / Blocked / Completed.

```



\## 14.5 Kiro specs



Use feature specs for substantial features.



Each spec should progress through:



1\. Requirements.

2\. Design.

3\. Tasks.

4\. Implementation.

5\. Verification.



Do not use a quick one-pass spec for complex features that have unresolved product or architecture decisions.



Suggested feature specs:



\- Shopping assistant and list extraction.

\- Product discovery and comparison.

\- Mall dataset and configuration.

\- Landmark-based starting location resolution.

\- Navigation graph and route optimisation.

\- Checkpoint-based navigation.

\- Interactive multi-floor map.

\- Session progress, pause and resume.

\- Bix and visual design system.



Kiro's spec workflow provides separate requirements, design and tasks artefacts, which makes it suitable for this project.\&#x20;







\## 14.6 Kiro hooks



Hooks should automate repetitive checks and documentation, not create uncontrolled changes.



Recommended:



| Hook                 | Trigger                                         | Responsibility                                               |

| -------------------- | ----------------------------------------------- | ------------------------------------------------------------ |

| Task validation      | After spec task completion                      | Run relevant tests and checks                                |

| Documentation update | After feature implementation                    | Prompt Kiro to update feature documentation and progress     |

| Code quality         | After relevant source file changes              | Run lint/type checks where appropriate                       |

| Session guidance     | Prompt submission/session start where supported | Remind Kiro of clarification-first and source-of-truth rules |



Important limitation: Kiro hook triggers vary by surface. For example, file and task triggers are supported in the IDE, while Web has different trigger availability. Configure the actual hooks for the chosen Kiro surface rather than assuming every trigger works everywhere.

Do not create a hook that blindly rewrites the progress file or lessons learned after every message. Use hooks to prompt a review or perform a bounded update after meaningful events. This avoids unnecessary credit consumption and noisy documentation.



\## 14.7 Kiro skills



Skills should be introduced only when a repeatable specialised workflow needs additional instructions.



Potential future skills:



\- MallWisp product requirements and acceptance criteria.

\- Mall navigation graph and route validation.

\- Bix asset and animation guidelines.

\- Frontend visual consistency review.

\- End-to-end demo validation.



Do not create a large collection of skills before the core workflow is established.



\## 14.8 Progress and decision tracking



Maintain these project records:



```

docs/

├── MASTER\_PROJECT\_PLAN.md

├── DECISION\_LOG.md

├── PROJECT\_PROGRESS.md

├── FEATURE\_DOCUMENTATION/

├── ARCHITECTURE/

├── DATA\_DICTIONARY.md

├── TESTING/

└── LESSONS\_LEARNED.md

```



`DECISION\_LOG.md` records:



\- Decision.

\- Context.

\- Approved choice.

\- Reason.

\- Date/status.



`PROJECT\_PROGRESS.md` records:



\- Completed features.

\- In-progress tasks.

\- Blockers.

\- Next approved tasks.

\- Test status.



`LESSONS\_LEARNED.md` records:



\- Important technical discoveries.

\- Repeated mistakes to avoid.

\- Kiro workflow improvements.

\- Performance or credit-saving observations.



Only record verified progress. Do not mark work complete because code was generated; it must pass the relevant validation.



\# 15. Development methodology



Development should follow a dependency-aware, incremental workflow.



1\. Phase 1 — Project foundation



&#x20;  Establish repository structure, master documentation, Kiro steering, decision tracking and development conventions.

2\. Phase 2 — Product and design foundation



&#x20;  Finalise the design system, Bix assets, responsive layout and static screen explorations. Obtain approval before building the complete functional UI.

3\. Phase 3 — Mall data foundation



&#x20;  Define mall configuration, floors, store catalogue, product catalogue, landmarks, facilities and navigation graph.

4\. Phase 4 — Shopping assistant



&#x20;  Implement natural-language extraction, clarification, editable shopping list and predefined demo scenario.

5\. Phase 5 — Product discovery



&#x20;  Implement catalogue matching, store options, product attributes, comparison and destination selection.

6\. Phase 6 — Navigation engine



&#x20;  Implement landmark resolution, location confirmation, route graph, shortest paths, multi-stop optimisation and route recalculation.

7\. Phase 7 — Navigation experience



&#x20;  Implement interactive map, floor overview, checkpoint guidance, Bix integration, facility filters and in-journey controls.

8\. Phase 8 — Session and completion



&#x20;  Implement shopping checklist, pause/resume, progress preservation and journey summary.

9\. Phase 9 — End-to-end testing



&#x20;  Validate the full shopping-to-navigation workflow, edge cases, responsiveness and demo reliability.

10\. Phase 10 — Deployment and presentation



&#x20;   Deploy the working application, prepare the demo environment, record the presentation video and complete the hackathon submission.



\## 15.1 Credit-efficiency rules



\- Use static frontend mockups for design exploration before implementing complex functionality.

\- Give Kiro one bounded feature or task at a time.

\- Reuse approved components and existing code.

\- Avoid repeated full-application redesigns.

\- Review generated requirements and designs before implementation.

\- Ask Kiro to inspect existing code before modifying it.

\- Avoid introducing unnecessary libraries or infrastructure.

\- Validate each meaningful feature before moving to dependent work.

\- Keep prompts focused and provide relevant project context rather than repeatedly pasting the entire project plan.

\- Use the predefined demo scenario to avoid unpredictable demonstrations.





\# 16. Testing and acceptance criteria



MallWisp is not complete until the following end-to-end workflow works.



\## 16.1 Shopping tests



\- Natural-language input produces structured shopping items.

\- Manual list entry works.

\- Clarification questions work.

\- Shopping list can be edited.

\- Product catalogue matching returns grounded results.

\- Product attributes influence matching.

\- Store preferences influence ordering.

\- Product comparison works.

\- Alternative selection does not automatically add every store to the route.



\## 16.2 Location tests



\- Exact pillar description resolves correctly.

\- Exact store and floor resolve correctly.

\- Duplicate store names trigger clarification.

\- Ambiguous landmarks trigger clarification.

\- Unknown landmarks trigger fallback.

\- Confirmed locations correspond to valid map nodes.



\## 16.3 Routing tests



\- Route connects the starting location to selected destinations.

\- Floor transitions are valid.

\- Transition preferences are respected.

\- Multi-stop route ordering is calculated.

\- Manual destination ordering works.

\- Skipping a destination recalculates the route.

\- Adding a facility stop recalculates the route.

\- Disconnected paths are handled safely.



\## 16.4 Navigation tests



\- The map reflects the confirmed starting location.

\- The next checkpoint is displayed.

\- Instruction completion and checkpoint arrival are separate actions.

\- The next instruction appears after checkpoint confirmation.

\- Floor transitions are handled.

\- Incorrect position can be corrected.

\- Rerouting uses the newly confirmed position.

\- Pause and resume preserve progress.



\## 16.5 Presentation tests



\- Bix appears consistently.

\- The Halloween theme is recognisable.

\- All primary screens are responsive.

\- No critical interaction is broken.

\- The predefined demo can be completed reliably.

\- No screen claims live inventory or automatic indoor tracking.



\# 17. Hackathon presentation strategy



The judging criteria are equally weighted across potential impact, technological implementation, design, innovation and presentation. The project must therefore demonstrate a real problem, a functioning solution, thoughtful AI usage, a polished interface and a clear end-to-end demonstration.





\## 17.1 Recommended demo scenario



Use one consistent shopping scenario throughout the demo.



Example:



\- Running shoes with a budget and brand preference.

\- Formal office shirt.

\- Birthday gift.



Demonstration sequence:



1\. Open MallWisp and introduce Bix.

2\. Enter the shopping request.

3\. Show the AI-generated shopping list.

4\. Edit or confirm the requirements.

5\. Show product discovery across stores.

6\. Compare alternatives.

7\. Select actual shopping destinations.

8\. Describe the starting location using a pillar or landmark.

9\. Show MallWisp resolving and confirming the location.

10\. Generate the optimised multi-floor route.

11\. Show the interactive map and route summary.

12\. Start navigation and confirm a checkpoint.

13\. Demonstrate a floor transition.

14\. Skip a store or add a refreshments stop.

15\. Show the recalculated route.

16\. Complete the journey and show the summary.



\## 17.2 What the demo must prove



\- Natural-language understanding is functional.

\- Product discovery is grounded in mall data.

\- User selection controls destinations.

\- Landmark resolution is functional.

\- Routing is deterministic and connected to the map.

\- Navigation instructions are checkpoint-based.

\- Route changes work.

\- The UI is polished and distinctly Halloween-themed.

\- Kiro was used meaningfully throughout development.



\## 17.3 Kiro demonstration evidence



Preserve evidence of:



\- Approved project steering files.

\- Feature specifications.

\- Requirements and acceptance criteria.

\- Architecture and task plans.

\- Hooks and automated validation.

\- Important implementation decisions.

\- Testing and lessons learned.



The judges have specifically expressed interest in creative solutions that work, disciplined use of Kiro capabilities, clean interfaces and strong presentation.\&#x20;









\# 18. Copyright, data and hackathon compliance



The project must be original work owned by the team and must not infringe third-party intellectual property. The official rules also require a working project that can be accessed for judging and testing.\&#x20;







Mandatory precautions:



1\. Bix must remain an original character. Do not copy recognisable characters or protected artwork.

2\. Use original illustrations or properly licensed third-party assets.

3\. Use an independently created schematic mall map.

4\. Do not copy proprietary mall floor plans without permission.

5\. Do not imply official partnership with the reference mall or endorsement.

6\. Use the mall name only for clear demonstration context.

7\. Check the licences of third-party libraries, fonts, icons, images and animation assets.

8\. Keep attribution and licence information where required.

9\. Do not use copyrighted music, characters or animations in the demo without appropriate rights.



The Costume Contest category requires a polished and memorable haunting interface. The Halloween theme is therefore a product requirement, not just an optional visual preference.







\# 19. Deployment requirements



The final application must be publicly accessible or otherwise available for judging and testing in accordance with the hackathon rules.



Deployment must provide:



\- Frontend hosting.

\- Backend/API hosting.

\- Database or structured data storage.

\- Secure environment-variable configuration.

\- Reliable demo data.

\- A stable application URL.

\- A fallback demo scenario if an external AI service is temporarily unavailable.



Render and MongoDB Atlas are possible hosting options, but no provider, database technology or pricing tier has been approved yet. Select these after the technical design is reviewed, including current free-tier limits and service availability.



The deployed project must remain accessible for the judging period and must be free for judges to test, as required by the official rules.\&#x20;







\# 20. Future scope — not part of the required hackathon build



The following are long-term capabilities, not mandatory implementation requirements:



\- Multiple mall support beyond the initial configuration model.

\- Verified real-time product availability.

\- Retailer integrations for price and inventory.

\- Real-time indoor positioning.

\- Personalised shopping recommendations.

\- Accessibility-aware navigation.

\- Advanced shopping history and preferences.

\- Physical shopper card and mall scanner infrastructure.

\- Camera-based shopping-list extraction.

\- Microphone-based shopping-list input.



The initial architecture should not prevent these capabilities, but they must not delay the core hackathon deliverable.



\# 21. Open implementation decisions



The product direction and functional behaviour are approved. The following engineering details remain deliberately unselected. Kiro must clarify and recommend options before implementation rather than silently choosing them.



| Area           | Decision still required                                         |

| -------------- | --------------------------------------------------------------- |

| Frontend stack | Framework and UI technology                                     |

| Backend        | Runtime, framework and API structure                            |

| Database       | Database technology and data model                              |

| AI provider    | LLM/API provider and fallback behaviour                         |

| Map rendering  | Suitable technology for the elevated 3D-style map               |

| Routing        | Exact graph representation and multi-stop optimisation approach |

| Animation      | CSS, GIF, Rive or another suitable approach                     |

| Design tools   | Tools for UI exploration and original Bix/store assets          |

| Hosting        | Frontend, backend and database providers                        |

| Mall dataset   | Verified/prototype floor count, stores, products and landmarks  |

| QR fallback    | Actual QR scanning or simulated demo checkpoint selection       |

| Authentication | Whether user accounts are necessary for the hackathon           |



Kiro should recommend the simplest reliable option that satisfies the approved requirements, explains its trade-offs and waits for approval where the decision materially affects the project.



\# 22. Explicit out-of-scope requirements



The following must not be added to the hackathon scope without approval:



\- Native Android application.

\- Continuous GPS-style indoor tracking claims.

\- Bluetooth beacon or UWB infrastructure deployment.

\- Physical mall scanner/card hardware.

\- Live retailer inventory integration.

\- Unverified real-world mall mapping presented as official.

\- Camera and microphone shopping input.

\- Unnecessary social, payment or loyalty features.

\- Complex animations that do not improve the user experience.

\- Additional AI agents or services without a clear functional benefit.



\# 23. Final definition of done



MallWisp is ready for submission only when:



\- The complete shopping-to-navigation journey works.

\- Natural-language shopping extraction works.

\- The shopping list is editable.

\- Product discovery and comparison work using the curated catalogue.

\- User selections determine actual route destinations.

\- Landmark-based starting location resolution works.

\- Ambiguous locations trigger clarification.

\- The route engine calculates valid multi-floor journeys.

\- Checkpoint-based navigation works.

\- The map reflects the same structured data used by routing.

\- Rerouting, facility stops, pause and resume work.

\- Bix is integrated consistently.

\- The Halloween visual identity is polished and recognisable.

\- The application works responsively.

\- Demonstration data is clearly labelled.

\- The deployed application is stable and accessible.

\- The predefined demo scenario works reliably.

\- Kiro specifications, steering and meaningful hooks are documented.

\- Testing and end-to-end demonstration are complete.

\- The hackathon submission and video are ready.



\# 24. Instructions to Kiro — authoritative project directive



This document is the single source of truth for MallWisp.



Kiro must:



1\. Read and understand this entire plan before starting project implementation.

2\. Treat approved requirements as fixed unless the user explicitly changes them.

3\. Clarify ambiguities before making decisions or implementing.

4\. Never silently invent product behaviour, architecture, design or data.

5\. Recommend the simplest reliable implementation that satisfies the requirements.

6\. Obtain approval for material technical and product decisions.

7\. Create feature specifications before implementing substantial features.

8\. Work incrementally and preserve existing functionality.

9\. Maintain decision, progress, feature and lessons-learned documentation.

10\. Validate implementation through tests and report actual results.

11\. Keep future scope separate from hackathon requirements.

12\. Prioritise a working, polished end-to-end product over unnecessary complexity.



If the implementation conflicts with this document, stop and ask the user. Do not silently override the source of truth.



