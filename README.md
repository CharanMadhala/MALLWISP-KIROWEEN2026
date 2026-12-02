# MallWisp

Your personal mall guide: from shopping list to store-by-store directions.

MallWisp is a mobile-first web app for the Kiroween 2026 Costume Contest. A shopper describes what they need in plain language. MallWisp turns it into an editable list, finds matching products across the stores of a fictional five-floor mall (**Hollow Moon Mall**), plans a multi-store, multi-floor route, and guides the shopper checkpoint by checkpoint. Bix, a baby-bat companion, keeps them company.

Two things are separate on purpose. An AI layer reads language (shopping text, a described start point) and every answer is validated against the mall data. A deterministic routing engine, which runs in the browser, calculates routes, checkpoints and instructions. The AI never invents stores, prices or routes, and the whole demo works with no AI at all (scripted demo fallback).

## Honest labels

- All mall, store, product and price data is **prototype data**, not affiliated with any real mall or brand. Prices are demo prices. Availability is never live.
- The map is a **schematic map, not an official floor plan**.
- MallWisp does not track the shopper. Position is what the shopper confirms at each checkpoint.
- Real brand names appear as plain text only, with no logos.

## Status

All screens of the journey are built (Welcome, Assistant, Editable list, Discovery, Planning, Start location, Route summary, Navigation, Store arrival, Completion). Initial Mode is being closed out; see `docs/roadmap.md` for the task list and `docs/testing/` for verification reports. Nothing has been deployed. Deployment needs the owner's approval; see `docs/deployment/local-readiness.md`.

## Setup

Requirements: **Node 24** (pinned in `.nvmrc`; `.npmrc` sets `engine-strict=true`, so other majors fail on install) and the npm that ships with it.

```bash
nvm use            # reads .nvmrc
node --version     # must start with v24.
npm ci
npx playwright install chromium firefox webkit   # end-to-end tests only
npm run dev
```

Notes on the browsers:

- `npm ci` does not download browsers. Chromium runs the default end-to-end suite. Firefox and WebKit are an opt-in cross-browser run (`npm run test:e2e:cross`).
- On a machine that lacks system libraries add `--with-deps` (needs root and a supported distribution), for example `npx playwright install --with-deps chromium firefox webkit`.
- In the sandbox used for the S10 sprint (Amazon Linux 2023, no root package manager access) Firefox and WebKit **could not launch** (missing GTK, NSS and glibc features). No Firefox or WebKit test was run there and no pass is claimed. See `docs/testing/` for the recorded result.

### Private reference folders

Some reference material is third-party or contains real-mall data, so it is never published. These folders are listed in `.gitignore` and are **not** on the main branch:

- `raw_references/website_design/`
- `raw_references/image_references/anime_styled_component_websites/`
- `raw_references/image_references/welcome screen/`
- `raw_references/mall_layout/`

The team copy lives only on the branch `rawfile`, at the same paths. To use them, check the folders out of that branch into the same locations (for example `git checkout origin/rawfile -- raw_references/website_design`), then make sure they stay untracked. Never commit them. Most of the app does not need them. The Bix cutout script (`npm run bix:cutout`) reads `raw_references/image_references/bix/`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite development server |
| `npm run build` | Production build into `dist/` |
| `npm run build:gallery` | Build with the component Gallery and map dev page into `dist-gallery/` (used by the end-to-end tests) |
| `npm run preview` | Serve a built folder locally (port 4173) |
| `npm run typecheck` | `tsc -b` |
| `npm run lint` | ESLint, warnings fail |
| `npm test` | Vitest unit and integration tests (no network, no live AI) |
| `npm run test:e2e` | Playwright end-to-end tests: mobile (390 x 844), desktop (1280 x 800) and tablet (768 x 1024) in Chromium |
| `npm run test:e2e:cross` | Opt-in Firefox and WebKit projects |
| `npm run validate:data` | Validates the mall dataset, fixtures, generated files and schemas |
| `npm run check:sizes` | Checks the bundle size budgets (run after both builds) |
| `npm run generate:graph` | Rebuilds `graph.json` and `landmarks.json` from the floor layouts |
| `npm run generate:schemas` | Rebuilds `data/schemas/*.schema.json` from the Zod schemas |
| `npm run bix:cutout` | Rebuilds the Bix sprites from the private originals |
| `npm run ci:build` | `typecheck`, `lint`, `test`, `validate:data`, `build`. Netlify runs this |

Generated files (`graph.json`, `landmarks.json`, schemas) are committed and never edited by hand. More detail: `docs/setup/getting-started.md`.

## Project layout

