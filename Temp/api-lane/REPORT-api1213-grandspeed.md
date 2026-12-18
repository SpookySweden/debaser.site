STATE: done (speed target NOT met; safe pieces landed, see "What it did not do")

# API-GRANDSPEED report (grand.ts only)

Branch `claude/api1213-grandspeed` (cut from a6aaaaf4). Only `app/lib/backdrops/starfieldplus/grand.ts` changed in the app; sim.ts untouched. Not merged, not pushed to main.

## Bottom line
- **The frame is NOT under 15 ms on the PC.** PC alone (Ryzen 5 3600, heavy-step `--alone --worker-only`, 3 rounds x 60 frames, median of rounds), today -> new:

  | stage | frame median | frame p95 | grand.ts own (draw, sky) ms |
  |---|---|---|---|
  | 0 | 15.61 -> 15.50 | 18.92 -> 16.37 | 3.40 -> 3.24 (2.61->2.36, 0.78->0.86) |
  | 1 | 16.12 -> 15.87 | 17.22 -> 18.53 | 4.75 -> 4.62 (3.71->3.38, 1.04->1.22) |
  | 2 | 15.44 -> 15.48 | 17.33 -> 19.82 | 5.67 -> 5.67 (4.14->3.78, 1.51->1.87) |
  | 3 | 15.03 -> 15.10 | 15.68 -> 15.98 | 4.90 -> 4.92 (3.25->2.86, 1.62->2.03) |
  | 4 | 15.01 -> 15.13 | 20.36 -> 17.86 | 6.40 -> 6.33 (3.45->3.02, 1.51->1.86) |

  Worst stage median 16.12 -> 15.87, worst p95 20.36 -> 19.82. That is inside the run-to-run noise (p95 moves +-3 ms between runs). Care share is 0.25 in every stage in both builds. Drawing got 0.2-0.4 ms cheaper; the sky got 0.1-0.5 ms **dearer** (see below). Net about zero. Earlier PC runs of intermediate versions (in this branch's log) showed the same.
- Why it is flat: grand.ts is only 3.2-6.4 ms of a 15-16 ms frame and has no single hot spot (block 9.7%, lineAt 7.1%, skyFrom `one` 5.7% of the profile). The brief's main lever, reusing last frame's lines where the view is still, **never fires in the section-7 bench**: its camera drifts about 0.38 cell per frame, so the view is never still (`same: 0` frames). It only pays on a truly still view (there it lays 0 lines and keeps the sky: proved in the check).
- **Share 1 is byte-identical** (proved, below). The 0.25 picture differs a little (below).

## What changed in grand.ts (all coarse-only unless said)
1. `LAID` (exported counters) and `CARE.coarser = 0.5` (new export field).
2. Kept lines of sight ("tape"): a view seen a second time in a row is recorded, seen a third time is given back (lazy: recording every frame cost about 0.4 ms of cache). Key = focal, the disc plane and hole direction in the camera frame, tip/side, paths epoch, coarse flag. A moved camera, a moved hole, a changed distance or a rolled camera forces a fresh lay. Works at every share (share 1 too, byte-identical).
3. Kept sky (`skyFrom`): same-view early return (key: size, focal, camera basis, hole direction, epoch, edge, thin).
4. Corner dedupe: a coarse block's own corner cell reuses its node line instead of laying it again.
5. Second crossing reuses the first's sine and cosine on the coarse path.
6. Under share 0.5 ("wide"): matter sampled four cells across.
7. Sky tiles (4x4) where less is drawn, shared out only where the middle agrees (TILE_COS 0.99995). **Net slower on the PC (sky +0.1..0.5 ms)**: I recommend STARFIELD drop it (it is its own block in `skyFrom`, plant "tiles of the sky shared out whatever the middle says"); I did not, for lack of a clean PC re-measure within the cap.
8. Dark filled by runs (identical output).
- Tried and **removed**: blocks twice as big (16 cells) where the middle agrees. It laid *more* lines (33865 vs 33600) and changed pixels; without it the 0.6 picture is identical to today's. Removed in f50b6d22.
- Option NOT built (brief says reuse only when still): tolerance reuse (keep lines while the camera moved under about 0.5 cell). Likely worth 1 ms or so in the bench but risks shimmer at the dark edge. **Question for STARFIELD:** do you want it?

## Proposed wiring
Nothing needed in sim.ts: `careAfter` already runs at frame end and now also records the next picture's share for `skyFrom` (which runs before the picture). `skyFrom` must stay after the previous frame's `careAfter` (it is). New exports: `LAID`, `CARE.coarser`.

## Proof
- Share-1 identity: bench `frames` mode through the real engine, hash of the share-1 frame in all 5 stages, before (a6aaaaf4 grand.ts) and after, identical: d0f349a59069315a, c33bc4c73029eb5c, ecf2d79ae0d59794, 0697c7af372ad97f, b4929db4b4efc18d. Also the check, section 1 (5 distances x 3 clocks x part 1/0.5, sky too).
- 0.25 picture vs today's 0.25 (per cell, 0-255, mean of 3 channels): cells differing / mean / most: stage0 1.95% / 0.45 / 167; stage1 3.37% / 0.78 / 168; stage2 5.91% / 1.34 / 168; stage3 3.96% / 1.00 / 145; stage4 2.36% / 0.72 / 174. Mean over the five 0.86. At share 0.6 the picture is identical (0 cells) and the sky is within 0.012.
- Strip `I:\DEBASER\sessions\handovers\grand-speed-strip1.png` (before row, after row, difference x4): I looked at it. Someone would not notice a difference at normal size; the amplified row shows only the grain/streaks on the bright disc ring changing (same shape, same brightness), a little more near the horizon line.
- New check `Temp/check-starfieldplus-grand-speed.cjs` (exit 0): `GRAND SPEED: 78/78 held` (full output in `Temp/gs-check-out.txt`). Last lines:
  `share 0.6 against the old: 0 cells differ of 1152000, mean 0.0000 per cell (0-255), the sky off by 0.0119 at most; lines of sight laid: 59417 at share 1, 33600 at 0.6`
  `share 0.25 against the old: 30561 cells differ of 1152000, mean 0.5270 per cell (0-255), the sky off by 0.0119 at most; lines of sight laid: 59417 at share 1, 33600 at 0.25`
  Sections: share-1 identity; 0.6/0.25 agreement; fewer lines (under 0.6 of share 1); reuse only when still (camera hair, hole hair, farther, twice as far on the same line, swung round the camera at the same distance, camera+hole turned together, camera rolled about the hole, going back, share switch); no allocation per frame.
- Plants `Temp/GRAND-SPEED/mutate.cjs`: unplanted green, **15/15 caught** (final run): reuse ignores the view; ignores the disc plane (camera roll); ignores paths laid again (twice as far); never reuses; sky kept whatever the camera did; sky kept whichever way the hole lies; sky kept whatever share; spare nodes allocated per frame; sky reallocated per frame; share 1 drawn as coarse; corner takes neighbour's line; tape recorded from first sight; sky tiles always smooth; four-wide at every coarse share; dark filled while held.
  Equivalent mutants dropped (stated in the file): the tape's `tape[o]===dx` guard, sky `key[15]=epoch` (covered by `key[17]=grand.edge`), tape key `tk[18]` coarse flag (second lock beside the guard).
- tsc (`npx tsc --noEmit -p .`, heavy-step, gaming PC): exit 0. eslint on grand.ts: exit 0 (the Temp check is ignored by the repo's eslint config).

## What it did not do / not proved
- Every stage under 15 ms: **not achieved**; medians 15.0-15.9, worst p95 19.8 (noise-bound).
- The original `Temp/check-starfieldplus-grand.cjs` (all sections, section 7) was **not run** on the new code; I used a clone of section 7 (`Temp/check-grand-speed-bench.cjs`, `check-grand-speed-ab.cjs`).
- Frames/hash/check/plant runs were done on SERVER with the main checkout's typescript (a deviation from heavy-step; they are deterministic). All timing, tsc, eslint went through heavy-step on the PC. The end-of-turn typecheck hook fails here only because this worktree has no node_modules (by design).
- The check transpiles only (no type check); tsc covers types.
- Real in-engine feel of the kept sky/lines with a still camera not looked at in a browser.

## Choices beyond the head
Lazy tape; coarser tier at 0.5 with four-wide matter; sky tiles (probably should go); sin/cos reuse; roll/swing/doubling views added to the check so that the plane/epoch/direction key slots are testable bit-exactly; the bench's share-1 pass calls `careAfter` like the engine does (without it the sky's share lagged, a bench artefact, not engine behaviour).
Where the code disagrees with the thinker's document: not consulted (the head names no sections).

## Where the time really is (for the next attempt)
grand.ts is about a third of the frame at best; sim 15%, nebulae 14%, body 11%, around 6%, bloom 5%. Getting 1-3 ms from grand.ts alone needs either tolerance reuse (question above) or CARE going below 0.25 for the lines (a floor change in CARE.least is STARFIELD's call).

## Commits (branch claude/api1213-grandspeed)
9c596203, f54d950e, 9dc95c64, f7c22157, 9cb87af4, f50b6d22, and the report commit. Scratch `Temp/gs-*` files are untracked.
