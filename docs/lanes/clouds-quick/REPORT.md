# CLOUDS QUICK: today's star clouds looked at by the kernel

**What a visitor sees:** the same clouds, sooner and steadier. A fine picture stands after 0.1 to 0.2 s where it took 0.4 to 0.5 (mean over all stops of a flight into a star-birth cloud and through a dead sun's). By the star the finest sky is there after 2.6 s, not 5, and stays while one stands still; on `main` it went soft again within those fifteen seconds in every flight into a star-birth cloud.
The switch is `LOOKS.today` in `app/lib/backdrops/starfieldplus/nebula/looking.ts`. The last commit of the branch turns it on and does nothing else.

## What isn't right
- **This is not aa47e5bcf's kernel; its source is written anew.** That lane's `looking.c`, `build-looking.sh` and `look-times.cjs` never came to GitHub: `Temp/*` is ignored, and an ordinary `git add` leaves them out without a word. Only the compiled text is there, and that knows the new insides as well. A kernel nobody can read or build again shouldn't go to `main`. (For that lane: `git add -f Temp/nebula-near/looking.c Temp/nebula-near/build-looking.sh Temp/nebula-near/look-times.cjs`.)
- **When `claude/nebula-near-7` comes to `main`** both have `looking.ts`, `looking-kernel.ts` and `check-omega-nebula-looking.cjs` by the same names. There its files take the place of these, whole.
- **I added one rule to `live.ts`** (`finelySoon`, only with the switch on). The page put a rough picture in the place of a sharp one at rest, for a rough one now was better than a fine one later. With a quick helper that made a sharp cloud go soft for a moment more often than on `main`. Now only the fine one is asked for, where it was seen to come soon. **No check holds this rule; only the flights show it.**
- **A little still goes soft, after a turn of the wheel, as on `main`:** right at a cloud's rim, where the picture from outside gives way to the sky round you.
- **Memory with one single cloud held: 6.6 MB more** (5 allowed). With four 1.3 less, with ten 12 less. The page held 10 to 26 in every flight, and there it was 3 to 4 MB less.
- A dying sun's shell and a blast's sheet are left to the plain code, as in the lane. A blast and a veil (a sun's light thrown back) stood in none of the three galaxies I looked in: the veil is proved in the check alone.
- **GitHub's computers had not begun my last runs** (`CLOUDSQUICK-OFF`, `-ON`: every check this can touch) when I ended; see Checks.
- `check-omega-nebula-live` has one red claim, with the switch off as well: how long the page's own hand is at a slice, taken with other runs beside it. By itself, by turns: nineteen in twenty within 4.2 ms without the kernel, 3.9 with it; the longest 8.2 and 7.3.
- Not flown on a laptop or in the owner's window. All times are of one rented computer, by turns or at the same moment.

## 1. What came over
- `looking.ts`, `looking-kernel.ts` (34 kB), its source `Temp/clouds-quick/looking.c`, `build-looking.sh`, the check. In `kept.ts` a second way through a picture's dots, many lines at a time; `march.ts` only lends out what it has; `helper.ts` makes the kernel ready.
- Nothing of the new insides. The loops of today stand untouched beside it, and a browser without the kernel goes through them.
- The page's own file and the helper's each grow by the kernel's 45 kB of text.

## 2. The proof
**Line by line** (6 lines green, 20 planted faults, each seen red, eight of them in the kernel's own text): in whole-length numbers the same sums to the sixth digit, on 6,912 lines through 18 scenes. In the page's half-length ones, one line in a hundred is other by 0.03% at the most.

**75 whole pictures of today's page** (`pictures.txt`; seven clouds; from outside, at the rim, by the star; NATURAL, GASES, HEAT; 480 x 258 and, in part, 600 x 323):

| | Cells other at all | By more than 3 of 255 | The worst picture |
|---|---|---|---|
| All | 0.019% | 0.18 in 10,000 | 1.6 in 10,000: 31 cells of 193,800 |
| Star-birth clouds, one with nine suns | 0.02 to 0.06% | 0.2 to 0.6 | 1.6 |
| Dark clouds | 0.001% | 0.01 to 0.04 | 0.1 |
| By a dead sun | 0.014% | 0.11 | 0.3 |
| A dying sun's shell | none | none | none |

- The greatest difference of a single cell is 79 of 255: a dot that falls on the other side of its threshold.
- **I looked at five of the fourteen sheets in full size, NATURAL and HEAT, and could not tell the two apart.** `sheets/`: today, new, and the difference made ten times as strong: a few single dots on black. `star-birth-galaxy-1-the-worst.png` is the worst.
- Switch off: nine pictures beside `main`, on the last code, not one cell other.

## 3. The same for everybody
Two visitors, one with the kernel and one without, see what the table shows: at the most 31 cells of 193,800 other. WHEN a picture comes differs, as it always did between a quick and a slow computer.

## 4. The first use (Chromium, the helper's own code on a worker; `browser.txt`)
- The kernel is ready in 4 to 8 ms, on the helper's thread. It is made as soon as a galaxy's clouds are dealt, before the first is asked for, and the folds (1.1 s of work) with it, which `main` makes only with its first look.
- The page drew 60 pictures a second all the while: none of 3,300 came later than 17 ms.
- The first looks from a cold start, new / `main`: 77 dots 190 / 247 ms, 240 dots 174 / 412, a sky of 54 tiles 536 / 1,370.
- **In the built site, in a browser:** 235 looks, all by the kernel on its thread, no error.

## 5. Whole flights
Sixty pictures a second in real time, the helper on a thread of its own, `main` and the new one at the same moment on the same computer. No picture without its cloud, on either side.

| | As sharp as `main`'s best, after | How sharp on the mean (1: a dot for every cell) | Sharpness lost again at rest |
|---|---|---|---|
| Star-birth cloud, 600 x 323 | **116 ms** / 387 | 0.59 / 0.43 | 5 stops / 8 |
| the same, 480 x 258 | **94** / 218 | 0.64 / 0.51 | 4 / 5 |
| Dark cloud, 600 x 323 | **481** / 655 | 0.56 / 0.49 | 3 / 5 |
| the same, 480 x 258 | **429** / 601 | 0.59 / 0.53 | 5 / 5 |
| Through a dead sun's cloud | **104 to 226** / 464 to 480 | 0.49 to 0.52 / 0.46 to 0.47 | 12 to 14 / 12 to 13 |

- **Fifteen seconds of standing still by the star:** the finest sky after 2.6 s (`main` 4.9 to 5.1), by the dead sun after 1.8 to 2.0 (5.5 to 5.7). From then on nothing went soft. On `main` a rough sky took its place again in all four flights into the star-birth cloud, not by the dead sun.
- At two stops on the way to the dead sun the new one is a little less sharp than `main`: its picture came a stop sooner, and so was made for farther off.
- A look takes 0.35 to 0.6 of its time on `main`. By itself, on one computer by turns: 2.6 to 3 times as quick (`look-times.cjs`).
- What a picture costs the page itself is the same (9.3 / 9.0 ms, 7.5 / 7.5, 6.8 / 6.8).

## 6. Memory
| The helper holds, MB | New | `main` |
|---|---|---|
| By the star, after fifteen seconds (25 blocks) | 83.7 | 86.9 |
| Out again (10 blocks) | 80.5 | 84.3 |
| In Chromium: one cloud / four / ten | 32.9 / 60.0 / 95.6 | 26.3 / 61.3 / 107.6 |

The kernel's own memory (9 to 10 MB) is in these numbers; Chrome's count leaves it out, so I added it. It spares the helper a list of its own for every cloud, up to 2.7 MB,, hence less in all.

## 7. The way out of a dead sun's cloud
It isn't on `main` yet (its branch `claude/glow-out-1225`). Both touch `kept.ts` and `live.ts`; **they join without a conflict.** Proved in a throwaway join with that branch's newest, c66169937: my check green, and the dead sun's flight, that branch by itself beside that branch with this:
- as sharp after 159 ms (397), 0.54 sharp on the mean (0.47), 12 stops where sharpness was lost again at rest (15), a picture costs the page 8.1 ms (7.9).
- The finest sky by the dead sun after 2.0 s (5.7), and it stays.

## Checks
- `npm run verify` whole, on the last code with the switch on: green. `check-omega-nebula-looking` with its 20 faults: green, all caught.
- With the switch on, here: under way
- On GitHub's computers: under way

## Again
- `node Temp/check-omega-nebula-looking.cjs [--plants]`; the kernel anew: `bash Temp/clouds-quick/build-looking.sh`
- In `Temp/clouds-quick/`: `pictures.cjs` and `pictures-told.cjs` (whole pictures), `pair.sh` with `flight.cjs` and `flight-told.cjs` (flights), `browser-helper.cjs` (first use, memory), `look-times.cjs`, `own-hand.cjs`.
