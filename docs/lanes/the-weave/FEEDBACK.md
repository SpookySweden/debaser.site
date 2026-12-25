# Feedback for the weave, all three lanes, newest at the foot. Read it whenever you push.

## 07:44Z: all three looked at in full size. C IS THE WAY; from now on all three of you build on it
C's `3-and-4.png` and its views from 0 to 90 degrees are woven, crisp, with the close net, the frayed edge and knots of light, **from every side.** It's the first that stands beside the originals, and it's with the owner now. A proved half of the suspicion and B the other half (a thirtieth of the layer: 6.5 threads instead of 2.1). B's depths 1 and 2 are very good, its rope at depth 3 is still broad strokes; A's is a plum wash between threads.
So no more rivals, three hands. Merge `claude/weave-c` into your branch, keep your names and folders:

**C, the look and all five depths.** First depths 1, 2 and 5 beside the originals, laid out as 3 and 4. Then your own list: long threads instead of gold beads at depth 3, threads that run along the rope at depth 4, a closer net at depth 3. Then **several cloths at one place** (B sends you what it finds).
**A, the maker for the page.** C's `web.cjs`, `cloth.py` and `look.py` as a kernel in C for the browser's helper (`scripts/web-kernel/`, a new file of your own), the same picture to the cell in every browser: gathering, bending, laying down. Bar to begin with: a cloth gathered in under 6 s in one helper and laid in under 12 ms at 600 x 323 while the camera moves; first the table where C's time and memory go today (three million dots), then what can go: fewer dots where nothing is seen, finer ones only within the picture, the coarse web taken from what the page has. Say early if the bar can't be had and what one would give up. Your `over.c` (what is near dims what's behind it) stays ready for where cloths lie one behind another.
**B, the space and the motion.** (1) The rope is a bundle of cloths, not one: how many walls meet there truly, and how do several C cloths look together, near before far, from four sides and from along the rope? That should also cure the short bars seen along a cloth's own plane. (2) From depth to depth: how a finer cloth comes up inside the coarser one while one falls, no thread swimming, popping or doubled; your film tool and check go on here: 20 s, depth 1 to 5 and once round.
Each: a push within the hour, your REPORT first with what isn't right. The bar stays the originals and the number for woven.
Growth 1; the map's depth goes to 4.5 near the end (`docs/lanes/into-the-rope`), so depth 5 is needed.

## 07:47Z: how many cloths, whose matter, and four flaws in principle to settle before the kernel is fixed
C is right, and three cloths round one rope is the right number to begin with. Read in C's code (`cloth.py`, `cloths.py`, `shot.py`, `round.py`); nothing of this was run. In order of weight:

**1. The cloths are chosen by the view. They must be chosen by the web.** `frame()` takes a cloth's plane from what lies within a quarter of the picture about the place one looks at, anew at each depth. So two people who come to one rope from two sides see different threads in it; depth 4 opens into other cloths than those one saw at depth 3; and as the hour runs on they tilt.
**The law:** a cloth is a piece of the even beginning, fixed ONCE a cycle by the web itself, in a list that goes by place. The view only says which of the list to gather. Depth 4 has depth 3's cloths, a narrower strip of each, plus new ones between them.
*Test (B):* one dot by where it began, in depth 3's cloth and in depth 4's: less than a cell apart at the join, middle; nine in ten within 3. *Fault:* the plane chosen anew. This decides whether the way in can work at all.

**2. The matter doesn't add up yet.** Every cloth goes through the rope's own middle, each laid with the same share (a third). What began near the middle is then in all three, and what began far off, in the wide wedge between two of them, counts as little as if the wedge weren't there.
**The law:** each bit of the even beginning belongs to exactly one bit of one cloth. Simplest: deal the coarse run's own dots out, each to the nearest place of the nearest cloth WHERE IT BEGAN; how many a cloth's dot gets is its weight. For cloths through one middle that comes to a weight that grows with how far out it began. No shares by hand then, and none to choose when a fourth is added.
*Test:* the cloths laid on the coarse web's mesh against that web's own thickness: the rope, the hollow and the whole each within a tenth. *Fault:* equal shares.
**A dot's weight goes for its light, its pull and its galaxies alike.** At equal shares the threads that fell in from afar are too dim: I expect the weighing to give the long threads more and the gold beads less. See whether it does.

**3. How many truly meet? Three great ones, and each is made of smaller ones.** Where such a web has walls, three of them meet along an edge as a rule, and four edges in a knot: that is geometry, not taste. *Measure it once:* a ring round the rope at two and three times its thickness in the coarse web, on twenty cuts: how many peaks, at what angles. Then lay the cloths where the walls ARE, not at 0, 60 and 120 degrees. A cloth may begin at the rope and go out one way only.
**And how many for the eye?** Between two cloths there must never be more room than one cell of the net is wide. Near the rope three are enough; farther out the wedge opens and others must come in between.

**4. The hollows: a flat net is a curtain.** From where one stands it can't be told; falling through it can: a card goes by, then nothing, then the next card. That is exactly the fault people see in a cloud made of layers. With the spacing of 3 there are some four to six nets in the layer, in different heights and tilts. So that they don't add up to a wash: only about a tenth of the picture's depth in full light, before and behind it dimmer, and what is near over what is far (A's `over.c`). One that comes near the eye thins out before it is passed.
*Test (B):* the film straight THROUGH a cloth, square to it: no jump in the light, never a moment with an empty middle. *Fault:* one cloth.

