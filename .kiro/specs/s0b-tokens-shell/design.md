# Design Document: S0b Tokens, Shared UI and App Shell

## Overview

Roadmap: I-02b. Mode: Initial. Requirements: `.kiro/specs/s0b-tokens-shell/requirements.md` (approved, including the defaults for open items 1 to 12).

S0b rebuilds the locked visual language (decisions 0007 and 0009) as native React components in `src/ui/`: design tokens, self-hosted fonts, Lucide icons, the shared component set of Requirements 5 to 11, the Brand_Mark, the Header and Journey_Progress, the Footer, the App_Shell, and (as approved under open item 1) a component Gallery built only in a separate Vite mode. Nothing routes, nothing persists, nothing calls AI. The Placeholder_Page from S0a is rebuilt inside the App_Shell and keeps passing its S0a smoke test.

### Design principles

- **The preview is the spec.** Every visual value in this design is copied from `design/previews/assets/mallwisp.css`, `design/previews/components.html`, `design/previews/palette.html`, `design/wireframes/layout-frame.html`, and the screen previews named in Requirement 16 — read directly for this design, not re-derived from the steering prose. Where the owner's review of `scope-preview.html` found the requirements and the preview disagree, the **owner decided the preview wins**; every such case is recorded in the Deviations section below, each with the requirement text, what is actually built, the consequence for sprint validation, and any accessibility note.
- **No design alternative.** S0b proposes no new colour, spacing or component shape. Where a choice was still open (font packaging, icon import style, the check glyph, the Gallery build), the design picks one way to build the *already-approved* look and states why.
- **Versions are measured, not assumed**, continuing S0a's practice. Section "Dependency research" below records what the npm registry and the installed package contents returned on the research date, including a direct inspection of the `@fontsource/*` font files and the `lucide-react` icon export map — not a guess from documentation.
- **Small, composable primitives.** Every component is a thin, typed wrapper over the approved markup and CSS Modules classes copied from `mallwisp.css`; no component invents layout the preview does not show.

### Dependency research (confirmed against the npm registry and installed package contents)

| Package | Version | Licence | Confirmed by |
|---|---|---|---|
| `lucide-react` | `1.84.0` | ISC | `npm view`; installed tarball inspected: `package.json` `sideEffects: false`, `exports["./icons/*"]` maps to `./dist/esm/icons/*.mjs`, one small ESM module per icon (for example `dist/esm/icons/check.mjs`); `circle-help.mjs` re-exports `circle-question-mark.mjs` (Lucide renamed the icon; both names resolve) |
| `@fontsource/inter` | `5.3.0` | OFL-1.1 | `npm view`; installed tarball inspected: `files/inter-{subset}-{weight}-normal.woff2`, per-subset per-weight CSS, `LICENSE` file present (SIL OFL 1.1 text) |
| `@fontsource/space-grotesk` | `5.3.0` | OFL-1.1 | Same method; `files/space-grotesk-{subset}-{weight}-normal.woff2` |

**Icon import style (Requirement 4.1).** `lucide-react`'s root barrel (`dist/esm/lucide-react.mjs`) re-exports every icon (about 1,500) from one file. Relying on a bundler to tree-shake a named import from that barrel is the common pattern, but the package also publishes a deep per-icon subpath (`"./icons/*"` in its `exports` map, confirmed by reading the installed `package.json`), which imports only that icon's module with no barrel involved. **Decision: import every icon from the deep subpath**, for example:

```ts
import Check from 'lucide-react/icons/check';
import RotateCcw from 'lucide-react/icons/rotate-ccw';
```

This is guaranteed small regardless of bundler tree-shaking behaviour, matches Requirement 4.1 ("named per-icon imports so that unused icons are excluded from the build") literally, and needs no `verbatimModuleSyntax` special-casing. The two icons used for the same glyph in the preview (`circle-help` naming) resolve to the same module either way; the design standardises on `circle-help` to match the preview's `data-lucide="circle-help"` attribute.

**Font glyph coverage (Requirement 3.4).** Each `@fontsource` package splits every weight into separate files per Unicode subset (`latin`, `latin-ext`, `cyrillic`, `cyrillic-ext`, `greek`, `greek-ext`, `vietnamese`). Inspecting the actual `.woff2` files with `fontTools` (`TTFont(...).getBestCmap()`) found:

| Character | In `latin` subset | In `latin-ext` subset |
|---|---|---|
| Rupee sign U+20B9 | No | **Yes** (both families, all required weights) |
| Middle dot U+00B7 | Yes | — |
| Typographic punctuation used in copy (U+2019 ’, U+201C “, U+2026 …, U+2014 —, U+2212 −, U+2022 •) | Yes | — |

So the design ships **two subsets per weight — `latin` and `latin-ext`** — and no other subset (`cyrillic*`, `greek*`, `vietnamese` are dropped; they are not needed and would add bytes). This satisfies Requirement 3.4 by construction: the rupee sign renders from the `latin-ext` file, confirmed by direct glyph inspection, not asserted from documentation.

