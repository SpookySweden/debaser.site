STATE: done (core piece; the wiring and the strip wait for the owning lane)

# V2 TWO SUNS IN ONE SKY: a pure piece, not wired

## What I built
New files only (the head named no file I may change, and `sim.ts` is on the never-edit list):
- `app/lib/backdrops/cyclical/two-suns.ts` (pure; sits in cyclical/ because it reads V1's `Companion`/`kelvinOf`)
- `Temp/check-omega-two-suns.cjs` (1168 claims, `--plant=<name>`), `Temp/cyclical/mutate-two-suns.cjs` (runs unplanted + every plant)

No existing file was edited, so single-sun systems are byte-identical by construction: the owning lane keeps today's code path
when a system has no `companions`. The check also proves the new functions reduce to today's arithmetic for one sun.

## API and the call sites I propose
```ts
import { sunsOf, lightsAt, litValue, sparkCells, totalLight } from '../cyclical/two-suns';
const suns = sunsOf(system, time);          // [first sun at origin, ...companions on their rails]; length 1 = unchanged path
// (1) LIGHT, per world (where sim.ts works out lx,ly,lz toward the sun):
const lights = lightsAt(suns, worldPosFromFirstSun);    // each: unit dir, dist, angular, irradiance, share, rel
// litDisc: replace `nx*lx + ny*ly - sqrt(1-d2)*lz` by `litValue(lights, nx, ny, -Math.sqrt(1 - d2))` (same thresholds 0.12)
// (2) SKY: draw each of `lights[i]` as a disc of angular radius lights[i].angular (true size), colour from lights[i].heat;
//     the world's glare/bloom weights are lights[i].share; total light totalLight(lights).
// (3) far SPARK (sim.ts ~line 4030, farCell(...)): for each cell of sparkCells(suns, cellsPerUnit, camRight, camUp):
//     farCell(farCells, pixels, w, h, cx + cell.dx, cy + cell.dy, mix(farGround, sunColour(cell.heat, ...), shine * cell.light))
```
- `litValue`: each sun's `n.l` less `(1 - rel) * DIM_COST` (0.6), the max over suns. The brightest sun is never cut, so one sun is
  exactly `n.l`; two equal suns light both faces and leave the band across dark; a dim second sun lights only what faces it
  nearly straight (two lit sides, two shadows).
- `angular` = asin(radius / distance), each sun's own (at SUN 1: the universe's radii; G2's ramp multiplies `radius`).
- `sparkCells`: one cell per sun in that sun's heat, first at (0,0); a pair too close to tell apart is two ADJACENT cells (steps
  the way the second sun lies). A triple gives three cells (my choice beyond the head).

## Proved (heavy-step, PC then SERVER light lane)
`node Temp/cyclical/mutate-two-suns.cjs` word for word:
```
unplanted: green check-omega-two-suns: ok, 1168 held, 0 failed
red    second sun drawn, not lighting
red    light of the first sun only
red    no cut for a dim sun
red    cut taken off the brightest too
red    sun sized by the first sun
red    spark cells merged
red    spark in the first sun colour
red    companions ignored
red    direction away from the sun
red    light without distance
red    rel not worked out
red    single sun cut
12 plants, all red, clean green
```
(The head's "second sun drawn but not lighting" is plant 1. First run had 2 flaws in the CHECK, fixed: a float-order slip in
my own single-sun bit test, and a plant that crashed rather than failed; the runner now counts a crash as red.)
tsc --noEmit -p .: clean (PC, 43 s). eslint on two-suns.ts: clean (the .cjs is ignored by the repo's config).
Frozen deep copies of real dealt pairs (close, wide, triple, from 4 seeded spirals) pass; no clock/random.

## NOT done / not proved
- NOT WIRED: nothing is drawn yet, so no picture. The 4-frame strip (`two-suns-strip1.png`) was NOT made: it needs `sim.ts`
  edits (a forbidden shared file for me). The owning lane wires the three call sites above, then the strip.
- Equivalent mutant dropped: `lightsAt`'s near-zero-distance guard (a world on a sun's centre); not reachable from the deal.
- Single-sun "byte-identical" is proved for this module's arithmetic only, not against a rendered frame.

## Where the code disagrees with the document
- Companions' `orbit` is the plain rail round the first sun (V1's comment says a close pair's barycentre is "V2's to work out"):
  I did NOT shift to the barycentre. Planets round a close pair keep V1's frame; lights are measured from the first sun's origin
  (world positions must be given relative to the first sun). Question for the owning lane: do you want the barycentre?
- Sun brightness uses `lightOfSun(radius, kelvinOf(heat))` from beacons.ts with the universe's unit radii (relative only).
- Companion mass is in no pull yet (V1's note); I did not touch that.

## Commits
Branch claude/api1213-twosuns: 578031b (module + check + plants), cffbe74 (check fixes, runner), + this report.
