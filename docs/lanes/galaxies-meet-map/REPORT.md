# GALAXIES MEET ON THE MAP: report (2026-12-23)

**To look at** (1920 x 1080, DOT SIZE 4, out of the site's own engine, **at the pace of the page at CYCLE 10**): `film-1-map.mp4` (102 s: the map, the mark, its words, the click, one
slow flight, the ride to the end), `film-2-near.mp4` (92 s: the ride alone, a roll nearer), `stages.jpg` (five stages large, the first lane's film beside them). Hour 414, two spirals.
The cross and the plain letters by it stand in for the page's own arrow and words.

**How long it lasts,** first touch to one galaxy: **8 minutes at CYCLE 60, 80 seconds at CYCLE 10** (half of that for meetings that begin after the turn); then 2:24, or 24 seconds, while the tails
fall home. At CYCLE 10: 20 s to the first pass, 22 s to the second, 24 s until the hearts are one, 14 s to settle.

**What was jarring** (Luke, on the film of 891639e8), measured as how much the picture changes in a thirtieth of a second (mean brightness a cell):
- That film ran 2.7 times as fast as he will ever see it, and changed by up to 9.9. Now at most 3.6, 1.5 in the middle, and no body goes more than 0.13 of its length in half a second. A check holds it (under 4).
- **In and out twice:** now one way in, then one distance from the first pass on, chosen so that the whole swing just fits, the middle still; one drift nearer (1.6 times, over 38 s) as they become one.
- **The arms** stay, and thin out over the whole swing. The two also swing less far apart (1.4 to 2 disc widths, before 1.8 to 3).
- **The boiling** was no fresh dealing: each grain has its own path. They wound up to one and a half turns round the heart while falling; now 0.7 at most, and fewer stand beside each just then.
- **The colours** keep their causes (the galaxies age; new suns burn blue; then they age on). The fire comes over 14 s and goes over 19, from the hearts outward, a few suns at a time.

**The switch:** `MEET.on` in `app/lib/backdrops/cyclical/pair-map.ts`, off. Hook, mark and ride are all in that file; `sim.ts` and `dive.ts` only ask it.

## Decided on the way (the brief left them open)
- **Which meetings:** those whose two stand within 20 half lengths as they begin, measured the same for everybody (zoom 24, a 480 x 270 screen): 22 of hour 412's 41; about 100 of 150 over five hours by a first count.
- **Where the two are needs no grains:** it is worked out at once from the moment, so hover, click, dive and picture ask one place. Grains only take the ovals' place once made.
- **Depth:** the visitor comes to its host's depth by the first pass, by its height over the map, not by its zoom as HOOK.md had it: then the wheel and the dive follow too.
- **The mark** goes once you are near (the host 17 cells long, half) and while you ride. No mark where its ring would touch a black hole: the next meeting gets it.
- **The ride is a view, not the map.** The camera comes to zoom 30 to 40 and a lens does the rest (nearer by the camera alone, the two would fade as galaxies going by do). The wheel goes nearer or
  farther and the ride goes on. ESC, a drag or an arrow lets go, and the lens draws back in about a second.
- **Seen near, tails and bridge have more grains:** a grain thrown out of its galaxy has up to five beside it, and faint ones are lifted. On the map they are as they were.
- **Beside a ride** the other galaxies are small and at under half their light (the flat balls were dwarfs, blown up by the lens); the far lights behind are twice as bright.
- **It ends** when the last tail is home, or before a black hole begins to pull the new galaxy in. That was the last second of the earlier film: that galaxy's hole took it right after the meeting.
- **Rolling in:** a galaxy in a meeting keeps its grains to zoom 41 (others begin to turn into their own sky at 22), or the show would vanish as you came near.

## Mended from the last report
- **Brackets:** the two shells are wide and soft now (`FOLD.shell`), no longer two lines.
- **The new galaxy's edge** thins out grain by grain (`loose` in `stamps.ts`), no lattice.
- **Slices:** the longest is 0.8 to 1.1 ms (each slice's best of six makes). On a cold start here single slices still took 3 to 6 ms, a different one each time.

## Not beautiful yet, or not right
- On the map itself, not ridden, tails are still thin, even one step stronger. 
- Many meetings throw small tails: the films show one of the best of eight hours.
- On the page the list of meetings takes a while to make after opening (11 s here); if a meeting is on just then, its two hop to their places once.
- MEDIUM shows 16 and LOW 5 of the 47 meetings HIGH has over three hours: the rest have a galaxy with no dot there. Those they show are at HIGH's minute and place.
- Inside a galaxy nothing of a meeting shows, and going into the lighter after they are one is not possible: the pointer finds the other.
- A galaxy that is left still has its old inside when you go in.

- **COMPARE:** the brief wants it to find a galaxy in a pair. OMEGA on `main` has nothing by that name, so nothing was hooked; whoever builds it asks `pairPlace`.
- Reduced motion: its one still picture may take up to a second longer while a pair is on it.

## Speed (this cloud machine, `Temp/galaxies-meet-map/laptop.cjs`, the middle picture in ms, the slow one in brackets; the laptop has not said yet)
| | switch on | `main` |
|---|---|---|
| ridden, DOT SIZE 4 | 5.7 (7.6) | 7.1 (9.2) |
| ridden, DOT SIZE 5 | 4.9 (6.6) | 6.2 (9.7) |
| one pair near, 4 | 4.1 (6.4) | 8.2 (11.7): it draws the galaxy's own sky there |
| one pair far, 4 | 3.9 (5.2) | 3.6 (5.2) |
| three near, 4 | 6.0 (9.8) | 4.6 (7.1) |
| three far, 4 | 3.4 (4.7) | 3.2 (4.3) |
| while grains are made, 4 | 7.5 (24.7) | 7.6 (12.4) |

The making adds about 2.5 ms a picture for some four seconds; the picture in which it is done took 18 ms once. (All but the ridden rows were measured before the ride came near; the map's own drawing hasn't changed since.)

## Checks (on commit 4ee06e04d with the newest `main` in it; the last commit changes only this report)
- **From a fresh clone of the pushed branch:** `check-omega-pair-map` 11 claims, all 23 planted faults seen red; `check-omega-pair-draw` 12 claims, all 13 red; `check-cyclical-fold` ok.
- **Switch off:** `same-sky` against `main`: 1,604 pictures in 27 scenes, the same cell for cell. `npm run verify` passes.
- **Switch on:** the site built and served here (`Temp/galaxies-meet-map/built.cjs`): the mark, its words, the click, the ride, ESC, no error. The laws: 726 cells, 710 hold, 16 red and already known, 0 new.
- **`checks:changed`: 153 of 157.** The four that are red are red on `main` here too:
  - `check-floating-player` and `check-starfieldplus-descent`: the same failure on both.
  - `check-starfieldplus`: a time limit. Red on both, though not always at the same limit (here 8.8 ms against 8; `main` at DUST LIGHT).
  - `check-starfieldplus-grand`: a 17 ms limit. By turns, four times each: here red 4 of 4 (16.8 ms on average), `main` red 3 of 4 (16.4 ms). Too close to tell apart on this machine; worth one run alone at home.
- **Not proved:** the speed on Luke's own machines, and whether it is calm enough for Luke's eye.
