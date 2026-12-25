# A cloud in three ways: report 4, the dearest twentieth
Everything stands behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts`. Switch `near` and `inside` on together. This session was speed only: **every cell is the same as 81f19a3e4**, switches on and off, up to 22935f3de. Then the newest `main` (424324f40, 21:28Z) was joined, as asked at 20:40Z: **switched off, every cell is that `main`'s.**

**The bar of 18:54Z (14 in the middle, 18.5 for one in twenty, at 600 x 323) is met with a good deal of room. The sharper one of 19:58Z, against today's page on the same computer, is met on the way in and the way out in all three windows, and at rest in the two smaller ones. At rest at 600 x 323 it is met on the middle, but on one in twenty it lies ON the line, not safely under it:** five runs gave +0.34, +0.36, +0.49, +0.70 and +0.86 ms over today's, with 0.5 allowed. The owner's machines take about twice as long, so there it may be twice as much: only they can tell.

## 1. The times
GitHub's computers, today's page and the new one in turns on the same one, eight rides each, the true stopwatch, the helper's own work not counted. In ms: middle / one in twenty over / slowest. The bar of 19:58Z: one in twenty no more than 0.5 over today's, the middle no more than 1.5.

On the joined code:

| | Today | New | One in twenty against today's (0.5 allowed) |
|---|---|---|---|
| 600 x 323, the way in | 9.6 / 12.5 / 52 | **8.7 / 11.9 / 44** | -0.6 |
| the way out | 9.9 / 13.7 / 25 | **8.4 / 12.2 / 24** | -1.5 |
| at rest, one computer | 10.1 / 12.4 / 30 | **9.2 / 12.7 / 32** | +0.3 |
| at rest, another | 5.4 / 7.3 / 24 | **5.3 / 8.0 / 23** | +0.7, over |
| 480 x 258, the way in | 7.6 / 10.0 / 77 | **7.2 / 9.9 / 43** | -0.1 |
| the way out | 7.8 / 10.4 / 15 | **6.9 / 9.6 / 18** | -0.9 |
| at rest | 7.4 / 9.2 / 24 | **6.7 / 9.2 / 32** | 0.0 |
| 384 x 216, the way in | 5.0 / 6.9 / 29 | **4.8 / 6.7 / 35** | -0.1 |
| the way out | 5.1 / 6.5 / 12 | **4.4 / 5.9 / 16** | -0.6 |
| at rest | 3.4 / 4.5 / 19 | **3.2 / 4.5 / 22** | +0.1 |

Beside 81f19a3e4 itself, at 600 x 323, four rides each, on the code of half way (some of the gains below came after): inside 9.3 to 7.9 for one in twenty, at rest 14.0 to 12.0, the way in from outside 10.8 to 9.7.

**On the owner's machines:** `node Temp/nebula-near/where.cjs names=today,new size=600x323,480x258 rides=8`, nothing beside it, I guess three quarters of an hour (`rides=4`: half of that); it prints the bar itself.

- **The clock, one line for all of them:** within a picture the page's own clock and the real one were never more than 0.1 ms apart; between two pictures it goes on by the told 16.67, never back. It is printed under every table (`where.cjs`).
- **"The way in" is all of it,** from 3 of the cloud's sizes to its sun. From 3 to 1 alone the new way costs some 2 to 3 ms more than today's page, for there today's page draws no cloud at all on this ride (0.3 ms for all its clouds: the torn sliver).
- **"Its helper idle"** (a second line of the bar it prints)**:** in this bench the helper works in the page's own process just before a picture, and sweeps the page's things out of the processor's near memory. A picture right after that (35 of 1,811 at rest) took up to 23 ms; in a browser the helper has a thread of its own. It is worth about 0.1 ms of the numbers above, which count those pictures.
- **The old clock was not what made my 20 ms.** With it (`clock=told`) this ride gives much the same middle and one in twenty; those 20 and 23 ms most likely came from the rented computer I had then, slower than GitHub's: on today's one the handed-over code gave 18.3 rolling and 16.0 at rest. The "longest at about 2 sizes off" is real as well: it stands in today's page at the same picture with the true clock.
- Nothing here was timed in a browser or on the owner's machines. Times on this kind of computer differ by a quarter from one to the next; only the pairs count.

## 2. What the dearest twentieth was made of
Told apart picture by picture (`parts=1`), in this order:

| What | Was | Now |
|---|---|---|
| Six depths laid at once, one picture giving way to the next, with their fine fire (0.7 in 100 of the pictures at rest) | 11.8 ms | 6.9 |
| Three depths, every row | 5 to 6.7 | 2.6 to 2.9 |
| ...of that, light made into the page's tones, one cell at a time | 1.9 to 2.5 | 0.8 to 0.9 |
| Two small airs mixed on the page, then copied into the kernel | 4.7 to 8 | 0.6 |
| The soft look, every row | about 5 | 3.4 to 3.9 |
| Every wisp made anew with each new air | 13 to 20, in one picture | its shape stays, only its light is new |
| The sheet over the picture | 0.7 | 0.3 |
| One look giving way to another | 1.2 | 0.2 to 0.35 |
| How worn a new picture is: its table | up to 2.9, in the picture it came | the helper sends it along |
| Every sun asking how much light the depths let through | 0.4 | 0.2 |

How:
- **The kernel** (`Temp/nebula-near/laying.c`) looks up four places at a time, makes tones four cells at a time, passes over what is empty (a quarter of the runs in view), and gets each run ready across and down at once: that alone had cost twice the looking up.
- **Single precision in the tones** rounds as double does but for exact ties; which ones is known (188 pairs of tone and brightness, found by going through all 134 million cases, `laying-ties.c`), and those are worked out as before.
- **A second small kernel** (`sheets.ts`, `sheets.c`) for whole sheets, which now live in its memory.
- **One build for every picture that comes,** as proposed: since the join by `main`'s own `Piece`.
- **The kernel is made before the first picture needs it.**

**Tried and dropped,** for they won nothing: going through the picture band by band; laying a run's three depths in one go; every other row at rest while pictures change places.

**What is left at rest:** the dearest twentieth there are ordinary pictures with every row laid, because the near gas goes by as the view circles. Laying fewer rows then should win the rest, but it changes cells, so I neither built nor measured it: that is for whoever judges the look.

## 3. A fault found on the way
Standing far out (some 50 sizes), the helper never rested: the slow circling of the view counted as hurrying past, so each small cloud's picture was made rough, found too rough, and made rough again, two or three a second for good. Mended for the new way only; all cells of the seven rides stay the same.

## 4. What the page holds in memory
The built page in a real browser at GitHub, after a clean-up in each thread, one ride each. In MB: the sky's own thread (heap and arrays) / the whole process.

| | main (424324f40) | new |
|---|---|---|
| In the galaxy, before the cloud | 94 / 224 | 93 / 231 |
| In the cloud, at rest | 129 / 368 | 153 / 461 |
| Far out again, the galaxy still drawn | 129 / 373 | 154 / 459 |
| The same, two minutes on | 132 / 364 | 178 / 427 |
| On the map, two minutes on | 130 / 405 | 178 / 460 |

- **In the cloud it holds about 90 MB more** (70 to 145 in four rides, before and after the join). The last report said 15 to 40; that was too little.
- **It doesn't come back after two minutes,** neither ours nor, with the newest `main`, today's page. Before the join `main` gave some 170 MB back out there, for its helper slept while the view circled and was ended after a minute; ours stayed awake, since standing no longer counts as flying. After five minutes ours still held it.
- Out there our helper goes on looking at small clouds from afar as they turn. Letting it rest when no cloud is near would give the memory back, but changes what those clouds look like from the side. I left that alone: **a thing for the next session.**
- The whole process swings by some 30 MB from one ride to the next.

## 5. Checks
- **Every cell:** `Temp/nebula-near/every-cell.cjs`, 6,165 pictures of seven rides (in, out, at rest, three windows, a slow helper, a dark cloud, all switches off), each by its checksum against 81f19a3e4: the same, up to the join. After it, switched off, 3,181 pictures of three rides (in and out, at rest, a dark cloud): the same as `main` 424324f40.
- With the switches on, 90 of 806 pictures of the ride are other after the join: that is `main`'s own change to the other clouds (`steady`, the dead suns' light). I didn't look at them by eye.
- `check-omega-nebula-laying`: 8 lines, 14 planted faults, each caught. It found two slips of mine that the rides had not. `check-omega-nebula-sheets` (new): 7 lines, 13 planted faults.
- On the joined code, all green: `check-omega-nebula-live`, `-dead-lamp`, `-nebula-near`, `-cloud-road`, `-nebulae`, `-rolls`, and the two above.
- `main`'s cyclical checks (60, on the code before the join, switches off): 59 green. `check-cyclical-dive` is red on this rented computer, and red on `main` itself there as well: it asks for 12 ms, and gets 12.0 to 13.2 alone.
- The planted faults of `check-omega-nebula-near` were not run again.
- Types, lint and tokens pass. `npm run verify` as one command and the whole suite were not run.

## 6. Not done, or not right
- **How the join was done:** a picture made ahead, its fine fire and the soft airs are lit by a dead sun too, and are made anew after 3 ticks and not 10 while one shines. A picture kept in depths is not smoothed by `steady`, as it is not bent: the corner at 0.79 is untouched, for the look was not for now. `Piece` took the place of my own "one build". What such a dark cloud looks like with the switches on I did not look at.
- The two points of the look (soft from afar, the corner at 0.79, where `steady` should be tried first) are untouched, as asked.
- The very slowest pictures (30 to 50 ms) are still there, in today's page at the same places (about 1.86 sizes off): the scene's, not the clouds'. I did not look for their cause.
- From here the deleting of `fleet/N4*` and `fleet/NEAR4*` branches is refused. They are throwaways and safe to delete.

## Tools
New in `Temp/nebula-near/`: `where.cjs` (the times, picture by picture, thing by thing, with the bar), `every-cell.cjs`, `laying-ties.c`, `sheets.c` with `build-sheets.sh`, `memory.sh`. `Temp/NEBULAE/stopwatch.cjs` has `aside` (the clock stops while a helper in the same process works).

---

# Report 3, the page against the truth (before this session)
Everything stands behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts`. Switch `near` and `inside` on together. With them off the page is `main`'s, cell for cell (59 stills of two rides).

