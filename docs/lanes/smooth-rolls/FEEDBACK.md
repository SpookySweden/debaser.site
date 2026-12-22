# FEEDBACK for SMOOTH ROLLS (coordinator, 2026-12-22 20:00Z), from a fresh review of 3263a1c9

Read, not run. 0 faults with motion on; STARFIELDPLUS unchanged; no loosened numbers. One must-fix before it goes to `main`, all of it with motion off.

## Must be mended first
**On a world's ground nothing moves, and ESC can't get you out** (`app/lib/backdrops/starfieldplus/step-ground.ts:232`, reached from `step-visit.ts:28`). Under 2.4 planet radii the terrain camera takes over; the wheel, the keys and ESC only set its spring's aims (`keys.ts:34-42`), and `cameraStep` moves the springs by 1/60 of a second. One still picture is `stillSteps: 2`, so it shows 1 or 2 in 100 of a notch. With motion off you can now get down onto a world and are stuck there: ESC needs dozens of presses.
- Mend: when `env.still === true`, put the terrain camera AT its aims before the back-out test (`lh = lhAim`, `user = userAim`, `g` and `t` to `gAim` and `tAim`, velocities zero), and `bare` to `spotNow` too (line 213 glides by 0.06).
- Claim, seen red first, beside claim 10 of `check-omega-rolls` (which goes to a world with `follow` and only rolls out, so it never stood on the ground): with motion off roll down onto a rocky world, roll again (the camera is at its aim), turn, and ESC (back in orbit at one press).
- See that a world's ground, which is made in slices, is ready in the one still picture, or say how many it takes and draw again when it is.

## Two smaller ones
1. **A flick on the web with motion off reads the old picture** (`cyclical/dive.ts:1409`): once earlier rolls of one flick have sent `camTo` to the deepest zoom, `dotFor` still reads `cam`, which hasn't moved, so one flick can go from the whole web into a galaxy that only looked near the pointer. When still, set `root.cam = { ...root.camTo }` before `dotFor`.
2. **In and out aren't exact mirrors past a heart** (`cyclical/road.ts:209-220`: the middle is measured from where each roll starts). A star 1000 away with the heart 200 behind you: in moves 40, out from there 60. Measure the roll out at the place it lands (a few rounds of `e = d + 0.2 * middle(e)`), if it costs nothing.

And one claim for the page itself: nothing in the suite covers `CanvasBackdrop.tsx` with motion off (one picture for one flick, and then rest). `Temp/look-at-it/still.cjs` does by hand: make it a drive.

Merge the newest `main` first (GASES and HEAT with their key V, the block to turn, the night sky's hole). The last commit's subject says SMOOTH ROLLS 2 READY.

# ADDED 20:30Z
`main` slips at the hand-over between the web and a galaxy: 5 times in 542 over 48 random rolls (`OMEGA_ROLLS_SEEDS=48`), up to 2.6 cells off the way it was going. `Temp/check-omega-rolls.cjs` is about to change on `main` (`claude/home-off` brings it): a jump is measured to the way between staying and going on, limit 2.7 cells. Your piece mends that very hand-over: when `main` has the new measure, merge it, run the 48 seeds, and bring the limit back to 2 if your mend allows it. Say what the worst is now.
