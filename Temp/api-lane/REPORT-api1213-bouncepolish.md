STATE: done

# API-BOUNCEPOLISH: the galaxy opening, brushed up (branch claude/api1213-bouncepolish)

Only `app/lib/backdrops/cyclical/darkmatter.ts` (drawOpening and its exported helpers) is changed in the app. Nothing moves backwards: the head curve is the bounce's, untouched.

## What I found and did (your four points)
1. **Later stages arriving early / background lighter at 15-25 s.** Cause, measured (`analyse.cjs`: mean luma and pixel difference vs today's code frame by frame, 45 s at 100 ms): two things in the bounce's own helpers, not the opening's clock: `openingSwell` (the glow's width over the infant minute) was a quicker curve than today's, and `openingFlash` left a 0.12 floor of white that decayed over the whole infant minute (difference to today still 4.5 luma at 45 s). Fix: `openingSwell` is today's `6 + 7*ease(infant)` again; the flash is today's own curve. **After the flight (14.4 s) every frame is today's to the pixel** (check 8: 36 frames from the flight's end to the opening's end, 0 cells differ). Only the flight differs, and in it the quick throw is kept.
2. **Edge pull-backs.** They were specks (and the dim glow dither) leaving the frame sliced at full size while the next-farthest speck took over. A knot whose place is off the picture now dwindles to nothing within `OPENING_EDGE` = 12 cells of the edge (`openingFade`, `openingEdge`; its whole streak with it). Real geometry (`openingKnot`) is tested: 288 places (188 off the picture) x 865 frames, none sliced at full size, a knot's reach never comes in by more than 0.20 cells. In the picture the pull-backs of the farthest lit cell went from four (3 cells, 7.4-8.3 s) to two of 1.5-2.0 cells at 6.1-6.2 s, where a fading speck hands the "farthest" to another one. **Not zero, and I say so:** with 11 knots the farthest lit cell must change when the farthest knot leaves; the claim is that nothing is cut off, not that the farthest-cell number never drops. The picture claim keeps the old 3-cell slack.
3. **Flash.** Today's curve, `0.25*(1-ease(flight/OPENING_FLASH_END))`, `OPENING_FLASH_END = 1` (named: the flight's end, 14.4 s), exactly 0 from there, no floor, no step. I first tried a faster fade (gone by 10 s); it made the backdrop darken ahead of today (mean luma 49 vs 82 at 4 s), which is the very thing you flagged, so I did not keep it (a plant covers it).
4. **Other things on the strip, found and fixed:**
   - **A pop of brightness at the flight's end** (mean luma +5.7 in one frame, 7.25 in today's code): the first faint matter (the white speckle) and the pulsing areas' light all appeared on one frame. Now the matter comes in speck by speck over the last 40% of the flight (`openingMatter`, 0 until 0.6, smooth S), and each place's area light comes up as its own knot arrives (`openingGlow`, from 0.8 of the knot's way), drawn by running the infant minute's own first picture in preview, each cell shown by its place's glow (the closure `areas(glows)`; the infant minute calls the same code with null, hand-over state untouched in preview). Worst frame-to-frame step over the whole flight at 60 fps is 0.907 (of 255; the floor's own 8-bit step is up to 1.0), today's code was 7.25 at 100 ms sampling.
   - Easing stutter: the head curve is a single ease-out cubic with no seams; far knots wait at the point until 0.167 of the flight (by design, "follow"). I left that and the instant start at 3x average speed: both are the approved bounce.
   - Bunching: no change; knots start together at the middle by design.

## How it is wired
Nothing to wire: inside drawOpening. New exports, for the check: `OPENING_FLASH_END`, `OPENING_EDGE`, `openingFlash(flight)` (one argument now), `openingSwell`, `openingGlow`, `openingMatter`, `openingEdge`, `openingKnot`, `openingFade`. The drawing code of the post-flight section moved into a closure `areas(glows)` (indented, same lines): that is most of the diff, not behaviour.

