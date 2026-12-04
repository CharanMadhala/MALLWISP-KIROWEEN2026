# MallWisp: hackathon write-up (DRAFT)

**DRAFT for the owner.** Roadmap F-06. Kiroween 2026, Costume Contest. Every number below is copied from a report in `docs/testing/` and is named with its source. The final write-up and the video are owner steps. The app is live at https://mallwisp-kiroween.netlify.app; live AI checks are recorded in `docs/testing/i17b-live-gemini-check.md` (decisions 0032 and 0033).

## 1. What MallWisp is

MallWisp is a mobile-first web app that turns a shopping request into store-by-store directions inside a mall. The demo mall is Hollow Moon Mall, a fictional five-floor mall (floors LGF, UGF, FF, SF, TF). A baby-bat guide called Bix, an original character, goes along with the shopper. The look is friendly Halloween: moonlit scenes, bats, a midnight map. It is not a horror game and not a generic chatbot.

Tagline: "Your Personal Mall Guide: from shopping list to store-by-store directions".

## 2. The problem

A mall directory lists stores. It does not know that you want running shoes under ₹4,000, a formal shirt and a birthday gift, and it does not plan a walk across five floors. Shoppers compare brands in their head, backtrack between floors and lose time looking for lifts and washrooms.

## 3. How it works

1. Describe what you need in plain text, or use the demo list.
2. An AI step turns the text into a structured list. You review and edit it. The AI list is never final until you confirm it.
3. MallWisp searches a curated catalogue and shows matches with a reason for each. You compare alternatives and explicitly choose destinations. Only chosen stores are routed.
4. You say where you are ("near pillar B12", "outside a shop on the first floor"). The app resolves it to a known landmark and asks you to confirm.
5. A deterministic engine plans an ordered multi-floor route. You can reorder, remove stops and prefer lift, escalator or stairs.
6. Navigation is checkpoint-based: you confirm each instruction and each arrival. There is no tracking, and the app says so.
7. At each store you tick what you bought. A completion screen summarises the trip.

After owner testing (S12, decision 0034): several products can be chosen per item; items can be added one by one from a catalogue pop-up, including a restaurant or any store by floor; an Example trip fills one store per floor without the AI; a picked restaurant or a store with nothing to buy is a visit-only stop; in navigation the shopper can add a chosen restaurant as the next stop; washrooms, seating, refreshments and restaurants have their own original sticker art.

Dataset (from `docs/testing/s10-verification.md`, `npm run validate:data`, 0 warnings): 53 stores, 13 kiosks, 219 products in 20 categories; 467 nodes, 460 edges, 64 connectors, 91 places, 315 landmarks (212 pillars). All of it is prototype data, labelled in the UI as "Prototype data, not affiliated with any real mall or brand", "Demo price" and "Schematic map, not an official floor plan".

## 4. The screens

Welcome, Assistant, Editable list, Discovery, Planning animation, Start location, Route summary, Navigation (with in-journey controls), Store arrival and checklist, Completion (screen numbers 1 to 5 and 7 to 12; there is no screen 6). All are built from the approved static previews in `design/previews/` and share one design system based on Plinth (press motif, 2px ink outlines, Space Grotesk and Inter, Lucide icons).

## 5. The hard engineering

**Multi-floor routing engine with checkpoints** (`src/domain`, pure TypeScript, runs in the browser). Dijkstra over a time-weighted graph (seconds), connector costs for escalator, lift and public stairs with a preference multiplier, exact stop ordering for up to 8 destinations, cheapest insertion for facility stops, rerouting from a confirmed node, and checkpoint extraction with templated left/right instructions. Fire stairs and fire exits have no routable edges. Reports: `docs/testing/s2-verification.md`. The 8-stop benchmark on a generated five-floor, 2,000-node graph had a median of 3.79 ms standalone (limit 100 ms); S2 also lists mutation checks (for example swapping the cross-product sign made 11 tests fail). The S2 report lists the benchmark on the real graph as waiting for the dataset; this draft has not confirmed a later run, so check before quoting it.

**The 3D map** (Three.js with React Three Fiber, lazy-loaded). A cut-away three-quarter view generated from the same layout file as the routing graph, so picture and route agree. Map chunk 246.6 KB gzip (budget 600) and no Three.js in the initial bundle (`docs/testing/f1-motion-verification.md`). Honest limit: in a headless software-GL proxy the stacked-floor map reaches about 21.2 fps, below the 30 fps budget (`docs/testing/s10-verification.md`). It is a proxy, not a phone. If WebGL is missing the app shows a notice and the steps list; no SVG fallback map exists.

**The AI adapter with failover and a scripted fallback** (`src/server`). One provider interface with Gemini, Netlify AI Gateway, local and scripted adapters. Failover order is primary, then Gateway, then scripted, with timeouts, bounded retries, Zod schema validation and rejection of any unknown ID. The scripted provider answers the fixed demo scenario, so the demo works with no AI. Tests never call a network. S4a reports 133 server tests (`docs/testing/s4a-verification.md`).

**Deterministic matching and location resolution.** AI interprets language; code decides facts. Catalogue matching uses category, attributes, brand and budget with templated explanations. Location resolution normalises text, detects floor words and pillar patterns, matches names and aliases, and calls the AI only on a shortlist of at most 15 candidates, then validates the result. The AI never creates stores, prices, nodes, edges or routes.

## 6. Bix

Bix is an original baby-bat character with approved poses cut from the owner's renders by a script (`sharp` only, decision 0018). Option A of the companion (decision 0026) lets Bix appear on screens where he helps and yield where a screen already shows him. A 2.5D option B exists as a preview page only; options C and D are on hold. Bix is the marker at the last confirmed position on the map, never at a guessed live position.

