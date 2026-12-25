# CANYONS IN BEDS: report (2026-12-24)

**The shape is in, and it is off** (`GROWN.beds`, passed on by `terrain/grown/strata.ts` and kept in `bedded.ts`, which imports nothing; it needs `GROWN.rain` too). Nothing Luke sees has changed. It stands on LANDS TOGETHER BASE (5a2408204). The colours wait for the new ground: `bedAt` is their door.

**What he will see:** sand worlds, and the dry foothills of green ones, get ledges and walls that run level round every hill; a river in a narrow cut with the same beds on both banks. By light alone: no new colour. Where it rains nothing changes.

## What looks wrong, or is worse than before
1. **From high up there is little to see of it.** A great wall is a cell or two from a third of a radian up, so by the brief's own law it isn't there; it grows in evenly from about 0.05 radians up. In the film the canyon shows from about the sixth second, not from orbit.
2. **The cuts are 0.1 to 0.2 deep, not 0.36.** The rain has already worn most rivers down to low ground, and none may go under the sea.
3. **Steep hill country has four or five ledges one over another** (still 1, the right bank; from right above it looks like a map's contours). From the ground I find it a place; whoever says cake: a longer pile in `makeBeds` is the knob.
4. **More shimmer in one of six cases:** a fall right before a wall on a sand world, 4.56 cells in a hundred against 4.01 without beds (my limit was 4.51). The other five are within a tenth or half a cell (`Temp/canyons/flicker.cjs`).
5. **Specks:** four or five cells of rock's ink at a wall's foot here and there (still 3, left edge), and small lumps on a ledge where the beds had to give way to running water.
6. The rows of dark dots in narrow gullies are the old ones (LAND BY RAIN 3's point 4); a narrow side cut can add one.
7. Lit walls and walls in shade are told well; one that faces neither way is hardly told, until there are colours.

## How it is made
- **Beds** (`strata.ts`): the height of each sample is drawn through one rising curve, asked as finely as the eye is near (it is averaged over what a sample takes in, so a far wall goes over into a slope). A great bed after 0.10 to 0.16 of soft, then a low one; the hard ones are thinner than on the bench (0.005 to 0.008), or a cliff was only a steeper slope.
- **How much of its beds a place shows** is settled once, in the finest piece: bare rock, and land that really rises and falls there (0.045 within 0.0072 radians, whole at 0.088), or is cut. Then from the lowest sample up: none may be drawn under the one it drains to. The curve only ever lowers the land, so showing less of it always cures that.
- **The cut** (`canyon.ts`) lies in an array beside a piece's height (`Piece.cut`), never in it: no rain and no finer piece reads it. It follows the drawn river's own line.
- **The switch stands in `bedded.ts` alone**, and nothing a helper thread loads may import `switch.ts`: that file starts the helper, whose bundle then holds itself, and `next build` stands still for ever, even with the beds off. It happened to me; the OFF claim watches for it now.
- **The hook for ICE:** step "5b" in `pieces.ts`, "what is done to the finished land and read by no rain". ICE's branch had none when I looked first; whoever joins the two should look there.
- **Who asks the height** gets the drawn one, by reading the tiles, as before. `landAt` (`ask.ts`) still gives the land as the rain left it, whose water goes with it; nobody in the site asks it yet.
- **Walls in the picture** (`globe.ts`): no rock's ink on a wall the beds made (it was a red ribbon on one world), and a wall in full sun may be as bright as the look goes. Dunes climb none.
- **`bedAt(land, x, y, z, wide)`** in `grown/ground.ts`: the bed's number, hard or soft, ink 0 to 3, how bare the rock is, how far the beds show.

## Defaults I took
- The cut is deeper than on the bench (`DEEP` 0.45 for 0.3), as the rain has left most rivers low: 0.1 to 0.2 in the best places, never over 0.36. Its sides are 48 heights a radian (75 went to a rope of dots on the samples); the cliffs in them are the beds'.
- "Falls broadly by less than 2" is read as the highest less the lowest within 0.01 of a place. Read as the mean slope, a ridge's top and a canyon's floor count as plains too, and 92 of 1451 such places moved.
- Green worlds: beds up to 0.26 of the world's own height, none over 0.42.
- "Shows" as a wall means over 68 heights a radian in the picture: half of a wall's tone.

## Proved: `node Temp/check-canyons.cjs` (eleven claims, about 3 minutes; `--plants`: eleven faults)
| Claim | Found |
|---|---|
| No line on a plain | 396 places on plains: none moved. Of 9513 looks at a wall under three cells tall, 4 show (0.04%; I allow 0.2%) |
| How much is cliff (over 60 heights a radian), 12 whole worlds each | sand 0.0 to 0.7% (limit 15), green 0.0 to 1.3% (limit 5) |
| The curve | never falls; at most 0.126 off the land; 200 seeds |
| Water | on the land's own samples none of 1,317,384 steps runs up. Read between samples, as the picture does, 994 of 173,930 do that did not; the land itself has 2845 such |
| The same bed on both sides | 269 met, all between the same two heights |
| Joints | the steepest step 0.083, in open ground 0.091. Before the blend a cliff stands under 1.2 samples aside at 95%, 6.8 at 99% (without cuts 0.8 and 4.2) |
| From orbit to the ground | no wall over 1.4 samples from where it is seen |
| Rain over 0.30 | 7054 places, none moved |
| `bedAt` and the cliff | 259 of 264 walls lie in a hard bed, 5561 of 5561 ledges in a soft one |
| Off | pieces and tiles are LANDS TOGETHER BASE's, number for number |

**In a fresh clone of the pushed branch**, newest `main` in it (11688456): all of the above with its eleven faults red, `npm run verify`, the laws (726 cells, none otherwise than listed), WHO LIVES WHERE, the ground's words, LANDS TOGETHER's own check, `check-land-in-the-picture`. `same-sky.cjs` against `main` with all switches off: 1604 pictures, all the same.

**Both switches ON** (by hand in that clone; the branch has them off): `next build`, 881 files read as JavaScript, a start, 30 pictures of the sky without an error, and motion off in a real browser. **Not done:** the packed site itself flown down to a canyon in a browser; the film and stills are the site's own drawing in Node.

**Red, and not from here.** Each gives the same words without a line of mine:
| Check | Red also on |
|---|---|
| `check-land-by-rain` VALLEYS, 13 of 18 places (17 before the newest `main`) | LANDS TOGETHER's tip (73886d68) |
| `check-terrain-drowned-salt` OTHERS | the same tip |
| `check-terrain-shattered` OTHERS; `check-terrain-night-light` SOFT, STARS | LANDS TOGETHER BASE with `main` merged in (night-light is green again on their tip) |
| `check-terrain-sun-air` LAND | LANDS TOGETHER BASE with `main` merged in |

One word of mine was wrong on the way: the commit "every claim holding" (907e82999) had one PLAIN place red; the check itself had looked past a narrow canyon beside that place, and is mended.

## Time: NOT on the laptop
`node Temp/canyons/laptop.cjs` (alone, please; `--dot 4` for his other size). On this cloud machine, one fall each, so a pointer only, middle picture and the one in twenty that is slower (ms), beds on against off: coming down 4.7 and 24.0 against 5.3 and 20.3; the first two seconds down 7.4 and 9.6 against 7.6 and 9.3; a slow drag 9.5 and 11.6 against 9.4 and 11.1. One picture of the drag took 53 ms with the beds on, 15 without; I have not found what it was. A piece 206 ms against 192. A finest piece with beds keeps 564 KB for 359, so fewer are kept (71 for 111).
