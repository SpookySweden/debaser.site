
# THE DARK FROM ONE SIDE: a film in three seats (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies (the map) into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

**His words (24 December):** "the universe doesnt yet feel to scale".

**What is live.** After minute 36 the universe draws in. A dark spreads over the map from one of its own black holes (`cyclical/drawing-in.ts`, `rim-look.ts`); from 51:00 the screen is black and the corner says `POINT B: ONE HORIZON HOLDS EVERYTHING`; from 55:48 the crunch's lights come up out of the black; then the crunch and the opening.

**What this film shows beside it, for him to choose.** The dark doesn't start inside the map. **The map is one patch of something far bigger, and the dark is the edge of a thing wider than the whole map, arriving from one side:** the patch slides that way, faster and faster, and a long, nearly straight edge of dark comes in over that side. From 51:00 on both films are the same picture. It is a film: nothing here goes on the site, and what is live stays live until he has chosen.

**Branch** `claude/great-horizon-film` from the newest `main`. One switch, `GREAT.on`, true on this branch only. With it off every picture is `main`'s.

# The sizes it must make felt
| Thing | Its true width | On the whole map, 480 cells wide |
|---|---|---|
| The dark that arrives | more than 3 maps | its edge runs the whole height of the picture and is nearly straight: over the map's height it bows by 1 in 100 of the map's width |
| The map at its widest | 93 billion light-years | the picture; one cell is about 190 million light-years |
| A galaxy | 100,000 light-years, a 900,000th of the map | one cell: drawn about 2,000 times too large, so that it can be seen |
| A galaxy's own black hole | under a hundredth of a light-year | a disc a few cells wide: a mark, about a hundred billion times too large |

So the edge has to read as belonging to something of another order than anything else on the map: straighter than any shape on it, longer than the picture, and taking everything. It must never read as one of the map's holes grown large.

# What he should see
Minutes of a 60-minute cycle; his CYCLE 10 in brackets. LEFT is `main`. RIGHT is this branch.

| When | The whole map (key W) and the resting map | Inside a galaxy, looking the way the dark comes from | From a world of that galaxy |
|---|---|---|---|
| **15:00 to 36:00**, the long middle | cell for cell `main`'s. Nothing marks any side | far galaxies within 60 degrees of that way are one step warmer in colour. Nothing else. (The faintest thing here; say in `FILM.md` whether anyone could see it) | the same night as `main` |
| **36:00 to 41:15** (6:00 to 6:53) | **no dark anywhere.** Everything slides one way, slowly at first: a fiftieth of the map's long side by 40:00, a thirty-fifth by 41:00. What reaches the near side goes faint and red and is gone. Nothing comes in on the far side: its soft end moves inward and leaves quiet dark behind | far galaxies creep across the sky towards that way. Straight along it a small patch of sky has none | the same, smaller and fainter: far galaxies stay specks |
| **41:15 to 50:42** (6:53 to 8:27) | **a long, nearly straight edge of dark comes in over the near side and crosses** (it stands on the map from about 42:05). Ahead of it galaxies dim, redden a little, turn to lie along it and are drawn out; the dust thins; each hole just ahead goes dark first and joins it. The edge is about 15, 30 and 50 in 100 of the way across at 45:00, 47:00 and 49:00. The slide speeds up; the quiet dark on the far side is 8, 13 and 21 in 100 wide | the patch with no far galaxies widens to 84 degrees across and no more. Far galaxies just outside its rim are redder and bent into short arcs along it. When the edge has passed your galaxy nothing happens to it: its suns stay. Then the rest of the far sky thins to nothing | one side of the night has no smudges; later the rest go. Your own galaxy's band stays to the end |
| **50:42** (8:27) | the last galaxies go, about 70 in 100 of the way across | only your own galaxy | only your own galaxy's band |
| **51:00 on** | **the same as LEFT, cell for cell:** black, the line `POINT B: ONE HORIZON HOLDS EVERYTHING`, the first lights at 55:48 | as `main` | as `main` |

# Do

