Roadmap: I-02b
Mode: Initial

# Requirements Document

## Introduction

This spec covers sprint S0b, roadmap sub-entry I-02b ("Tokens, fonts, shared UI and app shell"), the second of three sub-entries of roadmap task I-02 (decision 0010). I-02a (S0a, scaffold and tooling) is verified (`docs/testing/s0a-verification.md`). S0b rebuilds the approved, locked design (decisions 0007 and 0009) as the foundation every later screen uses: design tokens, self-hosted fonts, a Lucide icon approach, shared UI components, the locked 1180px page frame and the app shell. The result is a verified shell with no product content.

| Sub-entry | Sprint | Spec folder | Content | Depends on | Status |
|---|---|---|---|---|---|
| I-02a | S0a | `s0a-scaffold-tooling` | Scaffold, tooling, quality gate | I-01 | Verified, out of scope |
| I-02b | S0b | `s0b-tokens-shell` | Tokens, fonts, shared UI components, app shell | I-02a | This spec |
| I-02c | S0c | `s0c-router-journey` | React Router, route guards, journey state machine, persistence, Start over dialog | I-02b | Later spec, out of scope |

The `Roadmap:` header of this spec lists only I-02b, so the `update-task-checkbox` hook ticks I-02b and nothing else. The parent I-02 and I-02c are not ticked by this spec.

Because S0c owns routing, the shell works without a router. The journey progress indicator and the Start over button are presentational and receive their data and callbacks through props. The Start over confirmation dialog belongs to S0c.

### Objective

Provide one tested, faithful implementation of the approved visual language in `src/ui/`, so that every later screen sprint composes existing components instead of re-creating styles, and so that the real website looks and behaves like the approved previews at 390px and 1280px.

### User problem

The application is a plain placeholder page. Every screen sprint from I-07 onward needs tokens, fonts, icons, buttons, inputs, cards, a header with a journey progress indicator and a footer with honesty labels. Without a shared, verified foundation each sprint would copy styles from `design/previews/`, drift from the locked design and repeat accessibility work.

### User flow (developer flow and shopper-visible result)

1. A developer runs `npm ci`, then `npm run dev` and opens the root page. The page shows the white app header, one placeholder `h1`, and the footer with honesty labels, inside the 1180px page frame.
2. A developer composes screens from `src/ui/` components; no screen sprint writes raw colour, spacing or font values.
3. WHERE the owner approves the component gallery, a developer opens it in the dev server, and the end-to-end suite opens it in the real build, to review every shared component and its states.
4. A developer runs `npm run ci:build` and `npm run test:e2e` to check the work on Node 24.

### UI/UX requirements

Fidelity target: the approved previews named in Requirement 16 (decision 0007). The design is locked (decision 0009), so S0b creates no design alternatives and changes no approved colour value. Preview-only artefacts are not rebuilt: the preview toolbar (State and Design option switchers), the labelled wireframe placeholders (`.wf`) and the `body[data-shell]` and `data-*` switching helpers in `design/previews/assets/app.js`.

### Data requirements

No mall data, catalogue, graph or fixtures. The shell and components receive plain props. The journey step labels (Describe, Review, Discover, Start point, Route, Navigate, Done) and the three honesty labels are fixed UI text defined in `design-system-components.md` section 14A and `product.md`, not mall data.

### AI responsibilities

None. No AI adapter, prompt, handler or Netlify Function.

### Dependencies

- I-02a verified (Vite 8, React 19, TypeScript strict, ESLint, Vitest 5 in a Node environment, Playwright with the `mobile` 390 x 844 and `desktop` 1280 x 800 Chromium projects, `ci:build`, Node 24).
- Locked design: `design/previews/` (`components.html`, `palette.html`, `assets/mallwisp.css`, `assets/app.js`, screen previews), `design/wireframes/` (`layout-frame.html`, `screen-inventory.md`), decisions 0003 to 0009.
- Steering: `design-system.md`, `design-system-components.md`, `design-system-screens.md`, `engineering-practices.md` sections 1, 5, 7 and 8, `engineering-standards.md`, `bix.md` (brand mark), `deployment.md` (CSP), `documentation-governance.md`.
- Node 24 is required for all verification. The first verification command is `node --version`.
- New packages (each needs the owner approval recorded in Requirement 4): `lucide-react` (ISC, approved in steering as the icon library) and the self-hosted font packaging chosen under open item 3.

### Out of scope

React Router, route guards, the journey state machine, Zustand, persistence and the Start over confirmation dialog (S0c, `s0c-router-journey`); real Bix art, Bix cutouts and the `bix:cutout` pipeline (I-14); any real screen (Screens 1 to 5 and 7 to 12) and any screen-specific component; the confirm dialog and action sheet components; the Bix placeholder, speech bubble, store sticker, steps list, radio card and sticky action bar components (first built by the sprint that first uses them, see open item 6); map tokens and the 3D map (I-05); Final Mode polish, rich motion, costume characters, store sticker art and product imagery (F-01 to F-04); datasets, server handlers, AI code and Netlify Functions; `LICENSE` and `README.md` (deferred, as in S0a); any deploy or push; any change to `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` or `.kiro/hooks/`.

## Glossary

- **Shared_UI_Library**: The React components, CSS Modules and tokens under `src/ui/` created by this spec.
- **Token_Stylesheet**: The global CSS under `src/ui/` that defines the design tokens as CSS custom properties and the base styles.
- **Approved_Previews**: The files in `design/previews/` and `design/wireframes/` named in Requirement 16, which are the visual target (decision 0007).
- **Press_Motif**: The pressable-surface pattern of `design-system.md` section 3: a dark base layer with a face offset upward by 4px at rest, 6px on hover and 0 when pressed, a 2px ink border and a 12px radius.
- **Night_Scope**: A themed region of the page (the night treatment) in which the night token overrides apply: `--surface-page`, `--text-primary`, `--text-secondary`, `--border-quiet`, `--focus-ring` and `--press-base`.
- **Header**: The app header bar of `design-system-components.md` section 14A, built as one component with a light variant and a night variant.
- **Journey_Progress**: The seven-step progress indicator inside the Header.
- **Brand_Mark**: The square press tile beside the "MallWisp" wordmark.
- **Footer**: The app footer with the brand and the three honesty labels.
- **Page_Frame**: The locked centred column with a maximum width of 1180px (decision 0003).
- **App_Shell**: The composition of Page_Frame, Header, main region and Footer.
- **Placeholder_Page**: The root page rendered inside the App_Shell: one `h1` containing "MallWisp", with no product content.
- **Gallery**: The approved non-user-facing page that renders every shared component and its states (open item 1).
- **Lucide_Package**: The npm package `lucide-react`.
- **Font_Files**: The self-hosted woff2 files for Space Grotesk (500, 600, 700) and Inter (400, 500, 600).
- **CSP_Policy**: The Content-Security-Policy value defined in `netlify.toml`.
- **Reduced_Motion_Mode**: The browser state in which `prefers-reduced-motion: reduce` matches.
- **Verification_Report**: The written result of the sprint validation task, listing every command run, its exit status and the Node version used.
- **Locked_Stack**: The technology list in `engineering-standards.md` section 1.
- **Setup_Docs**: The documentation under `docs/setup/` that describes prerequisites, install, scripts, dependencies, layout and test commands.

