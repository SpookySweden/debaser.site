# LIFE ON THE LAND: report

Films and stills are on this branch, `claude/life-on-the-land`, at its last commit; they don't go to `main`.

**Kept:** the ten views, to the last cell, where the switch `ALIVE.on` is off (all ten drawn with the line's own files at a2079d1fc and with these: 0 cells differ; `Temp/alive/off.cjs`). No ink was added, no figure drawn, nothing stored. **Better:** the land says who lives on it, and shows it at every height: a herd at the river, grazed ground pale beside tall grass, ways worn to the water, one mark a herd on the map, a swarm over its wood at dusk.

## Look at these first
| | What it is |
|---|---|
| `films/bank.mp4` | the evening bank is empty, they come down out of the bushes and stand side by side at the water (24 times faster than life) |
| `films/grazing.mp4` | a herd on its hill, each animal for itself (three times faster) |
| `films/birds.mp4` | a swarm over its wood at sunset (three times faster) |
| `films/year.mp4`, `stills/map.png` | one herd's year from straight above, dots only; the whole piece on day 200 |
| `stills/map-6km.png`, `from-300m.png` | the same grazed grounds from 6 km and from 300 m |
| `stills/seasons.png` | the same view in spring, high summer, autumn and winter, **on a trial sky** (see 1 below) |

## What the land says on the board's own piece (7.9 km across)
Its grass feeds some 1,070 grazers: seventeen herds of 10 to 99. They drink at the plateau's brooks and on the river's floor lower down. Nobody was placed. **At the board's landing itself no herd comes down any more:** the first round had one there, but it walked down the gorge's wall. So the bank in the stills is the plateau's river, 3.5 km off, where a herd of 29 drinks.

## Not right, or not known
1. **This world hardly has seasons** (it leans 7 degrees, lies at 25 degrees of latitude and is warm): grass grows all year. So the seasons are shown on the same land under another sky (leaning as Earth does, 45 degrees of latitude, 16 degrees at the sea). The laws hold there too; the picture is a trial and not this world. Autumn is still green in it: this piece gets 1,100 mm of rain, and straw comes from thirst.
2. **Not on a page yet.** The door (`alive/ask.ts`) is there and the bench goes through it; who calls it on the site, in a helper's thread, is the joining (`round/land-helper.ts` makes a square's `alive`, `near.ts` is told each picture where the animals are, `CallUp.move`).
3. **Not timed on a card.** Please time: the herd in sight near and far. Here only the processor's part, below.
4. **The dots are 2 to 3 cells from 300 m and spheres near by.** They read as animals by how they stand and go, not by their shape. Their one ink is the soil's: right on grass, but on the trodden bank in the shade brown stands on brown (`stills/bank-evening-drink.png`). The empty places for the owner's drawings are in `alive/figures.ts` (grazer, young one, bird; from the side, from above); nothing reads them yet, so filling one changes nothing until the joining.
5. **Dark flecks on moving bodies** (`films/grazing.mp4`): the near shade is made anew only now and then and lags behind who moves. It needs to be told that somebody went.
6. **Not built:** dust behind a herd; a herd putting up the birds; young ones; the herd's shade ends some 100 m from the eye, as all near shades do.
7. **The bank trodden down lowers the ground** (a ramp of 1 in 4, some 20 m wide). A wading herd stands on the river's bed and the water doesn't mind it.
8. **A herd uses some 9 of the 50 grounds it has:** grass is back within weeks here, so the near ones always give the most for the walk.
9. **Ours, not looked up:** mm of rain at the land's 1 (2,000), how many hooves make a way bare (900 in a season), from what warmth grass grows (5 degrees), how much warmer a noon is than its day (5 degrees), that a quarter of an hour's standing treads like three passings, 14 birds to a square kilometre of open ground, and when flocks leave and come. Each says so where it stands in the code; the others name their source there.
10. Pieces don't know of each other: a herd never leaves its own 8 km, and ways end at the piece's edge.

## Changed against the brief, and why
- **3.2 km from water at the most, not 5; 0.75 m a second on the way, not 1; shade and a second drink from 25 degrees at noon:** looked up.
- **Slope over 45 in 100 counts as a wall, not over 70:** cells are 31 m wide, and METRE's own ground in them was up to twice as steep.
- **Birds go by a sum too, not live:** then everybody sees the same swarm, and it costs less.

## Laws that were wrong, found by looking or by the check
Herds sat in the land's corners (now each settles in the middle of its ground) · ways were ruler's lines (a worn way is easier now, and no plain is wholly even) · green of the last month was eaten twice, once in each year · they waded over to drink on the far bank (each bank has its own place now) · they came down a gorge's wall · they stood across the river instead of along it · a drawer that makes the land taller from high up had buried them five metres deep.

## The check: `node Temp/check-alive.cjs --faults`, every claim with its fault planted and seen
The same year twice, in any order, sums nudged in their last digits · year 40 asked first, day 200 asked first · no way through water over a metre, over a wall or past a cell · under 2 m a second at every minute of a year and across New Year · drinks every day, twice when hot, home by midnight · eats no more than has grown · no water, no herd; rock, no grazing · each animal: none in a trunk, in deep water or in another; on over 35 degrees less than one moment in 500 (crags a metre wide), on a way one in 2,000 · no animal jumps, every five seconds of three days · short on the map is short at one's feet, 95 of 100 · no bird over 20 m a second · switched off, the door gives nothing.
Beside it: lint, tokens, types and the build pass (the types after `npx next typegen`, which a fresh copy needs).
**What the nudging doesn't cover:** the land's own heights are taken as given; that every browser has the same is the record's claim.

## What it costs the processor (this machine, with pictures being drawn beside it: so at the most)
A piece worked out once 260 ms, a herd's year 17 ms, all marks of a day 115 ms, one square marked 9 ms (all for a helper's thread); in a picture 99 animals 0.4 ms, 363 birds 0.4 ms.

## In the files of others
The line of 25 December, a2079d1fc, is merged in. (Its newest, 11ba0d8db, joins without a clash; tried on a copy, not proved.) Two of its files clashed and are joined: the calm's number and what beasts have done to a sample share one byte, four bits each.
`squares.ts` (a square may carry `alive`), `land-helper.ts` (the fourth byte's upper half), `round.ts` (one number told), `words.ts` (three lines: grass short, growing again or pressed, bare soil), `near-words.ts` (a stone that is a beast has one ink and is never under two cells), `call-up.ts` (`move`; how far off a beast is told).
