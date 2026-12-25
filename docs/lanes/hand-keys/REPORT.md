# THE HAND'S KEYS: report

**To try it:** `/forum?land=1`, put the site's window away, roll the wheel down to some hundred metres and stop. One line of large words comes: **HOLD R: RAISE A ROCK · U: TAKE IT BACK · HOLD F: FASTER TIME**, and a ring on the ground under the mouse. Hold R over a river two or three times beside each other, then hold F.

**Kept:** the page without the key, cell for cell and file for file; the flight, the bank, the walk. **Better:** the hand's keys are called. Whoever knows nothing finds them, and a rock across a river makes a lake that one watches grow and finds again from seven kilometres up.

## What isn't right
1. **Not timed by me on a real card; the coordinator flew it on the small chip** (`FEEDBACK.md` on `main`, 20:29Z): the picture stands 40 to 180 ms as one first comes to rest and 35 to 141 while a rock rises. So points 2 and 3 are the imitated card's alone. **Open there: three rocks cost the card 6 to 11 ms a picture,** as much as all other ground together; asked for is 1.5.
2. **As one first comes to rest low down the last picture stays until the card has the programs for rocks:** 6 to 14 seconds on the card this container imitates. The page itself goes on and hears the keys; only the picture, clouds too, stands. It comes once, and not at the first rock. Whoever flies on in that moment sees the flight only when it is over. For one who comes back to rocks of the day before, it comes on the way down.
3. **Just after a rock is let go single pictures stood for 184 to 226 ms** (the bar was 200); while it rises 121 to 168. The imitated card draws every picture in 75 to 170 of these; what is the page's own work is 30 ms at the most.
4. **A long flat valley holds little:** where one lands, three rocks from 60 m up make puddles. From 450 to 650 m up, across one of the two rivers ahead, they make 25 to 35 m of water. The line doesn't say so.
5. **Only the water goes by the faster time.** The day stands still at the prepared hour, as before; clouds and sky go on at their own pace.
6. **The hurried time isn't kept.** After the page is shut the rocks are there again, and the water has gone on by the real clock from the moment the last rock was raised.
7. On another living world a rock rises too, but nothing there is kept, and land that hasn't grown yet is pointed at coarsely.
8. **L lowers the ground** (a pit, sixty metres wide at the most). It works, but the line doesn't name it: one line, three things. It wasn't looked at anew here.
9. The stream over the wall runs in corners where it leaves the rock, as in the lake's own lane.
10. Under a phone's width there is no line (desktop first), and with motion switched off there is no such land at all.

## Asked for next (`FEEDBACK.md` on `main`), not begun
The rocks' cost · the words say where the lake is · the line of numbers at the top only when asked for · holding U goes on taking back · TAKE EVERYTHING BACK. And join `main` first: two faults of mine were mended there in review and are not in this branch: with the hand out ESC was taken from somebody typing in a field, and flying far out while the card was at the rocks' programs could show sky where the planet is.

## How it behaves
| | |
|---|---|
| **When the line is there** | at rest for a third of a second, up to 6 km over the ground. It is gone in the first picture that flies or walks |
| **From 6 to 40 km** | only where a rock stands: TAKE IT BACK and FASTER TIME alone, for from there one sees the lake |
| **R, or the mouse** | R held raises where the mouse points. Pressing RAISE A ROCK takes the hand out: then the mouse held on the land raises, the wheel sets the width, ESC puts the hand away; meanwhile neither flies |
| **How wide** | as wide as one is high, about (0.8 of it, 10 to 400 m), so no key is needed for it |
| **F** | an hour in a second, twice as much each second, eight days a second at the most: a valley is full in some ten seconds. The line then says how the lake stands |
| **Standing there** | one stands on a rock and on the water, not in them |

**The letters:** the page has the arrows, + - and ESC, W S V I, and T M B 1 2 in OMEGA's block. So R, U, F and L. A letter somebody else on the page has taken is left to them.

**Where it is called:** `fly-the-land-on.ts`, one function (`drawn`), before a picture is made ready and after it is drawn. All else is `fly-the-land-hand.ts` (thread) and `LandHand.tsx` (the line, fetched only with the key).

