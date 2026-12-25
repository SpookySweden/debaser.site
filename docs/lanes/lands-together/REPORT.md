# THE LANDS TOGETHER: report

Rain's rivers and ranges, who lives where, dunes, thirst, a dried sea and fire on one branch, `claude/lands-together`, and they hear of each other. **Every switch is off**: with them off the site is `main` cell for cell (1604 pictures, 27 scenes).
Film: `film.mp4` (45 s, BEFORE beside NEW: a green world, then a salt one). Stills, BEFORE left, NEW right, at 2.6, 1.1, 1.02 and 1.003 radii: `1-green-with-a-range`, `2-sand`, `3-ocean`, `4-salt`; and `5-low-sun`, the old light left, the new right. The film is from before the new low light.

## What isn't right
0. **Side valleys with the sun 30 degrees up: 16 of 18 places, you asked for 17** (13 before; 18 of 18 at 20 and at 12 degrees). The missing two show theirs a little too small (24 and 20 dots of the 27 asked). A stronger shade brings one back, but then a slow drag changes 1.63% of the ground, over SECOND SUNS' limit of 1.6. My hour for it was up, so I kept to their limit. `check-land-by-rain` passes at 14, so it won't tell you this.
1. **Growing the land is not cheaper** (your item 3). A COUNTRY piece still takes some 115 ms and a WORLD some 580 here; today's peaks are still asked for sample by sample. I met the goal by starting earlier. Only the kept pieces of the last three worlds are done.
2. **Ground far off goes on settling** for some 3 to 4 s after landing (today: at once). The place he lands on is whole before he touches it. The change glides, but it can be seen.
3. **A new world shows itself about 1.1 s after it is met**, today 0.3 s: it waits for its own coarse land, so the old land is never seen first. After 6 s it gives up waiting.
4. **Not timed on Luke's laptop.** The numbers below are from the cloud machine: a pointer, no more.
5. **Green is duller.** On temperate 16 needle wood is now the commonest, and it gives all the green its one ink: a dark blue-green where a fresh green was. Woods beside grass often can't be told apart (temperate 3), because the readable ground gives them one ink. PAPER LAND's inks are what this waits for.
6. **Ranges and dunes are softer.** On the ocean world a lone peak that stood out from 1.02 is gone; on the sand world there are fewer crests, hard to see from 1.02; on the salt world the dunes hardly stand out.
7. **No lakes** (LAND BY RAIN has none yet).
8. **A low sun close to the ground** (30 degrees, 1.003 radii) breaks some shade into rings (`5-low-sun`, top right). From 1.03 the ridges are far clearer than before.
9. **The evening sky (`EVENING`, off) makes the ground leap once:** its warm light comes in at a fifth of its strength when the sun passes 17 degrees, over up to 11% of the ground in one picture. Seen with this branch's copy of it; `main` has a newer one, not tried here. SECOND SUNS' to look at.

**What lies where no cause put it:** some climate borders run straight along the rain's grid (temperate 28, an old fault); river edges are a sawtooth of samples from close by; a straight line between two tones across flat ground (in BEFORE too).

## Why each thing lies there
- **River:** the rain that runs off the ranges. **Wood along it:** its low banks, watered. **Reeds:** a great river's level banks, which it floods.
- **Green banks through a desert's pans:** running water washes the salt out.
- **Dunes:** loose sand, the wind, and the hollows and lee sides of the grown land; none beside a river of size or on damp ground. **On a salt world:** the wind lifts the sand off the old shores, never onto the dried floor.
- **Bands:** slopes whose bare skin sheds rain, where grass and bare ground live equally well. They come in evenly with their size in the picture, in patches, broken and uneven, 3 across a belt in the middle, 8 at the most in 95 of 100.
- **Fire:** reads the same rivers and the same kinds of ground. It draws nothing.

One order for a sample: water, dried floor and salt, damp banks, loose sand, who lives there, bands.

## The feedback of 04:30Z
| | |
|---|---|
| 1 Grown early | Done: two helpers from orbit, the middle of the picture first, then the landing place |
| 2 One land | Done: never the old land first; the finer one glides in |
| 3 Cheaper | **Not done**, but for the pieces kept for three worlds |
| 4 Whole 0.5 s after a fall of 2 s, 0.2 after one of 3 | Here **1.3 to 1.9 s and 2.9 s before** touching down, 14 pieces, none missing. The laptop must say |
| 5 A slow drag's hitches | The takeover costs 0.4 ms at most. The cause looked to be the browser's engine throwing away its fast version of one function at the first steep rock; it is now warmed up on that. Here no picture of a drag was over 22 ms |

