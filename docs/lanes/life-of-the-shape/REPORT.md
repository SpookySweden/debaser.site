# THE LIFE OF THE SHAPE: report
Branch `claude/life-of-the-shape`, with `claude/the-web` (round 5) joined in. **It is on the page behind its key:** `?journey=life` shows it for one tab; the switch (`JOURNEY.life`, `web-words.ts`) is off, and without the key none of its files is fetched. Look first: `film/hour.mp4` (film 2, the hour from outside, 41 s), `film/way-in.mp4` (film 1, the way into the last light and one galaxy torn, 41 s), `stills/hour.png`.

## What isn't right
1. **THE BAR FOR COST ISN'T HELD IN THE LARGEST WINDOW.** At 600 x 323 the middle picture is up to 5 ms over 14, worst in the last light, half way in and before one has the whole; at 480 x 258 three moments of the way out and 38:00 are over it; 384 x 216 holds it everywhere. Measured on a slow machine that wavers by a third; not measured on a good one.
2. **One waits for it:** about 28 s in the map before the first roll out works (25 s in Chrome here); a cloth till 40:00 takes 7 to 8 s, the last one 16. The page never stands still for it. Memory in the one process that does all: 1.4 to 1.8 GB at its dearest moment, which is a lot for a small machine.
3. **From within, threads near the eye are loose points.** The woven cloth belongs there; it isn't joined. At 36:00 to 38:00 the last place is still little drawn together and looks like powder; from about 48:00 it is the picture of the films.
4. **THE TWO DARKS ARE NOT YET ONE ON THE PAGE.** `MASS` isn't in this line. The whole goes by `ONE-DARK.md`'s dates; the map's own ending is still its old one. Who stands out there at 44:00 and goes home by W sees the map with its old dark. The dates fit as soon as `MASS` comes in, and should be turned on with this key.
5. **On the way out the web isn't bent to the map's own galaxies,** as `?journey=out` does it: the map's galaxies ride out with one and join the web by their light, not by lying on its threads. The web's own galaxies outside the map aren't drawn.
6. **At the crunch one who wasn't out there at the opening sees only a few lights:** it is the map's own sparse picture then.
7. **In the hot hours the map's picture goes round the ball twice,** not five times as at true width: at five one sees specks. Near the ball's head and foot its rings are drawn wide.
8. **Two knots nearly alike:** in one cycle of six (490) the heaviest knot is another one on charts twice as fine. The choice is made once and always the same way.
9. **At the turn of the cycle there is one picture of 1.3 s.** It is the map's own (seen with the map alone too).
10. **Not tested in Firefox or Safari.** The helper puts in the one sine for everybody (`web-same.ts`), so the web should be the same one there; that is reckoned, not seen.

## What a picture costs
Slow machine, 4 processors, plain node; each made four times and the quickest counted. Middle / one in twenty, ms. The bar: 14 / 18.

| | 600 x 323, two runs | 480 x 258 | 384 x 216 |
|---|---|---|---|
| On the way out: 1.08 maps wide | 12.6 / 15.4 and 17.7 / 19.1 | 14.4 / 21.4 | 7.4 / 8.1 |
| 1.25 | 10.5 / 11.2 and 13.4 / 14.5 | 16.3 / 18.4 | 6.7 / 7.0 |
| 1.5 | 11.6 / 14.4 and 14.0 / 15.2 | 12.1 / 24.0 | 9.9 / 10.8 |
| 2 | 14.7 / 15.3 and 13.7 / 17.1 | 11.3 / 12.5 | 11.4 / 12.4 |
| 2.6 | 16.9 / 19.0 and 16.9 / 18.8 | 13.3 / 13.5 | 11.9 / 13.6 |
| The whole, 27:00 | 11.1 / 12.6 and 12.2 / 12.6 | 9.6 / 11.6 | 11.0 / 12.2 |
| 38:00 | 16.9 / 17.8 and 14.6 / 15.8 | 14.4 / 16.2 | 10.9 / 13.2 |
| 43:00 | 16.8 / 17.4 and 15.7 / 18.9 | 13.9 / 14.4 | 10.0 / 10.7 |
| 46:30 | 15.4 / 15.9 and 13.2 / 14.1 | 12.4 / 13.7 | 9.4 / 10.0 |
| 48:00 | 13.1 / 13.4 and 11.6 / 13.1 | 11.4 / 12.9 | 7.5 / 7.8 |
| Half way in | 17.7 / 20.0 and 17.4 / 22.2 | 11.7 / 16.5 | 8.1 / 9.1 |
| In the last light | 17.4 / 18.5 and 19.4 / 21.5 | 12.5 / 14.8 | 8.3 / 8.4 |

One number would bring it down: `CAST.budget` (points a picture). It was left, for at fewer points the near threads fall apart at 46:30 and 48:00. The first run at 600 x 323 had another check beside it, and so may the other two windows' have had.

