# THROUGH THE WEATHER: the first way, in the one line
Read `docs/land-goal.md` first. Branch `claude/weather-way` from the newest `claude/round-ground`; it goes back INTO that line through its keeper (`docs/lanes/the-line`).
**Yours:** two files of your own beside `terrain/round/round.ts`: `clouds.ts` (what is worked out, on a helper) and `cloud-words.ts` (words for the card); named lines in `round.ts` and `look.ts`. Nothing of the land, its inks, its heights, its near things. `climate.ts` and `globe.ts` are read, never changed.

## What will be seen
One falls toward a world and there is weather in between. From above, white fields with dark patches beneath them on the land. Then they get sides and stand up; one sinks between them, a white wall to the left, a deep gap to the right, the land far below in the gap. Then they are overhead, and their shades wander over the valley. `aim.png`: from 110 km, twice from 3.3 km, drawn by a bench. You bring it, you don't better it.
**Why it is wanted:** today one falls through empty air and sees each change of the land with nothing between. A way is where everything near closes in, and behind it one is somewhere else.

## The laws
| | |
|---|---|
| **ONE WEATHER** | Where clouds are is told already: `cloudAt` in `terrain/globe.ts`, out of `climate.ts` (heat, wind, wet, cloud, storm). Same clock, same drift. You give those clouds a body, you never place one. Where the climate has none the sky is clear, and the way must stand in a clear sky too |
| **A cloud has a floor, sides and a top** | Floor: level, where rising air gets cold enough: 125 m for each degree between the ground's warmth and its dew point, out of the climate's heat and wet; if it can't be told from them, 1,700 m over the ground's broad height, and say so. Top: the more cloud and storm there, the higher, from some 800 m thick to 2,600, storms to 9,000. Never one flat ceiling for all |
| **The body** | the bench's sum, `clouds()` in `Temp/one-land/draw2.cjs` on `claude/think-one-land-1225`: a broad map says where and how much, a heaped one the lumps, less of it the higher, a flat floor. Lumps of every size from some 4 km down; a smaller one is born when it covers 4 cells and is whole at 8 |
| **Fixed in its own air** | lumps stand still in the cloud, the cloud goes with the wind. Nothing crawls when only the eye moves |
| **Four flat lights, crisp** | counted in the aim: 148 156 172 · 187 194 206 · 211 217 225 · 228 230 235, dark to light (from 110 km the dark one is bluer: 124 138 178), by the side's own turn to the sun and by how much cloud stands between it and the sun (six looks, each a longer step). Under another sun as the land's inks turn. A cell is cloud or it isn't: no veil, no soft edge, no dots |
| **Its shade lies on the land** | the same cloud, looked up along the sun's way from the ground: with the sun 15 degrees high a cloud 1,700 m up lies 6 km beside itself. The land's own shade ink, a hard edge, one shade and not two where a hill's lies already. In the country this is the greatest dark shape in the picture |
| **Inside one** | the eye goes where the traveller flies; nobody steers it round. In a cloud one sees 100 to 300 m: the nearest lumps as sheets of the four lights, closing and opening. Never one even white for longer than a second of falling |
| **Far off** | flat white strips standing one behind another in front of the range: they say how high it is |

## The change of hand lies in here
The paper's country (`docs/lanes/country`) ends and the line's own drawing begins where a cell covers 20 to 12 m: that is from some 5 km down, where the clouds are. You change nothing about it. But the board's fall will show it with and without clouds, and it must be right without. **Clouds hide no fault.**

## How it stays cheap
- The page's own thread does nothing: a helper keeps two square maps round the eye (cover, floor and top; some 600 km and 60 km wide), made anew when the eye has gone a tenth of one or the weather a step, the old one shown until the new is whole.
- **Clouds are FACES, a skin over them like the land's own,** some 120,000 for all: tops and floors out of the two maps, their sides pushed outward by the lumps, finer near the eye and coarser far off by the same clock as the land (a face some 4 to 8 cells). Timed on the small chip over the line's own land, half the sky covered: faces 0.5 to 0.6 ms from 4, 8 and 15 km up, with clean edges; walked through look by look 0.8 to 2.9 and crumbs at every edge; the same at a quarter of the cells 0.2 to 1.0, in blocks; flat sheets 0.1 to 0.6, but slats like windows in a wall. (`docs/lanes/round-ground/TIMES.md`)
- **Known trouble:** the mesh that was timed tears into teeth far off. A mesh by distance should cure it; nobody has tried. A skin over a height has no overhang: whether lumps pushed outward are enough beside the aim is the first still's question.
- The four lights are a face's or a corner's own, taken hard at the look (one of four, never between). "How much cloud toward the sun" is worked out by the helper, not at the look.
- The shade is read from the maps, one look a cell.
- **Limit on the small chip at 600 x 323: 2 ms with their shade from 4 to 15 km (the shade alone took 0.2 to 0.3), 3 while one falls through them,** the whole picture under 16. Not timed yet: going through, the inside of a cloud, clouds from below. `Temp/round-ground/measure.html` gets a row at each push. Too dear: fewer faces far off first, never a soft edge.

## In this order, a push for each
1. **One still from 3.3 km beside `aim.png`,** over the fall's own landing, bodies and lights. Within two hours; FEEDBACK. (Bench: `Temp/round-ground/stage.cjs`; the climate stepped as the page does it.) 2. The shades on the land. 3. The fall from 40 km to 500 m, 12 seconds, straight down, once through a gap and once through a cloud. 4. Upward: from 110 km, then from space, the same clouds flat, three lights. 5. From below: the grey floors overhead, the shades wandering over the valley. 6. Its cost.
The board's views 3 to 7 are touched. **If one gets worse, it doesn't go in**; a shade that by chance darkens a whole view is no fault, say so. Every report begins: Kept: ... Better: ...

## Never
Balls of cotton in even rows; one white ceiling; noise where a lump should be; mist to hide a seam; dots; a cloud that is there from above and gone from below.

## Prove (each with a planted fault seen red)
The cloud over 200 places of three worlds is the one `cloudAt` gives, seen from space, from 110 km and from 3 km, in 95 of 100 (fault: a drift of its own) · the shade under a cloud lies where the sun's way through it meets the ground, within two cells (fault: straight under it) · the eye still and the sun still: no edge moves but by the wind · falling 40 km to 500 m, no lump under 4 cells and none that pops · a clear world: picture and cost as before, to the last bit · at least 25 of 100 edges done within one cell.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. Never push `main` or `claude/round-ground`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/weather-way/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **WEATHER WAY READY**.
