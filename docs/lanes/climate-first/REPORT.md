# CLIMATE FIRST: report, newest first

## The end of this lane
What follows is decided and goes on in `claude/worlds-2`, which holds all of this branch's code (the last of it, f066e1b5, too). **Of what was asked here after the sheets were shown, only the ten lines below are done;** the frozen worlds, the streaks' lean, the crumbs of water and the true test are that lane's, and not begun here. All switches are off.

### The last proof, on the final code
- `Temp/check-climate-first.cjs`: 26 claims hold, 26 faults seen red. Types clean, lint without errors.
- **Off is off:** besides that, the grown land and river nets of `temperate:3`, `desert:1` and `ocean:1` are the same bytes by the old code and by this one, with only the rain's switch on and with all the land's switches on.
- **The land's drawer** (`check-round-ground`), claim by claim, one at a time: all hold but two, and both are red on the old code too, word for word: DOOR (it looks for a line `last-hand.ts` no longer has) and BEHIND 4/4 ("13.4 halvings behind, picture 185"). Run all at once on four cores the browser dies; that is this machine.
- **It caught one of mine:** `makeAir` had got a seventh number of its own, and the bench already handed it one. Mended in 5d05ceb3, which `claude/worlds-2` has.
- `check-omega-world-clock` and `check-terrain-bake2` were run again on it and pass.
- Not done: nothing ran on the fleet, and nothing was looked at on the page itself.

### What dealing small planets would take (nothing changed)
1. **Where:** one line in `universe.ts` `universeSteps`: `radius = 0.14 + ...`. 0.08 is an Earth, so today's smallest is 1.75 Earths wide.
2. **How small:** by `airByCause`, of all 1,125 places where planets stand, a middling one 0.25 or 0.38 Earths wide has no air at any, 0.53 wide at 70 in 100, 0.7 at 26, 0.9 at none. So 0.02 to 0.06 (a quarter to three quarters of an Earth) gives dead ones, and thin air on the line between.
3. **Near which suns:** nothing to deal. The nearer and the redder the sun, the sooner air goes; the law sorts them.
4. **How many:** to have some 260 dead worlds of 690 as today, about four in ten of the rocky ones must be small. In truth small ones are at least as many as large; that number is a choice, to be looked at on a sheet.
5. **The throws must not move.** Every planet draws the same numbers in the same order. Bend the one throw of size, add none, or every later system changes.
6. **Even so orbits shift:** the next planet stands off by `radius * 1.5`, which also says where a system ends, how many planets fit, and where systems stand among each other. So the old size must go on being used for that, and the new one only for the body.
7. **Kept worlds** (`kept.ts`: 64 and five systems) keep their size, told by body.
8. **Who reads a planet's size** (found by a search, not proved to be all): what a body is and its bands (`bodies.ts`, `edits.ts`: over 0.36 a giant), its moons (made only over 0.32; their rails go by it) and their pull, the mass on EDIT's card, how near the camera stands (`framing.ts`), when it is drawn as a ball (`CLOSE.planet`), powers and crashes, the systems of other galaxies (`cyclical/variety.ts`, `sorts.ts`), and here pull, heat inside and air.
9. **What to look at first:** the camera's distances and the ground's heights go by a world's own width, so hills on a small one are lower in kilometres while a light world should carry higher ones. `docs/lanes/world-pasts` says walls go by pull.
10. **The order:** sizes behind a switch of their own; then all kept things measured, off and on; then a sheet; then `air`. One day for everybody, for it changes which worlds there are.

## Push 4, FIFTY: ice from orbit (`CLIMATE_FIRST.ice`), the places that asked for the name, and the mixed names
**Two sheets, everything on:** `pictures/fifty-all.png` (air as dealt) and `pictures/fifty-all-and-air.png` (air by cause too). Beside them `fifty-today.png`. Eight large: `pictures/ice-large.png`. The kept ones among the fifty: 1 2 4 6 10 14 15 27 34.

