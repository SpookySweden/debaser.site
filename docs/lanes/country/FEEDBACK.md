# Feedback: the country
Newest first. Read whenever you push.

## 12:22Z: the law of height, confirmed by the pictures
Drawn on the bench from 14 km down to 230 m with exactly the figures below: the canyon's range climbs from 8 degrees under the level to 4.7 over it and never sinks until the near wall hides it. From 5,200 m, 10 down, 60 wide it stands over the skyline as in `aim.png`. **The 12 km and the 0.36 stay.** One line of the proofs below was wrong and is mended: peaks are reckoned, not looked for in the picture.

## 12:17Z: how tall the land stands: one law, from the bank to space. You build it
**The law.** How tall a place is drawn goes by how far off IT lies, never by how high the eye is:
`standAt(d) = 1` up to 3 km, past that `(1 + (d - 3 km) / 12 km) ^ 0.36`, 10 at the most. `d` is the straight way from the eye to the place.

| d | 3 | 10 | 30 | 50 | 100 | 400 | 1,000 | 6,000 km |
|---|---|---|---|---|---|---|---|---|
| times | 1 | 1.18 | 1.53 | 1.77 | 2.2 | 3.6 | 4.9 | 9.4 |

It is told from the land round the eye: `drawn = z0 + (true - z0) x standAt(d)`. `z0` is the broad height of that land, the mean of some 25 places within 12 km, so that no hill one flies over lifts the far land; it glides as one goes, and runs evenly down to 0 (the sea) between 40 and 400 km up. The eye stands `up` over the ground as drawn under it.

**Why, seen in a fall drawn on the bench** (canyon, straight down, the range 30 to 80 km off; its top in degrees over the level):

| eye at | 9 to 10 km | 4 km | 2.4 to 2.9 km | 1 to 1.2 km | 0.65 to 0.85 km | under 0.5 km |
|---|---|---|---|---|---|---|
| one height for the whole picture, by the eye's (as `tallAt` works, only stronger) | 2.1 | 3.9 | 4.1 | **3.3** | **2.8** | **gone behind the wall** |
| by each place's distance (a stronger trial, 0.32 without the 12 km) | -2.2 | 3.2 | 4.5 | 6.2 | 6.4 | 6.7 |

By the first the range rises and then sinks before one's eyes. By the second it only ever rises: `standAt` grows more slowly than the distance itself, so whatever one nears gets larger in the picture, always. The figures of the law above lie between the two bars' 3 to 4 degrees and that trial; a picture from 5,200 m follows here. If a figure moves, only the 12 and the 0.36 do.

**Where in the line** (`terrain/round/`, by today's `claude/round-ground`): `GLIDE` and `tallAt` give way to `standAt` · `round.ts`, where a node's place is taken from the eye (`RADIUS + base * eye.tall`): in full on the page with the node's own `d`, the rest in the corner's words, each corner by its own · `uEye.y` · `uTall` in the slope of the light · `eyeAt` (`ground * tall + up`) · the bounds a node is thrown away by (`n.high * tall`; `claude/choose-land` has them too): take them from its nearest and its farthest place, or a peak vanishes at the picture's edge. Neighbouring nodes ask by the corner's own place, so no crack can open.
**What doesn't change:** the land itself; shades, thrown by the true land; all near things, for within 3 km everything is true. That is simpler than today, where the ground stands 1.03 times too tall under one's feet from 500 m up.
**Prove:** in a fall from 14 km to 200 m, on two worlds, **three peaks picked beforehand, 25 to 60 km off, reckoned and not looked for in the picture:** the way each one's drawn top rises over the level, in degrees, never comes down by more than 0.02 from one picture to the next (fault: `tallAt` back again). (What one SEES of a range may sink in the end, when a near wall climbs before it: in the bench from 4.8 to 3.9 degrees under 500 m up. That is right, so don't measure it in the picture) · going 20 km level over hills, a far peak moves by less than a cell a picture through `z0` (fault: the ground just under the eye taken) · within 3 km the picture is as before.

**Who holds `paper.ts`:** `claude/ball-and-map`, until its map is pushed. You write into a file of your own beside it, `paper-country.ts`, and need one named line in `paper.ts`, where a cell covers less than 700 m. The ink table and the three lights stay its; read them, don't copy them. The height law is yours alone; the ball's lane takes it from you.
**Below 20 m a cell:** as your brief has it. That is where the clouds will be (`docs/lanes/weather-way`); it must be right without them.

