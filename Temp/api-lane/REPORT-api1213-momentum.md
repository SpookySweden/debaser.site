STATE: done

# API-MOMENTUM: after an event, its momentum and entropy carry on (branch claude/api1213-momentum)

The event built is the **realm pulse** (every black hole's ring brightens at once). Today it is a third of a second and then nothing:
that is the weak-points table's rows 6 (nothing left after a pulse). Row 7 (feeding aftermath) and the bounce are not part of this piece.

## What was built
- New `app/lib/backdrops/cyclical/momentum.ts`: pure curves of "ms since the event began" (no clock, no random, no buffers, no imports):
  - `glowAt(into)`: today's half sine up to its peak (same numbers to 1e-12), then a cos² cooling over 6 s: leaves the peak with no
    speed, arrives at exactly 0 with no slope. Never rises again, never steps.
  - `waveRun(into)` = `1 - (1-u)^3`, u = into/4.5 s: a ring runs out from each hole, fast then ever slower to a halt at its reach
    (5 discs). Speed only falls, to nothing at the end: momentum.
  - `waveStrength(into)` = `(1-u)^2` with a smooth fade-in over the first 6 %: what it stirred thins out and goes: entropy.
  - `SETTLE` = 6166.5 ms: after it everything is exactly 0 and the picture is today's.
- `sim.ts` (the one file besides the new one; it is the table's file for rows 6 and 7, and not on the forbidden list):
  `sincePulse`, `realmGlow(now)` (exported), a `wave` state set once a frame in `renderCyclical`, and `drawWave` (a thin dotted
  dithered ring, light only, only over empty sky, row spans so it costs only the ring's cells). `renderCyclical` now reads
  `realmGlow` instead of `realmPulse` (`realmPulse` stays, exported, unchanged). `drawHole` got an optional last argument `rippling`,
  passed `rails.f < STILL_FROM` at its two call sites (so nothing in the still end, as the glow already).
- A disc "swell on a spring" (the prototype's) was **not** built: a spring rocks back, which Luke ruled out ("nothing reverses").

## How the owning lane wires it
Nothing to wire: merge the branch. The call sites: `sim.ts` `renderCyclical`: `const pulse = ... realmGlow(real)`; `wave.run/strength`
from `waveRun/waveStrength(since)`; `drawHole(..., rails.f < STILL_FROM)` (two sites in `renderPane`).
Time is the real clock (as the pulse already was), so SANDBOX's x1 and x10 make no difference.

## Proof (gaming PC, heavy-step)
`node Temp/check-omega-event-momentum.cjs`, green, word for word:
```
1. the glow: today's rise, then cools over 6000 ms, no step (worst 0.0042 in a frame), 0 at 6166.5 ms
2. the wave runs out only forward, its speed only falls: 6.66e-4 a ms to 1.10e-11
3. the stir fades in, then only thins out, 0 at 4500 ms (largest change a ms 0.00503)
4. no overlap over 400 slots; the same at x1 and x10 (58 shared samples); 187 samples before and after equal today's
   cells the wave adds: at 100 ms 103, 300 ms 398, 1000 ms 501, 2000 ms 342, 3500 ms 65
5. in the picture: equal before and from 6166.5 ms; 351 frames carry the light on; top 251073 at 456 ms, worst frame step 0.121 of it
check-omega-event-momentum: all held
```
Part 5 renders the real engine twice (today's `sim.ts` from git eaf7d4d3 against the new, plus a third compile with the wave off to
isolate the wave) at the same clock: pixel for pixel equal before the pulse and from SETTLE on (the "same final picture").

Plants, `node Temp/cyclical/mutate-event-momentum.cjs`: "all 14 as expected", the check green unplanted. Each red, with the reason:
1 glow cuts off at half its cooling: RED (step 8.0 in 16 ms) · 2 glow flickers up: RED (out of 0..1) · 3 glow never ends: RED (rose after the end) ·
4 rise not today's sine: RED · 5 wave overshoots and returns: RED · 6 wave speeds up: RED · 7 wave linear, stops dead: RED ("leaves fast and
arrives slow") · 8 stir strengthens again: RED · 9 stir never stops: RED · 10 stir pops in at full strength: RED · 11 carry-on cut at 333 ms:
RED · 12 wave never drawn: RED (not in the picture) · 13 wave never runs out: RED (125 cells at 300 ms, 89 at 1000) · 14 glow back to
today's pulse (no carry-on): RED. Equivalent mutants dropped: none (a first draft of 12 and 14 came back GREEN; the check was
strengthened (realmGlow == glowAt everywhere; the wave isolated by a wave-off compile) and they went red).
- `npx tsc --noEmit -p .` (gaming PC): no errors. eslint on momentum.ts and sim.ts: ASKED through heavy-step but still queued when I stopped, so NOT PROVED (tsc is clean).

## The GIF (TODAY above, NEW below, a pulse at quarter pace: a frame every 64 ms, shown 250 ms)
`I:\DEBASER\sessions\handovers\timeline-motion-momentum-r1.gif` (7.3 MB, 115 frames, 640x360 each) and `-r1-strip.png` (six moments:
0.45, 0.83, 1.5, 2.6, 4.0, 5.5 s after the pulse began).
**What someone sees** (I looked at the strip): at 0.45 s TODAY's holes are already dark again; NEW holes still wear a pale blue halo and
thin dotted rings have begun to run out round them (the big hole at top right shows two). By 0.8 and 1.5 s the rings have spread to a
few discs, paler, the halos cooling; at 2.6 s only the largest still shows a ring; at 4.0 s a faint halo and no ring; at 5.5 s it is
the same picture as TODAY. Nothing jumps and nothing comes back in. At this small view the rings are thin (the weak-points file says the
same); they read better near a hole. The GIF is over the 6 MB habit.

## Frame cost (assert nothing; SERVER-class: the gaming PC, 640x360, harness, 60 frames inside the carry-on, 3 runs each)
today 5.36 / 5.39 / 5.23 ms; new 5.73 / 5.73 / 5.58 ms: about +0.3 ms for the first 6 s after a pulse (once every 40 to 120 s); 0 otherwise.

## Not proved / choices / questions
- Not looked at on Luke's own screen (bigger than 640x360) nor live; no reduced-motion drive (`env.still` sets no wave and no glow, as before).
- Row 7 (feeding aftermath) is not built; the disc swell was left out on purpose (it returns). Row 6's three parts are glow, ring, wave.
- The 4.5 s / 6 s / 5-disc numbers are the weak-points table's (the prototype's) and invented, adjustable in `AFTER`.
- `drawWave` is drawn before `drawHole`'s own ring so on empty cells the wave wins the first rows of the ring at the very start (a tiny
  overlap while the wave is at the disc); invisible in the strip.
- "Same at x1 and x10": proved on the function (a function of real time alone) and `realmGlow` sampled at two paces. Not proved in a
  sandbox x10 render (the pulse was on the real clock already).
- Question for the owning lane: `realmGlow`, `momentum.ts`'s `AFTER` and the wave's reach are new exports; fine to keep?
- Temp/ is git-ignored: the check, the plant runner and the GIF script were added with `git add -f`.

## Commits
Branch claude/api1213-momentum (see `git log`); pushed to origin; never main.
