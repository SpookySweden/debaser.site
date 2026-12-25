# THE SEAS THAT SHRINK: report (2026-12-24)

**It stands, and it is off** (`GROWN.seas` in `terrain/grown/seas.ts`; its lakes also need `GROWN.rain`). On `claude/land-by-rain-3`, `claude/dried-sea`, then LANDS TOGETHER BASE.
For Luke: `film.mp4`, 40 s, BEFORE beside NEW, and five stills.

## What he will see
- **Sand worlds:** on 44 of 45 a dried sea can be seen from orbit, eight a world in the middle; 29% of their sea floor is dry. Round a smaller, darker water: a thin pink line where salt fell, white salt with low ridges, two tones of cracked mud, the old shore with its green still standing.
- **Green worlds:** now and then an inland sea in dry country does the same. The oceans stand. Ocean worlds have none.
- **Lakes are back on grown land:** about ten large ones a green world, each with the river that leaves it.

## What looks wrong still
1. **Cracks come in at about 1.06 radii on these seas** (a SALT pan's at 1.1): sooner, they were crumbs on so small a floor. From orbit the floor is two plain tones and no more; I left out the finer old waterlines.
2. **Sunken lakes aren't built.** A lake that is paid stands full; one paid less is cut open by the rain, as before. The brief wanted it to stand lower, with rims.
3. **Snow lies on part of a lake** where the cold begins: its ice is nearly the snow's own white, so a round field of snow seems to bite into the lake (`5-a-lake.png`).
4. **Some rivers begin on the dry floor** in a hook, for no cause one can see.
5. A lake's shallow rim is broad in places and looks like a second, paler lake.
6. On a green or pink world the mud takes 40% of the world's own colour. All of it, and the floor was a meadow; none, and it looked pasted on.
7. **With life, dunes and thirst on as well** I looked at two worlds from three heights (`look.cjs --all`): they sit well together, and white pans among the dunes are gone but where a sea dried. No claim holds that yet, and fire wasn't looked at.
8. On one world a brook leaves a crumb of eight samples beside a river; one of 59 rivers looked at.

## Built as asked, and where I chose
- **The book** (`grown/seas-book.ts`), on a net half as fine as the bench's: nearly the same seas fall (bench: 45 of 45, 32%).
- **The height moved** after the finish, slope and all. The climate asks for the height as it was before, in every thread.
- **What lies there** (`grown/floor.ts`) is told to DRIED SEA's own `layAt`. Its rims are thinner here. Four kinds of ground of my own, at the end of `BIOMES`: SILT, BRINE, BRINE_DEEP, CRACK.
- **A sea that is gone** keeps its lowest place at 0, so rivers end in its salt.
- **An old sea wore its craters smooth** (`World.worn`): else each was a round pool on the floor, as in the bench's picture.
- **By the last water the floor is the world's own ground,** not the grown one: read through the pieces, that shore ran in teeth.
- **Lakes** (`grown/lakes.ts`) came right at the second try: found on the world's own land before the rain and held through it.

## Proved, in a fresh clone of the pushed branch (12728c77; only this report and a page in `docs/` came after)
- **`Temp/check-seas-that-shrink.cjs`:** 11 claims, 17 planted faults, each seen red; about a minute.
- **LAND BY RAIN 3's two checks, with the seas on (`SEAS=1`) and off:** all pass. Off, its land has the fingerprints written down in part 3. On, they found four faults of mine, all mended: a bed on flat ground that ran uphill at its end; land that hung on a number's last digit; a lake whose water ran out over a piece's rim; and a river that vanished below a great lake. Their planted faults I did not run again.
- **DRIED SEA, SALT and DROWNED, dunes, WHO LIVES WHERE, LANDS TOGETHER, every `check-terrain-*`:** pass, switched off (three of them, `bake2`, `eye` and `kept`, ran on an earlier commit of the day). Two older planted faults had to be aimed again, since I changed the lines they stood on; both still turn red.
- **The laws:** 726 cells, none otherwise than listed. **`npm run verify`** passes.
- **Same sky, switched off:** all 27 scenes, STARFIELDPLUS among them. Against today's `main` two differ (`sun`, `young`); against the `main` this branch holds (0b0b07cd) both are the same, so that is `main`'s newer work.
- **A build with `GROWN.seas`, `GROWN.rain` and READ on:** builds, starts, 61 pictures, no error.
- **A real browser,** seas and rain on, down to a green world: 14 pieces grown by the helpers; the whole world's land and the 8 compared are Node's to the bit, no error.

**Not proved:** the fall from orbit picture by picture. I compared a place at four finenesses instead: 4.0%, 1.4% and 0.5% of places are another ground at each step down, all at edges. Luke's laptop has not run anything.

## What it costs
`node Temp/seas-that-shrink/laptop.cjs`, a minute, alone. On this cloud machine, 384 x 216, milliseconds; "off" is open sea at that place, the cheapest ground there is:

| | off | on |
|---|---|---|
| making a sand world, 4 ms a picture | 20 (5 pictures) | 92 (22 pictures), longest step 3.1 |
| a picture from orbit | 2.0 | 1.9 |
| a drag low over the floor | 4.1 | 5.2 |
| a fall of 3 s onto it | 5.0 | 6.6 |
| a tile: orbit, 1.05, low | 0.15, 0.24, 1.21 | 0.66, 1.39, 2.42 |
| a piece of the finest land | 85 | 93 |

The book is over before the ground is first drawn, so no sea falls before his eyes. **Time the low drag and the fall first.**

## For the coordinator
- `main` has moved since (0b0b07cd is in). A trial merge clashes in three files, none of them the site's: `Temp/terrain-readable/lib.cjs`, `docs/STATE.md`, `docs/omega-files.md`.
- Settling numbers, one place each: how dry a pan is, how wide the rims are (`seas-book.ts`, top); how large and how many the lakes are (`lakes.ts`, top); the mud's colour (`palette.ts`, FLOOR_MUD).
- For sunken lakes: `lakesIn` already knows what each hollow is paid. It keeps those at 0.93 and over; the level for the others has to come from the hollow's own floor, as `levelOf` does for a sea.
