# INTO THE ROPE: report
Branch `claude/into-the-rope`, seen with `?journey=under` alone; the switch `UNDER.on` is off. All numbers and pictures are at **growth 2**, with the newest of `claude/one-more-roll` (e50828fdc) merged in. Look first: `stills/rolls.png` (every roll, today above, new below, at 12:00, 27:00, 34:00), `film/into-and-out.mp4` (19 s, in to zoom 48 and out), `stills/bent.png` (the bend, unbent above).

## What isn't right
1. **One roll past zoom 48 the web is gone in one picture:** 42 in 100 cells lit, then 2. There the map hands over to the galaxy's own sky. The brief leaves that leap out; but with a web behind it, it is far starker than today, so I would not switch this on before it is mended. `leaps.cjs` does not see it: on the way in every picture changes much.
2. **The others on threads:** 76 to 96 in 100 within 8 cells at zoom 4, 64 to 85 at 16, where dice do nearly as well. (Your word of 07:44Z: that is fine.) About a galaxy in a hollow it is 33 in 100: bringing the hair to it costs its few neighbours theirs.
3. **The wait.** On this slow machine the first patch is there 14 s after the page's start (it was 25: only the block's own ripples are made now, 1 to 2 s in place of 15), then some 7 s a depth. Till then today's picture stands. When the wheel takes hold of a neighbour of the one the first patch was made for, that patch is made anew, another 11 s, and till then the one held hangs beside its rope.
4. **The map's own depth changes with it.** The threads' true heights are a small part of what the map has now, so past zoom 2 the galaxies about one are more alike in size, slide less, and stand in other cells than with the switch off. The brief wants it (`keepLifts`); it is a change of the map's look. The pointer names what is drawn.
5. **A great black hole begins to bend what lies behind it all at once.** Over today's black nobody sees that, over a web one does (6,800 of 129,600 cells in one picture). It is the map's own (`sim.ts`), not touched.
6. **"One matter, one ink" is not built:** every galaxy of the map keeps its own colour over the web, in a crowd too.
7. **Deep in, a knot can be a white and gold blaze** (34:00 on the sheet): the inks and the light a depth are those of `web-hairs.ts`, set by eye for the other journey. They come with the new cloths, at the door below.
8. **At 12:00 the first rolls are 88 to 91 in 100 black, as today;** from the fifth on under 90.
9. **Zoom 31 costs 14.3 ms in the widest window** where 14 is asked.
10. **Not seen** in Firefox or Safari, on a graphics card, on the live site or by a person's hand; the helper's memory beyond its kernel (some 190 MB) not measured. The whole suite of checks was not run.

## What one sees
Rolled in, the map's blue threads go out where the web's come up; at first only the layer about the map's own plane, so thread comes on thread, then the depth opens before and behind. Ropes, strands, hairs, black between, and the galaxy one steers at on one of them. The map's black holes bend the web round themselves: nobody built that.

| Black cells in 100 at 27:00, a roll each, from true zoom 2.4 to 136 | |
|---|---|
| today | 86 87 90 94 97 99 99 99 99 99 99 99 99 98 98 99 99 99 99 |
| new | 81 76 77 68 64 68 69 63 64 62 66 59 61 65 64 67 72 73 69 |

## The bend at growth 2
**The one steered at stands on its strand at every roll: 210 of 210 within 3 cells, and all at 0.0** (three galaxies on threads, 12:00, 27:00 and 34:00, in and out, once the hand has rested two seconds after its first roll; a strand is the 15 in 100 cells with most light standing out).
**No cloth is drawn or pressed by a quarter:** drawn at most 1.19, pressed to 0.83, over 40,000 places at each of four depths for four galaxies; nothing turned over. **Distance left for the one steered at: none;** in a hollow 0, 3 and 0 cells at zoom 4, 16 and 48.
| cycle 480, 27:00, cells at 600 x 323 | zoom 4 | 16 | 48 |
|---|---|---|---|
| others on threads, bent: the middle one | 2.0 to 3.6 | 1.0 to 5.7 | 0 to 1 (4 of them) |
| within 8, of 100 | 76 to 96 | 64 to 85 | 100 |
| dice, the middle one | 3 to 4 | 4 to 10 | 4.5 to 6 |