## A. The map (`cyclical/drawing-in.ts`, `rim-look.ts`, `sim.ts`, `survey.ts`)
1. **`GREAT = { on: false, from: 0.688, drift: 0.3, driftPower: 1.3, bow: 3.2, tilt: 20, reach: 0.5 }`** in `drawing-in.ts`.
2. **The way.** `greatWay(cycle)`: a unit way on the map, `(side * cos(t), sin(t))`, `side` 1 or -1 and `t` within plus or minus `GREAT.tilt` degrees, both from `hash(CYCLICAL_SEED, 61, cycle.u, cycle.n)`. The NEAR side of the map is the side it points to. Exported: part B reads it.
3. **A place's depth, on the map as a plain oblong.** No shortest way round: `x` in 0 to `W`, `y` in 0 to `H`, as the end places already are. `u = (x - W/2) * wx + (y - H/2) * wy`; `v = (y - H/2) * wx - (x - W/2) * wy`; `uMost = (W/2) * |wx| + (H/2) * |wy|`. `depth = (uMost - u) / (2 * uMost)`: 0 at the nearest corner, 1 at the farthest. **The bow:** the edge is an arc of a circle `GREAT.bow` map widths in radius, its middle ahead of its ends: `depth += (v * v) / (2 * GREAT.bow * W) / (2 * uMost)`. Divide by the greatest value this has at the map's corners **taken with a depth of `H`** (the eight corners with `z` = plus or minus `H/2`, where `z` enters only the bow, as `v * v + z * z`), so that no date on the map moves when the map later gets a depth. On the flat map the farthest corner then comes out a hair under 1, as `farOf()` already has it.
4. **The edge's way and date, when `GREAT.on`.** `edgeWay` = `farOf() * depth`, less the reach towards the nearest hole as now, but with `GREAT.reach` for `REACH_OUT.share`, the plain distance for the shortest way round, and every hole counted (there is no heaviest). `edgeDate(d)` = `byClock(GREAT.from, min(1, d / farOf()))`; `edgeAt` likewise starts at `GREAT.from`. `coastWay`, `insideAt`, `shownAt`, the band, the strokes and the dust's thinning then follow by themselves: don't touch `rim-look.ts`'s looks (`BAND`, `GOING`).
5. **Every hole joins.** `joins[h]` is the edge's date at hole `h`'s end place, for all of them. `heaviestOf` is not asked; in `rim-look.ts` no hole is spared, none is a twin and none goes last (`goesOf`, `leftAt`): each goes at its own joining over `JOINED.fade`, and the map is black from the last date. `momentsOf.firstJoin` is the least of them.
6. **A hole's hold doesn't cross the map's edge.** In `byEdgeOrHole`: if the shortest way from a galaxy's end place to its hole's crosses an edge of the map (it differs from the plain distance) and its own date would be after the turn, it has no hole's date: the edge has it.
7. **The slide.** `driftAt(f)` = 0 to the turn; then `GREAT.drift * W * s ^ GREAT.driftPower`, with `s = (clockAt(f) - clockAt(WIDTH.turn)) / (clockAt(LAST_SWALLOW) - clockAt(WIDTH.turn))`; held from `LAST_SWALLOW`. No speed at the turn; its speed only grows to 50:00. Everything the map draws (galaxies, dust, holes, strokes, what is pointed at) stands `driftAt(f)` along `greatWay` from where it would. **From the turn to 51:00 the map does not go round:** nothing is drawn a second time, what slides out on the near side is gone, nothing comes in on the far side.
   - **The crude way is allowed for a film and asked for first:** draw the picture as `main` does, then move it by the slide in whole cells with no wrapping and leave empty what it uncovers. The corner's words are laid on after, unmoved. Dates never read the slide: a galaxy's date is by its end place, as now.
