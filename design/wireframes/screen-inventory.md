# MallWisp Website Structure: Screen Inventory, Navigation Map and Component Inventory

Status: **draft for review** (web-architect full mode, roadmap task I-01). Locked so far: page frame option C (`docs/decisions/0003-page-frame-1180.md`). Everything else is open until the design lock.

- Clickable previews: `design/previews/index.html`
- Layout frame (locked): `design/wireframes/layout-frame.html`
- Rules used: `.kiro/steering/product.md`, `design-system.md`, `design-system-components.md`, `design-system-screens.md`, `bix.md`

## 1. Navigation map

```mermaid
flowchart LR
  W[1 Welcome] -->|Start shopping| A[2 Assistant]
  W -->|Try demo list| A
  A -->|Understand my list| L[3 Editable list]
  L -->|Confirm and continue| D[4 Discovery]
  D -->|Continue to start point| S[7 Start location]
  S -->|Yes, this is me| P[5 Planning]
  P -->|See my route| R[8 Route summary]
  R -->|Start navigation| N[9 Navigation + 10 controls]
  N -->|Reached a store| T[11 Store arrival]
  T -->|Next destination| N
  T -->|Finish journey| C[12 Completion]
  C -->|Start a new list| W
  C -->|Guide me to an exit| N
  N -.->|More actions| X[10 Sheet: somewhere else / skip / change next / facility / pause]
  X -.-> N
```

Global rules: every screen has its own URL; Back returns to the previous step; completed steps in the header progress are links; **Start over** (header) asks for confirmation and returns to Welcome; refresh restores the saved session (real app).

| Route (real app) | Preview file | Progress step |
|---|---|---|
| `/` | `01-welcome.html` | (none) |
| `/assistant` | `02-assistant.html` | 1 Describe |
| `/list` | `03-list.html` | 2 Review |
| `/discover` | `04-discover.html` | 3 Discover |
| `/start` | `07-start.html` | 4 Start point |
| `/planning` | `05-planning.html` | 5 Route |
| `/route` | `08-route.html` | 5 Route |
| `/navigate` | `09-navigate.html` | 6 Navigate |
| `/store/:storeId` | `11-store.html` | 6 Navigate |
| `/done` | `12-done.html` | 7 Done |

## 2. Screen inventory

| # | Screen | Purpose | Main content | Primary / secondary actions | States in the preview | Theme |
|---|---|---|---|---|---|---|
| 1 | Welcome | Introduce MallWisp and Bix | Hero headline, Bix, backdrop placeholder, how-it-works tiles | Start shopping / Try demo shopping list | Normal, Assets failed | Midnight panel in column |
| 2 | Shopping assistant | Capture needs | Prompt textarea, example chips, manual-entry switch, Bix | Understand my list / Use demo list | Normal, Empty, AI working, Clarification, Unmatched item, AI unavailable | Light |
| 3 | Editable list | Validate the AI's understanding | Item cards with requirement badges, inline fields, add and remove | Confirm and continue / Back, Add item | Normal, Best-effort item, Invalid budget, Empty list | Light |
| 4 | Discovery and selection | Find and compare products; choose destinations | Item tabs, sort radios, product cards, comparison panel, sticky tray | Continue to start point / Compare, Choose this store | Normal, Searching, No match, Approximate only, Comparing | Light |
| 7 | Starting location | Resolve and confirm the start | Location field, match card, candidate radio cards, landmark list, map preview placeholder | Yes, this is me / Not right, Choose from a list | Ask, Resolving, Exact match, Several matches, Needs detail, Choose from list, AI unavailable | Light + midnight map panel |
| 5 | Route planning | Show real planning progress | Bix placeholder, scrolling store stickers, scene placeholder, progress segments, stage list | See my route / Skip animation | Planning, Route ready, No valid route | Midnight panel |
| 8 | Route summary | Review and adjust the route | Totals tiles, ordered stop cards with reorder and remove, floor preference, mini map placeholder | Start navigation / Back, Choose a different store | Ready, Recalculating, Route problem | Light + midnight mini map |
| 9 | Navigation | Checkpoint guidance (flagship) | Map placeholder with floor tabs, facility chips, controls, side view; instruction panel; steps list | I've reached the checkpoint / I've completed this instruction, More actions, Pause | Navigating, Floor change, Rerouting, Paused, Map unavailable | Midnight map + light panel |
| 10 | In-journey controls | Adapt the journey (inside Screen 9) | Action sheet and sub-sheets | I'm somewhere else, Skip, Change next, Add facility stop, Pause | Opened from "More actions" | Light sheet |
| 11 | Store arrival | Track purchases | Store sticker header, item checklist, Bix, next actions | Next destination / Choose another store, Add refreshments, Pause | Arrived, Item bought, Store complete | Light |
| 12 | Completion | Close the journey | Celebration panel, summary tiles, bought list, remaining list | Start a new list / Guide me to an exit | All bought, Items remaining | Midnight panel + light |

