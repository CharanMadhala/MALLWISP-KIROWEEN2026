# Implementation Plan: S0b Tokens, Shared UI and App Shell

## Overview

Roadmap: I-02b. Mode: Initial. Requirements: `requirements.md` (approved). Design: `design.md` (approved by the owner in chat; open decisions E1 and E2 are both accepted).

Approved choices this plan relies on:

- E1: add `fast-check` as a development dependency, used only in `*.test.ts` files for the two property tests.
- E2: deviation D3 is accepted. Completed steps in Journey_Progress render as plain text with a check icon until S0c supplies links.
- New runtime dependencies approved with the design: `lucide-react`, `@fontsource/inter`, `@fontsource/space-grotesk`. No other new dependency.
- The Gallery (open item 1 default) is built, as a second Vite HTML entry that only the `gallery` build mode includes.

The plan runs in dependency order: Node gate, dependencies, tokens and fonts, pure helpers with property tests, components in groups, layout and shell, Gallery build, end-to-end tests, configuration checks, documentation, and the final validation. Every task is required. Tasks 4 to 8 can be done in any order after Task 3, but each ends with `typecheck`, `lint` and `test` green.

Rules for every task:

- Run every verification command on Node 24 only. If `node --version` reports another major, stop and tell the owner (Task 1). Never install Node automatically. Never report results from another major as verification.
- Copy values from `design.md`, `requirements.md` and the approved previews. Do not invent a colour, a spacing value or a component shape. If the real app differs from a preview and the Deviations table does not allow it, fix the app. Never edit `design/`.
- Use relative imports only. No path alias. Import nothing from `design/`. Name files by `engineering-practices.md` section 5 (components `PascalCase.tsx`, modules `kebab-case.ts`, CSS Modules `Name.module.css`, tests `*.test.ts(x)`, one exported component per file, named exports).
- Import every Lucide icon from the deep path `lucide-react/icons/<name>` (design: Dependency research). Never import the root barrel.
- No `dangerouslySetInnerHTML`, no soft box-shadow glow, no `any`, no unexplained non-null assertion.
- Do not add React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp`, jsdom, Testing Library, axe, a CSS preprocessor or a component library. Do not edit `netlify.toml`.
- Do not edit `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` or `.kiro/hooks/`.
- No `git push`, no deploy, no Netlify command. Commit only on a feature branch.
- If a step needs an item from the "Out of scope" list of `requirements.md`, stop and ask the owner.
- Report a command as passed only if it ran in this session and exited with status 0.

## Tasks

- [x] 1. Node 24 gate and baseline
  - [x] 1.1 Confirm the Node major version before any other command
    - Run `node --version` first and record the output.
    - If the major version is not 24, stop. Tell the owner that Node 24 must be installed by the owner. Do not install Node and do not run any further task.
    - _Requirements: 22.1, 22.2_
  - [x] 1.2 Confirm the baseline is green
    - Run `npm ci`, `npm run ci:build` and `npm run test:e2e` (run `npx playwright install chromium` once if the browser is missing). All must exit 0 before any change.
    - Confirm `git status` is clean and the current branch is not `main`.
    - _Requirements: 22.3_

- [x] 2. Dependencies
  - [x] 2.1 Install the approved packages and check the lockfile
    - Run `npm install lucide-react @fontsource/inter @fontsource/space-grotesk` and `npm install -D fast-check`. Use the versions in `design.md` (`lucide-react` 1.84.0, both fontsource packages 5.3.0) if the registry still offers them. Otherwise take the latest and record the version.
    - Read the licence field from each installed `package.json` and keep the values for the setup docs (ISC, OFL-1.1, OFL-1.1, MIT).
    - Confirm `npm ci` exits 0, `package-lock.json` still contains `@rolldown/binding-linux-x64-gnu` and `lightningcss-linux-x64-gnu`, and `package.json` lists no other new package.
    - _Requirements: 4.4, 4.5, 4.6, 4.7, 4.8_

- [x] 3. Tokens, fonts and base styles
  - [x] 3.1 Create `src/ui/tokens.css`
    - Start with the attribution comment from `design.md` (Plinth by Uiverse, copied from `design/previews/assets/mallwisp.css`, no link or import).
    - Port the `:root` block: every colour of Requirement 1 with the exact approved hex, the semantic aliases (`--surface-page`, `--surface-face`, `--surface-tint`, `--text-primary`, `--text-secondary`, `--border-strong`, `--border-quiet`, `--focus-ring`, `--press-base`, `--text-on-primary`), `--border-soft` (#CFC6B8), the spacing, radius, border, press offset, easing, duration, layout width, gutter (1rem at 560px and below) and font tokens of Requirement 2.
    - Add the Night_Scope override block (`[data-night]` selector), the base styles (`box-sizing`, body colour, font, size, line height), the typographic styles, the reduced-motion rule (1ms durations, one iteration) and the visually hidden utility.
    - Define no `map-*` token. Use no colour value that is not in the Requirement 1 table.
    - _Requirements: 1.1 to 1.7, 2.1 to 2.9_
  - [x] 3.2 Create `src/ui/fonts.css`
    - Write 12 `@font-face` rules (Space Grotesk 500, 600, 700 and Inter 400, 500, 600, each in `latin` and `latin-ext`), woff2 only, `font-display: swap`, `url()` as bare package specifiers such as `@fontsource/inter/files/inter-latin-500-normal.woff2`.
    - Copy each `unicode-range` string from the installed package CSS files, do not retype them. Confirm the `latin-ext` range covers U+20B9.
    - Import `fonts.css` and `tokens.css` once in `src/main.tsx`.
    - _Requirements: 3.1, 3.2, 3.4, 3.5_
  - [x] 3.3 Write the token tests
    - Add `src/ui/tokens.test.ts`. It reads `tokens.css` and asserts every Requirement 1 colour equals its approved value, that no other hex colour appears, that the Night_Scope block has the six overrides, and that there is no `map-` token.
    - Add `src/ui/contrast.test.ts` with a WCAG contrast helper and the literal hex pairs from `design.md` Testing Strategy (night-text on night, night-text-muted on night, ink on primary, primary on night, bix-violet on canvas, night-line on night, error on canvas, ink on accent) and the night Header pairs of Requirement 13.12 (15.6, 10.0, 8.7, 8.0 to one decimal).
    - Run `npm run typecheck`, `npm run lint` and `npm test`.
    - _Requirements: 13.12, 19.2, 19.3_

- [x] 4. Pure helpers and property tests
  - [x] 4.1 Create the two helpers and their tests
    - `src/ui/Tabs/useTabsKeyboard.ts` exports `nextTabIndex` exactly as in `design.md` (throws when `length` is below 1).
    - `src/ui/Header/journeyStepState.ts` exports `stepStateFor` as in `design.md`.
    - Add `useTabsKeyboard.test.ts` and `journeyStepState.test.ts` using `fast-check`, at least 100 runs per property, each tagged with the `// Feature: s0b-tokens-shell, Property N: ...` comment from `design.md`. Add one example-based test per helper, including the `length` below 1 error.
    - _Requirements: 8.3, 8.4, 13.4, 13.6, 19.1_