At growth 2 map and web lie farther apart, a whole crowd of galaxies beside its rope. What it took: the first look is wider (18 cells of the map), so the crowd draws the rope over together; the one steered at comes to its rope at the whole map's level already, for a patch cannot move cloth that far within its own rim; and each finer level looks for the cloth where it lies before the bend (it had looked where it would lie after, and found nothing at depths 4 and 5).
**The bend's own door:** `shiftAt(levels, place, depth)` in `under-bend.ts`: a place of the web and a depth in, how far cloth is moved there out. `out-bend.ts` goes on with `levelOf` as it did (`alone`), a little stricter now: slopes along and across count together. Its lane's check holds with it.

## The map spreads: depth 5
The map draws its places apart as the hour runs, its sizes not: 1 at 4:48, 2.8 at 27:00, 3 at 35:00. So its zoom 48 is a 134th of a map at 27:00: depth 4.5. The web goes by the true width, the change-over (1.5 to 4) too, and depth 5 is made for the last rolls (agreed).

## How
- **The bend is one smooth field over places** (`under-bend.ts`), so no thread can break or double. Level 1 is the whole map's; each patch adds one of its own, nothing at its rim.
- **A chain of patches keeps its bend** as the hour runs, so a galaxy's piece of cloth stays its own; what the galaxy moves meanwhile the page adds for the whole patch.
- **The door for finer cloth** (`under-hairs.ts`: `nearer`, `strewn`): a place, a depth, a minute, a bend in; points with light and ink out.
- **Small changes outside `under-*`:** `web-ripples.ts` (the block's ripples alone: an option), `sim.ts` (one import, one place in `renderPane`), `web-door.ts` and `OmegaJourney.tsx` (the switch), `web-thread.ts` (a helper of its own), `web-hairs.ts` (how many points: an option), `web-cast.ts` (a layer's budget: an option). Left out, all is as before.

## The cost (4 slow processors, nothing beside it; ms, the middle picture, in brackets the longest)
| zoom | 384 x 216: today | new | 480 x 258: today | new | 600 x 323: today | new |
|---|---|---|---|---|---|---|
| 1.4 | 2.8 | 5.9 (9) | 3.6 | 7.5 (8) | 4.9 | 10.9 (12) |
| 3.3 | 2.9 | 6.8 (7) | 2.8 | 6.1 (6) | 4.2 | 8.2 (9) |
| 13 | 2.4 | 5.8 (6) | 3.3 | 8.0 (12) | 3.7 | 9.2 (10) |
| 31 | 3.5 | 12.1 (15) | 3.8 | 13.0 (16) | 4.2 | **14.3** (17) |
| 48 | 3.2 | 9.0 (10) | 3.5 | 9.8 (11) | 3.2 | 9.3 (10) |

Asked: 14 in the middle, 18 at the longest. The longest of all was 17.5, at zoom 25. At a cycle of 10 minutes (480 x 258): 7.2, 7.2, 8.1, 12.4 and 10.5, the longest 15.4.

## Proved
- `Temp/check-omega-under.cjs`, all claims, 140 s: off is OMEGA's own picture, cell for cell, and none of its files is fetched; on, at the whole map with the web ready beneath: the same; the steered one on its strand; no roll loses more than 10 in 100 lit cells against the one before, none is over 86 black (27:00); the pointer names the same at 1,012 places with the web and without it, 0 of 2,061 galaxies' cells differ; no leap while patches come or the hour runs; 4:00, 36:30, WEIGHT, no helper: today's; rolled in over a void before there was a web: it comes; motion off: a picture a roll.
- **Its seven planted faults** (five of the brief's, two more) are each seen red.
- `Temp/INTO-THE-ROPE/drive.cjs`, the page in Chrome on mock data: 65 to 74 in 100 cells lit deep in, today 20 to 22; no error; without the address none of its files.
- The film: one leap, at 0.6 s on the whole map, before the first roll: the map's own, for it spreads in steps of a 512th (the same three in 7 s with the switch off, to the cell). It stands for 1.1 s, the rest at the end of the way in.
- `check-omega-web-depth.cjs`, `check-omega-out.cjs`, `check-omega-survey.cjs` hold after the merge.
- `npm run verify` passes, here and in a fresh clone (there after `npx next typegen`, for a new copy has not got Next's own types yet); Google's fonts by the repository's stand-in.
- **For whoever runs the benches:** they keep what the helper made in `Temp/WEB-DEPTH/kept` (not in git), anew after every change of its files. It came to 50 GB in three hours here and filled the disk; its `under-*` and `run-*` files can go at any time.
