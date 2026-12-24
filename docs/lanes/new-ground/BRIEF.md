# THE NEW GROUND: one brief from three designs
**OPEN NOW: pieces 0 and A (part 5), and nothing else.** Each later piece opens by a line in `docs/lanes/new-ground/FEEDBACK.md` on `main`. B may open once A is READY. C and all after it wait for Luke's word on the near ground.

**In this folder:** this brief · `STEADY.md`, how to draw so that nothing glitches: **read it whole before A** · `FITS.md`, what each height shows, and the inks: for B and D · `NEAR.md`, the near ground: for C · two sheets, `near-1-before-and-new.png` and `near-2-one-place-four-hours.png`: what C is after. In the text STEADY, FITS and GROUND are the three designers who drew the benches; LIVING GROUND designs the land itself.

Branch `claude/new-ground`, cut from `claude/paper-fast` with the newest `main` merged in. Switch `GROUND.on`, **off** in every last commit. Luke sees a film before it goes on.

**He will see:** the same land, calm when it moves; mountains and valleys as clean light and shade from orbit; each thing in its own ink; and near the ground walls that are made of something, where he can tell what rises, how steep it is, and what stands before what.

**What was wrong with film 4:** every step is the same height, every sheet is one ink, **the walls are stripes made of nothing, and nothing meets anything.**
Luke, 2026-12-23: "definetly progress but it needs much more work ... less glitchy and more suited for what we need" · of the new inks: "its good i like the colours, i think at a certain zoom level we can have a more cartographic look" · "at the very ground level the geometry has become hard to make out again, it is a problem if we are going to be interacting with life on the ground that itself will also be interacting with the world emergently". He doesn't write code and judges by looking: it must read at a glance, with strong contrast.

**And of today's ground, on the film of the zoom down to a river (Luke, 2026-12-23):** "the hand on the world film shows a lot of problems with the terrain, when zooming in a lot of structure changes and pops in, and seemingly the geography is not very intelligent yet".

# THE THREE LAWS. Everything below serves them; where a number fights a law, the law wins
1. **ONE LAND AT EVERY HEIGHT.** What is large enough to be seen from a height is there, in the same place and of the same kind, at every lower one. What is too small GROWS in (a line, then a band, then banks); it never appears. **Nothing one has seen goes away as one comes nearer.** So walls that shrink away over two seconds break it as much as a jump does (seen in one of our own films), and so does fine grain that turns into great patches. LAND BY RAIN 3 has this law for heights and rivers; here it is for the drawing.
2. **AN EDGE MEANS SOMETHING.** One thing ends and another begins, or the land really falls. Never because a height was passed.
3. **NEAR THE GROUND FORM COMES FIRST.** What rises, how steep, what stands before what.

What law 1 asks of the parts below:
- **The broadest map that shows a thing settles it** (STEADY). A finer map may move its border by a couple of cells and add what was too small. It may not take away, nor add, a piece that would have been 60 cells on the broader one. That goes for kinds, water, and which side of a step the land lies on. Today each map asks the world's formula by itself, more or less broadly, and they answer differently.
  *For kinds, drawn and measured (FITS, `familyAt` in `Temp/paper-fits/land.cjs`):* where the coarser land is plainly one family over about six tenths of the round about, a finer look puts detail in and never overturns it.
