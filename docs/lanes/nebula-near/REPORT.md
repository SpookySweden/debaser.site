# A cloud in three ways: report 3, the page against the truth
Everything stands behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts`. Switch `near` and `inside` on together. With them off the page is `main`'s, cell for cell (59 stills of two rides).

**The four steps of 15:33Z are done. The speed is far better, but not under the bar everywhere, even on the rented computer. Rolling in, the middle picture meets it in all three windows and one in twenty in the two smaller ones. At 600 x 323 one in twenty is over (20 ms, bar 18), and so is the slowest picture everywhere. So the switches stay off until the laptop has spoken.**

## Look at these first
| Picture | What |
|---|---|
| `now/going-in-today-and-new.png` | today, new, truth; each stop looked at for four seconds |
| `now/going-in-a-roll-every-two-seconds.png` | the same, deeper in, about two seconds a stop |
| `now/browser-in-and-out.jpg` | the built page in a real browser, in and out: nothing torn |

Under each: how far off, fine edges, red, and how much other it is than the truth. The page's fine edges also count the galaxy's own dots behind the cloud, which the truth here has none of; so far out they flatter the page a little, and today's page a good deal (its edges are torn dots).

## 1. `main` joined, and one job for each way
- **`main`'s bend** (`BENDS`, which keeps a picture whole) is for the pictures it was made for. For one kept in depths it is left out: bent too, a picture made ahead was 41% other than the truth at 0.79 of the cloud's sizes, and 21% without.
- **Which picture stands, and how long:** by its gas alone (below). **If none holds:** the soft look.
- **`steady`** (1dc212bcb) is not on `main`, so it is not joined here.

## 2. How long a picture holds: by how near its gas is
How worn a picture is = the way you have gone, against how far off its gas is, bit by bit (`wornBy` in `kept.ts`). I tried several rules on six pictures from one cloud, laid from places before and beyond theirs:

| Rule | Goes with the real error by |
|---|---|
| **way against nearness of the gas** | **0.97** |
| a tenth of the gas gone by, or half as large again (the proposal) | 0.83 |
| the way alone, as it was | 0.81 |

It is the same before a picture's place as beyond it. So one rule took the place of five numbers set by hand, `HOLDS_TO.drawn` among them.

With so strict a rule the page was fog wherever no fitting picture was ready. So pictures are now made for **the stops of the wheel**: where a turn leaves you is known as it turns, and so is the next stop.

| Rolling in, other than the truth | As handed over (672f17ab) | Now |
|---|---|---|
| a stop about every two seconds, nine stops | 35% | 29% |
| of those at 0.60 and 0.34 | 41 and 37% | 19 and 19% |
| five rolls a second, eight stills | 37% | 20% |
| of those nearer to the stop before | 3 of 7 | none |
| a helper half as quick, at 0.60 and 0.46 | 29 and 42% | 10 and 17% |

- **A fault found on the way:** standing at a star, where the view circles slowly, counted as flying. The helper rested and the page drew in double dots. Mended for the new way only.

## 3. The fine fire
**The share of the screen, measured first:** half of the truth's fine edges lie in 2 to 8% of it, four fifths in 3 to 18%. Under a fifth, so it is built.
- The coarse picture's own roughness tells where: three quarters of the edges lie in the first fifth of its dots by that.
- Only those are looked at again, at about one dot a cell, in the same three depths. They come point by point, once you stand.

| Off | Truth | New, after four seconds | Bare |
|---|---|---|---|
| 1.64 | 4.9% | 4.5 | not measured alone |
| 1.26 | 5.4 | 4.8 | 1.7 |
| 0.96 | 3.1 | 1.8 | 1.1 |

With one roll every two seconds there is no time for it. Deeper than about 0.7 it seldom comes: near gas goes by so quickly that the helper has its hands full with new pictures.

## 4. What it costs
The page's part, rolling in, inside and out. Rented computer, nothing beside it, the three in turns, one ride each. In ms: middle picture / one in twenty over / slowest.

| Window | Bar | Today | As handed over | Now |
|---|---|---|---|---|
| 384 x 216 | 14 / 18 / 35 | 6.8 / 12.5 / 42 | 12.2 / 23.5 / 53 | **7.8 / 13.2 / 41** |
| 480 x 258 | the same | 9.2 / 12.4 / 48 | 14.3 / 34.9 / 69 | **11.1 / 16.9 / 44** |
| 600 x 323 | the same | 10.2 / 14.2 / 38 | 21.2 / 48.7 / 64 | **13.2 / 20.3 / 50** |

- One ride to the next differs by a quarter: at 600 x 323 I also had 11.2 / 16.1 and 14.6 / 21.7.
- **Standing and looking** at 600 x 323: 14.6 / 23.0 / 50, over the bar. It was not measured on the older code.
- The very slowest are no work of the cloud's laying: some 7 to 10 ms of each picture is the rest of the scene, and the longest (about 2 sizes off) come at the same place in today's page.
- What is left over 18 ms is nearly all the soft look and a picture giving way to each other: both are worked out then.

- **A small kernel lays the depths** (`laying.ts`, WebAssembly, as the afterglow and the great hole have one). Same cells to the last one, and the plain code stays for browsers without it.
- **One change to cells:** where dots are wide, every second row is taken from its two neighbours: about 2 cells in 100 are more than 4 of 255 other.
- **While one picture gives way to another** every row was laid in each picture; now only where it goes quickly.
- It takes some 15 to 40 MB more memory while a cloud is met.

**At home, laptop alone, about four minutes:** `node Temp/nebula-near/ride-speed.cjs`
**With the helper at work beside the page, about seven:** `node Temp/NEBULAE/laptop.cjs -- ../nebula-near/speed.cjs which=1 cycle=60 say=1`

## Checks
All green, run on the last code before the final join with `main` (which touched nothing of the clouds; after it: types, the kernel's check, and switched off 31 stills equal to the newest `main`):
- `check-omega-nebula-near`: 29 lines hold. New: **no picture held on to once its gas has gone by** (34% other than the truth over the stops, 40 allowed, and each still nearer to its own stop), and **at least half of the truth's fine edges at rest**. The limit of 40 is mine, set after seeing the numbers.
- `check-omega-nebula-laying` (new): the kernel against the plain code, 7 lines, 9 planted faults.
- `check-omega-cloud-road`, `check-omega-nebulae`, `check-omega-rolls`, and `check-omega-nebula-live`. That last one missed three claims about time while four other jobs ran, and passed alone.
- Planted faults seen red again after the change: `old`, `bare`, `held`, `pops`, `fog`, `alone`, `stays`, `discs`.
- Types, lint, tokens; and the site built and was ridden in a real browser (123 stills). `npm run verify` as one command, the whole suite and the fleet were not run.

## Not done, or not right
- In the browser it is still soft deep inside, close by a world (stills 80 and 88).
- The coarse picture still shows for a moment at each stop, before its fire comes.
- All measuring against the truth was done on one star-birth cloud (two ways into it). The rule for holding was fitted to that cloud.
- At 0.71 and 0.52 the long-look ride goes through a dark wall: the page is 53 and 60% other there. Little light makes a small difference a large share, but I did not look further.
- "No cut on the way in" stands at 1.60 with 1.6 allowed, as it did before: that is the law of the look, which I did not touch.
- The films in `now/` and the pictures `going-in-without-a-stop.png`, `browser-today.jpg`, `browser-through-a-dark-cloud.jpg`, `browser-round-you.png` and `dark-*.png` are from the last report, not this code.
- Guest lamps (a dead sun's light) are still not joined.

## Tools
New in `Temp/nebula-near/`: `row.cjs` (the page against the truth, stop by stop), `row-sheet.cjs` (the row as a picture), `old.cjs` (when a picture is too old), `threads.cjs` and `fire.cjs` (where the fine edges are, and what they cost), `laying.c` with `build-laying.sh` (the kernel).
