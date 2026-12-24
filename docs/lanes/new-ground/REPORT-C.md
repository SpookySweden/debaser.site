# NEW GROUND, piece C: great steps, walls, peaks, dunes
**What he sees:** near the ground the land has cliffs. They stand only where the land truly falls, each in one long piece, with grass over the lip, a dark foot and bands of rock in the face. Lakes lie under cliffs. Peaks keep their own shape. Sand lies in long dunes. A cliff he has seen from above is still there when he comes down to it.

Look at: `before-and-new-C-green.png`, `-sand`, `-ice`, `-evening` (paper left, new right; 0.05, 0.02, 0.01 and 0.004 radii up). The film comes after D.

## Not met, not proved, first
1. **The time is over the aim** (9 / 13) on the green ground close by and on the way down, on my machine. One run in a fresh clone, 384 x 216, middle picture / one in twenty, ms:

| | C | B | paper |
|---|---|---|---|
| green 1.012 | **9.6** / 12.8 | 7.9 / 12.0 | 10.8 / 16.0 |
| green 1.05 | 8.3 / 11.2 | 7.7 / 10.5 | 8.4 / 10.4 |
| green 2.2 | 5.9 / 7.1 | 6.3 / 8.4 | 5.3 / 6.4 |
| sand 1.012 | 7.3 / 11.6 | 5.1 / 6.7 | 7.3 / 8.3 |
| sand 1.5 | 6.7 / 8.6 | 7.0 / 9.4 | 8.0 / 9.1 |
| **coming down** | **11.3 / 30.1** | 10.5 / 13.8 | 8.3 / 12.2 |

   This machine swings a lot: the slowest twentieth on the way down was 18, 21, 26 and 30 in four runs. Working out where the steps stand is what is new there, and it still runs on the page's own thread; the helpers are its place.
   I went on with D, as ordered, and stopped before the graphics card. **Please run `node Temp/new-ground/laptop.cjs` there** (the net, B and the readable ground in one run).
2. **Edges that wander (WALKED) still miss the brief's limit** on some lines, though near the ground they are far fewer than in B:

| POP / WALKED, % | from orbit | 0.3 to 0.05 | under 0.05 | sliding |
|---|---|---|---|---|
| limit | 0.9 / 3.5 | 1.0 / 4 | 0.8 / 2 | 0.25 / 2 |
| green | 0.27 / 3.0 | 0.12 / 3.0 | 0.18 / **2.6** (B 3.5) | 0.06 / **3.9** (B 4.9) |
| sand | 0.25 / 3.5 | 0.39 / **7.9** | 0.18 / **2.3** (B 15.7) | 0.08 / **2.7** (B 14.0) |
| evening | 0.23 / **6.3** | 0.22 / 3.0 | 0.36 / **3.7** (B 5.2) | 0.19 / **6.9** (B 8.3) |

3. **Steps come in at 8 cells tall and are whole at 12, not at 2.5 and 5.** Lower than that they need finer maps far out, and the picture had up to 32,000 pieces.
4. **ONE LAND for walls:** none lost on the way down on green (14) and sand (11). On ice the count says 3 of 10 are gone; in the pictures the largest is behind a nearer hill, which the count can't tell. The two small ones I did not trace. Kinds and lakes are still lost as in B: that is D's.
5. **The ground was still not seen in a real browser**, only in the bench's pictures. The built site with the switch on opens the sky, not the ground.
6. **The camera does not ride over the steps.** It goes by the land's evened height, as before; riding over them it would jump each time a wall passed under it. A step lifts the land by about half its height at most. Landing and whoever asks a height get the land without its steps: nobody can ask for them yet.
7. Not built: flat broken faces in rock (a wall's light turns with its bends instead), worn rims and damp feet, air (E). Woods have no ink of their own yet, so "none on a wall" can't be seen.
8. Dunes are drawn by their light, longer and calmer than the ridges baked in the land, whose crests fold back on themselves. `GROWN.dunes` isn't on this branch; its law goes in where `foldNet` asks `ridgeAt`.

## Worse than before, in words
- A cliff's end sometimes leaves a thin sliver on the grass; some far cliffs show single darker columns.
- Along one lake shore the strip of grass under the cliff comes in dashes.
- Dunes begin at a certain nearness, all along a line, as one comes down. They grow in, but the line can be seen.
- Snow and green on a peak still meet in straight borders, and a cliff on an ice world changes from ice to rock along a straight line (D).
- The bands of rock are strong and very even along a long wall.

## How it works, in short
- One map of the land, 0.002 radii apart, says where a step stands, how hard the ground is and where water lies. Every tile reads that map, so a wall has one place from every height.
- A wall is a strip of land that climbs, not a gap in a column: no posts, and lip, foot and bands run along it.
- Steps and dunes go by nearness alone, never by an angle. By the slant, a cliff of thirty rows sank into the plain as one came down to it.

## Numbers
- **How much is cut** (four worlds of each kind, fourteen maps each; % of dry land with a rock wall within 0.002 radii): green 1.6 to 2.7 (limit 5), sand 0.5 to 1.0 (limit 15), ice 0 to 1.2 (no limit set).
- The land's middle slope: green 2.6 to 4.7, sand 1.5 to 2.0, ice 2.0 to 3.5.
- Drawn near the ground, moving and sliding: green 8.6 and 7.1 (B 6.3 and 4.3), sand 7.4 and 7.2 (B 1.4 and 1.0).
- Most pieces standing, 384 x 216: 8,494 (B 6,970).

## Proved
- In a fresh clone: `Temp/new-ground/great.cjs` (new: steps, four claims, three planted faults), `Temp/check-new-ground.cjs` and `--plants` (3), `new-ground/water.cjs` (2), `new-ground/crumbs.cjs --prove` (3), every fault seen red. `night.cjs` (1) in the working copy.
- `check-new-ground.cjs` had its figures for WALKED, DRAWN and "no worse than now" set anew to C's; the brief's own limits are in the table above.
- Switch off: the same sky as `main`, cell for cell: 1,604 pictures in 27 scenes, STARFIELDPLUS among them.
- On GitHub's computers, on the last code: typecheck, lint, `check-paper-land.cjs`, and the build and start with the switch ON.
- Built and started once more here with the switch ON, in a throwaway clone: 61 pictures of the sky, no error, looked at. It shows the map of galaxies, not the ground.
- `GROUND.on` is off. At rest 0 cells change.

## Decided
- "Slope" for a step is the middle of five by five samples, and the line of a wall goes by the land read as broadly: sample by sample, walls were short bits and posts.
- A wall shorter than about 0.014 radii is not cut at all.
- Steps are carried by tiles one level broader than their map: a fourth of the pieces.
