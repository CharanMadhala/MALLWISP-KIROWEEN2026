# S0b Verification Report

Sprint S0b (`s0b-tokens-shell`), roadmap sub-entry **I-02b** only. Mode: Initial.

**Scope.** This report covers I-02b only. I-02 and I-02c stay unticked in `docs/roadmap.md`.

**Environment.** Linux sandbox. Node **v24.22.1** (installed with nvm), npm **11.4.2**. `node --version` was the first verification command and reported major 24. Every result below ran on this Node version in this session.

## 1. Commands

| Command | Node | Exit | Notes |
|---|---|---|---|
| `node --version` | v24.22.1 | 0 | Major 24 |
| `npm ci` | v24.22.1 | 0 | 0 vulnerabilities |
| `npm run ci:build` | v24.22.1 | 0 | typecheck clean, lint clean (0 warnings), Vitest 5.1.2: 23 files, 142 tests passed, `validate:data` stub, `vite build` |
| `npm run test:e2e` | v24.22.1 | 0 | 81 passed, 1 skipped, in the `mobile` (390 x 844) and `desktop` (1280 x 800) projects. The skipped test is the touch tap test, which needs a touch device and runs only in `mobile` |
| `npx playwright install chromium` | v24.22.1 | 0 | Chromium installed |

The e2e web server builds with `npm run build:gallery` and serves `dist-gallery/`. Specs: `smoke`, `shell`, `csp`, `gallery`. `csp.spec.ts` reads the policy from `netlify.toml`, applies it to document responses, and fails on any console error, page error, `securitypolicyviolation` or request to another origin (checked on `/` and `/gallery.html`).

## 2. Configuration checks

