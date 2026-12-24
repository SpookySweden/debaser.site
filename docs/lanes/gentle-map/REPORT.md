# THE MAP GATHERS GENTLY: report

`GENTLE.on` is **false**: nothing changes on the site until it is switched on. Then it begins at cycle `GENTLE.from` (504: 00:00 UTC, 26 December). **If it is switched on later than that, set `from` to an hour not yet begun.**

## What isn't right
- **It is one step past the brief.** The brief's rule alone (0.2) loses what Luke wants kept: the hollows fill evenly with loose dots. So the loose galaxies are carried on, each until it comes to a thread, and stay about it. The brief's plain rule is still there: `GENTLE.far` = `GENTLE.share`.
- **It is calmer than today.** From 5:00 to 27:00 a galaxy moves 14 cells of the screen's 480, today 44. Most of that is before 15:00; after it they only creep along their threads.
- **A little dearer, and the brief asked for no dearer.** With the switch ON a picture takes 1 to 8% longer than `main`'s in the middle (0.04 to 0.37 ms), up to 24% in the slowest twentieth; two equal things differ by up to 5% on this machine. The next cycle, made in one picture at 51:00 on a black screen, takes 151 ms against 143. OFF: `main`'s times.
- **The block (`?block=1`) no longer matches the map while the switch is on,** until its lane takes the lines below.
- **The whole-hour film is four files:** in one it is 74 MB at the quality asked for. The films and stills still have the dim strips above and below the whole view, which `main` has taken away since. The film's first minutes (the opening and the hot soup) are in their own colours, not near-black, as on the site.
- Not looked at: a real browser. Everything here is drawn by the site's own engine, with no page round it.

## The choice for Luke, in what he would see
| | threads (galaxies by a thread at 27:00; one in five would be by chance) | hollows (share of the map nearly empty) | crowds (galaxies in the fullest twentieth) | moves, 5:00 to 27:00 | what of today goes |
|---|---|---|---|---|---|
| TODAY | 35% | 25% | 21% | 44 cells | |
| 0.2 | 46% | 6% | 23% | 6 | the dark hollows: loose dots everywhere, thin, like a net |
| 0.3 | 47% | 20% | 27% | 9 | some of the hollows; the knots begin to swell |
| 0.4 | 44% | 29% | 27% | 12 | threads double and blur, on the way to today's tangle |
| **NEW (my pick)** | **60%** | **41%** | **29%** | **14** | the drift: today's great slow streams, and the wide loose clouds between the knots |

**Why this one:** it has the clearest threads, the emptiest hollows and the fullest crowds of them all. (0.4 also beats today on all three, by much less, and by eye its threads double.) Same dots, inks, dust, rings. What it does lose is today's wildness: a web, not weather. If that is what he likes, today's should win.

Films (460, near-black, TODAY left, NEW right): `films/whole-hour-1` to `-4` (the hour at CYCLE 10, four times as fast), `films/rest-30s.mp4` (27:00, real pace). Stills: `stills/`, cycles 420 and 460, whole and resting, and 0.2, 0.3, 0.4 at 27:00.

