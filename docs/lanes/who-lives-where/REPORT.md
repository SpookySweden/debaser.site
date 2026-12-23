# WHO LIVES WHERE: what was done

Life now settles by its own needs: every place on a world with life goes to the kind that lives best there. Nothing is set down on the land.
**The switch is `GROWN.on` in `terrain/grown/life.ts`, and it is off.** Nothing on the site changes until it is put on.

**The films** (30 s each, 1920 x 1080, `-crf 16`): one world, one way over it, before on the left and new on the right. Down from orbit over a range with a wet and a dry side, then along a river through dry land.
- `before-new-readable.mp4`: on the readable ground (`READ.on`). **This is the one for Luke.**
- `before-new.mp4`: on today's ground.

## What he will see
- **Provinces with clean borders.** The nets of single dots between two greens are gone.
- **Woods follow rivers through dry land,** a slim ribbon along a brook and a broad wood along a great river, with a real step of grass at the edge. A river that only ever drained dry land has no green.
- **A tree line at one warmth.** Woods hold the rainy ground and end where it freezes.
- **Reed on flat shores** of lakes and rainy seas, in place of today's big flat blocks of wetland.
- From orbit the change is small (see the feedback, point 2). It is plainest from about 1.3 radii down.

## How it works
| File | What it does |
|---|---|
| `terrain/grown/life.ts` | the law: six kinds, their needs, the contest, the ragged edge, no crumbs |
| `terrain/grown/water.ts` | the three numbers a cell of the river net, and how well a place is watered (from the river's own bends, not the net's cells) |
| `biome.ts` | one line, in place of the table; and `frozenAt` |
| `rivers.ts`, `tiles.ts`, `planet.ts`, `ground-words.ts` | hand the water over; the corner's words read the same life as the ground |

A world keeps the switch it was made with. No height moves, and no draw is taken from a world's own dice.

## FEEDBACK.md of 06:30Z
1. **Width: done.** The green follows how much water the river carries, how well it was fed and how high the ground stands: 0.0014 radians to a side along brooks, 0.0068 along great rivers. A third of it, at the edge, is grass.
2. **A wet and a dry side to every range: `climateAt` hasn't got it, and I invented none.** At 1609 high places with low land on both sides, on 16 worlds, the side the wind comes from is wetter at 78%, but clearly so (by 0.15 of 1) only at 54%, and at 10% the lee side is clearly the wetter one. The middle difference is 0.18. So about half the ranges can show two sides. A stronger one means changing `climateAt`, which also moves the rivers. (`Temp/who-lives-where/shadow.cjs`)
3. **Filmed on the readable ground: done.** There all greens share one ink, the commonest one's. So the step of grass can't be seen on it, woods and grassland differ only by their clumps, and the film's world turns dark green because needle wood is now its commonest green. Provinces will need more inks than READ gives them: that is for PAPER LAND or a word from the coordinator.

## Where I left the first numbers, and why
- **Warmth:** grass, broadleaf wood and reed bear ten degrees more. These worlds run to 50 degrees, and rainforest came out bare.
- **Slope:** the site hands `biomeAt` a slope three times too steep, on purpose, for its rock. That is taken off again, or every wet hillside was a desert.
- **Rivers wet their banks only so far** (`BANK_WET`): enough for a wood, too little for reed. With the first numbers a quarter of a rainforest became reed.
- **Sloping shores drain,** or they drowned their woods and lay bare.
- **Moss on thawed ground doesn't freeze its lakes:** the site draws water on TUNDRA as ice, and moss lives where it thaws too.
- **Dunes and salt pans keep today's thin green banks,** as the brief says they stay as they are.

## The proof
`Temp/check-who-lives-where.cjs`: 18 claims in 59 seconds, and 19 planted faults, each seen red.

| Claim | Found |
|---|---|
| The same place is the same kind from orbit to the ground, within a border's width | 99 to 100% of the land on four worlds (the very same sample: 90 to 96%) |
| Along a river in dry warm land | 94% of 778 places on the banks green; none of 297 ten widths away |
| Beside such a river but high over it | none of 22 green (red with the height over water set flat). Few places: this land has no deep valleys |
| A river that only ever drained dry land | none of 97 places on its banks green |
| Woods on a range's wet side, and its dry side (ranges picked for a clear difference in rain) | 79% and 14% |
| Rainy ground over 2 degrees; under 5 degrees of frost | all woods or reed; no woods |
| Rainy hillsides left bare | none of 250 |
| Crumbs: patches under 4 samples | 0.52% of the land from orbit, 0.2% nearer |
| Seas, airless, volcanic, metal | not one sample moved, and no height on any world |
| A tile from a helper thread | the page's, to the bit |

- **Switch off, everything is as it was:** `same-sky.cjs` against `main` at 5be4f757: all 1604 pictures in 27 scenes the same, STARFIELDPLUS among them; four of the scenes again on the final code.
- `check-terrain-readable` with this switch on (`GROWN=1`): every claim holds on the final code, STEADY too.
- **The laws check, in real browsers:** 726 cells, 16 red and all of them on the known list. The ground's cells with this switch on: 26, nothing new. Both before the ribbons' width was changed.
- `npm run verify` passes, and the built page and the dev page both answer.
- **The 146 checks this change can reach,** before the last fixes: 141 green, five red.
  - `check-starfield-terrain`: mine. Three of its planted faults no longer found their lines. Aimed again, each seen red, green now.
  - `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand`: red with the same words on `main` on this machine.
  - `check-starfieldplus`: a speed limit that this machine misses now and then, on `main` too.

**One fault worth knowing about:** for a while this branch took the whole page down in a browser, switch off or on. A file read a number from another that hadn't finished loading. Every Node check and `verify` were green; only the laws check saw it. Mended, and the claim LOADS now catches it.

## What it costs
A tile of land takes 6 to 26% longer to bake (about 0.1 to 0.4 ms on 1 to 3), in the helper threads; the river net the same within the noise. Nothing is added to a picture. This cloud machine only: a pointer, not the laptop's truth.

## Not checked
- Speed on Luke's laptop.
- With the switch on in a real browser, only those 26 cells. The films come from the bench, not from the site.
- Worlds with SPIN or AXIS edited: the climate is made again but the rivers are not (as today), so the ribbons keep the first climate's rain.
- Moons, and night on the ground.

## What still looks wrong
- **Desert worlds hardly change.** Their dunes and pans come before the contest, so rivers through them have only today's thin banks.
- On worlds with a strong colour of their own (pink, violet) the kinds are close in colour from afar, so provinces are hard to tell apart.
- From orbit only the greatest rivers' woods show: a smaller ribbon is narrower than a sample there.
- Thin pink or grey outlines along streams, and speckled coast sand, are as they were.
- One shared sample in 30,000 differs between two neighbouring tiles (19 with the switch off).

Leaf colour by the sun's heat is left for card 2. No free models or helpers were used.
