STATE: done

# API-MARKGO: T1 MARK AND GO planner (SCALE-STRETCH card 6)

Branch `claude/api1213-markgo`. Files: `app/lib/backdrops/cyclical/mark-go.ts`, `Temp/check-cyclical-markgo.cjs`,
`Temp/cyclical/mutate-markgo.cjs`, this report. Nothing else touched.

## The API (pure, no clock, no random, inputs never written)
- `engage(camera, target, w, h, {standOff?}) -> { mark, leg, t: 0, pose }`: a click. Camera not moved.
- `markOf(target, camera, w, h) -> { sx, sy, depth, shown, behind, units, ly, words }`: bracket cell and "2,300 LY" (units x `LY_PER_UNIT`, imported from `./layout`).
- `planLeg(camera, target, opts?) -> Leg` (turnRolls whole, goRolls fractional, `rolls` total).
- `poseAt(leg, t) -> camera`: pure in (leg, t). t=0 is the camera as it was.
- `rollT(leg, t, notches) -> t`: the ONLY thing that changes t (notches >0 in, <0 out, ends hold).
- `MARKGO = { turnStep: 2.4 deg, rate: 1.2, standOff: 2, clearRadii: 4 }`.
Camera/target are plain objects shaped like starfieldplus `Camera` (x,y,z,f*,r*,u*,focal) and `{x,y,z,radius?}`.

## How CYCLICAL wires it (exact calls; edit nothing else)
```ts
import { engage, poseAt, rollT, markOf } from './mark-go';
// click on a star (the one `seen` place the drawing uses):
mark = engage(galaxy.camera, { x, y, z, radius }, w, h);          // { mark, leg, t:0 }; draw BRACKET at mark.mark.sx/sy, text mark.mark.words
// each frame while marked, the bracket follows:  markOf(target, galaxy.camera, w, h)
// wheel (notches from wheel.ts: <0 in, >0 out -> pass -notches so in = +1):
mark.t = rollT(mark.leg, mark.t, -notches);
Object.assign(galaxy.camera, poseAt(mark.leg, mark.t));            // pose is applied only from a roll
// ESC / click on empty sky: mark = null
```
Frames between rolls may ease `t` toward the rolled value; never advance it on a timer.

## Check output (word for word)
`check-cyclical-markgo: 5 claims held (in/out to 1e-9, caps over 200 pairs, turn before go, no NaN, nothing flies)`
Claims: 1 in/out 30 rolls to 1e-9 (12 legs) and t=0 gives the camera back; 2 turn <= 2.4 deg and no body as far as the target
nearer than 1.2x per roll, 200 seeded pairs; 3 turn before go, straight ahead = 0 turn, short way, ends looking at target,
stand-off (4 radii when sized); 4 no NaN behind / at camera / 1e-300 / galaxy / NaN / Infinity, frozen inputs; 5 nothing flies.

## Plants (`node Temp/cyclical/mutate-markgo.cjs`): "unplanted green, all 14 plants turned the check red"
Red: click that flies; a roll of none advances t; turn past cap; go before turn; leg that does not give back; no stand-off;
screen cap off; long way round; NaN behind; sized body ignores radii; a clock in the planner; straight-ahead still turns;
bracket LY scale wrong; an input written to. Dropped one equivalent mutant: "go overshoots the end" (t is clamped to the leg,
so the stand-off clamp in `poseAt` is a belt-and-braces no-op).

## Where the code beats the document
- Section 18 says "1.25 nearer a roll"; section 7 and the brief say the on-screen cap is 1.2x. 1.2 wins: `MARKGO.rate`.
  So a roll is 1.2x. CYCLICAL's `ROAD.step` (1.25) is for the road, not this.
- The cap is guaranteed for the target and any body at least as far off as it (|e'| >= e - step). A body NEARER than the
  target on the path is the "goes round a sun" rule: not in this piece.
- Turn is an even share per roll (<= 2.4 deg), not "a share of the remaining angle" (that never ends); 180 deg takes 75 rolls.

## Not proved
- tsc through heavy-step: the run showed only the repo's unrelated generated-types errors (`PageProps`, `LayoutProps`) in the first lines;
  a final count of errors naming mark-go.ts was still running when this was written (see end of file). ESLint on mark-go.ts printed nothing.
- Never run in a browser or against the real camera; `check-omega-rolls` awareness of an engage (depth re-base, section 18) is CYCLICAL's.
- Rolls-to-frames easing and the "round a sun" rule are the owning lane's.

## Questions for the owning lane
- Should one wheel notch be one roll (as wired above) or several, to land section 18's "9 to 18 rolls across the dark"? With rate 1.2 a 150-unit hop is ~27 rolls plus the turn.
