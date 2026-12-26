# THE WEB'S PROOF: report
Branch `claude/the-web-proof`, from `claude/the-web` 5ed724c29 (round 11's three joins). This hand only checks (feedback of 23:16Z): no file of the site is changed here, and `claude/the-web` is never pushed from here. All of it was run in one container with four processors and 16 GB.

**The states beside one another:** *before* feefb8628 (round 10) · *cures* 455348d8b (round 10 with `web-memory` alone) · *seam* ba6152188 (with most of `web-memory`) · *cloth* b264a9d00 (one-cloth 2, with the beginning of the seam) · *joined* 5ed724c29.

## In short: round 11 (5ed724c29; ef155e7b4 and 2a6126416 have the same site files)
| Asked | Answer | Whose |
|---|---|---|
| Does it run in a browser? | **No: it stands still after some 90 s** | seam and memory's limit, waiting for each other |
| 1. Same look at rest? | board: the cures alone all 13 views to the last cell; joined 10 of 13 views to the last cell, 3 a little larger | one-cloth, meant so |
| ... what the helpers hand over? | cures: the same to the last cell. Seam: all 15 differ, fine threads break into dots | seam, `THROW.afresh` |
| ... on the move? | **No: the great rope is gone on the way in** | memory: the limit, and one helper where two were |
| 2. Memory | 0.81 to 0.82 GB the second way, no growth; 1.08 for a moment. **Not a proof** while it stands still | to be measured anew |
| 3. `leaps` | red: a patch slides 36 cells in depth and is shown in 3 pictures | the slide; was there before |
| `hangs` | red and worse: 64 of 72 | seam, `slides` 0.08; without it as before |
| `full` | nothing missing; the claim goes by the light now | |
| `toward`, `way` | green | cured by one-cloth's second session |
| 4. The width, switches off | `main`'s, letter for letter | |

**Not done:** the great way on a real graphics card or the live site; memory of a web that goes on; a ten minutes' ride of round 12 (THE WEB GOES ON), which hadn't come when this was written.

## FIRST: in a real browser the joined web stands still after some 90 seconds, and never goes on
Seen in the page itself (built, mock data, `?journey=cloth`, an hour of 30 minutes, 600 x 323), in both runs of it so far. `stills/proof-11-the-page-stands-still.png`, by rows: the opening view, the whole, 1 billion; **100 million: the coarse picture blown up into blocks; 10 million: one flat brown;** before the galaxy; out again the same; **back at the whole: no web at all, only the map's dots.**
- **What the helpers say** (`Temp/THE-WEB/proof-page.cjs`: the meter, with every word to and from them): none fails. The patch of depth 3 comes at 97 s, and after it the page asks for no leaf and no patch any more. In the long run the count stayed at 17 patches, 20 leaves and 133 pictures from the galaxy on, for eight minutes, all the second way in and out.
- **Why no bench saw it:** the node benches ride for a minute or two of an hour of 60. It takes an old chain on the screen and a new one asked for because the hour has moved on.
- **The cause, proved by leaving out:** the same page with the memory's limit alone lifted (`HOLDS.most` 6,000) goes on: the very patch the other stops at gets its leaves at once, and there is web to every edge, in and out (`stills/proof-11-the-limit-lifted.png`: left the joined line, right the limit lifted; 100 million in, 30 million, 100 million out. Left, on the way out, is the old oblong in the black again). It then holds 1.1 to 1.2 GB. Two of the joins wait for each other:
  1. the seam (`under-pane.ts`, `weaveAnew`): the old chain stands till every patch of the new one that is to be seen from here is woven, and until then nothing else is asked for;
  2. web-memory (`web-hold.ts`, `shared`): the leaves have 140 MB together (600 less 460), less the pictures the page keeps. The old chain's leaves are in the picture and always come first; the new chain's are not in the picture and have to fit in what is left. They don't, so they are never woven.
- **Whose, each built and ridden by itself** (the hour 30 minutes long, so twice as quick as the page's own; opening view, 100 million, 30 million, 100 million out):

| State | Asks on to the end? | At 30 million, after 25 s of rest | The tab |
|---|---|---|---|
| *before* (round 10) | yes, till it was stopped | a full rope | **over 9 GB at 172 s: stopped** |
| *cures* (web-memory alone) | yes | **no web, only the coarse blown up** (`stills/proof-11-round-10-and-the-memory-alone.png`: left round 10, right the memory's; third row the way out) | 0.8 to 1.0 GB |
| *seam* (with most of web-memory) | **no: stands still after 95 s,** at the same patch | threads there; at 100 million in only blocks, out the oblong | 0.7 to 1.2 |
| *cloth* (one-cloth 2, no limit) | yes | **a full rope; web to every edge at all three places** (`stills/proof-11-the-cloth-and-the-seam-alone.png`: left this, right the seam's branch) | **5.1 to 8.6 GB** |
| *joined* | **no: after 97 s** | threads there | 0.7 to 1.1 |
| *joined*, the limit lifted | yes | threads there, to every edge | 1.0 to 1.3 |

**At the page's own hour, 60 minutes, begun at minute 12, too:** the joined line asks for its last patch at 88 s and hears it at 94. Then for two minutes nothing is asked for but the way to one galaxy; at 216 s one single leaf, on the second way in; and nothing more of the map's web up to the end of the run at 305 s.

`stills/proof-11-an-hour-of-60-minutes.png`, left the joined line, right web-memory alone; rows: 100 million in, 30 million, 100 million out (last row: the joined line's second round, out of place and at 30). Joined: at 100 million blocks, at 30 the web, on the way out a torn edge. Web-memory alone: **at 30 million black, after 25 s of rest,** and dim on the way out; it does go on asking.

So the join didn't make it; the seam's branch had it already. **And the limit costs something by itself:** with web-memory alone nothing stands still, but in half a minute of rest the leaves of what one looks at don't come: four patches were asked for one after the other (77 to 109 s) before one leaf of the depth in the picture. This machine is slow (a patch 5 to 15 s), a visitor's is quicker; the order is the same.
- **For the seam and web-memory together:** what the coming chain waits for has to count as in the picture, or the old chain's patches have to go one by one as the new ones come.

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
| `map`, `d1` to `d5`, `dice3`, `knot4`, `knot5`, `ride5` | the same to the last cell, each state from empty stores | |
| `1-4`, `2`, `shape` | 64, 62 and 29 in 100 cells differ | **one-cloth's alone:** *before*, *cures* and *seam* are the same to the last cell; *cloth* and *joined* are the same to the last cell. It is one number: `OUT.near` 0.93, now 0.91, the whole 2 in 100 larger, as its report says. With that number put back the joined line gives the picture of before, not a cell apart. To the eye: the same web, from a little nearer |

### What the page's helpers hand over (the pictures the board doesn't see)
The page's own helpers, asked for the same 48 patches and leaves and 15 pictures in each state (`Temp/THE-WEB/proof-same.cjs`, web-memory's `same.cjs` that keeps every picture; `proof-fields.cjs`):

| Against *before* | Patches and leaves | The 15 pictures, field by field, 243,264 cells each |
|---|---|---|
| ***cures*** | the same to the byte | **the same to the last cell, all 15, in every field** |
| *cloth* | the same | 14 the same; `the whole` 3,362 cells, a little brighter (7.8, now 8.3) |
| *seam* | the same | **all 15 differ,** 154,000 to 241,000 cells each, 36,000 at the whole |
| *joined* | the same | as the seam's, cell for cell, but the whole (both: 8.8) |

**So web-memory's doubt is settled: its cures change no picture.** That its kept sums all differ on the joined line is the seam's drawing of the leaves.
**What the seam changes is to be seen** (`stills/proof-11-the-helpers-pictures.png`, left before, right joined; at depth 3, at 4, near 4). The threads lie where they lay. (a) Darker the deeper: mean light 38.6 to 32.1 at depth 4, 70.2 to 53.8 at 5; that is its "exactly twice theirs", meant so. (b) **At depths 3 and 4 the fine threads break into rows of dots, and loose specks stand in the hollows,** where before they were lines. **Cause, proved by putting one number back:** `THROW.afresh` in `web-throw.ts`, `[2.2, 3.2]`, was 1.6. Leaves are laid in small parts till they are seen that much nearer than they were cut for, and the parts come apart. With `[1.599, 1.6]` (`stills/proof-11-dots-and-one-threshold.png`: before, joined, that number back) the lines are lines again, depths 1 to 3 are the pictures of before to the last cell, and the halved light at depth 4, which is meant so, stays. For `claude/the-seam`: with the light now the same by both ways the change over need not be late; whether its place at 1.6 then shows on the move is for its bench.

### The way in and out, picture by picture
One-cloth's ride (`way.cjs`, 758 pictures at 384 x 216, the page's code in node, the helpers' times set and the same for all, so that nothing but the code differs), each state against *before* (`Temp/THE-WEB/proof-ride.cjs`). `stills/proof-11-the-ride-in-three-states.png`: left before, middle the memory's cures alone, right joined.

| | *before* | *cures* | *joined* |
|---|---|---|---|
| Mean light, in, 0.3 to 0.1 maps wide | 24.6 | **17.9** | 19.1 |
| 0.1 to 0.03 | 24.1 | **17.2** | 18.6 |
| 0.03 to 0.006 | 15.2 | **11.1** | 11.0 |
| standing there | 15.7 | **9.0** | 10.0 |
| The light changes most from one picture to the next | 20 in 100 | **114** (back, 0.085), 57 (back, 0.36) | 29 |
| Cells that differ from *before* by more than 24, in, 0.1 to 0.03 | | 26 in 100 | 27 |

**On the move the cures do change the look, and much.** On the way in the great rope steered at isn't there: from 0.3 to 0.06 a few smooth beams on empty ground stand in place of its hundred strands, and at the end other, thinner threads. The helpers hand over the same pictures (above); other ones are asked for, later. On the way back an oblong of fine threads hangs in the black: the seam has cured that leap, not the rope that is missing. 

**Cause, by lifting the limit alone** (`stills/proof-11-the-ride-with-the-limit-lifted.png`: before, joined, joined with the limit lifted):
- **0.3 to 0.03 maps wide: it is the limit.** Without it the hundred strands are back, and the light: 24.7 before, 19.4 joined, 24.7 with the limit lifted; then 24.2, 18.3, 26.3. 140 MB for leaves aren't enough for what one passes on the way in.
- **Nearer than 0.03 it is not the limit** (15.5, 11.4, 11.8) **but the second helper that was taken away.** Round 10 had one more that only wove leaves; the cures leave one helper for patches and leaves. Round 10 ridden without its second one shows at 0.015 maps wide the picture of the cures: the rope is gone in the same way (`stills/proof-11-one-helper-and-two.png`: round 10; round 10 with one helper; the cures; joined with the limit lifted). So the finest leaves come too late for a hand that rolls on. In this bench a patch takes 3.3 s and a leaf 0.6: how much of it a quick machine shows isn't known.

**Through the seam to one galaxy and back** (`seam.cjs`, cycle 500, minute 24, galaxy 8813, two rolls a second, 870 pictures; `stills/proof-11-the-seam-ride-in-three-states.png`, before, cures, joined):

| | *before* | *cures* | *joined* |
|---|---|---|---|
| The light changes most, in | 301 in 100 (4.8 million) | 65 | (its four greatest are all on the way out) |
| out | 76 (9.0 million) | 79 | **2,810 (14.1 million), 551 and 427 (25 to 28 million)** |
| Least lit on the way out, 60 to 12 million | 67 in 100 cells | 71 | **0.3: black, 14 to 19 million** |
| Mean light, in, from 12 million on | 20.5 | 22.5 | **13.7** |

**On this ride the cures are as good as before, or better; the joined line is worse than either:** in from 25 to 5 million one coarse web blown up into beams where the rope stood; out, black from 14 to 19 million, then the web at once. With the limit lifted the black on the way out is gone (never under 57 in 100 cells lit from 60 to 12 million), so that is the standstill's cause again. **What stays is the seam's own:** the light still changes by 215 in 100 at 3.5 million on the way in and by 194 at 3.3 on the way out.

## 2. The page's memory beside `main`'s: the joined line's numbers don't count yet
Twice in and out, the web's part of the hour all the while (an hour of 30 minutes from minute 5), `Temp/WEB-MEMORY/meter.cjs`; MB of the tab's own process: as it stood / after clearing up. **From the first way in at 100 million on the web stood still (above): a page that makes nothing holds little.** To be measured anew on THE WEB GOES ON.
| Place | The joined line | most on the way | `main` | most | More than `main`, cleared up |
|---|---|---|---|---|---|
| the opening view | 929 / 877 | 930 | 261 / 198 | 285 | 679 |
| 1 in: the whole | 1070 / 815 | 1084 | 203 / 182 | 215 | 633 |
| 1 in: 1 billion | 658 / 589 | 897 | 196 / 190 | 199 | 399 |
| 1 in: 100 million | 909 / 927 | 949 | 192 / 173 | 203 | 755 |
| 1 in: 10 million | 912 / 728 | 952 | 195 / 177 | 195 | 551 |
| 1 in: the galaxy | 865 / 821 | 1066 | 189 / 182 | 190 | 640 |
| 1 out: 10 million | 833 / 814 | 838 | 213 / 210 | 216 | 604 |
| 1 out: 100 million | 833 / 822 | 842 | 218 / 209 | 223 | 613 |
| 1 out: 1 billion | 835 / 815 | 835 | 224 / 207 | 224 | 608 |
| 1 out: the whole | 822 / 813 | 828 | 213 / 204 | 236 | 609 |
| 2 in: 1 billion | 834 / 811 | 835 | 217 / 205 | 233 | 606 |
| 2 in: 100 million | 833 / 818 | 844 | 202 / 196 | 214 | 622 |
| 2 in: 10 million | 862 / 816 | 869 | 227 / 197 | 233 | 619 |
| 2 in: the galaxy | 861 / 809 | 861 | 225 / 196 | 229 | 613 |
| 2 out: 10 million | 826 / 814 | 830 | 201 / 196 | 203 | 617 |
| 2 out: 100 million | 848 / 820 | 850 | 251 / 223 | 256 | 597 |
| 2 out: 1 billion | 828 / 814 | 843 | 247 / 220 | 254 | 594 |
| 2 out: the whole | 823 / 819 | 829 | 251 / 226 | 251 | 593 |

At none of the places of the second way in and out does it grow (809 to 820 cleared up; the bar set at 00:10Z is 850), and the most for a moment was 1,084 (bar 1,000) on the first way, at the whole. **Neither number is a proof while the web stands still.** Round 10 by the same meter: over 9 GB after 172 s, stopped. One-cloth alone: 8.6 GB.

## 3. The red claims
### `leaps`, while the hour runs on: RED still (4,864 of 82,944 cells at once beside 469). No join cures it. Cause found
Each picture taken apart (`Temp/THE-WEB/proof-leaps.cjs`): at the leap **the web alone changes 4,898 cells, the map alone 6.** So it is not the map's steps of its spread, as one-cloth's report supposed.
- **What happens:** the patch of depth 3 is laid anew for its galaxy's strand; between the last picture and the new one it has gone **36 cells in depth** (17.3 behind the plane, then 18.4 before it) and one across. Other threads lie in the thin lit layer then.
- **Why it is seen as a leap:** the new picture is of the same patch and the same turn, so it counts as no other one and comes in over 3 pictures, not 15 (`NEAR.inked`, `others` in `web-near.ts`). The rule that spreads out a change (`EVEN`) goes by the mean light, and that is nearly the same (31.5 and 30.5).
- **Left out in turn:** the slide: no leap. The slide in depth only: the leap is half as large (2,487). A picture of the same patch as slow as another's (15): no leap.
- **For whoever has `web-near.ts` and `under-pane.ts`:** a picture whose patch has slid by more than a cell or two since the last one, depth counted, is another picture. And the limit on how fast a patch slides (`PANE.slides`) counts only across: once it is there across, all of the depth comes at once.

### `full`: RED still (one roll emptier than the last by 22 in 100 cells; it was 26, the bar is 10). Nothing is missing in the picture
Roll by roll (`Temp/THE-WEB/proof-full.cjs`): it is one roll, from 18 to 23 times in, and one single picture fills the window all the while. The rope and its strands run on whole. **What goes is the last faint light in the hollows:** it falls under the check's mark of 12 (the bare ground is 7) nearly everywhere within that one roll; the mean of all light goes from 32.7 to 26.9. The claim was written for the web of points, where a cell unlit was web not there. To be decided by the keeper: a slower fall between depths 3.3 and 3.5, or a claim that goes by the light and not by a mark so near the ground.

### `hangs`: RED, and worse than before the joins. All that is worse is the seam's, by one number
| | rolls that hold | the farthest |
|---|---|---|
| 27:00: round 8 and 10 | 70 of 72 | 7 cells |
| 27:00: joined | **64 of 72** | **12.7** (4.8 times in) |
| 27:00: joined, the seam's limit left out | 70 of 72 | 6.0 |
| 12:00: round 8 and 10 | 59 of 63 | 9 cells |
| 12:00: joined | **58 of 63** | **13.0** (84 times in) |
| 12:00: joined, the seam's limit left out | 59 of 63 | 9.0 |

34:00: all 75 rolls hold, the farthest 3.0 (joined, as in round 10).

**The limit:** `slides: 0.08` in `under-pane.ts` (only the seam has it): no patch slides by more than 0.08 cells a step. A roll of the wheel is some 70 steps here, so 5.6 cells of sliding, and each roll draws what is left out by 1.25: a strand 20 cells off is never caught while one rolls. At 27:00 all eight misses are at one galaxy, 12292, from 3 to 18 times in; the other two hold at every roll.
It is there so that no thread is seen to glide; this number alone can't give both. **For `claude/the-seam`:** a limit that grows while the wheel turns (nobody sees a cell's glide in a picture that is being drawn out by a quarter), or the slide found before the wheel is touched.
**What was red before all three joins and still is** (two rolls at 27:00, four at 12:00) isn't any join's.

### `check-omega-toward`, `way`: GREEN on the joined line
All five parts hold: 22 rolls from zoom 24 to the galaxy whole, never more than 1.01 cells off its place, no roll over 1.25 times, **no picture more than 2.27 times as bright or dark as the one before (bar 3; one-cloth's report had 4.8 at the first roll in),** at the most 88 in 100 cells black. **Cured before the joins:** on one-cloth's own last code it holds by itself (1.77 times). Its 4.8 was its first session's; the beginning of the seam it wrote in its second took it away. The seam's branch by itself: 2.23; round 10: 2.63.