Shell elements on every screen: header (brand, progress, Start over), footer (honesty labels), dialogs, preview-only toolbar.

## 3. Complex areas shown as labelled placeholders

| Area | Screens | Built in |
|---|---|---|
| 3D mall map (three-quarter view) and side view | 7, 8, 9 | I-05 |
| Planning animation scene | 5 | I-10 (medium), F-01 (rich) |
| Welcome backdrop and costume characters | 1 | F-02 |
| Product pictures | 4 | F-04 |
| Bix poses (sized placeholders) | 1, 2, 3, 4, 5, 7, 9, 11, 12 | I-14 |
| Bix-face brand mark | Header, footer | After I-14 |

## 4. Component inventory

**Shared (in `design/previews/assets/mallwisp.css`, later `src/ui/`):** button (primary, secondary, ghost, sizes, icon, selected), input, search field, textarea, card (static, interactive, paper, accent, selected), checkbox, radio group, radio card, switch, tabs, press tile, badge (variants), chip (toggle), tooltip, loader, notice (info, warn, error, success), confirm dialog, action sheet, header, journey progress, footer, sticky action bar, midnight panel, store sticker, steps list, Bix placeholder, speech bubble, labelled placeholder.

**Screen-specific:** prompt card and example chips (2); item card with inline fields (3); product card and comparison panel (4); landmark match card and candidate list (7); planning lane and progress segments (5); route stop card and connector line (8); map overlays (floor tabs, facility chips, controls, side view) and instruction panel (9); action list (10); arrival header and item checklist (11); summary lists (12).

## 5. Design options under review (switch with "Design option" in the preview toolbar)

Chosen (decision 0004): Screen 1 approved as designed; Screen 3 **D list + editor**; Screen 8 **C grouped by floor** (now styled); Screen 9 **A dark map + light panel** for now (B kept for the final pass), with a phone-only facility filter menu; Screen 12 tiles moved below the lists.

Chosen in round 2 (decision 0005): Screen 4 **C minimal tile**; Screen 5 **D checklist + stops**.

Chosen in round 3 (decision 0006): Screen 8 stays **light**, with floor-change pills centred on a thin grey line joining the floors, a lilac start card and black floor headers; Screen 12 tiles use **soft rainbow + sticker**, and bought items have ink names with a slightly darker grey border.

Still open:

| Screen | A | B |
|---|---|---|
| 9 Navigation theme | Dark map + light panel (current) | Light map + dark panel (final pass) |

## 6. Open review points for the owner

- Palette approval (`palette.html`), including the night and map tokens.
- Hairline borders on the column edges above 1180px (currently on; the sides stay white).
- Header progress shows full step names above 900px and "Step n of 7" below.
- Discovery shows up to 4 product cards per row on wide screens.
- Navigation panel width 360px beside the map on wide screens; bottom panel on phones.
