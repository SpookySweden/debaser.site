# NEW GROUND, piece D: the inks by each sun, and lakes that stay lakes
**What he sees:** every living world has leaves in the colour its sun makes: green under a sun like ours, olive and bronze under an orange one, nearly black with wine and violet under a red one, pale yellow-green under a hot one. Water is one clear blue that stands off from everything that grows. Rock is grey, snow is snow, sand is sand. A lake seen from high up is still a lake when he comes down to it.

Look at: **`film-D.mp4`** (30 s: from orbit down to a lake with mountains behind it, along it and up again; then a world of an orange sun, then sand), and `before-and-new-D-green.png`, `-sand`, `-ice`, `-evening` (paper left, new right; 0.05, 0.02, 0.01 and 0.004 radii up).

## Not met, not proved, first
1. **ONE LAND is a gate, and D doesn't pass it for every kind of ground.** Large pieces (land and water) gone on the way down: 23 of 378 and 24 of 348 on two green worlds, 13 of 147 on sand (18 of 170 without D's rule). Come from nowhere: 8 of 260, 1 of 232, 2 of 106. By area 96.5 to 99.5% of the land keeps its kind from each height to the next. `inks.cjs` holds today's counts so that they get no worse; **they are my counts, not the brief's limit, which is none.**
   Only the rule for lakes is in. Tried and thrown away, because more was lost, not less: every kind settled by the broader map; every map asking as finely as the fifth. What the broadest maps say of a mountain is wrong, so holding on to it makes it worse. The real cure is a list of the kinds, worked out once for a world, as you say: not built.
2. **The time is still over the aim** (9 / 13) on three lines; D itself adds little to C. One run here, 384 x 216, middle picture / one in twenty, ms:

| | D | C | B |
|---|---|---|---|
| green 1.012 | **10.5 / 15.6** | 10.2 / 13.3 | 8.1 / 12.6 |
| green 1.05 | 8.7 / 11.6 | 8.5 / 11.3 | 7.6 / 10.4 |
| green 2.2 | 6.4 / 8.2 | 5.9 / 7.9 | 5.8 / 7.0 |
| sand 1.012 | 7.6 / **15.8** | 7.5 / 12.3 | 4.9 / 6.1 |
| sand 1.5 | 7.3 / 9.4 | 6.7 / 9.1 | 6.5 / 9.8 |
| **coming down** | **11.4 / 21.2** | 11.5 / 25.3 | 10.7 / 14.4 |

   I stopped before the graphics card. **Please run `node Temp/new-ground/laptop.cjs` there** for B, C and D.
3. **The film follows a lake's shore, not one river,** and its second world has an orange sun, not a red one. F's law for rivers is not built: from the ground a river is still only as wide as its map says.
4. **Of the three small orders in your point 6:** crumbs of light on ridges are few (4.9 a picture, limit 10). **Snow and green in straight borders, and ragged ends of shadows and snow at evening, are not cured:** see "worse" below.
5. **The ground was not seen in a real browser,** only in the bench's pictures.
6. Night has the old night's inks, there is no air (E) and no rim along shores (F).

## For Luke to know
**The loud worlds are gone from the ground.** A world whose own hue is magenta or bright green no longer has its land in it; only its rock leans that way, by about a fifth. That follows the brief's inks, but it is a change he will see.

## Worse than before, in words
- The world of an orange sun is restless from orbit: near black, bronze and sand in many small patches.
- A patch of bare rock on a far white hill can look like a block standing there.
- Snow ends in teeth at some borders at dusk; some lake shores come in small stairs; small light-blue spots of ice lie in the snow.
- On the ice world a cliff changes from rock to ice along a straight line.
- Rock against snow is only 2.3 under a red sun.
- Coming up fast, one single picture just before the view tips over still has one pale upright line in a lake (it had dozens).

## Found in the film, and mended (they were C's or older)
- **Threads** hanging from lakes' edges on the way up: a column of the picture remembered one open gap only. It remembers seven now.
- **Little windows** under cliffs that stand in water: a cliff has its own foot down to the water now.
- **A row of fins on the ice:** cliffs with their backs to us are not laid any more.

## Decided
- The suns' four sets lie on one line by the sun's heat and pass into each other; two suns a hundredth apart are never far apart.
- Fresh water takes the one lightness that stands at least 1.6 from everything living on that world.
- At most eight kinds to a tile; a ninth goes with its nearest relation. It was drawn as sea.
- `water.cjs` leaves out the cells along a shore: they are laid soft, partly in the land's ink, and D's darker water made that count.
- The beds' door is there and answers "no bed": `ROCK.bedAt` in `ground-great.ts`.

## Proved
- **In a fresh clone of the pushed branch (a3f13afd, newest main merged in), every planted fault seen red:** `check-new-ground.cjs` and `--plants` (3), `new-ground/great.cjs` (3), `inks.cjs` (new: 360 worlds, fresh water at least 1.60 from everything living; 3), `threads.cjs` (new: threads, windows, fins; 3), `water.cjs` (2), `crumbs.cjs --prove` (3), `night.cjs` (1).
- `check-new-ground.cjs` had its figures set anew to D's. POP / WALKED, %, against the brief's 3.5, 4, 2, 2 for WALKED: green 0.33 / 2.6, 0.18 / 2.6, 0.13 / **3.0**, 0.06 / **2.4**; sand 0.30 / 2.7, 0.38 / **5.0**, 0.18 / **2.6**, 0.07 / **2.9**; evening 0.30 / **3.7**, 0.27 / 2.0, 0.24 / **4.3**, 0.11 / **4.6** (from orbit, 0.3 to 0.05, under 0.05, sliding). Better than C on most lines, still over the limit on the bold ones.
- At rest 0 cells change. Most pieces 8,593.
- **Switch off: the same sky as `main`** (b9865611), cell for cell: 1,604 pictures in 27 scenes, STARFIELDPLUS among them.
- On GitHub's computers, on the merged code: typecheck, lint, and the build and start with the switch ON. `check-paper-land.cjs` was red there: its claim OFF compares with main as last merged, and still pointed at the merge before. Pointed at this one it holds here (0 cells; its planted fault seen); that run was in the working copy only.
- Built and started here with the switch ON, in a throwaway clone: 60 pictures of the sky, no error, looked at. It shows the map of galaxies, not the ground.
- `GROUND.on` is off. The merge with main had one conflict, in `globe.ts`: both sides had added names to one list; both are kept.
- The times above were taken before the fins were mended and main was merged.
