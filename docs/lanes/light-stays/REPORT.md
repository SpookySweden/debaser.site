# The light stays: report

Branch `claude/light-stays`, from `main` at 223dc7d81. One switch, `STAYS.on` in `app/lib/backdrops/starfieldplus/light-stays.ts`, **on**. Off, every picture is `main`'s, cell for cell.

## What is not right, or not known
1. **It costs 1 to 4 ms a picture more than today** (table below). The middle picture at 600 x 323 was under 14 ms in the quieter runs and up to 17 in the slower ones, where today's own page took 11 to 13. **One in twenty is over 18 ms** (19 to 23; today's 15 to 18, and 21 at its worst). So the limit for one in twenty is not met on this rented computer.
2. **"Lit cells" still fall faster than the light does,** at the worst to six tenths in one roll. They count every cell over 8 of 255, and the last of the disc's faint wash goes under that nearly at once. The light itself never falls by more than a fifth on the eleven spirals and dwarfs ridden.
3. **A giant galaxy is not mended.** It has no disc; its light still halves in one roll (47 in 100 of its lit cells left, 53 of its light), as today.
4. **Beside a star the far things still draw away:** NIGHT SKY's own law, meant so, not touched. Passing close by a star on the way dims one roll by a third (old, roll 23).
5. Only NATURAL has it. In GASES and HEAT the light goes as before, though a little nearer in.
6. The clouds (NEBULAE) come in about four rolls later than today, for the disc is there longer.
7. No hand has tried it.

## 1. What draws the galaxy, roll by roll
`node Temp/light-stays/ride.cjs --age young|grown|old`: always the same ride, 600 x 323, with the page's own clouds. "Light" is the mean of the picture, of 255.

| Part | File | When |
|---|---|---|
| the lit disc and its heart, from outside | `hearth.ts` | whole from far; **went** between 1.0 and 0.2 radii from its nearest gas, and between 12 and 7 degrees of slant |
| today's body: some ten thousand fixed grains | `body.ts` | comes as the disc goes |
| the clouds | `nebula/live.ts` | come when a seventh of the disc is left |
| the suns one can visit, with their halos | `draw-systems.ts`, `bloom.ts` | grow from there on |

**Why it went dark.** A lit sheet is as bright from near as from far. The body has a fixed number of grains: twice as near, a quarter as many to a piece of the sky. So the disc went and nothing with its light came.

**Young** (the disc is gone at roll 17 today; nothing with its light is there till one is beside a sun)

| roll | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today: disc left, in 100 | 100 | 95 | 71 | 52 | 41 | 31 | 22 | 14 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| today light | 17.2 | 28.0 | 25.3 | 20.6 | 17.4 | 17.1 | 17.8 | 14.6 | **6.1** | 6.4 | 6.1 | 4.6 | 4.9 | 5.0 | 5.5 | 5.9 |
| today lit | 26 | 43 | 52 | 54 | 56 | 58 | 62 | 59 | **14** | 19 | 19 | 21 | 22 | 22 | 24 | 26 |
| new light | 17.2 | 28.9 | 32.0 | 30.8 | 27.3 | 27.0 | 26.8 | 25.9 | 24.6 | 22.3 | 20.1 | 18.0 | 15.5 | 13.3 | 11.0 | 10.6 |
| new lit | 26 | 43 | 53 | 57 | 60 | 64 | 69 | 72 | 74 | 74 | 72 | 68 | 56 | 40 | 26 | 24 |

**Grown** (the disc is gone at roll 13 today; the halos of near suns are there from 14)

| roll | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today light | 11.1 | 15.7 | 14.2 | 13.0 | 12.5 | **9.2** | 11.5 | 13.4 | 12.9 | 12.7 | 12.6 | 11.9 | 9.8 | 8.5 | 7.1 | 6.3 |
| today lit | 22 | 39 | 48 | 52 | 45 | **28** | 33 | 40 | 40 | 38 | 38 | 38 | 32 | 26 | 22 | 21 |
| new light | 11.1 | 16.8 | 19.3 | 18.2 | 19.2 | 18.8 | 17.5 | 19.2 | 20.0 | 20.0 | 20.4 | 19.0 | 15.7 | 13.1 | 11.4 | 10.0 |
| new lit | 22 | 40 | 52 | 59 | 64 | 61 | 47 | 41 | 42 | 39 | 41 | 41 | 34 | 29 | 24 | 22 |

**Old** (this one has little glow and near suns early, so it hardly darkened; another old one, `--nth 0`, kept 15 in 100 of its lit cells in roll 16 today, and keeps 70 at the worst now)

| roll | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today light | 3.7 | 4.7 | 6.0 | 5.3 | 4.5 | 5.1 | 5.4 | 7.4 | 10.2 | 12.7 | 13.5 | 14.4 | 16.4 | 18.3 | 18.3 | 10.7 |
| new light | 3.7 | 4.7 | 6.0 | 6.4 | 6.4 | 6.7 | 7.7 | 9.9 | 12.7 | 15.4 | 17.0 | 18.5 | 21.2 | 24.0 | 24.5 | 17.6 |

