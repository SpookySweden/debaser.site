# WHO LIVES WHERE: what was done

Life now settles by its own needs: every place on a world with life goes to the kind that lives best there. Nothing is set down on the land.
**The switch is `GROWN.on` in `terrain/grown/life.ts`, and it is off.** Nothing on the site changes until it is put on.

**The film: `before-new.mp4`** (30 s, 1920 x 1080). One world, one way over it, today's ground on the left and the new on the right: down from orbit over a range with a wet and a dry side, then along a river through dry land.

## What he will see
- **Provinces with clean borders.** The nets of single dots between two greens are gone.
- **Woods follow rivers through dry land,** with a strip of grass at their edge, and stop where the river's water does. A river that only ever drained dry land has no green.
- **A tree line at one warmth.** Woods hold the rainy ground and end where it freezes.
- **Reed on flat shores** of lakes and rainy seas, in place of today's big flat blocks of wetland.
- From far out the change is small: the same provinces, tidier. It is plainest from about 1.3 radii down.

## How it works
| File | What it does |
|---|---|
| `terrain/grown/life.ts` | the law: six kinds, their needs, the contest, the ragged edge, no crumbs |
| `terrain/grown/water.ts` | the three numbers a cell of the river net, and how well a place is watered (from the river's own bends, not the net's cells) |
| `biome.ts` | one line, in place of the table; and `frozenAt` |
| `rivers.ts`, `tiles.ts`, `planet.ts`, `ground-words.ts` | hand the water over; the corner's words read the same life as the ground |

A world keeps the switch it was made with. No height moves, and no draw is taken from a world's own dice.

## Where I left the first numbers, and why
- **Warmth:** grass, broadleaf wood and reed bear ten degrees more. These worlds run to 50 degrees, and rainforest came out bare.
- **Slope:** the site hands `biomeAt` a slope three times too steep, on purpose, for its rock. That is taken off again, or every wet hillside was a desert.
- **Rivers wet their banks only so far** (`BANK_WET`): enough for a wood, too little for reed. With the first numbers a quarter of a rainforest became reed.
- **Sloping shores drain,** or they drowned their woods and lay bare.
- **Moss on thawed ground doesn't freeze its lakes:** the site draws water on TUNDRA as ice, and moss lives where it thaws too.
- **Dunes and salt pans keep today's thin green banks,** as the brief says they stay as they are.

## The proof
`Temp/check-who-lives-where.cjs`: 15 claims, 45 seconds, and 16 planted faults, each seen red.

| Claim | Found |
|---|---|
| The same place is the same kind from orbit to the ground, within a border's width | 99.0 to 100% of the land on four worlds (the very same sample: 89 to 96%) |
| Along a river in dry warm land | 99.4% of 541 places on the banks green; none of 90 ten widths away |
| Beside such a river but high over it | none of 51 green (red with the height over water set flat) |
| Woods on a range's wet side, and its dry side | 79% and 18% |
| Rainy ground over 2 degrees; under 5 degrees of frost | all woods or reed; no woods |
| Rainy hillsides left bare | none of 250 |
| Crumbs: patches under 4 samples | 0.52% of the land from orbit, 0.2% nearer (2.2% from orbit with the sweep left out) |
| Seas, airless, volcanic, metal | not one sample moved, and no height on any world |
| A tile from a helper thread | the page's, to the bit |

- **Switch off, everything is as it was:** `same-sky.cjs` against `main` at 5be4f757: all 1604 pictures in 27 scenes the same, STARFIELDPLUS among them. Run before the last changes to the law itself, which nothing calls with the switch off.
- `check-terrain-readable`: every claim holds with the switch off and with it on (`GROWN=1`), STEADY the same either way. The run with it on was before the slope change.
@@REST@@
