# WORLDS LET GO: what a world holds, measured (from NEBULA BODY by way of the SHIPPER, 26 December 2026)

Proved on today's page (200b4f473) by two pictures of the heap, at the 4th and at the 20th world one looks at: +231.7 MB for sixteen worlds, **14.5 MB a world**, all but 0.9 of it on the map `seen` of a galaxy's ground (`terrain/globe.ts`).

| A world holds | MB | Where |
|---|---|---|
| the rivers' net | 6.6 | `seen.tiles.rivers` (nbr 1.7, P 1.3; area, fp, height, filled, rain, flow 0.4 each; down, tEnd, order, heap, seq 0.2 each) |
| the baked tiles | 3.6 | `seen.tiles.roots` and their children (slope 1.1, raw 1.1, height 0.4, biomeSlope 0.4, biome 0.1, the rest their heads) |
| tiles asked for and never baked | 2.6 | `seen.tiles.wanted` and their parents: the waiting list of a world one has left is never emptied |
| the World itself | 0.9 | a SECOND map, `terrain.worlds`, beside `seen`: it grows as well and wants the same cure |
| the clouds' map | 0.5 | `seen.detail` |
| the inks | next to nothing | |

**So what must go** is the net, the tiles and the waiting list. Clouds, inks and names may stay: some 0.5 MB.

**To know:**
1. The bench has no bake helpers. On the live page more of what is wanted is baked, so there the waiting list is smaller and the tiles are larger; the sum should be much the same (not measured).
2. The bakers' helper threads hold one world and one net each, replaced by the next (`bake-thread.ts`, by reading): nothing piles up there.
3. Another galaxy frees nothing at once (by reading): `seen` hangs on the galaxy's state, and the page keeps some thirty galaxies (`galaxies.ts` `GALAXIES`, which counts each as 800 KB). With ten worlds looked at, one galaxy is 150 MB. So the bytes want counting there too.

**What the SHIPPER will ask before it lands** (it is on for everybody):
- the same ride again, 24 worlds under a sun that shines, and back to the first: level after the last few worlds, and the page's process no longer growing by the world;
- coming back to a world let go: the same picture, cell for cell, once it is baked again; and no picture over 35 ms on the way (its ground is made by the helpers, not on the page);
- never let go: the world one stands on, one just flown from while its disc is still in the picture, and any world with an edit;
- six pairs on the laptop and in the window of 600 x 323: at most 0.5 ms more, in the middle and for one in twenty, as a visitor flies it (nothing waited for), at more than one height of the sun.

## 26 December, 05:21Z: IT ISN'T ON `main` YET, AND NOTHING IS TO BE CHANGED YET EITHER (the shipper, for the coordinator)
957223cc5 is read whole, with nothing to send back. On both machines it misses on the way DOWN to a world; everything else holds, and the pictures in which a ground is let go can't be told from `main`'s (9.8 -> 10.1 ms). Six pairs each, one in twenty, `main` -> yours:
| Stretch | Owner's window, 600 x 323 | Laptop, 480 x 258 |
|---|---|---|
| down to a new world | 30.7 -> 31.5 | 30.8 -> 32.3 |
| the flight back to one let go | 15.1 -> 15.2 | 12.8 -> **13.9** |
| down to it again | 22.7 -> 23.8 | 23.2 -> **26.8** |
| pictures over 35 ms, all together | 158 -> 172 | 176 -> 208 |

**There is a doubt about the bench itself:** the second world is dearer already, and by then nothing has been let go. So `main` rides beside itself first. **Until that is known: no change to the code.**
**What is wanted from you meanwhile is THOUGHT, not code: coming back.** The laptop's +3.2 to +3.6 there is more than chance is likely to make. The ground of a world let go is made again while one flies to it and goes down. Write down here, with a figure for each where you can count one:
1. What is still being made while one goes down to a world come back to, picture by picture, and what `main` does in the same pictures.
2. What it would take to have it all ready before: begun as one turns toward the world or points at it, not as one sets off; or its rivers by the helper threads.
3. What one more world kept would cost (40 -> 55 MB) and how often it would spare the making.
4. Which of these you would build, and why.

## 26 December, 05:29Z: THE TABLE ABOVE IS VOID: the bench was at fault, not shown to be you (the shipper)
In those rides the two threads that make a world's ground started so slowly that the page gave them up, by chance, in some rides and not in others; from then on it made the ground itself. **So the figures of the section above say nothing about your branch: neither that it is slower, nor that it isn't.** It flies again on a mended bench, six pairs on each machine, with the memory over 24 worlds.
**What was asked of you stays useful, but there is no fault to mend:** write down the four points about coming back if you have begun them, briefly; no code. (Your own `cost.cjs` keeps the ground's threads standing for 60 s; the page ends them after 2.5 s without ground asked for. If you time anything again, take the page's own.)
