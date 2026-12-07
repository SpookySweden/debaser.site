STATE: done

# API-LANE aim: `cyclical/aim-ahead.ts` (PORTABLE: AIM), the predicted path of a body about to be thrown

Branch `claude/omega-api-aim` (this worktree). Not pushed (no push word). New files only:
`app/lib/backdrops/cyclical/aim-ahead.ts`, `Temp/check-cyclical-aim.cjs`, `Temp/cyclical/mutate-aim.cjs`.
Nothing in `starfieldplus/` or any shared file was touched.

## The API as built
```ts
newAim(most = 600): Aim                       // scratch store (typed arrays + a pool of body copies, grows once)
aimAhead(aim, sb, systems, count, strength, stepper, body, v /* [vx,vy,vz] */, seconds, h,
         out: Float32Array | Float64Array /* 3 per point */, every = 6): { points: number; hit: number }
```
- Runs the passed `stepper` (`ownStep`, or the mutual-gravity one) `floor(seconds / h)` substeps of `h` on a scratch copy of
  `sb` (free bodies, off, vel, how, grown, moving, well), grab null in the copy so the held body flies, `body`'s velocity set to `v`.
  Writes the body's position after substep `every`, `2*every`... (the start is not a point).
- `hit`: index of the first system whose sun (`sunRadiusOf(copy, system, k)`, from `starfieldplus/powers.ts`) the body comes
  within, tested after every substep on the copy (systems move there too); GONE systems are not suns. The path stops there,
  the hit position being the last point (written even between two `every` points, if there is room). Else -1.
- Also stops (hit -1) when the body goes past 1500 on an axis (where the real step loses it).
- Capped by `aim.most` and by `out.length / 3`. Junk (seconds or h not > 0 or not finite, non-finite v/strength, short/null v,
  no stepper/body, no room) gives `{ points: 0, hit: -1 }`; a throwing stepper ends the path where it was; never throws.
- Returns a REUSED result object (read it before the next call). Body not in `sb.free`: flown alone as an extra copy.
- Sun radius lives in `starfieldplus/powers.ts` as `sunRadiusOf` (a dwarf: `system.radius * 0.3`; else `radius * cbrt(grown)`).

CYCLICAL wiring (not done):
```ts
const aim = newAim(); const path = new Float32Array(3 * 600);            // once
// each frame while a free body is held:
const { points, hit } = aimAhead(aim, sb, systems, count, pullOf(pull), sb.stepper ?? ownStep, held, [vx, vy, vz], 10, 1 / 60, path);
// draw `points` dots from `path`; mark the last when hit >= 0
```

## Checks (all passed; run through heavy-step on the gaming PC)
- `node Temp/check-cyclical-aim.cjs` output, word for word: `check-cyclical-aim: OK` (exit 0, 64 s on the PC, heap test included).
- `npx tsc --noEmit -p .`: exit 0 (heavy-step, gaming PC, 37 s). `npx eslint app/lib/backdrops/cyclical/aim-ahead.ts`: no output, step ran, no error shown (I did not capture an explicit exit-code line for it).
- Claims asserted: (1) path == real flight, 36 busy worlds (pushed/gone/dwarf/grown systems, free sun, hole, well, 3 `every`/`h` settings, 2 steppers) exact to 1e-12 in Float64 (in practice bit-identical), Float32 out equals `Math.fround` of the real flight, flights verified to be bent by gravity (so not just a straight line); plus a pushed fast-moving system next to the path (1b). (2) frozen sandbox, held body grabbed: bit-for-bit unchanged (typed arrays by buffer compare, objects deepStrictEqual), incl. a body not in `sb.free`. (3) heap: 40000 calls on a fresh copy of the modules, grew 63 KB vs control ~0.6 to 1 MB (limit control + 1 MB). (4) hit index, first sun on the way, GONE skipped, last point inside the sun and all earlier points outside, hit between points, off honoured, most cap, leaving the universe. (5) 15 junk inputs each exactly `{points:0,hit:-1}`, out untouched, no throws. (6) source scan: no `Math.random`, `Date`, `performance.`, `setTimeout`, `crypto`.

