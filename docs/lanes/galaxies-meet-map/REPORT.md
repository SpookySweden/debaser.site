# GALAXIES MEET ON THE MAP: report (2026-12-23)

**To look at** (1920 x 1080, DOT SIZE 4, out of the site's own engine): `film-1-map.mp4` (40 s: the map, the mark, its words, the click, one slow flight, the ride to the end),
`film-2-near.mp4` (20 s: the ride alone, a roll nearer) and `stages.jpg` (five stages large, the first lane's film beside them). Hour 414, minute 21.3, two spirals. The event
runs about 13 times too fast, so the film gives the making 13 times its share of a picture. The cross and the plain letters by it stand in for the page's own arrow and words.

**The switch:** `MEET.on` in `app/lib/backdrops/cyclical/pair-map.ts`, off. Hook, mark and ride are all in that file; `sim.ts` and `dive.ts` only ask it.

## Decided on the way (the brief left them open)
- **Which meetings:** those whose two stand within 20 half lengths as they begin, measured the same for everybody (zoom 24, a 480 x 270 screen): 22 of hour 412's 41; about 100 of 150 over five hours by a first count.
- **Where the two are needs no grains:** it is worked out at once from the moment, so hover, click, dive and picture ask one place. Grains only take the ovals' place once made.
- **Depth:** the visitor comes to its host's depth by the first pass, by its height over the map, not by its zoom as HOOK.md had it: then the wheel and the dive follow too.
- **The mark** goes once you are near (the host 17 cells long, half) and while you ride. No mark where its ring would touch a black hole: the next meeting gets it.
- **The ride is a view, not the map.** The camera comes to zoom 30 to 40 and a lens does the rest (nearer by the camera alone, the two would fade as galaxies going by do). It frames what is
  there now: the bright bodies about half the picture high (0.38 to 0.75 of it over the stages), a little farther as they swing apart, near again for the new galaxy. The wheel goes nearer or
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
- On the map itself, not ridden, tails are still thin, even one step stronger. Between the passes, when the two are farthest apart, the ride's tails are sparse too.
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
| ridden, DOT SIZE 4 | 7.0 (11.5) | 6.6 (10.4) |
| ridden, DOT SIZE 5 | 5.8 (6.9) | 6.7 (9.7) |
| one pair near, 4 | 4.1 (6.4) | 8.2 (11.7): it draws the galaxy's own sky there |
| one pair far, 4 | 3.9 (5.2) | 3.6 (5.2) |
| three near, 4 | 6.0 (9.8) | 4.6 (7.1) |
| three far, 4 | 3.4 (4.7) | 3.2 (4.3) |
| while grains are made, 4 | 7.5 (24.7) | 7.6 (12.4) |

The making adds about 2.5 ms a picture for some four seconds; the picture in which it is done took 18 ms once. (All but the ridden rows were measured before the ride came near; the map's own drawing hasn't changed since.)

CHECKS_HERE