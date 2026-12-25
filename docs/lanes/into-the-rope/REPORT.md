# INTO THE ROPE: report
Branch `claude/into-the-rope`, seen with `?journey=under` alone; the switch `UNDER.on` is off. All numbers and pictures are at **growth 2** (your word of 09:23Z). Look first: `stills/rolls.png` (every roll, today above, new below, at 12:00, 27:00, 34:00), `film/into-and-out.mp4` (19 s, in to zoom 48 and out), `stills/bent.png` (the bend, unbent above).

## What isn't right
1. **One roll past zoom 48 the web is gone in one picture:** 42 in 100 cells lit, then 2. There the map hands over to the galaxy's own sky. The brief leaves that leap out; but with a web behind it, it is far starker than today, so I would not switch this on before it is mended. `leaps.cjs` does not see it: on the way in every picture changes much.
2. **"Within 3 cells at every zoom": 208 of 210 rolls,** the other two 3.6 cells, both at 12:00. (Three galaxies on threads, three ages, in and out; a strand is the 15 in 100 cells with most light standing out.) In a hollow it is less: 1 to 9 cells in the stills.
3. **The others on threads:** 80 to 95 in 100 within 8 cells at zoom 4, 53 to 75 nearer in, where dice do as well. (Your word of 07:44Z: that is fine.)
4. **The cloth is drawn by more than a quarter in one place of sixteen:** 1.28, for the galaxy in a hollow; for the three on threads at most 1.17. Pressed to 0.83 at the least. Nothing is turned over.
5. **The wait.** On this slow machine some 25 s from the page's start: 15 s the cycle's ripples, 8 to 11 s the first patch; then 7 to 8 s a depth. Till then today's picture stands. When the wheel takes hold of a neighbour of the one the first patch was made for, that patch is made anew, another 8 to 11 s, and till then the one held hangs beside its rope.
6. **The map's own depth changes with it.** The threads' true heights are a small part of what the map has now, so past zoom 2 the galaxies about one are more alike in size, slide less, and stand in other cells than with the switch off. The brief wants it (`keepLifts`); it is a change of the map's look. The pointer names what is drawn.
7. **A great black hole begins to bend what lies behind it all at once.** Over today's black nobody sees that, over a web one does (6,800 of 129,600 cells in one picture). It is the map's own (`sim.ts`), not touched.
8. **"One matter, one ink" is not built:** every galaxy of the map keeps its own colour over the web, in a crowd too.
9. **Deep in, a knot can be a white and gold blaze** (34:00 on the sheet): the inks and the light a depth are those of `web-hairs.ts`, set by eye for the other journey. They come with the new cloths, at the door below.
10. **At 12:00 the first rolls are 88 to 91 in 100 black, as today;** from the fourth on under 90.
11. **Not seen** in Firefox or Safari, on a graphics card, on the live site or by a person's hand; the helper's memory beyond its kernel (some 190 MB) not measured. The whole suite of checks was not run.

## What one sees
Rolled in, the map's blue threads go out where the web's come up; at first only the layer about the map's own plane, so thread comes on thread, then the depth opens before and behind. Ropes, strands, hairs, black between, and the galaxy one steers at on one of them. The map's black holes bend the web round themselves: nobody built that.

| Black cells in 100 at 27:00, a roll each, from true zoom 2.4 to 136 | |
|---|---|
| today | 86 87 90 94 97 99 99 99 99 99 99 99 99 98 98 99 99 99 99 |
| new | 80 76 77 68 64 67 69 61 61 65 62 65 61 63 62 64 70 71 68 |

## The bend at growth 2
Cycle 480, 27:00, cells at 600 x 323; the steered one is at 0 in all nine stills of the three on threads.
| | zoom 1 | 4 | 16 | 48 |
|---|---|---|---|---|
| others on threads, bent: the middle one | 1.4 | 2.2 to 2.8 | 5.7 to 7 | 8 to 22 (3 to 4 of them) |
| within 8, of 100 | 90 (unbent 86) | 80 to 95 | 53 to 59 | 33 to 75 |
| dice, the middle one | 9 | 3 to 4 | 5 to 10 | 5 to 6 |

