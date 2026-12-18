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
