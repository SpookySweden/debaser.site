# NEBULAE 3, landing: what was joined, what was mended, what is still to be judged

Branch `claude/nebulae-3-landing`, cut from abc4de7a. **Not on `main`: Luke sees it first.**

## To look at
- `film-in-round-and-out.mp4` (37 s): from outside, into the cloud, round inside it, and out again past the galaxy's black hole.
- `1-outside.png`, `2-coming-in.png`, `3-inside.png`, `4-turned-inside.png`.
- `outside-natural-gases-heat.jpg`, `inside-natural-gases-heat.jpg`: the same view in NATURAL, GASES and HEAT, from the top down.

**GASES** does what it is for: hydrogen gold, sulphur red along the skin, oxygen teal where the light is hardest (a dead sun's shell is all teal). **HEAT** shows the
dust itself, deep red, pale by the hot suns, and what NATURAL hides behind dust shines through. Inside a cloud both are dim, as NATURAL is, by the lane's own rule (a veil you see out through).

## The join
`main` was joined eight times as it moved, the last two by the finishing session (67042401: BODY EDITOR B6 2, LAWS CHECK 2; 85ac7cd1: WEIGHT, SECOND SUNS 2, the giants). `main` has moved again since, and joins without a conflict; that join is not tested. Both sides are kept. Two things a merge does not see were found by the type check and by the checks:
a name the clouds use from `faraway.ts` was gone, and `check-omega-lanes` runs a cut-out function that now needs `laidOn`. One commit on this branch, 9301bc1b, went up with
conflict marks left in `draw-bodies.ts`; the next, 4e5c09c1, puts it right.

The join with BODY EDITOR hid a third thing: BODY EDITOR's rule that the picture asks `gone(sb, k)` and never `how === GONE`. The clouds still asked the old way (the last row of the table below).
In WEIGHT, a map with no light in it, no cloud is drawn, as `main` lights no gas there.

## Mended here (each has a claim, and a planted fault that turns it red)
| What was wrong | What you would have seen |
|---|---|
| A dead sun's shell blackened single cells of a cloud behind it | black specks, about 600 in one GASES picture |
| In the first picture after a quick turn slowed, two dot patterns met darker half on darker half | a blink of 4% of the light |
| The flat picture from outside was passed before the sky round you had taken over | a quarter second of black specks as you arrive |
| A cloud behind you for 20 s was looked at again for every picture, for good | nothing; a processor core kept busy |
| A first look at one cloud wrote over another that was half made (review) | wrong shadows, others on every machine |
| One cloud before another could go under the page's colour (review); so could a cloud's own faint inks in HEAT | dark dots, on tinted themes |
| Paused, or with motion off, between two ages: no new picture asked for as you moved (review) | a cloud a little out of place |
| The galaxy left in mid-flight: the helper never let go (review) | nothing; memory kept |
| A sun you are editing counted as gone to its cloud (the join with BODY EDITOR) | its cloud goes dark while the sun still shines |

## Turning and rolling inside (DOT SIZE 4, 5 and 6 on 2400 x 1290; `Temp/NEBULAE/landing.cjs`)
- Flicker: at the worst 0.03% of the cells in any picture, at five turning speeds, up and down, rolling out and in. Black specks in the clouds: 0 or 1.
- A new picture of a cloud arriving changes a patch of the screen no more than the turn itself does.
- PAUSED: 0 cells of the clouds change in five seconds at each size (running: about a third do).
- **Still there:** flying in at full speed, 6 or 7 pictures (a tenth of a second) have some bare specks, 0.3 to 0.4% of the cells, as the outside picture gives way. It was 15 pictures and about five times as many.

## Flying out of a heart (`FEEDBACK.md`)
On this machine, 150 pictures while leaving, old clouds against new, ms, middle / slowest one in twenty (`Temp/NEBULAE/leave.cjs`; `on=0` is the old):

| | DOT SIZE 5 | DOT SIZE 4 |
|---|---|---|
| leaving, old clouds | 1.61 / 3.62 | 1.67 / 4.29 |
| leaving, new clouds and the shells | 1.30 / 2.24 | 1.51 / 2.52 |
| arrived, old | 0 / 0.01 | 0 / 0.01 |
| arrived, new | 0.33 / 0.50 | 0.41 / 0.64 |

(The new row adds up two parts timed apart, so its slow figure is the most it can be.) So the slow pictures cost about 40% less, the middle ones 10 to 20% less, and once arrived the new clouds cost a third of a
millisecond where the old cost none. **The aim, the arrived figure, is not reached.** The new clouds are already held and moved while you fly (0.5 ms); what is left is the shells of
20 to 40 dead suns, 2 to 10 cells each, still drawn by the old gas code. Two ways of making that cheaper (laying only the rows that hold gas; laying the few shells afresh and not shifting the
screen) were built, timed, were no quicker, and were taken out again. The claim asked for is in: out of a cloud and into one, no picture changes more than the camera's own move makes it, by more than 6.5% of the light.

## For the coordinator: views to time on Luke's laptop, alone, against `main`
`Temp/NEBULAE/speed.cjs --places galaxy,beside,within,turn,fly,world` through `laptop.cjs`, at DOT SIZE 5 and 4 (`--size 480x258`, `600x322`):
1. **turn**: turning inside a cloud, quick and then slowing (the mended blink is there).
2. **fly**: from star to star into a cloud (the quicker hand-over).
3. **within**, in NATURAL and then GASES and HEAT, at a cloud with a dead sun's shell before it (the shell is laid more carefully now).
4. **Leaving the heart**: TO THE HEART, WIDE three times (`Temp/NEBULAE/leave.cjs`, and as in `FEEDBACK.md`).
5. **galaxy**: the whole galaxy, left alone for a minute with clouds behind you (the helper should now rest).

## Only at home
- Speed: `check-starfieldplus-grand` (its 17 ms, see the proof); the other checks that time themselves are green here, but a cloud machine is not the laptop; the laptop timings above (`laptop.cjs` sends from SERVER).
- Held by another lane: `check-starfieldplus-portrait` (outside this branch's list, not run).
- Windows: no Windows browser was driven.

## Left as it is
- One for Luke's eye: in `5-in-the-browser.png` (the built site, another galaxy) the cloud's lower lump ends in rather straight edges. That is how the lane makes that cloud, not the join; nothing was changed.
- Fly out of a cloud with your back to it and never look round: it stays in the sky round you, a little extra work for the helper; the picture is right (last review, not a must-fix).

## What was asked, point by point
There is no brief for the landing itself on any branch, only `FEEDBACK.md` and what the sessions were told.

| Asked (`FEEDBACK.md`) | Now |
|---|---|
| 1. A cloud needs no fresh picture for every frame of a flight: held and moved, settling without a blink | Done |
| 2. The cost on the way out, old against new in one run; the aim is the arrived figure | Measured, above. Cheaper, but **the aim is not reached** (the dead suns' shells) |
| 3. A claim, seen red first: nothing jumps, blinks or changes shape beyond the camera's own move | Done: `check-omega-nebula-live`, "a flight out of a cloud and one into it" |

## The proof
On 41890ac7 (no code of the site has changed since: only one check, the laws' list and this report), Linux, Node 24, by the finishing session:
- `npm run verify` (lint, tokens, types, build): passed.
- Every check `checks:changed` picks: green but two, and both are red on `main` alone (85ac7cd1) as well:
  - `check-floating-player`, word for word the same ("plays on out of sight instead of floating");
  - `check-starfieldplus-grand`, its one speed claim, a frame under 17 ms (slowest of five here 23.7, on `main` 24.7, one after the other): this machine is slow. It passed here at 7fc379ca. To be judged at home.
- `check-omega-seeing` was red in that run and is mended: 92 claims and 53 plants. The picture was right, the claim was not: it held that a pulling hand's rings overwrite whatever they cross, and since "never darker"
  NATURAL leaves out the three grey dots `main` prints on a bright sun. The claim now allows just that, and is still red for a ring in the wrong place. WEIGHT's own rings are `main`'s, cell for cell.
- `check-omega-laws` (not picked), all 726 cells: **no new red**. Two that are red on `main` hold here, `0.72/burning/gulf/still` and `0.45/young/gulf/still` (the gas round the great hole moving while paused; most likely because the old gas is no longer
  drawn), so they are out of `known.cjs`, as it asks. For `claude/one-world-clock`: the rest of that line is still yours.
- `check-omega-auto-near` and `check-omega-purse` (not picked): green.
- The lane's planted faults: **33 of 33 red** (one is new: the edited sun), at 7fc379ca; the clouds' own code is the same since. `check-omega-never-darker --plants 5,6,7`, the lane's three: caught. Its plant 0 is missed, on plain `main` too.

Before that, on 98256e1a, by the landing session (not run again):
- STARFIELDPLUS against `main`: 540 pictures in 6 scenes, the same cell for cell.
- A real browser (Chromium, Linux, the built site on mock data): into a spiral, its clouds there within 1.5 s from a thread of their own, a great cloud found, no page errors. `drive-omega-nebulae` first
  went into the wrong galaxy: since SMOOTH ROLLS 2 the web's camera follows the wheel more slowly, and the drive rolled on before it was there. It now goes in by a click, as a visitor does, and says which galaxy it is in.
- A fresh review by a helper that had not seen the reasoning: 2 must-fix faults, both mended; two more looks at the mends: none left. The finishing session's own mends (the edited sun, the helper's words, no clouds in WEIGHT) had no review.
- The film and the pictures were made at fdc4bb64, before the last five joins with `main`. What the clouds look like has not been changed since.

**A trap, now out of the lane's way:** Node 22's optimiser can get `kind === 'spiral'` wrong when the word came by message, and `check-omega-nebula-live` stopped with "ragged is not a function" (`cyclical/field.ts`).
Node 24 and Chromium are right. The helper now asks with its own words for the kinds (`helper.ts`, `ownWord`), and the check is green on Node 22 too. `check-starfieldplus-descent` is still red on Node 22,
on `main` as well, and green on Node 24: use Node 24, as the fleet does.