At growth 2 map and web lie farther apart, a whole crowd of galaxies beside its rope. What it took: the first look is wider (18 cells of the map) and the crowd draws the rope over together; and the one steered at comes to its rope at the whole map's level already, for a patch cannot move cloth that far within its own rim.

## The map spreads: depth 5
The map draws its places apart as the hour runs, its sizes not: 1 at 4:48, 2.8 at 27:00, 3 at 35:00. So its zoom 48 is a 134th of a map at 27:00: depth 4.5. The web goes by the true width, the change-over (1.5 to 4) too, and depth 5 is made for the last rolls (agreed).

## How
- **The bend is one smooth field over places** (`under-bend.ts`), so no thread can break or double. Level 1 is the whole map's; each patch adds one of its own, nothing at its rim.
- **A chain of patches keeps its bend** as the hour runs, so a galaxy's piece of cloth stays its own; what the galaxy moves meanwhile the page adds for the whole patch.
- **The door for finer cloth** (`under-hairs.ts`: `nearer`, `strewn`): a place, a depth, a minute, a bend in; points with light and ink out.
- **Small changes outside `under-*`:** `sim.ts` (one import, one place in `renderPane`), `web-door.ts` and `OmegaJourney.tsx` (the switch), `web-thread.ts` (a helper of its own), `web-hairs.ts` (how many points: an option), `web-cast.ts` (a layer's budget: an option). Left out, all is as before.

## The cost (4 slow processors, nothing beside it; ms, the middle picture, in brackets the longest)
| zoom | 384 x 216: today | new | 480 x 258: today | new | 600 x 323: today | new |
|---|---|---|---|---|---|---|
| 1.4 | 2.9 | 6.0 (6) | 3.9 | 8.6 (9) | 4.0 | 8.9 (9) |
| 3.3 | 2.5 | 5.8 (6) | 3.6 | 7.7 (8) | 5.1 | 9.9 (11) |
| 13 | 2.6 | 6.2 (7) | 3.3 | 7.9 (8) | 2.9 | 7.4 (8) |
| 31 | 3.4 | 12.6 (14) | 3.8 | **14.9** (17) | 3.9 | 13.0 (15) |
| 48 | 2.9 | 7.6 (8) | 3.5 | 10.0 (11) | 3.2 | 9.3 (10) |

Asked: 14 in the middle, 18 at the longest. Zoom 31 is dearest because three depths lie over one another there. A cycle of 10 minutes was measured only before growth 2.

## Proved
- `Temp/check-omega-under.cjs`, all claims, 140 s: off is OMEGA's own picture, cell for cell, and none of its files is fetched; on, at the whole map with the web ready beneath: the same; the steered one on its strand; no roll loses more than 9 in 100 lit cells against the one before, none is over 86 black (27:00); the pointer names the same at 1,012 places with the web and without it, 0 of 2,057 galaxies' cells differ; no leap while patches come or the hour runs; 4:00, 36:30, WEIGHT, no helper: today's; rolled in over a void before there was a web: it comes; motion off: a picture a roll. The limits of the strand's claim are mine: nineteen rolls in twenty within 3 cells, none past 6.
- **Its seven planted faults** (five of the brief's, two more) are each seen red.
- `Temp/INTO-THE-ROPE/drive.cjs`, the page in Chrome on mock data: 64 to 72 in 100 cells lit deep in, today 20 to 22; no error; without the address none of its files.
- The film: no leap; it stands for 1.1 s, which is the rest at the end of the way in.
- `check-omega-web-depth.cjs`, `check-omega-out.cjs`, `check-omega-survey.cjs` held just before growth 2; after that only `under-*` files were changed.
- `npm run verify` passes, here and in a fresh clone (there after `npx next typegen`, for a new copy has not got Next's own types yet); Google's fonts by the repository's stand-in.
