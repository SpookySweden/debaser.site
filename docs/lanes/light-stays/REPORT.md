# The light stays: report

Branch `claude/light-stays`, from `main` at 223dc7d81. One switch, `STAYS.on` in `app/lib/backdrops/starfieldplus/light-stays.ts`, **on**. Off, every picture is `main`'s, cell for cell.

## What is not right, or not known
1. **It costs 1 to 3 ms a picture more than today.** At 600 x 323 the middle picture stays under 14 ms. **One in twenty was over 18 ms in the slower runs** (young 18.3, grown 19.4, where today's took 14.1 and 15.0) and under it in the quieter ones (16.8 and 15.2). So that limit is not surely met on this rented computer.
2. **"Lit cells" still fall faster than the light does,** at the worst to 58 in 100 in one roll (today: to 15). They count every cell over 8 of 255, and the disc's last faint wash goes under that nearly at once. The light itself never falls by more than a fifth on the ten spirals and the dwarf ridden.
3. **A giant galaxy is not mended.** It has no disc; one roll still leaves 53 in 100 of its light, as today.
4. **On the real page** the count includes the page's own dark ground (5.8 of 255). With it the worst roll leaves 80 in 100, without it about 73.
5. **Close to a star the far things still draw away:** NIGHT SKY's own law, meant so, not touched. Six tenths of these suns go with it.
6. Only NATURAL has it. GASES, HEAT and the five others are as they were, so there the light still goes.
7. Not run: some 105 of the 145 sky checks this can touch (they would take hours here). No hand has tried it.

## 1. What draws the galaxy, roll by roll
`node Temp/light-stays/ride.cjs --age young|grown|old`: always the same ride, 600 x 323, with the page's own clouds. "Light" is the mean of the picture, of 255.

| Part | File | When |
|---|---|---|
| the lit disc and its heart, from outside | `hearth.ts` | whole from far; **went** between 1.0 and 0.2 radii from its nearest gas, and between 12 and 7 degrees of slant |
| today's body: some ten thousand fixed grains | `body.ts` | comes as the disc goes |
| the clouds | `nebula/live.ts` | come when a seventh of the disc is left |
| the suns one can visit, with their halos | `draw-systems.ts`, `bloom.ts` | grow from there on |

**Why it went dark.** A lit sheet is as bright from near as from far. The body has a fixed number of grains: twice as near, a quarter as many to a piece of the sky. So the disc went and nothing with its light came.

**Young** (today the disc is gone at roll 17, and only two or three clouds are bright)

| roll | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today: disc left, in 100 | 100 | 95 | 71 | 52 | 41 | 31 | 22 | 14 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| today light | 17.2 | 28.0 | 25.3 | 20.6 | 17.4 | 17.1 | 17.8 | 14.7 | **8.0** | 9.6 | 10.1 | 9.4 | 10.7 | 12.2 | 14.5 | 17.9 |
| today lit | 26 | 43 | 52 | 54 | 56 | 58 | 62 | 59 | **16** | 21 | 22 | 25 | 27 | 27 | 30 | 34 |
| new light | 17.2 | 28.9 | 32.0 | 30.9 | 27.5 | 27.2 | 27.0 | 26.3 | 26.1 | 24.8 | 23.3 | 22.1 | 20.6 | 19.7 | 19.5 | 22.0 |
| new lit | 26 | 43 | 53 | 57 | 60 | 64 | 69 | 72 | 74 | 74 | 71 | 68 | 58 | 43 | 31 | 32 |

**Grown** (today the disc is gone at roll 13; the halos of near suns are there from 14)

| roll | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today light | 11.1 | 15.7 | 14.2 | 13.0 | 12.7 | **10.1** | 12.7 | 14.0 | 13.6 | 12.8 | 12.6 | 11.9 | 9.8 | 8.5 | 7.1 | 6.3 |
| today lit | 22 | 39 | 48 | 52 | 45 | **29** | 33 | 40 | 40 | 38 | 38 | 38 | 32 | 26 | 22 | 21 |
| new light | 11.1 | 16.8 | 19.4 | 18.4 | 19.6 | 19.8 | 19.0 | 20.1 | 21.0 | 20.5 | 20.7 | 19.1 | 16.1 | 13.5 | 11.7 | 10.3 |
| new lit | 22 | 40 | 52 | 59 | 64 | 61 | 47 | 40 | 41 | 38 | 40 | 40 | 34 | 28 | 24 | 22 |

**Old** (this one has little glow and near suns early, so it hardly darkened; another, `--nth 0`, went from 40 to 15 in 100 of its lit cells in roll 16)

| roll | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today light | 3.7 | 4.7 | 6.0 | 5.3 | 4.5 | 5.1 | 5.4 | 7.4 | 10.2 | 12.7 | 13.5 | 14.4 | 16.4 | 18.3 | 18.3 | 10.7 |
| today lit | 5 | 6 | 9 | 10 | 12 | 18 | 24 | 34 | 42 | 50 | 47 | 47 | 50 | 55 | 54 | 30 |
| new light | 3.7 | 4.7 | 6.0 | 6.4 | 6.5 | 7.0 | 8.1 | 10.3 | 13.2 | 15.9 | 17.4 | 18.9 | 21.6 | 24.3 | 24.8 | 17.5 |
| new lit | 5 | 6 | 9 | 11 | 13 | 18 | 25 | 33 | 41 | 49 | 46 | 47 | 51 | 56 | 55 | 33 |

**Twelve galaxies, the least light one roll leaves, in 100:**

| | young, four | grown, three | old, three | dwarf | giant |
|---|---|---|---|---|---|
| today | 50, 45, 54, 53 | 71, 52, 80 | 40, 86, 93 | 87 | 53 |
| new | 89, 81, 89, 89 | 84, 84, 84 | 81, 100, 92 | 83 | 53 |

**The real page, built** (the survey's `ride.cjs --ride spiral-grown`, stills 38 to 41): today's light 23.1, 21.9, **15.0**, 15.2; new 28.7, 22.9, 18.3, 18.7. See `real-page-grown.png`.

## 2. How it is mended
- **The galaxy's own suns, dealt in sizes.** Each size has four times as many to a place as the last and is seen from half as far. So as one comes nearer the next ones come up out of the black, one by one, and there are as many to a piece of the sky from anywhere: over an arm the light is 2.4, 2.5, 2.8, 3.3 from 0.8, 0.4, 0.2 and 0.1 radii.
- **Where they stand is HEARTH's maps,** the ones the disc is drawn by: old suns, late, young, births, and the heart by its own table. So place, warmth and tilt are the disc's. How many stand at a place goes by the maps as they are, not as the disc squeezes them for the eye: an arm stands out from its gap.
- **The band makes itself:** seen along the disc they stand behind one another. Dust lanes lie between by the same gas map.
- **As much as the disc lends, they have** (`lent`, `staysShare`). The disc now gives way from 1.0 down to 0.09 radii and from 12 to 2 degrees, evenly by the roll.
- **No fog:** nothing smooth was added. At rolls 22 to 24 (young) 62 in 100 cells are black, and of the suns alone 99 in 100 stand by themselves.
- **The clouds come where they always came,** so the arms' births glow among their suns.
- **No dashes:** the suns are kept out of AFTERGLOW. On the real page each had dragged a dash behind it while one glided on; plain node had not shown it.
- **Not twice:** three quarters of today's grains step back as these come.

Tried and thrown away: the flat disc held on to nearer by (all lit, no black, a blur); a compiled kernel (the same dots, no quicker); leaving out the disc's last three hundredths (a third of the light gone in one roll); nine tenths of the old grains gone (its haze showed its tiles).

**Kept between pictures:** a size's suns are dealt anew only when the eye has moved or turned by a little. The picture is the same to the dot.

## 3. What it costs
`node Temp/light-stays/browser.cjs --age ...`: Chromium, today's page and this one in turn. Middle (one in twenty; longest), ms. The same page differs by up to 4 ms from run to run here: read across, not down.

| 600 x 323 | today | new |
|---|---|---|
| young, going in | 6.3 (12.7; 31.6) and 8.5 (14.1; 21.4) | 8.6 (16.8; 32.3) and 11.1 (18.3; 26.4) |
| young, among them | 7.3 (10.1; 21.1) and 5.9 (9.2; 14.0) | 9.3 (12.5; 23.1) and 7.3 (11.1; 15.2) |
| grown, going in | 8.7 (12.2; 20.8) and 10.3 (15.0; 27.7) | 10.7 (15.2; 23.0) and 12.7 (19.4; 29.2) |
| grown, among them | 8.7 (12.5; 21.3) and 9.7 (15.1; 24.9) | 10.4 (15.6; 22.7) and 12.0 (18.6; 26.7) |
| old, going in (first way in, cold) | 9.4 (11.7; 14.6) and 8.9 (10.8; 13.3) | 10.7 (15.0; 15.7) and 10.0 (13.8; 19.5) |
| old, among them (first way in, cold) | 10.8 (22.0; 82.1) and 9.8 (15.1; 78.7) | 11.8 (21.5; 110.2) and 10.4 (16.2; 98.1) |

At 384 x 216 every middle is under 8 and every one in twenty under 11. (480 x 258 was not timed. After these runs the old suns became a few more: not timed again.) Where it goes: the suns 1.5 to 2.5 ms, the disc 1 to 2 where it had gone before, less 1 for the grains.

## 4. Proof
- `node Temp/check-omega-light-stays.cjs`: seven claims, green. `--plants`: eight faults, each caught, today's fall among them.
- `check-omega-hearth`, `-glow` and `-hearth-ways` hold HEARTH against older code: they ask that with this switch off now, as they do for the one before it. Green.
- Lint, tokens, types and build pass.
- Of the sky's other checks some forty were run, those that draw a galaxy from among its suns. Green but for five: `check-cyclical-dive` (speed), `check-cyclical-prefetch` (memory) and `check-omega-afterglow` (its kernel) are red on `main` here too; `check-starfieldplus` was over its speed limit by 0.16 of 8 ms while others ran, and was not run alone; `check-omega-nebula-live` did not finish.

## Look
`strip-young-a.png`, `-b`, `strip-grown-`, `strip-old-`: every roll from 8 to 23, today left, new right. `film-young.mp4`, `film-old0.mp4`: today above, new below. `real-page-grown.png`: the built page. (The films were made just before the last touch to the old suns.)

## For `claude/galaxy-arms`
- **Its step 1 is done here,** another way: holding `HANDS.near` at `[0.02, 0.06]` alone gives light but no black. Start from `STAYS_HANDS` in `hearth-live.ts`.
- `crowdsOf` (light-stays.ts): how many suns each place has, and their ink, off HEARTH's maps. Dark and lit clouds can be laid by the same.
- `dustRound`: how much dust lies between the eye and any place, by 256 ways and 14 steps, in 0.1 ms. The clouds' `veil` can be told the same way; `someSuns` has one line where a sun is dimmed, which is where the seam's `veil` and `veilFar` go in.
- `drawStays` is a plain first `arms-suns.ts`: suns fixed in their places, sizes that come up from nothing, kept between pictures. Lane B's clusters and great suns can go on top.
- `ride.cjs` (the same ride every time, with the page's clouds, light by stage), `browser.cjs --parts`, `show.cjs`: use them.
- Still open for it: the arms' **glow** close by. Under some 0.2 radii an arm is told by suns alone; its lit gas is for the clouds.
- `claude/near-ways`: its band comes at a star, where `NIGHT_TAKES` takes six tenths of these. When both are on `main`, let these go by as much as that band comes, or the same suns are there twice.