- [x] 5. Button, fields and selection controls
  - [x] 5.1 Create the icons module and Button
    - Create `src/ui/icons.ts` that re-exports the deep-path Lucide icons used by S0b (`check`, `search`, `rotate-ccw`, `circle-help`, `triangle-alert`, `info`, `circle-check` and any others a component needs). Every icon gets a 2px stroke, 1.1em size (1.05em in buttons) and `aria-hidden="true"` when decorative.
    - Create `src/ui/Button/Button.tsx`, `Button.module.css`, `Button.test.tsx` per `design.md` Components (variants `primary`, `secondary`, `ghost`, sizes, `block`, `iconOnly`, `selected`, `disabled`, `blocked` with an internal click guard, no `danger`). Copy values from `components.html` and `mallwisp.css` `.btn`. Add the 44px hit-area extension for the 40px small face.
    - Tests: element, classes, `aria-disabled` and `disabled` behaviour, `blocked` does not call `onClick`, icon-only without a label logs a dev error.
    - _Requirements: 5.1 to 5.10, 15.1_
  - [x] 5.2 Create Field, Input, SearchField and Textarea
    - Files under `src/ui/Field/` as in the design layout. Field wires label, `aria-invalid`, `aria-describedby` and the error text with a warning icon. Add the disabled style (60% opacity, `paper`, `not-allowed`) and the 3px focus ring with no glow.
    - Tests: label association, error wiring, search icon and keyboard hint, textarea minimum height class.
    - _Requirements: 6.1 to 6.9_
  - [x] 5.3 Create Checkbox, RadioGroup, Switch and Chip
    - Files under `src/ui/Checkbox/`, `RadioGroup/`, `Switch/`, `Chip/`. Each keeps a visually hidden native input. Chip uses `aria-pressed` and the Lucide `check` icon (open item 7). Add night-scope styles for Switch and Chip, and the 44px tap target.
    - Tests: checked, disabled, `aria-pressed`, fieldset and legend, row and column layout class, tap-target class.
    - _Requirements: 7.1 to 7.10, 15.1, 15.3_
  - [x] 5.4 Check this group
    - Run `npm run typecheck`, `npm run lint` and `npm test`. Fix findings in the code.

