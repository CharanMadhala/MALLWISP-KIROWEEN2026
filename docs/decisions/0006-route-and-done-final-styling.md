# 0006 - Route summary and completion styling

- **Date:** 30 November 2026
- **Status:** Accepted (owner choices from the design options in `design/previews/`)
- **Supersedes:** the colour-treatment options listed in decision 0005 for Screens 8 and 12 (none of the midnight, warm or receipt treatments were chosen).

## Screen 8 Route summary

| Item | Decision |
|---|---|
| Theme | Light (the current layout from decision 0004). Rejected: midnight floors, per-floor colours, all midnight, a quieter boxless trip summary, a lilac panel around the floors. |
| Floor changes | The "Escalator up to First Floor" pills are **centred** between floor sections, keep the **dashed** pill border, and sit on a **thin grey centre line** (2px, `#CFC6B8`) that joins all floor sections. Rejected: borderless text label. |
| Start card | Stays **soft lilac** (`primary-soft`, the token for tints and selection). Rejected: cyan tint, cream, white with a cyan bar. |
| Floor header band | Stays **ink black** with paper text. Rejected: Bix violet, soft lilac, midnight, white. |
| Phones | Trip summary stays first, above the floors; the sticky bottom bar keeps totals and Start. |

## Screen 12 Completion

| Item | Decision |
|---|---|
| Hero and lists | Light, as in decision 0004. Rejected: midnight continuation, warm celebration, lilac receipt. |
| Summary tiles | **Soft rainbow** colours: Stores `primary-soft` (icon chip `primary`), Bought cream tint (chip `cream`), Walked footwear-blue tint (chip `cat-footwear`), Time services-mint tint (chip `cat-services`). Tints are mixes of existing tokens with white. |
| Tile style | **Sticker**: 4px white ring, 2px ink outline, hard 6px ink offset shadow, slight alternating tilt (-1.5deg and 1.2deg), no press base. It echoes the Bix sticker treatment. Tiles are static (not pressable). Rejected: press, thin border + hard shadow, colour band, open stats; bold colours, midnight tiles, violet tiles. |
| Bought list items | Item names and floor codes in **ink**; item border slightly darker than the hairline (`#CFC6B8` instead of `#EBE6DD`), still lighter than the text. Rejected: lilac border. |

## Notes

- `#CFC6B8` is already the map wall outline value (`map-wall`); it is reused here as a "quiet but visible" grey. Define it as a semantic token (for example `--border-soft`) during implementation (task I-02) rather than repeating the hex value.
- The preview toolbar gained a generic `data-axes` mechanism for comparing several independent switches on one page (`design/previews/assets/app.js`). It is a preview tool only.

Updated: `design/previews/08-route.html`, `12-done.html`, `assets/app.js`; `.kiro/steering/design-system-screens.md` section 3; `design/wireframes/screen-inventory.md`; `docs/kiro-setup-overview.txt`.
