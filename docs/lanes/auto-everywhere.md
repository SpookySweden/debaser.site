# AUTO EVERYWHERE (2026-12-22)

CYCLICAL OMEGA's DETAIL AUTO now watches the frame inside a galaxy too, and steps down and back up there. Code:
`app/lib/backdrops/cyclical/auto-near.ts` (the watch, pure), wired in `cyclical/dive.ts`; the widest view's own ladder is untouched.

## What goes, in what order

The same order everywhere, because at each place the thing looked at is never in it until the dots themselves change.

| Step | What goes | Star, world | Ground | Whole galaxy |
|---|---|---|---|---|
| 1 | the thin gas adrift in front; half of the night sky's faintest specks and small far galaxies | the sky thins a little | the sky over the horizon thins | only the gas: no night sky out here |
| 2 | half of what was left of those; the great clouds coarser | thinner again | thinner again | coarser clouds |
| 3 | DOT SIZE 4 to 5 | everything chunkier | everything chunkier | everything chunkier |
| after | the ground's own step (Luke's D17), only if all that is gone and it still takes over 22 ms | - | its close detail | - |

Why: a part was left out at a time and the frame timed (`Temp/AUTO-EVERYWHERE/parts.cjs`). Near a star the old in-galaxy steps save almost
nothing; the night sky's faint things are about a fifth of the frame, and thinning them is hard to see; the dots save the most, but are
the one step that touches what is looked at, so they are last. The black hole's heart has a memory of its own and the same order.

## How it stays calm

- Slow is a middle frame over 14 ms for 2.5 s (a screen's frame is 16.7). One slow frame, or one in nine, moves nothing.
- The first 2 s at a place, the first 2 s after a hidden tab or a pause, and flights are not judged.
- It comes back a step at a time, after 30 s with room to spare; a try that fails waits four times longer for the next.
- Each place keeps its own steps; the web and the whole galaxy get their dots back when you leave.
- Dots brought from a star to its world stay until the frames there show room.
- The night sky fades between steps. When the dots change, the last picture is held, and what is followed keeps its place on the screen
  (before, the view swung 14 degrees: it was kept in cells of the old size). That mends the DOT SIZE slider in OMEGA too.
- Nothing is written to the settings: the DOT SIZE slider goes on saying 4.

## What is different from before, to know

- A DETAIL picked (HIGH, MEDIUM, LOW) now means nothing in a galaxy sheds by itself. Until now an older watch shed the sky and the ground
  there over 22 ms whatever DETAIL said. The heart's own care (`grand.ts` CARE) and the crowd's room (`live-cap.ts`) are as they were.
- With AUTO, that older watch no longer sheds the sky: these steps do, sooner (14 ms) and more slowly (2.5 s a step, not 0.4).
- DOT SIZE 4 is how it comes, so somebody who chose 4 on purpose can't be told apart and may get 5. Any other DOT SIZE is kept, so AUTO never
  goes past 5.
- At step 3 a sun small on the screen can lose its drawn rim: the rim needs a certain number of dots across.

## Proof

- `Temp/check-omega-auto-near.cjs`: a made-up clock, then the real sky. 21 faults planted, each seen red (`Temp/AUTO-EVERYWHERE/mutate.cjs`).
- A quick machine loses nothing: 1,576 pictures in 27 scenes, STARFIELDPLUS's among them, are `main`'s cell for cell
  (`Temp/SPLIT-OMEGA/same-sky.cjs`, AUTO off); the check holds AUTO on, quick, to AUTO off.
- Stepping for real, frames made three times longer (`Temp/AUTO-EVERYWHERE/slow.cjs`), the middle frame before and after, ms: a star 20.1 to 14.2,
  a world 23.7 to 16.5, the ground 25.4 to 15.3, all three steps within 10 s; quick again, it came back at each (first step after 30 s).
- A real browser on a busy machine (`Temp/AUTO-EVERYWHERE/drives.cjs`): AUTO went to dots 5 once, in the galaxy, held them at the star (about 11 ms), and
  the web had its 4 again. DETAIL HIGH picked stayed whole at 17 to 23 ms; DOT SIZE 5 picked stayed 5.
- On GitHub: the checks the change can affect, typecheck, lint, tokens, build. The five that must be judged at home, here: four green;
  `check-cyclical-dive` is red on its speed limits, as plain `main` is on this machine.

Pictures, each four of the same moment, true size (steps 0 and 1 over 2 and 3): `auto-everywhere/star.png`, `world.png`, `ground.png`,
`galaxy.png`.

## Not proved

- In two early browser runs the readings stopped moving on the web, after about 10 to 50 s, cause not known. It did not come back in eight more runs
  or in 41,600 frames without a browser (`Temp/AUTO-EVERYWHERE/hunt.cjs`). Whether `main` does it too is not known.

- Luke's laptop. The 14 ms is reasoned from his figures (star 16.9, world 10.2, ground 11.7): by those only the star steps down. The new
  night sky was not in them. The knobs are in one line, `NEAR` in `auto-near.ts`.
- The moment the dots change was measured (the camera, the picture put back), not watched by eye on a real screen.
