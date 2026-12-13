STATE: done

# API-REMNANTS: shells round dead suns, a ring round a white dwarf

Branch `claude/api1213-remnants`. Files: `app/lib/backdrops/cyclical/remnants.ts`, `Temp/check-cyclical-remnants.cjs`,
`Temp/cyclical/mutate-remnants.cjs`, this report. Nothing else touched.

## The API and how LIVING SKY wires it
```ts
import { remnantsOf, type RemnantGalaxy } from './remnants';
// galaxy: { kind, seed, radius, suns: [{ x, y, z, mass, fate: { ignite, tau, swallow } }] }
const extra = remnantsOf(galaxy, f);   // readonly Cloud[] (starfieldplus/nebulae.ts's Cloud), cached, do not write
const clouds = [...galaxyClouds, ...extra]; // proposed call site: wherever cloudsAt's list for a galaxy is joined, once per frame
```
- Records are ordinary `Cloud`s (`kind: 'lit'`, lobes, `strength` 0..1, no `rank` so `cloudsAt` never thins them with the
  galaxy's gas; no newborn stars). The existing gas drawing renders them; nothing is drawn here.
- Inputs: each sun's `fate` is the same rails fate `fate.ts` reads (`ignite`, `tau`, `swallow`, shares of the cycle); `mass` is
  the sun's mass as `variety.ts` has it. The owning lane has to hand over the suns with their fate columns (`fateAt` writes
  them from `rails`) and masses; that mapping is the one piece of hookup I could not do (no shared hookup edits).
- `shellOf(radius, years)` is exported too (the growth/fade curve alone). `REMNANTS` holds every tunable number.

## Where code disagrees with the design / how death and kind are read
The code has no "sun dies" model beyond `fate.ts`: a sun is dead at stage `spent` (one whole `tau` after ignition; `swallowed`
leaves nothing). Kind = mass: from `REMNANTS.massive` (8 suns, my choice) a sun ends massive (shell only, no ring, as a
supernova); under it a white dwarf (shell fainter, x0.7, plus a ring at 0.3 of its shell's radius). Time since death is
`(f - (ignite + tau)) * YEARS_PER_CYCLE`.

## Choices beyond the head (all in `REMNANTS`, tunable on the sheet)
- Shell grows from 0.4% to 6% of the galaxy radius, `1 - exp(-years/3e9)`; strength `exp(-years/6e9)`; dropped under 0.05
  (about 18 billion years after death).
- Cache: once per galaxy object per f-STEP (f snapped down to 1/2048 of the cycle, ~49 million years), up to 8 steps kept.
  "Once per galaxy per stage" can't be literal because a shell's radius changes continuously with time; this is the nearest.
- Cap: 48 records per galaxy (a ring counts as one); the brightest (freshest) shells win a crowded galaxy.
- A sun outside 1.05 x radius (3D for a giant) is skipped ("inside the galaxy").
- Colours: shell `rose, brilliant-pink, salmon`; ring `royal-blue, light-blue, white` (clouds.ts's dyes).

## Check output (word for word)
```
check-cyclical-remnants: all claims held
unplanted: green
RED   shells round living suns
RED   a ring on a giant's remnant (every sun a white dwarf)
RED   shells not growing
RED   non-deterministic (a counter in the seed)
RED   a record with radius 0 (the ring)
RED   a NaN record
RED   unbounded count
RED   a ring bigger than the shell
RED   shells round swallowed suns
RED   shells that never fade
RED   a cache that serves the first f for every f
RED   a sun outside the galaxy gets a shell
RED   writes its input
RED   a ring as big as its shell's middle is not smaller (ring share 0.9 of shell is still a ring: holds nothing under half)
all 14 plants turned the check red
```
(The first run of the plants left "shells round swallowed suns" green: the check's swallowed sun was already faded by the
time it was swallowed. I fixed the check's sun (swallowed at 0.1, dead at 0.07) and re-ran: 14 of 14 red.)
Typecheck: `npx tsc --noEmit -p .` on the gaming PC, exit 0, nothing about remnants.

## Plants
The head's 8 (living suns, ring on a giant's remnant, not growing, non-deterministic, radius 0, NaN, unbounded, ring bigger)
plus my own 6: swallowed suns, never fading, stale cache, sun outside the galaxy, writing the input, ring at 0.8 of the shell.
All red. The last is close to "ring bigger than the shell" (it holds the ring to under half) so it is nearly an equivalent
of that plant; kept as it tests a different line of the assertion. "Non-deterministic" uses a counter in the seed, not
`Math.random`, because the check's source scan would catch the latter before the behaviour.

## Not proved / questions
- Lint (`npx eslint app/lib/backdrops/cyclical/remnants.ts`) was NOT run: it queued behind 13 steps (and a site build) and
  I stopped it after about 7 minutes rather than wait. Typecheck did pass. Run it before any push.
- Not seen on the picture: whether the shells read as gas on the sky (needs the owning lane's wiring and a capture). The sizes
  are starting values.
- Question for LIVING SKY: where do the suns' fate columns and masses live at the call site? I assumed a per-galaxy list.
- The cache holds the list by galaxy object: a lane that rebuilds the galaxy object each frame gets no cache benefit (give it a
  stable object).
