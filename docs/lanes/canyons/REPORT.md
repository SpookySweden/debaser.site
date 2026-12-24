# CANYONS IN BEDS: report (2026-12-24)

**The shape is in, and it is off** (`GROWN.beds` of `terrain/grown/strata.ts`; the line itself stands in `switch.ts`, beside `GROWN.rain`, which it needs: in `strata.ts` the page would load the beds' laws while they are off). Nothing Luke sees has changed. It stands on LANDS TOGETHER BASE (5a2408204). The colours wait for the new ground: `bedAt` is their door.

**What he will see:** sand worlds, and the dry foothills of green ones, get ledges and walls that run level round every hill; a river in a narrow cut with the same beds on both banks. By light alone: no new colour. Where it rains nothing changes.

## What looks wrong, or is worse than before
FILL-LOOK

## How it is made
- **Beds** (`strata.ts`): the height of each sample is drawn through one rising curve, asked as finely as the eye is near (it is averaged over what a sample takes in, so a far wall goes over into a slope). A great bed after 0.10 to 0.16 of soft, then a low one; the hard ones are thinner than on the bench (0.005 to 0.008), or a cliff was only a steeper slope.
- **How much of its beds a place shows** is settled once, in the finest piece: bare rock, and land that really rises and falls there (0.045 within 0.0072 radians, whole at 0.088), or is cut. Then from the lowest sample up: none may be drawn under the one it drains to. The curve only ever lowers the land, so showing less of it always cures that.
- **The cut** (`canyon.ts`) lies in an array beside a piece's height (`Piece.cut`), never in it: no rain and no finer piece reads it. It follows the drawn river's own line.
- **The hook for ICE:** step "5b" in `pieces.ts`, "what is done to the finished land and read by no rain". ICE had none when I came to it.
- **Who asks the height** gets the drawn one, by reading the tiles, as before. `landAt` (`ask.ts`) still gives the land as the rain left it, whose water goes with it; nobody in the site asks it yet.
- **Walls in the picture** (`globe.ts`): no rock's ink on a wall the beds made (it was a red ribbon on one world), and a wall in full sun may be as bright as the look goes. Dunes climb none.
- **`bedAt(land, x, y, z, wide)`** in `grown/ground.ts`: the bed's number, hard or soft, ink 0 to 3, how bare the rock is, how far the beds show.

## Defaults I took
- The cut is deeper than on the bench (`DEEP` 0.45 for 0.3), as the rain has left most rivers low: 0.1 to 0.2 in the best places, never over 0.36. Its sides are 48 heights a radian (75 went to a rope of dots on the samples); the cliffs in them are the beds'.
- "Falls broadly by less than 2" is read as the highest less the lowest within 0.01 of a place. Read as the mean slope, a ridge's top and a canyon's floor count as plains too, and 91 of 1451 such places moved.
- Green worlds: beds up to 0.26 of the world's own height, none over 0.42.
- "Shows" as a wall means over 68 heights a radian in the picture: half of a wall's tone.

## Proved: `node Temp/check-canyons.cjs` (eleven claims, about 3 minutes; `--plants`: eleven faults)
| Claim | Found |
|---|---|
| No line on a plain | 396 places on plains: none moved. Of 10,128 looks at a wall under three cells tall, 6 show (0.06%; I allow 0.2%) |
| How much is cliff (over 60 heights a radian), 12 whole worlds each | sand 0.0 to 0.7% (limit 15), green 0.0 to 1.3% (limit 5) |
| The curve | never falls; at most 0.126 off the land; 200 seeds |
| Water | on the land's own samples none of 1,317,384 steps runs up. Read between samples, as the picture does, 884 of 173,930 do that did not; the land itself has 2845 such |
| The same bed on both sides | 256 met, all between the same two heights |
| Joints | the steepest step 0.083, in open ground 0.091. Before the blend a cliff stands under 1.2 samples aside at 95%, 6.8 at 99% (without cuts 0.8 and 4.2) |
| From orbit to the ground | no wall over 1.4 samples from where it is seen |
| Rain over 0.30 | 7054 places, none moved |
| `bedAt` and the cliff | 259 of 264 walls lie in a hard bed, 5561 of 5561 ledges in a soft one |
| Off | pieces and tiles are LANDS TOGETHER BASE's, number for number |

FILL-SUITES

## Time: NOT on the laptop
FILL-TIME
