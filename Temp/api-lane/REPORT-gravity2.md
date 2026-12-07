STATE: done

# API-LANE gravity2: SANDBOX tools, debris, THROW A GALAXY (new files only, on nbody.ts)

Branch `claude/omega-api-gravity2`. No edits to nbody.ts or any other existing file. No database, keys, network, artwork.
Run through heavy-step on the gaming PC (Ryzen 5 3600) and SERVER (i5-8500). The checks load TypeScript in memory
(`Temp/cyclical/ts-load.cjs`, a computed `require`), so the lane sometimes ran them on SERVER. Same results on both.

## New files
- `app/lib/backdrops/cyclical/sandbox-tools.ts` (PORTABLE: TOOLS)
- `app/lib/backdrops/cyclical/debris.ts` (PORTABLE: DEBRIS)
- `app/lib/backdrops/cyclical/throw.ts` (PORTABLE: THROW)
- `Temp/check-cyclical-{tools,debris,throw}.cjs`, `Temp/cyclical/mutate-{tools,debris,throw}.cjs`,
  `Temp/cyclical/ts-load.cjs` (in-memory TS loader), `Temp/cyclical/bench-1000.cjs`,
  `Temp/cyclical/run-all-gravity2.cjs` (runs all six in one call).

## The API and how CYCLICAL wires it
```ts
import { advance, takeEvents } from './nbody';
import { applyTool, aimPath, type BodyTool, THROW_SCALE } from './sandbox-tools';
import { applyShed } from './debris';
import { discOf, throwGalaxy, softFor } from './throw';

// press, no drag: STAR / PLANET (circular orbit round the strongest pull) / HOLE / WELL / NOVA (nearest body) / MOVE (needs a drag)
const { added, changed } = applyTool(world, tool, [x, y, z]);
// press-and-drag: the dotted line first (same steps as the flight; exact up to 64 bodies), the throw on release
const path = aimPath(world, tool, at, drag, 10 /* s */, out /* Float32Array 3*601 */); // path.points, path.hit
applyTool(world, tool, at, drag);                       // velocity = drag * THROW_SCALE (1 unit/s per unit dragged)
// after each advance(): crashes
for (const e of takeEvents(world)) applyShed(world, e); // null = slow merge stands; else remnant + 12 PLANET fragments
// throw a galaxy; the world's softening must suit its size
const stars = discOf(seed, 1000, mass, radius, { soft: softFor(radius) }); // core first, stars on circular orbits
const ids = throwGalaxy(world, stars, from, velocity, /* spin */ 1);       // or real stars as BodyInit[] (own velocities kept)
```
Behaviour: `BodyTool = 'STAR'|'PLANET'|'HOLE'|'WELL'|'NOVA'|'MOVE'` is exported. WELL = kind SUN, mass 45, radius 0.02,
`tag = WELL_TAG (-1)` so the drawing can skip it; a HOLE (mass 25, radius 1.2, reach x2.2) swallows within about 2.9 units,
a WELL only on a direct hit. NOVA keeps 30% of the mass as the remnant and sheds 8 PLANET fragments at 1.1 x escape speed;
momentum exact (the remnant's velocity compensates); a HOLE does not nova. MOVE with no drag does nothing. aimPath for
NOVA/MOVE writes nothing. Debris: fast = relative speed over 1.5 x the pair's escape speed at touch; the lighter body
sheds 30%..100% of itself into 12 fragments on a prograde ring (the last quarter fly away, the rest are bound); mass,
momentum and centre of mass kept to rounding; holes never shed.

## Check output (word for word, final run on the gaming PC, `run-all-gravity2.cjs`, ended "ALL GREEN")
```
check-cyclical-tools: ok (planet orbits 100x, nova momentum, move, aimPath = flight, hole vs well, inputs untouched)
debris after 50 turns: 3 orbiting, 6 fell in, 3 flown away, of 12
check-cyclical-debris: ok (mass, momentum, centre exact; slow merges, fast sheds; debris stays bound 50 turns; deterministic; applyShed)
disc of 150 after 20 turns: 141 of 148 bodies within 3 radii, 148 bound (of 148)
throwGalaxy of 1000 stars: median 0.68 ms on DESKTOP-E824OMR (AMD Ryzen 5 3600 6-Core Processor); limit 20 ms
discOf of 1000 stars: 0.80 ms
check-cyclical-throw: ok (disc by seed, momentum, spin, bound 20 turns, 1000 stars fast)
mutate-tools: unplanted green, all 16 plants turned the check red
mutate-debris: unplanted green, all 16 plants turned the check red
mutate-throw: unplanted green, all 16 plants turned the check red
```
`npx tsc --noEmit -p .` exit 0 (gaming PC); `npx eslint` on the three new .ts files clean (one `prefer-const` found, fixed).

## Plants (each turned the check red; no equivalent mutants, none dropped)
TOOLS (16): NOVA loses momentum; PLANET radial (straight-line) velocity; PLANET speed x2; PLANET ignores a moving sun;
MOVE drag x2; aimPath step x2; HOLE not a hole; WELL swallows; toolBody writes its input; NOVA loses mass; picks farthest
not nearest; orbits nearest not strongest; 6 fragments not 8; fragments too slow to leave; STAR reports no id; throw
ignores the drag.
DEBRIS (16): remnant mass lost; remnant momentum lost; centre of mass off; fast never sheds; slow sheds too; threshold
0.3; a hole sheds; every fragment escapes; no sideways speed; ring random (Math.random); ring inside the remnant; 3
fragments; fragment mass short; input written; volume not shared; applyShed leaves the survivor heavy.
THROW (16): disc by Math.random; seed ignored; extra mass; stars at 2x circular speed; velocity not added; own drift not
removed; spin ignored; spin doubled; negative spin not reversed; not re-centred; stars to 2x the radius; ids reversed;
input written; thick disc; clockwise; half-mass core.
Note: the "ring is random" debris plant turns red in the 50-turn orbit test (a random ring changes what stays bound), not
in the determinism test; both tests exist.

## Speed (measured, nothing asserted)
`Temp/cyclical/bench-1000.cjs` with `--alone` on SERVER (i5-8500, node 24): nbody substep with 966 live bodies (1000
thrown, 34 merged in the 20 warm-up steps), all pairs: median 4.16 ms, p90 7.23 ms, max 9.33 ms over 200 steps (agrees with
nbody.ts's own 4.2-4.4 ms note). The SANDBOX budget is 8 ms median: met on SERVER at one step a frame. throwGalaxy of 1000
stars about 0.6 ms; discOf 1000 about 0.7 ms (SERVER and PC).

## What I could not prove / limits
- Nothing drawn or wired: pure modules; no browser, no site run.
- The disc is not a stable galaxy forever: a cold self-gravitating disc loses stars to scattering. Measured, 150 stars, 20
  turns at half radius: 141 of 148 stay within 3 radii and all 148 are bound with soft = 0.04 x radius (`softFor`); at 0.02 x
  radius about a tenth leave, and a 4x smaller step did not help (two-body scattering, not the integrator). CYCLICAL must
  give the world `soft: softFor(radius)` for a galaxy (the default 0.05 suits solar-system sizes and heats a radius-20 disc
  apart). Some 5-10% of stars merge into the core in 20 turns.
- Debris after 50 turns: only 3 of 12 still orbit, 6 fell back into the remnant (mass kept), 3 flew away. That is a share
  bound and orbiting (the check needs at least 3 orbiting and at least half staying), not a stable ring or moon;
  fragments disturb each other. Brittle at the margin: a change to DEBRIS_GAP/OUT can move the 3.
- applyShed runs AFTER nbody has merged (nbody can't be edited): the merge event lacks the two pre-merge velocity
  directions, so it rebuilds them from the event's relative speed along `dir` (default the merged body's heading). Mass,
  momentum and centre of mass are exact whatever `dir` is; the ring's tilt is only approximate. Radii are rebuilt by volume
  split. The cleaner route is a pre-merge hook in nbody (not done).
- aimPath is exact (1e-9) only in nbody's whole-world mode (up to 64 bodies); beyond that predictPath's lone-body
  approximation applies (not re-measured here).
- A merge in nbody deletes the pair's softened binding energy, so total energy jumps at merges; "bound" in the throw check is
  therefore judged per body (its own kinetic plus potential energy), not by total energy.

## Choices beyond the brief
- WELL differs from HOLE by radius (0.02 vs 1.2 with a 2.2 reach), not by a new nbody flag; tagged -1 for the drawing to hide.
- THROW_SCALE 1; NOVA remnant 0.3, 8 fragments, kick 1.1; DEBRIS ratio 1.5, 12 fragments, gap 2.5, out 1.3; discOf core 85%
  of the mass, dispersion 0.08, stars in opposite pairs (so the disc starts balanced).
- `Temp/cyclical/ts-load.cjs` loads the .ts in memory (no output folder); plants point a check at a copy with *_SRC, like the governor check.
- spinOf, softFor, strongest and the tuning constants are exported for CYCLICAL's use.

## Questions for CYCLICAL
1. Should nbody get a pre-merge hook so debris can use the true collision geometry instead of applyShed's rebuild?
2. For THROW with a real galaxy: do its stars come as BodyInit[] with own velocities? (throwGalaxy keeps them, removes the
   drift; `spin` scales the turning about their own axis.)
3. Is tag -1 an acceptable "invisible" marker for WELL in sandbox.ts's drawing?

## Commits
`git log claude/omega-api-gravity2`: b2a5d953 tools, 7f284e74 debris, then throw + bench, then lint fix + run-all + this
report. Only this branch pushed; not main; nothing merged.
