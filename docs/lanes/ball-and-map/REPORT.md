# THE BALL AND THE MAP: report

**Kept:** the line's ground, heights, kinds and coasts; its shading toward night; a line of air on the rim. **Better:** the ball is a printed map: sixteen inks, three lights, hard edges, a pale rim round every coast, three calm sheets of sea.

`stills/1-ball.png`: left the bar, right now, cell for cell. (Another world than the bar's, so other coasts: the board's own world, landing and hour.)

## What isn't right yet
1. **No rivers yet** (step 2), so the ball has no blue threads where the bar has some.
2. The map's lines of height, its softer land and the pale line in the water are step 2 as well.
3. The air: the share one looks straight down through (11, 15 and 23 in 100 of red, green and blue) is taken off on the ball, or no ink could be the table's. The rim keeps its own. It comes back evenly from 2,200 to 700 m a cell.
4. No number from a card yet, and none reckoned.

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
- "6 times too steep" is read as six times what is drawn (which is ten times true from orbit): only so do the bar's own shares of light and shade come out.

## Every line touched, for the lanes beside this one
- `words.ts`: one import; `patches` moved, unchanged, into a constant `PATCHES` just before `landF`; in `PROGRAMS` two entries, `sheet` and `paper`.
- `round.ts`: one import; in `Look` `paper`; in `card` `sheet`, `sheets`, `sheetFrame` and where they are made; in `bake` the fourth byte of the kinds and the block before "The skin itself"; the new `onMap`; in `land` the sorting (nodes by drawing, then by mesh) and the loop over the two programs, in which the line's own part stands unchanged.
- `look.ts`: one import, `paper` in what `lookOf` gives. `squares.ts`: `Square.paper`.
- `Temp/round-ground/world.cjs`, `stage.cjs`: the bench hands each square's inks over.
- **How the two lines were joined** (`land-record` and `round-ground`): both sides kept; the kinds and cuts of the one, the shade square, the small grain picture and the looked-up squares of the other.

## To run it
`node Temp/ball-map/eyes.cjs` once (the land; four minutes), then `node Temp/ball-map/still.cjs ball,map [--was]`, some ten seconds.