## Requirements

### Requirement 1: Colour tokens and semantic aliases

**User Story:** As a developer, I want every approved colour as a named CSS custom property, so that components and screens never use raw hex values.

The approved values are those in `design/previews/assets/mallwisp.css` `:root` and `design/previews/palette.html`, and in `design-system.md` section 4. They are:

| Group | Tokens and values |
|---|---|
| Neutrals | `canvas` #FFFFFF, `paper` #FAF7F2, `ink` #111111, `mute` #5A5A5A, `hairline` #EBE6DD |
| MallWisp | `primary` #B7A4F5, `primary-soft` #E6DEFF, `bix-violet` #5F4679, `accent` #FF9F4A, `route` #2FD6E6, `cream` #F3DDB0, `error` #C0392B, `success` #2E7D5B |
| Night | `night` #1B1533, `night-raised` #2B1F47, `night-base` #0B0816, `night-line` #8C7AAA, `night-text` #F4F0FF, `night-text-muted` #C9BEEA |
| Store categories | `cat-fashion` #E8A0BF, `cat-footwear` #7FB3E6, `cat-beauty` #F4B183, `cat-electronics` #8E9BEF, `cat-home` #E6C86E, `cat-food` #F08A6C, `cat-entertainment` #B99AF0, `cat-services` #9ED2C6 |
| Other values used by the in-scope components in the previews | #CFC6B8 (the soft border, named `--border-soft` as recorded in `screen-inventory.md` section 7), #3A2E5C (hairline on night), #FBE3E0, #FFE9D4, #DDF2E7, #FFF1E3, #E3F4EA (error, warning and success tints) |

#### Acceptance Criteria

1. THE Token_Stylesheet SHALL define each colour in the table above as a CSS custom property whose value equals the approved value exactly.
2. THE Token_Stylesheet SHALL define the semantic aliases `--surface-page`, `--surface-face`, `--surface-tint`, `--text-primary`, `--text-secondary`, `--border-strong`, `--border-quiet`, `--focus-ring` and `--press-base` with the values given in `mallwisp.css`, and `--text-on-primary` with the value of `ink`.
3. THE Token_Stylesheet SHALL define the light-surface `--focus-ring` as `bix-violet`.
4. WHILE an element is inside a Night_Scope, THE Token_Stylesheet SHALL resolve `--surface-page` to `night`, `--text-primary` to `night-text`, `--text-secondary` to `night-text-muted`, `--border-quiet` to #3A2E5C, `--focus-ring` to `primary` and `--press-base` to `night-base`.
5. THE Token_Stylesheet SHALL contain no colour value that is absent from the table above.
6. THE Token_Stylesheet SHALL begin with a comment that credits Plinth by Uiverse as the structural source and names `design/previews/assets/mallwisp.css` as the copied source, without referencing the file by an import, link or URL.
7. THE Token_Stylesheet SHALL define the map colour tokens only when the 3D map sprint (I-05) needs them, so S0b defines none of `map-*`.

### Requirement 2: Scale tokens and base styles

**User Story:** As a developer, I want spacing, shape, type, press and motion tokens and the base page styles in one place, so that components share one scale.

#### Acceptance Criteria

1. THE Token_Stylesheet SHALL define the spacing tokens 2xs 0.25rem, xs 0.5rem, sm 0.75rem, md 1rem, lg 1.5rem, xl 2rem, 2xl 3rem and 3xl 4.5rem.
2. THE Token_Stylesheet SHALL define the radii sm 6px, md 12px, lg 18px and full 999px, the border widths 2px (strong), 1px (hairline) and 3px (focus), and the press offsets 4px (rest), 6px (hover) and 0 (active).
3. THE Token_Stylesheet SHALL define the easing `cubic-bezier(0.2, 0.7, 0.2, 1)`, the press duration 120ms and the colour duration 180ms.
4. THE Token_Stylesheet SHALL define the layout maximum width 1180px and the gutter 1.5rem, and SHALL change the gutter to 1rem at viewport widths of 560px and below.
5. THE Token_Stylesheet SHALL define the font tokens `--font-display` (Space Grotesk first, then `system-ui`, `sans-serif`) and `--font-body` (Inter first, then `system-ui`, `-apple-system`, `Segoe UI`, `sans-serif`).
6. THE Token_Stylesheet SHALL set the document body to the `canvas` background, the `text-primary` colour, `--font-body`, 1rem size and 1.55 line height, and SHALL apply `box-sizing: border-box` to all elements.
7. THE Shared_UI_Library SHALL provide the typographic styles display, h1, h2, title, lede, body-sm and eyebrow with the sizes, weights, tracking and line heights of `design-system.md` section 6 and `mallwisp.css`, with display text in Space Grotesk and body text in Inter.
8. WHILE Reduced_Motion_Mode is active, THE Token_Stylesheet SHALL reduce every transition duration and animation duration to 1ms and SHALL limit each animation to one iteration.
9. THE Token_Stylesheet SHALL provide a visually hidden utility whose content stays available to assistive technology.

### Requirement 3: Self-hosted fonts

**User Story:** As a shopper, I want the interface fonts to load from the same site, so that the page looks as designed without third-party requests.

#### Acceptance Criteria

1. THE Font_Files SHALL provide Space Grotesk at weights 500, 600 and 700 and Inter at weights 400, 500 and 600, and no other family or weight.
2. THE built application SHALL serve every font as a woff2 file from the same origin, with `font-display: swap` in each `@font-face` rule.
3. WHEN the built application loads the Placeholder_Page, THE browser SHALL make no request to `fonts.googleapis.com`, `fonts.gstatic.com` or any other origin.
4. THE Font_Files SHALL include the glyphs needed for the rupee sign (U+20B9), the middle dot (U+00B7) and the Latin punctuation used in `product.md` and `engineering-practices.md` section 5, or the design SHALL record the font that renders each missing glyph.
5. THE built CSS SHALL reference every font file by a same-origin URL and SHALL NOT embed any font as a `data:` URI, because the CSP_Policy `font-src 'self'` blocks `data:` fonts.
6. THE Setup_Docs SHALL record, for each font family, its source, its licence (SIL Open Font License 1.1) and the licence text or a link to the licence text shipped with the files.

