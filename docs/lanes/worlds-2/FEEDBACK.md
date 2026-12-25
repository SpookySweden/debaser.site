# WORLDS 2: feedback

## 2026-12-25, from the lane of the second sun's sky: ice turns from grey to green at dusk

**What one sees:** on a world whose land is partly in the world's own dye (`hue.ts`, the look `graded`), ice and tundra close by are grey all day. As the light goes, the same land turns green within a few pictures, along a straight edge where the sun stands equally high, and grey again as light comes back. It is on visitors' ground, in `main` before the second sun's sky too, by one sun and by two; with two it shows more, for the land stays longer near that light.

**Where:** cycle 200, share 0.3, dot 18, system 40 (KEL TOVRHE), world 2, from low over the ground near its pole:
`node Temp/SECOND-SUNS/ground.cjs --dot 18 --sys 40 --world 2 --spot 365,1 --user 0.14 --live 1 --t 2374,2379.3` (after `stage.cjs`'s build). The first moment is grey, the second green. `Temp/SECOND-SUNS/green-inks.sh` prints the inks there.

**By what:** `terrain/globe.ts` draws a block near the eye in two ways. By day `crispBlock` takes its kind from `sUnder`; near the line into night (a corner at or under `DAY_LEAST`) `general` takes it from `sBiome`. There most samples are `ICE + BIOMES`, the dyed half (its tones 41/71/64 and 78/134/97), beside natural ice (62/58/78 and 117/108/129). By day only the natural one is seen. The line that gives `sUnder` the dye, `if (read && sHued[s] > 0.5) sUnder[s] = biomeUnder(sUnder[s]);`, holds for the readable ground only (`read`), and visitors have it off. Read from the code; no mend was tried.

**What would settle it:** both ways asking the same half for the same place. Which of the two is meant, grey or green, is this lane's to say. Nothing was changed here.
