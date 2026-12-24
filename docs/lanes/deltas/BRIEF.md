# DELTAS: where a great river ends it builds its own land
Branch: `claude/deltas`, cut from `claude/seas-that-shrink` once it is READY (mouths lie at the shores that lane makes), newest `main` merged in. Behind `GROWN.deltas` (new, in `terrain/grown/deltas.ts`), **off**. If that lane takes long: from `claude/land-by-rain-3`, and join later.

**The coast grows at a few mouths.** The coordinator's reading (2026-12-23): Luke's "i like all" was said of the sheet that shows this very delta, and he has since let coasts change for the seas; he has the picture as news. If he says otherwise the lane hears it.
**First of all: the river joins its fan, on a ragged coast too.** One delta that is right beats three that are half; fewer than three a world is fine.

Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; his sheet 2, A RIVER BUILDS A DELTA; "i like all".

**What he will see:** on a green world some three great rivers end in a fan: the river parts into four to nine arms, green islands and marsh between them, a lobed edge out in the shallows. About 0.024 radians across: plainly seen from 1.1 radii down, a notch in the coast from orbit. Few or none on ocean and sand worlds.

## The law
`Temp/living-ground/lobe.cjs` and `shores.cjs` (`mouths`, `grown`, `byMouth`) on `origin/claude/laughing-tesla-a81b0e`; `shores.sh newdelta` runs it on LAND BY RAIN 3's own land.
1. **Where:** a river brings soil by its water and by how high its land stands. The sea carries it off by how openly the shore lies, and takes more to fill where it is deep. A delta stands where the river wins, and only where there is room before it and the river isn't frozen. At most seven a world.
2. **First the land, then the arms.** Soil goes to the shallowest and nearest first, straight on more easily than aside, until the river's share is used up: that gives the lobe. Then the arms are traced BACK, from places spaced along its edge to the mouth; where two meet they run on as one. **So every arm reaches the sea and none crosses another, because of how they are made.** An arm is as wide as the ends it feeds.
3. **A mouth is worked out once, by itself,** on a square of 176 x 176 samples 0.13 radians wide, when one comes near; any place in it is then asked for its land and its arms. No piece, no joint. Small enough to travel to the helpers.
4. The land stands 0.004 to 0.008 high, highest by the river: the lowest there is, so reed and wet grass come of themselves (WHO LIVES WHERE).

**Tried and thrown away, so that nobody tries again**
- Arms that grow outward and part as they go (the first bench, sheet 2): on real coasts four in five ended on land the river had built itself; cut back to those that reach water, one stray arm was left.
- **Roots that hold the soil** (woods rounder, bare hills more torn), by how much water a gully needs and by how high the hills stand: 63 places on 8 worlds, half-dry land cut on 6.9% of its ground and not 6.1, woods on 9.3 and not 10.4. Nobody would see it. Not worth a lane: how torn a land is hangs on how much water it gets, and that is in already.
- **Sea cliffs** by raising the ground just behind an open shore: 9% of green worlds' low coast, 27% on ocean worlds, and hardly to be seen in the picture. Parked: the new ground's own steps may do it better.

| Bench | Green, 10 worlds | Ocean, 3 | Sand, 4 |
|---|---|---|---|
| Deltas a world | 3 (0 to 7) | 1 | 1 |
| New land across, radians | 0.024 (to 0.030) | 0.029 | 0.026 |
| Arms to the sea | 6 (to 8) | 4 (to 8) | 9 |
| Mouths with too little shallow water after all | 6 of 11 | 0 of 3 | 0 of 2 |
| One mouth, on the fleet | about 90 ms, most of it asking the sea's depth | | |

**What is wrong on the bench, and yours to better**
1. **On a ragged coast the river doesn't join its delta:** it ends in a bay a little inland, and the fan begins beyond. The mouth must be the last place of the river that is DRAWN, and the lobe fills the bay from there. First thing to cure.
2. On such coasts the lobe comes out as crumbs. Too broken: no delta there.
3. Two rivers side by side: one lobe for both, or only the greater's; never one across the other's mouth.

## Build. Push after each, with a still
1. Mouths and one lobe with its arms, on two green worlds; point 1 above.
2. In the land: the new ground is land to everybody who asks a height (as the seas' lane moved heights: through the one door, so `sample` and the grown land agree); arms are water at 0 and shallow, wider than two samples where they are drawn. The rain never reads a delta.
3. Asked for in time: a mouth is worked out in a helper while one is still in orbit over it; before that the coast is as it was, and it comes in over 0.8 s as late land does.
4. Kinds: reed and wet grass low, a sand rim at the outer edge.

## Prove (each with a planted fault, seen red; about a minute a check)
- Off: the base, and `main` with all switches off, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- Every arm runs from its river to the open sea without a gap, on every delta of twelve worlds (plant: the mouth moved inland by six samples). No two arms cross.
- New land only within 0.07 radians of a mouth; all other coast unmoved to the sample; under 0.3% of any world's sea taken.
- The same in a helper made from a copy of the world and on the page, from every road.
- No crumbs of land or water under 16 samples in a delta.
- `check-terrain-*`, the base lanes' own checks, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switch ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323; nothing in a picture. A mouth in slices like a piece, under a REGION piece's time: ask the depth on every second sample. Leave a `laptop.cjs` for the coordinator.
**Film:** 30 s, `-crf 16`, under 20 MB, BEFORE beside NEW: down along a great river to its end, low over the arms. Three stills first.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, and the REPORTs of the lanes you stand on. Only `+ - * /`, `floor`, `sqrt` and the world's own noise in what decides land (the bench uses arcs and powers: other ways or tables instead); no draw from a world's `random()`; ties decided by the lower number. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/deltas/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/deltas/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **DELTAS READY**.

# From the coordinator (2026-12-24)
- **Your base stands:** `claude/seas-that-shrink` is finished (dc5d0b60) and has LANDS TOGETHER BASE in it (rain, dried sea, dunes, thirst, fire). Cut from it, newest `main` merged in.
- **New kinds of ground at the end of `BIOMES`,** never counted by hand.
- **ONE LAND AT EVERY HEIGHT** (Luke: "when zooming in a lot of structure changes and pops in"): a fan is there from the height where it is large enough to be seen, same place, same shape; arms grow in as thin lines, evenly, by nearness alone. A claim over a fall from orbit, with its plant.
- **The land may not come late.** On Luke's laptop the grown land was whole only 3.8 s after a fall; `claude/lands-together` cures that. Your work per piece as small as you can, and say what it is.
- His laptop decides at 384 x 216: 16.7 ms. A `laptop.cjs` with everything in its own folder: no file from another branch, no archive or film tool named in it, or the laptop's lane refuses it.
- Look yourself at full size, near, standing and from orbit; say what is worse than before. Film 30 s, BEFORE beside NEW, under 25 MB.
- `node Temp/switch-on.cjs` for one build and start with the switch ON; new files under `Temp/` with `git add -f`; your checks in a fresh clone before the end; `FEEDBACK.md` beside this brief on `main`, if it is there, whenever you push. Own machine; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED.
- Done, off: the last commit's subject starts with exactly **DELTAS READY**.
