# The three depths, measured
`node Temp/same-for-all/depths.cjs --place galaxy|system|ground`. Universe 2484 at 32:00, cycle of 10 minutes, 600 x 323, DETAIL HIGH. Each beside one who came 60 s before the moment and draws 60 pictures a second; "late": 20 s before.
From 8 s before the moment on (10 over the ground) all are held at one place: the view turns by itself (0.05 radians a second) for as long as one rests, so left alone two people have two views ("own view").
The clouds', the galaxy gas's and the bright band's helpers run in the bench's own thread, each answer 250 ms late (1.2 s on the "slower machine"). The land's helpers do not run here, before or after.
Lit: galaxy 69,000 cells, system 16,700, ground 193,800.

| came | galaxy before | after | system before | after | ground before | after |
|---|---|---|---|---|---|---|
| the same again | 0 | 0 | 0 | 0 | 0 | 0 |
| arrived late | 164 (mean 38.1, most 250) | 0 | 747 (mean 31.0, most 250) | 13 (mean 0.4, most 1) | 3,762 (mean 38.7, most 155) | 0 |
| 30 pictures a second | 31 (mean 47.6, most 250) | 0 | 978 (mean 27.7, most 250) | 104 (mean 32.3, most 75) | 11,796 (mean 42.0, most 155) | 11,758 (mean 41.5, most 155) |
| 144 pictures a second | 0 | 0 | 74 (mean 50.9, most 143) | 237 (mean 9.7, most 85) | 645 (mean 38.8, most 154) | 945 (mean 39.8, most 153) |
| other dice, slower machine | 232 (mean 6.3, most 194) | 0 | 106 (mean 6.2, most 80) | 0 | 0 | 0 |
| hidden from 40 s to 10 s before | 24 (mean 112.7, most 250) | 0 | 691 (mean 26.7, most 250) | 0 | 3,762 (mean 38.7, most 155) | 0 |
| its own hours, arrived late |  |  |  |  | 97,367 (mean 29.5, most 160) | 97,321 (mean 29.4, most 160) |
| own view, arrived late | 85,113 (mean 20.7, most 252) | 85,080 (mean 20.6, most 252) | 8,613 (mean 55.3, most 250) | 8,568 (mean 55.2, most 255) | 193,800 (mean 64.0, most 227) | 193,800 (mean 64.0, most 227) |

(Ground, before: taken without any helper and with "late" 20 s; the rest 20.4 s. All of the ground but "its own hours" and "own view" has the scout's time of day.)

Cycle of 60 minutes, cells that differ, before / after (30 s against 22.4 s before; 30 against 60 pictures):
galaxy late 76 / 0, 30 pictures 2 / 0; system late 636 / 0, 30 pictures 989 / 111; ground late 0 / 0, 30 pictures 832 / 828.

## What made it, and what became of it
See `starfieldplus/same-for-all.ts` (the one switch). Left: what glows behind the belts as they turn (system, 30 and 144 pictures: 0 with AFTERGLOW 0); the clouds' samples over the ground, a quarter a picture, so a moment older at 30 pictures a second;
the galaxies round this one, placed as the web stood when one came in (13 cells, by 1 of 255); the time of day on the ground; the view's own turn.
At 144 pictures a second system and ground differ a little more than they did (74 to 237, 645 to 945): the worlds are now where the moment has them, not a sixtieth on a step, so what glows behind them is by uneven steps.

## What it costs
`depths-cost.cjs`, the middle of the difference picture by picture on a busy machine: galaxy -0.04 ms, system +0.11, ground -0.06.