| Requirement | Check | Result |
|---|---|---|
| 4.8 | `package-lock.json` Linux entries after the new installs | Present (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`; 6 matching lines) |
| 4.4 to 4.6 | New dependencies | Runtime: `lucide-react` 1.84.0 (ISC), `@fontsource/inter` 5.3.0 (OFL-1.1), `@fontsource/space-grotesk` 5.3.0 (OFL-1.1). Dev: `fast-check` 4.11.0 (MIT). No other package. Licences read from the installed `package.json` files |
| 17.2 | `design/` search in `src/`, `index.html`, `gallery.html`, `e2e/`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts` | No path points into `design/`. Hits: the attribution comment in `src/ui/tokens.css` (text only, required by 1.6), a comment and an assertion on that comment text in `contrast.test.ts` and `tokens.test.ts`, and the `design/**` exclude entry in `vitest.config.ts` (allowed). No import, link, `src`, `href` or config path |
| 17.3 | `dist/index.html` | No inline script, no `<style>`, no `style=` |
| 17.4 | Built CSS and HTML | No `data:` URI. All 12 font URLs are `/assets/...woff2` |
| 17.7 | Bundle size (`npm run build`) | JavaScript 227.27 kB, **71.71 kB gzip** (budget 200 KB gzip). CSS 15.22 kB, **3.78 kB gzip**. Fonts are 12 woff2 files of 12 to 36 kB each, loaded on demand by `unicode-range` |
| 18.2 | Search `dist/` for `gallery` (content and file names, case-insensitive) | 0 matches. `gallery.html` and the Gallery code exist only in `dist-gallery/` |
| 21.3 | `git diff main..HEAD` on `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/`, `netlify.toml` | No change |
| 3.4 | Rupee sign | The `latin-ext` `unicode-range` copied from the packages covers U+20AD to U+20C0, which includes U+20B9 (asserted in `tokens.test.ts`) |

## 3. Preview comparison (Requirement 16)

Method: a throwaway script outside the repository (not committed) opened the real Gallery build and the approved preview files through `file://` at 390px and 1280px and compared computed styles. Preview files: `design/previews/components.html` (components, night header, night panel) and `design/previews/05-planning.html` (light header and footer). The preview's external fonts and icon script were blocked, so only computed values (not pixels) were compared. 59 probes at each of the two widths: every value in the table matched at both widths. The only differences are listed after the table and are measuring artefacts, not visual differences.

Press offsets (face translateY, measured with real hover and mouse down) were identical in preview and real at both widths: Button secondary -4 / -6 / 0 (rest / hover / active), interactive Card -4 / -6 / 0, ghost Button 0 / 0 / 0.

Columns show the real values (same as the preview). "390" and "1280" show whether the preview and the real app matched at that width. Face offset is the translateY in px. Min height is the computed `min-height`.

| Probe | 390 | 1280 | Face offset | Border | Radius | Min height | Font (family weight size) | Colour | Background |
|---|---|---|---|---|---|---|---|---|---|
| Button primary face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 17px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Button secondary face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 17px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Button ghost face | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 17px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Button small face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 40px | Inter 600 14px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Button large face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 18px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Button icon-only face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 17px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Button selected face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 17px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Button primary on midnight face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 44px | Inter 600 17px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Button primary on midnight base ring | OK | OK | 0 | 0px none rgb(17, 17, 17) | 12px | auto | Inter 600 17px | rgb(17, 17, 17) | rgb(11, 8, 22) |
| Field label | OK | OK | 0 | 0px none rgb(17, 17, 17) | 0px | auto | Inter 600 14px | rgb(17, 17, 17) | rgba(0, 0, 0, 0) |
| Field hint | OK | OK | 0 | 0px none rgb(90, 90, 90) | 0px | auto | Inter 400 12px | rgb(90, 90, 90) | rgba(0, 0, 0, 0) |
| Input | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Textarea | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | 120px | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Search shell | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Checkbox box ::before | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 6px | 0px | Inter 500 16px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Radio disc ::before | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 999px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Switch track | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 999px | auto | Inter 500 16px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Switch thumb ::before | OK | OK | -3 | 2px solid rgb(17, 17, 17) | 999px | 0px | Inter 500 16px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Chip pressed | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 999px | 36px | Inter 600 13px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Chip not pressed | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 999px | 36px | Inter 600 13px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Chip pressed on midnight | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 999px | 36px | Inter 600 13px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Tabs frame | OK | OK | 0 | 0px none rgb(17, 17, 17) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(17, 17, 17) |
| Tab selected | OK | OK | -3 | 2px solid rgb(17, 17, 17) | 8px | 40px | Inter 600 14px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Tab unselected | OK | OK | 0 | 2px solid rgba(0, 0, 0, 0) | 8px | 40px | Inter 600 14px | rgb(250, 247, 242) | rgba(0, 0, 0, 0) |
| Badge default | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 999px | auto | Inter 600 12px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Badge accent | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 999px | auto | Inter 600 12px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Badge warning | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 999px | auto | Inter 600 12px | rgb(17, 17, 17) | rgb(255, 233, 212) |
| Badge ok | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 999px | auto | Inter 600 12px | rgb(17, 17, 17) | rgb(221, 242, 231) |
| Tooltip trigger | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 999px | 32px | Inter 600 13px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Tooltip bubble face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 13px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Loader dot ::before | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 999px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Tile face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Tile accent face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Tile inverse face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Tile value | OK | OK | 0 | 0px none rgb(17, 17, 17) | 0px | auto | Space Grotesk 700 32px | rgb(17, 17, 17) | rgba(0, 0, 0, 0) |
| Tile icon chip | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 6px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Card static face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Card interactive face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Card paper face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Card accent face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Card selected face | OK | OK | -4 | 2px solid rgb(17, 17, 17) | 12px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Notice info | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Notice error | OK | OK | 0 | 2px solid rgb(192, 57, 43) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(251, 227, 224) |
| Notice warning | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 241, 227) |
| Notice success | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | auto | Inter 400 16px | rgb(17, 17, 17) | rgb(227, 244, 234) |
| Header night bar (step 2 vs 3) | OK | OK | 0 | 0px none rgb(244, 240, 255) | 0px | 0px | Inter 400 16px | rgb(244, 240, 255) | rgb(27, 21, 51) |
| Header night brand tile | OK | OK | -3 | 2px solid rgb(17, 17, 17) | 8px | auto | Inter 700 9px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Header night wordmark | OK | OK | 0 | 0px none rgb(244, 240, 255) | 0px | auto | Space Grotesk 700 17px | rgb(244, 240, 255) | rgba(0, 0, 0, 0) |
| Header night current pill | OK | OK | 0 | 1px solid rgb(183, 164, 245) | 999px | 0px | Inter 600 13px | rgb(17, 17, 17) | rgb(183, 164, 245) |
| Header night upcoming step | OK | OK | 0 | 1px solid rgba(0, 0, 0, 0) | 999px | 0px | Inter 600 13px | rgb(201, 190, 234) | rgba(0, 0, 0, 0) |
| Header night start over face | OK | OK | 0 | 2px solid rgb(140, 122, 170) | 12px | 40px | Inter 600 0px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Header light bar | OK | OK | 0 | 0px none rgb(17, 17, 17) | 0px | 0px | Inter 400 16px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Header light current pill | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 999px | 0px | Inter 600 13px | rgb(17, 17, 17) | rgb(230, 222, 255) |
| Header light upcoming step | OK | OK | 0 | 1px solid rgba(0, 0, 0, 0) | 999px | 0px | Inter 600 13px | rgb(90, 90, 90) | rgba(0, 0, 0, 0) |
| Header light start over face | OK | OK | 0 | 2px solid rgb(17, 17, 17) | 12px | 40px | Inter 600 0px | rgb(17, 17, 17) | rgb(255, 255, 255) |
| Footer bar | OK | OK | 0 | 1px solid rgb(235, 230, 221) | 0px | auto | Inter 400 16px | rgb(17, 17, 17) | rgba(0, 0, 0, 0) |
| Footer badge | OK | OK | 0 | 1px solid rgb(17, 17, 17) | 999px | auto | Inter 600 12px | rgb(17, 17, 17) | rgb(250, 247, 242) |
| Footer wordmark | OK | OK | 0 | 0px none rgb(17, 17, 17) | 0px | auto | Space Grotesk 700 16px | rgb(17, 17, 17) | rgba(0, 0, 0, 0) |
| Night panel | OK | OK | 0 | 2px solid rgb(140, 122, 170) | 12px | 0px | Inter 400 16px | rgb(244, 240, 255) | rgb(27, 21, 51) |