- [x] 6. Tabs, surfaces, tooltip and loader
  - [x] 6.1 Create Tabs
    - `src/ui/Tabs/Tabs.tsx`, `Tabs.module.css`, `Tabs.test.tsx`. Use `nextTabIndex`, roving `tabIndex`, `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, horizontal scroll on overflow, night styles, and the `primary` 3px focus outline at a 2px offset.
    - _Requirements: 8.1 to 8.8_
  - [x] 6.2 Create Card, Tile, Badge and Notice
    - Folders `Card/`, `Tile/`, `Badge/`, `Notice/`. Card has variants, the selected state, the optional meta row (design D1, structure from `09-navigate.html`) and one focusable element when interactive. Notice requires an icon and uses `role="alert"` for error and `role="status"` otherwise.
    - Tests: variants, `aria-pressed` or equivalent selected exposure, meta row present only when given, notice roles, badge variants.
    - _Requirements: 9.1 to 9.10_
  - [x] 6.3 Create Tooltip and Loader
    - Folders `Tooltip/` and `Loader/`. Tooltip: `role="tooltip"`, `aria-describedby`, hover, focus, tap toggle, outside tap close, Escape closes and keeps focus on the trigger (design D2), 32px trigger with a 44px hit area. Loader: three dots, `role="status"`, accessible label, static under reduced motion by the global rule only.
    - _Requirements: 10.1 to 10.6_
  - [x] 6.4 Check this group
    - Run `npm run typecheck`, `npm run lint` and `npm test`.

- [x] 7. Layout, brand, header, footer and shell
  - [x] 7.1 Create layout primitives and PageFrame
    - Files under `src/ui/layout/`: `Gutter`, `Stack`, `Row`, `Grid` (breakpoints 560, 821 and 1101), `Divider`, `Eyebrow`, `Highlight`, `NightScope` (sets `data-night`), `PageFrame` (1180px column, hairline side borders above 1180px, white sides), `Main`. Copy values from `layout-frame.html` and `mallwisp.css`.
    - _Requirements: 11.1 to 11.7_
  - [x] 7.2 Create BrandMark, Header and JourneyProgress
    - `src/ui/BrandMark/` renders the 34px press tile with the `aria-hidden` "Bix mark" placeholder. `src/ui/Header/Header.tsx` is one component with `variant` `light` or `night`, `step` 0 to 7, `brandHref` (default `/`), optional `stepHref`, `onStartOver`. Use `stepStateFor`. Step 0 shows brand only. Full step names above 900px, compact "Step n of 7 · Name" at 900px and below. Start over is a small ghost button, a 44px icon-only button at 560px and below with the name "Start over". The Header performs no navigation.
    - Tests: landmark, step states, `aria-current="step"`, step 0, link versus plain text for completed steps, accessible names, night variant hook.
    - _Requirements: 12.1 to 12.5, 13.1 to 13.12_
  - [x] 7.3 Create Footer, AppShell and update App
    - `src/ui/Footer/Footer.tsx` with the brand (not a link) and the three exact honesty Badge texts. `src/ui/AppShell/AppShell.tsx` composes PageFrame, Header, `main` and an optional Footer, with no router or state import. Edit `src/App.tsx` to render the Placeholder_Page inside AppShell (light Header, step 0, one `h1` "MallWisp", Footer).
    - Update `src/App.test.tsx` only as needed and keep the S0a smoke test passing unchanged.
    - _Requirements: 14.1 to 14.6_
  - [x] 7.4 Check this group
    - Run `npm run typecheck`, `npm run lint` and `npm test`. Run `npm run build` and confirm `dist/index.html` has no inline script, no `<style>` and no `style=`, and that the built CSS has no `data:` URI and font URLs are same-origin `/assets/` paths.
    - _Requirements: 3.5, 17.3, 17.4_

- [x] 8. Gallery build mode
  - [x] 8.1 Add the Gallery entry and build mode
    - Create `gallery.html` (`<meta name="robots" content="noindex">`, one module script, no inline script or style), `src/gallery/main.tsx` and `src/gallery/Gallery.tsx`. The Gallery renders every S0b component in every documented variant and state, on a light surface and inside `NightScope`, with fixed neutral demo text. It adds no router and is not imported by `src/App.tsx`.
    - Edit `vite.config.ts` as in `design.md` (mode `gallery` sets `outDir: 'dist-gallery'` and `rollupOptions.input`). Add the script `build:gallery` (`vite build --mode gallery`) to `package.json`. Add `dist-gallery/` to `.gitignore`. Add `dist-gallery` to the ESLint ignore list.
    - Edit `playwright.config.ts` so `webServer.command` runs `npm run build:gallery && npm run preview -- --outDir dist-gallery --host 127.0.0.1 --port 4173 --strictPort`. Do not change `build` or `ci:build`.
    - Confirm the default `npm run build` output contains no file or text named `gallery` (case-insensitive search of `dist/`).
    - _Requirements: 18.1 to 18.6_

- [x] 9. End-to-end tests
  - [x] 9.1 Add shell and CSP tests
    - `e2e/shell.spec.ts`: Page_Frame width and white sides at 1440px; light and night Header; Journey_Progress swap at 900 and 901px; Start over at 560 and 561px; Footer labels wrap at 390px without horizontal scroll.
    - `e2e/csp.spec.ts`: read the CSP from `netlify.toml` with the regex in `design.md` (throw if not found), attach it to document responses through `page.route`, fail on console error, page error, `securitypolicyviolation` and any request to another origin.
    - Keep `e2e/smoke.spec.ts` unchanged and passing.
    - _Requirements: 14.5, 19.4, 19.5, 19.6_
  - [x] 9.2 Add Gallery behaviour tests
    - `e2e/gallery.spec.ts` on the Gallery page: keyboard operation of Tabs (arrows, Home, End, wrap), Tooltip (hover, focus, tap, outside tap, Escape), Checkbox, RadioGroup, Switch and Chip; focus-ring computed style (3px, `bix-violet` on light, `primary` in NightScope); press offsets at rest, hover and active; disabled controls ignore activation; reduced motion (`page.emulateMedia({ reducedMotion: 'reduce' })`) gives 1ms transitions and a static Loader.
    - No screenshot baselines and no `design/` file in any test.
    - Run `npm run test:e2e` and confirm both `mobile` and `desktop` projects pass.
    - _Requirements: 19.4, 19.7, 19.9_

- [x] 10. Preview comparison and measurements
  - [x] 10.1 Compare components with the previews
    - Outside the committed tests (a throwaway script or manual Playwright session, not saved in the repo), open the real Gallery build and the matching preview files at 390px and 1280px. For each component group and for the Header light and night, record the computed values: face offset (rest, hover, active), border width, radius, minimum height, font family, weight and size, and colours. Follow the table in Requirement 16.
    - If a value differs and the Deviations table does not allow it, correct the app and repeat. Never edit `design/`. Keep the numbers for the verification report.
    - Do not leave any file under `src/`, `e2e/` or the configs that references `design/`.
    - _Requirements: 16.1 to 16.5_

- [x] 11. Configuration checks
  - [x] 11.1 Run the boundary and size checks
    - Search `src/`, `index.html`, `gallery.html`, `e2e/`, `vite.config.ts`, `vitest.config.ts` and `playwright.config.ts` for `design/` and classify each hit (only ignore or exclude entries are allowed).
    - Search `dist/` for `gallery`. Check `dist/index.html` inline rules. Check `package-lock.json` Linux entries. Check `git diff` shows no change under `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/` or to `netlify.toml`.
    - Read the gzip sizes from `npm run build` output. Initial JavaScript must be 200 KB or less. Record JS and CSS sizes.
    - _Requirements: 4.8, 17.1 to 17.8, 18.2, 21.3_

- [x] 12. Update affected documentation
  - [x] 12.1 Write the decision record and update the docs
    - Create `docs/decisions/0011-s0b-token-font-icon-gallery-choices.md` following the outline at the end of `design.md` and the format of `0010`. Status: Accepted (owner). Record also E1 and E2.
    - Update `docs/setup/getting-started.md`: `src/ui/` layout, token files, font and icon approach, how to add a component, the new dependencies with version, purpose and licence (including the OFL licence note for each font family), the Plinth and Uiverse attribution note, the Gallery commands (`npm run dev` then open `/gallery.html`, `npm run build:gallery`), the components deferred to later sprints, and that README and licence stay deferred. Replace the S0a statements that tokens, fonts, components and the shell are not created.
    - Update `docs/kiro-setup-overview.txt` with what S0b created.
    - _Requirements: 3.6, 4.7, 20.1, 20.2, 20.4, 20.5, 20.6_

- [x] 13. Validate sprint and update roadmap
  - [x] 13.1 Run the validation (skill `mallwisp-validation`)
    - Run `node --version` first and record it. If the major is not 24, stop and do not update anything.
    - Run, in this order: `npm ci`, `npm run ci:build`, `npm run test:e2e`. Record command, Node version and exit status for each.
    - Re-run the checks of Task 11.1 in this session.
    - _Requirements: 22.1 to 22.4_
  - [x] 13.2 Write the Verification_Report
    - Create `docs/testing/s0b-verification.md`: one table of commands (command, Node version, exit status, notes); the check results of 4.8, 17.2, 17.3, 17.4, 17.7 and 18.2; the preview comparison table of Task 10.1; each Deviations row D1 to D8 reported as the design states (D3 as "implemented, demonstration deferred to S0c"); and a "Not verified" list (Netlify header delivery stays with I-16, Bix face art stays with I-14, link form of completed steps until S0c).
    - State a command as passed only if it ran in this session and exited 0. If anything failed or did not run, say so and mark the sprint incomplete.
    - _Requirements: 16.2, 22.4 to 22.8_
  - [x] 13.3 Update the roadmap for I-02b only
    - Only if every item in 13.1 and 13.2 passed on Node 24: in `docs/roadmap.md` tick I-02b, set its status to Verified and add the spec folder `s0b-tokens-shell` and a link to `docs/testing/s0b-verification.md`. Update the Stage 3 row text to name S0c as next.
    - Do not tick I-02, I-02c or any other entry. Keep all IDs. If anything failed, change nothing in the roadmap and report why.
    - _Requirements: 20.3, 20.7_

## Notes

- Every task is required. There are no optional tasks.
- Property-based testing applies only to the two helpers in Task 4.1 (design: Correctness Properties).
- The preview comparison (Task 10.1) reads `design/` only at validation time and leaves no reference behind.
- Task 13.3 ticks I-02b only. The parent I-02 is ticked by hand after S0c.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["3.1", "3.2"] },
    { "id": 4, "tasks": ["3.3", "4.1"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["5.2", "5.3", "6.1", "6.2", "6.3"] },
    { "id": 7, "tasks": ["5.4", "6.4"] },
    { "id": 8, "tasks": ["7.1"] },
    { "id": 9, "tasks": ["7.2"] },
    { "id": 10, "tasks": ["7.3"] },
    { "id": 11, "tasks": ["7.4"] },
    { "id": 12, "tasks": ["8.1"] },
    { "id": 13, "tasks": ["9.1", "9.2"] },
    { "id": 14, "tasks": ["10.1"] },
    { "id": 15, "tasks": ["11.1"] },
    { "id": 16, "tasks": ["12.1"] },
    { "id": 17, "tasks": ["13.1"] },
    { "id": 18, "tasks": ["13.2"] },
    { "id": 19, "tasks": ["13.3"] }
  ]
}
```
