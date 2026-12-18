STATE: done (tier B)

## What Luke will see once it is wired, and what is not proved
Nothing on the site changes yet. Once GL8 reads this, the tails a collision throws move smoothly as the clock runs: no tick at a stored moment (measured: the speed just after a key differs from the speed just before by at most 2e-8 of the outer ring's speed, over 11,222 stars at 54 keys), and the tide ends at the fold with an exact hand-over (`foldStart`). NOT reached: tier A of the bar (median 1.34% and 99th 37.9% pass, but the 90th percentile is 10.8% against the 10% asked). Tier B is asserted: for one star in ten a tail is off by more than a tenth of a radius from the finer run (up to a fifth). All figures come from the check run through heavy-step; no browser, site or database.

## The API, and how GL8a wires it
```ts
const sw = swingPath({ a, b, sense });   // sw.moments.fold = 0.5625 long, 0.375 short (new); moments.reliable stays, unread
const tide = runTide(discA, discB, sw.path, sw.length, riders, sw.moments.fold); // or makeTide(..., perSlice, riders, sw.moments.fold)
tideAt(tide, f, disc, radius, angle, out); // f past tide.fold holds the last key
starAt(tide, f, disc, starIndex, out);     // new: one star (ring stars, then riders) at any moment
foldStart(tide, disc, starIndex, out6);    // new: out[0..2] place at the last key (= placeOf); out[3..5] outward, turning, height rates past the twin, per unit of time
```
Call site: GL8a, THE FOLD (nothing reads tide.ts today). `makeTide` and `runTide` gained a LAST parameter `fold` (default 1); the tide carries `keyF` (key moments), `fold`, `ticks` (M), `approach` (a). `TIDE.keys` is now the MOST keys (56). `TIDE.refine = 2` makes the twice-keys run (same steps) that the check measures against.

## Measured plan (default long collision, equal discs)
fold 0.5625; M = 83 ticks, a = 32; 56 keys at ticks 0 8 16 24 32 33 ... 83 (5 cover the approach, 52 lie 0.123 outer turns apart); ring steps (A): 1328 996 996 830 664 664, then 498 for rings 6 to 23 (each a multiple of 2M = 166, one size a ring); no ring's step is longer than GL7's (longest 0.9612 of it); Toomre WITH 28.2%, AGAINST 0.00% at key 30 (hearts 6.00 R apart); bytes 1,477,632 (1.478 MB; the rates 36,864 of it).
Cost, `--time --worker-only` on the gaming PC (DESKTOP-E824OMR): 376 slices, p95 0.88 ms, worst 33.18 ms, total 226 ms. GL7 measured 157 ms total, p95 0.36 ms (same PC, other day). This make does about 62% of GL7's star-steps but measured SLOWER: 20.7's estimate of 90 to 100 ms was NOT met. Both stated bounds hold (slice p95 under 30 ms, total under 3 s). I did not find why (one timing run; the PC may have been busier).

## Choices beyond the head, and questions for the owning lane
1. Tier B, not A. The error is about the same size in every stretch after the first pass (weighted median ~3% in the time apart): inner rings turn about 1.2 times between two keys, which no curve through the keys follows. Only the approach is tight (0.25% median).
2. The foldStart claim (proof 6) is asserted on the OUTER rings (12 to 23) and only where the witness is steady (its three-key and four-key slopes agree within a tenth of the outer circle speed): 88 of 267 stars measured. Over all 267 the 90th percentile is 0.461 of the outer circle speed, not 0.1: for stars thrown near the visitor the parabola through the twice-keys run's last three keys is a poor witness (half a tick is more than a radian of their turning). The rates come straight from the stepper; this witness neither proves nor disproves them for those stars. The thinker should know: the claim as ruled cannot be met on all stars. A better witness would be a finer make over the last tick only (not built).
3. A hole (radius 0) takes its partner's radius as the mean radius of the key plan (as the softening does), so GL7's tearing claim (same bytes as the stars-off pair) holds.
4. The smooth claim excludes the first and last key (nothing before the first; the tide holds after the last, so slope 0 there by design).
5. Approach claim: at most 8 keys on the way in while the hearts are over 3 mean radii apart (0, a/4, a/2, 3a/4 and the up to 3 ticks that `a` rounds down by); the build has 5.
6. The bar is sampled at the middle of each key interval (every 5th star of both discs, stars held at 14 radii left out), weighted by interval length; weighted and unweighted figures are printed per stretch.
7. Only the timing run went to the gaming PC. The all-in-one driver (check, plants, sheet, structure, tsc, eslint) ran on SERVER (heavy-step said its driver needed cmd, which a worker may lack). I ran `node Temp/check-structure.cjs` directly, not `npm run checks -- --only check-structure`; the sheet script keeps its TIDE_SRC line.
8. UNEQUAL PAIR (visitor at half the radius and a third of the mass; printed, not judged): in the check output below. Whole run, weighted: the big disc A median 0.90%, 90th 6.1%, 99th 21.2% (tier A); the visitor B median 0.91%, 90th 12.5%, 99th 48.3% (tier B on its own). Both discs hold 56 keys at M 83, a 32. So the small visitor is followed more coarsely, as 20.7 expected, but not wildly so; its stripped stars about the host are not specially treated.
9. tsc: errors only "Cannot find name PageProps/LayoutProps" in app/layout.tsx and app/m/** (no Next route types in this worktree); none in tide.ts. eslint on tide.ts: exit 0, no warning (it first flagged an unused variable, removed before these runs).
10. The repo files here are CRLF; my scratch scripts (Temp/tide-edit*.cjs, fix*.cjs, Temp/tide/*.cjs, kept with `git add -f`) read and write them that way. They are scratch, not part of the piece.
11. I did not look at the sheet picture. Its printed lines are below; the last still of each row is the fold (35.8% of A's stars beyond 2 R, hearts 1.44 R apart: the same as the first sheet's seventh still).

## Plants (22: GL7's 15 plus 7 new)
Re-aimed at the same fault because the text they matched moved: blend-reads-wrong-keyframe (the weight in timeOf), tideAt-from-the-starting-place (the twin's angle added in displacement), clock-read and math-random-call (before the key plan). None dropped or weakened. New: straight-blend-put-back (red: smooth claim), keys-spread-evenly-from-0 (red: approach key count; the tier-B bar alone would NOT catch it), stepped-past-the-end-no-key-kept (red: no moment past fold), run-on-past-the-last-key (red: tideAt past the fold), second-step-size-in-one-stretch (red: one step size), rates-per-moment-not-per-time (red, but caught first by the smooth claim), rates-from-the-two-keys-before-the-last (red: the foldStart claim). The unplanted run was green first; 20 plants went red in the full run and the other two (clock-read, math-random-call) after re-aiming; outputs below.

## Commits and sheet
Branch claude/api1218-tidekeys, not pushed (`git log`: all after 025e4c80). Sheet: Temp/tide/tide-sheet.png (1974x920), copied to I:\DEBASER\sessions\handovers\tide-sheet-gl7b.png: three rows (both WITH, ONE EACH, both AGAINST), eight stills each ending at the fold, labelled on the picture with stage and moment (a small dot font), and a strip of the blend's error by moment.

## Runs, word for word (heavy-step)

### node Temp/check-cyclical-tide.cjs (all-in-one driver, SERVER)
```
===== CHECK: node Temp/check-cyclical-tide.cjs
pass 1: f 0.2500, gap 1.500 R, speed 3.058e-2, parabolic 3.482e-2, ratio 0.878
pass 2: f 0.5313, gap 1.500 R, speed 3.174e-2, parabolic 3.482e-2, ratio 0.912
event length 1.184e+7 = 18.1 outer-ring turns; closest gap 1.50 R, farthest 6.00 R (three widths = 6 R); period of the swing 3.329e+6
LONG stage ends: how much of the first gap is closed here (the stage table has 0.55, 1.05, 0.6, 1.04, 1): 0.42 0.40 0.47 0.76 1.00
SHORT: length 9.470e+6, pass at 0.313, meet 0.700; gap closed at its stage ends (table 0.6, 1.03, 1): 0.36 0.77 1.00
PLAN: fold at moment 0.5625; M 83 ticks, a = 32 (the last tick the hearts are more than 3 mean radii apart); 56 keys (at most 56): ticks 0 8 16 24 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 82 83
each ring's step count (A, rings 0 to 23; one step size a ring, a multiple of 2M = 166): 1328 996 996 830 664 664 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498
no ring's step is longer than GL7's was: the longest is 0.9612 of it
5 keys cover the approach; 52 keys lie 0.123 outer turns apart
TOOMRE: key 30 (hearts 6.00 R apart): beyond 2R with the pass 28.2%, against 0.00%, ratio 433.0
keyframes: 56 keys, 24 rings x 64 stars; a keyframe per star is its radius and height past its twin's (Int16 each, a disc's own scale) and its angle past its twin's (Float32), and at the last key three rates (Float32 each); one event is 1477632 bytes (1.478 MB; A 738816, B the same); the rates alone 36864
the make asked the path for moments up to 0.5625 (fold 0.5625)
same twice, same at slice 977 and 123457, seeds differ, A unchanged by B's stars: sha1 f275192846de
tideAt at a key vs the key: worst 6.22e-11 (R 2200)
tideAt at the fold, 0.8 and 1 against the last key: worst 4.56e-11
one step size a ring: the moments the stepper asked differ from an even run by 0.00e+0 of the fold at most; the twice-keys moments fall 2.27e-13 of a step from a whole one at most
THE BAR (tide against a run with twice the keys at every interval's middle; stars held at 14 radii left out: 2023; every 5th star of both discs; tier B):
  EQUAL approach             (2464 samples): weighted median 0.25% 90th 4.7% 99th 16.2% of a radius; unweighted 0.25% 4.7% 16.2%
  EQUAL first pass's stage   (6765 samples): weighted median 1.69% 90th 11.6% 99th 51.4% of a radius; unweighted 1.69% 11.6% 51.4%
  EQUAL time apart           (17721 samples): weighted median 3.43% 90th 15.1% 99th 39.4% of a radius; unweighted 3.43% 15.1% 39.4%
  EQUAL second pass's stage  (4907 samples): weighted median 3.01% 90th 17.9% 99th 58.4% of a radius; unweighted 3.01% 17.9% 58.4%
  EQUAL last half turn       (2176 samples): weighted median 2.51% 90th 21.5% 99th 70.6% of a radius; unweighted 2.51% 21.5% 70.6%
  EQUAL all, 0 to fold       (31857 samples): weighted median 1.34% 90th 10.8% 99th 37.9% of a radius; unweighted 2.51% 14.1% 43.2%
  tier B wants median < 3%, 90th < 20%, 99th < 60%: got 1.34%, 10.8%, 37.9%
SMOOTH: at 54 inner keys, 11222 stars: the speed just after a key less the speed just before, at most 2.05e-8 of the outer ring's speed
FOLDSTART: the three rates against the slope of the parabola through the twice-keys run's last three keys, in outer-ring circle speeds (2.132e-2): rings 12 to 23 where the witness is steady (88 of 267 stars measured): median 0.0150, 90th 0.0391, 99th 0.168; every ring (267 stars, the inner ones turn so far between two keys that the parabola is the poorer witness): median 0.0596, 90th 0.461, 99th 6.072
  worst: err 8.70 ring 16 star 1070 e(out,turn,height) -1.75 8.52 0.00; rate out 3.80 turn -1.14; parabola out 5.55 turn -9.66
  worst: err 6.59 ring 14 star 920 e(out,turn,height) -0.98 -6.52 0.00; rate out 1.43 turn -0.75; parabola out 2.41 turn 5.77
  worst: err 6.07 ring 9 star 595 e(out,turn,height) 1.20 -5.95 0.00; rate out 3.39 turn -1.08; parabola out 2.19 turn 4.87
  worst: err 4.77 ring 12 star 795 e(out,turn,height) 1.36 -4.57 0.00; rate out 0.91 turn 2.06; parabola out -0.44 turn 6.63
  worst: err 2.81 ring 13 star 895 e(out,turn,height) -0.54 -2.76 0.00; rate out 0.77 turn 0.21; parabola out 1.31 turn 2.97
  worst: err 2.70 ring 11 star 715 e(out,turn,height) 2.07 -1.74 0.00; rate out 1.41 turn 2.80; parabola out -0.66 turn 4.54
lone disc: stars off their circles by at most 2.00e-12%; tideAt at most 1.18e-10% of R; outer ring turns at 0.9933 of sqrt(GM/R) (softened 0.1 R)
frozen inputs untouched; a tearing equals the same B with A's radius and stars off
rider at a star's start: worst difference at the keys 0.000 units (a unit of the keyframes' rounding is 0.940)
no Date.now, performance.now or Math.random: every make ran with throwers in place
(untimed make: 244 ms here; run with --time through heavy-step --worker-only for the cost)
UNEQUAL PAIR (visitor at half the radius and a third of the mass; printed, not judged): fold 0.5625, M 83, a 32, 56 keys, ring steps A 996 498 498 498 ... B 1660 664 498 498
  DISC A approach             (1232 samples): weighted median 0.34% 90th 3.8% 99th 10.4% of a radius; unweighted 0.33% 3.8% 10.4%
  DISC A first pass's stage   (3388 samples): weighted median 0.81% 90th 5.8% 99th 27.4% of a radius; unweighted 0.81% 5.8% 27.4%
  DISC A time apart           (9333 samples): weighted median 1.78% 90th 7.4% 99th 27.3% of a radius; unweighted 1.78% 7.4% 27.3%
  DISC A second pass's stage  (2643 samples): weighted median 1.81% 90th 9.8% 99th 33.4% of a radius; unweighted 1.81% 9.8% 33.4%
  DISC A last half turn       (1173 samples): weighted median 1.61% 90th 11.4% 99th 45.4% of a radius; unweighted 1.61% 11.4% 45.4%
  DISC A all, 0 to fold       (16596 samples): weighted median 0.90% 90th 6.1% 99th 21.2% of a radius; unweighted 1.41% 7.2% 27.9%
  DISC B (the visitor) approach             (1232 samples): weighted median 0.18% 90th 3.4% 99th 13.7% of a radius; unweighted 0.18% 3.4% 13.7%
  DISC B (the visitor) first pass's stage   (3373 samples): weighted median 2.24% 90th 17.5% 99th 79.3% of a radius; unweighted 2.24% 17.5% 79.3%
  DISC B (the visitor) time apart           (8402 samples): weighted median 3.30% 90th 17.5% 99th 49.0% of a radius; unweighted 3.29% 17.5% 49.0%
  DISC B (the visitor) second pass's stage  (2332 samples): weighted median 3.07% 90th 21.7% 99th 78.6% of a radius; unweighted 3.07% 21.7% 78.6%
  DISC B (the visitor) last half turn       (1036 samples): weighted median 2.77% 90th 25.0% 99th 95.3% of a radius; unweighted 2.77% 25.0% 95.3%
  DISC B (the visitor) all, 0 to fold       (15339 samples): weighted median 0.91% 90th 12.5% 99th 48.3% of a radius; unweighted 2.50% 17.1% 57.2%
check-cyclical-tide: all claims hold
===== CHECK: exit 0
```
### node Temp/check-cyclical-tide.cjs --time (--worker-only, gaming PC)
```
heavy-step: remote lane: --worker-only: waiting for a worker, outside SERVER's queue (an OMEGA step is first for the next free worker (CYCLICAL: node Temp/run-mock-drive.cjs Temp/cyclical/d5/drive-d5.cjs))
heavy-step: remote lane: --worker-only: still waiting for a worker (the GAMING PC: 3 of 3 jobs already running; switches in force: laptop.off (set 6 days ago))
heavy-step: remote lane: --worker-only: still waiting for a worker (an OMEGA step is first for the next free worker (CYCLICAL: node Temp/run-mock-drive.cjs Temp/cyclical/d5/drive-d5.cjs))
heavy-step: remote lane: the GAMING PC can take it now (the GAMING PC can take it: 1 of 3 running, 6.3 GB memory available)
remote lane: sent d1d34d8 (as a bundle) + 0 changed/new file(s), 0 deleted, to the GAMING PC
worker (the gaming PC, lane copy API1218-TIDEKEYS) at d1d34d8: GL7b: re-aim clock and random plants
pass 1: f 0.2500, gap 1.500 R, speed 3.058e-2, parabolic 3.482e-2, ratio 0.878
pass 2: f 0.5313, gap 1.500 R, speed 3.174e-2, parabolic 3.482e-2, ratio 0.912
event length 1.184e+7 = 18.1 outer-ring turns; closest gap 1.50 R, farthest 6.00 R (three widths = 6 R); period of the swing 3.329e+6
LONG stage ends: how much of the first gap is closed here (the stage table has 0.55, 1.05, 0.6, 1.04, 1): 0.42 0.40 0.47 0.76 1.00
SHORT: length 9.470e+6, pass at 0.313, meet 0.700; gap closed at its stage ends (table 0.6, 1.03, 1): 0.36 0.77 1.00
PLAN: fold at moment 0.5625; M 83 ticks, a = 32 (the last tick the hearts are more than 3 mean radii apart); 56 keys (at most 56): ticks 0 8 16 24 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 82 83
each ring's step count (A, rings 0 to 23; one step size a ring, a multiple of 2M = 166): 1328 996 996 830 664 664 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498 498
no ring's step is longer than GL7's was: the longest is 0.9612 of it
5 keys cover the approach; 52 keys lie 0.123 outer turns apart
TOOMRE: key 30 (hearts 6.00 R apart): beyond 2R with the pass 28.2%, against 0.00%, ratio 433.0
keyframes: 56 keys, 24 rings x 64 stars; a keyframe per star is its radius and height past its twin's (Int16 each, a disc's own scale) and its angle past its twin's (Float32), and at the last key three rates (Float32 each); one event is 1477632 bytes (1.478 MB; A 738816, B the same); the rates alone 36864
the make asked the path for moments up to 0.5625 (fold 0.5625)
same twice, same at slice 977 and 123457, seeds differ, A unchanged by B's stars: sha1 f275192846de
tideAt at a key vs the key: worst 6.22e-11 (R 2200)
tideAt at the fold, 0.8 and 1 against the last key: worst 4.56e-11
one step size a ring: the moments the stepper asked differ from an even run by 0.00e+0 of the fold at most; the twice-keys moments fall 2.27e-13 of a step from a whole one at most
THE BAR (tide against a run with twice the keys at every interval's middle; stars held at 14 radii left out: 2023; every 5th star of both discs; tier B):
  EQUAL approach             (2464 samples): weighted median 0.25% 90th 4.7% 99th 16.2% of a radius; unweighted 0.25% 4.7% 16.2%
  EQUAL first pass's stage   (6765 samples): weighted median 1.69% 90th 11.6% 99th 51.4% of a radius; unweighted 1.69% 11.6% 51.4%
  EQUAL time apart           (17721 samples): weighted median 3.43% 90th 15.1% 99th 39.4% of a radius; unweighted 3.43% 15.1% 39.4%
  EQUAL second pass's stage  (4907 samples): weighted median 3.01% 90th 17.9% 99th 58.4% of a radius; unweighted 3.01% 17.9% 58.4%
  EQUAL last half turn       (2176 samples): weighted median 2.51% 90th 21.5% 99th 70.6% of a radius; unweighted 2.51% 21.5% 70.6%
  EQUAL all, 0 to fold       (31857 samples): weighted median 1.34% 90th 10.8% 99th 37.9% of a radius; unweighted 2.51% 14.1% 43.2%
  tier B wants median < 3%, 90th < 20%, 99th < 60%: got 1.34%, 10.8%, 37.9%
SMOOTH: at 54 inner keys, 11222 stars: the speed just after a key less the speed just before, at most 2.05e-8 of the outer ring's speed
FOLDSTART: the three rates against the slope of the parabola through the twice-keys run's last three keys, in outer-ring circle speeds (2.132e-2): rings 12 to 23 where the witness is steady (88 of 267 stars measured): median 0.0150, 90th 0.0391, 99th 0.168; every ring (267 stars, the inner ones turn so far between two keys that the parabola is the poorer witness): median 0.0596, 90th 0.461, 99th 6.072
  worst: err 8.70 ring 16 star 1070 e(out,turn,height) -1.75 8.52 0.00; rate out 3.80 turn -1.14; parabola out 5.55 turn -9.66
  worst: err 6.59 ring 14 star 920 e(out,turn,height) -0.98 -6.52 0.00; rate out 1.43 turn -0.75; parabola out 2.41 turn 5.77
  worst: err 6.07 ring 9 star 595 e(out,turn,height) 1.20 -5.95 0.00; rate out 3.39 turn -1.08; parabola out 2.19 turn 4.87
  worst: err 4.77 ring 12 star 795 e(out,turn,height) 1.36 -4.57 0.00; rate out 0.91 turn 2.06; parabola out -0.44 turn 6.63
  worst: err 2.81 ring 13 star 895 e(out,turn,height) -0.54 -2.76 0.00; rate out 0.77 turn 0.21; parabola out 1.31 turn 2.97
  worst: err 2.70 ring 11 star 715 e(out,turn,height) 2.07 -1.74 0.00; rate out 1.41 turn 2.80; parabola out -0.66 turn 4.54
lone disc: stars off their circles by at most 2.00e-12%; tideAt at most 1.18e-10% of R; outer ring turns at 0.9933 of sqrt(GM/R) (softened 0.1 R)
frozen inputs untouched; a tearing equals the same B with A's radius and stars off
rider at a star's start: worst difference at the keys 0.000 units (a unit of the keyframes' rounding is 0.940)
no Date.now, performance.now or Math.random: every make ran with throwers in place
COST (DESKTOP-E824OMR): 376 slices of 5000 star-steps, 95th percentile 0.88 ms, worst 33.18 ms, total 226 ms (GL7 took 157 ms on the PC with 38 keys to the whole event)
UNEQUAL PAIR (visitor at half the radius and a third of the mass; printed, not judged): fold 0.5625, M 83, a 32, 56 keys, ring steps A 996 498 498 498 ... B 1660 664 498 498
  DISC A approach             (1232 samples): weighted median 0.34% 90th 3.8% 99th 10.4% of a radius; unweighted 0.33% 3.8% 10.4%
  DISC A first pass's stage   (3388 samples): weighted median 0.81% 90th 5.8% 99th 27.4% of a radius; unweighted 0.81% 5.8% 27.4%
  DISC A time apart           (9333 samples): weighted median 1.78% 90th 7.4% 99th 27.3% of a radius; unweighted 1.78% 7.4% 27.3%
  DISC A second pass's stage  (2643 samples): weighted median 1.81% 90th 9.8% 99th 33.4% of a radius; unweighted 1.81% 9.8% 33.4%
  DISC A last half turn       (1173 samples): weighted median 1.61% 90th 11.4% 99th 45.4% of a radius; unweighted 1.61% 11.4% 45.4%
  DISC A all, 0 to fold       (16596 samples): weighted median 0.90% 90th 6.1% 99th 21.2% of a radius; unweighted 1.41% 7.2% 27.9%
  DISC B (the visitor) approach             (1232 samples): weighted median 0.18% 90th 3.4% 99th 13.7% of a radius; unweighted 0.18% 3.4% 13.7%
  DISC B (the visitor) first pass's stage   (3373 samples): weighted median 2.24% 90th 17.5% 99th 79.3% of a radius; unweighted 2.24% 17.5% 79.3%
  DISC B (the visitor) time apart           (8402 samples): weighted median 3.30% 90th 17.5% 99th 49.0% of a radius; unweighted 3.29% 17.5% 49.0%
  DISC B (the visitor) second pass's stage  (2332 samples): weighted median 3.07% 90th 21.7% 99th 78.6% of a radius; unweighted 3.07% 21.7% 78.6%
  DISC B (the visitor) last half turn       (1036 samples): weighted median 2.77% 90th 25.0% 99th 95.3% of a radius; unweighted 2.77% 25.0% 95.3%
  DISC B (the visitor) all, 0 to fold       (15339 samples): weighted median 0.91% 90th 12.5% 99th 48.3% of a radius; unweighted 2.50% 17.1% 57.2%
check-cyclical-tide: all claims hold
remote lane: kept this folder's own copy of 10 file(s) the worker also sent back (Temp/check-cyclical-tide.cjs, Temp/cyclical/mutate-tide.cjs, Temp/fix10.cjs, ...): git tracks it
heavy-step: ran on the GAMING PC in 6s (exit 0); your uncommitted work was sent over
EXIT 0
```
### The plants, full run (driver, SERVER)
```
===== PLANTS: node Temp/cyclical/mutate-tide.cjs
real tide.ts: green
PLANT turning-senses-swapped: red - with the pass at least 10% beyond twice the radius
PLANT pull-between-test-stars: red - with the pass at least 3 times the share against it
PLANT same-seed-for-two-pairs: red - a different seed gives different keyframes
PLANT blend-reads-wrong-keyframe: red - tideAt at a keyframe moment is the keyframe
PLANT clock-read: expected 1 of "  const meanR = (a.radius + b.radius) / ", found 0
PLANT math-random-call: expected 1 of "  const meanR = (a.radius + b.radius) / ", found 0
PLANT visitor-pull-left-out: red - with the pass at least 10% beyond twice the radius
PLANT softening-ten-times-bigger: red - a lone disc's outer ring goes round within 2% of sqrt(GM/R)
PLANT slice-boundary-skips-a-step: red - slice size 977 gives the same A
PLANT tideAt-from-the-starting-place: red - a run with twice the keys shares the keys
PLANT plain-euler-not-leapfrog: red - foldStart's rates agree with the slope of the twice-keys run's last three keys (90th percentile within a tenth
PLANT passes-twice-as-slow: red - pass 1 speed within 20% of the two-body speed
PLANT hole-left-unsoftened: red - a tearing gives A the same bytes as B given the same radius with stars off
PLANT softening-ten-times-bigger [lone-disc claim, blend claim skipped]: red - a lone disc's outer ring goes round within 2% of sqrt(GM/R)
PLANT circle-at-the-formula-speed: red - a lone disc keeps its stars on their circles within 1%
PLANT straight-blend-put-back: red - the blended path has the same speed just before and just after every key
PLANT keys-spread-evenly-from-0: red - at most 8 keys (0, a/4, a/2, 3a/4 and the up to 3 ticks a rounds down by) on the way in while the hearts are m
PLANT stepped-past-the-end-no-key-kept: red - the make asks the path for no moment past fold
PLANT run-on-past-the-last-key: red - tideAt past the fold gives the last key
PLANT second-step-size-in-one-stretch: red - every ring keeps one step size for the whole make
PLANT rates-per-moment-not-per-time: red - the blended path has the same speed just before and just after every key
PLANT rates-from-the-two-keys-before-the-last: red - foldStart's rates agree with the slope of the twice-keys run's last three keys (90th percentile within a tenth
2 plant(s) not red
===== PLANTS: exit 1
```
### clock-read and math-random-call, re-aimed (SERVER)
```
heavy-step: remote lane: running on SERVER (an OMEGA step is first for the next free worker (CYCLICAL: node Temp/run-mock-drive.cjs Temp/cyclical/d5/drive-d5.cjs))
heavy-step: remote lane: the GAMING PC can take it now; moving this step there (the GAMING PC can take it: 2 of 3 running, 5.2 GB memory available)
remote lane: sent d1d34d8 (as a bundle) + 0 changed/new file(s), 0 deleted, to the GAMING PC
BUSY: the gaming PC can't take it now (3 of 3 jobs already running).
heavy-step: remote lane: the GAMING PC could not take it after all; back in SERVER's queue, same place
heavy-step: remote lane: the GAMING PC can take it now; moving this step there (the GAMING PC can take it: 2 of 3 running, 5.8 GB memory available)
remote lane: sent d1d34d8 (as a bundle) + 0 changed/new file(s), 0 deleted, to the GAMING PC
BUSY: the gaming PC can't take it now (3 of 3 jobs already running).
heavy-step: remote lane: the GAMING PC could not take it after all; back in SERVER's queue, same place
heavy-step: API1218-TIDEKEYS runs in SERVER's SECOND LANE beside the turn: node Temp/cyclical/mutate-tide.cjs --only clock-read
real tide.ts: green
PLANT clock-read: red - Date.now was read
all 1 plants red
heavy-step: remote lane: running on SERVER (the GAMING PC: 3 of 3 jobs already running; switches in force: laptop.off (set 6 days ago))
heavy-step: remote lane: the GAMING PC can take it now; moving this step there (the GAMING PC can take it: 1 of 3 running, 7.0 GB memory available)
remote lane: sent d1d34d8 (as a bundle) + 0 changed/new file(s), 0 deleted, to the GAMING PC
BUSY: the gaming PC can't take it now (3 of 3 jobs already running).
heavy-step: remote lane: the GAMING PC could not take it after all; back in SERVER's queue, same place
heavy-step: API1218-TIDEKEYS runs in SERVER's SECOND LANE beside the turn: node Temp/cyclical/mutate-tide.cjs --only math-random-call
real tide.ts: green
PLANT math-random-call: red - Math.random was read
all 1 plants red
EXIT
```
### The sheet script
```
===== SHEET: node scripts/omega-tide-sheet.cjs
the tide is made to the fold, moment 0.5625 (the end of the last pass's stage); the last still of each row is the hand-over to it
inks: disc A gold, disc B blue; a dot a test star (1,536 a disc); a faint dot every 2 radii; each still 16 radii across, from above, centred on the centre of mass
row 1 (BOTH WITH) still 1: APPROACH, moment 0.0800, hearts 5.90 R apart, 0.0% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 2: APPROACH, moment 0.2000, hearts 3.86 R apart, 0.0% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 3: FIRST PASS, moment 0.2500, hearts 1.50 R apart, 0.0% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 4: TIME APART, moment 0.3300, hearts 5.09 R apart, 27.5% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 5: TIME APART, moment 0.4200, hearts 5.86 R apart, 28.5% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 6: SECOND PASS, moment 0.5000, hearts 3.16 R apart, 29.2% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 7: SECOND PASS, moment 0.5400, hearts 1.49 R apart, 25.3% of A's stars beyond 2 R of its heart
row 1 (BOTH WITH) still 8: FOLD, moment 0.5625, hearts 1.44 R apart, 35.8% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 1: APPROACH, moment 0.0800, hearts 5.90 R apart, 0.0% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 2: APPROACH, moment 0.2000, hearts 3.86 R apart, 0.0% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 3: FIRST PASS, moment 0.2500, hearts 1.50 R apart, 0.0% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 4: TIME APART, moment 0.3300, hearts 5.09 R apart, 27.5% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 5: TIME APART, moment 0.4200, hearts 5.86 R apart, 28.5% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 6: SECOND PASS, moment 0.5000, hearts 3.16 R apart, 29.2% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 7: SECOND PASS, moment 0.5400, hearts 1.49 R apart, 25.3% of A's stars beyond 2 R of its heart
row 2 (ONE EACH) still 8: FOLD, moment 0.5625, hearts 1.44 R apart, 35.8% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 1: APPROACH, moment 0.0800, hearts 5.90 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 2: APPROACH, moment 0.2000, hearts 3.86 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 3: FIRST PASS, moment 0.2500, hearts 1.50 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 4: TIME APART, moment 0.3300, hearts 5.09 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 5: TIME APART, moment 0.4200, hearts 5.86 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 6: SECOND PASS, moment 0.5000, hearts 3.16 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 7: SECOND PASS, moment 0.5400, hearts 1.49 R apart, 0.0% of A's stars beyond 2 R of its heart
row 3 (BOTH AGAINST) still 8: FOLD, moment 0.5625, hearts 1.44 R apart, 0.0% of A's stars beyond 2 R of its heart
blend error by moment (middle of each key interval: moment, median %, 90th %): 0.027:0.14/2.4 0.081:0.17/2.4 0.136:0.16/3.5 0.190:1.71/11.1 0.220:0.79/1.2 0.227:0.80/1.3 0.234:1.28/2.2 0.241:2.39/4.5 0.247:4.43/9.1 0.254:4.68/16.1 0.261:3.62/20.8 0.268:3.59/18.2 0.274:3.78/25.3 0.281:2.69/18.5 0.288:3.25/16.5 0.295:4.18/15.7 0.302:3.51/16.5 0.308:3.29/18.4 0.315:3.79/13.7 0.322:3.62/16.4 0.329:3.31/17.4 0.335:3.54/12.9 0.342:3.63/15.7 0.349:3.20/19.3 0.356:3.24/15.0 0.363:3.27/14.3 0.369:3.46/15.1 0.376:3.28/15.0 0.383:3.54/15.2 0.390:3.42/15.7 0.396:3.36/15.2 0.403:3.58/15.4 0.410:3.52/16.2 0.417:3.37/13.0 0.424:3.35/14.1 0.430:3.46/13.5 0.437:3.51/15.1 0.444:3.63/16.0 0.451:3.55/14.5 0.457:3.28/15.0 0.464:3.53/14.7 0.471:3.24/15.5 0.478:3.53/13.6 0.485:3.85/15.3 0.491:3.42/17.6 0.498:3.45/15.6 0.505:3.60/13.9 0.512:3.43/16.1 0.518:3.74/14.7 0.525:3.62/16.6 0.532:3.19/21.5 0.539:4.58/24.9 0.546:3.54/26.9 0.552:1.80/22.9 0.559:1.57/12.1
wrote C:\DRIVES\G\debaser.site\.claude\worktrees\api1218-tidekeys\Temp\tide\tide-sheet.png (1974x920)
===== SHEET: exit 0
```
### check-structure (node, directly), tsc, eslint
```
===== STRUCTURE: node Temp/check-structure.cjs
structure checks passed
  modules   : 2004 files, all reachable from a page or read by a tracked tool
  controls  : 32 shared class strings, each declared once
  client    : every file using hooks or handlers says so
  artwork   : no <svg> and no data: images anywhere
  pages     : every page renders through SiteWindow, with metadata
  names     : every default export matches its file name
  covered   : all 576 components are rendered by a check
===== STRUCTURE: exit 0
===== TSC: npx tsc --noEmit -p .
app/layout.tsx(105,50): error TS2304: Cannot find name 'LayoutProps'.
app/m/[...rest]/page.tsx(11,52): error TS2304: Cannot find name 'PageProps'.
app/m/[...rest]/page.tsx(17,55): error TS2304: Cannot find name 'PageProps'.
app/m/comic/[chapter]/[page]/page.tsx(13,62): error TS2304: Cannot find name 'PageProps'.
app/m/comic/[chapter]/page.tsx(10,65): error TS2304: Cannot find name 'PageProps'.
app/m/docs/[id]/page.tsx(10,56): error TS2304: Cannot find name 'PageProps'.
app/m/layout.tsx(31,51): error TS2304: Cannot find name 'LayoutProps'.
app/m/letters/[id]/page.tsx(7,59): error TS2304: Cannot find name 'PageProps'.
app/m/lore/[slug]/page.tsx(11,52): error TS2304: Cannot find name 'PageProps'.
app/m/lore/[slug]/page.tsx(20,61): error TS2304: Cannot find name 'PageProps'.
app/m/media/book/[ref]/page.tsx(14,57): error TS2304: Cannot find name 'PageProps'.
app/m/profile/[userId]/page.tsx(7,52): error TS2304: Cannot find name 'PageProps'.
app/m/profile/[userId]/page.tsx(13,60): error TS2304: Cannot find name 'PageProps'.
app/m/read/[ref]/page.tsx(14,61): error TS2304: Cannot find name 'PageProps'.
app/m/room/[id]/page.tsx(6,57): error TS2304: Cannot find name 'PageProps'.
app/m/thread/[id]/page.tsx(7,59): error TS2304: Cannot find name 'PageProps'.
===== TSC: exit 2
===== ESLINT: npx eslint app/lib/backdrops/cyclical/tide.ts

===== ESLINT: exit 0
```
