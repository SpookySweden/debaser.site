# A HAND ON A WORLD: report of the first session (2026-12-23, steps 1 to 4, film A)

**It works in the site, and it is off** (`HAND.on` in `terrain/hand/switch.ts`; nothing Luke sees has changed). `film-a.mp4`, 72 s, is for him.

**What he will see:** near the ground of a world, `[ HAND ]` stands at the left. With it on: a dotted ring on the land under the pointer; left pours, right takes back; RAIN, SAND, RAISE ROCK, LOWER, LAVA, FROST, SEEDS, FIRE (keys 1 to 8); the wheel sets the width, the middle button and the arrows move the view, ESC ends it. Rain runs down the real slopes, a dam gathers a lake behind it, lava stiffens in the lake.

## What is not right yet, or is his to judge
1. **From high up his lake is small.** At 1.02 radii it is plain; at 1.05 a lake 200 places long is a wide place in the river; at 1.16 it was gone: smaller than one sample of the picture, like the rivers there. The brief's "up to orbit: it is there" holds only for bigger works.
2. **A dam takes patience.** The country there is gentle (3 whole amounts a place, the bench had 72), so a dam must be long, and the lake needs about a minute. The film shows that part five times as fast, and says so.
3. Rock and heaps look steep: the ground is drawn five times as tall as it is. I made sand and soil lie three times flatter than on the bench for that.
4. The ring climbs over a dam and looks like a tall hoop there.
5. Poured water does not dry up in the sun and no rain falls by itself (the bench has both). With them no tile could ever sleep, and his lake would not be there tomorrow. What boils off is booked as "in the sky" and stays there.
6. The river below a dam stays full.

## Proved: `node Temp/check-omega-hand.cjs` (13 claims, about a minute), `--plants` (18 faults, each seen red)
| Brief's claim | What came out | Fault seen red |
|---|---|---|
| 1 totals | water, sand, rock exact over 900 steps, eight hands; also with only five tiles that may wake; silt over a border grain for grain | a slide that loses a grain; an outflow not booked; another way of dividing |
| 2 no stroke | 0 cells differ, six kinds of world, three heights, tiles awake under it | one unit |
| 3 sleep | asleep till woken, and 145 tiles kept awake by force: the same number after 6,280 steps | a tile not woken by its neighbour |
| 4 river | as deep after 3,000 steps, nothing runs over to the sleeping side | no water from the sleeping side |
| 5 cube's edge | lakes over two edges and a corner lie level to 15 of 1024 over 65 places | the edge as a wall |
| 8, half of it | a lake is seen from 1.05 radii where it was poured (12 cells differ). Closed and opened again: second session | the far levels left out |
| 10 flicker | 0.000 cells in a hundred go to and fro after rain and lava, as on untouched ground. **Measured without clouds and with the sun's glitter held** | a height that jumps |
| 11 work | nought tiles made or told once all sleeps, and the helper has no timer | (with 10) |

Beside these: a dam gathers a lake; heaps are round, dry ditches close, lava, frost and fire end; the same land wherever its tiles lie in memory; a wide hand drawn far never fills the pool; a picture that went away in the middle of a pour is told how it ended. Claims 6, 7 and 9 need strokes: second session.

- **Off is `main`:** against today's `main`, 26 of the 27 scenes of `same-sky.cjs`, 1,555 pictures, cell for cell. The 27th (`edit`: "no card opened") fails on `main` against itself too, so it says nothing.
- **In a real browser** (`Temp/hand/browser.cjs`, development server, switch on): all ten things pass: the key, the ring, pouring, the view standing still, wheel, middle button, ESC, no error. My first run of it was green over a picture with no ground in it (the harness had picked a world whose sun was dead); it now stops when there is no ground.
- **Built with the switch on** (`Temp/switch-on.cjs`, here): it builds, starts, 31 pictures drawn, no error. That start does not open the hand; the hand itself was driven on the development server only.
- `npm run verify` passes. `checks:changed`: 137 of 144 at first. Two were mine and are mended (three keys without an explanation; an exported list that slowed `facePoint`). Four are red on `main` on this machine too: `check-starfieldplus-descent`, `check-starfieldplus-grand`, `check-floating-player`, and `check-starfieldplus` (a speed bound this machine misses). `check-cyclical-prefetch` was red once under load and green run again.
- **A fresh review, twice.** First three must-fix faults (a grain of sand made at a border; a wide hand drawn for three seconds broke the hand; a picture that went away kept a half-finished land). Then, of those mends it found nothing, but two more in the slides added since (the land hung on which tile woke first; a dent closed beside a tile awake and not beside one asleep). All five are mended, each with a claim and a fault. The last two mends, and a third cause I found behind them, have no second reader: only the claims.
- FEEDBACK.md's three cures are in.

