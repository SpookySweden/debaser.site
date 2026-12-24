# SECOND SUNS, sixth session: the evening sky, fast enough (2026-12-23)
Branch `claude/second-suns-6`, cut from b4df3223, `main` merged as of 0a4423b8. The switches stand as in part 5.

**The look is kept, and an evening's picture now costs 2 to 14% more than `main`'s. It was 32 to 92%.** That is as visitors have it, with `READ` off. The third place is close to the bar of 15% when the view moves.

## Read this first
1. **In the first place the second sun is missing, not hidden by haze.** The ground's code is handed the red sun (3 degrees up, a seventh as bright as the white one) and drops it while `READ` is off: `globe.ts`, `const second = read && ...`.
   It is so on `main` since part 3, and `docs/STATE.md` says so. With `READ` on both suns are there. **So visitors see no evening of two suns until that line is changed.** I left it: it changes what everybody sees.
2. **With `READ` on an evening is still far too dear:** 28 to 41 ms a picture where `main` takes 7 to 17 (part 5: 32 to 50; timed a few steps before the last). That is the ground after sunset and the sea of parts 4 and 5, not the sky, and this brief did not ask for it. It needs a lane of its own before `READ` goes on.
3. **"By day `main`'s to the bit" cannot hold,** and did not in part 5: since part 4 a sun has its glow by day too, and the far haze takes it. What does hold is under "The picture".

## What a picture costs
How much more than `main`'s, the two drawn picture by picture in turns, nothing else running. Each number is the middle one of three runs (of seven in the third place), 160 pictures a run.

| Place | Size | Moving: part 5 | Moving: now | At rest: part 5 | At rest: now |
|---|---|---|---|---|---|
| EN DANKOR's second world, both suns low | 384x216 | 32% | **7%** | 37% | **2%** |
| | 480x270 | 36% | **6%** | 38% | **3%** |
| The same, many clouds | 384x216 | 40% | **9%** | 39% | **9%** |
| | 480x270 | 44% | **6%** | 50% | **5%** |
| EN RHEEN's second world, one sun, deep air | 384x216 | 51% | **14%** | 84% | **12%** |
| | 480x270 | 63% | **14%** | 92% | **9%** |

- **These swing.** Single runs in the third place gave 7 to 21% moving and 0 to 17% at rest, and this machine's own pace drifted by half in an afternoon. Part 5's numbers are from runs with all three codes in turns. In those this one, a few steps before the last,
  was at 3 to 14%, but for the third place at rest: 20% at the larger size.
- **Pictures over twice the middle one:** there are some, about one in 240 (35 of 8,320), and `main` has as many (27), mostly the same pictures: land being made ready. So the bar "no single picture" is not met to the letter, by either.
- **If the red sun is given to the sky with `READ` off** (`--both`), at 480x270: both suns low 13% moving and 3% at rest; many clouds **17%** and 10%. So on the day that line is changed, two suns behind clouds are a little over the bar when the view moves.
- **On the laptop:** `node Temp/SECOND-SUNS/laptop.cjs` builds both and times all of it. Run it three times and take the middle. `--also part5` puts part 5's sky beside them; `--read`, `--both` and `--parts` are explained at its top.

**By part, milliseconds, 480x270 at rest** (each left out in turn, so they do not add up; half a millisecond either way means nothing):

| Part 5 | Both suns low | Many clouds | One sun, deep air |
|---|---|---|---|
| All of it | 5.8 | 8.3 | 6.5 |
| The glow in the open sky | 4.8 | 4.6 | 3.1 |
| ...of that, colouring its cells, dither and all | 0.8 | 0.7 | 1.3 |
| The cells along the horizon | 0.6 | 1.5 | 1.4 |
| The glow in the clouds | 0.5 | 1.8 | 1.3 |
| The streaks | 0.2 | 0.9 | 0 |