### Requirement 4: Icons and new dependencies

**User Story:** As the project owner, I want one icon library and no unapproved packages, so that the icon style stays consistent and the dependency list stays small.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL render icons only from the Lucide_Package, imported as named per-icon imports so that unused icons are excluded from the build.
2. THE Shared_UI_Library SHALL render every Lucide icon with a 2px stroke, a size of 1.1em (1.05em inside buttons) and `currentColor`, and SHALL mark decorative icons `aria-hidden="true"`.
3. WHERE an icon carries meaning that no adjacent text carries, THE Shared_UI_Library SHALL give the icon an accessible name.
4. THE `package.json` file SHALL list `lucide-react` (licence ISC, peer dependency React 19 satisfied) and the font packaging approved under open item 3, and no other new runtime dependency.
5. THE `package.json` file SHALL list no new development dependency unless the owner approved it under open item 2 or open item 8.
6. THE `package.json` file SHALL exclude CSS preprocessors, CSS-in-JS libraries, Tailwind, headless or component libraries (such as Radix UI), React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp` and any background-removal library.
7. THE Setup_Docs SHALL record each new dependency, its version, its purpose and the licence read from its installed `package.json`, and SHALL state that Lucide is the approved icon library of `design-system.md` section 8.
8. WHEN `npm ci` is run on Node 24 after the dependencies are added, THE `package-lock.json` file SHALL still contain the Linux x64 native entries that S0a verified (`@rolldown/binding-linux-x64-gnu` and `lightningcss-linux-x64-gnu`).

### Requirement 5: Button

**User Story:** As a shopper, I want buttons that look pressable and show clearly which action is primary, so that I know what to tap next.

Preview source: `components.html` "Buttons" and "Buttons on midnight" with `mallwisp.css` `.btn`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide a Button that renders a native `button` element with a base layer and a face that follow the Press_Motif.
2. THE Button SHALL offer the variants primary (face `primary`), secondary (face `paper`, the default) and ghost (face `canvas`, no press offset, hover `paper`, active `primary-soft`).
3. THE Button SHALL offer the sizes small (0.875rem text, 40px minimum face height), default (1.0625rem text, 44px minimum face height) and large (1.125rem text), a block (full width) option, an icon-only 44px square option and a selected state (face `primary-soft`).
4. THE Button face SHALL have a 2px `ink` border, a 12px radius, Inter 600 text, and an optional leading or trailing icon with an 8px gap.
5. WHEN a pointer hovers over an enabled Button, THE Button SHALL move the face to the hover offset, and WHEN the Button is pressed, THE Button SHALL move the face to the active offset.
6. WHEN the Button receives keyboard focus through keyboard navigation, THE Button SHALL show a 3px outline in `--focus-ring` at a 3px offset.
7. WHILE a Button is disabled, THE Button SHALL show 55% opacity and the `not-allowed` cursor, SHALL keep the face at the rest offset and SHALL ignore activation.
8. WHILE a Button is inside a Night_Scope, THE Button SHALL show a 2px `night-line` ring around the base layer, except the ghost variant, which SHALL show no ring.
9. WHERE a Button is icon-only, THE Button SHALL require an accessible name.
10. THE Shared_UI_Library SHALL exclude a danger variant, because no approved screen preview uses one.

### Requirement 6: Field, input, search field and textarea

**User Story:** As a shopper, I want clear labelled fields with visible focus and plain error messages, so that I can type my list and my location without confusion.

Preview source: `components.html` "Inputs" with `mallwisp.css` `.field`, `.input`, `.textarea`, `.shell-field`, `.kbd`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide a Field wrapper with a visible label (14px, weight 600) above the control and an optional hint (12px, `text-secondary`) below it, separated by an 8px gap.
2. THE Shared_UI_Library SHALL provide an Input, a Search field and a Textarea with a `canvas` background, a 2px `ink` border, a 12px radius, 16px Inter text and a `mute` placeholder.
3. WHEN a pointer hovers over an enabled input control, THE control SHALL change its background to `paper`.
4. WHEN an input control or the shell of a Search field has focus, THE control SHALL show a 3px outer ring in `--focus-ring` with no soft glow.
5. THE Search field SHALL show a leading search icon and SHALL accept an optional trailing keyboard-hint chip.
6. THE Textarea SHALL have a minimum height of 7.5em and SHALL allow vertical resizing.
7. IF a control is invalid, THEN THE Field SHALL set `aria-invalid="true"` on the control, SHALL show the error message in `error` colour with a warning icon in the hint slot, and SHALL link the message to the control through `aria-describedby`.
8. WHILE an input control is disabled, THE control SHALL show 60% opacity on a `paper` background and the `not-allowed` cursor.
9. THE Field SHALL associate each label with its control so that activating the label focuses the control.

### Requirement 7: Checkbox, radio group, switch and chip

**User Story:** As a shopper, I want selection controls that show their state with more than colour, so that I can tell what is chosen.

Preview source: `components.html` "Selection controls" and the chip rows, with `mallwisp.css` `.check`, `.radio`, `.radio-group`, `.switch`, `.chip`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide a Checkbox, a Radio group and a Switch that each keep a visually hidden native input for keyboard and assistive-technology use.
2. THE Checkbox SHALL draw a 22px box with a 6px radius and the Press_Motif, SHALL fill the face with `primary` and draw an ink check mark when checked, and SHALL scale the check mark in over 180ms.
3. THE Radio group SHALL render a fieldset with an uppercase 12px legend, SHALL draw each option as a 22px disc with the Press_Motif, SHALL fill the checked disc with `primary` and an 8px ink dot, and SHALL support a column layout and a row layout.
4. THE Switch SHALL draw a 58px by 32px track with a 2px `ink` border and a 22px thumb that follows the Press_Motif, SHALL fill the checked track with `primary-soft` and the checked thumb with `primary`, and SHALL slide the thumb over 200ms.
5. THE Shared_UI_Library SHALL provide a toggle Chip that exposes its state through `aria-pressed`, SHALL show a check icon when pressed, and SHALL have a minimum height of 36px.
6. WHEN a native input of the Checkbox, Radio group or Switch receives keyboard focus through keyboard navigation, THE control SHALL show the 3px `--focus-ring` outline at a 3px offset on its visible box.
7. THE Checkbox, Radio option and Switch SHALL each have a tap target of at least 44px in height.
8. WHILE a Switch is inside a Night_Scope, THE Switch SHALL use the `night-raised` track and the `night-line` border.
9. WHILE a Chip is inside a Night_Scope, THE Chip SHALL use the `night-raised` face, `night-text` text and `night-line` border, and the pressed Chip SHALL use the `paper` face with ink text and an ink border.
10. THE Shared_UI_Library SHALL exclude the radio card, which is first used by the location and route screens.

### Requirement 8: Tabs

**User Story:** As a shopper, I want a segmented control that works with the keyboard, so that I can switch between floors, items and views.

Preview source: `components.html` "Tabs" with `mallwisp.css` `.tabs`, `.tab`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide Tabs with an `ink` frame (4px padding, 4px gaps, 12px radius), inactive tabs in `paper` text, and a selected tab drawn as a `paper` pill with a 2px `ink` border lifted by 3px.
2. THE Tabs SHALL expose `role="tablist"`, `role="tab"` with `aria-selected`, and a way to link each tab to a `role="tabpanel"` through `aria-controls` and `aria-labelledby`.
3. WHEN the user presses the right arrow or left arrow key on a focused tab, THE Tabs SHALL move focus to the next or previous tab and wrap at the ends, and SHALL expose only the selected tab in the tab order.
4. WHEN the user presses the Home or End key on a focused tab, THE Tabs SHALL move focus to the first or last tab.
5. WHEN the user activates a tab, THE Tabs SHALL set that tab as the only selected tab and SHALL notify the owner component through a callback.
6. WHILE Tabs are inside a Night_Scope, THE Tabs SHALL use the `night-base` frame with a 2px `night-line` ring.
7. WHEN a tab receives keyboard focus through keyboard navigation, THE tab SHALL show a 3px `primary` outline at a 2px offset.
8. WHERE the Tabs overflow their container, THE Tabs SHALL scroll horizontally.

### Requirement 9: Card, press tile, badge and notice

**User Story:** As a developer, I want the surface components of the design as shared components, so that screens show content in consistent containers.

Preview source: `components.html` "Cards", "Press tiles", "Badges" and "Notices", with `mallwisp.css` `.card`, `.tile`, `.badge`, `.notice`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide a Card with a base layer and a face (1.5rem padding, 2px `ink` border, 12px radius, 1rem gap) that follows the Press_Motif at the rest offset, and SHALL offer the variants static, interactive, paper (face `paper`) and accent (face `primary-soft`).
2. THE Card SHALL offer a selected state that fills the face with `primary-soft` and keeps the `ink` outline, and SHALL expose the selected state programmatically.
3. THE Card SHALL offer an optional meta row with a hairline top divider.
4. WHEN a pointer hovers over an interactive Card, THE Card SHALL move the face to the hover offset, and WHEN the Card is pressed, THE Card SHALL move the face to the active offset.
5. THE interactive Card SHALL be the only press surface in its subtree and SHALL provide one focusable element that activates with the keyboard.
6. THE Shared_UI_Library SHALL provide a Press tile with a small uppercase label, an optional outlined icon chip (1.85rem, 6px radius), a display value (Space Grotesk 700, 2rem by default, with a size option for the welcome tiles), an optional caption, a 10rem minimum width, and the variants default (face `paper`), accent (face `primary-soft`) and inverse (face `primary`).
7. THE Shared_UI_Library SHALL provide a Badge (pill, 12px weight 600) with the variants default, accent (`primary-soft`), dot (leading `bix-violet` dot), warning (#FFE9D4) and ok (#DDF2E7).
8. WHILE a Badge or a Card is inside a Night_Scope, THE component SHALL use the `night-raised` or `night` face, `night-text` text and `night-line` border defined in `mallwisp.css`.
9. THE Shared_UI_Library SHALL provide a Notice with the variants info, warning, error and success, each with an icon, an optional title and a message, each drawn with a 2px `ink` border (the error variant with an `error` border) and the tint of Requirement 1.
10. THE Notice SHALL convey its variant through its icon and title text in addition to its colour, and THE error Notice SHALL use `role="alert"` while the other variants use `role="status"`.

### Requirement 10: Tooltip and loader

**User Story:** As a shopper, I want short explanations and a clear waiting indicator that work on touch screens and with the keyboard.

Preview source: `components.html` "Tooltip and loader", with `mallwisp.css` `.tip`, `.loader`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide a Tooltip with a pill trigger button (info icon and short label, 32px minimum height) and a bubble with the Press_Motif (maximum width 240px, 13px text) that has `role="tooltip"` and is referenced by the trigger through `aria-describedby`.
2. WHEN the trigger is hovered or receives focus, THE Tooltip SHALL show the bubble with a 180ms fade and a 6px translate.
3. WHEN the user taps the trigger on a touch device, THE Tooltip SHALL show the bubble, and WHEN the user taps the trigger again or taps outside the Tooltip, THE Tooltip SHALL hide the bubble.
4. WHEN the user presses the Escape key while the bubble is shown, THE Tooltip SHALL hide the bubble and keep focus on the trigger.
5. THE Shared_UI_Library SHALL provide a Loader of three 18px dots that follow the Press_Motif, with the first dot in `primary`, a 1.05s loop and an 180ms stagger, exposed as `role="status"` with an accessible label.
6. WHILE Reduced_Motion_Mode is active, THE Loader SHALL show a static state and SHALL run no looping animation.

### Requirement 11: Layout primitives, themed panel and page frame

**User Story:** As a developer, I want the layout primitives and the locked page frame as components, so that every screen has the same column, spacing and themed areas.

Preview source: `layout-frame.html`, `mallwisp.css` `.shell`, `.gutter`, `.main`, `.stack`, `.row`, `.grid`, `.divider`, `.eyebrow`, `.hl`, `.night-panel`.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL provide a Page_Frame that renders a centred column with a maximum width of 1180px, a minimum height equal to the viewport height, a flex column layout and a `canvas` background.
2. WHEN the viewport is wider than 1180px, THE Page_Frame SHALL show a plain `canvas` (white) area on both sides and a 1px `hairline` border on both column edges.
3. THE Page_Frame SHALL keep the Header, main region and Footer inside the 1180px column.
4. THE Shared_UI_Library SHALL provide a gutter container (horizontal padding of the gutter token), vertical Stack primitives (small, medium, large, extra large), a wrapping Row, a Grid with 2, 3 and 4 column variants, a Divider (1px `border-quiet`), an Eyebrow (plain and chip variants of three words or fewer) and a Highlight for a key headline phrase (`primary-soft` background, `primary` on a Night_Scope).
5. THE Grid SHALL use one column up to 560px, two columns from 561px, three columns from 821px for the 3-column and 4-column variants, and four columns from 1101px for the 4-column variant.
6. THE Shared_UI_Library SHALL provide a Night_Scope container for midnight panels with a 2px `night-line` border, 16px radius (12px at 560px and below), 2rem padding (1.5rem at 560px and below) and the Night_Scope token overrides of Requirement 1.
7. THE Shared_UI_Library SHALL provide a main region with a flex growth factor of 1, vertical padding of `xl` above and `2xl` below, and a `lg` gap between children.

### Requirement 12: Brand mark

**User Story:** As a shopper, I want the MallWisp brand to appear in the header and footer, so that I recognise the product.

Preview source: `app.js` header and footer markup, `mallwisp.css` `.brand`, `.brand__mark`, `.brand__word`. No separate brand-mark asset exists in `design/previews/` or `design/wireframes/`; the approved preview draws a labelled placeholder tile, and the Bix-face art arrives after I-14.

#### Acceptance Criteria

1. THE Brand_Mark SHALL render a 34px square press tile with an 8px radius, an `ink` base, a `primary` face with a 2px `ink` border lifted by 3px, beside a "MallWisp" wordmark in Space Grotesk 700 (1.25rem in the Header, 1rem in the Footer, 1.0625rem in the Header at 560px and below).
2. WHILE no Bix-face art is approved under I-14, THE Brand_Mark SHALL render the labelled placeholder text of the approved preview ("Bix mark") inside the tile, marked `aria-hidden="true"`, and SHALL NOT draw a Bix face from code shapes or CSS shapes.
3. WHEN the owner approves Bix-face art in a later sprint, THE Brand_Mark SHALL allow the placeholder to be replaced by an image without changing the tile, the wordmark or any consumer.
4. WHILE the Brand_Mark is inside a night Header, THE Brand_Mark SHALL show a 2px `night-line` ring around the base layer.
5. THE Header brand SHALL be a link with the accessible name "MallWisp home" and a configurable destination whose default is `/`.

### Requirement 13: Header and journey progress

**User Story:** As a shopper, I want a header that shows where I am in the seven-step journey and lets me start over, so that I always know my progress.

Preview source: `app.js` header markup, `mallwisp.css` `.hdr`, `.progress`, `body[data-shell="night"] .hdr`, decision 0008; exemplars `01-welcome.html` (no progress), `05-planning.html`, `09-navigate.html` and `12-done.html` (white with progress), `02-assistant.html` (night).

#### Acceptance Criteria

1. THE Header SHALL be one component with a light variant and a night variant selected through a prop, SHALL be sticky at the top with a stacking order above page content, and SHALL render a `header` landmark element.
2. THE light Header SHALL use a `canvas` background, `ink` text and a 1px `hairline` bottom border.
3. THE night Header SHALL use a `night` background, `night-text` text, `night-text-muted` for upcoming steps, a 2px `night-line` bottom border, `primary` check marks, a `primary` current-step pill with `ink` text, `night-raised` hover on completed steps, a `primary` focus ring and a light ghost Start over button with a `night-line` outline.
4. THE Journey_Progress SHALL list the steps Describe, Review, Discover, Start point, Route, Navigate and Done in that order, SHALL take the current step number (0 to 7) as a prop, and SHALL mark the current step with `aria-current="step"`.
5. WHEN the step prop is 0, THE Header SHALL show the brand only, with no Journey_Progress and no Start over button.
6. THE Journey_Progress SHALL show each completed step with a check icon and `ink` (or `night-text`) text, the current step as a pill (`primary-soft` with a 1px `ink` border on the light Header, `primary` on the night Header), and each upcoming step in the muted colour without a link.
7. WHERE a completed step has a destination, THE Journey_Progress SHALL render the step as a link, and WHERE a completed step has no destination, THE Journey_Progress SHALL render the step as plain text with the check icon.
8. WHEN the viewport is wider than 900px, THE Header SHALL show the full step names, and WHEN the viewport is 900px wide or narrower, THE Header SHALL replace them with the compact label "Step n of 7 · Name".
9. THE Header SHALL render the Start over button as a small ghost Button with a rotate-counter-clockwise icon and the visible text "Start over", and SHALL call a callback prop when the button is activated.
10. WHEN the viewport is 560px wide or narrower, THE Header SHALL show the Start over button as a 44px icon-only button that keeps the accessible name "Start over".
11. THE Header SHALL perform no navigation, state change or dialog display itself, so that the Start over confirmation and routing remain with S0c.
12. THE Header SHALL meet the contrast values recorded in decision 0008 for the night variant: text 15.6:1, upcoming-step text 10.0:1, current-pill text 8.7:1 and current pill against the bar 8.0:1, each to one decimal place.

### Requirement 14: Footer and app shell composition

**User Story:** As a shopper, I want the honesty labels visible on every page, so that I know the data is prototype data.

Preview source: `app.js` footer markup, `mallwisp.css` `.ftr`, `design-system-components.md` section 14A.

#### Acceptance Criteria

1. THE Footer SHALL render a `footer` landmark with a 1px `hairline` top border, the brand (not a link) and three Badges with the exact texts "Prototype data, not affiliated with any real mall or brand", "Demo prices" and "Schematic map, not an official floor plan".
2. THE Footer SHALL show the honesty labels as visible text and SHALL wrap them onto further lines when the width is insufficient, without horizontal scrolling at 390px.
3. THE App_Shell SHALL compose the Page_Frame, the Header, one `main` landmark and an optional Footer, so that a later screen can omit the Footer (the navigation screen).
4. THE Placeholder_Page SHALL render inside the App_Shell with the white light Header at step 0, one `h1` containing "MallWisp", and the Footer.
5. THE document title and the existing S0a smoke-test assertions (title contains "MallWisp", one visible `h1` containing "MallWisp", no console error) SHALL continue to pass.
6. THE App_Shell SHALL import no router, state or persistence code.

### Requirement 15: Accessibility, states and motion (all components)

**User Story:** As a shopper using a keyboard, a screen reader or reduced motion, I want every control to work for me.

#### Acceptance Criteria

1. THE Shared_UI_Library SHALL give every interactive component a hit area of at least 44px in height, and SHALL extend the hit area beyond the visible face, without changing the visible size, for the 40px small button face, the 36px chip and the 32px tooltip trigger.
2. THE Shared_UI_Library SHALL show the focus ring (3px, `bix-violet` on light surfaces and `primary` on Night_Scope surfaces) on every interactive component, at a contrast of at least 3:1 against its background.
3. THE Shared_UI_Library SHALL support these states wherever the component has them: rest, hover, active, focus-visible, selected, disabled, loading, error, success and empty, with no state conveyed by colour alone.
4. THE Shared_UI_Library SHALL use semantic elements (`button`, `label`, `fieldset`, `legend`, `ol`, `header`, `footer`, `main`) and visible labels.
5. THE Shared_UI_Library SHALL exclude `dangerouslySetInnerHTML`.
6. THE Shared_UI_Library SHALL exclude soft box-shadow glows on components; depth is structural, except the 3px focus rings of Requirement 6.
7. THE Shared_UI_Library SHALL pair body text with a contrast ratio of at least 4.5:1 and large text and UI parts with at least 3:1, using the pairs listed in `design/previews/palette.html`.

### Requirement 16: Fidelity to the approved previews

**User Story:** As the project owner, I want the real components to match the approved previews, so that the locked design is delivered without drift.

The previews each component is built from:

| Area | Preview files |
|---|---|
| Tokens, type, base | `design/previews/assets/mallwisp.css` (`:root`, `.night`, base, typography), `design/previews/palette.html` |
| Button, inputs, selection controls, tabs, tiles, cards, badge, chip, tooltip, loader, notice | `design/previews/components.html`, `design/previews/assets/mallwisp.css` |
| Page frame and layout primitives | `design/wireframes/layout-frame.html`, `mallwisp.css` (`.shell`, `.gutter`, `.main`, `.grid`, `.night-panel`) |
| Header and Journey_Progress, light | `design/previews/01-welcome.html` (step 0), `05-planning.html`, `09-navigate.html`, `12-done.html`, `assets/app.js` |
| Header and Journey_Progress, night | `design/previews/02-assistant.html`, `03-list.html`, `04-discover.html`, `07-start.html`, `08-route.html`, `11-store.html`, `assets/app.js` |
| Footer and Brand_Mark | `design/previews/assets/app.js`, any screen preview |

Intentional differences (decision 0007): self-hosted fonts instead of Google Fonts; Lucide from the npm package instead of the CDN; no preview toolbar; no labelled wireframe placeholders; no `body[data-shell]` switching (the Header variant is a prop); no confirm dialog or action sheet in S0b; the check glyph choice in open item 7.

#### Acceptance Criteria

1. WHEN the sprint validation task compares a component with its Approved_Previews at a viewport width of 390px and again at 1280px, THE Shared_UI_Library SHALL match the preview in layout, spacing, colour, type, borders, radii, press offsets and states, except for the intentional differences listed above.
2. THE Verification_Report SHALL record, for each component and for the Header (light and night), the compared preview file, the two viewport widths and the measured computed-style values (face offset, border width, radius, minimum height, font family, weight and size, colour values) taken from the real application.
3. THE comparison procedure SHALL load the preview files only in the validation run, from outside the repository's committed tests and configuration, and SHALL leave no reference to `design/` in `src/`, `index.html`, `e2e/` or any tool configuration.
4. IF the real application differs from an Approved_Preview in a way that the intentional-differences list does not allow, THEN THE implementer SHALL correct the application and SHALL NOT edit `design/`.
5. THE Shared_UI_Library SHALL contain no design alternative, no new colour value and no changed approved value, in line with decision 0009.

### Requirement 17: Build, CSP and the `design/` boundary

**User Story:** As the project owner, I want the design folder to stay a reference only and the build to work under the strict security policy, so that nothing breaks at deploy time.

#### Acceptance Criteria

1. THE application source SHALL exclude every import, link, script reference, stylesheet reference, font reference and configuration path that points into the `design/` directory.
2. WHEN the text `design/` is searched in `src/`, `index.html`, `e2e/`, the Vite configuration, the Vitest configuration, the Playwright configuration and every new HTML entry file, THE search SHALL find no path that points into the `design/` directory, where an entry in an `exclude` or ignore list that keeps `design/` out is not a path that points into it.
3. WHEN `npm run build` completes, THE `dist/index.html` file SHALL contain no inline script, no `<style>` element and no `style=` attribute.
4. WHEN `npm run build` completes, THE built CSS and HTML SHALL contain no `data:` URI for a font or an image, because the CSP_Policy permits only `'self'` for `font-src` and `img-src`.
5. WHEN the built application is served with the CSP_Policy taken from `netlify.toml`, THE Placeholder_Page and (WHERE approved) THE Gallery SHALL raise no Content-Security-Policy violation and no console error.
6. THE `netlify.toml` file SHALL stay unchanged by S0b; IF a component needs a wider CSP_Policy, THEN THE implementer SHALL stop and ask the owner before widening it and SHALL record a decision.
7. THE built initial JavaScript SHALL stay at or below 200 KB gzipped, and THE Verification_Report SHALL record the measured JavaScript and CSS sizes (`engineering-practices.md` section 7).
8. THE Shared_UI_Library SHALL use relative imports only, in line with S0a (no path alias).
9. THE Shared_UI_Library SHALL name files by `engineering-practices.md` section 5: components `PascalCase.tsx`, modules `kebab-case.ts`, CSS Modules `Name.module.css`, tests `*.test.ts(x)`, with one exported component per file and named exports.

### Requirement 18: Component gallery (conditional on owner approval)

**User Story:** As a developer, I want one page that renders every shared component and its states in the real build, so that I can review them and the end-to-end suite can test them before any real screen exists.

#### Acceptance Criteria

1. WHERE the owner approves the Gallery, THE Gallery SHALL render every Shared_UI_Library component in its documented variants and states (normal, selected, disabled, error, loading, empty where applicable), on a light surface and on a Night_Scope, using only fixed demo text that carries no product claim.
2. WHERE the owner approves the Gallery, THE Gallery SHALL exist as a separate HTML entry that the default production build excludes, so that `npm run build` and `npm run ci:build` output contains no Gallery file, no Gallery route and no Gallery code.
3. WHERE the owner approves the Gallery, THE end-to-end configuration SHALL build with the Gallery included (through a Vite build mode) and SHALL leave the production build and the Netlify build command unchanged.
4. WHERE the owner approves the Gallery, THE Gallery SHALL be unreachable from any link, navigation item or route of the application, SHALL carry a robots `noindex` meta tag and SHALL use no inline script.
5. IF the owner does not approve the Gallery, THEN THE design SHALL propose an alternative review harness for owner approval, and THE sprint SHALL NOT report component behaviour as verified until a harness exists.
6. THE Gallery SHALL add no router, no route and no journey state, because S0c owns routing.

### Requirement 19: Automated tests

**User Story:** As a developer, I want automated checks for tokens, components and the shell, so that the design foundation stays correct as screens are added.

#### Acceptance Criteria

1. THE unit tests (Vitest, Node environment, `react-dom/server` rendering) SHALL assert, for each component, its rendered element, class hooks, `aria-*` attributes, labels and variant props, and SHALL assert the pure helper functions (tab keyboard index calculation, step-state calculation for Journey_Progress).
2. THE unit tests SHALL read the Token_Stylesheet and assert that every colour value in Requirement 1 equals the approved value and that no other colour value appears.
3. THE unit tests SHALL compute the WCAG contrast ratio of every foreground and background pair listed in `design/previews/palette.html` and of the night Header pairs in Requirement 13, using literal approved hex values in the test, and SHALL assert the required ratios.
4. THE end-to-end tests (Playwright, in both the `mobile` and `desktop` projects) SHALL assert on the real build: the Page_Frame width and white side areas at 1440px, the Header light and night variants, the Journey_Progress swap at 900px and 901px, the Start over button at 560px and 561px, keyboard operation of Tabs, Tooltip, Checkbox, Radio group, Switch and Chip, the focus-ring computed style, press offsets at rest, hover and active, and Reduced_Motion_Mode.
5. THE end-to-end tests SHALL fail on any console error, page error or Content-Security-Policy violation, with the CSP_Policy read from `netlify.toml` and applied to the document response.
6. THE end-to-end tests SHALL assert that no request leaves the origin (fonts, icons and styles load from the same origin).
7. THE tests SHALL use no live AI call, no network service and no file under `design/`.
8. WHERE the owner approves DOM test libraries under open item 2, THE component behaviour tests MAY also run in a DOM environment, and THE `vitest.config.ts` change SHALL keep the Node environment as the default for all other tests.
9. THE tests SHALL add no committed pixel-baseline screenshots unless the owner approves them under open item 9.

### Requirement 20: Documentation and roadmap

**User Story:** As a new contributor, I want accurate documentation of what S0b created, so that I can use the components without a briefing.

#### Acceptance Criteria

1. THE Setup_Docs SHALL describe the `src/ui/` layout, the token files, the font and icon approach, how to add a component, the new dependencies with their licences (Requirements 3.6 and 4.7), the Plinth and Uiverse attribution note, and the Gallery commands (WHERE approved).
2. THE Setup_Docs SHALL replace the statements of S0a that tokens, fonts, components and the shell are not yet created, and SHALL list the components deferred to later sprints.
3. WHEN S0b is verified, THE `docs/roadmap.md` file SHALL show I-02b ticked with status Verified and a link to `docs/testing/s0b-verification.md`, SHALL leave I-02c and the parent I-02 unticked, and SHALL keep every identifier unchanged.
4. WHEN S0b is verified, THE `docs/kiro-setup-overview.txt` file SHALL describe what S0b created.
5. WHERE the owner's decisions on open items 1, 2, 3 or 8 change the technology or the repository layout, THE S0b implementation SHALL add a decision record `docs/decisions/0011-*.md` (with title, date, context, options, decision, reasoning and consequences, status) in line with `documentation-governance.md` section 6.
6. THE documentation SHALL state that the README and its Plinth and Uiverse attribution remain deferred with the licence decision, and SHALL keep the attribution comment of Requirement 1.6 in the Token_Stylesheet.
7. THE S0b `tasks.md` SHALL end with the tasks "Update affected documentation" and "Validate sprint and update roadmap", and SHALL NOT tick the parent I-02 or I-02c.

### Requirement 21: Scope boundary

**User Story:** As the project owner, I want S0b limited to tokens, fonts, shared UI and the shell, so that S0c, I-14 and the screen sprints are not started by accident.

#### Acceptance Criteria

1. THE Shared_UI_Library and App_Shell SHALL exclude every item in the "Out of scope" list of this document.
2. IF an implementation step needs an item from the "Out of scope" list, THEN THE implementer SHALL stop and ask the owner before proceeding.
3. THE implementation SHALL leave `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` and `.kiro/hooks/` unchanged.
4. THE implementation SHALL leave the Git remotes, remote branches and every Netlify site setting unchanged, and SHALL deploy nothing and push nothing.

### Requirement 22: Verification and honest reporting

**User Story:** As the project owner, I want the sprint accepted only on commands that actually ran on Node 24, so that I can trust the reported status.

#### Acceptance Criteria

1. WHEN the sprint validation task starts, THE sprint validation task SHALL run `node --version` before any other verification command and SHALL record the output in the Verification_Report.
2. IF the major version reported by `node --version` is not 24, THEN THE sprint validation task SHALL stop before running any other verification command, SHALL record the reported version and SHALL NOT mark the sprint verified.
3. WHEN the sprint validation task runs on Node 24, THE Verification_Report SHALL list each command run, its exit status and the Node version for `npm ci`, `npm run ci:build` and `npm run test:e2e`.
4. THE Verification_Report SHALL list the results of the checks in Requirements 4.8, 17.2, 17.3, 17.4 and 17.7, of the Gallery exclusion check in Requirement 18.2 (WHERE approved), and of the preview comparison in Requirement 16.
5. THE Verification_Report SHALL state a test as passed only when the test ran in the same session and exited with status 0.
6. IF any verification command fails or does not run, THEN THE Verification_Report SHALL state the failure or the omission and THE sprint SHALL remain incomplete.
7. THE Verification_Report SHALL list what was not verified (for example the Netlify header delivery, which stays with I-16, and the Bix-face brand art, which stays with I-14).
8. THE Verification_Report SHALL claim verification only for commands run on Node 24.

## Edge Cases

- Wrong Node major on the verification machine: Requirement 22.2.
- A font file inlined as a `data:` URI by Vite (small files fall under the default inline limit) and then blocked by the CSP_Policy: Requirements 3.5 and 17.4.
- A missing glyph (rupee sign U+20B9 in a Latin-only font subset): Requirement 3.4.
- A component that works in the dev server but violates the CSP_Policy in the built output: Requirement 17.5.
- A hover-only tooltip on a touch device: Requirement 10.3.
- A disabled control that still activates: Requirements 5.7 and 6.8.
- Header variant drift between light and night (two components instead of one): Requirement 13.1.
- The Gallery shipped to production: Requirement 18.2.
- Pressed state lost under reduced motion, or an infinite loader animation: Requirements 2.8 and 10.6.
- A viewport at the breakpoint edges (560, 561, 900, 901, 1180, 1181 pixels): Requirements 11.2, 13.8, 13.10 and 19.4.
- New dependencies dropping the Linux lockfile entries Netlify needs: Requirement 4.8.
- A reference to `design/` added to a new HTML entry or a test: Requirements 16.3 and 17.2.

## Open Items for Owner Approval

### Resolved by the brief and the steering (no owner decision needed)

R1. **Icon library.** Lucide through the npm package `lucide-react` (ISC), per `design-system.md` section 8 and decision 0007. Stated here as a dependency; approval of the exact version is part of the S0b design approval.
R2. **Header and variants.** One Header component with a night variant chosen per screen, not two components (`screen-inventory.md` section 7, decision 0008).
R3. **Soft grey token.** `#CFC6B8` becomes a named token (`--border-soft`), as `screen-inventory.md` section 7 and decision 0009 require.
R4. **Preview-only artefacts.** The preview toolbar, option switchers, `body[data-shell]` switching and `.wf` placeholders are not rebuilt.
R5. **Design is locked.** No alternatives and no changed approved hex values (decision 0009); the previews win where they differ from the raw references.
R6. **No router in the shell.** Journey_Progress and Start over are presentational (props and callbacks); completed steps render as plain links only when a destination is passed; the brand link defaults to `/` and causes a full page load until S0c.
R7. **Import style.** Relative imports only (S0a), CSS Modules plus one global Token_Stylesheet, no CSS preprocessor, no component library.
R8. **Component scope split.** In S0b: tokens, button, field, input, search field, textarea, checkbox, radio group, switch, chip, tabs, card, press tile, badge, notice, tooltip, loader, layout primitives, themed panel, Page_Frame, Brand_Mark, Header, Journey_Progress, Footer. Deferred to the first consuming sprint: confirm dialog (S0c), action sheet (first used by I-07 on phones or I-11), radio card (I-09 or I-10), steps list (I-11), sticky action bar (I-07), store sticker (I-08 or I-10, richer art in F-03), Bix placeholder and speech bubble (I-13 or I-14), map tokens (I-05). The reasons are in the Out of scope list; the owner approved the split under open item 6.

