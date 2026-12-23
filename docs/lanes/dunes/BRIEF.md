# DUNES: combed by the world's own wind
Branch: `claude/dunes`, cut from the newest `main`. Behind `GROWN.dunes` (new, in `terrain/grown/dunes.ts`), **off**. It waits for nothing: a law of one place, in the stead of `dunesAt` (`terrain/dunes.ts`). `sandOf`, which says where sand lies, stays as it is.

Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures"; of the ten lands (4, WIND COMBS THE SAND): "i like all". Of the paper: "readable"; "i like long shadows"; "lacking some substance".

**What he will see:** today a desert is one sheet of sand with soft wandering ridges. Then: seas of ridges with ragged edges, bare brown ground between them, and at the edges lone horned dunes, their horns all pointing the way the wind blows. Go north from the equator and the horns turn round, for there the wind blows the other way. Between the two they are gone, and the ridges are as steep on one side as on the other.

## Found on `main`, and part of this
**Today's dunes stand the wrong way round over most sand.** `biome.ts` lets the wind blow west in the belt by the equator, east in the next, and so on; `dunes.ts` lays every steep side to the east. On 10 sand and 4 eye worlds the steep side was up the wind at 442 of the 715 places that have one clear wind. Nothing looks broken; it is only not true, and it hides what a dune can tell.

## The law
`Temp/living-ground/dunes.cjs` on `origin/claude/laughing-tesla-a81b0e` (`windAt`, `dunesAt`).
1. **The wind is the climate's own** (`windAt`): the same belts as `biome.ts`. Read the belts' width from one function that both use. About a belt's edge one wind passes into the other over a sixth of a belt either side, and the ridge's crest moves with it from three quarters to one quarter of the way: steep to the east, the same on both sides, steep to the west. So there is no joint where the winds meet. On an EYE world the wind blows from the dark side to the noon for ever, and the ridges stand in rings round it.
2. **How much sand there is decides the shape** (the supply: `sandOf` times a slow noise of three finenesses, so that the edge is ragged). Much: ridges across the wind, great ones and small ones on them, as today. Little: **horned dunes** on bare ground, at most one to a cell of a net laid along the wind, larger where there is more sand, so that they grow together into the ridges. None: bare ground.
3. **A horned dune** is one curve: long and gentle up the wind, steep down it, its middle held back and its sides run on, so the horns come of themselves.
4. **What lies there:** DUNES where there is sand, and between them the desert's own bare ground (`HOT_DESERT` today). The law says which (`lies`), so ink and shape can't disagree.

| Bench: 10 sand worlds, 4 eye worlds, 840 places deep in sand | Today | The law |
|---|---|---|
| Steep side down the wind, of 715 places with one clear wind | 273 | **679** |
| Up the wind | 442 | 36 |
| Greatest step between two points 0.0000002 radians apart, over belts' edges and where the count of waves closes | not asked | 0.00017, the same as in open sand |
| The same with the net's rows not closed round an eye (planted) | | 0.052 |
| Its cost against today's `dunesAt`, fleet | 1 | **4.4** |

The 36 lie, I think, where two dunes overlap or the measuring line only met small ones; not looked into. Find out.

**What is wrong on the bench, and yours to better**
1. **The cost.** Ask the supply at the nine cells' middles only where horned dunes can stand (supply under 0.72 and one clear wind); throw out a cell by its number before its noise; keep a cell's answer for the next sample. Aim for twice today's.
2. **Small ridges are restless** (the near pictures): the fine layer wriggles like noodles. Calmer: bend it half as much, and let it follow the great ridges.
3. A few tiny blobs of sand alone on the bare ground, and now and then a dune half inside another. No sand under a third of a horned dune's size.
4. Where two winds meet the horned dunes only stop. In truth star-shaped dunes stand there. Leave it; say so.
5. From high up, horned dunes must go as a tint, never as dots: each sinks with the footprint, whole by itself.

**Not in this:** dunes that wander (the ground would be baked again and again), sand piled up against a mountain, sand on worlds whose air was changed by EDIT.

## Build. Push after each, with a still
1. The wind in the ridges alone, with the crest that passes over. Today's sheet of sand otherwise.
2. The supply, the bare ground, the horned dunes; the slope the height's own.
3. EYE worlds.
4. The faults above, in that order.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- Off: `main`, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`). On: not a sample changes where `sandOf` is 0.
- The steep side lies down the climate's wind at 95 of 100 places with one clear wind, in every belt by itself (plant: today's one side for all).
- **Your wind is `biome.ts`'s wind:** for each world and row the same (plant: one belt more).
- No step at a belt's edge, where longitude closes, round an eye (plant: the rows not closed).
- The slope against small differences; the same dune the same from every tile and every fineness.
- Horns point down the wind (plant: the curve turned round).
- Drawn: no specks of sand under 8 cells, from 0.1 to 0.01 radians wide.
- `check-terrain-*` (the dunes' own check tests today's shape: restate it for the switch, don't loosen it), the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switch ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323. All the cost is in making a tile; say what a tile of sand costs before and after. Leave a `laptop.cjs` for the coordinator (a sand world: orbit, a fall of 3 s, a slow drag low over dunes; on and off).

**Film:** 40 s, `-crf 16`, under 25 MB, TODAY beside NEW, a low sun: down onto the edge of a sand sea by the equator; low among horned dunes; then north over the belt's edge till they face the other way; then an eye world's rings. Four stills first. Loose sand takes no walls or steps on the new ground: ask the coordinator how it draws sand before you film.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`. Today's file uses `atan2`, `asin` and `cos` in the land already; add none beyond the places it has them, and nothing whose last digit could decide whether a dune is there. No draw from a world's `random()`. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code: a dune is a height, not a drawing. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/dunes/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/dunes/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **DUNES READY**.

# From the coordinator (2026-12-23)
- **A law for everything on the ground since today** (Luke: "when zooming in a lot of structure changes and pops in"): ONE LAND AT EVERY HEIGHT. What is large enough to be seen from a height is there, in the same place, at every lower one; what is too small is a tint of the same sand above and grows in; nothing appears at once, nothing one has seen goes away. A claim over a fall from 2.2 to 1.003 radii, with its plant.
- **Look yourself from standing height and from low flight,** by a low sun: the long gentle side, the steep one in shade, the horns. Stills first, then the rest. A film for Luke, 30 s, BEFORE beside NEW: from orbit down to a dune sea, low along its edge past horned dunes, standing before one.
- His laptop: 16.7 ms a picture for everything at 384x216; tiles are made by helpers, and a busy helper slows his page by a third.
- `node Temp/switch-on.cjs` (on `main`) for one build and start with the switch ON; new files under `Temp/` with `git add -f`, your checks in a fresh clone before the end; `docs/lanes/dunes/FEEDBACK.md` on `main`, if it is there, whenever you push.
- Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Done, off: the last commit's subject starts with exactly **DUNES READY**.
