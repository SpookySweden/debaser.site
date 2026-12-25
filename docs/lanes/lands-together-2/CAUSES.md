# The order of causes, and who asks whom
One order for the whole land. Each asks only what stands above it, so nothing is worked out twice and nothing hangs on what comes later. Each line has a claim in `Temp/check-lands-together-2.cjs`, with a fault planted for it.

| | What | Made | It asks | So that | Claim |
|---|---|---|---|---|---|
| 1 | **Rain and warmth** (`biome.ts`) | once a world, from the old seas | nothing | no border runs along the rain's own net | RULED |
| 2 | **The seas' level** (`grown/seas-book.ts`) | once a world | the rain on all that drains to a sea, the warmth over it | a sea is as large as what it is paid; the height moves, never the water | LEVEL |
| 3 | **Rivers and lakes** (`grown/pieces.ts`, `lakes.ts`) | WORLD, then REGION, then COUNTRY | the rain, the seas as they are now | a river runs on over a dried floor to the water that is left; a lake stands level; a pond to the coarser land is a pond to the finer | LEVEL, CUT |
| 4 | **Beds and cuts** (`grown/strata.ts`, `canyon.ts`) | with a piece, after its rain | the rain (none over 0.30), the frost, the rivers' water, lakes and floors | a cut ends at the old shore and at a lake; no ledge in mud | CUT, BEDS |
| 5 | **Ice** (`grown/ice.ts`, `flow.ts`) | tongues once a world, the rest with a piece | snow by rain and warmth, the rivers' ways, the valleys | where it lies or has carved no bed shows; no river or lake under it; the river begins at its foot | SNOUT, BARE |
| 6 | **Who lives where** (`grown/life.ts`), with thirst's bands | each sample | warmth, rain, the rivers' banks (`banks.ts`), then ice | nothing grows on ice; woods stand by the rivers that are drawn | COLD |
| 7 | **Loose sand** (`grown/dunes.ts`) | each sample | the drawn land's lie, the wind, the rivers | none on a dried floor, in a lake, on ice, or on what a river built | DUNES |
| 8 | **Deltas** (`grown/deltas-make.ts`) | one mouth at a time, after REGION | the river's soil (a lake keeps it), the sea as it is now | it stands before open sea; every arm reaches it, at every height; its reed and sand come before who lives there | MOUTH, SOIL |
| 9 | **Coral** (`grown/reefs.ts`) | strings once a world, the coast's by place | how warm the sea is, which seas fell, the deltas' mud | only in clear warm water: over 19 degrees, never in a sea that fell, never within 0.055 radians of a delta | REEF |

**At one sample** (`tiles.ts` `placeIn`), who has the word, the first that speaks: a string's island · a lake or a river's own water · what a river built · the floor a sea left · ice · loose sand · who lives there, and the bands.

**Everybody else asks one door:** `terrain/land-at.ts` `landAt(world, x, y, z, wide)`: height and slope; water, which, how deep, how wide, frozen or not; kind; ice, and how far out on a tongue; how far off the nearest river runs. `rockAt` has the bed of the rock.
It is the tiles' own reading, so it cannot say other than what is drawn (claim DOOR). `heightOf` is the height alone, much cheaper.

**For NEW GROUND:** `ROCK.bedAt = inkOfBed` (`ground-great.ts` asks `(world, x, y, z, height)` and gets one of its four inks or -1). `middleOf` there samples the world's own land: it should ask `heightOf`, or a grown world's steps go by hills that aren't there.