### Owner decisions on the open items (approved)

**Status: the owner approved this requirements document and every default below for open items 1 to 12.** Open item 4 is answered: the labelled placeholder tile is acceptable in the interim. Open item 12 is triggered now: decision record 0011 is written in this sprint (Requirement 20.5). The text of each item is kept as approved; "Default" means the approved decision.

**Preview-versus-requirement mismatches (listed in `scope-preview.html`) are resolved.** Where the preview lacks an accessibility behaviour that a requirement asks for (tooltip Escape, a fully static loader under reduced motion, disabled and error states for the checkbox, radio, switch, chip, tabs and card, plain-text completed steps, `aria-disabled` versus `disabled` markup), the requirement wins and the design records each difference from the preview. Where the preview is only incomplete (card meta row, disabled input style, tab hit area, `--border-soft`, brand-mark placeholder text, danger button excluded), the design chooses and records the choice.

1. **Component gallery.** Default: a separate HTML entry (`gallery.html` plus `src/gallery/`) that is built only with a Vite build mode (`vite build --mode gallery`) used by the Playwright server command, always available in the dev server, excluded from the default `build` and `ci:build`, not linked from the app, `noindex`. Trade-offs: it needs a small change to `vite.config.ts` and `playwright.config.ts` and a build-exclusion check, but it lets the end-to-end suite test every component and state in the real build without waiting for screens. Alternatives: (a) render the gallery at the root page for S0b only, which makes it user-facing until S0c replaces it; (b) no gallery and verify through the Placeholder_Page and unit tests only, which leaves most component states and keyboard behaviour unverified in a browser. S0c owns routing, so the Gallery is never a route.
2. **DOM test libraries.** Default: do not add `jsdom` or Testing Library (MIT, not in the Locked_Stack). Unit tests stay in the Node environment with `react-dom/server` and pure helper tests; client behaviour (tooltip tap, tab arrows, switch) is tested in Playwright against the Gallery in real Chromium. Trade-off: behaviour tests run only in `test:e2e`, not in the `ci:build` gate that Netlify runs. Alternative: add `jsdom`, `@testing-library/react` and `@testing-library/user-event` as development dependencies and use per-file `jsdom` environments, which puts behaviour tests in the gate at the cost of three dev dependencies and a Vitest configuration change.
3. **Font packaging.** Default: add `@fontsource/inter` and `@fontsource/space-grotesk` (both version 5.3.0 on the registry, licence field OFL-1.1) as dependencies, import only the six required weights, and let Vite emit the woff2 files into `dist/assets` as same-origin files; check that Vite does not inline them and that the rupee sign is covered (Fontsource splits glyphs into subsets, and the Latin subset alone may omit U+20B9). Alternative: commit six hand-picked woff2 files with the OFL text under `src/assets/fonts/` and write the `@font-face` rules by hand, which avoids two dependencies and gives full control of bytes, at the cost of a manual provenance record and a one-time download step.
4. **Brand-mark interim.** Default: reproduce the approved preview exactly, a `primary` press tile with the labelled placeholder text "Bix mark" (aria-hidden), replaced by the Bix-face image after I-14. No approved brand-mark asset exists in `design/`. Question for the owner: is there a separate brand-mark file, or is the placeholder tile acceptable in the interim, including its small visible placeholder text?
5. **Colour names and the `--accent` alias.** `design-system.md` section 4 lists a semantic alias `--accent`, but the approved palette and `mallwisp.css` use `--accent` for the orange `#FF9F4A` and `--primary` for the action colour. Default: follow the previews (`--accent` is the orange, `--primary` is the action face, `--text-on-primary` is `ink`). The seven extra values in Requirement 1 (`--success`, five tints, `#3A2E5C`) are in the previews but not in the steering table; default: port them under names chosen in the design and propose a steering update for the owner to approve (S0b edits no steering file).
6. **Component scope split.** Confirm the split in R8, especially deferring the confirm dialog and action sheet (S0c builds the confirm dialog it needs; the action sheet waits for its first screen).
7. **Check glyph.** The previews draw the completed-step check and the pressed-chip check as the text character U+2713, which neither self-hosted font contains. Default: use the Lucide `check` icon at the same size and colour, so no fallback font is used. This is a small, intentional difference from the preview.
8. **Accessibility tooling.** Default: do not add `@axe-core/playwright` (MPL-2.0, not in the Locked_Stack). Accessibility is checked by role, name, `aria-*`, focus-ring computed style and token-pair contrast tests. Alternative: add axe to the end-to-end suite as a development dependency, which finds more rule violations at the cost of a new dependency and licence review.
9. **Pixel baselines.** Default: no committed Playwright screenshot baselines (they are platform-specific, and the end-to-end run is local). Screenshots are taken for the Verification_Report only. Alternative: commit baselines for the Gallery on one platform.
10. **Disabled input style.** `components.html` shows a disabled input, but `mallwisp.css` defines no disabled style for it. Default: apply the steering rule (60% opacity on a `paper` background, `not-allowed` cursor).
11. **README and attribution.** Default: the README stays deferred with the licence decision; S0b keeps the Plinth and Uiverse credit in the Token_Stylesheet comment and the Setup_Docs. Owner may bring the README forward.
12. **Decision record.** Default: add decision 0011 recording the owner's answers to open items 1 to 3 once approved (Requirement 20.5).
