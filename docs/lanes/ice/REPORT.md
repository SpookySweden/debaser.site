# ICE: report, second session (2026-12-24)

**The ice worlds have ice now, not roads. Still off** (`GROWN.ice`; it has moved to `terrain/grown/frost.ts`, and it asks for `GROWN.rain` too). Nothing Luke sees has changed.

**For Luke, in this folder:** `film.mp4`, 20 s, BEFORE beside NEW, an ice world. Four stills of ice worlds (1 orbit, 2 from 1.1, 3 low, 4 before a snout) and the two green ones as they are now (5, 6). No clouds in them, so that the ground is seen.

**What he will see:** white sheets with a lobed edge over grey, blue grey, violet grey or rust rock. Where there is a valley, a tongue of blue ice runs out of the sheet, bends slowly, narrows, and ends in a round foot between two dark lines of rubble, with pale bands bent across it.

**A road or ice?** I looked at eight worlds from orbit to standing: ice, at every height. The bands do most of it: they are not in the feedback, I added them (real tongues have them), because a white strip between two dark lines still read as a road from close by.

## The six points
1. **A tongue flows.** Its middle line is worked out once for the whole world, not in each piece: the river's way drawn smooth. No bend is tighter than three of its widths.
2. **Its width is what it carries,** wider where it leaves the sheet, narrowing to a round foot that spreads on flat ground. Two that meet run on as one with a seam of rubble, wandering and broken: ruled straight it was the middle line of a road.
3. **It lies in its valley,** lit on one side and in shade on the other. No valley, no tongue: the sheet ends in lobes.
4. **No green.** One table by the world's seed, `ROCKS` in `frost.ts`.
5. **Domes:** thicker the farther from the sheet's own edge, and the hills under it go.
6. **No blots.** They were not shade but the grit and clumps drawn on all ground; none on snow or ice now. Shade on ice is blue grey; none where it falls less than one in twenty, as it is drawn.

## What looks wrong
@@WRONG@@

## Proved
@@PROVED@@

## Time
@@TIME@@

## For whoever goes on
- The lines: `WorldLand.flow`, ten numbers a point (`flow.ts` says which). `UNDER[11..15]` has the tongue at a place; `UNDER[10]` is 2 on a frozen world. Whoever keeps a copy of `UNDER` takes `UNDER.length`.
- To change the look: `HALF_FULL` (how wide), `VALLEY` (how much of a valley a tongue asks for), `LOBES`, `DOME`, `BAND_EVERY`, all at the top of `flow.ts` and `ice.ts`.
- Numbers of the first session that still hold (green worlds, lakes, joints there) are in this file's history, d3978b95.