```text
src/app/          router, journey state machine, session persistence
src/features/     one folder per screen (welcome, assistant, list, discovery, location, planning, route, navigation, store, completion)
src/domain/       pure TypeScript: graph, routing, ordering, checkpoints, instructions, landmark resolution, catalogue matching
src/server/       AI layer: provider adapters, prompts, validation, handlers
src/ui/           design tokens and shared components (press motif, shell, Bix sprite)
src/assets/       Bix sprites, fonts
data/             mall dataset (data/mall/hollow-moon), schemas, test fixtures
netlify/functions thin wrappers around the AI handlers (extract, location, health)
scripts/          data validation, graph generation, Bix cutout, size check
e2e/              Playwright specs
design/           approved wireframes and static previews (visual target; not part of the build and never imported)
docs/             roadmap, decisions, architecture, API, data, setup, deployment, testing
.kiro/            steering, skills, hooks and specs used to build the project
```

## Testing and browser support, honestly

- Unit and integration tests run in Vitest with the scripted AI provider only. No test or CI run calls a live model.
- End-to-end tests run in **headless Chromium** at three viewports. Firefox and WebKit are Playwright's own builds, not real Safari, and they are opt-in. Real devices and screen readers have not been tested.
- Intended support: the latest two versions of Chrome, Edge, Firefox and Samsung Internet, and Safari and iOS Safari 16 or newer. **Only Chromium has been verified.** Other browsers are untested.
- If WebGL2 is unavailable the app switches to an isometric SVG map, and the text steps list always works.
- Frame rate and load time numbers in `docs/testing/` come from software-rendered, throttled headless Chromium. They are proxies, not phone measurements.

## Credits and licences

**Licence.** The project licence has **not been chosen yet**. There is no `LICENSE` file, so no licence is granted for this code until the owner decides. Styles derived from Plinth (below) stay under the Uiverse Design System Licence and are not covered by any project licence yet.

**Design system.** The visual language is adapted from **Plinth**, a design system by [Uiverse Design](https://design.uiverse.io), used under the Uiverse Design System Licence v1 (copyright 2026 Uiverse). Uiverse design systems are derived from posts in the Uiverse open-source community. The Plinth component snippets we were given credit their original creator as **uiverse-astronaut** ("From Uiverse.io by uiverse-astronaut"), and that credit is kept here. The Plinth pack is not redistributed in this repository. Adapted tokens and structure live in `src/ui/tokens.css` and the matching previews in `design/previews/`.

**Fonts** (self-hosted through Fontsource, SIL Open Font License 1.1):

- Space Grotesk (`@fontsource/space-grotesk`)
- Inter (`@fontsource/inter`), copyright 2016 The Inter Project Authors

**Icons.** [Lucide](https://lucide.dev) through `lucide-react` 1.84.0, ISC licence.

**Comparison sprites.** Five building sprites in `src/assets/stickers/kenney/` are rendered from the City Kit (Commercial) by [Kenney](https://kenney.nl), CC0 1.0 (credit optional, given here; licence file kept beside them). They appear only on the dev comparison page `stickers.html`, not in the app.

**Main libraries** (licences read from the installed packages):

| Package | Licence |
|---|---|
| react, react-dom 19.3.1 | MIT |
| react-router 8.5.3 | MIT |
| zustand 5.1.0 | MIT |
| zod 4.6.7 | MIT |
| three 0.187.0 | MIT |
| @react-three/fiber 9.8.2 | MIT |
| vite 8.4.0, vitest 5.1.2, fast-check 4.11.0 | MIT |
| typescript 6.0.3, @playwright/test 1.65.1, sharp 0.35.6 | Apache-2.0 |
| @axe-core/playwright 4.14.1 | MPL-2.0 (development and test only; never bundled or shipped) |

Run `npm ls` for the full tree. Fonts and icons carry their own licences, not the project's.

**Bix.** Bix is an original character. The sprites in `src/assets/bix/` were cut out from AI-generated renders. The rights to publish those renders are **not yet confirmed** by the owner, and they are on the pre-publication checklist. All Bix art is drawn through the `BixSprite` component, so it can be replaced in one place.

**Mall and brands.** Hollow Moon Mall is fictional. Real brand names are plain text with no logos, and no partnership or endorsement is implied.

## More documentation

- `docs/setup/getting-started.md`: developer setup details
- `docs/deployment/local-readiness.md`: environment variables, local Netlify checks, and the steps the owner must do before a preview deploy
- `docs/roadmap.md`: master task list
- `docs/decisions/`: decision records
- `docs/testing/`: verification reports
