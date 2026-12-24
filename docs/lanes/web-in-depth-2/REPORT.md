# THE WEB IN DEPTH, second round: report
Branch `claude/web-in-depth-2`. `JOURNEY.on` is **off**; to see it: `?journey=1`. Look first: `stills/first-19-then-shape-then-room.png`, then `film/the-web-in-depth.mp4` (30 s, 19 MB), then `stills/turns-5-10-15-27-36-whole-and-cut.png`.

## What isn't right
**Against `true-shape-2.png` and picture 19:**
1. **Fewer knots than 19 has, and smaller.** 19 glitters with hundreds of white-gold dots: those are galaxies, and none are drawn here yet. The web alone is quieter.
2. **The largest knot, right before one's face, is still a full yellow patch** in its middle. Its edge is loose now, single points, and the threads run into it; but so many points meet there that every cell is taken.
3. **5:00 is nearly even grain.** Dim, as asked, and one sees that something is there; a thread hardly yet.
4. In the shape some threads run dead level or upright. The gathering's own grid shows there (its squares are two cells wide in the shape). It is best seen in cycle 456 from the front, and hardly from anywhere else.
5. Between 1.6 and 2.2 on the way in, the shape goes over into the web by the finer points coming in among the coarser. For about two seconds one sees both.

**Otherwise:**
6. **Firefox itself was not run.** Its engine was (Ubuntu's `gjs`, no browser): the same numbers, the same picture. How Firefox shares its time and memory with the page I can't say. Safari's engine was run as Ubuntu has it (WebKitGTK), not on a Mac. Both only on Linux: no Windows this time. The first round's way (the fleet) pushes a branch of its own, and I was to push to this one alone.
7. **Safari's memory is no better.** The slowness is cured (below); the memory still comes to about 850 MB over an empty tab for a moment, while the ripples are made. Chrome: about 420, and 440 later on.
8. **6 ms is not measured on the gaming PC.** Please run `node Temp/WEB-DEPTH/speed.cjs` there, nothing beside it: under a minute, both windows, old against new in turns, the cycle of 10 minutes too. The table below is this slow machine's.
9. Early in the hour (about 6:00), in the room, at a cycle of 10 minutes, a thread can step by up to 5 cells from one moment of the web to the next: box by box, not all at once. At 27:00 by 1 or 2. In the shape never by a whole cell.

## Decided on the way
- **Every point is one cell, at any distance** (your feedback of 18:56). The soft grains are gone altogether. A point is a fixed seat in the cloth, the same at every moment. In each box they come in ranks: from far the first few stand for all; as one nears, others join them, and none goes.
- **The coils** (19:32) had two causes. Where cloth has fallen in, its places snap to the planes of the gathering's own grid, so a thread stood in steps; and each step, read from one dot to the next, counted as a knot, hence yellow. Now the stretch is read over three dots, and each point has its seat along its thread between two planes.
- **The shape's middle lies about a third of the way from the centre to the map's own block.** Before, 15 in 100 of the block was within the shape, now 69; and the centre is no longer dead in the middle. At 36:00 it is a dim glow, plain only when cut open.
- **The growth** is the gentle map's own law from `rails.ts`, twice (`GROW`), for all three lattices. **The block's galaxies would stand 0.03 of a map from where the web had them before, 0.07 at the most** (58 and 140 million light-years); `carry` takes them along.
- The block's own lattice keeps a little more body in its knots (`KEEP.room`, 0.2; at 0.33 the threads went thick).
- In any window the shape takes the same part of the height: 83 to 90 in 100 as it turns.

## What was asked
| | |
|---|---|
| The places | `web-places.ts`. `askPlaces(state, { id, q })`, then `placeNow(state, i, out)` hands x, y, z and light, in step with the picture. Told in words there: places come back unfolded. Of 1,000 asked through the door, all stand on a thread's own points. Room for two more lists in the caster. The one place where the next lane takes over the eye: `inAtLast` in `web-eye.ts` |
| Near things | No longer soft at any distance |
| Safari | Making a moment's points took 20 to 47 s in the first round, now 2. It is a kernel (`scripts/web-kernel/points.c`), which every browser runs alike. What is made once a cycle has a helper of its own that is then ended: it leaves less behind, but the height of it is as it was (7 above) |
| Motion off | Seen in the built page and claimed: the picture stands, a notch is one whole step, a turn stops where the hand lets go |
| The words | `A MODEL. NOBODY CAN STAND HERE`, once |
| The longer reach | 24 cycles (456 to 467, 476 to 487): no dot goes farther than 77 in 100 of what is looked at |
| The comb in `fill-27` | Gone with the grains |

## Does the helper keep up at a cycle of 10 minutes?
Yes, by laying its moments farther apart, and by always being one ahead. Here a moment takes about 6 s, and the hour runs on 0.6 minutes meanwhile; so its moments lie 0.75 apart instead of 0.25. A claim plays it with a helper of 10 s: the web shown is never behind the hour.

SPEED_TABLE

## Proof
CLAIMS_LINE
SAME_LINE
VERIFY_LINE
SUITE_LINE
RIDE_LINE
The same for everybody: Chrome, Safari's engine and Firefox's engine hand the same numbers (marks ENGINE_MARKS).

## Touched outside `web-*`
`docs/omega-files.md`, `OmegaJourney.tsx` (one line said instead of two). New: `scripts/web-kernel/points.c`.

## Questions
1. The shape's middle beside the centre: right so? "The shape is drawn round it" was the brief's word; it still lies deep within.
2. `carry` still has the steps of the grid in it, a 256th of a map at the most. For points they are gone; the galaxies, when they come, want the same (`LOOSE` in `web-points.ts`), or a crowd of them will stand in rows.
