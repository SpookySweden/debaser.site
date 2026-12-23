# GROUND STYLES bench
Twelve looks for OMEGA's ground, side by side (Luke, 2026-12-23), and a cross of the best. Not in the site: `ground-style.ts` and `ground-looks.ts` lie here, and `hook.cjs` puts them into the engine for these tools only (`load({ styles: true })`).
- `draw.cjs`: draws looks over the real worlds; `--meter` adds how much of the ground changes from picture to picture in a slow drag; `--where` shows where.
- `grid.cjs`: a contact sheet to judge by. `sheets.cjs`: the large sheets and the overview.
- The baked ground is kept in the system's temp folder, `ground-styles-tiles`: delete it if tiles.ts, planet.ts or finish.ts change.
