# CHOOSING THE LAND: report

**Kept:** the land itself. No ink, no shape, no shader is this lane's: the finished picture made with helpers is the page's own, cell for cell, at 4 km, 30 m and 1.7 m; the same pieces are chosen in 720 of 720 eyes; faces stay under 300,000 in every picture. **Better:** the page's thread takes half of what it took or less; turning, nothing is seen late; a walk asks the card for 51 new skins in five seconds instead of 355; who stands still costs nothing.

**For the one line (`claude/round-ground`):** this branch holds the record's fifth step too (kinds in the skin, one kind to a cell), as I was told to merge it. **Commit `6871cd558` is the same lane on the ground lane's newest without that step,** if the board says the record's picture isn't ready to go in.

## What isn't right
1. **Nothing here was timed on the small chip.** `node Temp/choose-land/measure.cjs` writes `Temp/choose-land/measure.html` (a second's work, 29 MB, not in git): it opens by a double click, runs today's way and the new one in turns with a ruler beside every number, then shows what one really sees late, and takes some minutes. Until it has run, the bar's milliseconds are proved by the bench alone (next table): **on this machine, without what the card's orders cost the page.**
2. **"Never over 5 ms" isn't kept the first time one turns** after the page has loaded: 10 pictures of 376 were over it, the dearest 11 ms; the second time 4, the third none (4.3 at the most). It is the machine making ready code it meets for the first time. I tried to spread the making of new pieces over several pictures; that wasn't it, and is out again.
3. **At 120 degrees a second land still comes late,** though in fewer cells than today: 18,306 in the middle of eight pictures against 22,759. Two things hold it: three skins a picture (1 ms of the card each), and the card's 400 places for skins. **With 480 places the bench sees a third as many late cells there, for 33 MB more on the card (with the third picture a skin holds since the land's record).** Not taken: at 38 degrees a second, the brief's turn, 400 are enough. It is one number, `LAYERS` in `round.ts`. Yours to say.
4. **Falling: ahead of today on the whole, not at every moment.** Of eight pictures four are better (182 cells against 1,573; 41,589 against 61,314) and four are 1 to 9 in 100 worse (48,069 against 46,610). Most of what differs in a fall is no lateness at all but land still rising, 0.9 s a piece, as the ground lane wants it.
5. **Walking: at one of eight moments 134 cells of 193,800 differ,** today 15 at the most; in the middle none, both ways. A piece at one's feet that began to rise a picture or two later.
6. **The helpers are dear in memory:** at the most 110 finer squares (0.8 MB each) and 160 grown ones a helper, 130 MB or so each at worst; the page 40 finished squares, 30 MB. The card holds what it held. Two helpers, no third: they are 7 to 24 in 100 busy, 49 in the fast turn.
7. **If a helper fails, the drawer goes back to its `source`,** and that must then have the finer squares itself. On the site nothing hands it any yet: nothing there reads this drawer.
8. **The tree of pieces is never pruned.** Whoever walks round a world keeps every piece they have met (some hundred bytes each). It was so before; walks will grow long.
9. **Red claims of other lanes on the joined code. None is this lane's:** each was run again without it, on the other lane's own state, and is as red there.

   | Claim | allowed | without this lane | joined | whose |
   |---|---|---|---|---|
   | STILL: cells of the bare land that jump, in a million, 160 m | 200 | 674 | 604 | the record |
   | DOOR: cells unlike through the site's door, 1.7 m | 19 | 104 | 126 | the record |
   | PLACES: between the corners over half a cell off, in 100, 160 m | 4 | 4.1 | 4.1 | the record |
   | TREES (`check-ground-shadows`): sun left in a tree's shadow, 60 m | | 0.73 | 0.73 | the record's land with the shadows |
   | BESIDE (`check-call-up`): the picture against the one before call-up, cells | 5 | 93,303 | 93,252 | the shadows: another light, so another picture; DIG is red with it |
   | PEBBLES (`check-call-up`), at 25 degrees, cells | 4,900 | 5,249 | 5,310 | the shadows |

   STILL and DOOR look like one kind to a cell: where an edge moves by a hair, a whole cell flips (as shown, after the last easing, no cell goes over 8 steps). They were run before the record's last push (`f42e8b453`, one skin a cell), which is joined here and only looked at and typechecked with its picture the same by page and helpers. SKYLINE's planted fault, thin from the first, isn't seen any more on the record's land.
10. The bench's helpers cost what the brief says they cost (6.5 ms a square). Here one took 3 to 5.
11. **`main`'s newest doesn't join by itself:** three files conflict, all of the sky and the globe (`globe.ts`, `read.ts`, `Temp/check-terrain-dusk-sea.cjs`), none touched here. `main` is in up to `819c6d90c`; whoever carries the line over joins those.

