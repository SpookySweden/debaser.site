STATE: done

# REPORT: CYCLICAL-API-RECIPE

## The API and how CYCLICAL wires it
`app/lib/backdrops/cyclical/recipe.ts` (header says "PORTABLE: RECIPE"; pure, imports nothing, inputs never written).

```ts
import { galaxyRecipe } from './recipe';
import { newStars, ageStars } from '../starfieldplus/sim';
const r = galaxyRecipe({ i: dot.i, mass: dot.mass, cycle: n, phase: f });   // opts optional
// r = { seed, systems (1..320), holes (0..24), age (0..1) }
// wiring: build systems from r.seed with r.systems (<= MOST_SYSTEMS 320), holes = first r.holes of makeHoles(systems),
// state = newStars(w, h, { systems, holes, atlas: null }); ageStars(state, r.age);
```
(I did not touch sim.ts or STARFIELDPLUS; the snippet is the intended hookup, not tested here.)

opts, all optional, defaults = the behaviour below: `fewest` (24), `most` (320, never above 320), `salt` (0, mixed into the seed).

## Ranges I took
- mass: log scale between 0.3 and 40 (the black-hole masses the hover label shows), clamped. systems = fewest + (most-fewest) x that, with a tenth of the span as per-dot jitter (from the seed), clamped to fewest..most. Mean systems by mass bin: 39 68 98 128 157 187 217 246 276 305. holes = 24 x (0.1 + 0.8 x mass share, 0.2 jitter), clamped 0..24 (means 3.3 .. 20.7).
- phase: 0 (young) to 1 (spent) = how far through the cycle (`f` of `cycleAt`), clamped; age = 0.05 + 0.9 x phase with +/-0.05 jitter (phase 0 gives under 0.1, phase 1 over 0.9). Means by phase decile: 0.10 .. 0.91.
- seed depends on i and cycle only (and salt), not on mass or phase, so a dot's galaxy keeps its seed through a cycle. It is a bijection in the low 32 bits of i (cycle fixed) and of cycle (i fixed), so no two dots of a run share a seed (100k of random 32-bit values would collide about once; this guarantees zero). Bits above 32 of i and cycle are mixed in too.
- NaN mass is taken as the lightest (0.3): a small galaxy (the same as mass 0.3, at most 40 systems). +Infinity is the heaviest. NaN phase is 0 (young). NaN/infinite i or cycle count as 0.

## Check output (Temp/check-cyclical-recipe.cjs, run through heavy-step --light on SERVER)
```
chi-square of the low 8 bits (255 df): 256.4
mean systems by mass bin: 39 68 98 128 157 187 217 246 276 305
mean holes by mass bin: 3.3 5.3 7.2 9.1 11.0 13.0 14.9 16.8 18.7 20.7
mean age by phase bin: 0.10 0.18 0.28 0.37 0.45 0.54 0.64 0.73 0.81 0.91
edge and random dots checked: 115680
check-cyclical-recipe: ok
```
Chi-square bound stated in the check: 180 to 340 (255 df, mean 255, sd 22.6).

## Plants (Temp/cyclical/mutate-recipe.cjs): output word for word, all 23 red
```
green  unplanted: check-cyclical-recipe: ok
red  Math.random in the systems jitter: 1: no Math.random, crypto or clock in the code
red  the clock in the holes jitter: 1: no Math.random, crypto or clock in the code
red  the seed ignores the cycle: 2: a new cycle gives a new seed
red  the seed ignores the high bits of i: 2: high bits of i count
red  the seed ignores the high bits of the cycle: 2: high bits of cycle count
red  the seed ignores salt: 7: salt changes the seed
red  seeds only 20 bits wide (collisions): 3: 100k dots of one cycle: no seed twice
red  seeds with the low 8 bits stuck at zero: 3: 100k dots of one cycle: no seed twice
red  seeds that follow i (no mixing): 2: high bits of i count
red  the seed depends on mass: 2: seed ignores mass and phase
red  heavier dots get fewer systems: 4: systems bin 1 (275.9) not above bin 0 (304.4)
red  mass ignored: 4: systems bin 2 (27.7) not above bin 1 (27.7)
red  systems go above 320: 7: most never goes above 320
red  the systems clamp is gone (jitter can leave the span): 6: systems 325 for {"i":0,"mass":40,"cycle":1,"phase":0}
red  holes go above 24: 6: holes 29 for {"i":0,"mass":40,"cycle":0,"phase":0}
red  holes never rise with mass: 4: holes bin 3 (12.00) not above bin 2 (12.01)
red  later phases give younger galaxies: 5: age bin 1 (0.815) not above bin 0
red  phase ignored: 5: age bin 1 (0.500) not above bin 0
red  age not young at phase 0 (a floor of 0.3): 5: phase 0 is young (the oldest is 0.350)
red  NaN and light mass give a giant galaxy: 4: the ends of the mass range
red  the input is written to: <anonymous_script>:62
red  fewest ignored: 7: fewest/most honoured (24)
red  the default fewest is not 24: 2: explicit defaults give the same recipe
mutate-recipe: unplanted green, all 23 plants turned the check red
```
One earlier plant (`!(m <= MASS_LO)` for NaN mass) was an equivalent mutant (clamp01(NaN) is 0 anyway): dropped and replaced by the "NaN and light mass give a giant galaxy" plant. "the input is written to" turns the check red by a TypeError on the frozen input (shown as `<anonymous_script>:62`).

## Commits (branch claude/omega-api-recipe, pushed to origin only on that branch)
See `git log`: recipe.ts + check, high-bit asserts + mutate script, NaN plant fix.

## Not proved / notes
- `npx tsc --noEmit -p .` through heavy-step reports 16 errors, all in app/**/page.tsx and layout.tsx (`LayoutProps`/`PageProps` undefined: Next's generated route types are missing in the fresh checkout on the PC); none in recipe.ts. I did not fix them (not mine). recipe.ts is lint clean (eslint, 0 problems); the Temp .cjs files are ignored by eslint's config.
- The wiring snippet and that a 320-system galaxy from `seed` actually builds in `newStars` are not tested here: CYCLICAL wires it.
- The mass range 0.3..40 is my reading of `sunsOf`'s comment; if dots carry another scale, change MASS_LO/MASS_HI.

## Questions for CYCLICAL
- Does a dot's `phase` arrive as 0..1 (`f`)? If it is a phase index (FRICTION, ...), map it first.
- Should the seed also depend on the home galaxy rule (dot 0 = seed 1998, phase layer neutral for the pinned proof)? Not done: the wiring can special-case it.
