# DOTS AND GLOW: each galaxy as misty as its own gas and dust make it

**`GLOW.on` is OFF** (`app/lib/backdrops/cyclical/glow.ts`). Look at `DOTS-AND-GLOW.png` beside `GOAL.png`, then `dots-and-glow-film.mp4` (25 s). Both come straight out of the engine.

## What isn't right
1. **The film's last part is four windows, not one picture.** OMEGA draws one galaxy at a time in full; its neighbours are the map's small ovals, and the map isn't in this lane. So the film rolls out of one to its neighbours,
   then shows that one and three neighbours at the same moment, side by side: glow 17, 91, 28 and 91 in 100.
2. **In the largest window the light isn't quite the same.** Within a tenth at 384 x 216, but at 600 x 323 a spiral of few dots is up to 16 in 100 darker than at half glow, a dwarf 21: there are too few suns for so many cells.
   A very young, rich spiral with its glow taken away by hand is 21 too dark even in the small window. By the law that hardly happens: it has its glow within minutes.
3. **The faint outermost arms get no dots.** The gas draws arms farther out than the galaxy's grains go. As the glow leaves, those arms go dark instead of turning into suns.
4. **Where an arm starts close in, its dots still touch** and look like a white band (the torn galaxy at the foot of the sheet). Dots now spread out before they crowd, which cured most of it.
5. **The arms of dotted dwarfs are not in clumps, as they are on `GOAL.png`:** the bench strewed its own suns, here they are the dwarf's own grains, and those lie evenly.
6. **"Ragged and rich" is only rich.** HEARTH has no ragged maps for young galaxies, so a newborn spiral has clean arms.
7. **The map and the hover don't ask the law yet**, so a dotted galaxy's oval on the map looks as before. A galaxy from a saved scene whose place is gone has no glow of its own: it looks as HEARTH had it.
8. **When a cycle's meetings come to be known while one looks**, the glow glides to its right value in at most some ten seconds.

## What you see
A galaxy that has used up or lost its gas is single suns with black between them; a rich one is all of HEARTH; every step between, by its own life. In the film one spiral lights with 30 in 100 glow, is at 94 a few minutes later,
and ends as suns alone. Of two spirals of one age, the one that met a neighbour has 17 in 100 and the one that met nobody 87.

## The cost (hour one)
**What the glow adds to a picture, in 100 of it** (one engine, the same picture with and without, 600 times in turns: `node Temp/glow/paired.cjs`):

| window | nearly all dots | half glow |
|---|---|---|
| 384 x 216 | 0.3 | 1.1 |
| 480 x 258 | 1.8 | 2.1 |
| 600 x 323 | 1.4 | 2.3 |

- **The bar is a twentieth: it holds, and no dots had to go** (up to 9,500; fewer where the galaxy is small on the screen).
- **Whole flights, old and new beside each other** (`cost.cjs` in node, `cost-browser.cjs` in Chromium) are too rough to judge a twentieth: the old code beside ITSELF differs by up to 14 in 100. Rolling, the middle picture is
  1 to 2 in 100 over in Chromium. At rest at 600 x 323 it read 20 over, where the old beside itself read 12.
- **Over 16.7 ms** in Chromium: one picture of 300 on both sides at 600 x 323 (the old's longest 16.9, the new's 25.0), none in the other two windows. `Temp/hearth/browser.cjs --glow 0.1`: none.
- `main` has no HEARTH yet, so all of this is against `71b1833a`, the branch this one started from.
- **For the gaming PC, about a minute:** `node Temp/glow/paired.cjs`

## Proofs: `node Temp/check-omega-glow.cjs` (about half a minute), and `--plants` (ten faults, each seen red)
| | Result |
|---|---|
| 1. Off, as before | 24 pictures, cell for cell, in NATURAL, GASES and WHAT IS LEFT, against 71b1833a with HEARTH on |
| 2. The same light at glow 0.1, 0.5, 0.9 | two spirals and a dwarf at 384 x 216: at most 5 in 100 off their mean |
| 3. Nothing jumps | 9,000 pictures of one life, some ten times too fast: the greatest leap 9.8 in 100 (10 allowed) |
| 4. The law | a newborn has no dust; 128 galaxies round one leave it 20 in 100; of 60 unequal pairs the lighter always loses more, and a torn spiral is dotted sooner; the passes are the ones the map flies |
| 5. The shares | below |
| 6. The same for everybody | 384 readings: at LOW and HIGH, going back in time, with the browser's own sums a hair off |

**The shares, in 100 (dotted / between / full), cycles 456 and 460:** all 39/46/16 and 36/48/16, spirals 30/39/31 and 26/42/32, dwarfs 30/70/0 and 28/72/0, giants 100/0/0. The bench's own numbers, to one in 100
(`node Temp/glow/law.cjs`; the check counts fewer galaxies, to be quick).

**3 found real faults.** At first dots leapt by up to 28 in 100: with each new dress, and as the glow changed. Now the glow moves on in every picture and a dot goes over to its next dress in four.

**The film, picture by picture** (`node Temp/glow/pops.cjs`): in the life, 64 dots of 82,944 change by over a tenth in the middle picture, 43 with the glow off; the worst picture 625 against 489. That one I looked at: it is the
heart's jet and a dying sun's cloud, which were there before. The rest is the hurry: a film picture is some four seconds of the hour. While rolling, every dot moves, so a count says little there.

**HEARTH's own checks:** both green with the glow off. In and out with glow 0.1: at most 4.1 in 100 a roll (5 allowed).

**All nine ways of seeing** looked at once, on an old spiral and a grown one: the gas's ways go by the gas left, HEAT's dust by the dust; dots only in NATURAL and WHAT IS LEFT. On the page's lighter ground too.

OLDER_CHECKS

## Where I left the brief
| Brief | Now | Why |
|---|---|---|
| The brightest grains that show from far | the first 700 so; after them a quarter from the heart, 22 in 100 from between the arms, the rest on them, spread before they crowd | by brightness alone two in three lie on the arms: white bands, and nothing where the old suns' glow had been |
| Brighter and fewer steps | and each galaxy's dots share the light its own glow has lost | by one fixed brightness a rich spiral lost 42 in 100 of its light |
| A new dress each fiftieth | young suns by a hundredth | with the glow falling at once a birth leapt by just over a tenth |
| The cold gas by `gas` | by 1.6 times it, at most all | as the bench that drew `GOAL.png` has it |
| The heart keeps a third | 35 in 100 | the same |

## For the coordinator
- The switch: `GLOW.on` in `cyclical/glow.ts`. Nothing shows unless `HEARTH.on` is on as well.
- Again: `node Temp/glow/show.cjs <folder>` (a minute). Which file does what: `docs/omega-files.md`, "How misty it is".
- New in shared files: `allMeetings` (`sim.ts`), `passOf` (`pair-map.ts`), `countAround` (`surroundings.ts`), `mistAt` (`dive.ts`).
- While one is at a galaxy the crowd round it is counted anew 400 times a cycle, some 2 ms each time here.
