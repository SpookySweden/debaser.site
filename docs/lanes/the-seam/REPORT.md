# THE SEAM: report
Branch `claude/the-seam`, from the newest `claude/the-web`, with `claude/web-memory` and `claude/one-cloth`'s beginning of the seam (b43de1ca1) joined in. All switches are off. `?journey=toward` shows the way for one tab.

## THE CAUSE, by leaving parts out
Bench: `Temp/THE-SEAM/seam.cjs` (a ride, thirty pictures a second, each held against the one before AS THE WHEEL CARRIED IT) and `beside.cjs` (the two webs, each alone, at one width). What can be left out: `left.cjs`. The place is the journey's own: cycle 500, minute 24, galaxy 8813.

### Fault 1, "the same threads, at once thick and yellow, the black between them violet": the ink
| Left out | The most the light changes from one picture to the next, 48 to 4 million light-years, two rolls a second |
|---|---|
| nothing | in: 36 in 100, at 4.3 million; next 12, at 16.6, where the finest patch comes in. Out: 35, at 3.4 million. The threads lie where they were (0.93 alike, 0 cells off) |
| drawing leaves afresh (`THROW.afresh`), and the galaxy's way | in: 4. Out: 7, at 39 million |

(In the first ride nothing of the galaxy's way had been laid yet, its share was 0 all the way: so the leap is the map's own web's.)

The map's web is drawn in two ways (`throwWoven` in `web-throw.ts`): its leaves in small parts (`glided`), or, from the moment a leaf is seen 1.6 times nearer than its parts were cut for (`THROW.afresh`), every piece laid whole over the cells it covers (`afresh`).
The second fills the gaps between the parts, so the same matter lights every cell of a thread and of the hollow about it. It comes for all leaves of a patch at one width, in one picture.

**Why it gave more light** (`Temp/THE-SEAM/light.cjs`: the same leaves thrown both ways, fifth by fifth from the thinnest places to the thickest): it laid **exactly twice the matter, everywhere** (1.96 to 2.06). Not the share of a cell each fills: for how many leaves a leaf stands was counted twice. And it took 4 to 5 seconds a picture where the parts take 0.04: one reason for "a minute late".

### Fault 2, "another web, lying another way": the place
It is no other web. **It is the same cloth, laid by other rules**, six of them (`two-webs.jpg`: the first three, found first; `one-web.jpg`: above as it was, below as it is; left the map's web, right the galaxy's, each alone at 10 million light-years).

| Rule | The map's web | The galaxy's, as it was |
|---|---|---|
| how large | a picture is 1 / (zoom x the spread NOW) maps wide | by the spread at its WIDEST: 1.13 times too large at minute 24, 1.76 at minute 12 |
| the eye | stands farther off, with a longer lens, the wider the map has spread | as if it had never spread, 2.6 times nearer: what lies before and behind stood up to a tenth farther out |
| the bend | every leaf by `bentLeaf` | none |
| the slide | the galaxy's patch is moved a little, across and in depth, so that its strand runs through it | none |
| the tide | leaves drawn together into strands (`web-strands.ts`) | not |
| the inks | those of depth 3.5 at the deepest, all matter lit | those of up to 5.6, what is hot left out: a third of the light |

and the galaxy's pull, which is meant, but was all there from the first picture on.

### Fault 3, the way out
| What one saw | The cause |
|---|---|
| an oblong of web in the black, then black | the coarser patches' leaves are let go while one is deep in a finer one (`web-hold.ts`, 170 of 460 MB are left for all leaves), and rolling out they aren't woven again in time. (My first try to prove this left only half of that rule out and saw nothing; the second did.) |
| coarse blocks | the web kept ready for the way back was made for 11 million light-years and shown at 3.6 |
| threads 5 to 8 cells beside from one picture to the next | a patch slides to put the galaxy on its strand, and a picture's slide is noted when it COMES, not when it was asked for (`web-near.ts`): sliding quickly, each picture lands beside the last |
| one single picture of another light, then back | a picture that costs too much is laid in a hurry: only the lowest whole one, or one half come as if it were all there |
| the galaxy's row ending at once | a quick row reaches out to 6.9 million only, and the light went from the one web to the other when it ended |

## THE CURES
| What | Where |
|---|---|
| **One light for one matter:** the double count is gone; leaves are drawn from their dots from 2.2 to 3.2 times nearer on, by degrees and by nearness alone; till then in parts that are lines (see LINES AND NO DOTS) | `web-throw.ts`, `scripts/web-kernel/weave.c` |
| **One cloth:** the galaxy's web is asked for, bent, slid, drawn together and inked as the map's is, by an eye as far off | `toward-make.ts`, `toward-pane.ts`, one line in `under-hairs.ts` (the bend handed over) |
| **Its own comes from nothing:** each of its threads sets out from where the map has it (`setsOut`), and goes to where the galaxy draws it between 10.5 and 1.1 million light-years, by nearness alone, the same out as in; so do the darker ground and what is hot | `ownAt` in `toward-make.ts` |
| **Near a galaxy black is right:** the map's web, where it still has to stand for the other, gets darker as one comes nearer, down its own inks (gold, rose, violet, black: no olive) | `veilAt`, `INKS` |
| **No web in blocks:** no picture is drawn out more than 2.4 times at its full light; from there to 4 times it goes out | `PANE.blocks` in `under-pane.ts` |
| **The way out:** at the most TEN whole pictures of the way in are kept, one for every 1.8 times nearer: half a megabyte each at 384 x 216, 1.2 at 600 x 323; so 12 MB at the most, taken off what the leaves may have, so all together stays under `web-memory`'s limit | `keepSome` in `under-pane.ts` |
| **What is on the screen comes before what comes next:** see THE WEB GOES ON | `under-pane.ts`, `web-hold.ts` |
| **A slide nobody sees:** 0.08 cells a step at rest, more while the wheel carries the picture along, depth counted; and a picture lies where its patch lay when it was asked for | `under-pane.ts`; the one rule in `web-near.ts` |
| **No flash:** of more than three pictures the three one sees most of are laid; no more than two come at once; no hurry where one of another light is coming, or a kept one lies beneath | `seenMost` in `under-pane.ts` |
| **The hand-over steers itself:** by how much the finished picture's own light changed for the last step | `turns` in `toward-pane.ts` |

**The 5 seconds (`PANE.stays`):** they are no cause of the web being gone, but of a jump by the galaxy itself (30 in 100 at 1.4 million light-years, after four minutes among its stars): its pictures went with the helper's work. Now only the work goes, after 5 s (30 s when all was made): some 170 MB. The pictures stay ten minutes: some 2 MB each.

## THE WEB GOES ON
**The causes of the standstill, and of the smooth beams:**
| Cause | What it did |
|---|---|
| a new chain of patches stood ready and waited to be woven, while the limit held room for the old one only | both waited for each other: nothing more was asked for |
| the leaves had 140 MB (600 less 460), and none at all while the galaxy's row was made | the depth one rolls into was never woven: a few smooth beams on empty ground |
| **a chain was begun anew every ten to twenty seconds**, whenever the map had drifted five cells off its web, before anything one looks at | the one helper was never without work, and no chain was ever whole |
| the galaxy's row was begun from far out, and thrown away after 5 s | made, thrown away and made again |

**Now there is one order for the one helper:** 1. the leaves of the two depths in the picture, and the patches they need; 2. the depth the next roll comes to; 3. the row for one galaxy, only from 22.7 million light-years on (two rolls before any of it is seen); 4. the hour's next moment, and a chain begun anew because the map has drifted. Each is asked for piece by piece, so the lower gives way at the next piece.
- A new patch takes the old one's place depth by depth; the old one's leaves stand till the new one's are there, and go at once then. No more than one depth is there twice.
- **The leaves always have 255 MB:** the two depths in the picture (199 at the dearest place by THE LEAST) and the next (55). The weaver's share is reckoned anew at 340 (it was 460).
- `underWaits` is true till both depths in the picture are laid. Nobody waits without an end: after 20 s the leaves of the picture come whatever the limit says, after 60 s all of it is begun anew.

## LINES AND NO DOTS
Each part of a leaf now carries which way its thread runs and how far it is to the next part, in the lowest bits of its heat and its matter: no more room than before. Seen from nearer than it was cut for it is laid as a line of that length, its matter spread over it, soft at its ends.
| Seen so many times nearer | Alike to the same leaf drawn whole (1: the same) | As dots, as it was | One picture of it, ms: in lines, drawn whole |
|---|---|---|---|
| 1.6 | 0.97 | 0.92 | |
| 2.4 | 0.94 | 0.84 | 478, 10,637 (a busy machine) |
| 3 | 0.94 | | 448, 8,001 |
| 3.6 | 0.92 | | 262, 6,544 |

**CRISP TO THE LAST HAIR:** whatever has some matter is a line about a cell wide, however near one is; only the thinnest haze is laid as broad as from its row to the next (else a hollow is a grid of dots). The first try laid heavy parts as broad strokes: a knot was a heap of grey tubes (`crisp-from-near.jpg`: left round 11, right now).

**The leaf's second list of dots can't go:** from some 2.5 times nearer on single strokes lie crosswise in the hollows, so from 2.2 to 3.2 times the dots take over, as in round 11. The finer leaves set out from it as well.
