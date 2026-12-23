# GALAXIES MEET ON THE MAP: report (2026-12-23)

**To look at** (1920 x 1080, DOT SIZE 4, out of the site's own engine): `film-1-map.mp4` (40 s: the map, the mark, its words, the click, the ride to the end) and
`film-2-near.mp4` (20 s: the same meeting from near). Hour 412, minute 21.5, two spirals. The event runs about 13 times too fast, so the film gives the making 13 times
its share of a picture. The cross and the plain letters by it stand in for the page's own arrow and hover words.

**The switch:** `MEET.on` in `app/lib/backdrops/cyclical/pair-map.ts`, off. Hook, mark and ride are all in that file; `sim.ts` and `dive.ts` only ask it.

## Decided on the way (the brief left them open)
- **Which meetings:** those whose two stand within 20 half lengths as they begin, measured the same for everybody (zoom 24, a 480 x 270 screen): 22 of hour 412's 41; about 100 of 150 over five hours by a first count.
- **Where the two are needs no grains:** it is worked out at once from the moment, so hover, click, dive and picture ask one place. Grains only take the ovals' place once made.
- **Depth:** the visitor comes to its host's depth by the first pass, by its height over the map, not by its zoom as HOOK.md had it: then the wheel and the dive follow too.
- **The mark** goes once you are near (the host 17 cells long, half) and while you ride. No mark where its ring would touch a black hole: the next meeting gets it.
- **The ride** goes as near as shows both at their farthest (zoom 22 to 40), says ESC OR DRAG TO LEAVE for six seconds, and ends when the last tail is home. The wheel keeps the ride.
- **Rolling in:** a galaxy in a meeting keeps its grains to zoom 41 (others begin to turn into their own sky at 22), or the show would vanish as you came near.

## Mended from the last report
- **Brackets:** the two shells are wide and soft now (`FOLD.shell`), no longer two lines.
- **The new galaxy's edge** thins out grain by grain (`loose` in `stamps.ts`), no lattice.
- **Slices:** the longest is 0.8 to 1.1 ms (each slice's best of six makes). On a cold start here single slices still took 3 to 6 ms, a different one each time.

## Not beautiful yet, or not right
- Tails are still thin on the map, even one step stronger.
- On the page the list of meetings takes a while to make after opening (11 s here); if a meeting is on just then, its two hop to their places once.
- MEDIUM shows 16 and LOW 5 of the 47 meetings HIGH has over three hours: the rest have a galaxy with no dot there. Those they show are at HIGH's minute and place.
- Inside a galaxy nothing of a meeting shows, and going into the lighter after they are one is not possible: the pointer finds the other.
- A galaxy that is left still has its old inside when you go in.

- **COMPARE:** the brief wants it to find a galaxy in a pair. OMEGA on `main` has nothing by that name, so nothing was hooked; whoever builds it asks `pairPlace`.
- Reduced motion: its one still picture may take up to a second longer while a pair is on it.

## Speed (this cloud machine, `Temp/galaxies-meet-map/laptop.cjs`, the middle picture; the laptop has not said yet)
| DOT SIZE 4 | switch on | `main` |
|---|---|---|
| one pair near | 4.1 ms | 8.2 ms (it draws the galaxy's own sky there) |
| one pair far | 3.9 | 3.6 |
| three near | 6.0 | 4.6 |
| three far | 3.4 | 3.2 |
| while grains are made | 7.5, the slow ones 24.7 | 7.6, the slow ones 12.4 |

DOT SIZE 5 is alike (three near 4.5 against 3.9); its `making` was not reached here. The grains add about 2.5 ms a picture for some four seconds; the picture in which they are done took 18 ms once.

## Checks
- `Temp/check-omega-pair-map.cjs`: 10 claims, 16 planted faults, each seen red. `check-omega-pair-draw`: 12 claims, 13 plants red.
- Switch off against `main`: 1,604 pictures in 27 scenes, STARFIELDPLUS too, not a cell apart (the web and the fall again on the last code). With it on they differ, as they must.
- The laws check on the real page, 726 cells: switch off, and on in a copy: both 710 hold, 16 red and known, none new.
- `npm run verify` passes. `checks:changed`: 149 of 153. `check-floating-player`, `check-starfieldplus-descent` and `check-starfieldplus` (its 8 ms limit: 8.3 here, 8.1 on `main`) are red on `main` too; `check-starfieldplus-grand` was red beside others, green alone.
- `check-cyclical-fold` held the shells to 45 degrees; it now holds them to `FOLD.shell.half`, as the brackets had to go.
- A fresh-eyes review found one must-fix (a meeting come upon after it was over was never made to its end): mended, with a plant.

**Not proved:** speed on Luke's machines; the mark and the ride by hand in a browser (the check and the film press the engine's own click).
