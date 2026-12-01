# 0011 - S0b token, font, icon and Gallery packaging choices

- **Date:** 3 December 2026
- **Status:** Accepted (owner)
- **Approved by:** the owner, with the S0b requirements, design and tasks (PR #1), including design choices E1 and E2 and the new dependencies `lucide-react`, `@fontsource/inter` and `@fontsource/space-grotesk`.

## Context and problem

The S0b requirements (3, 4 and 18) left the exact font packaging, the icon import style and the Gallery build to the design. They named defaults in open items 1 and 3. The design also needed one extra development dependency for two property tests (E1) and had one deviation from the requirements that the owner had to accept (E2).

## Options considered

1. **Fonts.** (a) Fontsource's generated CSS, which pulls in `woff2` and `woff` for many subsets. (b) Hand-written `@font-face` rules for `latin` and `latin-ext` only, `woff2` only. (c) A Google Fonts link. Option (c) breaks the CSP and decision 0007.
2. **Icons.** (a) Named imports from the `lucide-react` root. (b) Deep imports from `lucide-react/icons/<name>`.
3. **Gallery.** (a) A route in the app. (b) A second Vite HTML entry that only `vite build --mode gallery` includes. (c) No Gallery.
4. **Property tests (E1).** (a) Add `fast-check` as a development dependency. (b) Exhaustive unit tests over the small input space.
5. **Completed steps in Journey_Progress (E2).** (a) Plain text with a check icon until S0c supplies links. (b) Hard-coded placeholder links to files that do not exist in the app.

## Decision

- Fonts: option 1(b). `@fontsource/inter` 5.3.0 and `@fontsource/space-grotesk` 5.3.0 (both OFL-1.1). Twelve `@font-face` rules in `src/ui/fonts.css` (2 families, 3 weights, 2 subsets). The `unicode-range` strings are copied from the installed packages. The rupee sign U+20B9 comes from the `latin-ext` files.
- Icons: option 2(b). `lucide-react` 1.84.0 (ISC), re-exported from `src/ui/icons.ts`. The root barrel is never imported.
- Gallery: option 3(b). `gallery.html`, `src/gallery/`, built to `dist-gallery/` only by `npm run build:gallery`. Only Playwright's web server uses it. The normal `build` and `ci:build` do not include it.
- E1: option 4(a). `fast-check` 4.11.0 (MIT), used only in `*.test.ts` files for the two helpers `nextTabIndex` and `stepStateFor`.
- E2: option 5(a). The link form is built in the component and is demonstrated in S0c.

## Reasoning and trade-offs

- Fewer font files and bytes: only the two subsets the product needs, no `woff` fallback for browsers that do not exist in the support matrix.
- Deep icon imports keep the bundle small even if tree-shaking changes.
- A separate Gallery build lets the end-to-end tests check every component in the real build without shipping a test page.
- Cost: one more build mode, a small `vite.config.ts` change (the config is now a function) and a matching `vitest.config.ts` change, plus the check that `dist/` has no Gallery file.
- Placeholder links (5b) would point at files that are never deployed, which is worse than plain text.

## Consequences

- `docs/setup/getting-started.md` lists each new dependency with version, purpose and licence, and the Gallery commands.
- Header `--accent` and `--primary` follow the preview (`--accent` is the orange `#FF9F4A`, `--primary` is the action lilac). The alias table in `design-system.md` section 4 may need a separate update proposal. S0b did not edit steering files.
- The preview comparison found one more difference, D9 (Start over face is 44 x 40 with a 44px hit area). It is recorded in the design Deviations table.
- Updated: `docs/roadmap.md` (I-02b), `docs/kiro-setup-overview.txt`, `docs/setup/getting-started.md`.
