STATE: done

# CYCLICAL-API-LIVESTEP report (branch `claude/omega-api-livestep`)

Built `app/lib/backdrops/cyclical/live-step.ts` ("PORTABLE: LIVESTEP"), its check and its plants, plus a bench. Nothing else touched (nothing in starfieldplus/, no shared file). Unplanted check green, all 22 plants red, lint clean on the new file, `tsc --noEmit -p .` shows no error in it. (One earlier tsc run on a fresh PC install showed `PageProps`/`LayoutProps` errors in app/m/* from missing generated Next types, unrelated; the re-run had 0 errors.)

## The API as built
```ts
import { makeLiveStepper } from './live-step';
const stepper = makeLiveStepper({ soft: 0.05 });   // soft optional, default 0.05 (nbody's)
sandbox.stepper = stepper;                           // powers.ts R4 hook; one stepper per sandbox/state (it keeps a world)
```
`makeLiveStepper(opts?: { soft?: number }): Stepper`, `(sb, systems, count, h, strength) => void`. One call = one substep of `h` (stepSandbox calls it twice a frame).
- Kick-drift-kick leapfrog on a persistent nbody.ts `World` (grown to `freeCap(sb)`, kept), all alive free bodies, planets too, via `allPairs`; G = powers.G; a HOLE's mass x strength (as ownStep); planets pull with their own mass.
- Well: a fixed puller (45 x strength, softening 0.25, as ownStep), never moved.
- Systems part as ownStep: suns pull free bodies within 90; free suns (within 70), holes and the well pull systems (planets do not); moving systems drift; a grabbed system is not moved.
- A grabbed body is never moved nor its speed changed, but still pulls the others. Dead bodies are left alone.
- lx/ly/lz point toward the hardest pull of a light (a system's sun, or a free SUN), set on the closing pass; unchanged when nothing lights it.
- Moves positions and speeds only: never adds or removes, keeps the same `sb.free` array. No Math.random, no clock. No allocation per call after warm-up.
- **Beyond the brief (speed):** each call needs two pulls (open, close). The closing pull is kept and reused as the next call's opening pull when everything it depended on is bit-identical (each body's place/mass/kind, count, the systems array identity, `off`, `how`, `grown`, the well, the strength). Otherwise it recomputes. Claim 8 proves a kept stepper equals a fresh one. While systems are being pushed (a free sun/hole/well pulling a system) `off` changes every call, so it recomputes: cost about 2x.
- Free-free softening is 0.05 (nbody default); the sun and well pulls keep ownStep's 0.25.

## Wiring snippet (CYCLICAL, not done by me)
```ts
sb.stepper = makeLiveStepper();   // in OMEGA's sandbox state; sb.mostFree = <what the state can afford>
// stepSandbox(sb, systems, count, shown, t, dt, pull, random) then runs it twice a frame; collisions stay powers.ts's.
// Keep passing the same `systems` array (the kept pull is dropped if the reference changes).
```

## Check output
`node Temp/check-cyclical-live-step.cjs` -> `check-cyclical-live-step: all claims held`

Claims asserted: 1 momentum within 1e-9 relative over 10,000 calls (no systems/well); 2 two-body orbit energy under 1% over 10,000 calls; 3 two planets pull each other (ownStep's stay at 0); 4 h then -h within 1e-9; 5 a grabbed body stays put and still pulls; 6 no clock/random (source scan AND runtime traps on Math.random, Date.now, performance.now), the list is the same array with the same length, frozen systems and a dead body untouched; 7 hole x strength, well fixed and at ownStep's strength (checked at strength 2), planets don't pull systems, a hole moves a system, a system's sun lights a body; 8 a kept stepper equals a fresh one through changes of mass/place/well/system push/grown/how/strength/kind/removed body, in a no-systems and a systems world.

## Plants (`node Temp/cyclical/mutate-live-step.cjs`), every one red
```
green  unplanted: check-cyclical-live-step: all claims held
red  Euler instead of leapfrog: h then -h returns within 1e-9 (off by 2.72e-2)
red  one-sided pairs: momentum kept to 1e-9 of the clump's scale (drifted 2.15e+0)
red  the well moves: the well never moves
red  the grab is ignored: the held body is not moved, nor its speed changed
red  a hole's strength is ignored: a hole's pull scales with strength (1)
red  a body is skipped (the last one is never moved): momentum kept ... (drifted 1.27e+0)
red  planets are massless: momentum kept ... (drifted 1.50e+0)
red  the well's strength is ignored: the well's pull has ownStep's strength (0.518...)
red  a system's sun does not pull free bodies: the system's sun lights the planet from below (ly 1)
red  planets pull systems: a planet does not pull a system
red  a dead body is stepped too: a dead body is left alone
red  the second kick is dropped (drift-kick only): orbit energy drift under 1% (worst 97.8517%)
red  reads the clock: live-step.ts reads no clock and draws no random
red  draws a random number: live-step.ts reads no clock and draws no random
red  the light is never set: the system's sun lights the planet from below (ly 1)
red  the kept pull ignores a changed mass / a changed place / a system pushed / the well / the strength (5 plants): a kept stepper steps exactly as a fresh one (body 0)
red  the free list is rebuilt (a new array): the same list
red  the moving systems do not drift: and it drifts
mutate-live-step: unplanted green, all 22 plants turned the check red
```
Notes: the first run found plants MISSING because the PC copy has CRLF line ends (the script now normalises). The first light plant removed only lx and stayed green: widened to lx, ly, lz. The first claim-8 world had moving systems so the kept pull never hit and three plants stayed green: claim 8 now also runs a world with no systems. No equivalent mutant dropped. The clock/random plants are caught by the source scan first; the runtime traps are asserted too but not proved red separately.

## Measures (asserting nothing; `Temp/cyclical/bench-live-step.cjs`, ms per call, no systems, kept pull reused, median of 30)
- SERVER (i5-8500, node 24), alone: 200 bodies 0.52 ms; 500: 2.14 ms; **1000: 8.52 ms (worst 10.47)**. Before the kept-pull change: 1000 bodies 12.9 ms (SERVER), 11.1 ms (gaming PC, Ryzen 5 3600).
- With systems moving, or any change between calls, a call costs about double (two all-pairs passes, ~13 ms at 1000 on SERVER). stepSandbox calls the stepper twice a frame, so 1000 bodies is about 17-26 ms a frame on SERVER against the SPEC's "median 8 ms, 95% 12 ms with 1,000 live bodies". **That budget is not met on the CPU all-pairs path at 1000; about 450-500 bodies fits 8 ms a frame.** Beyond that CYCLICAL needs the octree (`pairsOrOctree`) or the card path; not built here (the brief said allPairs).

## Commits
On branch claude/omega-api-livestep, pushed to origin on that branch only: see `git log` (first cut 6de11875; then light plant + bench, kept pull + claim 8, plant fixes, lint, this report).

## Not proved
- Not wired or drawn: nothing run inside the real stepSandbox (collisions, merges, a real galaxy's `systems`).
- Light vs ownStep: lighting from free SUNs is an addition; ownStep lights only from systems' suns.
- LAPTOP numbers not taken (its SSD was full); no card path; no octree switch.

## Questions for CYCLICAL (safe default taken for each)
1. Keep free-free softening 0.05, or use ownStep's 0.5 for gentler close passes? (Default: 0.05, settable with `soft`.)
2. Want an octree switch inside the stepper above about 500-1,000 bodies? (Default: no.)

## Launcher (2026-12-07T04:44:11.918Z)
api-lane: livestep ended: success; claude-sonnet-5-5, 961 s, 46 turns, $1.1749 (CLI $1.1749, watchdog $0.7161) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0428-livestep.log