- **Lakes and rivers come from the world's own list, by size,** never from whether a sample happened to fall in one. A lake is drawn from the height where it is 3 x 3 cells, and from there down always. The list is the land's to give (LAND BY RAIN 3); the drawing only reads it. **Rivers have one law with its numbers: `FITS.md`, part 9.** A river is a line, its width going evenly with its size and with nearness, until it is wide enough to be water with banks; never thinner as one comes nearer, and always whole to the sea. Where snow lies all year it is ice.
- **Which side of a great step a place lies on is ONE function of the place, for every tile, the broad ones too:** the land's height read at 0.0014, asked at each of the tile's own places (STEADY's words; **not drawn yet**, and the broad tiles bake longer for it, on the helpers: not timed). Then a tower is there from every height it can be seen from, or from none.
  Tried and thrown away, both drawn by STEADY at no other cost and as steady as before: the same height taken from one map only by the tiles as fine as it (`net4`: broader tiles are drawn too, show the tower, and it is still lost); the side handed down from the broadest map (`net5`: no wall lost, but the peaks' tops are gone at every height, for nothing small can grow in).
  Near the ground such an edge is long and smooth: right for a grassed bank, wrong for rock. Rock gets its bends from the blocks, moving the edge ON THE LAND once, the same for every tile (not drawn either).
- **Every "how much of it is there" goes one way on the way down, up only.** A wall, a wood, a river, a dune field may come in; none may fade out again. Whether a thing is there at all is asked of the land once, from one map, never again at each height.
- **Where a thing is too small to draw, what is drawn is still true of it:** a wall is the shade it will stand in, a brook the damp ground along it, a wood its share in the ink of its place.
- **A wood is drawn as soon as it is 16 cells,** and before that as its share in the tone of its country; never from a fixed height on. Ask `COVER` at every height.
- **The level lines of the map band do go away again.** They are a way of drawing, like an ink's strength, not a thing on the land, so they may come and go, evenly and in place; the land under them may not. Whether Luke sees it so is asked with piece H.

# 0. THE FIRST QUESTION: COST
**The aim, judged at DOT SIZE 5, 384 x 216, on Luke's laptop: the WHOLE picture 9 ms in the middle, 13 for one in twenty, standing and moving.** You can't time there: ask in your report, and the coordinator runs your `laptop.cjs` and answers in FEEDBACK.md. On your own machine only old against new in ONE run counts, never a figure alone.
Known so far there, whole pictures, middle / one in twenty (PAPER STEADY; baking left out of the net's column only):

| | with the net of part 1 | newest paper | readable | aim 9 / 13 |
|---|---|---|---|---|
| green 1.012 | 8.4 / 9.2 | 9.7 / 16.2 | 8.8 / 12.0 | inside |
| green 1.05 | 8.8 / 12.3 | 7.6 / 9.2 | 6.5 / 9.3 | inside |
| green 2.2 | 4.4 / 5.6 | 5.7 / 7.9 | 3.8 / 4.7 | inside |
| sand 1.012 | 8.2 / 11.4 | 7.3 / 10.5 | 8.4 / 12.0 | inside |
| **sand 1.5** | **12.3 / 15.1** | 7.4 / 11.0 | 4.8 / 7.6 | **over** |
| **coming down, green** | **14.4 / 32.8** | 10.5 / 26.7 | 7.3 / 20.1 | **over** |

The net buys steadiness at about today's price, not speed; it is inside **without any of `NEAR.md`'s borders and without kinds**, and with almost nothing to spare. **But great steps cost 2 to 18% LESS than today's even sheets, by view** (timed in one run on one of GitHub's computers): there are fewer edges. On sand at 1.5 the net sets down 16,300 pieces with them, not 21,900. So the word on whether this can be afforded comes after pieces A, B and C's great steps, not after A alone.
1. **Sand at 1.5** sets down 22,000 pieces, mostly scraps of light. First: clean on the land (no light under 40 cells, 60 from COUNTRY up; no kind under 16).
2. **Coming down:** the net itself is 7.6 / 12.3 of it; the other 7 ms nobody has looked into. The bench bakes on the page's own thread where the site has helpers: measure with them before mending anything.
3. The engine's own six-cell samples still run underneath. How much falls away without them isn't measured.
4. Then: patches 0.4 of a level wider (measured: 4 to 21% less) · a corner shared by four patches set down once · neighbours of one ink and one height joined.
5. **Count the pieces in every check:** these pictures set down 5,000 to 22,000, and about 12,000 is where the aim is gone (worked out, not tried). Each border of `NEAR.md` (rim, foot, bank, lip, block, wood) adds some, so each comes in with its count and its milliseconds, in the order of part 5, and what can't be paid for is left out: first the worn rims and damp feet, then the second size of blocks. The great walls, the three lights and air stay.
6. If that isn't enough after C's great steps: the snips are triangles with an ink, and OMEGA already has a hidden WebGL2 canvas in its worker (`app/lib/backdrops/cyclical/gpu-gravity.ts`) with a way back to the processor. Untried. **The coordinator's to open: stop and report.**

**Where each cost may lie.** Once in a tile, on the helper threads: heights with steps and dunes in them, inks, broad light, how near water is, cleaning. Each picture: set the snips down, then air and hour over the ink. When the sun has moved a step: light and shadow, a few tiles at a time. Every noise and every "how wet is it round here" of my bench belongs in the tile.

# 1. ONE WAY OF DRAWING: THE NET LIES ON THE LAND (PAPER STEADY)
Half of today's flicker comes from asking the land on a net pinned to the SCREEN; the other half from decisions that depend on the view. **The net lies on the land, not on the screen.** The land's tiles are cut in sixteen patches a side. A flat patch is one piece of paper. One with a border in it is snipped straight through where the border crosses its sides. The snips are kept with the tile; a picture only sets them down, nearest first, each column of the picture filled upward once.
1. **An edge is a place.** Never decided by the camera, the screen, the column, or what is drawn beside it.
2. **Nothing walks.** A new edge rises where it belongs. No edge is born from another.
3. **One map glides into the next,** by how far off the land is and nothing else. A tile keeps its parent's heights at its own places and goes evenly from those to its own. Never two maps at once.
4. **What can't be drawn steadily takes the ink round it, by degrees.** Never a dash, never a hair.
5. **At rest nothing changes** but what the world changes.

**One function for every border:** a number that lies smoothly over the land, and the value to cut it at. Height, shore, shadow, light, and each kind's share of a place. Kinds are shares of a place, gliding like the heights. Great steps: the heights to cut at are any list, and a ledge rises where it belongs (2). Lip and foot are a wall's first and last rows. A kind's thickness is added to the drawn height, so its edge stands by itself. Cleaning is done on the land, when the tile is baked, with a margin so that no joint shows.
**A piece is not level where a step only half stands: each corner has its own height.** Two neighbours share their corners' heights, so nothing opens between them.
**A wall is the gap a step leaves in a column, and only if the land's own rise there accounts for at least half of it.** Else it is a column some nearer patch missed, and it takes the piece's own ink; without this, grass had dark posts on it.
**One thing alone belongs to the view:** the darker edge where one hill hides another (`NEAR.md`, 8). It isn't let off the check: measure with it on and off, and give both.
Code to read, never merge: `Temp/paper-steady/net3.cjs` (with great steps; `net2.cjs` is the one before) on `claude/think-paper-steady-853335`, 0161a419 or later. **Two traps, an hour each:** patches go in order from the place the picture's COLUMNS run from (where a line from the eye straight down the screen meets the land), not from the place under the camera. Which side of a snip is nearer is asked of its line, carried on to that same place, not of the slope. **Don't copy from its pictures:** the fence of posts on the far right shore; the night line in small squares; a kind's border going by whole patches.
**What of `paper-fast` stays:** `paper-sheet.ts` (the smooth ground over a tile, and the `COVER` door), `paper-shadow.ts` whole, `tiles.ts`, the helper threads and `paperAhead`, `inkOf`, `cool`, the haze and the lake's three depths until part 3's inks come, the switch, `trip.cjs`, its checks on work, sun, lake, night, cloud and depth. **What goes once Luke has said yes to the new film:** `samplesOf`, `paperHeights`, `patchOf`, `landBlock`, `sheetsBlock`, `mixedBlock`, `waterBlock`, `crestBlock`, `shoreWall`, `paperStand`, `drawWalls`, `split`, the fifth heavy line, `paperRise`. **Careful:** clouds, glints and the second sun read the engine's six-cell samples; they keep them.

# 2. WHAT IS SHOWN AT EACH HEIGHT (PAPER FITS)
By how much ground one cell covers (`fp`, radians), never by the camera's height; one band goes evenly into the next.

| | GLOBE over 0.002 | COUNTRY to 0.0004 | VALLEY to 0.0001 | PLACE under 0.0001 |
|---|---|---|---|---|
| Answers | which world? | where shall I land? | what is this place? | what lives here? |
| Shape | three lights | three lights | and long shadows | and walls that stand |
| Great steps | none: shade | grow in out of the shade: none at 2.5 cells tall, whole at 5 | all that are 24 long, decided when the tile is baked | all |
| Beds in a cliff | no | no | no: plain rock | from 9 cells tall |
| What covers land | families first | each kind | each kind | with thickness |
| Rivers (`FITS.md`, 9) | a line, the greatest | a line, smaller ones evenly | water with banks once 2.2 samples wide | with banks |
| Shore | pale rim | pale rim | rim | rim and damp foot |

- **Three lights:** the slope read broad (seven cells to each side from orbit, five near the ground, never finer than 0.00036). Counted 6 times steeper from orbit, evenly down to its near figure by `fp` 0.0004 (`NEAR.md`, 5). The sun no higher than 40 degrees for this alone.
- **Smallest shapes, in cells:** ground 16; light or shade alone 40 in PLACE and VALLEY, 60 from COUNTRY up, where the relief is counted steeper and small valleys would speckle; a line 2 wide. What matters (a lake, an island, a village) never goes: 3 x 3.
- **The map band** is COUNTRY (piece H; **closed until Luke has said yes to a still**). Maps whose cells are 0.0005 to 0.002 wide. One line to every 0.18 of height, the same on every world; each fifth heavy (three cells, 2.3 times darker than its ground; the others two cells, 1.75). ALL lines of the band come from ONE map of the land (samples 2^-9 of a face apart), its heights read twice broad, so a line is one curve for good. None where they would stand nearer than 6 cells (a heavy one 2), none where the land is nearly level (over 60 cells apart). In the band the three lights go at about half strength and the ground a tenth paler; a second line runs in the shallows along each coast. It comes and goes with the maps' own gliding. No thin winding line anywhere else, near or far.

# 3. THE INKS (PAPER FITS, with LIVING GROUND)
In `FITS.md`, part 2. For piece D. Until then today's inks stay as they are.

# 4. THE NEAR GROUND (GROUND)
In `NEAR.md`. For piece C. What A must leave room for: the heights to cut at are any list, a piece's corners each have their own height, and a wall is the gap a step leaves.

# 5. THE PIECES. Each its own switch, its own push, READY before the next
**OPEN: 0 and A.** CLOSED: B to H, until FEEDBACK.md says otherwise, piece by piece.

| | Piece | He sees | Gate |
|---|---|---|---|
| **0** | The night alone: `globe.ts` takes `starPal` the moment `starIn > 0` and drops `darkInks` at the same moment (15% of the land in one picture). Mix one into the other by `starIn`. If the ground that is live has it too, say so in the report and change nothing there: that is another push | no jump into night | that jump gone, by the meter |
| **A** | The net, with today's steps, inks and beds on it, and its speed. A step comes in by rising in its place (`split` goes), and the land is as tall from everywhere (`paperRise` goes) | the same ground, calm | 9 / 13 on the four views inside today; sand 1.5 and coming down reported, measured with the helpers working; small pieces cleaned; part 7's limits, and where STEADY's own bench misses one, no worse than the bench, said plainly. ONE LAND is counted and reported from A on; its limits are a gate for walls at C, for kinds at D, for water at F |
| **B** | Rings off, three lights | mountains as light and shade | A's time kept |
| **C** | Great steps, their walls, lip and foot; peaks; dunes | a near ground one can read | **the word on cost: 9 / 13 on every line of part 0,** pieces counted. Over: stop and report before the graphics card |
| **D** | Inks; water last; families from orbit | woods, grass, bare land, each its own | contrast table met |
| **E** | Air, dusk, moon, second suns; a night one can read | depth | still 9 / 13 |
| **F** | Shore's rim, rivers, banks; worn rims, damp feet | things meet | |
| **G** | Thickness: woods, snow, marsh; NEW for what has changed | what lives there | with the first thing that changes land |
| **H** | The map band | a map, openly | Luke's yes to a still |

C needs B. `bedAt` comes in whenever CANYONS lands. For A, measure first with the bench as it is, then build.

# 6. TRAPS WE FELL INTO
- "How near is water" asked in jumps: walls and woods came and went along the shore as posts. A pond is narrower than a broad reading sees: ask it finely too, let the land come down to it evenly, and give it a low bank (0.014), or it stands in a fence.
- A step that lowers the land beside a lake: the lake stood over its own shore. Water keeps its own height.
- A frozen sea drawn as open water because it was prettier.
- Blocks that change size at a line. Tidying by the picture: my bench does it (`tidy`), the engine must not.
- Lighting hills by too fine a slope: mottled woods, hatched cliffs. Broad, then broader.
- Straight light falls off again past a slope of one, so the steepest sunny hillside wavered between three tones, as crumbs. For the light alone the slope is held at one, its direction kept (FITS).
- Two maps' inks mixed while they glide. One cell, one ink: each map votes, by how much say it has.
- Two maps fading into each other: a double picture. Edges without a firm place drawn fainter: more come and go.
- The close look should come in from 0.045 radii up, but what it reads is only filled from 0.03, so it arrives in one picture (15% of the ground). The mend is one line in `globe.ts`, `closeIn = 1e-6`, on `claude/new-worlds` 6513e74e, there for three kinds of world only: this ground needs it for all. (It is a fault of the engine's six-cell samples, which the net doesn't read for the ground: look whether anything left still does before mending it.)
- Reading a pass off a log cut short by a pipe: the pipe hides the exit code.

# 7. PROOF (each with a planted fault, seen red)
- **Time:** the lines of part 0 on his laptop, asked of the coordinator in your report.
- **Motion:** STEADY's `meter.cjs` and `run.cjs` from 0161a419 or later (before it, a tall wall's rows were told to it wrongly), on film 4's three flights (green, sand, evening; `run.cjs` flies them), old and new in ONE run. POP and BLINK in % of the land, WALKED in % of the edges. No eye has judged these limits.

  | | orbit to 0.3 | 0.3 to 0.05 | under 0.05, moving | sliding low |
  |---|---|---|---|---|
  | **LIMIT, every world and hour: POP / BLINK / WALKED** | **0.9 / 0.05 / 3.5** | **1.0 / 0.1 / 4** | **0.8 / 0.1 / 2** | **0.25 / 0.03 / 2** |
  | POP with great steps: green / sand / evening | 0.73 / 1.32 / 0.85 | 0.45 / 1.11 / 0.45 | 0.38 / 0.51 / 0.66 | 0.28 / 0.25 / 0.24 |
  | WALKED with great steps | 3.1 / 4.8 / 11.4 | 3.9 / 2.9 / 6.6 | 2.3 / 2.3 / 2.7 | 1.9 / 1.2 / 2.0 |

  So the bench itself still misses them: sand from higher up, the evening from orbit (thought to be the night line, not shown), and great steps by a little low down (the wall that changes tone is one cause seen). Beside them always DRAWN (cells next to another ink), or an empty picture passes: for A and B near the ground at least today's, green 14.5 and 10.9, sand 7.1 and 5.9. From C on there are fewer edges by design (green low 10.2): there ask the judge below. At rest with the sun held, two pictures a second apart the same, cell for cell. Plants, each red: order by the place under the camera; a wall's light by screen column; `split` back; one map swapped for the next at once; the night by a switch.
- **ONE LAND, over a whole fall,** in two halves, for the meter can't see a slow loss.
  *By count, on the maps, not the picture:* from orbit to the ground, every piece of a kind, lake, island, river and wall that is large enough to be drawn at one height is looked for at each lower one. It is there, in the same place, of the same kind (from orbit: of the same family). None lost. Its "how much is there" never falls. **And the other way round, what COMES:** no piece that would have been 60 cells above appears from nowhere (Luke's "pops in"). FITS' first form of it, `Temp/paper-fits/one-land.cjs`, one place on one mild world of grown land, families (wood, open, bare, cold, water), the finest pieces left out:

  | cell, radians | 6.3e-3 | 3.1e-3 | 1.6e-3 | 7.8e-4 | 3.9e-4 | 2.0e-4 | 9.8e-5 |
  |---|---|---|---|---|---|---|---|
  | still the same one scale finer: before the rule | 100 | 98 | 87 | 94 | 91 | 100 | 100 % |
  | with it, on the land of its last film | 98 | 98 | 95 | 92 | 100 | 100 | 100 % |
  | and grown in as river or marsh | 2 | 0 | 1 | 5 | 0 | 0 | 0 % |
  | river still river one scale nearer | 100 | 100 | **84** | 100 | 100 | 100 | 100 % |

  The 84 was real: at 1.6e-3 the coarse land's rivers gave way to the finer land's. **Under the law of `FITS.md`, part 9, on LAND BY RAIN 3's rivers, three worlds: 99.9 to 100% of river still there one height nearer, at the worst height 97.2%.** Gate for F, proposed from those three worlds: stays 97% and thins 3% at every height, loose cells under 0.2%, and from one height to the next at most 1.7 times as much river. Not yet seen moving, not timed. **Which rivers are drawn goes by nearness alone, never by an angle;** seen flat a river only grows fainter. (By the slant, 0.8 to 1.2% of the rivers in view went at each step down although one came nearer.) Its proof: the look turned 60 degrees in twelve steps at three heights, no piece of six cells or more goes. Whole pieces lost (an earlier count): 5 of 67 before, 2 with it, no lake. It compares each scale with the next, not with all lower ones, and one place is not a proof: ask it on twelve worlds of each kind.
  Limits: no piece over 60 cells lost, none come from nowhere, nine tenths of its ground still of its kind.
  *By count, on the pictures:* STEADY's `Temp/paper-steady/kept.cjs` (its branch), both ways, each picture against the one from half as high; it sees what a hill hides. It asks walls only whether they stand, so add: from half as high a wall is taller in the picture, never shorter, unless a nearer hill hides it.
  **Where `net3` is today, three falls (green, sand, ice): 10 pieces lost (4 water, 3 land, 3 walls) and 11 come from nowhere, 10 of them water, all from above 0.1 radii;** one thing may be counted twice. Kept at the worst step: land 92.8%, walls 92.2%, water 85.5%. One you can see: a tower on a mesa stands at 0.024 radii and is gone at 0.012. Not run on `paper-fast` or on grown land: run both first. Plants, each red: one lake left out of the finest map; a wall that fades out again; woods that come in at a height and not by their size.
  *By eye:* the fall as a film at half speed, twelve stills side by side, and in words for each pair what came, what grew, **what went.** Anything in the last column is a fault.
- **STEADY's twelve faults:** one still each from the same seconds of the film, old and new. In `paper-fast` as it is, eleven of them are still there, in whole or in part; the third (walls swapping light and dark) is cured.
- **Form:** FITS' judge (`Temp/paper-fits/judge.cjs` on `claude/think-paper-fits-48e9d8`: SEEN, HONEST, UP, FAR, WALK) on the bench's views, new against today (from C on). **Report its marks; Luke's eye decides.** On FITS' joined bench it gave new against old only UP 0.46 and 0.44 against 0.44 and 0.40, HONEST 0.57 and 0.61 against 0.54 and 0.57, SEEN the same; two blind viewers told height and slope nearly always right in both, and near from far no better than by guessing in the new one. So near against far needs `NEAR.md`, 8.
- **Steps:** none where the broad slope is under 2.1. A wall only where the land falls or a bed is cut.
- **Inks:** contrast over 60 worlds of all kinds. No kind by red against green alone.
- **Off:** `main`, cell for cell; STARFIELDPLUS always.
- **Eyes:** BEFORE beside NEW from the same places, each looked at by itself at full size: green, sand, ice, volcanic, airless; near, standing and higher up; noon, dusk, moon. Say in words what is worse than before.

# 8. RULES
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Never push `main`; no pull request; no database; no artwork by code: ground, patterns, light and lines, never a picture of a thing. Never merge a thinker's bench. Your own machine for every test. New files under `Temp/` need `git add -f`. A build with the switch ON before READY. Red twice on the same thing: stop and report. Read `docs/lanes/new-ground/FEEDBACK.md` on `main` whenever you push. Write what is not finished or not proved as plainly as what is. Per piece a short `REPORT-<letter>.md` with what looks wrong, stills, and a film (`-crf 16`, under 25 MB), looked at still by still first. Last commit's subject: **NEW GROUND <letter> READY** (piece 0: **NEW GROUND 0 READY**).