## Look at the strip (`I:\DEBASER\sessions\handovers\timeline-motion-bounce-polish-strip.png`, GIF `timeline-motion-bounce-polish.gif`, TODAY above, POLISHED below, 45 s at real pace, 480x270)
I looked at it. The floor is the same pale-to-blue as today's all through. The specks leave the middle sooner and spread wider (by 5 s the POLISHED specks are across the screen, today's still crowd the middle); each one only goes outward. From about 5 s a soft glow starts around the knots that have arrived, growing to the full infant picture; the faint white matter dust fades in across the floor from about 9 s instead of arriving at once. At 14.5 s and 20 s the two halves are the same picture. Nothing moves backwards. (Frames in the GIF's reach printout include the matter dust, so its "farthest lit" numbers are not used.)

## Proof (check, word for word, gaming PC, all held)
```
1. never backwards, ends home: 21 leads x 864 frames
1. never backwards, ends home: 21 leads x 3456 frames
2. the near lead; the far follow by 0.167 of the flight
3. speed only ever falls after the knot leaves
4. the area grows 6 to 13 on today's clock and never shrinks
5. the flash fades without a step over 864 frames: first 0.250 and exactly 0 from 1 of the flight
6. glow, matter and edge fade: 0 to 1, monotone, no step
7. edge: 288 places (188 off the picture) x 865 frames: none sliced at full size, reach never in by more than 0.20 cells
8. the stages after the flight are today's, to the pixel: 36 frames identical
9b. lit cells grow by at most 107 a frame while the knots arrive (limit 250)
9. no brightness jump: worst frame step 0.907 (limit 1.5) over 868 frames; mean luma 91.3 to 42.7
10. in the picture: reach 172 cells, 17 at a tenth; floor luma 23381 to 9421
check-omega-opening-motion: all held
```
(8 compares against today's code compiled from `Temp/fixtures/darkmatter-today-8300559c.ts`, the commit before the bounce; 9b was added last and re-run on SERVER; the earlier PC run was before 9b.)

## Plants (`node Temp/cyclical/mutate-opening-motion.cjs`, 3 groups of it on the PC; 26 runs + the group-C survivor re-run)
Unplanted: GREEN. The bounce's 14 old plants, adapted to the new helper text (the old "flash ends with the flight" is now the normal state, dropped as no longer a fault; "flash steps at the flight end" and "swell overshoots" re-aimed): all RED (8 of them in group A, 5 in group B, rest as listed). New, all RED:
- swell on the bounce's quicker clock (check 4); flash with a 0.12 floor (5); flash named time past the flight (5); flash dying at 0.7 of the flight, i.e. the backdrop darkening ahead of today (5); floor cooling on a 10%-quicker clock after the flight (8, pixels); matter popping at the flight end (6); matter wiped through the flight as before (9, brightness +3.3); glow popping on at arrival (6); no edge fade (6, 7); off-picture knots never fading (7); an on-picture place fading (7).
- "no per-place gate" (every area lights at the first glow) first came back GREEN: the brightness limit was too loose for it. I added claim 9b (lit cells may grow by at most 250 a frame before the matter; legit worst 107); re-run: RED ("lit cells grew by 12400 in one frame").
- Group A: 8/8 as expected; group B: 10/10; group C: 6 of 7 as expected, the 7th fixed as above and re-run alone (GREEN unplanted, RED planted). The final check text (with 9b) ran green on SERVER only; the other plants were run on the text before 9b, which only adds a claim, so they stay red.
- Dropped as equivalent: none.

## tsc / eslint (exit codes captured)
- `tsc --noEmit -p .` (SERVER, node_modules junctioned from the main checkout, removed again): exit 2, **16 errors, all `Cannot find name 'PageProps'/'LayoutProps'`** (Next's generated route types are not in this worktree); none in darkmatter.ts or anything I touched. Not run on origin/claude/api1213-bounce for comparison.
- `eslint app/lib/backdrops/cyclical/darkmatter.ts`: exit 0, no output.

## Frame cost: NOT met, said plainly
SERVER (Intel i5-8500), harness 640x360, flight seconds 2-14, 3 runs, with other lanes loading the machine so the numbers are noisy (today's code read 12-21 ms here, 3 ms when quiet on the bounce's run): today 18.6/21.0/14.4, bounce 12.2/11.3/14.7, polish 21.9/92.3(outlier)/28.8; today's infant-minute frames (20-32 s) 14.8/23.0/19.6. So polish flight frames cost about what the infant-minute frames that follow cost (the preview draws that same picture), but roughly 1.5-2x the bounce's flight frames from about 5 s to 14 s. Not a new worst frame for the opening, but the brief's "no worse than the bounce" is not shown. If you want it back: drop `areas(glows)` in the flight (keep the matter fade, the flash and the edge fade, which are cheap) and the light pops in again (+2.7 luma at the flight's end). A quiet-machine rerun: `node Temp/api-lane/bounce-r5/cost2.cjs` (`--alone`).

## Choices and questions
- Choice: the flash is today's curve, not a new quicker one (see 3). Question for the owning lane: if you want a faster-fading flash anyway, it has to take the backdrop darkening with it.
- Choice beyond the head: new exported helpers in darkmatter.ts (a bigger set than the bounce's three) and a large re-indent of the area picture into a closure.
- Temp/ is git-ignored: the check, mutate, fixture and tools were added with `git add -f`. The check now finds typescript in the worktree's node_modules or in `C:/DRIVES/G/debaser.site/node_modules`.
- Not looked at: live on the site, SANDBOX fast speeds, phone width, the calm (reduced-motion) path (flight = 1 there, so the preview and fades never run).
- The place list used in the preview is the same `pour.owner` the infant picture uses; with the pour not yet made, each place draws its plain bloom at its own glow (not exercised by the check or the GIF, which use a made pour).

## Commits
Branch claude/api1213-bouncepolish: `8298180e` (the change, check, plants, fixture), then the 9b claim commit and this report. Pushed to origin (this branch only; never main).
