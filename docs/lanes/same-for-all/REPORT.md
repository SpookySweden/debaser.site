# SAME FOR ALL: report

Two people at one moment see one resting map, to the last cell, a second after either of them came. Before, up to 49,779 cells differed (nearly all that are lit).

## What isn't right
1. **Whoever sits still no longer sees the web spread.** A page kept the zoom of the moment it was opened at, so the web grew past its edges while one watched. For everybody to see one map, the resting view is now the whole web as it is at that
   moment, as a page opened now always showed. It is one switch: `RESTS.on` in `cyclical/sim.ts`.
2. **In a page's first nine seconds or so the map has no meetings yet:** no rings round them, and some galaxies by a cell or in another shade: some 850 cells. The list of the hour's meetings is 1 to 2 seconds of work, done in bites. It was so before. Quicker
   means a helper thread for it, which I did not build. The check holds it to its number.
3. **Down by a world's ground most of it is not the same for all.** The time of day goes slowly there from each one's own landing on (97,000 cells), and at 30 pictures a second the clouds differ in 11,758 (before: 11,796). At a sun with its worlds 13 to
   237 cells are left, the glow behind what moves; at 144 pictures a second there and by the ground it is a little MORE than before (74 to 237, 645 to 945).
4. **In a galaxy the view turns by itself** from when one came, so two people left alone look different ways. What they look at is the same (0 cells, looking the same way).
5. **Older checks changed, and why.** Glow, hearth, hearth-ways and the galaxy's map hold pictures to old commits: what changed is switched off or left out there. Two bounds are wider: the threads' step onto a new grid (0.5 to 0.6 of their cells, `cyclical-spread`)
   and the light round a new hole (26 to 28 cells, `map-grows`: two specks of dust behind it). `no-hitch` asked for a set of threads at picture 17; now it asks for the set's own moment.
6. **At 44:52.7 of universe 2484 a black hole stops feeding in one picture** (some 900 cells). It has no fade to lengthen; it belongs with the new holes. Not mended.
7. With motion off the one still picture has the threads standing, not on their way (not measured).
8. Not looked at: a real browser, `npm run verify`, the fleet, PARALLEL's panes, other DETAILs than HIGH, WEIGHT, GASES and HEAT.

## What made them differ, and the mends
| Cause | Cells (32:00, hour's cycle) | Now |
|---|---|---|
| the zoom a page kept from its opening | 49,779, with it alone mended 12,328 | follows the web's spread; a view moved by hand keeps its place, and rolled out all the way it is everybody's again |
| the light along the threads: each set begun when the last was done | some 12,300 | each set is made ahead for a moment of the universe's own, and takes its place at that moment |
| the far specks, the same way | 2 to 6 | with the threads |
| the sparks: a road from the picture each was first drawn in | 4 to 5 | from the moment it set out |
| the colour of a feeding hole's ring: worked out when first looked at (found on the way, not in the first count) | 96 (in 300 x 162) | as its fifth of a window began |
| which of two meetings has its ring: whoever had it before | none seen | the nearest two, on the resting map |

In a galaxy, one switch (`starfieldplus/same-for-all.ts`): the twinkle, the shooting stars, where the worlds are and the galaxy's hour go by the shared clock. In a galaxy 0 cells are left of up to 232.

**Whoever has just come** sees this moment's threads at once; the ones before are made in the first half second, and a glide of a quarter second brings him to where everybody is. No work is heaped into one picture: the first costs what it did (about 0.28 s).

**What it costs** (the processor's own time a picture, mean of 700, `cost.cjs`; a busy machine, so a tenth either way is noise): the hour's cycle 7.39 before and 7.26 now at 20:00, 10.73 and 10.70 at 32:00; the ten minutes' cycle 8.57 and 8.64, 9.36 and 9.46.
In a galaxy -0.04 ms, at a sun +0.11, by the ground -0.06.

## Beside it
- **The step at 44:50:** all the threads of one ink fell a whole tone in one picture, at 44:43 (5,630 cells, now under 881), and with every new set each speck changed its tone at once. Both go over by little now. For that short while a thread's ink lies
  between two of today's: the one place where a still picture is not strictly one that today's map could show.
- **The name that flashes up:** it comes once it has been right for half a second and stands a second at least. At rest its words change place a little more often (at worst 47 times a minute, before 29, in the ten-minute cycle).

## The proof
`Temp/check-same-for-all.cjs`: six moments in both cycles, one who came 1.2 s ago beside one who came long ago at 30 pictures a second with other dice, and one whose page slept: 0 cells. Also a page that was slow, home from a galaxy, the three depths; every
planted fault is seen red. At 600 x 323, on commit 335273674, before the last small mends, as first measured (`MEASURED.md` has the numbers before):

| Cycle | Moment | the same again | other dice, slower machine | ten minutes | thirty minutes | 30 pictures a second | 144 pictures a second | hidden from 40 s to 10 s before |
|---|---|---|---|---|---|---|---|---|
| 10 min | 10:00 | - | 0 of 21,258 | 0 of 21,258 | - | - | - | - |
| 10 min | 20:00 | - | 0 of 25,335 | 0 of 25,335 | 0 of 25,335 | 0 of 25,335 | 0 of 25,335 | 0 of 25,335 |
| 10 min | 32:00 | - | 0 of 27,668 | 0 of 27,668 | 0 of 27,668 | 0 of 27,668 | 0 of 27,668 | 0 of 27,668 |
| 60 min | 20:00 | - | 0 of 25,352 | 0 of 25,352 | 0 of 25,352 | 0 of 25,352 | 0 of 25,352 | 0 of 25,352 |
| 60 min | 32:00 | - | 0 of 27,664 | 0 of 27,664 | 0 of 27,664 | 0 of 27,664 | 0 of 27,664 | 0 of 27,664 |
| 60 min | 44:00 | - | 0 of 16,361 | 0 of 16,361 | 0 of 16,361 | 0 of 16,361 | 0 of 16,361 | 0 of 16,361 |

**Older checks.** Green: darkmatter, no-hitch, one-story, survey, world-clock, black-ending, opening-inside, opening-motion, glow, hearth-ways, galaxy-map, mark-live, map-grows, marks-web, pair-map, light-way, gentle-map, gentle-block, no-bars-2, nopop,
one-life, home-off, seeing, clay, streaks, click-in, red-glow, crashes, sparkle, way-out, near-ways, unlit, wisps, purse, suns-live, rolls (it tries eight galaxies for a ground, not four: which sun one comes out at is chance), ground-words, inside-storm, stretch, cloud-stays; `cyclical-` spread, home-show, websky. (Not all on the very last commit: those touched by the last mends were run again.)
Red here and on `main` alike: `cyclical-dive` (its 12 ms limit, on this machine), `starfieldplus-descent` (a pinned print), `slide` part 4 and `afterglow` part 5 (a kernel against what this machine's compiler makes of it), `nebula-live` (time limits).
Types, lint and tokens are clean.
