# THE WEAVE, A: report
## THE MAKER: lane C's cloths as a kernel for the page
`scripts/web-kernel/cloth.c` (new), driven by `Temp/WEAVE-A/maker.cjs`. Nothing under `app/` is touched. A dot has a weight of its own from the first line; a cloth is told where it began and has a name (`cloths.json`).

### What isn't right yet
1. **Far from the bar:** 23 to 25 s for one cloth on one core; the bar is 6 s for all of a picture.
2. Only the gathering; not yet the laying down.
3. Checked on one cloth (depth 4, plane 0). Every sum is one that browsers do alike, but no second browser was asked yet.

### Where the time goes, one cloth of 1,182 x 2,273 dots (2.7 million), 24 steps
| | lane C's Python | the kernel, one core |
|---|---|---|
| in all | 48.7 s on four cores (124 s of computing) | **25.3 s** |
| ripples | | 2.4 |
| the coarse web read in | | 1.6 |
| its push and flow | | 5.9 |
| the strips laid | | 3.1 |
| the strips' waves | | 5.8 |
| the strips' pull and slowing | | 5.8 |
| memory | | 241 MB |

**The same picture:** `stills/maker-the-same.png`, lane C's left, the kernel's right, both drawn by lane C's drawer. Dot by dot the middle one is 1.0 cell off, nine in ten within 2.3 (folds make small differences grow).
**65 in 100 of the dots end outside the picture.** That is the first thing to save on.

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
