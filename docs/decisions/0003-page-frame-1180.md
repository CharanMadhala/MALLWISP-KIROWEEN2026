# 0003 - Locked page frame: centred 1180px column on white

- **Date:** 29 November 2026
- **Status:** Accepted (owner chose option C in `design/wireframes/layout-frame.html`)
- **Context:** On laptops and large monitors the site must not stretch across the whole screen. The owner asked for one fixed maximum width with the content centred and a calm white background on both sides.

## Decision

- One centred column, **max-width 1180px** (Plinth default). Below that width the column is full width.
- Outside the column: plain white (`#FFFFFF`), no pattern or decoration.
- Header, footer, content and the navigation map all stay inside the column.
- Midnight areas (Welcome, Planning, Navigation map, Location map) are dark panels inside the column; the sides stay white on every screen.
- Gutters: 24px, or 16px at 560px and below.

## Options considered

A 960px, B 1080px, C 1180px, D 1280px, E 1440px; also "map full width". C was chosen; everything-in-column was chosen over a full-width map.

## Consequences

Updated `design-system.md` (section 7) and `design-system-screens.md` (sections 1 and 8). All previews in `design/previews/` use this frame.
