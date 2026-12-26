# ROLL FOUR ON THE WAY OUT: report
Branch `claude/one-cloth-roll4`, from `claude/one-cloth` b264a9d00. Every switch is off; `?journey=cloth` shows it for one tab.

Joined with `claude/the-seam` f706e51e3. Look first at `out-from-the-map-to-the-whole.mp4` (8 s, thirty pictures a second) and `roll-4-now.png`.

## What isn't right
1. **Red, and not from here: `way` in `check-omega-cloth`.** Light leaps by 159 in 100 at 0.015 maps wide, and one picture has 2.2 in 100 cells lit. `claude/the-seam` f706e51e3 by itself has the same: 160, 92 and 59 in 100 at the same three widths, 2.2 lit. Before the join it held here (22 in 100).
2. **`seam` is red as well,** in the light and in one dark picture: number for number what `claude/the-seam` has by itself. It was run on the join before the last changes, not after; `fast`, `steered` and `later` were not run on the join.
3. **With the helpers' times measured and not set** (`roll4.cjs --real`, 600 x 323, this slow machine): at two rolls a second all holds (1.11, nothing double). **At five a second a picture came a third of a second late once:** light 68 in 100 up in one picture at 1.38 maps wide, 1.27 off its width, two pictures double by 3.6 cells, and strands out are 83 and 84 in 100 of those in on the first two rolls (bar 90). The seam's code by itself, same ride: 1.57, 32 pictures double by up to 9.8 cells.
4. **One small change of ink is left,** 3.4 s into the film, 1.9 maps wide: the threads turn a little softer. The law for it is in `web-throw.ts` (`soft`, a whole number of cells that goes from 1 to 0 there); a cure at the root belongs there. What is done here makes up for it after the fact.
5. The helper takes 256 ms for a picture where it took 217: all leaves and not half of them.
6. Not seen in a browser or on the live site; the fleet was not used.

## The cure
| What | Where |
|---|---|
| A picture is carried by its THREADS' depth, evened out over squares, not each cell by its own | `evened` in `web-near.ts` |
| It is made for where the view will come by: along the known way, its turn and the shape's end with it | `on` in `out-journey.ts`, `Told.on` |
| **One picture at a time.** Small steps, each made for the middle of its own time, and it takes the last one's place at once: no thread stands double | `AHEAD` |
| **One ink.** The powder and loose dots were pictures of half the leaves, and beyond 1.9 maps parts no longer laid softly. Now all leaves while one moves, and the softness goes little by little | `AHEAD.fine`, `CRISP` |
| What a new picture needs is done over two pictures of the page, not in one | `readyNow` |
| A galaxy that comes in at the window's edge sits down on its strand at once, and doesn't shine before | `out-seats.ts` |

Nothing is kept from the way in for the way out: with the next picture always at hand it wasn't needed.

## Proof, on the final code
| `check-omega-cloth` | Two rolls a second | Five |
|---|---|---|
| farthest from its own width (bar 1.3) | 1.06 | 1.10 |
| pictures with threads double by more than 2 cells | 0 of 169 | 0 of 97 |
| whole strands out / in, 1 to 1.25 maps | 4.0 / 4.0 | 3.8 / 4.1 |
| 1.25 to 1.56 | 4.1 / 4.1 | 4.1 / 3.7 |
| 1.56 to 1.95 | 2.7 / 2.9 | 2.6 / 2.6 |
| 1.95 to 2.44 | 1.8 / 1.7 | 1.8 / 1.6 |

- **Four faults planted, each seen red:** `aswas` (both cures out: 1.37, 12 pictures double, strands), `nowhere` (made without knowing the way), `twice` (laid over one another), `scraps` (each cell by its own depth; seen at five rolls a second only, for in small steps it does little harm at two).
- Beside the bar of 90 in 100 the claim asks for 2.5 cells in 100 out to 1.95 maps: the old way in was in scraps itself, so "as good as in" alone would have let it by. Strands are compared width by width, so that standing still at one of them counts once.
- `off` (0 cells apart), `there` and `points` hold. `npm run verify` passes, build included.
- **Time a picture,** against `claude/the-seam` by turns, two runs each: out 12.4 and 12.5 ms in the middle (17.0 and 16.4), one in twenty 20.5 and 20.7 (25.7 and 26.6); home 11.6 and 11.7 (15.3 and 14.0), one in twenty 18.2 and 21.9 (21.7 and 20.1).
- **Memory:** the pictures held 6.8 MB (8.4), the kernels the same to the byte.

## The cause, by leaving out (from b264a9d00, before the join)
`cause.png`: the cloth alone at 1.37, 1.54 and 1.88 maps wide on the way out; left as it is, right with one thing left out. Measured by `Temp/ONE-CLOTH/roll4.cjs` (480 x 270, two rolls a second): how many cells in 100 lie in strands that hang together over a 16th of the window.

| Maps wide, out | As it is | Each picture carried flat | The view's turning left out | No picture made wider than needed |
|---|---|---|---|---|
| 1.3 | 1.02 | **3.96** | 1.03 | 2.38 |
| 1.5 | 1.61 | **4.08** | 2.53 | 1.55 |
| 1.7 | 2.04 | **3.22** | 2.76 | 1.14 |
| 1.8 | 0.69 | **3.03** | 2.44 | 0.88 |
| 1.9 | 0.55 | **2.50** | 1.70 | 1.46 |

1. **It isn't, first of all, the size.** The picture that lies there was made for 1.0 to 1.4 times the width one sees it at; one made for 1.03 times lies there in scraps too (1.92 maps wide).
2. **It is how a picture is carried.** Each CELL goes by its own depth. Under the map the cloth is lit in a thin layer and that is right; past the map all of the depth is in, so of two neighbours in one strand the one goes some cells this way and the other that way, and the strand is torn. Carried flat, the very same pictures are whole.
3. **The view begins to turn at 1.4 maps wide,** and a picture is made for a wider view, but with the turn of a nearer one: so it is never seen from where it was made, and that is why the scraps are worst from there on.
4. **Rolling in it is the same at 1.6 to 1.8** (0.7 to 1.0 where 2.2 to 2.4 is whole): there too the widths are 1.3 to 1.4 times off.
