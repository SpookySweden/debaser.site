# THE WEB'S PROOF: report
Branch `claude/the-web-proof`, from `claude/the-web` 5ed724c29 (round 11's three joins). This hand only checks (feedback of 23:16Z): no file of the site is changed here, and `claude/the-web` is never pushed from here. All of it was run in one container with four processors and 16 GB.

**The states beside one another:** *before* feefb8628 (round 10) · *cures* 455348d8b (round 10 with `web-memory` alone) · *seam* ba6152188 (with most of `web-memory`) · *cloth* b264a9d00 (one-cloth 2, with the beginning of the seam) · *joined* 5ed724c29.

## 4. The map's width with every switch off: `main`'s, letter for letter
| | |
|---|---|
| `check-omega-web-width` on the joined line | all nine claims hold: the corner at six places (whole map, rope, galaxy, among its arms, one sun, a world), the hover at three |
| Is what it is held against still `main`'s? | yes: recorded anew from `main`'s own code at 25f82c91b, not a letter differs from the kept recording |
| Its three planted faults | all three seen red |

## 1. Is the look the same?
### The board (every cell, at the size it is made)
| View | *before* and *joined* | Whose |
|---|---|---|
| `map`, `d1`, `d2`, `d3` | the same to the last cell | |
| `1-4`, `2`, `shape` | 64, 62 and 29 in 100 cells differ | **one-cloth's alone:** *before*, *cures* and *seam* are the same to the last cell; *cloth* and *joined* are the same to the last cell. It is one number: `OUT.near` 0.93, now 0.91, the whole 2 in 100 larger, as its report says. With that number put back the joined line gives the picture of before, not a cell apart. To the eye: the same web, from a little nearer |
| `d4`, `d5`, `dice3`, `knot4`, `knot5`, `ride5` | still running | |

## 3. The red claims
### `leaps`, while the hour runs on: RED still (4,864 of 82,944 cells at once beside 469). No join cures it. Cause found
Each picture taken apart (`Temp/THE-WEB/proof-leaps.cjs`): at the leap **the web alone changes 4,898 cells, the map alone 6.** So it is not the map's steps of its spread, as one-cloth's report supposed.
- **What happens:** the patch of depth 3 is laid anew for its galaxy's strand; between the last picture and the new one it has gone **36 cells in depth** (17.3 behind the plane, then 18.4 before it) and one across. Other threads lie in the thin lit layer then.
- **Why it is seen as a leap:** the new picture is of the same patch and the same turn, so it counts as no other one and comes in over 3 pictures, not 15 (`NEAR.inked`, `others` in `web-near.ts`). The rule that spreads out a change (`EVEN`) goes by the mean light, and that is nearly the same (31.5 and 30.5).
- **Left out in turn:** the slide: no leap. The slide in depth only: the leap is half as large (2,487). A picture of the same patch as slow as another's (15): no leap.
- **For whoever has `web-near.ts` and `under-pane.ts`:** a picture whose patch has slid by more than a cell or two since the last one, depth counted, is another picture. And the limit on how fast a patch slides (`PANE.slides`) counts only across: once it is there across, all of the depth comes at once.

### `full`: RED still (one roll emptier than the last by 22 in 100 cells; it was 26, the bar is 10). Nothing is missing in the picture
Roll by roll (`Temp/THE-WEB/proof-full.cjs`): it is one roll, from 18 to 23 times in, and one single picture fills the window all the while. The rope and its strands run on whole. **What goes is the last faint light in the hollows:** it falls under the check's mark of 12 (the bare ground is 7) nearly everywhere within that one roll; the mean of all light goes from 32.7 to 26.9. The claim was written for the web of points, where a cell unlit was web not there. To be decided by the keeper: a slower fall between depths 3.3 and 3.5, or a claim that goes by the light and not by a mark so near the ground.

### `hangs`: RED, and worse than before the joins. Six of the eight misses at 27:00 are the seam's
| | rolls that hold | the farthest | its misses |
|---|---|---|---|
| 27:00, round 8's word | 70 of 72 | 7 cells | |
| 27:00, joined | **64 of 72** | **12.7** | all eight at one galaxy, 12292, from 3 to 18 times in; the other two hold at every roll (1.0 at the most) |
| that galaxy with the seam's limit left out | 22 of 24 (16 with it) | 6.0 | at 11.7 and 35.8 times in: these two were there before |
| 12:00, joined | 58 of 63 (round 8: 59) | 13.0 (9) | at galaxy 7091: 71 and 84 times in, 68 out |

**Cause:** `slides: 0.08` in `under-pane.ts` (only the seam has it): no patch slides by more than 0.08 cells a step. A roll of the wheel is some 70 steps here, so 5.6 cells of sliding, and each roll draws what is left out by 1.25: a strand 20 cells off is never caught while one rolls. The limit is there so that no thread is seen to glide; both can't be had by this number alone. **For `claude/the-seam`:** a limit that grows with the wheel (while the picture is being drawn out nobody sees a glide of a cell), or the slide found before the wheel is touched.