**The four steps of 15:33Z are done. The speed is far better, but not under the bar everywhere, even on the rented computer. Rolling in, the middle picture meets it in all three windows and one in twenty in the two smaller ones. At 600 x 323 one in twenty is over (20 ms, bar 18), and so is the slowest picture everywhere. So the switches stay off until the laptop has spoken.**

### Look at these first
| Picture | What |
|---|---|
| `now/going-in-today-and-new.png` | today, new, truth; each stop looked at for four seconds |
| `now/going-in-a-roll-every-two-seconds.png` | the same, deeper in, about two seconds a stop |
| `now/browser-in-and-out.jpg` | the built page in a real browser, in and out: nothing torn |

Under each: how far off, fine edges, red, and how much other it is than the truth. The page's fine edges also count the galaxy's own dots behind the cloud, which the truth here has none of; so far out they flatter the page a little, and today's page a good deal (its edges are torn dots).

### 1. `main` joined, and one job for each way
- **`main`'s bend** (`BENDS`, which keeps a picture whole) is for the pictures it was made for. For one kept in depths it is left out: bent too, a picture made ahead was 41% other than the truth at 0.79 of the cloud's sizes, and 21% without.
- **Which picture stands, and how long:** by its gas alone (below). **If none holds:** the soft look.
- **`steady`** (1dc212bcb) is not on `main`, so it is not joined here.

