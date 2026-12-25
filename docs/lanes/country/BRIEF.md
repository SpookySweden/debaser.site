# THE COUNTRY: the paper map's hand carried down, in the one line
Read `docs/land-goal.md` first, then `docs/lanes/ball-and-map/BRIEF.md`: this goes on where that ends. Branch `claude/country` from the newest `claude/ball-and-map` (which stands on `claude/round-ground`); it ends as a push INTO that line, not beside it.
**Yours:** how the ground is inked and lit where a cell covers some 12 to 700 m, in the same `terrain/round/paper.ts` and its words. No heights, no kinds, no near things, nothing under 12 m a cell. If ball-and-map still works in that file, agree who holds it; one writes at a time.

## What will be seen
From some 3 to 15 km up: **a few great calm pieces of land, one deep blue shade running across all of them with a hard edge, the rims in the last light, a river small on its floor, a paler range beyond.** `aim.png` here is that picture, drawn by a bench with ONE set of numbers on three worlds: a canyon, the fall's own place, a green valley. It is the aim; you bring it, you don't better it. The bars it was held against hang in `docs/lanes/land-board/bars/`: `country-lake`, `long-shadows` (calm, shade as an ink), `country-scale` (size).
**Why it works,** so that you can't lose it unknowingly:
- half the picture is one calm shape; every piece has one ink a side;
- the shade is an INK, not a darker ground: it doesn't care what it runs across;
- small dark woods on wide pale ground: by them one sees how large it all is;
- the range stands over the skyline, as tall in the picture as a near wall.

## The hand, in numbers (from the bench, `Temp/land-looks/country.cjs` on `claude/think-land-looks-near-1225`)
| | |
|---|---|
| **Inks** | the paper's own, as ball and map have them; the two woods one step lighter, or shade and wood are one dark: broadleaf 66 116 62, needle 42 92 76 |
| **Three lights** | the slope read six cells to each side. Against what level ground gets there: under 0.66 shade, over 1.18 sunlit, between them the plain ink |
| **Shade** | 0.52 of 44 60 122 and 0.27 of the ground's own ink. The same for a side turned away and for a shadow thrown. By eye it must be blue, never near black |
| **Sunlit** | 0.96 of the ink and 0.2 of 255 214 160, but never over 240 214 166: on the bench sand came out near white, which is hard on weak eyes |
| **Shadows are thrown,** and long: 60 km and more | by the TRUE land and the true sun, so each falls where it truly falls, however tall the land is drawn. For the three lights the drawn sun stands at atan(tall x tan(true height)) |
| **Water** | one tone; in shade 0.66 / 0.68 / 0.80 of it. A river is drawn where the root of its land is 90 cells: few and sure |
| **Calm ground** | the kind that leads, read three and a half times as broad as a cell; edges torn to one cell, detached pieces under 60 cells go |
| **Small woods** | read apart from the ground and fine: a wood lies ON it. Where the shares say little wood, as many clumps as they say, three to four cells wide, each at its own place for good. Pieces under 7 cells go |
| **Air** | evenly, never in dots: 0.82 x (1 - exp(-(way / 78 km)^1.35)) toward 168 192 226. Near things keep their tone to some 15 km |
| **Sky** | the line's own |

## How tall the land stands
At true height the eye at 9 km is over every peak and no range stands: that is why this view never worked. **Tried, one view at three heights, eye 5,200 m over the ground, 10 degrees down, 60 degrees wide: at 1 the range lies flat like a stripe; at 1.6 it stands; at 2.5 it stands taller and gains little. So take 1.6 up to some 5 km.** 1.6 held on the fall's own place from 6 km as well. From 9 km and higher 2.5 was needed. Build it as one function you are handed: how it goes down to 1 near the ground without a range shrinking as one nears it is being worked out beside you. Standing low and looking nearly level does more than height does.

## Where it begins and ends
Above, ball-and-map's softer land and lines of height go as it says; from there the same inks, the same three lights, so there is nothing to see of a change. Below, from some 20 down to 12 m a cell, the line's own drawing takes over **a node at a time**, never two looks in a cell; the shade's edge must lie on the same ground on both sides.

## In this order, a push for each
1. **One still from 5 km, beside `aim.png`:** inks, three lights, shade as an ink. Within two hours; FEEDBACK. 2. Thrown shadows by the true land. 3. Calm ground and small woods. 4. Air and height. 5. The fall from 100 km to 300 m, 10 seconds: nothing crawls, nothing pops, no range shrinks. 6. Its cost.
Two worlds from the first still on: the fall's own and one with canyons. A law holds on both; a picture only on one.
The board draws the country from 15 km and from 3 km; look there after each push. **If a view got worse, it doesn't go in.** Every report begins: Kept: ... Better: ...

## Never
Even terraces or stepped mountains; one green for all; facets on level ground; patches without a cause; dots in shade or air; brooks painted down a wall.

## Prove (each with a planted fault seen red)
At least 25 of 100 edges done within one cell (the bench has 33) · no cell's ink between two inks of the table before air · a shadow's edge lies on the same ground from 15 km and from 3 km, within two cells of the coarser · the sum of the clumps is the share, within a sixteenth, over 32 x 32 cells · with the sun still and the eye falling no border on the ground moves by over a cell · no dearer than today's land at that height by more than 1.5 ms on the small chip (reckon it, name it; it is timed for you).

## Tried since the first form of this brief
Small woods as clumps by their share, the bluer shade and the paler distance stand in all three pictures of `aim.png` but the last, which is older: all three do what the table says. The bench drew them on a record of the land made beside the line: at the fall's place that record is dry where the line's land is green. Take the look from it, never the land.

## Open, and yours to say if you see it first
Whether shade is blue enough in full shade of a wall · a land wooded all over: there nothing small is left to give the size (the green valley in `aim.png` is weaker for it).

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. Never push `main`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/country/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **COUNTRY READY**.
