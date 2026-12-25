# THE BALL AND THE MAP: report

**Kept:** the line's ground, heights, kinds and coasts; its shading toward night; a line of air on the rim. **Better:** the ball is a printed map: sixteen inks, three lights, hard edges, a pale rim round every coast, three calm sheets of sea.

`stills/1-ball.png`: left the bar, right now, cell for cell. (Another world than the bar's, so other coasts: the board's own world, landing and hour.)

`stills/2-map.png`: the same for the map: its lines, its softer land, its rivers.

## What isn't right yet
1. **The strip of meadow beside rivers in dark woods is missing** from the ball and on the map. The shares have it only from level 3 on (a cell under some 1,800 m); there it shows. I drew none of my own.
2. The heavy fifth line is as thin as the others and only darker, as the brief says ("a cell wide"); in the bar's own pictures it looks wider.
3. The rim of air is a little wider than the bar's single row of cells: it is the line's own, less what lies straight under one.
4. The fall has not been filmed yet (step 3); its cost is not reckoned yet (step 4).
5. **`origin/main` of 12:05Z is not in.** It clashes with `land-record` in `terrain/globe.ts`, `terrain/read.ts` and `Temp/check-terrain-dusk-sea.cjs` (two ways of counting a world's kinds): both are other lanes' work, and I didn't guess. Main as of 11:37Z is in, and `land-record` as of 12:01Z.

## Counted
"Crisp": of 100 places where a picture changes by over 40 of 255 within four cells, in how many one single step holds nine tenths of it (`Temp/ball-map/edges.py`). That is a count of my own: the brief's 15 of 100 names no rule I could find, so compare within this table only.

| | the bar | the line before | now |
|---|---|---|---|
| ball | 71, 70 | 21 | 63, 65 |
| map | 70, 73 | 34 | 67 |

## How
- `terrain/round/paper.ts`: the table (turned with the sun's heat by `litBy`), family first and then kind out of a sample's shares, detached crumbs of four samples and fewer gone, a second skin (the sheet: ink, broad slope, way to the coast) for levels 0 to 3, and the look.
- An ink is a number and is never averaged: a look weighs the four samples round it and the parent's four, and takes the leader. Edges are torn by moving the place that is asked, so a border bends and never breaks into crumbs.
- The three inks of a kind are worked out beforehand; the look only picks one.
- "6 times too steep" is read as six times what is drawn (which is ten times true from orbit): so the bar's own shares come out: on open ground 16 to 19 of 100 cells in shade, 64 plain, 17 to 19 sunlit (the bar's soil: 14, 73, 13); snow, which lies on mountains, 47, 24, 29 (the bar's: 28, 45, 27).
- **Rivers:** a square keeps the step from each sample to its nearest river, which goes evenly through nothing at the river's middle, so one smooth reading finds a line far narrower than a sample. Levels 0 and 1 had no rivers at all: they are collected once from level 2 (`Temp/ball-map/courses.cjs`, 35 s for a world).
- **Lines of height** are all told from level 1, read over some 90 km, so a line is one curve for good.

## Every line touched, for the lanes beside this one
- `words.ts`: one import; `patches` moved, unchanged, into a constant `PATCHES` just before `landF`; in `PROGRAMS` two entries, `sheet` and `paper`.
- `round.ts`: one import; in `Look` `paper`; in `card` `sheet`, `sheets`, `sheetFrame` and where they are made; in `bake` the fourth byte of the kinds and the block before "The skin itself"; the new `onMap`; in `land` the sorting (nodes by drawing, then by mesh) and the loop over the two programs, in which the line's own part stands unchanged.
- `round.ts`, since: `ways`, `wayFrame`, `broad` beside the sheets, `broadAt`, the fourth number of `places`. `words.ts`: `ways` and `broad` in `PROGRAMS`; the map's own corners hand on `vLie`.
- `look.ts`: one import, `paper` in what `lookOf` gives. `squares.ts`: `Square.paper`, `Square.courses`.
- `Temp/round-ground/world.cjs`, `stage.cjs`: the bench hands each square's inks over.
- **How the two lines were joined** (`land-record` and `round-ground`): both sides kept; the kinds and cuts of the one, the shade square, the small grain picture and the looked-up squares of the other.

## To run it
`node Temp/ball-map/eyes.cjs` once (the land; four minutes), then `node Temp/ball-map/still.cjs ball,map [--was]`, some ten seconds.