## Speed: not on the laptop
On this cloud machine, the bench's own land, 256 tiles awake: **about 1.0 ms a step, the bench about 3.1: 0.31 to 0.36 of it** in several runs (this land has 14% more wet places). By that share the laptop's 5 ms become about 1.7. Real country is cheaper: 0.1 to 0.4 ms after a stroke. No second helper was needed. What brought it: water, slides and slow laws take turns, one a step; rows without water are passed over; no division; the rims lie side by side in memory.
**Please run on the laptop, alone:** `node Temp/hand/laptop.cjs` (a step, and what a picture costs while he pours, at 600 x 323). Here, by the scene's own drawing at that size, a picture in the middle took 7.7 ms untouched and 11.8 while he pours, the slowest 5% 19 and more, one 71 (I did not find out what that one was busy with). So whether pouring keeps 16.7 ms on the laptop is **not known, and I would not count on it.** The hand's own share of a picture is held to about 2 ms, but the ground is drawn whole while it changes, not a share at a time as at rest.

## Defaults I took
- A place is the middle between four samples, not a sample: only so do both sides of a cube's edge have the same places.
- Rivers and lakes stand still as they lie; only what is added or dug moves. A dammed river brings water all along the dam's drowned flank, and has an end.
- The water steps 30 times a second, pushed accordingly; the land as a whole 90.
- With a hand out the view does not wander by itself, and the hover name is silent.
- When 256 tiles are awake no new one wakes: a hand on fresh land does nothing then. The film's lake reaches that number.
- The shaped land is kept while the page is open. Each world shaped keeps about 28 MB in the helper; the store of step 5 should let go of it.

## What the others have to know
- **`land-by-rain-2`:** the hand bakes level 11 tiles in its own helper with `bakeTile`. When grown land is on, that helper needs the same pieces, or it stands on another ground than the picture. The difference is added where a tile is taken in (`handOn.came` in `tiles.ts`, twice in `bakeSome`, once in `bake-thread.ts`), never inside `bakeTile`.
- **`paper-fast`:** `Tile.changed` goes up whenever the hand changed a tile, while he pours too. `height`, `slope`, `raw` and `biome` are then other arrays: read them from the tile each time.

## For the second session
The land is `land.ts` `makeLand`; a stroke is `hands.ts` `act`, once a step; `fingerprint` is one number for a land. Chance hangs on `L.t`, so a replay must set the step before it begins.

**From FEEDBACK.md of 13:06Z, read at the end and not built yet:**
- *One land at every height.* Half there: the claim `seen` holds a lake at 1.05 radii in its place, with a fault. **Not there:** a claim at every height, and growing in. A coarser level shows water only where at least half of a sample is water, so a thing goes from there to gone in one level. `shown.ts` `mean` keeps the share: that is what it could grow in by.
- *Heights through one door.* The ground under the hand comes from `ground.ts` `groundsOf` alone, which asks `bakeTile`; the picture's side adds a difference and never asks what ground it is. So it can stand on `land-by-rain-3`, once the helper is given the grown pieces. Not tried.
- The order of strokes, TAKE BACK as "this never was", and land that never jumps under him: steps 5 to 7. Today the picture takes each new look at once, for it is what he does himself.

Proved against `main` as it was at 1204ecb1 (all scenes) and again at the end, against the newest, five scenes (338 pictures). The branch has not been merged with `main` since.
