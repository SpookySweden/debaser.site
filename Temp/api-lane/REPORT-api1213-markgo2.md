STATE: done

# API-MARKGO2: MARK AND GO in 9 to 17 rolls (fix to my own mark-go.ts)

Branch `claude/api1213-markgo2`. Files: `app/lib/backdrops/cyclical/mark-go.ts`, `Temp/check-cyclical-markgo.cjs`,
`Temp/cyclical/mutate-markgo.cjs`, this report (the raw outputs are `Temp/api-lane/out-*.txt`).

## What changed (CYCLICAL's judgement: faster GO per roll, caps stay per frame)
- `MARKGO.turnStep` 2.4 deg and `MARKGO.rate` 1.2x are now explicitly PER FRAME and unchanged.
- A roll is several frames' worth. New `stepT(leg, t, goal)`: one frame of easing from t toward the rolled value, never a step
  that passes either cap (turn 2.4 deg, 1.2x on screen), never past the goal, and never across the turn/go boundary in one step.
- Turn: an even share per roll, at most `turnStep * turnFrames` (turnFrames 15 = 36 deg a roll). Half turn = 5 rolls.
- Go: `goRolls` = ceil(2.5 per e-fold of distance/stand-off), clamped to 9..12; `leg.rate` (new field) is the per-roll division
  (1.196x for a 10-unit hop, 1.7x for 150, up to ~3.8x for a galaxy hop). A leg is therefore 9 to 17 rolls, turn included, at any
  distance and any turn.
- Rate 1.25 vs 1.2: kept 1.2. It is now the per-FRAME cap (section 7 / STARFIELD's 1.2x-a-frame); the document's 1.25 was per roll and a
  roll is now a variable multiple of frames. Turn "as a share of the remaining angle": not done, an even share per roll (a share of the
  remaining never ends; as before).
- Old claims kept; claim 1 now walks 8 rolls in and 8 out (a leg is no longer 31+ rolls), claim 2 caps per frame via `stepT`,
  claim 3 expects the turn at 36 deg a roll, claim 5's sample t moved from 40 to 12.

## How CYCLICAL wires it (the one added call)
```ts
import { engage, poseAt, rollT, stepT, markOf } from './mark-go';
mark = engage(galaxy.camera, { x, y, z, radius }, w, h);   // click: t 0, nothing moves
mark.goal = rollT(mark.leg, mark.goal ?? mark.t, -notches); // wheel: sets the GOAL (in = +1 each)
// every frame while marked (this is the only place t moves toward the goal):
mark.t = stepT(mark.leg, mark.t, mark.goal);
Object.assign(galaxy.camera, poseAt(mark.leg, mark.t));
```
Because the roll sets a goal and each frame takes a capped step, a fling of the wheel can never whip a body past 1.2x a frame.

## Check output (word for word)
```
check-cyclical-markgo: 7 claims held (in/out to 1e-9, per-frame caps over 200 pairs, turn before go, no NaN, nothing flies, hops of 10-500 units take 9 to 18 rolls, per-frame easing)
  rolls (turn + go) by hop and turn angle: 10 units: 0deg 9, 45deg 11, 90deg 12, 135deg 13, 180deg 14; 50 units: 0deg 9, 45deg 11, 90deg 12, 135deg 13, 180deg 14; 150 units: 0deg 11, 45deg 13, 90deg 14, 135deg 15, 180deg 16; 500 units: 0deg 12, 45deg 14, 90deg 15, 135deg 16, 180deg 17; 1249 frames eased
```
New claims: 6 = rolls for hops 10/50/150/500 at 0..180 deg each <= 18 and >= 9, go >= 9, rolls never fall as the hop grows;
7 = per frame at 60 fps, with the wheel flung and reversed part way, no turn past 2.4 deg, no body changing past 1.2x (in or out),
always toward the goal, arrives, one roll is more than one frame (where rate > 1.2 or there is a turn).

## Plants (`node Temp/cyclical/mutate-markgo.cjs`): "mutate-markgo: unplanted green, all 25 plants turned the check red"
14 old (the turn-cap one re-aimed at the new formula) + 11 new, all red: goMax 30 (500-unit 180 deg hop = 19 rolls); goMin 1
(10-unit hop = 5 rolls); turnFrames 1 (75-roll turn); turnFrames 30 (72 deg a roll); a frame ignores the turn cap; a frame turns 2x;
a frame ignores the go cap; a frame goes 1.5x; rolling out goes 2x a frame; the easing overshoots the goal; an uneven rate that ends early.
No plant dropped as equivalent (the earlier dropped one, "go overshoots the end", is still a no-op).

## Proof of tsc / eslint (exit codes captured, no grep pipes)
`npx tsc --noEmit -p .` through heavy-step (gaming PC): tsc_exit=0, no `error TS` lines. `npx eslint app/lib/backdrops/cyclical/mark-go.ts`: lint_exit=0.

## Not proved / choices / questions
- Never run in a browser or on the real camera; `check-omega-rolls` and the round-the-sun rule remain CYCLICAL's.
- The 500-unit 180 deg hop is 17 rolls; the 1100-unit far loner is 12 go + turn (document's 18 holds; the cap for all legs is 17).
- A 10-unit hop is 1.196x a roll, so one roll is one frame there (under the cap); that is expected, not a jump (it still takes 9 rolls).
- Choice beyond the head: constants goMin 9, goMax 12, goPerFold 2.5, turnFrames 15 are mine, chosen so the max is 17. Question: does the
  wheel want fewer than 9 for a very short hop (the head said "at least 9", kept)?
- `rollT` is unchanged and still pure; `stepT` is new API (no clock; the caller calls it once a frame).
