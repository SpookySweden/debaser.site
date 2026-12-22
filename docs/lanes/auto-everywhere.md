# AUTO EVERYWHERE (2026-12-22)

CYCLICAL OMEGA's DETAIL AUTO now watches the frame inside a galaxy too, and steps down and back up there. Code:
`app/lib/backdrops/cyclical/auto-near.ts` (the watch, pure), wired in `cyclical/dive.ts`; the widest view's own ladder is untouched.

## What goes, in what order

The same order everywhere, because at each place the thing looked at is never in it until the dots themselves change.

Measured anew on 2026-12-22 on the rebuilt night sky, the sky map in it (`Temp/AUTO-EVERYWHERE/table.cjs`, 1920 x 1080, steps in turns, 21 rounds, a cloud machine;
differences under about half a ms are within its noise):

| Step | What goes | Star (4.7 ms) | World (5.7) | Ground (9.1) | Out from a star (9.5) | Black hole's heart (17.2) |
|---|---|---|---|---|---|---|
| 1 | the thin gas adrift in front; half of the night sky's faintest specks, single cells | saves 0.3; specks 325 to 164 | 0.3; 325 to 164 | 0.2; 995 to 525 | 0.8; 154 to 76 | 0.2; gas only, no specks |
| 2 | half of what was left of the specks; the great clouds coarser | 0.4 in all; 77 left | 0.4; 77 | 0.5; 268 | 1.4; 32 | 0.4 |
| 3 | DOT SIZE 4 to 5 | 0.8 in all | 0.3 | 3.0 | 2.0 | 2.9 |
| after | the ground's own step (Luke's D17), only if all that is gone and it still takes over 22 ms | - | - | its close detail | - | - |

What this says:
- **Steps 1 and 2 now take little and give little**: under a tenth of a star's or a world's frame, all of it from the specks. The gas in front and the
  coarser clouds save nothing that can be measured at a star, a world or the ground; the clouds do out from a star. The new sky is itself cheaper.
- **The small far galaxies are no longer thinned.** `main` made them few and faint, and the nearest are now the map's own; all of them gone saves
  0.1 ms at a star, and they are the part of that sky somebody may be looking at.
- **Nothing looked at goes before the dots do**: in the pictures below, steps 1 and 2 change not one cell of the sun, the world or the ground.
- The dots save most where the picture is full (the ground, the heart), and little at a star or a world.
- For the coordinator: if the laptop agrees, steps 1 and 2 could be one step, so a slow machine reaches the dots 2.5 s sooner. Not done: nothing new was asked for.

## How it stays calm

