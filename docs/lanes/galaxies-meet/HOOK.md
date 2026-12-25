# Hooking GALAXIES MEET into the map (`cyclical/sim.ts`)

It has been done once, in memory: `scripts/omega-pair-hook.cjs` puts these steps into `sim.ts` as text for film 2: steps 3 and 4 for one pair,
seen deep, with `gas` 0.85 and `age` 0.25 set by hand. Steps 1, 2, 5's slices beside a live frame, 6, 7 and `drawFar` are read from the code and not yet tried. Nothing in `sim.ts` is changed yet. Drawing: `pair-draw.ts`. Making: `pair-make.ts`.

**1. The kept meetings of a frame.** `greatListOf(cycle)` (null until it is made; never wait for it), its `kept`. One is on when
`f = (state.rails.f - m.start) / m.len` lies in 0 to `MAKE.home` (1.3). The short form is `m.len < GREAT.long * 0.75`. Past
`MAKE.home` the lighter's dot is not drawn for the rest of the hour and the heavier's is drawn by step 6.

**2. From a meeting's patches to dots.** `m.i` and `m.j` are places in HIGH's lattice. Once a cycle: a table, patch to dot, from
`patchIndexOf(matter.qx[d], matter.qy[d])` over every matter dot (-1: none). At HIGH every patch has exactly one dot (18,050 of each). At
MEDIUM and LOW many have none: leave such a meeting out. The heavier is `hostOf(a, b)`: kind `KIND_IDS[trait & 3]`, size `sizeOf(trait)`.

**3. Both leave the crowd.** In `drawDeep`'s loop, and `drawMatter`'s: `if (inPair(i)) continue;` before `crowdAdd`, only for a pair that
step 4 will draw this frame. Place each by the sum `placeDots` does (`zoomOf(view.height, lift[i])`, `baseOf`, `view.k`), NOT out of
`placed`: that leaves out what is off the screen, and the visitor's rail often is while the visitor is in the middle of it.

**4. The call**, right after `crowdDraw(...)`:
- Each one's `cells`, stamp, twelve inks and `young`: `stampFor` with a crowd of the two, `STAMP_NOW.tones` COPIED after each.
- The visitor's own zoom goes to the host's by the first pass (`own * (host / own) ** ease(f / 0.25)`): they stand at different depths.
- `heartsOf(pair, f, railA, railB, hostCells)` gives the two places. Then the halo at each (`shapeAt(..., body = false)`), then
  `drawPair(pixels, w, h, pair, now)`, then `coreAt` at each. From `pair.swing.moments.meet` on: one halo and one core, the host's.
- `fresh`: the freshest matter's ink burning full, 0.3 toward white. `floor`: `drawDeep`'s.
- Under `SMUDGE.shapeFrom`: `drawFar` in place of the two dots (it needs only `swing`, `ask` and `swapped`).

**5. Making, and the slice of time.** `makePair(ask)` is a generator: go on with it for 2 to 3 ms a frame; until it is done the two are drawn as
their stamps at their rails. The approach lasts 100 seconds, so ask for it as the meeting begins. `ask` wants the visitor's `cells` at the HOST's
zoom, `gas` (1 less 0.6 of `m.youngest / GREAT.gas`, held at 1) and `age` (1 less the mean `rails.potential`). After drawing:
`aheadOf(pair, f, cells, reads)`, 100 reads a frame at 30 cells wide, 800 at 200. At most three pairs have grains, the largest on the screen;
the rest stay two dots with their stage from `great-stages.ts` (they are not on `heartsOf`'s path: fade one way into the other).

**6. After it.** `freePair(pair)` gives `left` (3 kB): keep it by meeting, and drop the pair (drawn again it throws). The host is then `drawLeft(...)` between its halo and its core. Somebody
who comes later has no `left`: make the pair in slices and free it at once; it comes out the same.

**7. Pointing and going there.** `dotUnder`, `dotsNear`, `dotAt`, `goStep` and `camForDot` read the rails. A dot in a pair must answer with its place
from `heartsOf`, and a lighter one that has merged with the host's, or the hover, the click that goes there and the dive miss it.

**To settle first.** Meetings are close in the universe but often not on the screen: over five hours the median gap at zoom 24 was 10 to 15 of a
galaxy's half lengths, a quarter over 18 to 27 by the hour (depth and the spreading of space). `heartsOf` brings the visitor in however far it
is, which can be right across the screen in 100 seconds. Either keep only meetings under about 20 half lengths, or accept the long flights.