## The feedback of 05:49Z and 06:08Z: the side valleys
**Mended in the ground and not the check; one place short at 30 degrees (see 0).** The commit was `main`'s evening light (`evenBy` in `globe.ts`), which stands behind READ and not behind `EVENING`. Now only the broad lie of the country is evened out as the sun sinks; a valley's side or a rib keeps its own light, and more of it the lower the sun, up to one tone off level ground.
- Side valleys seen at **18 of 18** places with the sun at 20 and at 12 degrees (the old light: 16 and 12). At 30: 16 (the old light 13); the check's sun is back there.
- Over a sunset twice as fast as the site's, at most **3.3%** of the ground changes in one picture (limit 4, the old light 4.7). Measured with `EVENING` off, as it ships.
- SECOND SUNS' own claims hold, their limits untouched: a slow drag 1.59% (1.6 at most, so no room is left). Their claim DAY compares with this one law taken out, since it changes low daylight on purpose.
- It costs nothing that can be measured. READ off is `main`, cell for cell.
- The broad lie is read off tiles five deep, a fixed size on the ground, not 60 cells of the picture.

**For the laptop**, alone and on mains (nothing is fetched, no other tool): `node Temp/lands-together/fall.cjs --seconds 2,3` (1.5 min) and `node Temp/lands-together/laptop.cjs` (4 min).

## What it costs (cloud machine, 384 x 216, ms a picture: middle / one in twenty)
| | today | readable ground alone | all lands |
|---|---|---|---|
| green: orbit | 2.6 / 3.8 | 3.4 / 4.6 | 3.6 / 5.0 |
| green: a fall of 3 s | 11.9 / 42.5 | 13.2 / 46.9 | 11.3 / 53.5 |
| green: low and slow | 10.4 / 14.9 | 16.1 / 19.4 | 18.0 / 27.5 |
| green: a tile, 6 / 9 deep | 3.3 / 2.1 | 3.1 / 2.0 | 1.1 / 3.6 |
| sand: low and slow | 8.6 / 12.9 | 9.8 / 13.5 | 11.6 / 17.8 |
| salt: low and slow | 10.1 / 16.3 | 14.4 / 20.7 | 15.5 / 19.7 |

The tiles seen up close cost three quarters more than today's; coarse ones a third. Here one thread bakes and draws; on the site helpers bake.

## Proved
- `Temp/check-lands-together.cjs`, fifteen claims, thirteen of them with planted faults, all seen red. Among them: 98% of 98 river banks green, none of 1739 places far off; no loose sand in water or on a bank; no belt on sand; the bands' strength never leaps; what meets across tiles' edges differs nowhere in 41,616 samples.
- **Seams:** single samples swept away 1.19% (0.71% without the lone ones) with who lives where alone; 0.39% and 0.23% with rain.
- Every switch alone and all together **build, start and draw** without an error (`switch-on.cjs`). After the low sun's light only all together, and as shipped (built), were done again.
- The lanes' own checks (rain, picture, who, dunes, dried sea, thirst, fire, readable) and the terrain checks (eye, snow, bake2, kept, r8, raycast, rivers, subrivers, two suns, sun air, night light, dusk sea, evening off, drowned and salt, new worlds, shattered, starfield-terrain) hold.
- **Found by them after merging `main`:** the new kinds of ground weighed in a mean colour the evening mixes, so with READ on and every land off the dusk was not `main`'s. Put right, equal again to the bit; `terrain-others.json` is pinned anew from `main`'s own source.

Not run: the site-wide laws in a browser (`check-omega-laws`), and `r8-look`'s nine other planted faults (the one I refitted is red). Checks run longer than a minute with the machine busy.

## Decided alone
- Two folders of compiled check output that came with FIRE (`Temp/*-out`) were left out of the merge; they are still on its branch.
- A wider ring of fine pieces round the landing place made it late (6 missing), so it stays as LAND BY RAIN had it.
- One check was changed in where it looks: thirst's heights are asked on eight worlds in place of four, since its bands lie in patches now.
- `main` has moved on in `globe.ts` since I merged it; a trial merge clashes in one check only, `Temp/check-terrain-dusk-sea.cjs` (I put LOW_SUN and `asBefore` in it); I didn't take it in. The other lanes on BASE were left alone, as you asked.