**Font packaging mechanism (open item 3, default confirmed working).** A Vite build (`vite@8.4.0`, the version already pinned in S0a) was run against a throwaway project importing `@fontsource/inter` and `@fontsource/space-grotesk` through hand-written `@font-face` rules whose `url(...)` values are bare package specifiers (for example `url(@fontsource/inter/files/inter-latin-500-normal.woff2)`), with `build.assetsInlineLimit: 0` (already set in `vite.config.ts` by S0a). Result: Vite resolved the bare specifiers, copied each `.woff2` into `dist/assets/` with a content hash, and rewrote the CSS `url()` to the same-origin `/assets/...` path. The built CSS contained **zero** `data:` URIs. This confirms the Requirement 3.5 and 17.4 risk named in the Edge Cases (a small font file being inlined by Vite's default limit) does not occur, because `assetsInlineLimit: 0` is already in place from S0a — no `vite.config.ts` change is needed for fonts.

**Decision: hand-written `@font-face` rules, not Fontsource's generated CSS.** The package also ships ready-made CSS (`index.css`, `latin-500.css`, and so on) that would pull in both `.woff2` and legacy `.woff` for every requested subset. The design writes its own twelve `@font-face` rules (2 families × 3 weights × 2 subsets) directly in `src/ui/fonts.css`, each with a single `format('woff2')` source and no `.woff` fallback, because the browser matrix in `engineering-practices.md` section 8 (evergreen Chrome/Edge/Firefox/Samsung Internet, Safari ≥16) supports `woff2` everywhere; `.woff` would only add bytes nobody fetches. The exact `unicode-range` string for each subset is copied byte-for-byte from the installed package's per-subset CSS file at implementation time (not retyped by hand), to guarantee the ranges match the shipped glyph coverage exactly. The ranges found during this research (recorded for review, re-confirmed from the installed files at implementation time):

```
latin:      U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,
            U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD
latin-ext:  U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,
            U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF
```

(the `latin-ext` range's `U+20AD-20C0` span covers U+20B9, confirmed against the glyph inspection above). Each `@font-face` rule sets `font-display: swap` (Requirement 3.2). **Every font request stays same-origin**: confirmed in the same build test, no request left `localhost`/the build origin.

## Deviations from requirements.md (owner decision: preview wins)

**Owner instruction:** match the approved preview exactly; where the preview and `requirements.md` disagree, build the preview's behaviour and record the mismatch here instead of silently editing `requirements.md`. The sprint validation task (Requirement 22) must report each row below as **"not built by owner decision"**, never as a passed acceptance criterion, until the linked follow-up sprint resolves it.

| # | Acceptance criterion | What the requirement says | What the preview does / what S0b builds | True deviation, or just an implementation choice that satisfies both? | Verification consequence | Accessibility note |
|---|---|---|---|---|---|---|
| D1 | R9.3 (card meta row) | "THE Card SHALL offer an optional meta row with a hairline top divider." | `.card__meta` markup and CSS exist in `mallwisp.css` and are used in the approved preview `09-navigate.html` (`<div class="card__meta">…420 m · 9 min…<button>Pause</button></div>`), even though the component gallery page `components.html` does not show a meta-row example. | **Not a deviation.** The markup and CSS are present in an approved preview file named in Requirement 16's source table (the Header/navigation row references `09-navigate.html`), so building the meta row matches an approved preview exactly. Decision: **build it**, with the exact structure from `09-navigate.html`. | Passes normally; no exception needed. | None. |
| D2 | R10.4 (tooltip Escape) | "WHEN the user presses the Escape key while the bubble is shown, THE Tooltip SHALL hide the bubble and keep focus on the trigger." | `assets/app.js` has no `keydown` handler at all; the preview's tooltip opens via CSS `:hover`/`:focus-within` or a manual `is-open` class toggled by a click listener, and Escape currently does nothing in either case. | **Implementation choice, not a deviation.** The preview demonstrates no Escape behaviour either way (no handler exists to contradict), so adding one does not change anything the preview visibly shows or any interaction the preview actually performs on Escape. Decision: **build the Escape handler**; it only adds behaviour where the preview is silent. | Passes normally. | None; this closes a keyboard-trap style gap the preview doesn't test. |
| D3 | R13.7 (completed step as link vs. plain text) | "WHERE a completed step has a destination, THE Journey_Progress SHALL render the step as a link, and WHERE a completed step has no destination, THE Journey_Progress SHALL render the step as plain text with the check icon." | The approved preview always renders completed steps as real `<a href="...">` links to the next static HTML file (there is always a "destination" in the static preview). S0b builds no router (out of scope; S0c), so the `App_Shell`/Placeholder_Page and the Gallery in **this sprint** pass no destinations to `Journey_Progress`, and any demonstrated instance therefore renders completed steps as **plain text with the check icon**, not links. | **True deviation, forced by the S0a/S0b/S0c split, not a styling choice.** The component itself fully supports the link form (Requirement 13.7 is implemented as a conditional prop), so the requirement is *met by the component*; the deviation is only in what S0b's own demonstrations can show, because S0b intentionally has no routes to link to yet. | The Verification_Report states that the link form of 13.7 is implemented but **not demonstrated** in S0b (no destinations exist yet); it is exercised for real once S0c supplies step hrefs. Record as "implemented, demonstration deferred to S0c," not as failed. | None: plain text with a check icon is fully accessible; it is only less navigable than a link, and only until S0c. |
| D4 | R5.7 / R6.8 / disabled markup choice | Requirement 5.7 requires a disabled Button to "ignore activation"; the preview mixes native `disabled` (`components.html`: `<button class="btn" disabled>`) and `aria-disabled="true"` on a still-rendered, non-`disabled` `<button>` (`08-route.html`, `03-list.html`: the "Start navigation" / "Confirm and continue" buttons stay focusable and keep their visible label when blocked, instead of disappearing from the tab order). | Both patterns appear in approved previews for different reasons: plain `disabled` for "this control cannot currently act," `aria-disabled="true"` on a focusable button for "this action is blocked right now and I want assistive technology to reach it and hear why" (no destination to navigate to). | **Implementation choice that satisfies both.** CSS already styles `:disabled` and `[aria-disabled="true"]` identically in `mallwisp.css`. Decision: Button exposes `disabled?: boolean` (renders native `disabled`, removes from tab order — the default, used everywhere Requirement 5.7 applies) and a separate `blocked?: boolean` prop (renders `aria-disabled="true"` on a focusable button, same visual treatment, and the component's own `onClick` handler no-ops when `blocked` is true) for the rare case the preview itself demonstrates. | Passes normally; both states are asserted in unit tests. | Risk if `blocked` is used without the internal no-op guard: an `aria-disabled` button is still natively clickable. The Button component owns the guard internally so no consumer can forget it. |
| D5 | R6.8 (disabled input) | "WHILE an input control is disabled, THE control SHALL show 60% opacity on a `paper` background and the `not-allowed` cursor." | `components.html` shows a disabled `<input>` with no dedicated CSS rule in `mallwisp.css` for `.input:disabled` at all (it inherits only the browser default, which does not match 60%/paper/not-allowed). | **Not a deviation.** Nothing in the approved preview's *rendered look* is contradicted by adding the rule, because the preview defines no disabled look to contradict (open item 10's own text says the same). Decision: **build the steering default** (60% opacity, `paper` background, `not-allowed` cursor) as new CSS, since it satisfies the requirement without changing anything the preview currently shows. | Passes normally. | None. |
| D6 | R15.1 (44px hit area vs. 40/36/32px visible face) | "THE Shared_UI_Library SHALL give every interactive component a hit area of at least 44px in height... for the 40px small button face, the 36px chip and the 32px tooltip trigger." | Measured directly from the rendered preview (`components.html`): the small Button face is 40px tall, the Chip is 36px tall, the Tooltip trigger is 32px tall — exactly the three exceptions Requirement 15.1 already names. | **Not a deviation — the requirement is self-consistent with the preview.** The 44px hit area is delivered by an invisible padding/pseudo-element extension around the visible face (the same technique already used for the icon-only Button), so the rendered size stays pixel-identical to the preview while the hit target grows. | Passes normally. | None; this is an accessibility improvement the preview's static HTML cannot demonstrate (it has no real touch target test), not a visual change. |
| D7 | R5.10 (no danger Button variant) | Requirement 5.10 excludes a danger variant "because no approved screen preview uses one." | `mallwisp.css` still defines an unused `.btn--danger` rule (background `#FBE3E0`); no screen preview or `components.html` instantiates it. | **Not a deviation — confirms the requirement.** Decision: the Button component's TypeScript variant union has no `"danger"` member; the CSS rule is simply never ported. | Passes normally. | None. |
| D8 | R1.2/R1.3 `--border-soft` token | Requirement 1 (table) names a new token `--border-soft` for `#CFC6B8`. | The preview hard-codes `#CFC6B8` inline only once (`.sheet__grab` background, out of scope for S0b — action sheet is deferred). No in-scope S0b component in the approved previews uses this colour. | **Not a visual deviation.** The token is defined in the Token_Stylesheet per Requirement 1.1/1.2 even though no in-scope S0b component currently consumes it; it is available (with the exact approved hex) for the sprint that first builds the action sheet. | Passes normally. | None. |
| D9 | R13.10 (Start over at 560px and below) | "THE Header SHALL show the Start over button as a 44px icon-only button that keeps the accessible name." | The approved preview shows a 44px wide, 40px tall face (`min-height: 40px` from `.btn--sm`). Found during the preview comparison (task 10.1). | **Implementation choice that satisfies both.** S0b builds the preview face (44 x 40) and extends the hit area to 44 x 44 with the same invisible extension as the small Button (D6). | Passes. The Verification_Report records the measured 44 x 40 face and the 44px hit area. | The hit area is 44px tall, so touch use is unchanged. |

No other mismatch was found between `requirements.md` and the approved preview files for the in-scope component set during this design. If implementation finds a further mismatch, it is added to this table before the sprint is reported verified (it is not silently resolved either way).

## Architecture

### Repository layout added by S0b

Only new files; S0a's files (`src/App.tsx`, `src/main.tsx`, `index.html`, the configs) are edited, not replaced.

```text
src/
  ui/
    tokens.css                 Requirement 1, 2 (colours, scale, base styles, utilities)
    fonts.css                  Requirement 3 (hand-written @font-face rules)
    Button/Button.tsx, Button.module.css, Button.test.tsx
    Field/Field.tsx, Input.tsx, SearchField.tsx, Textarea.tsx, Field.module.css, *.test.tsx
    Checkbox/Checkbox.tsx, Checkbox.module.css, Checkbox.test.tsx
    RadioGroup/RadioGroup.tsx, RadioGroup.module.css, RadioGroup.test.tsx
    Switch/Switch.tsx, Switch.module.css, Switch.test.tsx
    Chip/Chip.tsx, Chip.module.css, Chip.test.tsx
    Tabs/Tabs.tsx, useTabsKeyboard.ts, Tabs.module.css, Tabs.test.tsx, useTabsKeyboard.test.ts
    Card/Card.tsx, Card.module.css, Card.test.tsx
    Tile/Tile.tsx, Tile.module.css, Tile.test.tsx
    Badge/Badge.tsx, Badge.module.css, Badge.test.tsx
    Notice/Notice.tsx, Notice.module.css, Notice.test.tsx
    Tooltip/Tooltip.tsx, Tooltip.module.css, Tooltip.test.tsx
    Loader/Loader.tsx, Loader.module.css, Loader.test.tsx
    layout/Stack.tsx, Row.tsx, Grid.tsx, Divider.tsx, Eyebrow.tsx, Highlight.tsx, Gutter.tsx,
           NightScope.tsx, PageFrame.tsx, Main.tsx, layout.module.css, *.test.tsx
    BrandMark/BrandMark.tsx, BrandMark.module.css, BrandMark.test.tsx
    Header/Header.tsx, JourneyProgress.ts (step-state helper), Header.module.css,
           Header.test.tsx, journeyStepState.test.ts
    Footer/Footer.tsx, Footer.module.css, Footer.test.tsx
    AppShell/AppShell.tsx, AppShell.test.tsx
    icons.ts                    re-exported deep-path icon imports used by S0b components
  App.tsx                       edited: renders <AppShell> around the placeholder content
docs/setup/getting-started.md   edited (Requirement 20.1, 20.2)
docs/decisions/0011-*.md        new (Requirement 20.5)
WHERE Gallery approved:
gallery.html                    new Vite HTML entry, noindex, unreachable from the app
src/gallery/Gallery.tsx, main.tsx
vite.config.ts                  edited: gallery build mode (Components 7)
playwright.config.ts            edited: webServer builds with --mode gallery (Components 7)
e2e/gallery.spec.ts             new
e2e/shell.spec.ts               new (Header/Footer/Page_Frame/breakpoints)
e2e/csp.spec.ts                 new (Requirement 19.5)
```

`CSS Modules` per component (`Name.module.css`) hold layout-only class names generated locally; every colour, spacing, radius, border and motion value is a `var(--token)` reference into `tokens.css`, never a literal. `tokens.css` and `fonts.css` are the only two global stylesheets, imported once in `src/main.tsx` (and once more in `src/gallery/main.tsx` where approved).

### Token and CSS strategy

- `tokens.css` is organised exactly like `mallwisp.css`'s `:root`/`.night` split: a `:root` block with every colour, scale, shape, press and motion token (Requirements 1, 2), then a single night-scope selector. The design renames Plinth's bare class-based scoping (`.night`) to a component-facing `<NightScope>` wrapper (Requirement 11.6) whose CSS Module applies a scoped class equal in effect to `.night`; it is not a global class string components must remember to add.
- The attribution comment (Requirement 1.6) opens the file:

  ```css
  /* Structural pattern: Plinth by Uiverse (raw_references/website_design/css/system.css).
     Palette, scale and component values copied from design/previews/assets/mallwisp.css
     (approved MallWisp adaptation, design locked 2026-11-30, decision 0009).
     This file is a copy, not a link: see decision 0007. */
  ```
- No component imports anything from `design/` (enforced below).
- `--accent` names the orange `#FF9F4A` and `--primary` names the action lilac `#B7A4F5`, `--text-on-primary` is `ink` — following the preview exactly (open item 5 default; a steering-update proposal for `design-system.md` section 4's alias table is raised in the decision record, not edited here).

### Gallery build (open item 1 default, confirmed working)

A throwaway two-entry Vite project (`index.html` + `gallery.html`, `rollupOptions.input` only set under a `gallery` mode) confirmed:

- `vite build` (default mode) emits **only** `dist/index.html` and its assets — no `gallery.html`, no gallery JS/CSS anywhere in `dist/`.
- `vite build --mode gallery` emits **both** `dist-gallery/index.html` and `dist-gallery/gallery.html` from one `rollupOptions.input` map, with shared chunks (shared CSS/vendor code deduplicated by Rollup, confirmed by the shared `main-*.css` chunk in the test build) and `NODE_ENV` still `production` (confirmed by logging `process.env.NODE_ENV` inside the config and the bundled client code) — so the Gallery is tested against the same production React build as the real app, not a development build.

**Design:**

```ts
// vite.config.ts (S0b addition, additive to the S0a config)
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
    outDir: mode === 'gallery' ? 'dist-gallery' : 'dist',
    rollupOptions: mode === 'gallery'
      ? { input: { main: 'index.html', gallery: 'gallery.html' } }
      : {},
  },
}));
```

`playwright.config.ts`'s `webServer.command` becomes `npm run build:gallery && npm run preview -- --outDir dist-gallery ...` WHERE the Gallery is approved, so `test:e2e` always builds with the Gallery and the real `npm run build`/`npm run ci:build` never does (Requirement 18.3). `package.json` gains one script, `"build:gallery": "vite build --mode gallery"`, used only by Playwright's `webServer` and never by `ci:build`. `gallery.html` carries `<meta name="robots" content="noindex" />` and no inline script (Requirement 18.4); `src/gallery/Gallery.tsx` imports every S0b component and renders every documented variant/state on both a light surface and inside `<NightScope>`, using only fixed demo text (Requirement 18.1); it is never imported from `src/App.tsx` or any router, and adds no route (Requirement 18.6).

**Verification that `ci:build`'s output excludes the Gallery (Requirement 18.2):** after `npm run build`, search `dist/` for `gallery` (filename or content) case-insensitively; expect zero matches. This is a new line in the Verification_Report, parallel to the S0a `dist/index.html` inline check.

### CSP handling in the end-to-end suite (Requirement 19.5)

`vite preview` (the server Playwright's `webServer` starts, inherited from S0a) does not apply Netlify's response headers, so a CSP violation would be invisible locally unless the test supplies the header itself. **Design:** `e2e/csp.spec.ts` reads the `Content-Security-Policy` value out of the repository's own `netlify.toml` with a small regex (no TOML parser dependency — the value is one quoted string on one line), then uses Playwright's request-interception `fulfill` pattern to attach it to every **document** response before the page's own CSP enforcement runs:

```ts
const csp = readCspFromNetlifyToml(); // regex: /Content-Security-Policy = "([^"]+)"/ on netlify.toml

await page.route('**/*', async (route) => {
  if (route.request().resourceType() !== 'document') return route.continue();
  const response = await route.fetch();
  await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
});
```

Only the main document response needs the header (CSP applies to the document that declares it); sub-resource responses are left untouched. The same page-level `console`/`pageerror` listeners from the S0a smoke test, plus a `securitypolicyviolation` DOM event listener, fail the test on any violation (Requirement 19.5). This reads the **real** `netlify.toml` value, so a future header change is automatically re-tested — no duplicated CSP string in the test.

### `design/` boundary re-check (decision 0007, Requirement 17.1 to 17.3)

S0a's check (Components 12 of its design) is repeated against every file this sprint adds or edits: `src/ui/**`, `src/gallery/**` (WHERE approved), `gallery.html`, the edited `vite.config.ts`/`playwright.config.ts`/`eslint.config.js`/`vitest.config.ts`. Expected result: zero matches that point **into** `design/` from any of these files. `.kiro/specs/s0b-tokens-shell/scope-preview.html` itself links `../../../design/previews/assets/mallwisp.css` by relative path — this file is a spec-review artefact under `.kiro/specs/`, not under `src/`, `index.html` or `e2e/`, so it is outside Requirement 17.2's search scope by the requirement's own wording (the same reasoning the file's own in-page notice gives) and is left as is.

## Components and Interfaces

Every component below is a named export, CSS-Modules-styled, relative-imported, one component per file (Requirement 17.9). Props use discriminated unions over string literals, not enums (consistent with S0a's TypeScript configuration, which disallows enums via `erasableSyntaxOnly`).

### Button (Requirement 5)

```ts
type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'default' | 'lg';

interface ButtonProps extends Omit<React.ComponentPropsWithoutRef<'button'>, 'disabled'> {
  variant?: ButtonVariant;        // default 'secondary'
  size?: ButtonSize;               // default 'default'
  block?: boolean;
  iconOnly?: boolean;              // requires aria-label (dev-time console.error if missing, not a thrown error)
  selected?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  disabled?: boolean;              // native disabled (Requirement 5.7)
  blocked?: boolean;               // aria-disabled, focusable, self-guarded no-op (deviation D4)
}
```

Renders `<button class={base} ...><span class={face}>{leadingIcon}{children}{trailingIcon}</span></button>`. `onClick` is wrapped so `blocked` short-circuits before the caller's handler runs. Inside `<NightScope>`, the base layer picks up the night ring automatically through the CSS cascade (`:global([data-night]) &`), except the `ghost` variant (Requirement 5.8).

### Field, Input, SearchField, Textarea (Requirement 6)

```ts
interface FieldProps { label: string; hint?: string; error?: string; htmlFor: string; children: React.ReactNode; }
interface InputProps extends React.ComponentPropsWithoutRef<'input'> { invalid?: boolean; }
interface SearchFieldProps extends React.ComponentPropsWithoutRef<'input'> { kbdHint?: string; }
interface TextareaProps extends React.ComponentPropsWithoutRef<'textarea'> {}
```

`Field` renders the `label`/control/hint stack and wires `aria-invalid`, `aria-describedby` (Requirement 6.7) and `<label htmlFor>` (Requirement 6.9) itself, so a consumer never has to wire ARIA by hand; `Input`/`Textarea`/`SearchField` are the bare controls `Field` wraps.

### Checkbox, RadioGroup, Switch, Chip (Requirement 7)

```ts
interface CheckboxProps extends React.ComponentPropsWithoutRef<'input'> {} // type="checkbox" fixed
interface RadioOption { value: string; label: string; }
interface RadioGroupProps { legend: string; name: string; options: RadioOption[]; value: string; onChange(value: string): void; layout?: 'column' | 'row'; }
interface SwitchProps extends React.ComponentPropsWithoutRef<'input'> { label: string; } // type="checkbox" fixed
interface ChipProps extends Omit<React.ComponentPropsWithoutRef<'button'>, 'type'> { pressed: boolean; icon?: React.ReactNode; }
```

`Chip`'s pressed check mark is the Lucide `check` icon (open item 7; see D-glyph below), not the `::before { content: "✓" }` the preview uses, because neither self-hosted font subset contains U+2713 — confirmed absent from both `latin` and `latin-ext` cmaps during the font glyph inspection above (it is outside both ranges listed). This is the one approved, pre-decided replacement named in open item 7, not a new deviation.

### Tabs (Requirement 8)

```ts
interface TabItem { id: string; label: string; }
interface TabsProps { ariaLabel: string; items: TabItem[]; selectedId: string; onChange(id: string): void; panelIdFor?(id: string): string; }
```

The roving-tabindex/arrow-key logic is extracted into a pure helper so it is unit- and property-testable without a DOM:

```ts
// useTabsKeyboard.ts
export type TabKey = 'ArrowRight' | 'ArrowLeft' | 'Home' | 'End';
export function nextTabIndex(length: number, currentIndex: number, key: TabKey): number {
  if (length <= 0) throw new Error('Tabs: length must be at least 1');
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  if (key === 'ArrowRight') return (currentIndex + 1) % length;
  return (currentIndex - 1 + length) % length; // ArrowLeft
}
```

`Tabs` calls `nextTabIndex` from its `onKeyDown`, moves DOM focus to the resulting tab, and only that tab keeps `tabIndex={0}` (Requirement 8.3).

### Card, Tile, Badge, Notice (Requirement 9)

```ts
type CardVariant = 'static' | 'interactive' | 'paper' | 'accent';
interface CardProps { variant?: CardVariant; selected?: boolean; meta?: React.ReactNode; href?: string; onClick?: () => void; children: React.ReactNode; }
type TileVariant = 'default' | 'accent' | 'inverse';
interface TileProps { label: string; icon?: React.ReactNode; value: React.ReactNode; valueSize?: 'default' | 'lg'; caption?: string; variant?: TileVariant; }
type BadgeVariant = 'default' | 'accent' | 'dot' | 'warning' | 'ok';
interface BadgeProps { variant?: BadgeVariant; children: React.ReactNode; }
type NoticeVariant = 'info' | 'warning' | 'error' | 'success';
interface NoticeProps { variant: NoticeVariant; icon: React.ReactNode; title?: string; children: React.ReactNode; }
```

`Card`'s `meta` prop renders the `.card__meta` row (deviation D1) only when supplied; `Notice`'s `error` variant renders `role="alert"`, the other three `role="status"` (Requirement 9.10); a non-`error`, non-icon-bearing render path does not exist — `icon` is required so Requirement 9.10 ("convey variant through icon and title in addition to colour") cannot be bypassed by a caller.

### Tooltip, Loader (Requirement 10)

```ts
interface TooltipProps { label: string; children: React.ReactNode; } // children = bubble content
interface LoaderProps { label?: string; } // default label: "Loading"
```

`Tooltip` tracks `open` state driven by hover, `focus`/`blur` (via `focusin`/`focusout`, since `:focus-within` alone cannot be queried from JS for the touch-tap case), a click toggle for touch, and a `keydown` Escape handler that closes and calls `.focus()` on the trigger ref (deviation D2). `Loader`'s three dots honour `prefers-reduced-motion` purely through the global rule in `tokens.css` (Requirement 2.8) — the component sets no inline animation value, so it cannot fight the reduced-motion override.

### Layout primitives, NightScope, PageFrame (Requirement 11)

```ts
interface StackProps { size?: 'sm' | 'md' | 'lg' | 'xl'; children: React.ReactNode; }
interface RowProps { between?: boolean; children: React.ReactNode; }
interface GridProps { columns: 2 | 3 | 4; children: React.ReactNode; }
interface NightScopeProps { className?: string; children: React.ReactNode; } // sets data-night + night-panel look
interface PageFrameProps { children: React.ReactNode; } // the 1180px shell
interface MainProps { children: React.ReactNode; }
```

`PageFrame` is the only component that sets `min-height: 100vh` and the 1181px-and-above hairline side borders (Requirement 11.1, 11.2); `AppShell` composes `PageFrame` + `Header` + `Main` + optional `Footer` and nothing else (Requirement 14.3, 14.6).

### BrandMark (Requirement 12)

```ts
interface BrandMarkProps { size?: 'header' | 'footer'; }
```

Renders the ink-base/`primary`-face 34px tile with the `aria-hidden="true"` "Bix mark" placeholder text exactly as `app.js` emits it (`<span>Bix<br/>mark</span>`), beside the "MallWisp" wordmark at the size given. `Header` wraps it in an `<a>`; `Footer` does not (Requirement 12.5, 14.1).

### Header, JourneyProgress (Requirement 13)

```ts
type HeaderVariant = 'light' | 'night';
interface HeaderProps {
  variant: HeaderVariant;
  step: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  brandHref?: string;                          // default '/'
  stepHref?(stepNumber: 1|2|3|4|5|6|7): string | undefined; // undefined => plain text (deviation D3)
  onStartOver?: () => void;                     // Header performs no navigation itself (Requirement 13.11)
}
```

The step-state calculation is a second pure, testable helper:

```ts
// journeyStepState.ts
export type StepState = 'done' | 'current' | 'upcoming';
export function stepStateFor(current: number, position: number): StepState {
  if (position < current) return 'done';
  if (position === current) return 'current';
  return 'upcoming';
}
```

`Header` maps `STEPS` (the fixed seven-label list) through `stepStateFor(step, position)` to render each `<li>`; `done` renders a link only `WHERE stepHref(position)` returns a string (deviation D3), otherwise plain text with the Lucide `check` icon (replacing the preview's `::before { content: "✓" }`, same reasoning as the Chip). Below 901px the full list is replaced by the compact `"Step n of 7 · Name"` label (Requirement 13.8); the Start over button becomes the 44px icon-only form at 560px and below (Requirement 13.10), with the accessible name kept via `aria-label="Start over"` regardless of the visible label.

### Footer, AppShell (Requirement 14)

```ts
interface FooterProps {} // no props: fixed brand + three honesty badges
interface AppShellProps { header: React.ReactElement; footer?: React.ReactElement; children: React.ReactNode; }
```

`App.tsx` becomes:

```tsx
export function App() {
  return (
    <AppShell header={<Header variant="light" step={0} />} footer={<Footer />}>
      <h1 className="...">MallWisp</h1>
    </AppShell>
  );
}
```

keeping the S0a smoke-test contract (title contains "MallWisp", one visible `h1` containing "MallWisp", no console error — Requirement 14.5).

## Data Models

S0b defines no runtime data model. The only structured artefacts are design-time constants and the verification record:

| Artefact | Shape | Owner |
|---|---|---|
| `tokens.css` custom properties | CSS custom property declarations, one-to-one with the Requirement 1/2 tables | This design |
| `STEPS` (Header) | `readonly { label: string }[7]`, fixed, no mall data | `design-system-components.md` section 14A |
| Contrast pairs (unit test fixtures) | `{ name: string; fg: string; bg: string; minRatio: 3 | 4.5 }[]`, literal hex values copied from `design/previews/palette.html`'s own pair list plus the Requirement 13.12 Header pairs | Requirement 19.3 |
| Verification_Report | Markdown table: command, Node version, exit status, notes (same shape as `docs/testing/s0a-verification.md`) | Testing Strategy |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

S0b is overwhelmingly a static component library matched against fixed approved previews (rendering, markup, token values — example-based by nature), so property-based testing applies narrowly, to the two pure helper functions Requirement 19.1 names explicitly. Everything else in Requirement 19 is unit or end-to-end example-based testing (see Testing Strategy).

### Property 1: Tabs keyboard index always wraps in bounds

*For any* tab list length `n` of at least 1 and *any* current index in `[0, n-1]`, `nextTabIndex(n, currentIndex, key)` returns an index in `[0, n-1]`; `ArrowRight` returns `(currentIndex + 1) mod n`; `ArrowLeft` returns `(currentIndex - 1 + n) mod n`; `Home` always returns `0`; `End` always returns `n - 1`.

**Validates: Requirements 8.3, 8.4**

### Property 2: Journey step state is a correct three-way partition

*For any* current step in `[0, 7]` and *any* step position in `[1, 7]`, `stepStateFor(current, position)` returns exactly one of `'done'`, `'current'`, `'upcoming'`; it returns `'done'` if and only if `position < current`, `'current'` if and only if `position === current`, and `'upcoming'` if and only if `position > current`.

**Validates: Requirements 13.4, 13.6**

Both are implemented with `fast-check` (MIT), the same choice Vitest's own ecosystem documents for TypeScript property testing; **this is a new development dependency and needs the owner's approval alongside the rest of this design**, since it was not named in the requirements' dependency list (Requirement 4.5 covers only new *runtime* dependencies explicitly; `fast-check` is dev-only, used solely inside `*.test.ts`, never imported by `src/ui` production code). Each test runs at least 100 cases (per the workflow's property-test configuration rule) and is tagged:

```ts
// Feature: s0b-tokens-shell, Property 1: Tabs keyboard index always wraps in bounds
// Feature: s0b-tokens-shell, Property 2: Journey step state is a correct three-way partition
```

If the owner does not approve `fast-check`, the fallback is an exhaustive unit test over the same bounded input space (`n` from 1 to 8, every `currentIndex`, all four keys; `current` 0 to 7 × `position` 1 to 7 = 56 cases) — the input space is small enough that exhaustive enumeration gives the same guarantee as a property test here, at the cost of a less readable test and no shrinking on failure.

## Error Handling

| Situation | Handling | Requirement |
|---|---|---|
| `icon-only` Button rendered with no `aria-label` and no accessible child | Dev-time `console.error` (not a thrown error, so a broken build doesn't crash the whole shell); unit test asserts the warning path and that the DOM output is still valid | 5.9 |
| `blocked` Button activated by a stray click (e.g. Enter key dispatched programmatically) | The wrapped `onClick` checks `blocked` before calling the caller's handler, every time, not only visually | 5.7 (deviation D4) |
| `Field` given an `error` and no `htmlFor`/id pairing | `Field` generates the id/describedby pairing itself from a single `htmlFor` prop, so this case cannot occur by construction | 6.7, 6.9 |
| `Tooltip` Escape pressed while closed | No-op; the handler only attaches `keydown` while `open` is true | 10.4 |
| `Tabs` called with an empty `items` array | `nextTabIndex` throws synchronously (`length` guard above); `Tabs` itself renders an empty, valid (if pointless) tablist rather than crash, and a unit test documents the `length === 0` case is a caller error | 8.1 to 8.4 |
| Font file request 404s (bad base path in a non-Vite host) | `font-display: swap` means text still renders in the fallback (`system-ui`/`-apple-system`/`sans-serif`); no layout crash | 3.2 |
| `npm install` of `lucide-react`/`@fontsource/*` drops the Linux native lockfile entries | Re-run the S0a check (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu` present in `package-lock.json`) after `npm install`; neither new package ships a native binary, so no change is expected, but the check is not skipped | 4.8 |
| Gallery build mode accidentally reused by the default `build`/`ci:build` script | `vite.config.ts`'s `outDir`/`rollupOptions` branch only on `mode === 'gallery'`; the Verification_Report's `dist/` search (Components "Gallery build") is the independent proof this did not happen | 18.2 |
| CSP test's `netlify.toml` regex fails to find the header (file edited without updating the test) | The regex-extraction throws with a clear message instead of silently testing an empty/undefined CSP (which would make the test vacuously pass) | 19.5 |
| A later sprint needs a wider CSP directive for a new component | Stop and ask the owner before editing `netlify.toml`, per `engineering-practices.md`/S0a's own rule; S0b changes no CSP directive | 17.6 |
| Implementation step needs an out-of-scope item (router, Zustand, confirm dialog, action sheet, radio card, steps list, sticky action bar, store sticker, Bix art) | Stop and ask the owner | 21.2 |

## Testing Strategy

| Level | What | Where | Runs in |
|---|---|---|---|
| Property (Vitest + `fast-check`, pending approval) | `nextTabIndex`, `stepStateFor` | `useTabsKeyboard.test.ts`, `journeyStepState.test.ts` | `npm test`, `ci:build` |
| Unit (Vitest, Node env, `react-dom/server`) | Every component's rendered element, class hooks, `aria-*`, labels, variant props (Requirement 19.1); token-value assertions (19.2); contrast-ratio assertions over literal hex pairs (19.3) | One `*.test.tsx`/`*.test.ts` per component/helper | `npm test`, `ci:build` |
| End to end (Playwright, `mobile` + `desktop`, against the Gallery build) | Page_Frame width/side colour at 1440px; Header light/night; Journey_Progress swap at 900/901px; Start over button at 560/561px; keyboard operation of Tabs/Tooltip/Checkbox/RadioGroup/Switch/Chip; focus-ring computed style; press offsets at rest/hover/active; reduced motion; no cross-origin request; CSP applied from `netlify.toml` with zero violations (Requirement 19.4 to 19.6) | `e2e/shell.spec.ts`, `e2e/gallery.spec.ts`, `e2e/csp.spec.ts`, plus S0a's unchanged `e2e/smoke.spec.ts` | `npm run test:e2e`, local only |
| Configuration checks | `design/` search (re-run, wider file set); Gallery excluded from `dist/`; `dist/index.html` inline check (unchanged from S0a); lockfile Linux entries; bundle size | Verification run | validation task |

**Contrast pairs asserted (Requirement 19.3, values copied from `design/previews/palette.html`'s own calculator and re-verified independently for this design):**

| Pair | Ratio | Needs | Result |
|---|---|---|---|
| `night-text` / `night` | 15.61:1 | 4.5:1 | Pass |
| `night-text-muted` / `night` | 10.02:1 | 4.5:1 | Pass |
| `ink` / `primary` (button face text) | 8.67:1 | 4.5:1 | Pass |
| `primary` / `night` (night current-step pill text, Requirement 13.12 "8.7:1") | 8.02:1 (pill fill vs. bar, confirmed close to the decision-record figure; the decision record's exact numbers are re-derived, not retyped, at implementation time) | 3:1 (UI) | Pass |
| `bix-violet` / `canvas` (light focus ring) | 7.96:1 | 3:1 | Pass |
| `night-line` / `night` (press outline on midnight) | 4.56:1 | 3:1 | Pass |
| `primary` / `night` (focus ring on midnight) | 8.02:1 | 3:1 | Pass |
| `error` / `canvas` | 5.44:1 | 4.5:1 | Pass |
| `ink` / `accent` | 9.27:1 | 4.5:1 | Pass |

No pair in the approved palette fails its requirement; the one deliberately-failing row shown on `palette.html` itself ("Old idea: lilac focus on white", 2.18:1) is a documented rejected alternative, not a token the design ships, and is not asserted as a pass.

### Bundle budget (Requirement 17.7)

Measured the same way S0a measured its own bundle: read the gzip sizes `vite build` prints for the default (non-gallery) build. S0b's own JavaScript is comparable in weight to: React + ReactDOM (already in the S0a baseline, about 68.6 KB gzip observed in `docs/testing/s0a-verification.md`), plus roughly a dozen Lucide per-icon modules (each a few hundred bytes to low single-digit KB gzip; the deep `lucide-react/icons/*` import path keeps this additive, not whole-package), plus the component code itself (no external UI library, no CSS-in-JS runtime). The design does not pre-claim a final number; the Verification_Report records the measured JS and CSS gzip sizes from `npm run build`'s own output and compares them to the 200 KB budget, consistent with Requirement 17.7's own wording ("THE Verification_Report SHALL record the measured ... sizes").

### Verification approach

Extends S0a's ordered list (`node --version` first, Node 24 only):

1. `node --version` (stop if not major 24).
2. `npm ci` (now installing `lucide-react`, `@fontsource/inter`, `@fontsource/space-grotesk`, and, WHERE approved, `fast-check`).
3. `npm run ci:build` (typecheck, lint, `vitest run` including the property tests, `validate:data` stub, `vite build`).
4. `design/` search over the widened file set (Architecture, "`design/` boundary re-check").
5. `dist/` search for `gallery` (expect none); `dist/index.html` inline check (unchanged from S0a).
6. Lockfile Linux-entry check (unchanged check, re-run after the new installs).
7. `npm run build:gallery` then `npm run test:e2e` (both Chromium projects): shell/Header/Footer/Page_Frame assertions, component keyboard behaviour against the Gallery, `e2e/csp.spec.ts`.
8. Record every component's compared preview file, the two viewport widths (390px, 1280px), and the measured computed-style values (face offset, border width, radius, minimum height, font family/weight/size, colour values) per Requirement 16.2 — a table in `docs/testing/s0b-verification.md`, one row group per component.
9. Write `docs/testing/s0b-verification.md`; tick I-02b only if every step above ran and passed.

A command not run is reported as not run, never as passed (Requirement 22.5, 22.6).

## Requirements Traceability

| Requirement | Design section |
|---|---|
| 1 Colour tokens | Architecture (token strategy); Dependency research (attribution comment) |
| 2 Scale tokens, base styles, reduced motion | Architecture (token strategy); Error Handling (Loader) |
| 3 Self-hosted fonts | Dependency research (font packaging, glyph coverage) |
| 4 Icons and dependencies | Dependency research (icon import style); Correctness Properties (`fast-check` approval) |
| 5 Button | Components (Button); Deviations D4, D6, D7 |
| 6 Field, Input, SearchField, Textarea | Components (Field...); Deviations D5 |
| 7 Checkbox, RadioGroup, Switch, Chip | Components (Checkbox...); open item 7 (check glyph) |
| 8 Tabs | Components (Tabs); Correctness Properties (Property 1); Deviation D6 |
| 9 Card, Tile, Badge, Notice | Components (Card...); Deviation D1 |
| 10 Tooltip, Loader | Components (Tooltip, Loader); Deviation D2; Deviation D6 |
| 11 Layout primitives, NightScope, Page_Frame | Architecture (repo layout); Components (layout) |
| 12 Brand_Mark | Components (BrandMark) |
| 13 Header, Journey_Progress | Components (Header); Correctness Properties (Property 2); Deviation D3 |
| 14 Footer, App_Shell | Components (Footer, AppShell) |
| 15 Accessibility, states, motion | Deviations D4, D5, D6; Error Handling; Testing Strategy (contrast pairs) |
| 16 Fidelity to previews | Deviations table (whole section); Testing Strategy (verification approach step 8) |
| 17 Build, CSP, `design/` boundary | Architecture (`design/` re-check, CSP handling); Dependency research (font packaging, no `data:` URIs); Testing Strategy (bundle budget) |
| 18 Component Gallery | Architecture (Gallery build) |
| 19 Automated tests | Testing Strategy; Correctness Properties |
| 20 Documentation and roadmap | (implementation task; Decision record outline below) |
| 21 Scope boundary | Error Handling (last row); Architecture (repo layout, Gallery) |
| 22 Verification and honest reporting | Testing Strategy (verification approach) |

## Decision record `docs/decisions/0011-*.md` (outline, Requirement 20.5)

Following the format of `0010-split-i-02-into-sub-entries.md`:

- **Title:** `0011 - S0b token, font, icon and Gallery packaging choices`.
- **Status:** Accepted (owner), set once the owner confirms this design.
- **Context:** Requirements 3, 4 and 18 left the exact font-packaging mechanism, icon-import style and Gallery build mechanism to the design, with defaults named in open items 1 and 3.
- **Decision:** `@fontsource/inter`/`@fontsource/space-grotesk` 5.3.0 (OFL-1.1), hand-written `@font-face` rules restricted to the `latin`+`latin-ext` subsets and `woff2` only (no `.woff`); `lucide-react` 1.84.0 (ISC) imported through its `./icons/*` deep subpath, never the root barrel; the Gallery as a second Vite HTML entry built only under `vite build --mode gallery`, consumed only by Playwright's `webServer`; `fast-check` (MIT, dev-only) for the two pure-helper property tests.
- **Reasoning and trade-offs:** each choice ships the approved look with the smallest byte cost and the least ambiguity about what a bundler will or won't tree-shake; recorded in Components/Dependency research above.
- **Consequences:** `docs/setup/getting-started.md` gains a dependency table entry for each (Requirement 3.6, 4.7); the steering alias note for `--accent`/`--primary` (open item 5) is raised as a separate proposal to `design-system.md`, not edited here.
- **Updated:** `docs/roadmap.md` (I-02b), `docs/kiro-setup-overview.txt`, `docs/setup/getting-started.md`.

## Open decisions for the owner

All items that requirements.md left open (R1 to R8, open items 1 to 12) are already resolved by the approved requirements, so none are re-opened here. Two implementation-level choices surfaced only during this design and were not named in any open item; they are recommended defaults, consistent with how S0a's D1–D12 were presented, and should be confirmed alongside this design's approval rather than assumed silently:

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| E1 | New dev dependency `fast-check` for the two pure-helper correctness properties | **Add it** (MIT, dev-only, never imported by `src/`) | Skip property testing for these two helpers and use an exhaustive 56/32-case unit enumeration instead (no new dependency, same guarantee for this bounded input space, less readable on failure) |
| E2 | Deviation D3 (Journey_Progress completed steps render as plain text, not links, until S0c wires destinations) | **Accept as a temporary, reported deviation** (table above), closed by S0c | Have S0b hard-code the seven static preview `.html` filenames as placeholder `stepHref` values so the Gallery/shell visually match the preview's links today — rejected: it would make the shell link to files that do not exist in the deployed app (`design/previews/*.html` is never shipped), which is worse than plain text |

Everything else in this design (font/icon/Gallery mechanics, the deviations table, the component API sketches) follows directly from the already-approved requirements and previews and needs no further owner decision before implementation.
