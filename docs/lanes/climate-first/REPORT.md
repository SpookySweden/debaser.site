# CLIMATE FIRST: report, newest first

## Push 1: the numbers, the kept worlds, and a weather that knows each world's own seas (`CLIMATE_FIRST.seas`, off)
**Kept:** with the switch off the weather of 200 worlds is the same to the last bit; with it on, the 65 kept worlds that have air are too. **Better:** cloud stands over water: mean cover over a whole day 0.18 over a world's sea and 0.07 over its land (before: 0.17 and 0.16, no difference).

**What isn't right yet**
- **From orbit it is less to see than hoped.** `fifty-seas.png` beside `fifty-today.png`: a few worlds change clearly, most only a little. The weather now says rightly HOW MUCH cloud stands where; WHERE each flake lies is still the noise of one size. That is the next cloud step (winds).
- The plain disc (`closeup.ts` `cloudDisc`, a world not yet come close to) lays the weather's columns the other way round than the ball does, so clouds change sides as one arrives. Known before (`storms.ts` `onGround` says so), not mine, not touched.

**Two things found on the way**
1. **Knowing the seas alone changed nothing.** The law pulled the air's water back to one value for each latitude, whatever lay below, some three times as strongly as water could rise from the sea. So over a world's own land the air is now let be longer and held to less (`LAND_HOLD`, `LAND_DAMP`), over its sea to a little more (`SEA_DAMP`).
2. **The season stood on the wrong half.** The weather counts its rows from the south, the ball lays the first one at the north. With one map of patches nobody could see it. With the world's own seas on, the sun of the weather stands over the half it is summer in.

**How it runs.** The world's height at the middle of each of the 512 cells, once, two small pieces a step of the sky; a world's weather begins when its seas are known (a dozen steps), so it is the same for everybody. In OMEGA only.

### How much the names hold the climate today (`Temp/climate-first/today.cjs`; 1,000 worlds with ground, 690 of them the plain universe)
| kind | worlds with air | held by its limit | warmed by it, degrees | cooled by it, degrees | by more than 10 |
|---|---|---|---|---|---|
| temperate | 220 | 190 (86 in 100) | 130, middle 24, most 54 | 60, middle 13, most 27 | 139 |
| ocean | 63 | 54 (86 in 100) | 47, middle 18, most 57 | 7, middle 3, most 6 | 36 |
| desert | 57 | 37 (65 in 100) | none | 37, middle 7, most 34 | 12 |
| ice | 145 | 145 (100 in 100) | 145, middle 57, most 85 | none | 140 |
| volcanic | 24 | 0 | none | none | 0 |
| all | 509 | **426 (84 in 100)** | 322, middle 32, most 85 | 104, middle 9, most 34 | 327 |

- So the limits ARE the climate today. Every ice world is warmed by force.
- By light and air alone the middle world is at -5 degrees, a quarter under -56, a quarter over 27. Light runs from 0.08 to 3, the middle 0.68; 71 worlds stand on the floor of 0.08 that `lightOf` sets.
- **There are only two airs:** none (443) and 0.47 of the thickest (557). Nothing in between.

### The kept worlds
`terrain/kept.ts` is `claude/world-pasts`' file, taken over with its lines and more written in: one list for both. 64 single worlds and the five systems set by hand. Every `kind:number` in the land's checks and benches was turned into its body by the rule of names as it was (`Temp/climate-first/names.cjs` prints which file names which; `temperate:8` is `s16p0`, `:2` `s8p1`, `:3` `s10p0`).
- Loops ("the first forty temperate worlds") name nobody and are not in it.
- "The home galaxy's own home world": the page names none by itself, a visitor picks one. So it falls under section 5 of the brief, not under this list.
- A body's name is the same in every galaxy, and the ball doesn't say which galaxy it is in, so `s16p0` is kept in all of them. The safe side.

**Proof:** `Temp/check-climate-first.cjs`: OFF, KEPT, WET, OVER_SEA, SUMMER, TWICE hold, each fault planted and seen red. Types and lint clean; the four checks of weather, storms and the clock pass.