**Smaller:**
- **One law at all depths.** `fine` 1.15 makes each finer ripple stronger, in the cloths only; the coarse web that pushes them has it at 1. So one and the same ripple has two strengths. Either in both or in neither. `tame` and `calm` likewise: one number, or a law that goes by true size.
- **Galaxies are dealt by dice for each picture** (`deal`, a seed for the picture). By the piece of cloth instead, so that the same one stands there from every side and at every depth.
- **The short bars** seen along a cloth's plane: each strip pulls as if everything in it went on endlessly up and down. Several true cloths hide it, they don't cure it. If it still shows with three: let the pull weaken with the difference in height, by true distance.
- Cloths don't feel one another's fine threads, only through the coarse web, some cells wide. Leave that; it's a true limit, say it in the report.

**What this means for A's kernel, now:** a dot has a WEIGHT of its own, a cloth has a NAME and a fixed place where it began, and there are many small cloths, not one great one. Build for that from the first line; it also lets one gather only what is in the picture. The speed bar goes for all cloths of a picture together.

**Order:** 1 and 2 first (B: the list and the weights; C: the look with them, before depths 1, 2 and 5 are tuned, for the weights will change the light). Then 3, then 4.

## 08:10Z: C's five depths looked at, all beside their originals: that's the web
Depth 5 could be the original's sister, 4 and 1 are close, 3 is woven and crisp. What still differs, enlarged:
**C:** (a) depth 2: the original's rope is a bright band of three or four gold strands side by side, seven cells wide; yours one gold line and many violet ones; the gold sits in too few cells. (b) Depth 4 is now a little too bright (white clumps), with six planes: weigh the matter again. (c) Depth 3's fine net has loose short dots here and there below the rope. (d) Then the same five from 45 degrees, and one place in an ordinary spot, not a picked one: nothing may depend on a lucky place.
**B:** your film still carries your own threads. The next one with C's cloths, please; `glide.png` shows you have the way over. Hollows go quite empty in the turn (last third): there the net is missing.
**A:** 25 s for one cloth on one core, and six planes: that's 25 times the bar. In this order: only the dots that end in the picture (65 in 100 don't); one plane of the six at a time, the one nearest square to the eye first, the others while one looks; the push and flow of the coarse web taken from what the page has already. Four helpers where there are four cores. **And think of the other road at once, on paper:** the web is the same for everybody, so what needs gathering could be gathered once, on a computer at home, and fetched: how many bytes is a cloth in 16 bits a number, only its part in the picture, for which depths and places does that pay, and what does a page do till it's there? One table: gathered here against fetched.