### 2. How long a picture holds: by how near its gas is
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

### 3. The fine fire
**The share of the screen, measured first:** half of the truth's fine edges lie in 2 to 8% of it, four fifths in 3 to 18%. Under a fifth, so it is built.
- The coarse picture's own roughness tells where: three quarters of the edges lie in the first fifth of its dots by that.
- Only those are looked at again, at about one dot a cell, in the same three depths. They come point by point, once you stand.

| Off | Truth | New, after four seconds | Bare |
|---|---|---|---|
| 1.64 | 4.9% | 4.5 | not measured alone |
| 1.26 | 5.4 | 4.8 | 1.7 |
| 0.96 | 3.1 | 1.8 | 1.1 |

With one roll every two seconds there is no time for it. Deeper than about 0.7 it seldom comes: near gas goes by so quickly that the helper has its hands full with new pictures.

### 4. What it costs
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

### Checks
All green, run on the last code before the final join with `main` (which touched nothing of the clouds; after it: types, the kernel's check, and switched off 31 stills equal to the newest `main`):
- `check-omega-nebula-near`: 29 lines hold. New: **no picture held on to once its gas has gone by** (34% other than the truth over the stops, 40 allowed, and each still nearer to its own stop), and **at least half of the truth's fine edges at rest**. The limit of 40 is mine, set after seeing the numbers.
- `check-omega-nebula-laying` (new): the kernel against the plain code, 7 lines, 9 planted faults.
- `check-omega-cloud-road`, `check-omega-nebulae`, `check-omega-rolls`, and `check-omega-nebula-live`. That last one missed three claims about time while four other jobs ran, and passed alone.
- Planted faults seen red again after the change: `old`, `bare`, `held`, `pops`, `fog`, `alone`, `stays`, `discs`.
- Types, lint, tokens; and the site built and was ridden in a real browser (123 stills). `npm run verify` as one command, the whole suite and the fleet were not run.

### Not done, or not right
- In the browser it is still soft deep inside, close by a world (stills 80 and 88).
- The coarse picture still shows for a moment at each stop, before its fire comes.
- All measuring against the truth was done on one star-birth cloud (two ways into it). The rule for holding was fitted to that cloud.
- At 0.71 and 0.52 the long-look ride goes through a dark wall: the page is 53 and 60% other there. Little light makes a small difference a large share, but I did not look further.
- "No cut on the way in" stands at 1.60 with 1.6 allowed, as it did before: that is the law of the look, which I did not touch.
- The films in `now/` and the pictures `going-in-without-a-stop.png`, `browser-today.jpg`, `browser-through-a-dark-cloud.jpg`, `browser-round-you.png` and `dark-*.png` are from the last report, not this code.
- Guest lamps (a dead sun's light) are still not joined.

### Tools
New in `Temp/nebula-near/`: `row.cjs` (the page against the truth, stop by stop), `row-sheet.cjs` (the row as a picture), `old.cjs` (when a picture is too old), `threads.cjs` and `fire.cjs` (where the fine edges are, and what they cost), `laying.c` with `build-laying.sh` (the kernel).