| In the helper | |
|---|---|
| Once a cycle | about 22 s |
| A cloth till 40:00 (two charts, for the way out shows both) | 7 to 8 s |
| The last cloth, once, ahead of 40:00: it serves to the end, for the dark is reckoned at every picture | 16 s |

## What is claimed, and the fault that turns it red
`node --max-old-space-size=5000 Temp/check-omega-life.cjs` (a minute and a half); `--plants` puts every fault in, one after another: each was seen red. Dates as the map's (the centre 15 degrees nearer), nothing drawn that has gone in, nothing leans before 36:00, no thread's place jumps from one picture to the next while it leans, all matter is there at 48:00 but what has gone in, no line round the dark, black from 50:45, one place wherever one goes in, no leap of light on the way in, the kernel beside the plain sums, nothing fetched without the key, the map cell for cell at the map, out there through the turn and into the next universe. In Chrome (built site, mock data, `Temp/LIFE-SHAPE/drive.cjs`): all of it ok, no error.

## The films
**Film 2:** the opening, the soup, the clearing and the crunch are the map's own picture of that minute, laid round the ball as a globe's map is (`life-hot.ts`), so both are at the same moment always. Then the web, cloth by cloth at even steps of growth. 1 leap in 1,230 pictures: 34.1 s, the point bursting into the next universe.
**Film 1:** one cloth, one eye, no cut; no leap in 1,230 pictures. Out again is the same way back. The torn galaxy (`life-torn.ts`) is reckoned star by star in the pull of the dark; **it is in the film only, not on the page.**

## The stills (second push, by `ONE-DARK.md`)
All six are ONE round web, not five of a box and one of a ball: so nothing changes web between 48:00 and 50:00. Cycle 480, growth 2, no head start, one eye, one side, one scale of light, 600 x 323.
- **How far round one sees** (14:37Z, 2; `life-look.ts`): all of it to 45 degrees, unevenly thinning to none at 70, till 40:00; then that end moves outward, slowly at first, and is past the last place at 47:00. No skin at 12:00, 27:00 and 40:00, and the ropes have their weight without an ink touched.
- **How large:** by the root of the site's true width, and what is seen always fills that. A choice for the eye: it is seen to shrink, and the eye follows half the way.
- **The eye opens at the end:** from 46:30 to 50:00 the light rises to 2.2 times, for by then there is little left. That is the one place where the light's scale is not the hour's.
- **27:00 looks square from this one side only:** counted by direction over three cycles, corners hold 0.6 to 1.7 of even, ways along the axes 0.8 to 1.35: chance, not the charts.
- **The dates are the map's:** its near edge, middle and far edge go in at 46:35, 47:57 and 49:11 (`ONE-DARK.md`: 46:32, 47:57, 49:11).

## How the round whole is made
- **Two charts meet.** On a chart that keeps angles the push is a slope divided by the scale squared, which is no slope of anything. Taken as one, each chart is wrong the other way, most of all at the seam. So the nearest true slope is gathered and the broad rest put back after; and each piece's way is kept as a way on the skin, which means the same to both. The last place has a third, finer chart. Matter by distance from the centre is even to a fifth, with no step at the seam (`Temp/LIFE-SHAPE/seam.cjs`).
- **The map's piece is in it:** the centre is the heaviest great knot of the free web; the map's block lies 96 degrees from it, its long side towards it, on `massSide`'s side; the free web is turned about its centre to where it is most like the block, then bent to it (unlike by 0.74 of the block's own waves before, 0.05 after).
- **As much matter is as much light however finely it is read:** finer squares fold in more places and gave up to twice the light; taken out by the size of the piece.
- The ripples on the skin have the web's own strength: slope and bend within 5 to 15 in 100 of the box's, from 0.012 to 0.2 of a map (`spectrum.cjs`).

## Choices made without asking
- **What is stretched thin keeps its points.** A picture has about 215,000. What lies wholly behind the dark gets none, and what is dim and far fewer, more so as the dark grows: else the near side falls to powder at 46:30 and 48:00.
- **The light rises 2.2 times** from 46:30 to 50:00, outside and on the way in alike.
- After the turn (36:00) no roll leads from the whole into the map: a roll in leads to the last light, W or ESC to the map as it is then.

## Lines in others' files
- `web-words.ts`: `JOURNEY.life`, `lifeAsked`, `LIFE_ON`, `SAID_LAST`; `outAsked` is true for this key too; the view `'last'`.
- `web-door.ts`: `OUT.life`, the action `LIFE_ON`, and which file is fetched on the first roll.
- `web-ripples.ts`: `strengthOf` exported. `web-cast.ts`: `joined` exported.
- `app/components/backdrops/OmegaJourney.tsx`: the key read, `LIFE_ON` sent before the first roll, the line in the last light.
- `massSide` is written once more as `sideOf` in `life-dark.ts`: take theirs when `MASS` is in this line.
- For the keeper: `main` had moved on in ten files that aren't this lane's when it was last tried, and conflicts there; it was left alone.
