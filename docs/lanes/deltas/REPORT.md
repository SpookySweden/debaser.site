# DELTAS: report (2026-12-24)

**It stands, and it is off** (`GROWN.deltas` in `terrain/grown/deltas.ts`; it needs `GROWN.rain`). On `claude/seas-that-shrink`, today's `main` merged in twice.
For Luke: `film.mp4`, 30 s, BEFORE beside NEW, and three stills.

## What he will see
- **On most green worlds one to seven great rivers end in a fan:** the river parts into four to nine arms, green land between them, a lobed edge with a strip of sand, pale shallows before it.
  Its land is about 0.03 radians across, the sea it took 0.018 to 0.036. From orbit it is a dark notch in the coast; its arms come in as thin lines from about 1.15 radii down.
- **Every river runs into its fan, on a ragged coast too:** where it ended in a bay a little inland the new land fills that bay, and the bed goes over into the arms.
- **Other rivers that ended there** run on over the new land to the nearest arm or to the sea. Two great ones side by side share one fan.
- Sand and ocean worlds: none to two.

## What looks wrong still
1. **With the readable ground on, reed and grass are one green,** as all green is there (his four inks). So the marsh isn't seen; the fan is one dark or one light green, by its world.
2. **Two great rivers with one fan** can run side by side for a little before they meet (ocean world 1).
3. **A fan can close a strait** and part one sea from the other (the film's own world). I like it; he may not.
4. **On very broken coasts** its upper end is a little untidy: filled ponds beside the bed (green world 2, second mouth).
5. From between 1.3 and 1.15 radii it is a green patch without arms.
6. About one mouth in eight gets nothing: fewer than four arms would reach open sea.

## Built as asked, and where I chose
- **Where** goes by the bench's law, once a world, from the coarse land. At most seven, 0.13 radians apart.
- **The river's end** is found again in the finest land; the fan begins at the last place it is drawn before it is hardly more than bays.
- **Each arm carries its own banks out into the water:** that makes the lobes. An end needs open sea before it, or it is none.
- **Edge and arms are bent aside together** by the world's noise, too little to fold: ragged near, and nothing is torn off or cut.
- **One door:** `sample` and the grown land lay the same delta on their height. `sampleBare` is the height without it; rain, rivers, inks and all that is worked out once and kept ask that, so none of it hangs on which deltas are there yet.
- **Arms are drawn from a sample and a fifth across,** not from two as the first brief had it: with two they were gone from 1.05 up. The coordinator's "thin lines, by nearness alone" had the last word.
- **When:** in orbit (from 6 radii down), after REGION; the one he may come down by before the finest land there, all others when that is in. It eases in over 0.8 s as late land does.
- No new kind of ground: sand, reed and grass were there.

## Proved, in a fresh clone of the pushed branch
PROOF

## What it costs
`node Temp/deltas/laptop.cjs`, two minutes, alone; everything it needs is in that file. On this cloud machine, 384 x 216, milliseconds ("off" is open sea there, the cheapest ground there is):

COST

**The finest land under him comes 0.2 to 0.4 s later than without,** and the delta there is in before it (`node Temp/deltas/when.cjs`, real helper threads, seconds from a world's first picture):

| | off: finest land | on: finest land | on: the delta under him |
|---|---|---|---|
| looking from orbit | 4.2 | 4.4 | 3.5 (all seven by 8.9) |
| a fall of 3 s begun after 1 s | 5.4 | 5.7 | 3.6 |
| the same after 4 s | 4.3 | 4.7 | 3.7 |

A mouth takes about as long as a REGION piece once the helper is warm (100 ms beside 80), half as much again when it isn't: **not under one, as the brief asked.** It needs five pieces of land besides; those by the camera are wanted anyway. Nobody has timed any of this on Luke's laptop. **Time the fall first.**

## For the coordinator
- **Three claims were red before I began,** the same to the number on the seas' lane with `main` merged in and nothing of mine: LAND BY RAIN's VALLEYS (13 of 18; the seas' lane alone has 17), `check-terrain-dusk-sea` LAND (30 against 60), and OTHERS in `check-terrain-drowned-salt` and `check-terrain-shattered` (five worlds' frames against an older written-down `main`).
- Settling numbers, one place each, top of `deltas-make.ts`: `WINS` (how many), `LEAST` and `SOIL_MOST` (how large), `ENDS_APART` (how many arms); `ARM_FROM` in `deltas.ts` (from how high arms are seen).
- `Temp/check-land-by-rain.cjs`: one name added to its list of the other lands' files.