8. **The edge of sight (goes together with `claude/no-bars`).** That lane takes the dotted frame and the dimmed copies out of the whole view and lets the universe grow fainter and redder over the last tenth of the way to its edge, in single dots, with no straight run. Here, one rule joins the two: **after the turn a thing is as faint as the fainter of two places: where it stands on the screen now, and where it would stand had nothing slid.**
   - Near side: a thing slides out through the fade and is gone without a pop.
   - Far side: the map's soft end slides inward with it, so the emptied side has the same soft, dotted end and never a ruled line.
   - The edge of dark comes up out of that fade on the near side, so nobody sees it "enter".
   - It holds in the resting view too after the turn, where the far end slides into sight late.
   - If `no-bars` is on `main` when you start, use its fade as it is, in one function taking a place. If not, write that one function yourself (`sightFade(x, y)`: 1 inside, down to 0 over the last tenth towards each side, rounded at the corners, dithered) and leave the whole view's frame and copies out on this branch from 36:00, so the film doesn't show them. Either way: one function, so the two can be put together in a line.
9. **The join with what is live.** The slide, the missing wrap and `GREAT`'s dates end at 51:00 (f 0.85), in the black where nothing is drawn. From there every picture is `main`'s: `ENDS.rise` at 55:48, every hole back under the rising lights as `main` has it, the crunch, the opening. No word in the corner changes.