## The bar, as far as it is proved
| | today | now |
|---|---|---|
| **Seen late, in drawn cells of 193,800** (over 8 steps from the finished land; eight pictures, 60 a second by the bench's clock): middle / most | | |
| turning, 38 degrees a second | 0 / 4 | **0 / 0** |
| turning, 120 degrees a second | 22,759 / 53,006 | **18,306 / 43,724** |
| walking | 0 / 15 | 0 / 134 |
| falling, 4 km in 7 s | 57,581 / 125,711 | **41,589** / 126,339 |
| **The page's thread, ms, on this machine, without the card's orders:** middle / one in twenty | | |
| walking | 2.5 to 2.9 / 4.9 to 12 | **1.2 to 1.5 / 1.7 to 3.1** |
| turning, 38 degrees a second | 3.7 to 3.8 / 8.3 to 12 | **1.4 to 1.6 / 2.8 to 3.0** |
| falling | 4.4 to 6.5 / 9.2 to 17.5 | **0.8 to 0.9 / 1.5 to 2.0** |
| **Skins made in five seconds** (1 ms of the card each): walking, turning, falling | 355, 597, 501 | **51, 433, 446** |

The brief's own open point, 957 cells late in a turn, is nought.

## What was wrong in a turn
1. **Past the edge the coarse came first, however far round.** A piece at one's feet, a hair beside the picture, waited behind hills thirty degrees off; it came once it was in sight, and then had to rise for its 0.9 s. Nine tenths of what was late was that. Now what comes into sight first is made first.
2. **What is given up** was the skin seen longest ago. That is just what one wants on turning back. Now it is the one that will be missed the least: far past the edge, three times as gladly on the side one turns away from, far out of the distance at which it is wanted; and what stands in for finer land goes last.
3. **Pieces nobody sees pushed one another out for ever.** Even at rest the strip past the edge wants more than the card has places. Now nothing goes for an unseen piece that isn't clearly worth more, and what has no room isn't asked for. An eye that stands still comes to rest: no skin, no helper at work.

## What was built
- `round/choose.ts` (new): the choice, what is made ready, what is given up. Choosing and making ready take turns, a picture each, 0.06 radians wider than the picture; who turns or goes farther is chosen for at once. **The strip nobody sees is not drawn** and has no faces: so the budget needs no 1.2 times for it, and is kept in every picture. All of a picture's work ends at 1.7 ms, at 3.2 while something is late, one piece at least.
- `round/land-helper.ts`, `land-helper.worker.ts`, `land-boot.ts` (new): two threads, each with its own stretch by the square of level 8. A grown square is handed to a helper once, when something under it is wanted. To use them: `round.helpers = new LandHelpers(source, startLand)`. Without it the page makes its land as before.
- `round/squares.ts`: `pick` with nothing new made in a picture. Same pieces, same order, same distances.
- **Parts 1 and 2 of the brief were done already** when this lane began (`noShade` without its question, the bed by blocks, `unhidden` without new arrays: the ground lane took them). The bed is proved here once more, from the top level down.

## What was proved: `node Temp/check-choose-land.cjs` (17 claims, about two minutes on four free cores), `--plants` (20 faults, two minutes, every one seen red)
| Claim | Found | Its fault, planted |
|---|---|---|
| CHOICE: the old choice's pieces, missing, waiting | 0 of 720 eyes differ | the strip a tenth narrower; nobody waits for a missing one |
| PIECES: a helper's are the page's, to the last bit | 158 squares, 205 nodes | the corners of the piece above; sand and gravel changed about |
| BED: by blocks, and every sample by itself, each from its own piece above, ten places, levels 8 to 11 | 2,774,400 numbers, none unlike | a stretch left out too soon; an empty search |
| WALKING, TURNING, FAST, FALLING: never later than today | as above, by the drawer's own easing | the coarse first past the edge; given up what is seen next |
| AHEAD: there when it is wanted | 94 pieces missing in 300 pictures, today 436 | the ring left out: 843 |
| TURNS: a choice serves two pictures | 145 and 150 of 299 | what came is never forgotten: 51 |
| HOLES: at 170 and 400 degrees a second | no bare cell | a choice kept though one turned 7 degrees a picture: 1,253 cells |
| BUDGET: faces, skins, nothing drawn that was given up | 299,980 faces, 3 skins | a skin given up and still believed there; a kept picture nobody counts |
| REST, WOKEN: comes to rest; wakes for another size, fineness, budget or sun | no skin, no helper at work | unseen pieces pushing one another out; only eye and sun wake it |
| LENT: heights for the sun's shade out of the helpers | 25 of 25, to the last bit | nobody hears of them |
| SPARE: memory | see 6 above | a helper that keeps all |
| PICTURE: real threads, the finished picture is the page's own | 4 km, 30 m, 1.7 m: no cell unlike | a skin laid down as its neighbour |

## For the two lanes beside this one: lines touched in shared files
- `round.ts`: the imports; `skins`, `held`, `free`, `slots`, `base`, `frame`, `step`, `faint`, `row`, `bake` are no longer private; `helpers`, `choice` and `sendCorners` are new; in `lost` the skins are marked gone; in `bake` the two loops that lay kind, wetness, cover and METRE's layers side by side (now `sideOf` in `land-helper.ts`: **who gives a skin another number adds it there**, or a helper's squares lack it) and the last lines (`choice.made`); in `draw` where the near things get their heights (`near.land`); in `land` only where a node's two skins are looked up. `touch`, `slotFor`, `layerFor`, `fetch`, `facesOf`, `ready` and the body of `prepare` have gone to `choose.ts`.
- `squares.ts`: `Node` (seven remembered things), `Skin` (moved here), `Square.side`, `Pick.out`, `pick`; `edgesOf` and `within` are new.
- `Temp/check-round-ground.cjs`: three planted faults name lines that have moved (BUDGET, LOST, BEHIND); BEHIND's also takes out "whole at once where nobody saw it", which had come to hide it.
- Not mine and joined by hand, where two lanes had changed the same lines: in `words.ts` and `round.ts` the ground lane's look by a skin's number, the shadow lane's light, and the record's third skin picture with its one kind to a cell. Looked at from three heights.
- **A square's fields are handed on by a helper one by one** (`LandHand.goOn`). The record's new `cuts` had to be added there, or finer land would have lacked it without a word; the claim PIECES now fails when a square comes back without a field it had.
- One commit of this branch carried the measuring page (29 MB) and trial pictures by mistake; the next took them out. They stay in the branch's history: whoever joins it to `main` may squash it.