**Twelve galaxies, the least light a roll leaves, in 100:** today young 50, 45, 42, 53; grown 71, 51, 74; old 40, 59, 77; dwarf 52; giant 53. New: 84 or more, 80, 83, 89; 84, 82, 83; 80, 100, 90; dwarf 83; giant 53. (Today's column counts the rolls beside a star too.)

## 2. How it is mended
- **The galaxy's own suns, dealt in sizes.** Each size has four times as many to a place as the last and is seen from half as far. So as one comes nearer the next ones come up out of the black, one by one, and there are as many to a piece of the sky from anywhere: over an arm the light is 2.3, 2.3, 2.7, 3.1 from 0.8, 0.4, 0.2 and 0.1 radii.
- **Where they stand is HEARTH's maps,** the ones the disc is drawn by: old suns, late, young, births, and the heart by its own table. So place, warmth and tilt are the disc's. How many stand at a place goes by the maps as they are, not as the disc squeezes them for the eye: an arm stands out from its gap.
- **The band makes itself:** seen along the disc they stand behind one another. Dust lanes lie between by the same gas map.
- **As much as the disc lends, they have** (`lent`, `staysShare`). The disc now gives way from 1.0 down to 0.09 radii and from 12 to 2 degrees, evenly by the roll.
- **No fog:** nothing smooth was added. At rolls 22 to 24 (young) 73 in 100 cells are black, and 88 in 100 of the bright ones stand by themselves.
- **Not twice:** three quarters of today's grains step back as these come.

Tried and thrown away: the flat disc held on to nearer by (all lit, no black, a blur); a compiled kernel (the same dots, no quicker); leaving out the disc's last three hundredths (a third of the light gone in one roll); nine tenths of the old grains gone (its haze showed its tiles).

**Kept between pictures:** a size's suns are dealt anew only when the eye has moved or turned by a little. The picture is the same to the dot.

## 3. What it costs
`node Temp/light-stays/browser.cjs --age ...`: Chromium, today's page and this one in turn. Middle (one in twenty; longest), ms. The same page differs by up to 4 ms from run to run here: read across, not down.

| 600 x 323 | today | new |
|---|---|---|
| young, going in | 9.1 (21.4; 56.7) | 12.2 (21.9; 58.5) |
| young, among them | 6.4 (8.6; 14.8) | 7.2 (10.1; 15.1) |
| grown, going in, best run | 10.2 (16.0; 29.8) | 12.6 (20.8; 30.7) |
| grown, going in, worst run | 11.4 (16.8; 29.7) | 14.3 (21.7; 38.0) |
| grown, among them, best run | 7.3 (10.6; 14.4) | 9.4 (14.0; 17.4) |
| grown, among them, worst run | 12.8 (16.5; 28.2) | 16.9 (22.7; 31.9) |
| old, going in (first way in, cold) | 13.3 (16.2; 22.0) | 15.5 (19.9; 24.7) |
| old, among them (first way in, cold) | 13.5 (21.9; 111.5) | 15.2 (29.2; 119.4) |

At 384 x 216 every middle is under 10 and every one in twenty under 18. Where it goes: the suns 1.5 to 2.5 ms, the disc 1 to 2 where it had gone before, less 1 for the grains.

## 4. Proof
- `node Temp/check-omega-light-stays.cjs`: six claims, green. `--plants`: seven faults, today's fall among them.
- `check-omega-hearth` 3 holds what HEARTH adds against the old dotted clouds the page no longer has; it asks that with this switch off.
- Types, lint, tokens, build, and the sky's other checks: see the end.

## Look
`strip-young-a.png`, `-b`, `strip-grown-`, `strip-old-`: every roll from 8 to 23, today left, new right. `film-young.mp4`, `film-old.mp4`: today above, new below.

## For `claude/galaxy-arms`
- **Its step 1 is done here,** another way: holding `HANDS.near` at `[0.02, 0.06]` alone gives light but no black. Start from `STAYS_HANDS` in `hearth-live.ts`.
- `crowdsOf` (light-stays.ts): how many suns each place has, and their ink, off HEARTH's maps. Dark and lit clouds can be laid by the same.
- `dustRound`: how much dust lies between the eye and any place, by 256 ways and 14 steps, in 0.1 ms. The clouds' `veil` can be told the same way; `someSuns` has one line where a sun is dimmed, which is where the seam's `veil` and `veilFar` go in.
- `drawStays` is a plain first `arms-suns.ts`: suns fixed in their places, sizes that come up from nothing, kept between pictures. Lane B's clusters and great suns can go on top.
- `ride.cjs` (the same ride every time, with the page's clouds, light by stage), `browser.cjs --parts`, `show.cjs`: use them.
- Still open for it: the arms' **glow** close by. Under some 0.2 radii an arm is told by suns alone; its lit gas is for the clouds.
- `claude/near-ways`: its band comes at a star, where `NIGHT_TAKES` takes a third of these. When both are on `main`, let these go by as much as that band comes, or the same suns are there twice.
