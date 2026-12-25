# THE WEAVE, B: the space and the motion
From 07:49Z on B works on C's cloths (`claude/weave-c` merged): `lists.py`, `glide.py`, `apart.py` in `Temp/WEAVE-B/`. B's own way, threads as lines, is below as it was left.

## What isn't right yet
1. **The same dot does not end within a cell in two depths:** 5.0 cells in the middle, nine in ten within 8.5 (cells half way between depths 3 and 4; asked for: 1 and 3). It is no common shift (0.4) and no slow bend (3.9 left without it): inside a rope the finer run folds differently.
2. Shown for one cloth, one pair of depths, at rest. No film yet, no galaxies.
3. With the matter added up truly, the rope is some 2.5 times as thick as the flat original's: the inks' upper end must go up at depth 3 by about one doubling (for C).
4. Even with six cloths a quarter of the room between them is empty, and seen straight along the rope they are twelve arms.
5. The flight, and straight through a cloth: next.

## 1. The list is fixed by the web
A rope's planes are made ONCE, at the depth where it is first gathered, about the place its matter began; each has a name (its angle). A finer depth takes the same planes, a narrower piece of each, on a lattice that holds the coarser one's.
*The fault, measured:* chosen anew at depth 4, the way along turns by 43 degrees and the planes by 57 and 37. One would indeed fall into other cloths.

## What follows from it: threads need not be faded, they can GLIDE (`stills/glide.png`)
Every dot of the finer cloth is a dot of the coarser one. So on the way in it goes from its place there to its own, a few cells over a whole fourfold nearing: nothing is there twice. Upper left depth 3's cloth, upper right half way, lower left depth 4's; **lower right the same half way by fading: there threads stand double.** Half way the glide is as crisp as either end. So the 5 cells above matter less than they seem to: they are the length of the glide.

## 2. The matter adds up (`weigh.py`; depth 3, against the coarse web itself, nothing set by hand)
A cloth stands for all that began nearer to it than to any other: for planes through one line that is a wedge, so a dot weighs as much as the wedge is wide where it began.
| | the whole | the rope | the hollow | room without any cloth |
|---|---|---|---|---|
| three cloths, equal shares (the fault, whole set to 1) | 1.00 | 1.27 | 0.42 | 50% |
| three cloths, by the law | 1.08 | 1.08 | 0.88 | 50% |
| **six cloths, by the law** | **1.00** | **1.01** | **1.01** | 26% |

Seen (`stills/three-cloths.png`, `six-cloths.png`; no galaxies): the feeders come forward and the rope is a broad woven body, as was foretold.

## 3. How many walls meet (`walls.py`; 20 cuts, rings at two and three times the rope's thickness)
| | at 2 times | at 3 times |
|---|---|---|
| depth 3 | 4 (three or four on 17 of 20) | 3 (three or four on 16 of 20) |
| depth 4 | 2 (two or three on 14 of 20) | 2 (two or three on 12 of 20) |

At depth 3 they come from all round, not from three neat ways; at depth 4 from two bundles of ways. So a fan at even angles, halved where it opens too wide, does as well as planes chosen by the walls: the wedge weighs each rightly whatever its angle.

---
# THE WEAVE, B: threads of their own
**Look at, in `Temp/WEAVE-B/stills/`:** `five.png` (all depths, original left, B right, each enlarged below), `3-and-4.png`, `sides.png` (one rope at depths 3 and 4 from 0, 30, 60, 90 degrees and from near its end), `film.mp4` (20 s: from depth 1 to 5, then once round), `film-moments.png`.

