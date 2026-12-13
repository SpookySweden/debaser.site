STATE: done

# api1213-stretch: G0 THREE RULERS, ALL AT 1 (SCALE-STRETCH card 3)

Branch `claude/api1213-stretch` (not pushed: I was told to push only this branch, but nothing needs the coordinator before STARFIELD
merges; say the word and I push it). New files only: `app/lib/backdrops/starfieldplus/stretch.ts` (pure; one type import from
universe.ts), `Temp/check-omega-stretch-law.cjs`, `Temp/starfield/mutate-stretch-law.cjs`, this report. No other file touched.

## The API and the call site I propose
```ts
import { RATIOS, seen, sizeSeen, sunRamp, moonRamp } from './stretch';
// RATIOS = { STARS: 1, SUN: 1, MOONS: 1 }   one mutable object: G1/G2/G3 only set its numbers
// seen(sun: {x,y,z,radius}, orbit: Vec, moon: Vec, hang: {ringEdge, firstMoon}, out: Vec, k = RATIOS): Vec
// sizeSeen(length, k = RATIOS) = length / (STARS x SUN)
// sunRamp(r, sunRadius, SUN = RATIOS.SUN)            S: 1 at/inside the surface, SUN from 2 radii out, smoothstep between
// moonRamp(r, ringEdge, firstMoon, MOONS = RATIOS.MOONS)   M: 1 to the rings' edge, MOONS from the first moon out
```
Call sites (every centre goes through `seen`; `ZERO` is a frozen {0,0,0}):
- a planet: `placeOnOrbit(planet, t, off); seen(sys, off, ZERO, hang, out)` (`sys` is the StarSystem: it has x, y, z, radius);
- a moon: `seen(sys, planetOff, moonOff, hang, out)`;
- a sun's own point: `seen(sys, ZERO, ZERO, hang, out)` (its galaxy place, never moved);
- a body's own size (radius, ring width): `sizeSeen(len)`.
The sums run `(sun + orbit x S / d) + moon x M / d` with d = STARS x SUN, in today's order, so at 1 the result is `===` today's
`sun + orbit + moon`, dot for dot. (If today's code sums moon-then-planet in another order, the call site must match it or G0's
dot-for-dot proof fails: plant 4 shows the check sees that.)

Spheres (17.3): NOT in G0: a named TODO in the file header, no code.

## What was proved (run on the gaming PC through heavy-step; node Temp/check-omega-stretch-law.cjs)
```
  ok  RATIOS starts at STARS 1, SUN 1, MOONS 1
  ok  at ratio 1, seen is the identity === on every planet and moon of four seeded universes
  ok  the ramps are 1 everywhere at ratio 1
  ok  S: flat 1 at and inside the surface, the ratio from 2 radii out, monotone, continuous (dense samples)
  ok  M: flat 1 out to the ring edge, the ratio from the first moon out, monotone, continuous (dense samples)
  ok  at ratio 2 and at true ratios, a body at the sun surface is drawn at the sun's drawn surface (touching still touches)
  ok  a moon at the ring edge is drawn at the ring's drawn edge, on its drawn planet, at every ratio
  ok  the three ratios each do their own work: far out a planet is at orbit / STARS, a far moon at offset x MOONS / (STARS x SUN)
  ok  inputs are untouched (frozen, seen would throw on a write) at ratio 1 and above; the result is `out`
  ok  no NaN at r = 0, at huge r, with and without a moon, at any ratio
  ok  no allocation per call once warm: no typed array built, no growth of the young generation over 4,000,000 calls
check-omega-stretch-law: 11 claims passed
```
- Identity: four seeded universes (seeds 1998, 7, 424242, 13; first 80 systems each, via `makeUniverse` + `placeOnOrbit` at six times),
  over 5,000+ bodies, `===` on every coordinate.
- `npx tsc --noEmit -p .` on the gaming PC (at commit 3c67ec9, which holds stretch.ts): exit 0. `npx eslint stretch.ts`: exit 0, no output.
  (The end-of-turn typecheck hook in this session fails only because this worktree has no node_modules, as the brief says.)

## Plants (node Temp/starfield/mutate-stretch-law.cjs): all 18 red, unplanted green
1 ramp with a step: RED. 2 straight-line ramp (not flat ends): RED. 3 off identity by 1e-9: RED. 4 sums in another order: RED (shows
the identity proof is rounding-exact). 5 S widens inside the surface: RED. 6 S and M swapped: RED. 7 STARS x SUN divided the wrong way:
RED. 8 an object kept per call (allocation): RED. 9 a typed array per call: RED. 10 non-monotone ripple: RED. 11 touching bodies drawn
apart (orbit divided by STARS only): RED. 12 moon at the ring edge pushed out: RED. 13 sun's own place divided by STARS: RED.
14 no far-end clamp on S: RED. 15 NaN at r = 0: RED. 16 writes the sun it was given: RED. 17 reads a clock: RED. 18 imports sim: RED.
Equivalent mutant dropped: "`r < sunRadius` for `!(r > sunRadius)`" (only differs at r = R = 0, where both give a finite right answer).
Fixed on the way: plant 8 first got through (the garbage-collection counter I started with only reports asynchronously); the allocation
claim now reads the young generation's used bytes around batches of 20,000 calls and takes the median batch (a call that allocates
raises it ~1.9 MB a batch in plant 8; an honest `seen` is near 0). Plant 18 first went red by accident (the import test missed
`import './sim'`); the regex now covers `import` as well as `from`.

## Not proved / honest limits
- The identity is proved against universe.ts's own types and my sums `(sun + orbit) + moon`, not against sim.ts's real drawing
  code (forbidden to touch): STARFIELD's pinned-picture check is the real G0 proof.
- The allocation claim is a heap-measure, not a proof; it is robust to the plants but is timing-dependent in principle.
- `hang` (ring edge, first moon): the code has no fixed ring size (`planet.ring` is a boolean; the thinker's doc says "to the rings'
  edge"). The check uses 2.2 x radius for a ringed world and the nearest moon's perihelion. Where the doc and code disagree the code
  wins: so `hang` is an input, not a derived value.
- The `seen` in the doc is `seen(place)`; I made it explicit (sun, orbit offset, moon offset, hang, out) so it allocates nothing.

## Choices beyond the head, and questions for STARFIELD
1. `RATIOS` is mutable and `seen` takes an optional `k`, so G1-G3 set numbers and a check can pass its own ratios.
2. Ramps are smoothstep (flat ends, continuous slope zero at both ends). If the stages-style smoothing you meant is something else,
   it is one function (`ease`) to swap.
3. If `firstMoon <= ringEdge` the moon ramp is a step at the ring edge (degenerate input). Question: should the owning lane clamp
   `firstMoon` to at least 1.05 x `ringEdge` when it builds `hang`?
4. Question: for moons, what ring-edge number should `hang` carry for a ringless planet (I used the planet's radius)?

## Commits (branch claude/api1213-stretch)
- c9de833 STRETCH G0: stretch.ts, the pure law of three rulers at 1, with its check and plants
- 3c67ec9 STRETCH G0 check: allocation judged by the median batch (also holds the earlier tightening of the import test and plants 8/14)
- the report commit (the logs stay uncommitted: Temp/api-lane is gitignored, only the report is forced in)
Logs of the runs are in Temp/api-lane/*.log (check3.log, plants3.log, lint.log).
