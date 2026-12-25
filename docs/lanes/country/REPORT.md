# THE COUNTRY: report

**Kept:** the line's ground, heights, kinds, rivers and sky; the map above 700 m a cell. **Better:** from 5 km the ground falls into a few calm pieces, one blue shade with a hard edge runs over all of them, small woods lie on it, rivers are few.

`stills/3-beside-aim.png`: left `aim.png`, `aim-green.png` and the green valley, right now, cell for cell: the canyon world from 5,200 m, the fall's own place from 6 km and from 3 km. `stills/3-heights.png`: both worlds (left the canyon's) from 5.2 and 6, 14 and 3 km; `2-heights.png` has 40 km too, before the light sky and the calm light. Sun 11 and 10 degrees high. `1-` and `2-` are the pushes before.

## What isn't right yet
1. **No jagged range closes the picture,** though the far land stands up now: the line's land has none at these two places, only a broad snow land. The heights aren't mine.
2. **Under a low sun the ground right under one goes dark from 20 to 12 m a cell** (the 3 km pictures, below): there the line's own drawing takes over, and it gets the little light a low sun gives, where the country's inks are full. No jag and no step any more, but one sees it. By the board's hour (38 degrees) it is hardly there. To cure it the line's own drawing would have to take the country's daylight: not mine, please decide.
3. **The line's own sky is wrong at that hour from every height under some 60 km:** nearly black with the sun ten degrees up. So the country brings a law of its own (`SKY`, `skyShare`, `skyMuch` in `paper-country.ts`): light over the skyline, deeper upward, in dithered steps, gone by night and toward space, 12 in 100 of the line's sky left for the sun's glow. The bench paints it (`hour.cjs`); **on the site whoever paints the sky must take it from there.**
4. **Shade over grass is slate, not blue** (53 74 81 by the brief's own numbers); over dry ground it is blue.
5. The straight border of green and sand on the canyon world is real: every level's shares say it (`Temp/country/levels.cjs`), a green basin some 30 km wide.
6. Not proved yet, not timed yet, no fall drawn yet.

## What is in
- **Shadows** by the true land and the true sun, gone after a sample at a time, first in the square, then in the four above it, so every height asks the same far hills.
- **Calm ground:** the leading kind without its woods, read over five samples; pieces of 22 samples and fewer go. **Woods** lie on it as clumps out of their share, fixed to the ground.
- **Calm light:** land that truly leans by under 0.1 has the plain light. **No brook on steep rock.** **Shade without dots:** its soft field is read over a sample to each side before the hard edge is taken.
- **How tall the land stands:** `standAt(d)` in the place of `tallAt(up)`, exactly the figures given, each corner by its own way to the eye; `restAt` is the broad height round one (level 3, read evenly, so it glides by itself). `tallAt` is left for one thing: how much the map's three lights are sharpened, so the map looks as it did.
- **Tone and air go by the eye's height,** not by the cell (20 to 110 km): else near ground stood bright in a dim map. From low down the map's far land takes the country's air too.

## Every line touched in shared files
- `paper.ts`: one import; `countryWords(...)` before `main`; in `main` the line that hands a cell under 700 m to `countryLook`; the glide to the line's inks (1,700 to 800 m) set to nought.
- `round.ts`: `woods` in `Look`; `lands` and `calm` in `card`; the call of the new `country(...)` in `bake`; `onMap` goes down to 12 m a cell and level 7; `uLand`, `uWoods` in `land`; from level 4 on rivers' roots are kept eight times larger, for the map's byte ends at 8 km.
- **The height law:** `squares.ts` `standAt`, `drawnHigh`, `restAt`, `drawnIn`, `Eye.rest` for `Eye.tall`, and with them `nearest`, `unhidden`, `meshFor`; `round.ts` a node's place, `eyeAt`'s last word `rest`, `uEye.y`; `words.ts` the corner's words and the slope in `landF`. The bench's `fall.cjs`, `off.cjs` and two checks ask `drawnHigh` and `restOf`.
- `paper.ts` besides: the day's law is `dayOf`, one line before `LAST` for the air.
- `Temp/round-ground/hour.cjs`: the sky is painted 14 cells under the rim, not 3, for a far sea is drawn a little lower than it lies.
- `words.ts`: one import, `country` and `calmed` in `PROGRAMS`. `look.ts`: `woods`. `squares.ts`: `Square.calm`.
- `Temp/round-ground/stage.cjs`, `world.cjs`: the bench hands over inks and calm ground for levels 0 to 7.
- Main and `land-record` clashed in `read.ts`, `globe.ts` and `Temp/check-terrain-dusk-sea.cjs`: joined. A world's kinds are counted in main's small bites, on the record's bare ground.

## To run it
`node Temp/country/still.cjs '{"a":{"turn":0}}'`; the other world with `ROUND_WORLD=temperate:2` before it. The land is made once (some four minutes a world), then half a minute.
