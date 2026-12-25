# THE WEAVE, A: report
## THE MAKER: lane C's cloths as a kernel for the page
`scripts/web-kernel/cloth.c` (new), driven by `Temp/WEAVE-A/maker.cjs`. Nothing under `app/` is touched. A dot has a weight of its own from the first line; a cloth is told where it began and has a name (`cloths.json`).

### What isn't right yet
1. **The bar, said early: 6 s for ALL cloths of a picture in ONE helper is not reached.** One cloth takes 3.1 s, so four take about 12. Two helpers would come near it.
2. Only the gathering; not yet the laying down.
3. Looked at on one cloth (depth 4, plane 0). Every sum is one that browsers do alike, but no second browser was asked yet.
4. The coarse web itself isn't in these times: on the bench it takes some 23 s for depth 4 at 24 steps. The page has its own, with 14.

### One cloth, one core
| | lane C's Python | first | only what is seen | **fewer steps, wider gap** |
|---|---|---|---|---|
| seconds | 48.7 on four cores (124 of computing) | 25.3 | 6.8 | **3.1** |
| dots, millions | 2.7 | 2.7 | 1.04 | 0.66 |
| steps | 24 | 24 | 24 | 15 |
| ripples | | 2.4 | 0.4 | 0.3 |
| the coarse web copied in | | 1.6 | 0.8 | 0.5 |
| its push and flow | | 5.9 | 0.5 | 0.2 |
| the strips laid | | 3.1 | 0.8 | 0.3 |
| the strips' waves | | 5.8 | 2.5 | 1.0 |
| the strips' pull and slowing | | 5.8 | 1.4 | 0.5 |
| memory, MB | | 241 | 141 | 105 |

`stills/maker-faster.png`: lane C's upper left, "only what is seen" upper right, 15 steps lower left, 15 steps and gap 0.0028 lower right. The rope and the net stand; single small threads in the hollows lie elsewhere with fewer steps.

### What was saved, and how
- **Only what is seen.** A cloth is kept in blocks of 32 x 32 dots, and the coarse web tells beforehand where each ends. 6 in 10 dots end outside the picture and are not gathered.
- **The coarse web is far smoother than the cloth:** read at every fourth dot and drawn straight between.
- **Strips lie over one another by a quarter,** not wholly; the squares of their shares still sum to one.
- **Both ways of the pull out of one transform back;** meshes chosen so that little is wasted on rounding up to a power of two.

### What one could give up for the bar
Three cloths instead of four (a quarter); a gap of 0.0035 (about a third, not looked at yet); or a second helper (half the wait, nothing lost).

---
# Way A, over and under
From 07:44 lane C's cloths are the way (`FEEDBACK.md`). Below: what way A came to. Its pieces stay ready.

## Way A: what isn't right
1. Depth 3: the rope has threads now, but between them still a broad even body.
2. Grain in some hollows near a rope (depth 3 below it, depth 4 round the knot).
3. A rope far thicker than any in the originals stays half a wash; depth 5 was never good (a place inside a rope).
4. The exposure goes by depth and is set by hand.
5. No film was made.

## What was found
- **The suspicion is right.** My first test said "half": it was made on a narrow rope. Lane B's, on a broad one, is the good one.
- **Light by the square of the thickness, near before far:** true for a gas, and it brings the threads out where they lie one behind another (`over.cjs`). Galaxies are not dimmed: the web's gas takes its own line of light and hardly any starlight.
- **In a thick rope that isn't enough:** many cloths fill the same ROOM there. Letting what lies close together fall together, on a mesh about a cell wide that stands still in space (`settle`, `hills`, `pulled` in `over.c`), made the threads. Lane B found the same by its own way.
- **Refuted:** a coarser net where the cloth is pressed together. It brought fewer threads, not more.
- **In a rope all three ways of a piece of cloth run along it:** whoever cuts it by each way's length lays length cubed parts where one length is covered. Cutting by what it covers (`fills`) made the gathering of the pull some six times faster.

## Numbers (`woven.cjs`; `stills/3-and-4.png`, `stills/sides-3.png`, `stills/sides-4.png`)
| | threads on a cut | in ten cells | width | gaps | followed | over 0.9 in 100 |
|---|---|---|---|---|---|---|
| original 3 | 3.8 | 0.93 | 4.13 | 0.62 | 39 | 0.14 |
| A, 3, five sides | 8.4 to 11.2 | 0.88 to 0.98 | 3.0 to 3.9 | 0.51 to 0.55 | 17 to 24 | 0 to 0.05 |
| original 4 | 13.1 | 1.28 | 2.42 | 0.57 | 23 | 2.21 |
| A, 4, five sides | 10.3 to 15.3 | 1.20 to 1.45 | 2.1 to 2.2 | 0.55 to 0.59 | 25 to 36 | 0.34 to 0.72 |

Within a fifth: threads in ten cells, width and gaps, but for depth 3's width from two sides. Not within it: how far a thread is followed at depth 3 (too short), and threads on a whole cut there (its rope is about twice as broad).
Time: 24 to 26 s on four cores to weave a place once, then about 1 s a side on one core, at 384 x 216.
