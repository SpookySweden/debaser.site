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

## What changes on the land meanwhile
Less than this page said at first: the country's inks and its blue shade go on down to 300 m (`docs/lanes/country/BETWEEN-THE-MOUNTAINS.md`). From some 5 km down only the ground's FORM comes in. You change nothing about it. The board's fall will show it with and without clouds, and it must be right without. **Clouds hide no fault.** Your shade on the land is that same blue ink, so that it can't be told from a hill's.

## How it stays cheap
- The page's own thread does nothing: a helper keeps two square maps round the eye (cover, floor and top; some 600 km and 60 km wide), made anew when the eye has gone a tenth of one or the weather a step, the old one shown until the new is whole.
- **Looked through, step by step, at every cell:** looks at even steps, the hit halved five times, six looks to the sun, one of four flat lights. Timed on the small chip over the line's own land and looked at: these look like clouds. **24 looks a cell up to 5 km, 12 from 8 km up,** gliding between: 1.0, 1.4 and 2.6 ms from 4, 8 and 15 km (`docs/lanes/round-ground/TIMES.md`, "What clouds may cost").
- **A second try, only if the first can't be held in its time:** clouds as faces, a skin like the land's (0.5 to 0.6 ms from every height, but so far like folded paper, with teeth far off). They come in only if they stand beside the same aim.
- **Tried and out:** flat sheets (slats) · where a look begins thrown by dice (crumbs all over) · coarse first, then again where neighbours disagree (nearly every cell is done twice).
- **What should save most, untried, so try it early:** most of the time goes to cells that find no cloud and take all their looks for it. The helper's maps know the highest cloud and the lowest floor for each coarse square: a look starts at the first square that has any, jumps over empty ones, and ends at the ground.
- The shade is read from the maps, one look a cell.
- **Limit on the small chip at 600 x 323: 3 ms, their shade on the land with them** (the shade alone takes 0.2 to 0.3), so 9 of 16 with land and paper. Not timed yet: going through, the inside of a cloud, clouds from below, storms of 9 km. `Temp/round-ground/measure.html` gets a row at each push. Too dear: fewer looks far off first, never a soft edge, never dice.

## In this order, a push for each
1. **One still from 3.3 km beside `aim.png`,** over the fall's own landing, bodies and lights. Within two hours; FEEDBACK. (Bench: `Temp/round-ground/stage.cjs`; the climate stepped as the page does it.) 2. The shades on the land. 3. The fall from 40 km to 500 m, 12 seconds, straight down, once through a gap and once through a cloud. 4. Upward: from 110 km, then from space, the same clouds flat, three lights. 5. From below: the grey floors overhead, the shades wandering over the valley. 6. Its cost.
The board's views 3 to 7 are touched. **If one gets worse, it doesn't go in**; a shade that by chance darkens a whole view is no fault, say so. Every report begins: Kept: ... Better: ...

## Never
Balls of cotton in even rows; one white ceiling; noise where a lump should be; mist to hide a seam; dots; a cloud that is there from above and gone from below.

## Prove (each with a planted fault seen red)
The cloud over 200 places of three worlds is the one `cloudAt` gives, seen from space, from 110 km and from 3 km, in 95 of 100 (fault: a drift of its own) · the shade under a cloud lies where the sun's way through it meets the ground, within two cells (fault: straight under it) · the eye still and the sun still: no edge moves but by the wind · falling 40 km to 500 m, no lump under 4 cells and none that pops · a clear world: picture and cost as before, to the last bit · at least 25 of 100 edges done within one cell.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. Never push `main` or `claude/round-ground`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/weather-way/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **WEATHER WAY READY**.
