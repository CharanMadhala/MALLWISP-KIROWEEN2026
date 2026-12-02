# F3 Tasks: Storefront stickers
Roadmap: F-03 (sticker part). Mode: Final.

- [x] 1. Spec (requirements, design, tasks)
- [x] 2. Pure logic with tests
  - [x] 2.1 `sticker-model.ts`: category mapping, hash, variety, name layout, colour mix; tests including token equality and 60+ distinct looks.
- [x] 3. Sticker components
  - [x] 3.1 Flat (1), isometric (2), badge (3), detailed (a) with per-category window displays; `StickerFrame`; `StyledSticker` selector.
  - [x] 3.2 Render tests for every style, size and category.
- [x] 4. Option b (CC0 sprites)
  - [x] 4.1 Download Kenney City Kit Commercial with a browser User-Agent and Referer; confirm the licence file says CC0.
  - [x] 4.2 `scripts/kenney-sprites/render.mjs`; commit five sprites and the licence text only.
- [x] 5. Comparison page
  - [x] 5.1 `stickers.html`, dev page with six options, three sizes, pros and cons, variety wall; gallery input in `vite.config.ts`; option c empty slot.
  - [x] 5.2 `npm run ci:build`, gallery build, screenshots of the page.
- [x] 6. Integration (FEAT-002)
  - [x] 6.1 Wire `StyledSticker` into navigation, planning, route summary and store views once the style is chosen (colour from `categoryGroup`).
  - [x] 6.2 e2e updates and screenshots at 390 and 1280.
- [x] 7. Update affected documentation
  - [x] 7.1 Decision 0027, `docs/testing/f3-stickers-verification.md`, `docs/kiro-setup-overview.txt`, README attribution for Kenney (CC0, optional credit), roadmap F-03 status note (stays unticked).
- [x] 8. Validate sprint and update roadmap
  - [x] 8.1 On Node 24: `npm run ci:build`, `npm run validate:data`, `npm run check:sizes`, `npm run test:e2e`, axe spec; record honest counts.
  - [x] 8.2 Roadmap: F-03 stays `[ ]`; add "sticker options compared, style proposed" to its status.
