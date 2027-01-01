# THE PICKER: a system one can read and pick from

WORLDS, a choice in OMEGA's settings under GALAXY MAP, **off as it comes**, kept in the browser. `?picker=1` in the address turns all of it on for one tab. Off, every picture is as it was, cell for cell.

## What one sees with it on
1. **At a sun** its orbits, and the rails of a world's moons, are thin solid lines that never break, however near one is; the picked world's is the brighter. 0.4 s after one arrives the names come up in the sky and a list at the left.
2. **Names:** the sun its whole name, each world its numeral. The one picked, and the one pointed at, has its whole name, twice as large, and a ring of dots. Where there is no room for all, those and the sun go first. A name is its world: pointed at and clicked as the world is.
3. **The list:** the sun, then each world, nearest first: its name, how far out it is, its moons, and whether it is a gas giant. Pointing at a card rings that world in the sky.
4. **A press on a card** glides there: nearer, or farther, by the same share every moment, round the sun and never by it. What is said of it stands at the foot of the list, in a place of its own, so that no card moves: its year, its size, its moons. The sun's card goes back out to all of them.
5. **A moon's key** steps back until all the moons are in sight and rings that one.
6. It goes as one rolls out of the system, comes down to a world's air, in SHOW and in W. `[ WORLDS ]` beside `[ SHOW ]` puts it away and has it back, and is remembered.
7. **Keys:** L goes into the list, up and down move, right and left reach the moons, Enter goes there, L or ESC gives the keys back.

Nothing is drawn nearer or larger than it is.

## How
| Part | File |
|---|---|
| the switches, and where the last picture wrote its names | `starfieldplus/picker.ts` |
| the law of the lines: an orbit halved where one looks until each piece is straight to a third of a cell, then run along cell by cell | `starfieldplus/orbit-dots.ts`, `draw-orbits.ts` |
| the names: where each has room, and that it stays there | `cyclical/system-names.ts` |
| what is listed (a world is listed when it is drawn, by the same test) and in which words (the EDIT card's) | `cyclical/system-says.ts` |
| what sky and page say to each other | `system-list.ts` |
| the list, its key, whether it is put away | `SystemList.tsx`, `CyclicalReadout.tsx`, `system-away.ts` |
| the glide, in and out | `starfieldplus/world-way.ts` (`flyToWorld`, `flyFromWorld`) |

`PICKER.bright` is how much brighter the picked world's line is than an orbit's own light.

## Proof
`node Temp/check-omega-picker.cjs` (the lines), `node Temp/check-omega-worlds.cjs` (names, list, glide), both with `--plants`; `node Temp/run-mock-drive.cjs scripts/drive-omega-worlds.cjs` (the real page, three sizes). Pictures: `node Temp/picker/look.cjs <folder>`.

## Left out on purpose
Flying to one moon. Why nobody can live on a world, cause by cause. DAY and WARMTH: the EDIT card's own numbers for them do not fit what one sees (a green world at 170 degrees). The KIND of a world's ground: the word is true, by the same rule its ground is made by (`terrain/planet.ts` `firstFacts`), but by the hue rule (`terrain/hue.ts`) some three worlds in ten wear one colour of their own all over, so that a VOLCANIC one may stand there green.
