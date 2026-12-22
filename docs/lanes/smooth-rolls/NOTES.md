# SMOOTH ROLLS: three faults of the flight (LOOK AT IT 5, 16, 12)

Films beside this file, before and after, same universe (`--cycle 2552 --at 0.30 --dot 7301`), 1920 x 1080, DOT SIZE 4, SIGNAL.

| # | Before | After | Tool |
|---|---|---|---|
| 5, past the heart | the zoom x1.49 to x2.0 in one picture and back out; most cells changed 39 to 52% | at most x1.16 to x1.23; 40 to 48%, about what the pictures round it change, and no drop to nothing after | `trace.cjs --only in --gap 90` |
| 16, the way out, 12 rolls flung at once | 0.42 to 0.74 of itself a picture just after the hand-over | 0.78 to 0.93 | `trace.cjs --fling --gap 90` |
| 12, reduced motion | wheel, click, keys: 0% changed; the words ran on | each brings one still picture; left alone 4 s: 0% changed and the same words | `still.cjs` |

Tools: `Temp/look-at-it/trace.cjs` (new), `LOOK_BASE=` a server kept by `film.cjs --serve`. `still.cjs` is now the drive `scripts/drive-omega-still.cjs` (the second session, below).

## Causes
- 5: a roll goes a fifth of the way to what it goes to. The pick changed from the heart (about 820 off) to a star far beyond it, so one roll, and those still owed, went several times as far. Now measured against the nearer of the two (`road.ts` `stepOf`, `follow`).
- 16: a galaxy's zoom had a limit a frame and the web's had none, so rolls still owed all went at once past the hand-over. One limit for both there: three frames, the most a picture takes, move one roll (`zoomfx.ts` `ROLL_PACE`).
- 12: the page heard nothing with motion off, and flights need frames. `CanvasBackdrop.tsx`, and arrival at once in `step-visit.ts`, `step.ts`, `sim.ts`, `survey.ts`.

## Claims, each seen red with its own plant
- `check-omega-rolls` 8 (plant: `stepOf` always a whole roll), 9 (plant: the pace back at 1.2 a frame), 10 (plant: flights not cut short). On the old code all three are red.
- `check-omega-survey`: a roll in from WHOLE with motion off (plant: the way there stepped).

## To know
- The web's limit holds for every zoom on it: ESC from the deepest takes about a second.
- Passing a heart takes more rolls than it did.
- Flung out from deep in a galaxy (not at the hand-over) one picture still shrank to 0.44 on this busy machine: a galaxy's own limit deep inside, 1.2 a frame, was left as it was.
- Motion off: crash marks are not shown, and a click on one inside a galaxy goes nowhere, as before.
- `same-sky`: 24 of 27 scenes the same, every STARFIELDPLUS one among them. `fall` and `sun` differ by 5 (they are rolled), `still` by 12.
- `checks:changed` before the last merge: 133 of 138. After it, of those 5, `check-cyclical-prefetch` is green and 4 are red on `main` too, with the same words: `check-cyclical-dive`, `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus`. Run past its first red, `check-cyclical-dive` misses the same six claims on both (two pinned prints, four speeds).
- Speed can't be judged here. To time: a spiral's pull-back rolled in past its heart to a star, and out over the hand-over; and one still picture inside a galaxy with motion off.

# The second session (FEEDBACK.md), motion off

| What | Before | After |
|---|---|---|
| On a world's ground | a roll went 1 or 2 in 100 of a notch, ESC needed dozens of presses | each roll, arrow, turn and drag is there in its one picture; one ESC is back in orbit |
| The ground in that picture | coarse, 14 to 25% of it still to come, its rivers not made; the ground itself came up to 2 rolls late | whole: drawn again it is the same. It takes ONE picture, not several |
| One flick from the whole web | went elsewhere than the same rolls one at a time in 12 of 36 places | the same, 36 of 36 |
| In and out past a heart | out went 1.7% of the way off (11 of 1,625) | out undoes in |
| Left alone | the page drew the same picture again every 2 seconds | nothing is drawn (found by the new drive) |

- How the ground is whole: with motion off a world is made at once, and `terrainDraw` bakes its tiles and rivers and draws until nothing is wanted. Here: about 0.8 s once, at the first picture near a world; about 0.1 s a roll after.
- A drag let go stops where it is: one step's speed would have thrown it round the world.

Claims, each red on the code before: `check-omega-rolls` 11 (the ground), 12 (the flick), 13 (out undoes in); `drive-omega-still` (one flick, one picture, then rest).

To know:
- The hand-over's limit (the feedback's 20:30Z addition), over 48 seeds with `main`'s new measure: 1,029 hand-overs, the worst 2.52 cells, once; the next worst 1.07. So the limit stays at 2.7: 2 would be red on one seed of the 48 (green on the nine the check runs). That one was not looked into.
- One picture on the ground can hold a slow machine up: the reviewer timed up to 1 s on first nearing a world at 1920 x 1080, and up to 1.5 s at twice the cells each way. To time at home.
- The fresh review: no must-fix on the site. It doubted claim 12 (green with the mend out) and saw two spots where a flick still differed. The rolls one at a time were letting the web's clock run on meanwhile; with the clock held the two are the same at 36 of 36, and without the mend 12 of 36 differ. Claim 12 holds the clock now.
- The whole proof, with `main` at e53fe666 merged: `verify` passes. `check-omega-rolls` 13 of 13. `drive-omega-still` holds (Linux, the mock dev server; not driven on Windows). `checks:changed` 139 of 146; of the 7, `check-cyclical` and `check-starfieldplus-grand` are green alone (load), `check-omega-rolls` lacked samples on the new `main` and looks at more places now (no bar lowered), and 4 are red on `main` alone here too: `check-cyclical-dive` and `check-starfieldplus` (speed), `check-floating-player`, `check-starfieldplus-descent` (a pinned print).
- After that run only the drive's aim, those samples and these notes changed, no site code.
- Not done: the "20 minutes a push" rule slipped more than once, while long checks ran.