## What hung on it
- **Which hole, and when:** each galaxy goes to the hole that pulls hardest where the two END, as before. The holes now stand on the knots, so they would have eaten two to three times as much by 30:00; `GENTLE.nears` brings it back: by the turn (36:00) 14.9% are taken, today 15.3%, over twenty cycles; half by 42:24, today 42:18.
- **Meetings:** about 40 an hour, as today (`GREAT.thinGentle` 0.06; left at today's 0.2 it was 124). The map can draw as many of them as today: 85 over four cycles, today 80.
- **Words about neighbours:** left alone. Void, thread and knot read further apart than today (about 29, 68 and 103 near at 27:00), and PULLED is said about as often.
- **The drawing in, POINT B, the crunch:** all is taken by 49:54. Black from 51:00 to 55:45, then the lights rise. Checked in two cycles.
- **Riding a meeting:** three ridden from the approach to one galaxy, the two in view all the way (`stills/rides-460-new.png`).
- **Checks:** nine that took today's map for granted now hold on both maps (`check-cyclical-aim-oval`, `-depth`, `-spread`, `-great-hover`; `check-omega-map-grows`, `-drawing-in`, `-drawn-fates`, `-way-out`, `-where`).

## Still to do before it is switched on: about twenty checks go red with it
I ran 101 of OMEGA's older checks with the switch ON. Nine are mended (above). The rest are red only when it is on, but for the two marked. None of those I traced is a fault on the site; **the ones not traced could hide one.**
- **Traced, they look at a hand-picked galaxy, hole or moment of the old map:** `check-omega-pair-map` (meetings asked for by their number in a list), `-survey` (its galaxy is taken while the chart is looked at), `-opening-inside` (claim 13: a galaxy that has no crash to mark), `check-stream-look` (7c: a stream that has already left its galaxy).
- **They pin today's pictures or shares, so they need new numbers:** `check-cyclical` (fingerprints of pictures), `-great` (the busiest minute), `-places` (it reads the folds off a dot's rails, which now say where it stops), `check-omega-seeds` (how near its hole a dot is taken).
- **NOT traced to the end:** `check-omega-one-life`, `-mark-live` (its own helper asks for a galaxy it has been put out of), `-rolls`, `-seeing`, `-one-story`, `-unlit`, `-unlit-gas`, `-world-clock`, `check-cyclical-map-go`, `-sandbox`, `-prefetch`.
- **`check-omega-block`:** red until `claude/block-2b` takes the numbers.
- **A clock, on a very busy machine:** `check-cyclical-dive` (33 ms where 12 is allowed); not run again on a quiet one. (`check-omega-no-hitch` was red the same way, and passes on a quiet one.) **Red on `main` too:** `check-cyclical-uv1a`.

## For `claude/block-2b`
Take `movesAt(n, t)` for holes and `carriedAt(n, t)` for galaxies (both from `rails.ts`), in `block-life.ts`:
- `endsOf`: `growthAt(STILL_FROM - LAG)` becomes `carriedAt`; the patches' `d1`, `d2` and `slide` already hold where each stops.
- `makeLife`: `hx`, `hy`, `hz`, the pull sums (`own.x + own.px`, `ex`, `ey`, `ez`) and the stop short of the cut use a hole's whole push: `movesAt(n, STILL_FROM)` of it. `last` and the end given to `comesIn` become `carriedAt`. The `0.6` in `swallow` becomes `nearsOf(n)` (exported).
- `placesAt`: `g` (holes) becomes `movesAt`, `gm` (galaxies) `carriedAt`.
- **Not only a number:** its galaxies off the first cut have to stop at threads too (`landInto`, in depth), or they run past them there. `ignite` stays on `timeOfGrowth`.
- Its check 1 asks each galaxy for its place by its lights' folds: with the switch on, `cycle.matter`'s `d1` and `d2` are of its way, not its lights.
- On its branch also `block-dust.ts` (lines 66, 112) and `block-slice.ts` (87).

## Proof
- `Temp/check-omega-gentle-map.cjs` (80 s): seven claims, eleven planted faults, each seen red at its own claim. The share of galaxies within two squares of a thread, middle of five cycles, today to new: 5:00 31 to 39%, 15:00 38 to 59%, 27:00 35 to 60%, 40:00 32 to 50%, 47:00 31 to 45%. (The threads are today's own at 5:00, where the brief found them clear; the squares are of a 256 by 128 grid. By 47:00 one cycle in five is no better than today.)
- When each galaxy lights, how long it burns, its name, kind and place: `main`'s, galaxy by galaxy, five cycles of 18,050, by fingerprints taken from `main`.
- Off = `main`, cell for cell: `same-sky.cjs` against today's `main`, 1,604 pictures in 27 scenes, STARFIELDPLUS among them. Planted (the switch on): the map's scene goes red, STARFIELDPLUS's stays the same. (`same-sky`'s own `--plant` no longer finds its line, on `main` too.)
- `npm run verify` passes in a fresh clone, and so does the check above. (A fresh clone first needs `npx next typegen`, or the typecheck misses Next's own types.)
- Tools: `Temp/gentle-map/` (`bench`, `sides`, `film`, `around`, `meetings`, `ride`, `cost`).