Measuring artefacts (not differences in the app):

- Header bars and the night panel: the preview computes `min-height: auto` (flex item); the Gallery wraps them in a plain block, which computes `0px`. Same rule, different container.
- Loader dot: the animation was sampled at different moments. Animation duration, count and delay matched.

One real difference was found and fixed: the Start over button at 560px and below. The preview face is 44px wide and 40px tall. S0b first built a 44 x 44 face, then matched the preview and gave it a 44px tall hit area (deviation D9 below).

## 4. Deviations table (design.md, rows D1 to D9)

| # | Item | Reported status |
|---|---|---|
| D1 | R9.3 card meta row | Not a deviation. Built from `09-navigate.html` structure. Unit test and Gallery cover it. Passes |
| D2 | R10.4 tooltip Escape | Implementation choice. Built. `gallery.spec.ts` checks Escape closes the bubble and keeps focus on the trigger. Passes |
| D3 | R13.7 completed step link vs plain text | **Implemented, demonstration deferred to S0c.** The shell and the Gallery light headers pass no destinations, so they show plain text with a check icon. The link form is built and unit tested (`Header.test.tsx`), and one Gallery header passes a destination only to render the link form. Not shown with real routes until S0c |
| D4 | R5.7 `disabled` vs `aria-disabled` | Implementation choice. `disabled` and `blocked` props built. Unit and e2e tests cover both. Passes |
| D5 | R6.8 disabled input style | Not a deviation. 60% opacity, `paper`, `not-allowed` built as new CSS. Passes |
| D6 | R15.1 44px hit area | Not a deviation. Invisible extension for the 40px Button, 36px Chip, 40px Tab and 32px Tooltip trigger. Visible sizes match the preview. Passes |
| D7 | R5.10 no danger variant | Confirms the requirement. No `danger` variant exists. Passes |
| D8 | `--border-soft` token | Not a visual deviation. Token defined (`#CFC6B8`) and asserted. No S0b component uses it. Passes |
| D9 | R13.10 Start over at 560px and below (found during implementation) | Implementation choice. Face is 44 x 40 like the preview, with a 44px tall hit area. `shell.spec.ts` checks the 44px width, the 40px face and the hit point below the face. Added to the design table |

## 5. Other findings

- `vite.config.ts` now exports a function (the Gallery mode needs the build mode). `vitest.config.ts` was changed to call it. Both files are outside the protected list.
- `e2e/*.spec.ts` use `/// <reference lib="dom" />` for browser callbacks, because the e2e tsconfig has no DOM library.
- Vitest does not return CSS text for `?raw` CSS imports in the Node environment. `tokens.test.ts` reads the files with `node:fs` instead.
- A night Card with the selected state shows dark text on the soft lilac fill, because the preview rule would give light text on a light fill.

## 6. Not verified

- Netlify header delivery stays with I-16. `vite preview` does not send the headers. The CSP test applies the policy from `netlify.toml` to the document response in the browser only.
- Bix face art in the brand mark stays with I-14. The labelled "Bix mark" placeholder is shown.
- The link form of completed journey steps is shown with real destinations only after S0c.
- No pixel screenshot comparison. No screen reader test. No browser other than Chromium.
- Components deferred to later sprints (confirm dialog, action sheet, radio card, steps list, sticky action bar, store sticker, Bix placeholder, speech bubble) are not built.

## 7. Result

Every command in section 1 ran on Node 24 and exited 0, and the checks in section 2 passed. S0b is complete and verified. Nothing was pushed or deployed.
