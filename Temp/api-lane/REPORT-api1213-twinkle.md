STATE: done (tsc and eslint NOT run: still queued behind the site build when I stopped)

# API-TWINKLE: far stars twinkle through lit gas

## The API (`app/lib/backdrops/starfieldplus/twinkle.ts`, new file, nothing else touched)
`twinkleOf(gasLight: number, starHash: number, time: number): number` -> brightness multiplier; `TWINKLE` holds every number.
- gas 0 (or negative / NaN / not a number): exactly 1. Gas clamped to 1.
- swing = `1 + 0.5 * gas * (0.6 sin(wave1) + 0.4 sin(wave2))`: always in 0.5..1.5, never a jump, mean exactly 1 (both sines mean 0).
- each star: speed 0.3..0.9 turns/s and both phases from `mix(starHash)` (murmur finish, so a plain index works); second wave 1.7x faster.
- smoothness limit, named `TWINKLE.step`: **0.08 of brightness between two pictures 1/60 s apart** (also while gas changes 0.02 a picture).
- no table, no allocation, no clock, no random. Time is any seconds counter (NaN/Infinity time returns 1).
- Measured: **72-82 ns per call over 10,000 stars** (0.72-0.82 ms a picture for 10,000 far stars) on the machine heavy-step chose.

Proposed call site (the owning lane's; I changed no hookup file): in `sim.ts`, where a far star's brightness is finished,
```ts
shine *= twinkleOf(gasLightAtStar, k /* the star's index or hash */, state.t + state.heldT);
```
`gasLightAtStar` 0..1 = the lit gas along its line of sight (e.g. `lightAt`'s ink from `gaslight.ts`, or the field's `gas` read at the star's direction). Note `sim.ts` already has `twinkleOf` imported from `./stages` with a different signature (`(t, k, twinkle, depth, still)`): import mine under another name (`gasTwinkleOf`) to avoid a clash. The existing TWINKLE dial (`twinkle` value) can scale the `gasLight` argument (`gas * twinkle/100`) so the dial still rules.

## Check output (word for word, last run)
```
speed: 72.0 ns per call over 10000 stars (0.720 ms a picture)
check-starfield-twinkle: OK
```
`node --expose-gc Temp/check-starfield-twinkle.cjs` (needs `typescript`; run through heavy-step --light). Nine sections: clear space is exactly 1; range 0.5..1.5; more gas never less swing (per star and per moment) and rms rises; 10,000 stars mostly distinct and spread, neighbours not locked; frame step <= 0.08 (fixed gas and gas moving); mean 1 per star over 1,200 s and over 10,000 stars; odd inputs; no typed array in 300,000 calls and heap churn counted over 3,000,000; speed printed.

## Plants (`node --expose-gc Temp/starfield/mutate-twinkle.cjs`): 16, all red; unplanted green
Last run: `mutate-twinkle: unplanted green, all 16 plants turned the check red` (twice in a row).
1. twinkle in clear space (floor of gas 0.2): red, "gas 0: star 0 ... must be exactly 1"
2. same phase for every star: red, "1 of 10000" distinct
3. phase from low byte of the hash only: red, "256 of 10000" distinct
4. jump between frames (square wave): red (distinct-values / spread section; the smoothness section is the real guard, see below)
5. too fast (outruns the frame limit): red, "jumped 0.1076 ... limit 0.08"
6. gas quantised in quarters: red, rms does not rise
7. mean drift, small constant lift inside range: red, "mean over 1,200 s is 1.0501"
8. mean drift, swing only goes up: red
9. typed array per call: red, "300000 built"
10. object per call (escapes to a global): red, "heap was cleaned up 30 times"
11. twinkle falls with more gas (sine of gas): red
12. NaN at gas 0 (divides by gas): red
13. own: depth too deep (negative multiplier): red, "-0.4..2.4"
14. own: gas past 1 not clamped: red
15. own: NaN time gives NaN: red
16. own: reads Math.random: red
Equivalent mutants dropped: none kept; the "a jump" plant (4) is also caught by an earlier check than the smoothness one, so it does not prove section 5 on its own; plant 5 and 6 do.

## Commits (branch `claude/api1213-twinkle`, not pushed)
`TWINKLE: far stars twinkle through lit gas ...` plus a later one with the check fixes and this report.

## Not proved
- `tsc --noEmit` and eslint: queued through heavy-step behind a long line (the first attempts timed out waiting); result in `Temp/api-lane/tsc.out` if it finished (not committed), otherwise not proved. The file uses only `Math`, `Number`, plain numbers, so a type error is unlikely.
- Nothing is wired: no picture seen, no frame-rate on a browser. Whether 0.5 depth looks right is for Luke's eye.
- The heap churn check counts heap shrinks (a sampling-based proxy, threshold 8 vs 30 for a per-call object): it is machine-sensitive in principle; it passed 3 real runs (0-3 shrinks with the noise from sampling itself).

## Choices beyond the head
- Depth 0.5, speeds 0.3-0.9 turns/s, mix 0.6/0.4, step 0.08 at 1/60 s: mine; all in `TWINKLE`.
- Gas to twinkle is linear (amp = 0.5 x gas). A curve (more twinkle early) would be an easy change if looks demand.
- The design doc has no numbers for twinkle (it only says TWINKLE stays as it is); code wins.

## Question for the owning lane
Which gas number do they hand in (field `gas` at the star's direction vs the lit ink from `gaslight.ts`)? The function wants 0..1 either way.
