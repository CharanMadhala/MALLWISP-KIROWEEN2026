# S6 screenshots: Screens 5 and 8 next to previews 05 and 08

Made with `S6_SHOTS=1 npx playwright test route-screenshots` at 390 (mobile, scale 3) and 1280 (desktop). Owner review shots, not baselines.

Fixed after the first comparison:
- An empty live-region row added a gap above the timeline. The visual loader now only renders while recalculating; a screen-reader-only status carries the live text.
- "Walk 0 m" before a stop right next to the start now reads "Right next to the last point".
- The mini map showed "Schematic map" twice. The map frame label from `MapView` is kept, the extra badge is gone.
- The phone bottom bar now holds the totals and Start only, as in preview 08.

Known differences, on purpose:
- Real data: the demo trip is Giftwala (LGF), Adidas Store and Zeal Value Fashion (FF), 180 m, 4 min. The preview shows mock Nike, Van Heusen and Gift Gallery across three floors.
- Walk lines show the leg distance from route data only. The preview's descriptive walk text ("across the bridge") and connector duration pills ("1 floor · about 1 min") are not built, because the route plan has no such fields.
- The preview's "Choose a different store" and "Add a facility stop" row is not built. Switch store is a per-stop button, and facility stops belong to S7 navigation.
- The mini map is the real S3 `MapView` (min height 420 px), so the summary card is taller than the preview's 170 px placeholder.
- Planning shows one status line under the title with each stage's real outcome. The preview has a hook for it but no visible text.

Measured: initial JS `index-*.js` is 173 KB gzipped (budget 200 KB). The Three.js chunk loads only with the map. A demo route plan takes under 100 ms (unit test). Each planning stage is shown for at least 600 ms, and Skip ends it at once.
