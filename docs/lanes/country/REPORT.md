# THE COUNTRY: report

**Kept:** the line's ground, heights, kinds, rivers and sky; the map above 700 m a cell. **Better:** from 5 km the ground falls into a few calm pieces, one blue shade with a hard edge runs over all of them, small woods lie on it, rivers are few.

`stills/1-five-beside-aim.png`: left `aim.png`, right now, cell for cell: the canyon world (`temperate:2`, the bench's own place), then the fall's own place twice (`temperate:3`). Eye 5,200 m up, 10 degrees down, 60 wide, sun 11 and 10 degrees high.

## What isn't right yet
1. **No range stands beyond.** The height law (`standAt`) isn't in; that is the next push but two.
2. **The sky is darker than in `aim.png`.** It is the line's own at that hour, as the brief says; the bench had painted a pale one.
3. **Shade over grass is slate, not blue:** 53 74 81 by the brief's own two numbers. Over sand it is blue. I changed nothing.
4. Single dark cells stand loose in the near ground on the fall's place.
5. At the fall's own place the land rolls gently: there is no great wall there for a great shade.
6. Not proved yet, not timed yet, no fall drawn yet.

## Every line touched in shared files
- `paper.ts`: one import; `countryWords(...)` before `main`; in `main` the line that hands a cell under 700 m to `countryLook`; the glide to the line's inks (1,700 to 800 m) set to nought.
- `round.ts`: `woods` in `Look`; `lands` and `calm` in `card`; the call of the new `country(...)` in `bake`; `onMap` goes down to 16 m a cell and level 7; `uLand`, `uWoods` in `land`; from level 4 on rivers' roots are kept eight times larger, for the map's byte ends at 8 km.
- `words.ts`: one import, `country` in `PROGRAMS`. `look.ts`: `woods`. `squares.ts`: `Square.calm`.
- `Temp/round-ground/stage.cjs`, `world.cjs`: the bench hands over inks and calm ground for levels 0 to 7.
- Main and `land-record` clashed in `read.ts`, `globe.ts` and `Temp/check-terrain-dusk-sea.cjs`: joined. A world's kinds are counted in main's small bites, on the record's bare ground.

## To run it
`node Temp/country/still.cjs '{"a":{"turn":0}}'`; the other world with `ROUND_WORLD=temperate:2` before it. The land is made once (some four minutes a world), then half a minute.
