# WORLD LADDER: report

The land of a world no longer ends at 6.2 km a sample: five levels under COUNTRY, each four times finer, down to 6 m, on every green, ocean and sand world. The river found from 400 km up is the same river at 100, 25, 5 and 1 km. Branch `claude/world-ladder`. **Its switch, `GROWN.deep` (`grown/deep-switch.ts`), is off:** the land and its tiles are the branch's it began from, number for number, and nothing more is loaded.
**To look at:** `stills/one-river.png` (green), `sand.png`, `ocean.png`: one river each, 400 km to 1 km, my own shaded relief from above; `down.mp4`: the same way in 20 seconds; `stills/site.png`: the site's own picture, left without the ladder, right with it. What a piece is: `PIECE.md`; three of them as files: `pieces/`.

## What isn't right
1. **Floors move the land more than on the bench.** Where a level lays a valley's floor of its own, the ground there and at its foot is lower than the level above says by 1 to 12 % of the land's spread (root of the mean square; DISTRICT 1.2, VALE 5.9, PARISH 11.8, FARM 6.9, FIELD 6.9). On the bench it was up to 1.2 %. Everything else keeps to 0.13 to 0.27 %. The cause: a floor is as wide as the brief's law says also on a steep hillside, where a real river has hardly one. I'd let it narrow with the river's fall; that changes the law, so I left it.
2. **One great river in 2,682 doesn't go on beyond a joint as it should:** at DISTRICT, over a cube's edge, on an ocean world, two COUNTRY pieces have it four samples apart. Under DISTRICT none is lost. That is COUNTRY's, not the ladder's; the ladder joins such ends where it can.
3. **Small brooks break off at joints.** What isn't handed down yet (under 4 samples of the level above, 64 of its own) each piece finds for itself. In the stills there are a few short lines that begin or end in nothing; the site draws rivers from 188 samples of full rain on, so there it isn't seen on green worlds.
4. **The worst single pieces** are flat coasts: 7 % off at one DISTRICT piece whose land hardly rises. The claim is held over all pieces of a level together, not by each.
5. **When DISTRICT comes in, a river moves aside a little,** by up to about one or two samples of COUNTRY: COUNTRY draws its lines with a wide bend that its own beds don't have, and the ladder follows the beds. Below that a line moves by a third of a sample from level to level.
6. **A river gets thinner than one is used to from low down:** the ladder draws it as wide as its water asks (a few hundred metres), COUNTRY some kilometres. From high up nothing changes, for no river is drawn thinner than a cell.
7. **Dark edges run along some rivers on steep slopes:** the groove the level above left lies a little beside the finer line, and both are seen.
8. **The site can't show FIELD:** its finest tiles have 48 m a sample, so it asks as far as FARM. FIELD is for whoever draws the ground under one's feet.
9. **Not ready, keeps today's ground under COUNTRY: ice worlds** (tongues have finer lines of their own). Eye, salt, volcanic and airless worlds have no grown land at all, as before.
10. **Lightly looked at:** deltas and the beds of canyons on top of the ladder. Both are laid over it as they were over COUNTRY, tiles bake without an error, but I judged no picture of one closely. @@BROWSER@@

## Proved: `node Temp/check-world-ladder.cjs` (three and a half minutes on four cores; `--plants` one more)
| Claim | Count | Its planted fault |
|---|---|---|
| JOINTS | ten worlds, 1,000 joints (94 over a cube's edge), 2,682 great rivers: 1 lost, see 2 | handed down only from 400 samples: 34 of 213 lost |
| MEANS | DISTRICT 0.27 %, VALE 0.13, PARISH 0.22, FARM 0.25, FIELD 0.15; floors by themselves, see 1 | a floor widened again: 2.8 % |
| RIVERS | 300 pieces: 0 of 7.6 million steps climb; 0 of 101,812 stretches lost; none stops on dry land | a bed raised by a metre: 515 climb; ends left as they are: red |
| SAME | 40 pieces in two orders and by a helper: to the last bit | a neighbour read that may not be there: 8 differ |
| NAMES | 14,000 places on seven levels lead back; PIECE.md and the code say the same numbers | 4,096 places a side: 1,924 don't |
| READ | 2,968 places as the tiles read them: the ladder's height; 5,205 places on its rivers: all wet | COUNTRY's line kept: nearly all dry |
| WANT | straight down: 18 DISTRICT, 17 VALE, 17 PARISH, 14 FARM asked for, coarse first, near first, after their parents; off: none | the farthest first |
| OFF | 208 pieces and tiles, fifteen depths, four kinds of world, all other lands on | a millionth added |

For JOINTS I allow one in a thousand at DISTRICT (see 2), and hard by a joint of two parents a stretch may have half its water, as each of the two tells its own.
**The film, measured:** from one picture to the next, the zoom taken out, a cell changes by 2 of 255 in the middle and 4.7 at the most, with no single picture standing out.

## Speed
`node Temp/world-ladder/time.cjs`, alone on the machine and on mains, a minute and a half: it says each level beside a COUNTRY piece of the same run, and whether one is dearer. Cloud machine, one thread, every land on, middle ones in ms:
@@TIME@@
A piece is 307 KB. Straight down from orbit 66 are wanted, 20 MB in each thread that holds them; 80 are kept at the most.

## Other checks
@@CHECKS@@

## What I changed that others may lean on
- `grown/ball.ts`: a piece's name is a whole number under 2^38, no longer an int32 (PIECE.md, 2). One list in `ground.ts` still cut it off; the claim OFF found it. **Whoever keeps names in an `Int32Array` or uses `|` on them must change that.** `ACROSS`, `SIZE` and `NAMES` go on to FIELD; `FINEST` is still COUNTRY; the last is `DEEPEST`.
- Merging `main` met four files outside my own (`BackdropThreads.tsx`, `backdrop.worker.ts`, `globe.ts`, `tiles.ts`): both sides kept, but the first pictures' practice is `main`'s new one. The lands had asked for the old one on small screens too; whether the new one does all they need there I haven't looked at.

## Decided alone
- All is worked out as on a ball of the Earth's size; another world is the same land at another scale (`deepestFor`).
- From 400 km the coast is ragged at every level: COUNTRY's own steps by samples, six kilometres each.
- DISTRICT also lays the floors wider than its share, to 9 km: nobody above it does.
- A river that breaks off is led to the nearest water that isn't higher; where there is none it ends in a pool.
- What the helpers are asked for under COUNTRY is no wider than what is seen, to spare memory.
