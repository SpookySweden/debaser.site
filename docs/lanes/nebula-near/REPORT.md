# Report 7, sharp while one moves (under way)
Everything stands behind switches that are **off**, as before; the compiled look has one more for today's page (`LOOKS.today` in `app/lib/backdrops/starfieldplus/nebula/looking.ts`), off too. The law of the look is not touched.

## What isn't right yet
- **Only point 1 of the round is done.** The pictures on the page are still soft while one moves: nothing there uses the time won yet.
- That a page with all switches off is `main`'s cell for cell: shown on 15 single pictures of clouds, not yet on whole rides with this code.
- A dying sun's shell and a blast's sheet are not in the kernel; the plain code looks at those, as ever.
- **It is not the same to the last digit.** It reckons in numbers half as long. Line by line one in a hundred is other by at most 0.13%; in whole pictures at most 6 dots in 10,000 are other by more than 3 of 255.

## 1. The compiled look for the helper
`looking.ts` with `looking-kernel.ts`, made from `Temp/nebula-near/looking.c` by `build-looking.sh`: four lines of sight at a time, each at its own step. No number of the law is written there: they are told with every batch.

**The proof** (`Temp/check-omega-nebula-looking.cjs`, 7 lines green, 17 planted faults, each seen red, five of them in the kernel's own text):
- the same text built with whole-length numbers is the plain code's to the sixth digit, on 6,656 lines through thirteen scenes: from afar, at the rim, within, dark clouds, a guest beside a sun of its own, several suns with one out, a knot of an air;
- then what ships, with numbers half as long, beside it.
- It caught a real fault: in the heart of a thick wall a power of e ran out of its range and the light on the dust came out below nothing.

**The times,** on this session's rented computer, both in turns, nothing beside them, in ms (kernel / plain):

| A picture | Cloud 0, from 1.57 to 0.27 | Clouds 1 to 3 | Times as quick |
|---|---|---|---|
| Quick, 100 x 54 dots, three depths | 25 to 60 / 67 to 198 | 19 to 42 / 48 to 157 | 2.5 to 3.8 |
| **Fine, 200 x 108, three depths** | **94 to 243 / 288 to 911** | 67 to 169 / 203 to 712 | **2.9 to 4.4** |
| Its fine fire, 1,811 patches of 3 x 3 | 301 to 387 / 1,330 to 1,455 | 291 / 1,368 | 4 to 4.7 |
| A sky all round, 54 tiles of 28 x 28 | 162 to 241 / 689 to 995 | 155 to 203 / 842 to 945 | 4.1 to 5.4 |
| An air, 64 knots a side | 163 / 460 | 140 / 380 | 2.6 to 2.9 |
| **Today's page:** one cloud from outside, 240 x 240 | 140 / 430 | 84 / 220 | 2.5 to 3.1 |

- **Wanted was a fine picture in a quarter of a second: it is there,** 243 ms at the dearest stop. That is this computer; by the old measurements a laptop is about a fifth quicker. I have no laptop here to time it on.
- For today's page: `LOOKS.today` on. It is off because its dots are then not `main`'s to the last cell.
- Again: `node Temp/nebula-near/look-times.cjs` (scenes first: `scenes-at.cjs <0-3> 1.6,1.0,0.6,0.42,0.3 r7-<0-3>`).

---

# A cloud in three ways: report 6, black space and glowing walls
Everything stands behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts`. Switch `near` and `inside` on together. `main` of about 01:42Z is joined; **switched off, all 3,181 pictures of three rides are that `main`'s, cell for cell.**

**Where it stands:** the fog is gone. Inside is black space with stars in it, walls that light goes through and that fray, and in the films no picture without the cloud. **What isn't right: while one moves, the walls are soft, most of all on the way into the first cloud; and from stop to stop the picture goes from soft to sharp and back.** The look itself (`round6/end-cloud-0.jpg` to `-3.jpg`) is much finer than what the page has time to show. I would show the owner the look, and the film only with that said.

## What isn't right, first
1. **Soft while moving.** In the first cloud the page has 44% of the truth's edges in the middle of the film (blocks of 4 cells). A fine picture costs the helper 0.7 to 0.9 s, the film turns the wheel every 0.9 s, so mostly a quick one stands.
2. **Two claims of `check-omega-nebula-near` are red**, both on the first cloud. I left their limits alone.
   - Fine threads after four seconds of looking: 38% at 1.26 and 32% at 0.96 of its size (50 wanted; the other four stops have 65 to 91%).
   - "No fog", with a helper half as quick as a laptop's: 50% (55 wanted), and the last two stills have 30 and 15%.
3. **One picture in twenty is over the bar**, most on the way out (+3.1 ms, 0.5 allowed). See the times.
4. **The greatest change from one picture to the next** is over today's page in the first cloud (21.8 against 17.6 of 255, at 7.23 s, where one comes out of the dust lump) and just over it in cloud 1 (13.2 against 12.4). In clouds 2 and 3 it is under.
5. A ragged edge of dots for one or two pictures as one rolls out (first film, 12.03 s, right and below).
6. In truths clouds 1 and 2 are brighter than today's page at 0.6 (brightest fifth 79 and 108, today 34 and 54), and cloud 2 at the other stops by 4 to 19.

## What was asked, and what became of it
| | What I did |
|---|---|
| **A tenth of the gas** | Built. |
| **Quick coarse walls** | As the wheel turns, the first thing asked for is a quick picture of where it will stop, then one of half way, then of the next stop, and at rest of the way back. Three depths, dots of 6 cells (9 in a roll) that run into each other. All other long work now gives way to it. |
| **The drawn-out fold** | It was a picture made for the next stop in: from farther back its frame was too narrow, and beyond its edge there was nothing. One that ends on the screen counts as worn, and the soft look fills what is bare, evenly. |
| **NEBULA FOLDS** | Chosen at 01:14Z and built with both corrections. **The rim** goes by how thick its own wall is: the dark lump stands. **The eye** sets itself by how bright it is round that place (three to one at the most): the first cloud by its star has 101, today's page 105. |
| **Straight cuts, like broken glass** | A line's step changed its length from one line to the next. Mended. |
| **Stars in the black** | The band, the suns and the other clouds stand in it, in all four films. |
| **The wall of dust before the star** | It has folds of its own, lighter toward the suns, and thin places with stars in them. It is still very dark. |
| **The stutter at 0.43 on the way out** | Not looked at by itself. The slowest single pictures out there were 50 ms (today 20). |
| **Left over from round 5** | The way in at 480 x 258 and the memory ride: not done. |

One more change: the sky round you is no longer opened (`OPENED` in `live.ts`). The page looked through the near gas itself; that was made for haze, and with threads it was no nearer to the truth than the kept sky (22% other against 20%).

## The numbers
Each picture from the cloud's edge inwards, against the truth from the same place. "Coarse" is how much of the truth's roughness stands, in blocks of 8 cells.

| Cloud | Coarse, the middle | The poorest | Under half | Greatest change / today's page |
|---|---|---|---|---|
| 0 | 69% | 38% | 6 of 77 | 21.8 / 17.6 |
| 1 | 67% | 44% | 1 of 72 | 13.2 / 12.4 |
| 2 | 121% | 60% | 0 of 103 | 15.6 / 16.6 |
| 3 | 117% | 71% | 0 of 98 | 12.1 / 19.2 |

In blocks of 4 cells it is harder: 56 of the 77 in cloud 0 and 28 of the 72 in cloud 1 have under half. Over 100% is the page's own dots, which the truth has not. Truth beside every fifth picture of the film. **A line for every picture:** `round6/film-cloud-0.txt` and `film-cloud-3.txt` (`dark`: the darkest fifth; `gave`: how much changed).

## The times
600 x 323, today's page and the new one in turns on this session's rented computer, six pairs, nothing beside them. In ms: middle / one in twenty over / slowest.

| | Today | New | Against the bar (middle +1.5, one in twenty +0.5) |
|---|---|---|---|
| The way in | 10.3 / 13.0 / 50 | 10.1 / 14.0 / 47 | -0.2 / **+1.0, over** |
| The way out | 10.5 / 14.3 / 20 | 9.8 / 17.4 / 50 | -0.7 / **+3.1, over** |
| At rest | 10.2 / 13.3 / 61 | 9.8 / 14.1 / 42 | -0.4 / **+0.8, over** |

- What is dear on the way out is two pictures giving way to each other with the soft look at their rim. Making every other row of that look won about half a millisecond.
- **The next step I would take:** a compiled look for the helper (as the laying has). Quick and fine pictures both wait for it. The new law makes each dot some 6% dearer.
- At home: `node Temp/nebula-near/where.cjs names=today,new size=600x323,480x258 rides=6`

## Checks
- Green on the last code: `check-omega-nebula-folds` (new: 8 lines, 8 planted faults, each seen red), `-four`, `-laying`, `-sheets`, `-nebulae`, `-cloud-road`, `-dead-lamp`; types; lint without errors.
- Red: the two claims above. In `-near` I changed one claim on purpose: the sky round you is now held to be kept whole (20% other, 25 allowed), for it is no longer opened.
- `check-omega-nebula-live` did not come to its end in 400 s here, on a commit half way, with other runs beside it. Up to there one claim was red: the page's own hand works in slices of up to 18 ms (12 allowed). I didn't find out whether that is this computer or the code, and did not run it again.
- Not run: `npm run verify` as one command, the whole suite, the planted faults of `-near`, and the built page in a real browser.

## The films
- **`round6/film-cloud-0.mp4`** (5.8 MB): today left, new right, the same flight as round 5's. **It is the one film in the branch.** That of cloud 3 (5.3 MB) was handed over in the session.
- I went through the last films as sheets in the order of motion, every tenth picture, clouds 0 and 3 from the versions before at every fourth in parts, and the five greatest changes of the first film in full size. **Not every picture one by one, as you had asked.**
- Again: `node Temp/nebula-near/film-told.cjs all as=<name> galaxy=0` (galaxy 1 to 3: `turns=29`).

## Tools
New in `Temp/nebula-near/`: `film-told.cjs` (a film told picture by picture against the truth), `folds.cjs` and `folds-sheet.cjs`, `patch.cjs` (a patch of a truth in seconds, with any number of the law changed), `scenes-at.cjs`, `places.json`.

---

# Report 5, the look on four clouds
Everything stands behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts`. Switch `near` and `inside` on together. `main` of 4dcc6bc75 is joined; **switched off, all 3,181 pictures of three rides are that `main`'s, cell for cell.**

**Where it stands:** the six points of round 5 and the stutter (point 7) are mended or explained, each held against the truth on all four clouds. From afar the page is now nearly the truth. **It is not ready for the owner:** the round 6 verdict is right about the fog between stops. Of round 6 only the haze sheet is done.

## Round 6 so far
### The haze: please choose
`round6/haze-cloud-0.jpg` to `-3.jpg`, truths only; numbers in `haze-numbers.txt` (the darkest fifth of the picture, fine edges). Each fifth's light, by the star, clouds 0 to 3; today's page has 9, 6, 10, 6:

| Thin gas | Darkest fifth | What one sees |
|---|---|---|
| as it is | 63, 10, 26, 18 | mist everywhere |
| a third | 34, 6, 10, 6 | walls clear, a blue light at the star |
| a third, near suns alone | 34, 6, 10, 6 | nearly the same as a third |
| a tenth | 19, 6, 6, 6 | black space, a small blue light |
| none | 10, 6, 6, 6 | black space, no light round the star |
| none, folds not calmed | 23, 6, 13, 6 | fine veils in black space |

- **I would take a tenth.** Cloud 0 at its star is then still brighter than today's page; only "none" comes near it there.
- **The folds not calmed** bring fine veils back, the liveliest of all by eye, but they lighten the dark. Calming half as much could be a middle way; I didn't draw that.
- By your second number, no row has as many fine edges as today's page at most stops. Today's page counts its own torn dots and the galaxy behind, which a truth has none of. That number needs another measure.
- Cloud 0's third stop is 0.34, not 0.45: its wheel stops there.

### The fog between stops: one try, thrown away
I let the last picture stand on at three quarters until the next one came. It holds walls of another place: the swap made the biggest jump of the whole film (29 of 255 on the mean, 13 before). So keeping an old picture is no cure. What is wanted is the next one in time, or the walls themselves looked at anew, coarsely.
Points 3 and 4 of round 6 are untouched.

## The six points of round 5, and the seventh
| | Cause | Mend |
|---|---|---|
| 1. Too soft from afar | not `STAGES.begins`: a picture made ahead spent its dots on the whole screen and a rim round it, the cloud filling a third | cut to the cloud (`cutTo`): for the same time up to three times the fine edges. And the finest picture that still holds stands, whichever kind (`ownStands`) |
| 2. The dark goes grey | not softness: dust lets more red through than green, but a depth let through of all three what it does of green. The red behind it was lost | what is short of it goes with the dust it comes through |
| 3. The corner at 0.79 | a real ledge in the gas, the truth has it too; in dots three cells wide it is a box | time for the fine dots: no picture is made anew at a stop for a little wear. **At a quick stop the corner is still there.** The fine dots are now asked for at every stop within three seconds; I have no still of 0.79 with them up |
| 4. The eye round a star | the star's glow stopped dead where the haze is over half bright | it goes over the haze softly (`bloom.ts`) |
| 5. Pale specks | the grains and wisps, up to 156 of 255 brighter than what they hang before | 66 at the most |
| 6. Flat rings | half of each tone stood outright, and in wide dots a slow slope was taken for a rim | scattered; the faintest haze ends in ever fewer dots |
| 7. The stutter at 0.43 | one picture giving way to the next, all six depths, every row, with the fine dots of both | every other row there |

- **`steady` on each depth, as you asked twice: tried and dropped.** On fourteen kept pictures it brought none nearer to the truth, and took one from 19% other to 29%.
- **Why nothing holds in galaxy 1 at 0.60:** the haze begins right before the eye, so every kept picture is worn at once. The soft look belongs there (now 4% other than the truth); the specks were the grains.
- 4 to 6 are the new page's own, as far as I looked: today's page showed none of them at these stops.

## The numbers
Every stop of all four clouds, in and out: `round5/numbers.txt`; sheets: `round5/cloud-0-way-in.jpg` and so on (today, new, truth). Only where the truth's cloud stands, one ride each. Mean over all stops:

| Other than the truth | Today | Round 4 | Now |
|---|---|---|---|
| Cloud 0 | 33% | 19.5% | **16.4%** |
| Cloud 1 | 52% | 18.6% | **13.9%** |
| Cloud 2 | 41% | 16.2% | **14.7%** |
| Cloud 3 | 46% | 18.5% | **15.0%** |

| Fine edges, in 100 cells | Truth | Today | Round 4 | Now |
|---|---|---|---|---|
| Cloud 0 at 2.77 | 26.1 | 23.7 | 5.6 | **15.9** |
| Cloud 0 at 1.71 | 13.7 | 9.5 | 1.9 | **4.6** |
| Cloud 3 at 2.69 | 19.6 | 18.0 | 7.5 | **13.9** |
| Cloud 0, the way out, 1.33 | 8.2 | 4.3 | 0.7 | **2.1** |

- **Still short:** fine edges between 1.7 and 0.8 at a quick stop, a tenth to a third of the truth's. After four seconds of looking they are there: 83% at 1.64, 86% at 1.26.
- **The bench had flattered the page:** it gave a deep picture from outside for a fifth of what it costs the helper. Mended, so "now" is judged more strictly than round 4 was in its own report.

## The times
GitHub's computers, today's page and the new one in turns, eight rides each. In ms, over today's page: the middle (1.5 allowed) / one in twenty (0.5 allowed).

| | The way in | The way out | At rest |
|---|---|---|---|
| 600 x 323 | -0.2 / +0.3 | -0.5 / -0.4 | -0.9 / +0.1 |
| 480 x 258 | -0.4 / +0.5 and 0.0 / **+0.9** | -1.2 / -1.3 and -0.6 / -0.5 | -0.8 / -0.5 |
| 384 x 216 | -0.2 / +0.2 | -0.4 / -0.1 | -0.3 / -0.2 |

- **Over the bar: the way in at 480 x 258.** Two runs of the last code gave +0.49 and +0.88; the four before it +0.28 to +0.74. It is not safely under. The dear ones are before the cloud, from 3 to 1 of its sizes, where today's page draws little.
- The times at rest are from one commit earlier; the last one changes only how a roll is laid.
- **The stutter:** the slowest picture rolling out from 0.36 to 0.5, the middle of eight rides, two runs: today 11.2 and 8.9, new 11.4 and 8.5. None over 13. The owner's window has to say whether it is gone there.
- **At home:** `node Temp/nebula-near/where.cjs names=today,new size=600x323,480x258 rides=8` and `node Temp/nebula-near/out-at.cjs rides=8 names=today,new`

**Fewer rows at rest:** a third of them a picture. Beside every row over five seconds, three clouds: combing up by 0.1 to 2 in 100, flicker less by 4 to 11. In one still of each of two clouds I could see no difference. I did not watch it as a film.

## Memory: not proved
- **Done:** once every cloud is more than 12 of its sizes off, the airs, the pictures made ahead and the kernels are let go, and after 12 seconds the helper is asked nothing. In the bench it falls silent after about 20 seconds.
- **In a real browser I can't show it.** The memory ride never went far out: what it called "far out" was 0.2 to 0.6 of the cloud's size, and "the map" about 2 to 7. **So that part of the last report was wrong as well.** My mend of the ride did not make it roll out either. In the cloud the new page holds some 15 to 30 MB more in heap and arrays than `main`; the whole process swings too much to say.

## Checks
- On the last look, before the final join: types, lint, tokens, `check-omega-nebula-near`, `-live`, `-laying`, `-sheets`, `-nebulae`, `-cloud-road`, `-dead-lamp` and the new `-nebula-four`, all green. `-rolls` was green some commits earlier.
- After the join and the last change to the laying: types, `-near`, `-laying` and `-four` once more, green.
- **`check-omega-nebula-four`** (new): the faults of round 5, eight planted faults, each seen red.
- Changed on purpose: `-near` compares the three depths with the one picture by blocks of 6 cells, not 3 (3.3% apart, 4 allowed; by 3 it was 4.7), for scattered tones differ cell by cell. `-laying` allows every other row while one picture gives way, and for finer dots.
- Not run: `npm run verify` as one command, the whole suite, the planted faults of `-near`, and the built page in a browser for its look.
- Commits 5.2 and 5.3 do not pass the types by themselves (two lines came with 5.4).

## Films
The two films are taken out of the branch's tree; they are still in its history (04f7eb78a, `round5/`), so take the branch as one commit. They show the page as judged, with the haze and the fog. Again: `node Temp/nebula-near/owner-film.cjs <out.mp4> galaxy=0 every=54 from=2.9 turns=38 rest=3` (galaxy 3: `turns=29`).

## Tools
New in `Temp/nebula-near/`: `four.cjs` (four clouds, both ways, against the truth), `haze.cjs`, `look-at.cjs` and `held.cjs` (one stop by itself, and what the page holds there), `out-at.cjs`, `rest-rows.cjs`, `owner-film.cjs`.

---

# Report 4, the dearest twentieth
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
