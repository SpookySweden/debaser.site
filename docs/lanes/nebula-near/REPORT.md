# A cloud in three ways: report
All three ways stand on the page, behind two switches that are **off** (`MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts`: `near` and `inside`). With them off the page is as it was, to the last dot.

**The brief does not hold in full yet, so the last commit does not say READY.** Open: the speed on the laptop, two places where the picture still jumps or folds, and some of the bench's own faults (all below).

## The test for ROUND YOU
What was asked: after a move of a tenth of the cloud, light 3 cells out of place in the middling line and 8 for one line in ten.

| Way | Out of place | Time | |
|---|---|---|---|
| Three kept shells | 30 (52) | | no |
| Near shell made anew without end | walls and threads 5.9 (15) | 318 ms a shell on the rented computer, about 100 allowed | **no, on both** |
| Near gas looked at anew in each picture, one kept sky behind it | all light 2.6 (7.1) | see "What it costs" | **yes, built** |

How it is built (`air.ts`):
- The helper makes one lit block of the **whole** cloud, some 2 s of work on the rented computer. It holds from wherever one looks, so it is not made anew as one moves, only as the cloud ages.
- A kept sky leaves out a ball of gas round the place it was made from. The page fills just that ball from the block, from where one is now. So no gas is missing, and none is there twice.
- One kept sky behind the ball is enough. That is why it is one and not two.
- Grains and wisps ask the same block for their light, and fade in and out one by one.
- Skies round you are laid softly between their dots, so the squares are gone.

## Pictures (`docs/lanes/nebula-near/now/`)
- `browser-round-you.png`: a real browser, on mock data, inside a cloud. No page errors. The sky was open 7 s after arriving, with 439 grains and wisps.
- `page-slow-stopped-and-turned.mp4` (44 s): in, stopped, turned all the way round, out. `page-in-and-out.mp4` (26 s): another cloud. The sky never opens in it, because the stay is too short for a helper at the laptop's pace: one sees the soft rough sky.
- `round-you-truth-and-page.png`: left the truth, right what the page makes of it, three places; every second row after a move of a tenth.
- `three-rows.png`: bench, engine and kept pictures, one above the other. `engine-in-and-out.mp4`: ten seconds by the engine's law. Both are from before the block.
- `others.png`: other clouds and ages. `browser-fold-to-mend.png`: a fault, see below.

## Checks
`node Temp/check-omega-nebula-near.cjs`, 12 lines, all hold; ten planted faults were each seen red.

| Asked | Found |
|---|---|
| 1. Afar the same | 18 of 18 pictures dot for dot; 15 of 15 against the old code |
| 2. Full | longest empty gap 0.01 (0.1 allowed) |
| 3. Moves as a body | before you 1.7 (6.8). Round you, after a move of a tenth: 5.8% other than the truth; kept whole it was 11.6% |
| 4. No cut | the law: 1.54 times (1.6 allowed). **The page: not held, nor today.** Same flight, jumps by the feedback's measure: 18 today, 10 now; the largest 18,390 cells today, 14,096 now |
| 5. Suns out | all out: black, and no grains. One out: only its own light goes |
| 6. What must stay | see below |

With **both switches on** the clouds' big check (`check-omega-nebula-live`) is all green: the bare place is gone, and the count of the 11-cell row is mended. In `check-omega-nebulae`, with the law forced on:
- `near`: "the smoke before you is whole" is red at 8 and 9 in 100 loose dots, 6 allowed. The feedback allows 10; I left the limit alone, for the check looks at the clouds with the switch off.
- `inside`: the flight-in claim is red, 63 where 12 are allowed. Near gas counts there, so passing a wall changes much at once. That claim has to change if `inside` goes on.

`npm run verify` passes. Of the 137 checks the change could touch I ran the 26 that deal with clouds or their sky, before the block was built; two that time themselves were red, and just as red on untouched `main`. After it I ran the clouds' four again: green. The rest were not run.

## What it costs
The page, on the rented computer (**no verdict**), an hour a cycle, inside an open sky:

| Window | today, middle picture | new | one in twenty | slowest |
|---|---|---|---|---|
| 384 x 216 | 9.2 ms | 11.4 | 13.6 | 25 |
| 600 x 323 | 11.7 ms | 17.4 | 24.4 | 55 |

- **In the large window that is over the bar (14, 18 and 35 ms) on this computer; so is one in twenty of today's page on the way in and out.** Whether the laptop holds it has to be seen there.
- An earlier version of this report said "0.2 to 0.8 ms slower". That was wrong: the cloud had died before I measured.
- 480 x 258 was not measured.
- At a cycle of ten minutes a cloud lives about a minute, and mostly dies before its block is ready. One then sees the soft kept sky.

To be run at home, laptop alone, about seven minutes:
`node Temp/NEBULAE/laptop.cjs -- ../nebula-near/speed.cjs which=1 cycle=60 say=1`

## The torn sliver: two causes
- **The other lane's cure** (merged) takes a picture that lies ready from the right side. On the flight I measured none lay ready: the sliver was still up in 462 pictures.
- **Mine** (with `near`) covers that: the wrong picture goes at once, and one from the right side is asked for even in a roll. None left, with a helper three times slower too; but then no cloud is seen till the sky round you comes.

## What isn't right
- **A fold with black holes** near a cloud's edge (`browser-fold-to-mend.png`), where a sky made elsewhere is stretched too far. My films show similar flat shapes with the switches off too; I have not proved it is the same thing.
- **Single slow pictures** of 25 to 62 ms, some as the sky opens. The sums are warmed up beforehand, which did not take them all away.
- Near walls inside are mist without a face. The dust wall that wipes past and the clearing without a sharp skin are as on the bench.
- The haze is a little more violet than the truth where red gas and a blue sun meet.
- On a quick way in, a picture made from 1.7 sizes off can show a little before the cloud takes 4.5 in 100 of the sky.
- `inside` begins at 50 in 100 of the sky, not 42: in the last hundredth before its edge a cloud jumps from 43 to 50, and what began there came as a cut.
- The slow first picture of a sky round you in today's `lay` is not mended; I did not run the hitch tool.

A dark cloud, a dying sun's shell and a blast stay as they are. The dark cloud was black because my still lacked its galaxy's faint light; with it, the law hardly changes it from outside.