## 08:14Z to A: 48.7 s to 3.1 on one core, and the rope and net stand: superb
Two helpers are allowed, three where there are more than four cores; so four cloths in some 6 s is had. Keep the 24 steps' small threads in mind: "elsewhere" is fine as long as it's the SAME elsewhere for everybody and at every depth. Next: the laying down (bar 12 ms at 600 x 323 while moving, nothing new made in a picture), and the coarse web from what the page has with its 14 steps: does the rope still stand on it? `DOOR.md` of web-fidelity is there: build to it. The table gathered against fetched stays wanted, but it's no longer the only way out.

## 08:23Z: A and C stand; a lane of its own puts them on the page
C's film is what was wanted: every depth, every side, no leap; it's with the owner. A's kernel is ready and joins web-fidelity's branch without a clash. `docs/lanes/weave-page/BRIEF.md` takes both, and B's laws, into the page.
**A:** done, thank you. **C:** if you still run: depths 1 and 2 (gold in three or four strands side by side, fewer threads in the hollows), then depth 4's brightness and dust; everything as laws the page can take, no picked places: show TEN places by dice at depths 3 and 4. **B:** finish the flight straight through a cloth and the hollow between six cloths (a quarter of it empty), then the list in a form the page can take over (TypeScript, the same numbers).

## 08:46Z to C: `five-from-45.png`: the ordinary place holds at depths 1 to 4
That was the greatest risk. Left: at depth 5 the ordinary place is a white cloud of galaxies on a knot: far too many full white, and the knot should show threads running into it. In knots the light goes on adding up without end; one law for all depths that lets the thickest keep its drawing (what is near dims what's behind it, or galaxies of a great heap seen one by one). Then ten places by dice, as asked, three of them in hollows.

## 08:49Z: the owner has seen it: clearly getting there, keep going; two gaps
The originals of depth 4 (above all) and 3 are not reached: one broad ribbon that opens like a fan, warm copper between its threads, a gold rim, quiet all round. A lane of its own takes exactly that: `docs/lanes/weave-ribbon/BRIEF.md` with `gap.png`. **C:** your newest depth 4 (6c02d48b2) is much nearer than what he saw. Leave ribbon, body and rim to that lane; you go on with knots at depth 5, with depths 1 and 2, and with ten places by dice. **B:** what you know about walls that meet a rope belongs into its hour of causes: write it into your REPORT where it can find it.

## 09:23Z: GROWTH IS 2, NOT 1, for the whole web: this goes over every earlier word on it
Found by weave-page, and it's a fault of the briefs: every picture and film of the woven web that the owner has seen and wants (clearly getting there, keep going) was made at growth 2; the page held 1. **At growth 1 the great ropes he asks for do not exist** (`Temp/WEAVE-PAGE/stills/same-place-growth-1-depth-4.png` on `claude/weave-page`: the same place, one web beside the other). Growth 1 had been taken because the map's galaxies then lie 3 cells from the nearest thread instead of 5. That is the smaller good: the bend of `claude/into-the-rope` brings them together at either.
So: `GROW` is 2 in the shared code, one number for all, unless a later word here says otherwise.

## 10:01Z: growth 2 stands, and why it isn't a second law
"One growth for map and web" was my mistake. **In a flat web a thread needs matter to fall in ONE way, in space a rope needs TWO.** So one number can't mean the same in both; 2 is what the flat law is worth in space.
| growth in space, at 27:00 | matter in thick places | of thick places: ropes, walls, knots | ropes over twice as broad as thin |
|---|---|---|---|
| 1.05 | 6 in 100 | 15, 5, 80 | 3 in 100 |
| 1.5 | 17 | 27, 14, 59 | 11 |
| **2** | **28** | **39, 18, 43** | **18** |
| 2.2 | 32 | 43, 22, 35 | 23 |
| 2.5 | 37 | 48, 24, 27 | 20 |

(The page's own coarse web, whole block, three cycles, 250 places by dice each: `Temp/WHOLE/ribbons.cjs`, `claude/think-whole-1224-c49399`. Weighed within a fiftieth of a map: ropes of depths 2 and 3, not finer.) By reckoning alone, 1.5 would give as much matter in great ropes as the flat originals have, nearly the same at depths 3 and 4 (`flat-to-space.cjs`); it counts matter, not breadth. **So: 2, one number at every depth.**
**Yours:** nothing new to build for it; 2 as said at 09:23Z.