**The blue shade** (point 3 of the task): the raised rock had it already, the very numbers `claude/lit-rock` has (0.52 of 44 60 122 and 0.27 of its own). New is the wood that has stood in a lake for a season: its side away from the sun has the same ink. Leaves of trees that still live in the water keep the land's own shade, as all trees do; that goes with the country.

## A fault found on the way that no film shows
On a card that makes its programs in the background, and that is every real one, the rocks' program was at first silently the plain land's: rock without blocks and **no lake at all**, while the numbers said it ran over. The imitated card can't make them in the background, so film and page looked right. It is mended, and LAKE below holds it.

## Proved
`node Temp/check-hand-keys.cjs --plants` (`--base` for a server that is up)
| Claim | Found | Its fault, planted |
|---|---|---|
| PAGE: real page, real mouse and keyboard, rocks counted in the browser's own store | R: 1 rock; by the mouse: 2, wider by the wheel; U: 1; the wheel and ESC fly nowhere with the hand out; T and M do nothing; walking hides the line | the one call left out: 0 rocks, by R and by the mouse |
| LINE | not from 20 km, there at rest, 0 of 10 looks in flight | everything counts as rest: 10 of 10 |
| LAKE, on a card that says when a program is done | water in 9 of 100 cells of the valley on the first day, 88 after twenty | the fault above: 1 |
| FIRST, three goes | R held: 150, 168, 121 ms; let go: 219, 226, 184 (its bar there is 300, not 200: point 3) | programs asked for at the first rock: 879 |

| Off is `main` | |
|---|---|
| SAME (`check-fly-the-land.cjs`) | 1,008 pictures of six journeys, 0 differ in any cell; planted: 154 of 168 |
| QUIET | the switch and its sender alone, no thread, no hand; planted: 44 files |

**The neighbours' checks, over the join with `main` (5c3b8493a):** The flight's (`check-fly-the-land.cjs`): FIRST (167, 162, 155 ms) and LAND with its faults hold; BENCH holds at all five heights (0.00 cells of 100; the hand there, its ring not drawn). The lake's (`check-hand-lake.cjs`): seven of nine hold; RIVER (10 m, known) and NOBODY (its count of two pits) are red, and as red without my change. The dig's (`check-dig.cjs`, before that join): PIT, HEAP, SAME, HELPED and LONG hold; AWAY and SUN are red with the very same numbers on `main`; TREE can't run in this container (a file of the bench's trees is missing), on `main` neither. FIVE, FALL, LOW, HELP, BACK, DRY, FILL, TREE2 and LOST weren't run, nor the board's ten views.
`npm run verify` passes on the fleet, over that same join.

## The pictures (on this branch only)
`films/hand-keys.mp4`, 25.7 seconds: down by the wheel, three rocks by R, F held for eight seconds and a half until the lake runs over, up to seven kilometres, and U three times. `stills/strip.png`: its moments. By `Temp/hand-keys/film.cjs`: the real page, a real mouse and keyboard; paced, for the machine is slow (one picture is let go when the last has been taken). Looked at in full size: the frames of the file at 3, 4, 13.5, 17.5 and 25.6 seconds and single pictures before it; not every one of the 772.

## Lines in the line's own files (`terrain/round/`), for its keeper
| File | What | Why |
|---|---|---|
| `programs.ts` | `Ahead`, `Use` | programs made in the background and used once, just where they will be drawn with, before any is given out |
| `round.ts`, `near.ts`, `shade.ts` | `readyRocks`, `usedAt`, `busyWithRocks`; the river's and the dead trees' programs too | nothing is made at the first rock any more (it was 5 to 7 s here) |
| `round.ts`, `choose.ts`, `hand.ts` | `byHand`, `bySelf`, `lies` | land no stroke lies on still comes from the helpers; before, one rock made the page grow all of it itself |
| `hand.ts`, `shade.ts`, `far.ts`, `far-first.ts` | `Parts`, `rises`, `rolls` | a rising rock's shadow a part a picture, not all of it in each |
| `hand-keys.ts` | `lake`, `rises`, coarser land to point by | |
| `lake-words.ts`, `near-words.ts` | `drownedBark` | the blue shade |