- Slow is a middle frame over 14 ms for 2.5 s (a screen's frame is 16.7). One slow frame, or one in nine, moves nothing.
- The first 2 s at a place, the first 2 s after a hidden tab or a pause, and flights are not judged.
- SANDBOX paused, or at REAL TIME: nothing is judged, nothing steps down or back, nothing fades, the ground's own step neither. Gone to another place
  meanwhile, that place is as it was left (over the whole galaxy the dots are 4 again). At 1 MINUTE/S and faster it is watched as ever.
  So a slow machine left at REAL TIME stays at the step it had, slow or not.
- It comes back a step at a time, after 30 s with room to spare; a try that fails waits four times longer for the next.
- Each place keeps its own steps; the web and the whole galaxy get their dots back when you leave, and so does WHOLE's chart (W) while you look at it.
- Dots brought from a star to its world stay until the frames there show room.
- The night sky fades between steps. When the dots change, the last picture is held, and what is followed keeps its place on the screen
  (before, the view swung 14 degrees: it was kept in cells of the old size). That mends the DOT SIZE slider in OMEGA too.
- Nothing is written to the settings: the DOT SIZE slider goes on saying 4.

## What is different from before, to know

- A DETAIL picked (HIGH, MEDIUM, LOW) keeps exactly what it had: the older watch still sheds the sky and the ground there over 22 ms (Luke's D17; the
  coordinator, 2026-12-22: these steps are AUTO's alone). The branch first took that away; mended as it was joined, with claim 7b and two plants.
  The heart's own care (`grand.ts` CARE) and the crowd's room (`live-cap.ts`) are as they were.
- With AUTO, that older watch no longer sheds the sky: these steps do, sooner (14 ms) and more slowly (2.5 s a step, not 0.4).
- DOT SIZE 4 is how it comes, so somebody who chose 4 on purpose can't be told apart and may get 5. Any other DOT SIZE is kept, so AUTO never
  goes past 5.
- At step 3 a sun small on the screen can lose its drawn rim: the rim needs a certain number of dots across.

## Joined with `main` (2026-12-22, evening)

Four times, `dive.ts` by hand in three: the calm night sky, no light darker than the page, the long red glow, SANDBOX's pause and WHOLE; the ways of
seeing, the block and the old hole; SPARKLE and the drawing in's law; HOME OFF, SECOND SUNS and the sky map. Both sides kept. A fresh reviewer found two faults, both mended, each with a claim: WHOLE's chart kept a star's bigger dots; and a
place gone to while paused had the night sky of the place before.

## Proof

- `Temp/check-omega-auto-near.cjs`: a made-up clock, then the real sky. 31 faults planted, each seen red (`Temp/AUTO-EVERYWHERE/mutate.cjs`).
- Stepping for real, frames made 3.2 times longer (`Temp/AUTO-EVERYWHERE/slow.cjs`, two at a time on a busy machine), the middle frame before and after,
  ms: a star 28.8 to 19.7, a world 32.7 to 21.2, the ground 39.2 to 19.1, out from a star 27.0 to 23.4; all three steps within 10 s, the view turned by
  0.07 degrees at most as the dots changed. Quick again, the star and the world had their dots back after 30 s; the ground and the galaxy had not within the 36 s watched.
  (Taken on the first of the four joins, like the hunt below.)
- The whole proof, on 8baad79c (`main` at dca8bc0d joined; only this page changed after it), on a cloud machine: typecheck, lint, tokens and build green; 142 of the 145 checks the change can affect green.
  The three red are red on plain `main` there too, alone: `check-cyclical-dive` (its speed limits), `check-floating-player`, `check-starfieldplus-descent` (a pinned print).
- A quick machine loses nothing: 1,576 pictures in 27 scenes are that `main`'s cell for cell (`Temp/SPLIT-OMEGA/same-sky.cjs`, AUTO off); the check holds AUTO on, quick, to AUTO off.
  Nor is a frame slower: the two trees in turns, six rounds, heart 19.5 and 19.8 ms, out from a star 8.6 and 8.5, star 6.7 and 6.7 (`old-new.cjs`; on the third join).
- Real browsers (on the third join). Chrome on GitHub's Windows computer, 1920 wide, a quick machine there (3 ms): never stepped, dots 4 all along. Here at 6400 wide, a slow one: dots 5 once,
  held at the star, and the web had its 4 again.
- `main` went on past dca8bc0d while this was proved. Its 0d1aeee8 (SMOOTH ROLLS, ONE LIFE) was joined in a throwaway copy: no conflict, typecheck and eight checks green there
  (this one, survey, rolls, night sky, block, SANDBOX's two, the governor). The whole proof was not run on that.

Pictures, each four of the same moment, true size (steps 0 and 1 over 2 and 3), made again and looked at: `auto-everywhere/star.png`, `world.png`,
`ground.png`, `galaxy.png`.

## To time on Luke's laptop (the coordinator)

HOME's galaxy (its switch is off in OMEGA now: the tool goes in to it all the same), the system nearest 0.45 of its radius, 1920 x 1080, DOT SIZE 4, DETAIL HIGH and then AUTO, each held a minute:
1. **star**: close, zoom 0.02 of the arrival. 2. **world**: its first rocky world, six radii off. 3. **ground**: down on that world, night side, galaxy low ahead.
4. **galaxy**: the same star from zoom 30. 5. **heart**: at the great black hole, the dearest of all here.

`node Temp/AUTO-EVERYWHERE/table.cjs star|world|ground|galaxy|heart 21` stands at each of them and prints each step's time.

## The readings that stopped on the web

Two early browser runs, cause never known. Tried again with a drive that says which side stops (the browser, the page or the thread: `Temp/AUTO-EVERYWHERE/stop.cjs`),
this branch and `main` side by side: 200 s at 3840 wide, 120 s at 6400, 60 s at 1920 with the site's window up. Six runs, 26,697 pictures: no stop on either,
no errors. At 6400 a second now and then had no picture, on both. So it is neither explained nor shown to be `main`'s; it has not come back.

## Not proved

- Luke's laptop. The 14 ms is reasoned from his older figures (star 16.9, world 10.2, ground 11.7); the new night sky was not in them. The knobs are
  in one line, `NEAR` in `auto-near.ts`.
- The moment the dots change was measured (the camera, the picture put back), not watched by eye on a real screen.