## B. Inside a galaxy (`cyclical/websky.ts`, `starfieldplus/nightsky.ts`, `cyclical/dive.ts`)
1. **The way in the sky:** `skyWayOf(...)`, the direction `websky.ts` `skyOf` would give a galaxy standing ten map widths off along `greatWay` from the one entered (its own turning, nothing new). The same way from every galaxy on the map, within a degree or two.
2. **Every far galaxy of a sky goes by these, of both kinds** (the map's own neighbours from `skyOf`, and the small far ones of `nightsky.ts` `drawSmall`). `D` is the edge's date at the entered galaxy's end place (`edgeDateAt`), whichever way that galaxy itself is taken.
   - **The patch:** none is drawn within `half` degrees of the way, `half = 42 * ease((f - WIDTH.turn) / (D - WIDTH.turn))`. So 84 degrees across at `D`, and it stays at 84 after.
   - **Its rim:** within 6 degrees outside it they are 3 of the ramp's steps redder and drawn as short arcs along the rim (twice as long, half as wide).
   - **The creep:** each one's direction is turned towards the way by `20 * sin(a) * s ^ 1.3` degrees, `a` its angle from the way and `s` as in A7: most at the side, none straight ahead or behind.
   - **After `D`:** all of them thin evenly, to none at `LAST_SWALLOW`.
   - **The long middle:** from 15:00 to the turn those within 60 degrees of the way are one step warmer. Nothing else before the turn.
3. **The galaxy you are in is not ended by the edge** (as `main` already has it for what the edge takes): its suns, glow and clouds stay to 51:00. If a hole takes it first, `main`'s way stands.
4. Their size stays under the night sky's own limit at every minute (`starfieldplus/faraway.ts`): drawing in may bring them to three times as large, never more.

## C. From a world
Nothing of its own: the same sky by B, seen through the night sky's law of distance. Check only that no far galaxy is longer than that law allows, at 40:00, 45:00 and 49:00.

# The film
Drawn by the site's own engine side by side, LEFT `main`, RIGHT this, the yellow minute and the corner's line under each, as `Temp/black-ending/film.cjs` does it. The seats inside as `Temp/look-at-it/film.cjs` flies them (`--cycle`, `--dot`, `--world` bring the same place back). Each clip under 14 MB.

| Clip | What |
|---|---|
| 1 | The whole map, universe 420, CYCLE 10 at its real pace, 34:00 to 56:30 (so the black and the first lights are seen to be the same on both sides) |
| 2 | The resting map, nothing touched, universe 460, the same stretch |
| 3 | Clip 1 at CYCLE 60, 40:00 to 51:00, four times as fast |
| 4 | Inside a spiral near the middle of the map that no hole takes before 48:00, looking along the way, CYCLE 10, 34:00 to 51:00 |
| 5 | The same galaxy, turned a quarter round, so the patch stands at the side of the picture |

**Stills, large labels:** clip 1 at 36:00, 39:00, 41:00, 42:00, 43:00, 44:00, 46:00, 48:00, 50:00, 51:00, 55:48, 56:30; 44:00 three times over with `GREAT.reach` 0, 0.5 and 1; clip 4 at 25:00, 38:00, 42:00, 45:00, 48:00, 50:00; a world of that galaxy at 25:00, 40:00, 45:00, 49:00.
**One sheet named SCALE:** the same moment (46:00) at four widths of view: the whole map; the map at zoom 8; at zoom 48, where a spiral is 40 cells; and inside that spiral looking along the way. Under each, in large letters, how wide the view is and how wide the dark is (`MORE THAN 3 MAPS`). The point of the sheet: at every width the dark is wider than the view; at zoom 48 it has no edge at all, the galaxies on the screen dim together.
**Captions are the film's only new words.** Nothing new is written in the site's corner.

**`FILM.md` says plainly:** which side the dark comes from in 420 and in 460; from which minute the slide can be seen at CYCLE 10 without looking for it; whether the edge reads as a ruled straight line, and from when to when; whether the quiet dark on the far side and the dark on the near side can be told apart (the near side has strokes lying along it, the far side has none); whether the emptied far side reads as "it has moved on" or as "the map is broken"; whether anything pops where galaxies leave; how many galaxies leave on the near side before the dark has reached them; whether the patch in the sky reads as a place with nothing in it or as a drawn disc; whether the warmer side in the long middle can be seen at all.

**Numbers to move if it reads wrong, one at a time, each with a still:** the slide can't be seen early: `GREAT.driftPower` towards 1. The edge reads as ruled: `GREAT.reach` up, then `GREAT.bow` down to 1.6. The dark comes too late: `GREAT.from` down to 0.66 (39:35). The far side reads as broken: `GREAT.drift` down to 0.15.

# Proof
- With `GREAT.on` false every picture is `main`'s, cell for cell. With it true: every map picture before 36:00, and every picture from 51:00 to the end of the opening, in the whole view and the resting view, in universes 420 and 460.
- The slide adds no lit cell: each picture's lit cells are the unmoved picture's, moved, less what left and what the fade took.
- After the turn nothing is drawn twice, and nothing lit stands where the slide has emptied the far side.
- No straight run of equal cells longer than 12 along the far side's end or the near side's edge of sight.
- Nothing the edge takes dims before the turn; none is drawn past its date by more than `BAND.after`.
- The edge's date at the nearest corner is `GREAT.from`, at the farthest `LAST_SWALLOW`; along any line square to `greatWay` dates differ by no more than the bow and the reach allow.
- Inside: no far galaxy is drawn within the patch; the patch is never wider than 84 degrees; before the turn the far galaxies' places are `main`'s.
- **Broken on purpose, each seen red:** the shortest way round left in `depth` (the dark starts in two places); the slide wrapped (galaxies come in on the far side); `driftPower` under 1 (speed at the turn); a hole spared as the heaviest; the fade by the place now only (a ruled end on the far side); the patch grown past 84.
- You can't judge speed: name the views for the coordinator to time (the whole map at 46:00; inside the spiral at 46:00).

# Not this lane
- The line `HOLES AND GALAXIES DRAWN LARGER THAN LIFE` belongs to the lane that has the WHAT IS REAL card: first line of its DRAWN column (`cyclical/real-words.ts`, `realColumns`), once, with no number.
- The meetings of galaxies, the ride that follows a pair, people's own marks, saved scenes: untouched here. If he chooses this dark, each is briefed after.

# How to work
Run tests on your OWN machine; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs`. Before each step merge `main` and read `docs/lanes/great-horizon-film/FEEDBACK.md` if it exists. STARFIELDPLUS, the other background, stays cell for cell (`node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`). New files under `Temp/` with `git add -f`. Never push `main`, open no pull request, change no database, draw no artwork by code. Red twice for the same reason: stop on that one and write what you know. Push within 20 minutes and after every step: part A and clips 1 to 3 first, as one step with its own `FILM.md`; then B, C and the rest. Films, stills, `FILM.md` and `COUNTS.md` in `docs/lanes/great-horizon-film/`. The last commit's subject starts with exactly **GREAT HORIZON FILM READY**.
