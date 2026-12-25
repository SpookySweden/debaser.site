# HOT DISC: report (24 December 2026)

**What you see now:** near a galaxy's great hole the black slabs are gone. The glowing matter thins out in single dots, the sky shows between them, and where it does cover the sky it is a dim brown (on a green page a dim green), never black. The hole itself is the same black, the same size. On in OMEGA at once, no switch. Not merged, not live.

## What isn't right, or is worse
- **The disc weighs a little less.** Of the cells that were solid black outside the shadow, 69% now let the sky through: most of that matter is only faintly lit. The black lanes also set the bright streaks off; without them the ring just round the hole has less contrast (still 05 shows it most).
- **"No straight end over 6 cells" holds in all I looked at, not by proof.** 270 pictures (30 views of each of three holes, three levels of detail), longest 6; before, up to 48. Views I had not tuned on showed 11 at first, and led to the last two mends. Another view could still show a 7.
- **Where the disc's near side is brighter than 0.1 its far side is still cut off at once**, as before. Softening it would have changed the bright part, which had to stay.
- **Blocky brown dashes** far out left and right of the giant (still 02) are in BEFORE too. They are not the disc's and not black; left alone.
- **The film's dots are twice the usual size** and it runs at 10 pictures a second: at `-crf 16` finer dots made it 23 to 82 MB. Judge fineness by the stills.
- **Not checked:** the laptop's speed, and the built page ridden by hand. The stills come from the real code run without a browser.

## What changed
`starfieldplus/grand.ts`; `draw-behind.ts` hands it the page's colour (`page`), which only OMEGA has. Settled at the brief's own numbers: nothing hidden at 0.04, all at 0.35. A hidden cell is the page with 16% of the matter's shade. Two additions of mine: each hidden cell asks the matter up to three quarters of a ring (or a row and a half) to either side, and hiding eases in from the disc's inner rim. Without them single bright grains and the rim still ended in straight lines. Lit cells that were darker than the page are lifted to it.

## Proved
| What | Result |
|---|---|
| `node Temp/hot-disc/check.cjs --plants` (24 s; also in a fresh clone) | outside the shadow no cell of the disc darker than the page; straight ends 6 at most (35 before, same views); the shadow and the lit cells as before; without a page cell for cell. Six planted faults, all seen red, today's black and today's blocks among them |
| STARFIELDPLUS, `same-sky.cjs` | the same: plus, rush, high, hands, clicked, fly-by |
| OMEGA scenes the same | web, fall, clicks, tinted, old, young, still, pair, neighbour |
| OMEGA scenes that change | system, ground, giant, sun, heart, time, edit, crash, hands-in, old-width, follow, clouds. With the page not handed over all 12 are the same again, so only the disc's matter differs |
| Time, 384 x 216, old and new in turn | +1.6% on a quiet machine (the old against itself: -0.9%). Earlier runs with other work beside them: 2.0% and 2.5%, single views up to 5% |
| `npm run verify` | passes (a fresh copy needs `npx next typegen` first) |
| `check-starfieldplus-grand`, `-grand-speed`, `-omega`, `-portrait`, `-dots`, `check-cyclical-dive` | pass; `-grand`, `-dots` and `-dive` were red on time beside other work and pass alone |
| `check-omega-laws` | nothing newly red; the known reds as listed. Four cells were not measured in the long run and hold when asked alone |

For the coordinator, on the laptop: `node Temp/hot-disc/laptop.cjs`, and `--same` for how steady it is.

## To look at
Ten stills, BEFORE left and NEW right: `01` to `10` in this folder (01 is from UMTOV-17, where the fault was found; 03 and 08 show the most). The film: `before-beside-new.mp4`, 25 s, 19.8 MB.