| Now | Both suns low | Many clouds | One sun, deep air |
|---|---|---|---|
| All of it, at rest | 0.4 | 1.9 | 1.2 |
| All of it, moving | 0.8 | 1.9 | 1.7 |

No part of the new one (the net, the streaks, laying it on, the clouds, the cells at the sun and the horizon) can be told from the noise by itself.

The sea's table is made only with `READ` on, so it costs visitors nothing.

## How
- **One net for the sky, the clouds' light and the horizon** (`globe.ts`, `sunair.ts`). The glow is worked out on every third row of cells and at every twelfth cell along it, at every cell right at a sun, and read between.
- **At rest it stands,** and the finished sky with it. The suns do move, so it is made anew one picture in four; with the suns standing nothing is worked out at all.
- **It is laid on whole runs of cells at once,** and each mix of sky and glow is worked out once and then looked up. The dither is as before.
- **Not the sea's table,** which the brief proposed: its steps are nearly 4 degrees wide, and the haze's streaks come every 3 degrees, so they would be lost. The sea keeps its own.
- **One thing of `main`'s own is quicker too** (`skycover.ts`): what lies behind the sky is read by the row, not by a question for each cell. The picture is the same to the bit.

## The picture, beside part 5's
12 moments of the evening in each place, from suns well up to long set (`Temp/SECOND-SUNS/beside.cjs`):
- **At most 0.8% of the cells differ, mostly under 0.3%.** The largest step in one cell is 39 of 255: a cell of dither that falls the other way. Over nine cells together, about what an eye takes in, it is 18 at most, for one moment beside a setting sun, else 14 or less.
- **What an eye sees:** I looked at that worst moment only. At full size I see no difference. Three times enlarged, the pale wedge of light beside the setting sun is a few cells narrower.
- **From orbit and on airless worlds:** `main`'s to the bit with `READ` off; part 5's to the bit with it on.
- **The ground by day:** part 5's to the bit (with `READ` on, one cell of 89,824 is another). `main`'s it is not: about one cell in eight is another, all since part 4.

## Proof
On a fresh clone of the pushed, merged branch (c98bc8db; after it only this report, one plant's aim and the timing tool's list of parts):
- **`npm run verify`: green.** (A fresh clone needs `npx next typegen` first, or the typecheck stops on names Next makes.)
- **One build and start with `READ` on** (`Temp/switch-on.cjs`): 30 pictures drawn, no error. The packed code draws ten scenes the same as the source, to the bit (`packed.cjs`).
- **23 checks: 21 green.** `check-omega-auto-near` and `check-starfieldplus-descent` are red the same way on plain `main` (tried at a39827b9). OMEGA's laws: as listed.
- **Plants:** all of sun-air (27), dusk-sea (12), night-light (19), two-suns (19), terrain-eye and terrain-readable were seen red. Of `check-omega-second-suns` all but one: `gone-at-a-dead-sun` no longer finds its text in the code. That is so on plain `main` too, and not this lane's.
- **New claims in `check-terrain-sun-air`:** NET (the net's sky is the sky with every place worked out) and STANDS (at rest nothing is worked out again, and nothing old is shown), with six plants.

**Moved in the checks, so look at them:**
- `check-terrain-dusk-sea` DAY asked for every picture by day to be the old one to the bit. Land and sea still must be; of the sky 129 cells in 129,600 may differ (1 to 35 do).
- `check-terrain-eye`: five worlds pinned anew, the same five as in part 4. With no sun given to the air, their pins are part 5's.
- `check-terrain-sun-air`: plants 7 and 13 re-aimed, as their code moved. RED's limit is tighter (20 for 12): plant 5 passed it by a hair.

## Not proved
- Speed on the laptop. A phone. The sunset in a real browser: the built site was started and drew, but was not flown to a world.
- The whole of `checks:changed` was not run, only the checks nearest the ground, the suns and OMEGA.
- Nobody has reviewed the code but me.
