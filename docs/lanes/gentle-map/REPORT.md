# THE MAP GATHERS GENTLY: report

`GENTLE.on` is **false**: nothing changes on the site until it is switched on. Then it begins at cycle `GENTLE.from` (504: 00:00 UTC, 26 December). **If it is switched on later than that, set `from` to an hour not yet begun.**

## What isn't right
- **It is one step past the brief.** The brief's rule alone (0.2) loses what Luke wants kept: the hollows fill evenly with loose dots. So the loose galaxies are carried on, each until it comes to a thread, and stay about it. The brief's plain rule is still there: `GENTLE.far` = `GENTLE.share`.
- **It is calmer than today.** From 5:00 to 27:00 a galaxy moves 14 cells of the screen's 480, today 44. Most of that is before 15:00; after it they only creep along their threads.
- **A little dearer, and the brief asked for no dearer.** COST_LINE
- **The block (`?block=1`) no longer matches the map while the switch is on,** until its lane takes the lines below.
- **The whole-hour film is four files:** in one it is 74 MB at the quality asked for. Its first minutes (the opening and the hot soup) are in their own colours, not near-black, as on the site.
- Not looked at: a real browser. Everything here is drawn by the site's own engine, with no page round it.

## The choice for Luke, in what he would see
| | threads (galaxies by a thread at 27:00; one in five would be by chance) | hollows (share of the map nearly empty) | crowds (galaxies in the fullest twentieth) | moves, 5:00 to 27:00 | what of today goes |
|---|---|---|---|---|---|
| TODAY | 35% | 25% | 21% | 44 cells | |
| 0.2 | 46% | 6% | 23% | 6 | the dark hollows: loose dots everywhere, thin, like a net |
| 0.3 | 47% | 20% | 27% | 9 | some of the hollows; the knots begin to swell |
| 0.4 | 44% | 29% | 27% | 12 | threads double and blur, on the way to today's tangle |
| **NEW (my pick)** | **60%** | **41%** | **29%** | **14** | the drift: today's great slow streams, and the wide loose clouds between the knots |

**Why this one:** it is the only one with clearer threads than today AND hollows and crowds at least as strong. Same dots, inks, dust, rings. What it does lose is today's wildness: a web, not weather. If that is what he likes, today's should win.

Films (460, near-black, TODAY left, NEW right): `films/whole-hour-1` to `-4` (the hour at CYCLE 10, four times as fast), `films/rest-30s.mp4` (27:00, real pace). Stills: `stills/`, cycles 420 and 460, whole and resting, and 0.2, 0.3, 0.4 at 27:00.

## What hung on it
- **Which hole, and when:** each galaxy goes to the hole that pulls hardest where the two END, as before. The holes now stand on the knots, so they would have eaten three times as much by 30:00; `GENTLE.nears` brings it back (5 to 6%, today 4 to 6%).
- **Meetings:** 40 an hour, today 40 (`GREAT.thinGentle` 0.06; left at today's 0.2 it was 124). The map can draw as many of them as today: 85 over four cycles, today 80.
- **Words about neighbours:** left alone. Void, thread and knot read further apart than today (about 29, 68 and 103 near at 27:00), and PULLED is said about as often.
- **The drawing in, POINT B, the crunch:** all is taken by 49:54. Black from 51:00 to 55:45, then the lights rise. Checked in two cycles.
- **Riding a meeting:** RIDE_LINE
- **Checks that sampled the old map:** CHECK_LINE

## For `claude/block-2b`
Take `movesAt(n, t)` for holes and `carriedAt(n, t)` for galaxies (both from `rails.ts`), in `block-life.ts`:
- `endsOf`: `growthAt(STILL_FROM - LAG)` becomes `carriedAt`; the patches' `d1`, `d2` and `slide` already hold where each stops.
- `makeLife`: `hx`, `hy`, `hz`, the pull sums (`own.x + own.px`, `ex`, `ey`, `ez`) and the stop short of the cut use a hole's whole push: `movesAt(n, STILL_FROM)` of it. `last` and the end given to `comesIn` become `carriedAt`. The `0.6` in `swallow` becomes `nearsOf(n)` (not exported yet).
- `placesAt`: `g` (holes) becomes `movesAt`, `gm` (galaxies) `carriedAt`.
- **Not only a number:** its galaxies off the first cut have to stop at threads too (`landInto`, in depth), or they run past them there. `ignite` stays on `timeOfGrowth`.
- On its branch also `block-dust.ts` (lines 66, 112) and `block-slice.ts` (87).

## Proof
PROOF_LINE