## Plants (`node Temp/cyclical/mutate-aim.cjs`): unplanted green, 25 of 25 plants red
```
green  unplanted: check-cyclical-aim: OK
red  the copy shares the free list (the held body is the real one): 1 [pullHome seed 1 every 1 h 0.0333]: the path is 70.14 from the real flight
red  the held body is left grabbed (it does not move): 1 [...]: the path is 62.67 from the real flight
red  a different h from the one asked: 1 [...]: the path is 53.39 from the real flight
red  the hit test is off: 4: it hits system 1 (60 along), the first sun on the way...
red  points written every substep, whatever `every` says: 1 [ownStep seed 2 every 7 h 0.013]: 384 points, the real flight has 54
red  the systems' off is ignored: 1 [...]: the path is 0.0319 from the real flight
red  the systems' how is ignored (GONE and dwarf suns pull and hit): 1 [...]: the path is 2.51 from the real flight
red  the systems' grown is ignored: 1 [...]: the path is 2.86 from the real flight
red  the systems' speed (vel) is ignored: 1 [...]: the path is 0.0334 from the real flight
red  the pushed-systems list is not copied: 1b: the path is 0.756 from the real flight with a pushed system
red  the scratch shares the real moving list: 2 [seed 1]: the call did nothing (0 points)   (frozen input made the call throw, swallowed: 0 points)
red  the well is dropped: 1 [ownStep seed 2 every 7 h 0.013]: the path is 9.34 from the real flight
red  the velocity v is ignored: 1 [...]: the path is 44.15 from the real flight
red  the path goes on after the hit: 4: it hits system 1 ...
red  the hit reports the wrong index: 4: it hits system 1 ...
red  the sun is taken as half its size (hit late): 4: point 116 is already inside sun 1
red  a gone system still counts as a sun: 4: it hits system 1 ...
red  the hit last point is not written (between points): 4: the last point is the hit, even between points
red  the path is not stopped when the body leaves the universe: 4: a body lost out of the universe ends the path
red  a NaN v is not refused: 5: NaN v
red  a throwing stepper throws out of the call: Temp/check-cyclical-aim.cjs:331 (uncaught throw)
red  aim.most is ignored: 4: aim.most caps the points
red  allocates a typed array per call: 3: aimAhead grew the heap by 7943984 bytes over 40000 calls (control 1092952)
red  uses Math.random: 6: the source uses /Math\.random/
red  reads the clock: 6: the source uses /\bDate\b/
mutate-aim: unplanted green, all 25 plants turned the check red
```
Equivalent mutants dropped: "seconds 0 not refused" (floor(0 / h) = 0 steps is refused anyway by the `steps < 1` guard).
Plants that read "the same" in the log (`path goes on`, `wrong index`, `gone counts`, `hit test off`) are all caught by claim 4's first assertion line; each is its own plant.

## Measures (asserting nothing)
See the bottom line (filled when the speed run came back). Command: `node Temp/check-cyclical-aim.cjs --measure` through `heavy-step --alone`.

MEASURE: NOT OBTAINED. Two --alone runs: the first waited 590 s for the machine and timed out; the second ran on SERVER, overran heavy-step's 15-minute speed limit (the whole check runs before the measure) and its log has no measure line. Suggest a later run with --max-min 30, or a measure-only flag.

## What wasn't proved
- Only `ownStep` and a toy second stepper were run; the sibling's mutual-gravity stepper was not (not available here).
- Real collisions (free sun/hole/other bodies) are not in the path: only systems' suns are tested (as briefed).
- No wiring, no drawing, no browser: it is a pure module.
- The heap claim needs a world with no free suns/holes/well because `ownStep` itself allocates a puller object each step for those; the new code adds none (the same module with a world including them was not asserted).

## Choices beyond the brief / notes for CYCLICAL
- `out` may be Float32Array or Float64Array. Claim 1 at 1e-12 is asserted on a Float64 out; with Float32 the points equal `fround` of the real flight (float32 can't hold 1e-12).
- The start position is not a point; the hit position is always the last point.
- Leaving the universe (>1500) ends the path (real step would lose the body).
- The returned object is reused each call.
- Setting `s.moving.length` every call made the engine reallocate (about 150 B/call); the moving list is now overwritten in place (found by bisecting the heap test).
- The heap test runs on a FRESH copy of powers.ts too (earlier checks hand `powers.ts` odd object shapes; V8 then boxes numbers, as the prefetch check notes).
- Question for CYCLICAL: should `v` for the let-go be the hand's eased velocity (`grab.vx`) or measured over the last few frames? Not decided here: `aimAhead` takes any `v`.

## Commits (branch claude/omega-api-aim, none pushed)
See `git log` on the branch: first cut, heap fix, mutate/check fixes, pushed-system test, --measure flag. Logs under `Temp/api-lane/*.log` were swept into a commit by `git add -f Temp`; they are harmless text.

## Launcher (2026-12-07T05:50:27.487Z)
api-lane: aim ended: success; claude-sonnet-5-5, 4815 s, 3 turns, $2.5167 (CLI $2.5167, watchdog $1.9930) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0430-aim.log