## What isn't right
1. **Far too slow for the page as it is:** 121 ms a picture at 384 x 216 and 185 ms at 600 x 323 on one core, in plain C. The page can bear about 14.
2. **One waits for the gathering:** about 10 s a depth on one core, 1 to 3 s on four; the web's own gathering comes on top.
3. **Threads run on too far** at depths 3 to 5: 43, 17 and 31 cells against 21, 11 and 21. The originals' have more kinks.
4. **Depth 4's rope is twice as wide** as the original's (115 cells against 61), so there is less hollow in the picture; its far hollow is emptier.
5. **No white knots at depth 3**, few at 2: the originals have some white cells there, B has gold.
6. The film is threads alone. In the stills the old cloth lies between them (8 to 15 s a picture, not made fast), so the film's hollows are a little blacker and hairier.
7. Depth 3 from 90 degrees: this rope is really a broad band; seen flat it is an open net more than a rope.
8. The light's upper end and the galaxies' number are set by hand, one number a depth, as the originals' were read off their stills.
9. One web, one minute (cycle 456, 27) and one chain of places looked at.

## The numbers (`woven.cjs`: 20 cuts across the main rope; a thread stands out by a quarter over both sides). Original / B
| Depth | threads in 10 cells | width in cells | gaps darker by | followed | white in 1,000 |
|---|---|---|---|---|---|
| 1 | 1.4 / 1.6 | 2.4 / 2.1 | 0.51 / 0.58 | 14 / 16 | 0.8 / 0.2 |
| 2 | 1.2 / 1.4 | 2.9 / 2.6 | 0.61 / 0.55 | 32 / 31 | 5.5 / 1.5 |
| 3 | 1.0 / 0.9 | 5.1 / 5.8 | 0.56 / 0.51 | 21 / **43** | 0.8 / 0 |
| 4 | 1.7 / 1.6 | 2.2 / 2.1 | 0.50 / 0.48 | 11 / **17** | 6.1 / 6.5 |
| 5 | 1.4 / 1.3 | 2.5 / 2.0 | 0.58 / 0.51 | 21 / **31** | 1.4 / 0 |

Threads by width of rope, their width and their gaps: within a fifth, or at its edge (width at 5). Not within it: the bold ones. Threads are counted to ten cells because our ropes are wider; whole ropes hold more (19 against 10 at depth 4). From 0, 30, 60 and 90 degrees: 0.9 to 1.1 in ten cells at depth 3, 1.6 to 1.9 at 4.

**The film** (`jumps.py`, all 500 pictures): no picture changes more than 1.04 times what its neighbours do; a planted flash gives 2.45. Some 4 cells in 1,000 flash for one picture: galaxies, one cell large, going from cell to cell.

## The suspicion, measured (depth 3, web-fidelity's cloth, the same rope)
| Seen through | threads on a cut | width |
|---|---|---|
| all of the layer | 2.1 | 14.2 |
| a third | 2.4 | 8.2 |
| a tenth | 4.0 | 3.3 |
| a thirtieth | 6.5 | 2.3 |

**It is right.** The threads were always there; depth adds them up to a wash.

## How it is made (`weave.c`)
1. **A thread is a line through the matter:** from a dot on, always the way the cloth has been drawn out most. Each piece of cloth deals its matter out among the threads that pass through it: none is painted on.
2. **They gather by their own pull, across only,** about two cells fine, evened out along each. So they run together, part again and cross.
3. **Kinks:** the fine net carries them half its way (depths 1, 2, 3, 5). At depth 4 that knits cross-links the original hasn't, so it is off there.
4. **Light by the square of how thick it lies,** slice by slice, as hot gas shines: one dense thread outshines thirty thin ones behind one another. This took the wash away.
5. **What is near dims what is behind it.** That is lane A's way; B uses it lightly.
6. **Between two depths** matter goes over from the coarser threads to the finer, by how near one is: a rope opens into threads of its own.

## For the lane that puts it into the page
- A quarter of the threads gives the same picture (6,000 against 24,000 at depth 3).
- After gathering, very many lie on one another. Drawn once, with their matter added up, there would be far fewer to draw: the first thing to try for speed. Not tried.
- More cores made 600 x 323 slower (557 ms), most likely because each lays its own 48 slices.
- The sums are plain C, not yet in the page's kernel; that it comes out the same in every browser is not checked.

**To make it again:** `gather.cjs` (a minute), `run.sh c1 1 lines=0` and so on for the cloth, `shots.sh` (threads), `film.sh`.
