# NEW GROUND, piece A: the net
**What he sees:** the same ground, calm. Coming down, sliding along and going up, the lines of the hills stay on the hills: no line slides over the land, none splits in two, and what is new rises where it belongs. Standing still, nothing changes at all.

Look at: `film-A.mp4` (film 4's three flights with the net) · `before-and-new-A.png` (old left, new right, in pairs) · `worlds-A.png` (every kind of world, the same way).

## Not met, first
1. **Sand, coming down near the ground: 3.5% of the edges still wander; the limit is 2 and STEADY's bench had 1.2.** Paper had 8.7. It is the one number of the 36 on the three flights that misses both the limit and the bench. Finer maps bring it to 2.3 at four times the pieces (14 ms): not taken.
2. **The time isn't settled.** On the machine I work on, at 384 x 216, four runs differ by up to 2 ms. The last and quietest, middle picture / one in twenty (aim 9 / 13):

| | net | paper as it was |
|---|---|---|
| green 1.012 | **9.5 / 13.3** | 10.2 / 15.9 |
| green 1.05 | 8.9 / 12.2 | 8.5 / 12.2 |
| green 2.2 | 7.3 / 9.4 | 5.6 / 8.6 |
| sand 1.012 | 5.0 / 6.1 | 6.3 / 7.5 |
| sand 1.5 | 7.8 / 9.1 | 7.8 / 9.1 |
| **coming down, green** | **13.4 / 22.2** | 8.5 / 12.8 |

   So: near the green ground on the edge, coming down well over, and slower than paper there. **The laptop decides: please run `node Temp/new-ground/laptop.cjs` there** (no answer in FEEDBACK.md yet).

**So I did not begin piece B.** The brief opens it "only if A stands", and B adds light on top of a time that is already at its edge. Decide on 1 and 2 first.

## Measured (STEADY's meter, 480 x 270, old and new)
What changes in one picture, % of the land (POP) / edges that wander, %:

| | from orbit | 0.3 to 0.05 | under 0.05 | sliding | worst single picture |
|---|---|---|---|---|---|
| limit | 0.9 / 3.5 | 1.0 / 4 | 0.8 / 2 | 0.25 / 2 | |
| green, old | 1.28 / 3.4 | 1.26 / 3.8 | 2.43 / 6.0 | 0.38 / 3.0 | 5.8% |
| **green, new** | 0.14 / 1.2 | 0.12 / 1.5 | 0.30 / 1.3 | 0.10 / 0.9 | 0.7% |
| sand, old | 2.11 / 5.1 | 2.98 / 7.7 | 0.98 / 8.7 | 0.27 / 6.4 | 6.8% |
| **sand, new** | 0.10 / 1.4 | 0.25 / 3.8 | 0.26 / **3.5** | 0.06 / 1.4 | 0.8% |
| evening, old | 1.21 / 4.5 | 2.17 / 4.6 | 2.90 / 6.1 | 0.54 / 4.5 | 15.1% |
| **evening, new** | 0.06 / 1.8 | 0.22 / 0.9 | 0.47 / 1.2 | 0.14 / 0.8 | 2.6% |

- Flicker (BLINK) is inside its limits everywhere.
- Drawn near the ground, moving / sliding: green 13.0 / 10.7 (paper 14.5 / 10.9: **a little under**, the gate asks for as much), sand 7.2 / 8.5 (paper 7.1 / 5.9).
- At rest: 0 cells change in a second (two views). Most pieces 9,464 in the five standing views; about 18,000 for moments while coming down.
- ONE LAND, counted only (a gate from C on): pieces lost on the way down: green 13 of 267, sand 10 of 213, ice 5 of 322, walls among them; come from nowhere: 0 of 126, 0 of 102, 1 of 131. Not run on old paper; the twelve worlds of each kind not done.

## Worse than before, in words
- **From orbit and from the middle heights the hills read flat.** Paper's contour rings are gone (B takes them off anyway) and B's light isn't there yet. Until B, A by itself is a plainer planet.
- Slopes turned from the sun are less often in shade near the ground than in paper: fewer dark sides.
- A wall's light changes in upright strips a few cells wide, seen close to.
- Thin broken hairs on very gentle ice; short "drips" under a dark crater wall on the airless world; a few thin upright marks in the lower left corner of ice at 1.05; single short scraps on the green slope left of the lake.
- Lakes break into small ones in the finer maps from orbit.

## Found late, by looking at the film
A line through sea and land, a dark scrap at the picture's foot, posts on a hillside and a black notch in the planet's rim were still in the film while every number was green. One cause for most: the net fills each column upward and trusted the order of the pieces; no order is right for every column. Now a gap that no step explains stays open until the land that belongs in it comes. The check now also measures the longest line one cell wide (at most 18 rows; a real cliff seen from its edge gives 15; the planted fault 70).

## Proved
- In a fresh clone: `Temp/check-new-ground.cjs`, and its five planted faults, each seen red ("split back" only just: 1.1 against 0.9). A sixth, the wrong order of laying, is no longer flown: the open gap heals it.
- Switch off: the same sky as `main`, cell for cell, in all scenes of `same-sky.cjs` (1,604 pictures, STARFIELDPLUS among them).
- On GitHub's computers (the fleet): typecheck, lint, tokens, `check-paper-land.cjs`, and the build and start with the switch ON.
- `GROUND.on` is off.

## Not proved, not done
- **Not seen in a real browser at the ground.** The switch-on run opens the sky view, and its picture could not be fetched from here. Everything I looked at is the bench's pictures.
- Heat, gases and heavy worlds, and a second sun, were not looked at.
- `Temp/check-paper-fast.cjs` fails three claims: it needs `Temp/paper-fast/walls.cjs` and `count.cjs`, never pushed on claude/paper-fast. Not mine, not touched.
- Two throwaway branches, `fleet/NEWGROUND-…`, are still on GitHub: deleting them is refused from here. They can go.
- For piece 0 I ran the switch-on build in a throwaway copy with the script's "only on GitHub" flag set by hand. This time it went through the fleet, as it should.

## Decided
- No drawn contour lines from orbit in A: only tones.
- Sand near the ground keeps each piece to its own map, a little coarser: half the pieces, whole lines.
- Room is left for C: each corner carries its height and how much more it is to rise.
