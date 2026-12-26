# Worlds let go: the report

## What isn't right, first
PLACEHOLDER_WRONG

## What one will notice
The tab no longer grows with every world one looks at. The last worlds one was at (three, as most are) are kept as they are; the ground of those before is forgotten and made again while one flies back.

## The fault, seen and proved
24 worlds one after another, each from orbit and down to its ground, then the same 24 again. The site's own sky without a browser (`Temp/worlds-let-go/ride.cjs`), after clearing up, over the page that had seen one world:

| | after 8 | after 24 | the second round over the same 24 |
|---|---|---|---|
| Today's `main` | +101 MB | +318 MB | +363 MB at its 16th |
| `main`, every world but the last taken out by hand (the cause taken away) | +9 | +13 | +10 to +14 |
| This branch | +35 | +38 | +37 to +41 |

What a world weighs: its river net 6.6 MB, its tiles 3 to 8, its clouds 0.5, the world itself 1.2. Nothing else grows with it: of the other stores in the brief `made`, `madeDetail`, `madeFrom` and `worlds` go together with the ground, `bodies` is one list for a galaxy, `firstWorlds` holds only worlds somebody has edited. The helper threads hold the one world they bake for, and end after 2.5 s with nothing to do.

PLACEHOLDER_PAGE

## The mend
One file of its own, `terrain/let-go.ts`, one call in `step.ts`, two short functions in `globe.ts` for edited worlds, two lines in `own-ink.ts`.
- **The limit is 40 MB** (`WORLDS_KEPT.bytes`). The heaviest world there can be is 17 MB, so any two always both fit, and three as most are: to and fro finds both.
- **Which stay:** the one followed or flown to, always; then the ones followed last. A world made only for its colour from afar goes before any that was visited. (That colour is behind THE NEAR WAYS' switch, off today; checked with it on.)
- **When:** one world a step at the most, once one has arrived and the camera rests in orbit. In a flight or a fall only past twice the limit.
- **Coming back:** the world is asked for as one sets off, then its rivers. Without that it came as late as at a first visit, and at one world of five its ground was whole 12 pictures after arriving, not 4.
- **An edited world** is put aside as it is, 1.2 MB, and only its ground goes. It has to be: made again from its edited body, up to 1,781 cells near its ground were others in the check's desert, and 15,751 in another test.

## The check
`Temp/check-terrain-let-go.cjs`: eight claims, each with a planted fault that turned it red.
PLACEHOLDER_CHECK

## Pictures, `main` beside this branch
`Temp/worlds-let-go/same.cjs`: ten worlds, from orbit and near their ground, then back to the first three. 8,478 pictures.
- The ten worlds: **0 cells apart in every picture.**
- Back to the three: 394 of 1,743 pictures differ, by 2,925 of 57,600 cells at the most. That is fine ground dissolving in again where `main` still had it. Once it is in, the same world is 0 cells apart from the first visit (the check's claim SAME).

## Checks run
PLACEHOLDER_RUNS
