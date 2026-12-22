# ADDENDUM for TERRAIN READABLE (coordinator, 2026-12-22 18:35Z): faults your FINDINGS.md does not have
All read in the code on `main`, not run. Line numbers are of `terrain/globe.ts` unless said.

1. **Two drawings in one view.** `2810-2815` picks, a 3 x 3 block at a time, between the CRISP drawing and the dithered one. CRISP keeps the natural ink (`1629`), its neighbour the hued one (`1743`). A block is CRISP only if no corner has cloud, all four are in day and it is not cold desert, so a passing cloud flips blocks and their colour. Wanted: one ink rule for both; the cloud test a cell at a time.
2. **"Flat" ground dithered anyway** in the two-kinds path (`2847`) and the cloud path (`2930`): a stippled collar round every edge of ground and every cloud.
3. **A shadow is not its cloud's.** Full strength from cloud too thin to draw (`1791` against `2407`); none under 0.02 radii though the deck is overhead (`1231`); still cast with the sun under the horizon (`1782`).
4. **Clouds on the wrong clock.** The pattern drifts on the screen's clock (`1232`; `draw-bodies.ts:346`), so it races while a slowed sun crawls, and goes on when time is stopped. The weather grid steps while the sun moves every frame (`3134`; `climate.ts:45`), so the cover glides, then snaps back.
5. **Rock bands double in a step** coming down (`1612-1615, 1644`); the look changes when a drag starts and stops at DOT SIZE 4 (`1261`) and when the governor fires (`skydial.ts:136-158`).
6. **Reading:** gentle and flat ground capped one tone apart (`1655, 1662`); a high sun clips lit slopes (`1609`); no line where a ridge stands against what is behind it; night by the round world, not the slope (`2295`).
7. **The sea takes no cloud shadow** (`globe.ts:1781`) and the night sea is drawn a lit blue: low over a sea there is nothing to read, mostly for that.

STORMS (`claude/storms-land`) holds `draw-bodies.ts`: the clock in point 4 needs its one line there; say so in your report rather than editing it.
