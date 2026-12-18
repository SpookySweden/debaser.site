STATE: done

# API-BOUNCE: the galaxy opening's BOUNCE, no backward motion (branch claude/api1213-bounce)

## What was built
`app/lib/backdrops/cyclical/darkmatter.ts`, `drawOpening` and three tiny pure helpers just above it (exported so the check can run the real
arithmetic to 1e-9; **a small step beyond "only drawOpening"**, said here: `openingHead`, `openingFlash`, `openingSwell`; drawOpening calls all three).
- **Curve: `openingHead(flight, lead)` = 1 - (1 - m)^3, m = clamp01(1.2*flight - 0.2*lead)**: an ease-out cubic. Why: it leaves the point at 3x the
  average speed, slows to nothing at the place, reaches 1 and never passes it (outBack's overshoot is gone), and is simple. lead = distance of the
  knot's place from the middle / half the width, capped at 1: near ones lead, far ones follow by 0.167 of the flight (the prototype's offset; measured).
- Tails: streak gap 0.03 + 0.07*(1 - head)^2 (long while fast, short as it slows). Head size unchanged.
- Floor flash `openingFlash`: 0.25 at the burst, 0.12 at the flight's end, then 0.12*(1 - ease(infant))^3 over the infant minute, to 0. **The prototype
  stepped here** (its flash was 0 at the flight's end, then 0.12 one frame later); this one is continuous.
- Area swell `openingSwell(infant)` = 6 + 7*(1 - (1 - infant)^3): fast, slowing into 13, never back (same ends as today: 6 and 13).
- Final picture: head(1, lead) === 1 exactly for every lead, so each knot ends where today's does (the bloom takes over at flight 1, unchanged).

## How the owning lane wires it
Nothing to wire: it is inside `drawOpening` already (merge the branch). Call sites inside darkmatter.ts only:
`openingHead(flight, Math.min(1, Math.hypot(dx, dy) / mx))`, `mix(base, white, openingFlash(flight, infant))`, `const spread = openingSwell(infant)`.
Band fix a541c20a untouched (nothing in the band code was edited).

## Proof
- `node Temp/check-omega-opening-motion.cjs` (heavy-step, gaming PC), green, word for word:
```
1. never backwards, ends home: 21 leads x 864 frames
1. never backwards, ends home: 21 leads x 3456 frames
2. the near lead; the far follow by 0.167 of the flight
3. speed only ever falls after the knot leaves
4. the area grows 6 to 13 and never shrinks
5. the flash fades without a step over 4320 frames: first 0.250 flight end 0.120
6. in the picture: reach 172 cells, 17 at a tenth; floor luma 23381 to 16036
check-omega-opening-motion: all held
```
  (864 frames = Luke's real pace over the 14.4 s flight at 60 fps; 3456 = 4x slower.)
- Plants, `node Temp/cyclical/mutate-opening-motion.cjs` (15 runs, "all 15 as expected"; the one that first came back red for the wrong reason,
  a SyntaxError, was fixed and re-run alone: red for the right one):
  1. nothing broken: GREEN
  2. outBack back in: RED (head above 1)
  3. no lead/follow: RED
  4. area overshoots and settles: RED
  5. flash ends with the flight: RED (steps 0.12)
  6. final place off a cell (0.985): RED
  7. one frame backward step: RED
  8. flash steps at the flight's end: RED
  9. smoothstep slow start (speed rises): RED
  10. area shrinks at the end: RED
  11. drawn floor ignores the flash: RED (in the picture)
  12. drawn knots on today's slow ease: RED (picture: left the point by a tenth)
  13. far knots lead: RED
  14. follow is half the flight: RED
  15. knot ends past its place: RED
  Dropped as equivalent: none needed.
- `npx tsc --noEmit -p .` (gaming PC): no errors. eslint on darkmatter.ts: clean (Temp files are lint-ignored).
- Before/after: `I:\DEBASER\sessions\handovers\timeline-motion-bounce-r5.gif` (TODAY above, new below, frames 9..29 at 210 ms of game time each,
  shown 50 ms a frame: quarter pace) and `timeline-motion-bounce-r5-strip.png` (six frames, 9,13,...,29, today left, new right).
  **I looked at the strip: nothing moves backwards.** Each knot only travels outward, from a fast start; the new knots are well away from the
  point by 2.7 s where today's still crowd it. Farthest lit cell from the middle per frame (r4 frames 0..29): today `24 ... 24 30 35 41 ... 186`, new
  `24 ... 27 34 43 51 ... 320`: it only ever grows, 0 frames where it came in. The new floor stays paler longer (the flash dying over the infant minute).
  A white ring at the point and one dark speck in some frames are in both (today's too), not from this change.
- Frame cost (flight frames, 640x360, harness, SERVER's i5-8500, 3 runs each): today 3.37 / 3.17 / 3.06 ms, new 3.27 / 3.04 / 3.00 ms. No cost.

## Not proved / choices / questions
- The pixel part of the check is a sanity net (a lit-cell reach, within a disc, with 3 cells of slack: the heads breathe with the beat and a knot's
  turning path crosses the screen edge); the 1e-9 promises are on the curves. The real radial distance is |d|*FALL[u]: monotone in u; FALL is read
  by `(q*255)|0`, which can only step forward too.
- Not looked at: live on the site, SANDBOX fast speeds, phone width. The calm (reduced motion) path is unchanged (flight = 1).
- Choice: the flash is 0.25 at the burst and lingers at 0.12 into the infant minute (prototype 0.12, same). Change the 0.12 if too much.
- Question for the owning lane: the helpers are exported from darkmatter.ts (needed for the check). If exports there are unwanted, say so.
- Temp/ is git-ignored here: the mutate script and r5 tools were added with `git add -f`.

## Commits
Branch claude/api1213-bounce (see `git log`), pushed to origin. Never pushed main.