## 7. How Kiro was used

The full list with links is in `docs/submission/kiro-evidence-index.md`.

- **Steering files:** 16 files in `.kiro/steering/` hold the product, design system, engineering, AI and data, deployment and workflow rules. Steering is the live authority; the planning notes in `raw_references/` are history.
- **Skills:** five (`product-discovery-and-decision`, `design-reference-to-ui`, `task-implementation`, `mallwisp-validation`, `deployment-workflow`).
- **Hooks:** two. One confirms task checkboxes and updates the roadmap; one runs `validate:data` when a data file is saved. The steering notes that it may not fire for files Kiro writes itself, so dataset tasks also run validation explicitly.
- **Native specs:** one per sprint under `.kiro/specs/` (19 folders), each with requirements, design and tasks, and a `Roadmap:` header that traces to `docs/roadmap.md`. Every spec ends with a "Validate sprint and update roadmap" task.
- **Decisions:** 34 records in `docs/decisions/`, including the design lock (0009), the rule that code copies the previews and never links them (0007), and one record per sprint.
- **Verification reports:** one per sprint in `docs/testing/`, with commands, exit codes and counts, plus mutation checks that revert a change and show a test fail. Two weak tests were found that way in the motion work and strengthened (`f1-motion-verification.md`). Independent reviews were run on sprints; the F-01 motion review approved with five notes that are not yet fixed.
- **Process:** one bounded sprint at a time, owner approval gates for requirements, design and tasks, nothing marked complete until verified, and honest status lines in the roadmap.

Latest measured state after the S12 owner fixes (decision 0034, 4 December 2026): `npm run ci:build` exit 0 with 132 test files and 1215 tests; full end-to-end run in Chromium on mobile (390) and desktop (1280): 393 passed, 64 skipped, 1 failed (the Route-screen contrast check ran during a fade-in; the test now waits and passes), tablet not rerun; initial JavaScript 186.7 KB gzip against a 200 KB budget (the in-mall screens now load on demand).

Earlier state, on the motion branch (`docs/testing/f1-motion-verification.md`): `npm run ci:build` exit 0 with 123 test files and 1162 tests; full end-to-end run 558 passed, 96 skipped, 0 failed across mobile (390), desktop (1280) and tablet (768) projects in Chromium; axe accessibility specs report no serious or critical violations; initial JavaScript 194.8 KB gzip against a 200 KB budget.

## 8. Limitations (stated plainly)

- **No live AI call has been made.** Providers are verified against fake network responses only. The Gemini model name, request shape and Gateway behaviour are unverified (`s4a-verification.md`). The owner's key is needed for the live check (roadmap I-17b).
- **Prototype data.** Stores, products, prices and the layout are invented for a fictional mall. Prices are demo prices; availability is never live.
- **Chromium-only verification.** Firefox and WebKit could not launch on the sandbox host: 344 failed, 0 passed, all from missing system dependencies (`s10-verification.md`). That is not a pass. Playwright's builds are also not real Safari or iOS.
- **Real-device checks are pending:** map frame rate on a phone (proxy 21.2 fps at pixel ratio 1, 9.31 fps at ratio 2), touch, tap targets, keyboard overlap, real Safari, a screen reader pass.
- **Nothing is deployed.** Local Netlify checks passed with the CLI's offline emulation (CSP headers, SPA redirect, three functions). The preview deploy and the Netlify facts (function timeout, credit quota, rate limits, India latency) are unverified (I-16b).
- Walking totals are a lower bound if the shopper walks further than the shortest path.
- Initial Mode has not been declared complete by the owner; I-15 stays In review.
- The sticker style, the Bix companion option and the motion review notes await the owner. The README Plinth credit line needs the owner's confirmation.

## 9. What is next

Owner steps: real-phone checks; confirm Initial Mode; pick the sticker style and Bix option; I-16b preview deploy; I-17b live AI check; the publishing checklist; licence choice. Build steps: the sticker loading backdrop (F-03), original costume characters for Welcome (F-02), product imagery (F-04), fixes for the five motion review notes, an SVG fallback map, and the optional 3D Bix spike (F-05, deferred).

## 10. Video script outline (the owner records it)

Target about 3 minutes. Use the fixed demo scenario so it is repeatable, with the scripted provider as a safety net.

| Time | Scene | Say and show |
|---|---|---|
| 0:00 | Welcome | Meet Bix. One sentence on the problem. Tap "Start shopping" |
| 0:15 | Assistant | Paste the demo prompt: running shoes under ₹4,000 (Nike or Adidas), a formal office shirt, a birthday gift under ₹2,000. Say AI reads language, code checks facts |
| 0:35 | Editable list | Edit one item, confirm. Point out that the user stays in control |
| 0:50 | Discovery | Compare Nike and Adidas, choose one. Show the match reason and the "Demo price" label |
| 1:10 | Start location | Type a pillar-based start. Show resolution and confirm |
| 1:25 | Planning | Show the real stages and the stops sliding into order |
| 1:40 | Route summary | Floors, distance, time, change the lift/escalator/stairs preference, recalculate |
| 1:55 | Navigation | 3D map, confirm a checkpoint, take a floor change (lift scene). Say the map and routing share one ID set |
| 2:20 | Adapt | Skip a store or add a refreshment stop, show the new route. Pause and resume |
| 2:35 | Store and Done | Tick a purchase, show the completion summary with Bix |
| 2:50 | Kiro | Show `.kiro/` steering, specs, hooks, decisions and a verification report. Quote the real test counts |
| 3:00 | Close | Honest limits: prototype data, no live tracking. Name the costume theme: Bix |

Record on a real phone if possible and keep the "Schematic map" and "Prototype data" labels visible.