**Kept:** everything off is main, and the kept worlds are main with everything on, both to the last bit (200 and 71 worlds: land, ground, weather, clouds' map). The law of ice (`grown/ice.ts`) is not doubled: domes and tongues stay its own. **Better:** a frozen world has a face, and nothing asks for a name any more.

### Ice
| What | Cause | Measured |
|---|---|---|
| new snow, white | falls where the sun takes less than comes down: the colder half | 7 degrees colder than its world's mean |
| old ice, blue | the sun takes the snow, the ice under it lies bare | between the two |
| dusty ice, dark, in the colour of the world's own rock | where most is taken the dust stays | 10 degrees warmer than the mean |
| under some -70 degrees nothing falls | all old, dusty in patches | |
| cracks, long arcs; dark water where mild, blue where cold, white on dust | how warm it is inside, how near its sun | 0.6, 1.8, 4.5 of 100 places, cold inside to warm |
| white ranges, bare ground behind | wet wind climbing in the cold | white in 224 of 224 wet cold high places, bare in 2,531 of 2,531 dry ones |
| the cap's edge | where a year's warmth lets ice last | moves poleward as it warms; wanders 9 degrees either way |

Two new kinds of ground, `OLD_ICE` and `DUST_ICE`, are the two inks allowed. **For the one who mends the frozen sea's dots:** your lines are untouched. Two things when they meet mine: where they ask `=== BIOME.SEA_ICE`, ask `isSeaIce(...)` (`biome.ts`), or the two new kinds keep their dots; and the line with `makeAir(` in `globe.ts`, which your patch looks for, ends otherwise now.

### Who asked for the name
**Asked for a cause, and is given it now** (`terrain/by-cause.ts`: how dry, how frozen, how much fire, how much sea; the only file where the five names are still read, for worlds made without causes):
the land's shape (`planet.ts`, `finish.ts`), the ground and its warmth (`biome.ts`), sand (`dunes.ts`, `grown/dunes.ts`), rivers and lakes (`rivers.ts`, `tiles.ts`), cliffs, mist and dust (`globe.ts`), the colours of the air (`atmosphere.ts`: shares of dust, frost, sulphur and sea now, not one of them), how deep the sky is (`skycover.ts`), the readable inks (`read.ts`), the colour from afar (`true-colour.ts`), what falls in a storm (`inside.ts`, told by `draw-bodies.ts`), and behind switches that are off: seas that shrink, deltas, beds, ice, the ladder, near ground, reefs. **Reefs held a second set of limits of warmth by name** (`HELD_BETWEEN`); a world with causes doesn't see it.
**Only a word, may keep the name:** EDIT's card (`edit-model.ts`), HOME's guide and its share of living ground (`home-arrival.ts` `LIVING`: a lean, by name), the choice of a green world to land on (`fly-the-land-on.ts`), the corner's words.
**Stay, for they are causes themselves:** eye, drowned, salt, shattered, metal, airless.

### Mixed names
A world whose second largest share is over a quarter of its ball is called by both on EDIT's card: WORLD OF SAND AND SEA, WORLD OF SEA AND ICE, WORLD OF FIRE AND SAND. 55 of 310 (kept worlds not counted). The words are a proposal; one table (`climate-first.ts` `SEEN`).

### Worlds that exist and are liked (section 5)
**What a browser already knows, without a new table:** the systems it has been to (`starfieldplus/atlas.ts`: the numbers, in the browser's own store), the galaxies it has been in (`cyclical/omega-atlas.ts`), and the home picked with its name (`home-store.ts`: system and planet). So "this visitor has been in system 17" can be known.
**What can't:** which of a system's planets was looked at or landed on; what somebody else has been to (the stores never leave the browser); anything before the store was wiped.
**The trouble with going by it:** two visitors would then see two different worlds in one place, against ONE WORLD CLOCK's "the same for everybody". So I'd advise the list by hand, `kept.ts`, plus the homes picked, if those can be read once by the one who keeps the accounts; and one day for the change, for everybody.

### What it costs
| Once a world | today | now | allowed over today |
|---|---|---|---|
| its first facts and name | 0.003 ms | 0.016 | |
| the world and its year | 20.6 | 24.9 | 5 with the above |
| its clouds' map | 39.9 | 51.8 | 15 |
| its seas for the weather | | 14 in small pieces | |

Measured with other work running beside, so the differences count and not the numbers. In a picture nothing measurable (3.5 and 3.4 ms for 20,000 looks).

### What isn't right, all steps together
- **Twins.** By the sheet's own count: today 20 of 50 have one (19 in the first count), now 20, with air by cause 22. It counts colours and lights in a coarse grid; 16 of the fifty are airless, 9 are kept, and neither can change here. Judge by the two who look, not by this.
- **A third of all worlds stand too far out and are frozen through.** That comes from how far out they are dealt (`universe.ts`), not from the climate.
- **The numbers marked M in push 2 were never opened,** only remembered: the paper sites are closed to this machine.
- A giant next door doesn't knead a world. Eye worlds' twilight still has its small limit. Streaks don't follow an EDIT of the turning until the page is loaded again. The plain disc from far off knows neither streaks nor arms, and lays the weather the other way round (as before).
- Nothing was looked at on the page itself, only through the site's own drawing code on the bench, and nothing ran on the fleet.
- **With `on` true, checks that count worlds by a name (`temperate:8`) will count others.** Kept worlds go by body; those checks need the same before the switch goes on.

### The switches, in the order I'd turn them on
`seas` (alone, any time) · then `on`, `winds`, `storm` and `ice` together · `air` when the word comes. All off.

**Proof:** `Temp/check-climate-first.cjs`: 26 claims, 26 faults planted and seen red. Types clean; lint without errors. Old checks run on this code: the ground's own (`check-starfield-terrain`), who lives where, ice, bake2, snow, ozone, lands together, eye, ground words, seeing, edit and its caches, turns, true colour, home arrival, clouds, storms, inside a storm, no hitch, reefs, dunes, dried sea, deltas: pass; the world clock and `bake2` too. `check-terrain-shattered` and `-drowned-salt` hold in all but OTHERS, which was red before this lane with the same four worlds. Eight old planted faults pointed at lines that are written otherwise now, and are aimed anew.

## Push 3, FIFTY: clouds by the winds (`CLIMATE_FIRST.winds`), and one great storm (`CLIMATE_FIRST.storm`), both off
**The sheet:** `pictures/fifty-clouds.png` (climate, seas, winds, storm on; air as dealt). Eight of them large: `pictures/clouds-large.png`. **9 of the fifty are kept worlds and can't change: 1 2 4 6 10 14 15 27 34.** Whoever counts how many are known again should know that.

**Kept:** off, and on the kept worlds, the clouds' map and what the door says of it are the same to the last bit. Hard edges. `cloudAt` is still the one door: seen from space, from 110 km and from 3 km, 99 to 100 of 100 cells say what it says. **Better:**
| Law | How | Measured |
|---|---|---|
| Cloud is drawn out by its wind | the same noise, asked where that air was some hours before; the winds swing north and south, for no jet runs like a rail | drawn out 0.41 (0: alike all ways, 1: only stripes), today 0.32 |
| Weather is as large as the turning makes it | few belts, great patches; many belts, small ones | 13 edges from pole to pole on a slow world, 56 on a fast one, never fewer as it turns faster |
| How much cloud there is comes from warmth and sea | twice as much water in the air for every ten degrees or so, if there is a sea to give it | warm sea worlds 0.21 of the sky, frozen ones 0.01 |
| A sky can be shut | past half cover the open places close | at full cover 0 of 100 open (before: 37). 7 worlds of 564 are shut |
| One great storm | over the widest warm sea under much light, or for good between two belts where no land breaks them; its cloud is wound round an open eye | 60 worlds of 564 |

- **The great storm is in the weather itself** (`climate.ts` `layGreat`): so the storms one can follow, the inside of a storm and the shadow on the ground find it without being told. It takes the strength of the others on its world.
- **Cost, once a world:** clouds' map +11 ms over today's 39 (allowed 15); climate and name +0.01 ms (allowed 5); its seas for the weather 10 ms, in pieces of under one a step. **In a picture:** a look through the door costs 0.19 in place of 0.18 thousandths of a millisecond (one number read, one question asked).

**For `docs/lanes/weather-way`** (it gives the same clouds a body): go on asking `cloudAt`, nothing else, and hand it two things. (1) The clouds' own map as `detailOf` gives it, WHOLE: it is one number longer now, and that last number says by which law it is read. (2) In the weather, `eye` (`climate.ts` `eyeAt(conditions, tick)`), or a great storm has its cloud but no eye and no arms. A cloud's top wants the grid's `storm`, which is high there already.

**What isn't right**
- An EDIT of a world's turning leaves its clouds' map as it was made; its belts of rain and its weather follow, the streaks don't until the page is loaded again.
- The plain disc of a world not yet come close to reads only the coarse weather: the great storm is a pale patch there, without arms.
- The great storm stands where the law puts it. It sways, or goes round with its belt; it is never born and never dies.
- The weather's bands still swing with the hour: most cloud stands on the evening side of every world, as it did.

## Push 2, FIFTY: the causes and the feedbacks (`CLIMATE_FIRST.on`), and air by cause (`CLIMATE_FIRST.air`), both off
**Three sheets, the same fifty worlds, place, distance and light:** `pictures/fifty-today.png` · `pictures/fifty-climate.png` (climate by cause, air as dealt) · `pictures/fifty-climate-and-air.png` (climate and air by cause). They are to be judged without words, so none here.

**Kept:** switches off, 200 worlds' heights, ground and weather are as before to the last bit; switches on, the 71 kept ones too. **Better:** no climate is held by a limit any more, and one die is left.

### A thousand worlds, before and after (`Temp/climate-first/table.cjs`)
| | today | climate by cause | and air by cause |
|---|---|---|---|
| warmth, degrees, at 5, 25, 50, 75, 95 of 100 | -40 -40 8 20 40 | -138 -72 10 26 115 | -136 -72 9 36 117 |
| sea, share | 0.08 0.45 0.57 0.65 0.90 | 0 0.08 0.50 0.85 0.99 | 0 0.09 0.48 0.85 0.99 |
| temperate | 220 | 125 | 230 |
| ocean | 63 | 35 | 72 |
| desert | 57 | 103 | 174 |
| ice | 145 | 178 | 323 |
| volcanic | 24 | 68 | 111 |
| without air | 409 | 409 | **0** |
| metal, eye | 72, 10 | 72, 10 | 72, 18 |

By light, climate by cause (warmth in the middle, sea in the middle): up to 0.2: -133, 0.89 · to 0.36: -71, 0.83 · to 0.6: 4, 0.66 · to 0.9: 11, 0.52 · to 1.19: 18, 0.45 · to 1.5: 31, 0.13 · to 1.73: 49, 0.04 · over: 114, 0. **From 0.36 to 1.19 the thermostat holds the middle world between 4 and 18 degrees, and nobody set that.** 117 worlds are partly ice, 193 are mild.

**The name fits the ball:** it is worked out from the causes, so that a world has the same name from afar as on its ground, without the ground being made. Against finished balls it is right in 33 of 36 (56 of 60 in a longer count); sea, ice and fire fall within 0.02 to 0.03 of what the causes say, dry ground within 0.09.

### Air: of the 263 without, how many keep theirs by cause?
**All 263.** Speed to leave them: 24 to 88 kilometres a second (the Earth 11, Mars 5). The most exposed one would need 77 times its light to lose its air, the middle one 3,300 times. Neither pull, nor light, nor a red sun's hard light, nor age takes it. Because they are 1.75 to 4.5 Earths wide, by cause there is no dead world of rock among the planets, only among the moons.
- **How thick** then comes from the same die as the water, and from size: 18 worlds under 0.1, 22 to 0.3, 48 to 0.5, 46 to 0.7, 73 to 0.9, 56 over. Today there are two airs, none and 0.47.
- **What it costs, to be known before the word comes:** the airless balls go, and a third of all worlds are then frozen ones. By the sheet's own count, worlds with a near twin: today 20, climate by cause 20, with air by cause 26. `docs/lanes/world-pasts` draws the pasts of airless worlds: with this on it has only thin airs left to work with (18 under 0.1).
- **If dead worlds are wanted, the honest cause is size:** planets under some half an Earth, near their sun. None are dealt (`universe.ts`: the smallest is 0.14, that is 1.75 Earths). A few small ones would bring them back by law. Not mine to change.

**Who reads `body.air`** (all get the new one, for it is written once, in `bodies.ts`): the land (`planet.ts`: thickness, craters, wearing), the climate, the weather (`climate.ts`), the sky from below and inside a storm (through `World.thick`), the colour from afar (`true-colour.ts`, through `hueWorldOf`), EDIT's card (`edit-model.ts`), HOME's guide (`dive.ts` `homeWorlds`), landing (`layers.ts`), eye worlds, FLY THE LAND's choice. **One reader went by itself:** the ring of air round a far ball (`edits.ts` `skyAir`) worked it out anew from size and tone. It now asks what was written.

### The causes, and where the numbers are from
The paper sites can't be reached from the machine this runs on. **S**: a search showed the number, with its paper. **M**: from memory of the paper, to be checked by whoever can open it.
| Cause | Number | From |
|---|---|---|
| a wet world's sea boils off | 1.19 of our light (Earth 1.11, five times as heavy 1.19) | Kopparapu and others 2014; S: inner edge 7 in 100 nearer for five Earths; M: 1.107 itself |
| a nearly dry one's | 1.73 (415 watts a square metre against 240) | Abe and others 2011; S: 415 |
| between the two: sea is lost until it bears its light | shape of the curve is mine | Kodama and others 2015; S: that it happens |
| carbon falls as snow | 0.356 | Kopparapu 2014; M |
| the rock's thermostat; none on a world all sea | on from 5 in 100 sea, off under 10 in 100 land | Walker 1981; Abbot and others 2012; S: that a water world has none; the spans are mine |
| ice throws light back: 0.60, under a red sun 0.42 | | Budyko, Sellers 1969 (S: 0.62 in use); Shields and others 2013; M |
| warmth kept: grey air, a step of 0.75 | set so that the Earth comes out at 15 degrees | textbook |
| pull by width | mass as the 3.7th power | Zeng and others 2016; M |
| which worlds keep air | light against the 4th power of the speed, through Mars | Zahnle and Catling 2017; S: the 4th power; M: that Mars stands on it |
| sea by share of water, whatever the size | half the ground at 0.42 of the Earth's | Cowan and Abbot 2014; S: that size doesn't matter |
| heat inside: size, years, a near sun's kneading | sizes set so that the middle world is 1 | mine |

### What isn't right
- **The far worlds are frozen through and look much alike.** That is the ice step.
- **A giant next door doesn't knead a world,** only its sun does: a world is made without knowing its neighbours.
- The name comes from the causes and not from the finished ball, against the brief's words; the reason and the proof are above.
- **Eye worlds** are as they were. Their twilight line still has its small limit (4 degrees either way).
- By law a world at 1.19 of our light cools for a stretch as its sea boils down (less vapour to keep it warm), so "nearer is always warmer" is claimed outside that stretch and from one end of it to the other.
- Places that ask for the name are still many (`biome.ts` and `planet.ts` no longer do); the list comes with that step.

**Proof:** 15 claims, each with its fault seen red. Types, lint clean. Old checks run: edit, body-editor caches, turns, eye, home arrival pass; `check-terrain-shattered` and `-drowned-salt` fail in OTHERS, and did so before this lane (same four worlds); two faults in them pointed at a line that is gone and are aimed anew.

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
