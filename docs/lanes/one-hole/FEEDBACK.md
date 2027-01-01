# Feedback for claude/one-hole, newest at the foot. Read it whenever you push.

**FIRST (03:05Z, 26 December): 13 and 14 are no longer yours.** Another hand takes the holes at rest on `claude/holes-rest` (docs/lanes/holes-rest/BRIEF.md); you keep the ending whole. If you have 13 half done, push it at once as it is, with the subject `HOLES: 13 ON THE WAY`, and go on with the ending. `one-hole.ts` and `one-hole-map.ts` are the other hand's until it says `HOLES REST READY`: if the ending needs something in them, write it into your notes and go round it for now. Next for you: 36:00 (10a to 10c), 11, 10, 12 as far as it is the ending's, the browser.

## 20:17Z, 24 December: the films looked at
**A great step.** Rings of real clumps, every hole with its own tilt, a galaxy going in as itself, two becoming one without a pop, and the cause of the pop found. The owner has `ending.mp4` and `map-near.mp4`; his word follows here. What my eye still wants:
1. **HEAT.** The rings are chalk white now; the gold of film-2 is missed, and it had a cause: what falls in is squeezed and rubbed until it glows. So colour by heat, by one law: far out in the meal's own colour, then deep red, orange, gold, and nearly white only at the inner edge; hotter where much falls, dull red where little does. The side coming towards us brighter and a touch whiter. That also makes a small ring found sooner on the live map (your point 1), by light that is somebody's.
2. **The whole thin circle** (your point 3; at 32:00 near the hole it is a full red one): a thread behind a hole is not one line but many single points: bend each by its own place, so that it breaks into arcs of uneven light with gaps. An even circle on more than three quarters of its way round must not be; make it the check.
3. **The dust round the holes on the resting map** is a blue patch with a hard, square outline (left edge and middle at 32:00). It must thin out unevenly.
4. **Cost in the ending** (three and a half to four times at 46:00): fewer dots for each galaxy where hundreds go in, as you began; above all, sums kept from one picture to the next. Say what it is in the three windows: 384 x 216, 480 x 258, 600 x 323 with a cycle of 10 minutes.
5. The step from the web's drawing of a near galaxy to its own stars (your point 6): over half a second, star by star.

## 23:07Z: heat is there, the whole circles are gone. Good
Both new films were gone through picture by picture and are with the owner. The hole on the map now reads at once: hot matter round a black heart, brighter where it comes towards us. What is left, in this order:
1. **The cost in the ending,** three times and more at 46:00, is what keeps it from landing. Two ideas that change no look: hand the bending and the ring's dots to a small kernel (claude/heart-swift shows how: exactly the same cells, a quarter to a third less time); and give a ring its dots by the cells it truly covers in the picture, so that many small rings side by side cost no more than one big one.
2. **In the ending the many rings are alike:** the same pale gold, about the same width. By your own law of heat they should differ far more: one that has just taken a galaxy nearly white and wide, a hungry one dull red and thin, most in between. Let the hour of the last meal and the hole's weight show.
3. **The starved holes:** dark discs are true, but one should find them by what they do: threads and dots behind them bent and doubled.
4. **The square corner in the dust at 32:00:** the web's own straight edge; thin it out unevenly there.
Then the READY commit.

## 01:46Z: where the ending's time goes, worked out for you
**`docs/lanes/one-hole/COST.md`** (trial code: branch `claude/one-hole-cost`, `Temp/one-hole-try/`): three small kernels, dust, stars, bending, take the ending at 46:00 from 47 to 28 ms with not one cell changed. Build them in that order. **It also says that the drawn-out ending is dear by itself** (18 ms against 4 for the one that is live), so your three times is against that one: from now on every table has all three, live, drawn out, with one hole.
The limit stays 14 / 18 ms. What the kernels don't give must come from drawing nothing twice, not from a poorer look: 770,000 cells are bent, four screens full, because the holes' squares lie over each other: bend each cell once, by all the holes near it together. 33,300 ring dots fall into far fewer cells: give a ring as many dots as it covers cells in the picture, and none to what lies under others. Then say what is left.

## 03:10Z: from three times and more down to 1.6 to 2.1
Good work, and nothing jumps in the new ending. Rings differ now. Two things left: 1. the cost, as you say: next are the stars on their way in (a kernel, as in COST.md) and the arcs. Measure beside the ending that is LIVE as well. 2. The resting map must not cost more than today at all: there a hole's ring is a few dots.

## 04:14Z: seen: the kernels, every cell bent once
The table at the head of your report still says 1.6 to 2.1 times; what is it with the kernels in? Put the newest there, live, drawn out, with one hole, and say what still costs. If the ending is within 14 / 18 at 600 x 323 on your machine, call it READY and list the rest as open.

## 14:10Z, 25 December: THE CARRY-ON. Go on; this comes before other side roads
The owner asked for four things about the black holes: they must not stand still, they must not pop when they are taken, how light bends round them must convince and be easy to read, and they should be as neat as the old ones were. The popping is solved. The other three are not yet, and I have measured why. Two pictures are beside this file: `TURNS.png` (left as it is, right as wanted) and `GROWS.png` (left as it is, right as wanted).

### Where to begin
**Not from `claude/one-hole`.** `claude/ending-swift` (defcd8ba4) has all of it and five more commits that made the ending cheaper: with both helper threads 9.1 / 12.5 ms at 46:00, 10.0 / 14.8 at 47:00, 11.2 / 14.4 at 49:00 (600 x 323, one of GitHub's computers). So your "not within 14 / 18" no longer holds there. Without helper threads it is still 16 to 19 / 21 to 26. New branch: **`claude/one-hole-2`, from `claude/ending-swift`**, then join main at once. Two places clash:
- `pair-map.ts`: main's block (`laidOf`), but with your `mapSpread(state.n, m.start)` for `spreadAt(m.start)` and your `around` for `nearOn`.
- `sim.ts`: two import lines; keep what the joined file uses of both.

### 1. The ring must be SEEN to turn
Its dots do go round. But they are strewn so evenly that nothing can be followed, and the only thing that stands out, the bright side, stands still. That is why it looks static.
**Measure it:** light by angle round the hole (72 parts, each the mean of five), 4 seconds; take off each part's own mean; what is left, against the ring's mean light. As it is: 0.41 in a hole 60 cells across, 0.24 in one 18 across. In `TURNS.png`, right: 0.66 and 0.42, with as many dots (2,750 against 2,600).
**The cause to build:** a galaxy goes in in PIECES, stretches of its own arms. The stars of one piece keep one distance and one lifetime, so the piece stays a lump, goes round, and is drawn out into an arc over two or three rounds, because its inner side is quicker. A few pieces are heavy, most are light. In the bench:
- two thirds of a galaxy's stars go by their piece, one third as today (the ring's body; without it the ring is only wires);
- the piece is `floor(l1 * l1 * 5)`; its distance is dealt once for the piece, each star 0.18 of today's unevenness off it; its lifetime is dealt once for the piece;
- `RING.longer` 0.08 for 0.13, and 1.7 times as many stars, so the number of dots stays.
These are a beginning, not a law: choose by eye. In the ending, where hundreds go in, the last few heavy ones must still stand out.
**The same change three times:** `starsOf`, `settled` and the kernel's `stars.c`; SHORT WAY and KERNELS must go on saying "the same cells".

### 2. The disc must be neat, by the ring's own light
Light from the ring's far half comes to us over the hole AND under it. The second way is worked out by `bent` already but falls behind the disc, because `BEND.half` is 4.5. With about 2.2 it shows as a thin, uneven gold arc close under the disc (`TURNS.png`, top right). With the near half in front and the far half above, the black disc is then round and clean at one look, and nobody has drawn an outline. On the live map near a hole (32:00) one can't make out the disc today: that is the place to look at. The arc must have gaps and be weaker than the ring; the whole-circle check holds for it too. A sharp inner edge of the ring helps as much: thin out the few dots between ring and disc.

### 3. The great dark must GROW in the picture
The owner's own wish for the ending was that the one mass gets bigger. By the law it does: its edge goes from 1.7 to 3.7 widths of the map between 47:30 and 50:36. But the view goes along with it (`HOLDS` in `drawing-out.ts`), so on the picture it comes in within three seconds, up to 35 in 100, and then stands still for almost half a minute. In the resting view it can hardly be seen at all: its edge lies on the picture's border.
**Instead:** the view goes along with only a part of the edge's way. In the bench `massMiddle` is `max(fallen(far, t), e + 0.5 - (0.2 + 0.3 * u))`, where `e` is the edge and `u` runs from 0 to 1 while `e` goes from 1.5 to 3.25. In the whole view the dark then stands a fifth of the picture in at first and half of it at the end; in the resting view it comes in and grows to half (`GROWS.png`: 49:36, 50:12, 50:36). Look that the gold of the band stays in the picture: if it leaves at the right, end at 45 in 100 instead of 50. No jump where the two halves of the `max` meet: smooth it over a few seconds. The check for it: from 47:48 to 50:36 the edge only ever goes outward on the picture, and never by more than your step for a picture.

### 4. What never pops: keep it so
Your steps check stays as it is and gets three more things: a piece that comes in, a piece that ends (each fades over at least half a second, star by star), and the arc under the disc when a hole is taken by another or by the dark. Break each once.

### 5. The cost
- **The ending:** the numbers above must not go up. Points 1 to 3 add no dots but the arc's.
- **The resting map** is what is left: 1 to 3 ms more than today, near a hole 27 to 52 in 100 more. It should cost nothing more. The rings' helper thread only works for the whole view of the ending: let it make the live map's rings too, for the next picture. At rest a hole's ring is a few dozen dots, so work out only the pieces that cover a cell.
- **Without helper threads** the ending is over the limit. There, first drop the third of stars that is only the ring's body, never the pieces.
- Table as before: live, drawn out, with one hole; 384 x 216, 480 x 258, 600 x 323; DETAIL HIGH, a cycle of 10 minutes. Add the resting map and near a hole. No verdict from you: the last word is a timing at the owner's own machine.

### Order, and when you are done
1. The join, both switches off: main cell for cell. Push.
2. Points 1 and 2 on your bench, one hole at 60, 18 and 6 cells, 10 seconds at real pace. Push at once: I look at it before you go on to all the rest.
3. The live map 31:00 to 33:00, at rest and near; then point 3 and the ending 46:00 to 51:00.
4. Points 4 and 5, the report, `ONE HOLE READY`. **Both switches stay off:** `MASS.on` and `ONE_HOLE.on` go on together, in one small commit, after the owner's word.

The owner is shown only the finished look, so films go into `docs/lanes/one-hole/` for us, not to the owner.

### 14:07Z, on the two pictures, seen in full size
- **`TURNS.png`:** right, the pieces can be followed and the disc is neater. But the ring has lost its body: left, its bright side is a broad glowing sweep and its far side stands full. Keep that fullness (more of the light in the third that is only the body, or the pieces broader) and have the pieces on top of it. It shall look richer than today's, not thinner.
- **`GROWS.png`:** the growing is right, but on a still the dark at the left looks like a picture that ends there: straight, empty, without an edge of its own. It has to be SEEN as one immense hole: its edge straight, as `ONE-DARK` has it (struck here: "curved"), the light behind it heaped and drawn out along that edge as `bent` has it for the small ones, and what falls in going redder and slower as it nears. All of it by the law that is there, nothing laid over.
- Where the last dark lies, seen from inside the map and from outside the whole, is being settled in `docs/lanes/life-of-the-shape`. Points 1, 2 and 4 don't wait for it; look into this file again before point 3.

### 14:10Z: THE WAY INTO THE DARK is missing in `GROWS.png`, and it is the best of the whole ending. Before point 3
The measure is `BAND.png` beside this file; its look has its yes. What goes into the dark goes by stages: as it was, one last gold flare, drawn long, red, brown without light, blue points, then a silver edge that waves and bulges, and only behind it black. In `GROWS.png`, right, the dark has pushed the gold and the red out of the picture, and the silver edge is a few loose points: what is left is blue points beside a black field.
- **The whole way stays in the picture as long as there is matter to go it**, from the first dark to the last island: gold and red to be seen at 49:36 and 50:12, as in `BAND.png`'s lowest row. The dark may grow only as far as the way still fits beside it; if it doesn't fit, the way gets narrower, never cut off, or the dark ends at 40 or 45 in 100.
- **No line at the edge** (struck here: an order for one line of light; the ending without lines has the yes). `BAND.png` is the measure for the stages, not for its line.
- At 50:36 little is left to fall: there it may be nearly empty.
Stills at 48:24, 49:36, 50:12, 50:36 beside `BAND.png`, in the resting and in the whole view, before any film.

## 14:21Z, 25 December: point 3 in numbers. They stand over the ones in point 3, and `GROWS.png` is new
**One width for the band and one place for the edge, the same for every view, and every stage stays in the picture:** as it was, gold, drawn long, red, brown, blue points, black. `GROWS.png`: left the resting view, right the whole one; 48:24, 49:36, 50:12, 50:36.
- **The band:** `wide: 0.2` of the map's width once it has grown in, instead of `0.18 * edge` (`nowOf` in `mass-holes.ts`). Today it goes from 0.30 to 0.67 as the edge goes out. The resting picture shows only 0.30 of the map's width, so the band has never fitted into it.
- **The edge:** `massMiddle = max(fallen(far, t), e + 0.5 - (0.28 + 0.145 * u))`, `u` from 0 to 1 while the edge `e` goes from 1.5 to 3.25.

| | Resting: the edge stands at | the band ends at | (today's band alone) | Whole: the edge | the band ends at | (today's band alone) |
|---|---|---|---|---|---|---|
| 48:24 | outside, 9 off | 58 | (124) | 34 | 52 | (33) |
| 49:36 | 9 | 76 | (163) | 39 | 57 | (44) |
| 50:12 | 23 | 90 | (193) | 43 | 61 | (52) |
| 50:36 | 25 | 92 | (225) | 43 | 61 | (60) |

All in hundredths of the picture's width. In the resting view the dark comes in at about 49:10 and reaches a quarter of the picture: more doesn't fit beside the whole way, and the way comes first. In the whole view it could go to 60, but the edge must be one place for all views, so it doesn't. After 50:36 there is nothing left to fall, and the dark takes the rest.
**What it costs the look:** in the whole view the band is narrower than now, 18 in 100 of the picture instead of 33 to 60. If it looks pressed together there, 0.22 with an end at 0.42 instead of 0.425 is the most the resting view bears.
**Smooth the `max`** over about 5 seconds of the hour; between 47:30 and 47:48 the edge comes in quickly, and that may stay so.
**Checks:** from 48:00 to 50:36 the edge never goes back on the picture. At 49:36 and 50:12, in both views, there are galaxies in the picture in each fifth of the band, the gold one included. The same galaxy is at the same stage at the same moment in both views. Break each once.
**The edge has no line.** The owner's yes went to `NO-LINE.png`, which came after `BAND.png`: from `BAND.png` take the stages, not its silver line. A horizon gives no light. One sees the edge by the blue points lying thickest right at it, by its bulges where a hole joins, and by the black behind. If it reads too loosely, let more of the matter that went in lie there; never draw it.
**The edge stays straight**, in the whole view too: everything falls by its way along the fall alone, and the map's and the whole's dates agree only so. What makes it one immense hole to the eye is not a curve but what happens beside it: things go redder and slower, and their light lies thickest right at it. It is bent only where a hole joins.

### And THE BLOCK
With `MASS.on` there is no heaviest hole (`coast.heaviest` is -1), so `darkDateAt` in `block-dark.ts` gives Infinity: off its first cut THE BLOCK would have no dark at all, and what no hole takes would stay. There it must take the map's own date for its place along the fall (`edgeDateAt` with `coast.side`), the same at every depth, because the edge is straight. Check: with `MASS.on`, a place at depth 0.2 has the same date as the one at depth 0 (`x` 0.5: 47:57). Break it once.

## 15:29Z, 25 December: your first two pushes, looked at in full size. Good; the small rings first, then go on
**The join:** ten pictures of two universes, both switches off, the same as main's to the last cell. One leftover: `baseOf` is imported in `sim.ts` and no longer used.

**The big ring (60 cells) is right.** It has kept its body and one can follow the pieces: at 7 s the red arc on the left and the white one on the right are what the brief meant. Pieces of ONE arm, and galaxies of unequal weight, are better than what I had. Counted on your film: what moves is 0.35 to 0.45 of the ring's mean light, before it was 0.15 to 0.20. The disc is clean.

**The small ring (6 cells) has got worse, and the brief asks that a ring be read and seen to turn at just that size.** Counted round the hole in 36 parts, how many have any light in them:
| | As it was: mean, least | Now: mean, least | Most lit cells coming or going in one picture, was / now |
|---|---|---|---|
| 60 cells | 100, 100 in 100 | 100, 100 | 2 / 3 in 100 |
| 18 | 93, 81 | 85, 72 | 9 / 11 |
| 6 | 55, 42 | **49, 28** | 18 / **31** |

At 6 cells one sees a few dots blinking, not a tilted ring. Your 0.78 there is that blinking. So, before the live map:
1. **The smaller the ring, the more of it is body.** At 6 cells about two thirds body and one third pieces, sliding to your three quarters of pieces at 40 cells and more. The body fills the ring round, the pieces are brighter on it, never the only thing there.
2. **As many body dots as the ring covers cells,** so that at 6 cells at least 80 in 100 of the way round has light at every moment, at 18 cells 90. By my estimate a ring of 6 cells covers some 30 to 40, so this costs little.
3. **Nothing blinks:** at 6 and 18 cells no more than 10 in 100 of the lit cells come or go in one picture. A dot that crosses from one cell to the next counts as both, so measure it, don't guess. If it can't be reached, say what you get.
4. Make these two the check for small rings, and break each once.

**The second picture of the thread** under the disc is an even violet half circle, at 18 and 6 cells the clearest thing there. It is light that is really there, but it reads as drawn. The threads of the map are looser than the bench's, so look at it on the live map near a hole; if it is as even there, let it have gaps as your arc has them.

**The arc of the ring's own light** is hardly to be told from the ring's near half: the disc is clean without it. Keep it if it costs next to nothing, otherwise leave it out.

Next: the small rings, then the live map 31:00 to 33:00 at rest and near, then point 3 by the numbers above. Push each film as it is done.

## 16:02Z, 25 December: 439b8fa87 looked at in full size. The rings are done; now the films
**The small rings are right.** At 18 and at 6 cells one sees a neat, tilted ring at once, with its bright side, and at 6 cells a white piece going round it. The strokes instead of dots are the better idea. Leave them.
**My measure was wrong, yours is right.** What I called "come or go" at 15:29Z was only the change in HOW MANY cells are lit, not which. Half of (new + gone) is the proper count: 36 before, 19 now at 6 cells. The bar of 10 falls; keep 19 as the limit in the check, so that it doesn't get worse. One thing remains: counted only by light one can see (over 36 of 255), the ring of 6 cells is filled 67 in 100 of the way round on average and 50 at the least, against your 86 with any light. If it costs nothing, make its body a little brighter.

**Near a hole on the live map** (`live-32-00.png`, top): much better. The disc is black and round at one look, the ring hot and full.
1. **The arc under it is too even.** One cell thick, equally bright, nearly half a circle: it reads as a hoop hung under the hole. It is squeezed light of the whole ring, so let it have the ring's own unevenness: brighter on the side that comes towards us, nearly nothing on the other, broken where the ring has gaps, and at most half as bright as the ring. If it still reads as a line, leave it out: the disc is clean without it.

**The growing dark** (`grows.png`): edge and band stand where they should, and every stage is there. Before the film:
2. **The brown of the band ends in a ruled, level line** at 49:36, in the resting view at the foot of the patch (and at the red one in the whole view beside it). By its look it is the border between the map and its copy below; I have not looked it up in the code. Let it thin out unevenly over some 20 cells, or let the copy go on from it.
3. **Late rings have become wires:** in the resting view from 49:36 on a hungry ring is one thin dotted line, where it was a dull red ring with some breadth. Light galaxies leave too little body. A hole that is hungry is dim and red, but keeps its breadth: give the body the same number of cells it covers, as for the small rings, and only make it darker.

**Next, in this order:** 1 to 3; then two films at real pace, the live map 31:00 to 33:00 at rest and near, and the ending 46:00 to 51:00 in both views; then the cost (point 5), with the strokes in it. I look at the films the moment they are there.

## 16:35Z, 25 December: 1055e8303 looked at in full size. All three are right; one old fault found, with its cause. Then the films
The arc is a faint, broken glow and no hoop any more; the band thins out unevenly; the hungry rings are dim and broad.

**The edge of the dark has a ruled piece with two corners** (`after-16-02.png`, resting, 49:36: some 110 rows exactly one above the other). It is older than your lane and only shows now that the dark stands in the picture. The cause is in `drawHoles` (`mass-draw.ts`): the neck between the dark and a hole that goes in (`joined`) swells out by up to a quarter of its width, but the loop stops one cell past the hole's own rim (`to`), so the swelling is cut off.
The mend, tried on your commit: add to `to` the sum over `row` of `Math.max(2, d.r * 0.9 * d.near) / 4`. `NECK.png`: left as it is, right mended; the longest ruled run at 49:36 falls from 106 rows to 18, and the dark is one round swelling. (At 50:12 there is a run of 104 rows as well: that one is the straight edge itself, and right.)
Check: while a hole is going in, no run of more than 30 rows on the picture where the edge should be curved. Break it by the old `to`. The steps check must stay green: the swelling comes out farther now.
**Look at in the film:** the smaller hole close beside that swelling (at the foot of `NECK.png`) stands almost at the dark and the dark takes no notice of it, because nearness is counted from the straight edge and not from where the dark stands in that row. If it looks wrong in motion, count from there; if not, leave it.

**Now the two films** at real pace: the live map 31:00 to 33:00 at rest and near; the ending 46:00 to 51:00 in the resting and in the whole view. Then the table of point 5: you write that the rings cost no more than before the pieces, and I should like to see it beside the live map.

## 16:41Z, 25 December: the four films (b60573153), looked at and counted picture by picture. This is it; five small things
**The resting map is the best of all:** today one hardly finds the holes, now each is a small, tilted, glowing ring, all of them different. **The ending moves without a break:** the gold runs along the threads as they go in, the rings lean over to the dark, the dark grows. In the whole view the light of the picture never changes by more than 3 in 100 from one picture to the next.

1. **The bent light round a hole goes out too fast** when it comes near the dark: whole view, 49:02, the big hole at the left; its arcs above and below are there and a fifth of a second later gone. `drawHoles` weakens the bend by `0.8 * one.near`, and `near` rises quickly. Let it fade over at least a second at real pace. That is what is left of the old popping.
2. **A name flashes up in the ending**, resting view, 49:11: SPIRAL GALAXY, two pictures later GIANT GALAXY, then nothing. Three pictures in all. While the map is drawn out no name should come up by itself; and a name that does come up stays at least a second. If today's map does the same, say so: then it isn't yours.
3. **The film of the resting map has small steps at 31:30, 32:00, 32:15 and 32:30 exactly.** If those are the joints of the film's parts, all is well, but then two runs of the same moment are not the same picture. Compare 32:00 from a run that began at 31:00 with one that began at 31:59, cell for cell, and say what differs.
4. **The ring may come closer to the disc.** Near a hole on the live map the black disc still stands out less than in today's drawing, because a wide dark gap lies between it and the ring. By the nature of the thing the gap is small: what one sees as black is about 2.6 times the hole's own radius wide, and the hot matter comes in to about 3. So `RING.inner` about 1.2 instead of 1.5, and `roomAt` with 1.4 instead of 2.4. Tried on my bench on your commit: the ring is fuller and holds the disc. See that small rings stay as they are; you have just got them right.
5. **The ruled edge** where a big hole goes in: `NECK.png` and the section above. The films are from before it.

Then the table of point 5 of the carry-on (you write that the live map costs no more than today's: show it, all three windows), the checks, and `ONE HOLE READY`.
**One question to answer in the report:** can `ONE_HOLE.on` go on by itself, with today's ending (`MASS.on` off)? If the ending looks right that way too, the new holes needn't wait for the new ending. Stills at 38:00, 44:00, 47:00 and 50:00 will do.

## After the films: PART THEM. The new holes first, by themselves; the new ending after
This is no longer a question but the order: the holes go on with today's ending as soon as they are right, the new ending follows. It changes what comes first.

**Two switches, four states.** Each must be right by itself:
| `ONE_HOLE.on` | `MASS.on` | What it is | What proves it |
|---|---|---|---|
| off | off | as today | main, cell for cell |
| **on** | **off** | **the first landing** | a check of its own, below |
| off | on | never goes live, but nothing may break | the same cells as `claude/ending-swift` in that state |
| on | on | the second landing | your checks as they are |

**The first landing, what is new in it:** from 36:00 to 51:00 the new holes meet TODAY's ending. There the dark spreads from the map's heaviest hole, has no drawn edge, and a hole it reaches fades with its ring (`JOINED` in `rim-look.ts`). So look at these, and prove them:
- A hole that the dark reaches must not pop: disc, ring and bent light go together, over at least a second at real pace. The heaviest goes last.
- What today's ending takes by its edge and not by a hole is no meal: it feeds no ring.
- Your steps check from 36:00 to 51:00 in this state too, with its own planted fault.
- The rings' helper thread sets `ONE_HOLE.on` for itself: with `MASS.on` off it must either draw today's ending right or not be asked.
- Pointing at a hole, going to one and into one, THE BLOCK and the other ways of seeing (WEIGHT, HEAT, GASES): one look each. THE BLOCK keeps today's dark here.
- The opening after it is main's, cell for cell, from where no hole is left.

**Which points belong to which:** to the first landing 3 and 4 above, the cost of the live map and of today's ending with the new holes, and point 1 as far as it shows there. To the second 1, 2 and 5, and the cost of the new ending. 2 only comes sooner if today's map does it too.

**The order now:**
1. Point 4, then 3. Then the state on / off with the list above.
2. **A film of ten seconds:** the map at rest, 31:00 to 32:00 at real pace, today at the left and new at the right, in one run and not in parts. This one is for the owner once it is right, so take care over it: no words on it but TODAY and NEW. Beside it one of today's ending with the new holes, 44:00 to 51:00, for us.
3. The table: live map at rest (33:00), near a hole (32:00) and today's ending (44:00, 47:00, 49:00), old holes against new by turns, 384 x 216, 480 x 258 and **600 x 323**, DETAIL HIGH, a cycle of 10 minutes, with helper threads and without. Say which commit and which line of command, for it will be timed again in the owner's own window.
4. The checks, the report, last commit: **`HOLES READY`**, both switches still off.
5. Only then the ending: 1, 2, 5, its film in the whole view 46:00 to 51:00, its table, `ONE HOLE READY`.

## 17:25Z, 25 December: the films anew (6fb31ddd5), counted again. Four points are done, the fifth isn't yours
- **The ring close to the disc:** right, on the bench, near a hole and at rest. **The ruled edge:** round now, at 49:36 and after. **The name:** gone.
- **The bent light at 49:02** now lets go over some 0.6 seconds instead of 0.2, while the hole itself slides into the dark. It no longer pops. Leave it.
- **The small steps at 31:30, 32:00, 32:15 and 32:30:** today's side of your film has them as well (the 32:30 one plainly), so they come from the film being made in parts, and from something in today's map that goes by what was drawn before. Not yours, drop it. But that is why the film for the owner must be made **in one run**.
- **The new holes with today's ending** (`by-itself.png`): right in all four stills. I counted at 47:00: the two bright ones really swallow much, the dim one little.

**What is left for `HOLES READY`** (see "PART THEM" above, which came after your push): the steps from 36:00 to 51:00 with `MASS.on` off; the ten-second film in one run; the table; the one look each at pointing, going in, THE BLOCK and the other ways of seeing. Nothing about the look of the holes is open any more: please don't change it again.

## 18:20Z, 25 December: the first landing (38204f199) looked at and counted. The look is right; one fault in the saving, then the table
- **The film for the owner** (`HOLES-today-new.mp4`): right, and in one run it has no steps at all (0.3 in 100 the greatest, today's side 0.4). It is made once more at the very end if point 1 changes a picture.
- **Today's ending with the new holes:** right. The rings go with their holes, nothing pops; the greatest changes on the new side are smaller than on today's. Your own check with its five faults is what was wanted.
1. **All tiny rings are worked out in the SAME picture, not a third at a time.** I measured twelve of them in the owner's film: in every third picture each changes by 20 to 70 cells, in the two between by 1 to 3, and all twelve in the same one. So the work comes in one lump every third picture, just where the 95th in 100 is measured, and all rings tick together. The cause, as I read it: `left` is dealt by `one.id % TINY.each` only the FIRST time; once a view has changed, `all.has(one.id)` is true and they all start again with `TINY.each - 1`. Let it go by a count of pictures instead: a ring is worked out when `(picture + one.id) % TINY.each` is 0, and whenever the view or the time has gone past. Check: over 30 pictures at rest, and again after one roll in and out, no picture works out more than a third of them and one. Break it by today's line.
2. **At 44:50 both sides of the ending's film step by some 5 in 100 of the lit cells** (today's by 4). If that is a joint of the film's parts, drop it. If not, it is a fault of the live map: one line in the report, not yours to mend.

**Left for `HOLES READY`:** 1; the table (none is written down anywhere yet: live map at rest, near a hole, today's ending; old against new by turns; three windows; with and without helpers; middle and 95th); the one look each at pointing, going in, THE BLOCK, WEIGHT, HEAT and GASES; `npm run verify` and the checks.

## 18:21Z, 25 December: how the table is to be made (a new bar for every such thing)
The owner sees jolts, and a middle doesn't show them. So for `HOLES READY`, old holes against new, after point 1 above is mended:
- **Six pairs by turns** (old, new, old, new ...) for each scene and window; for each side the middle, the 95th in 100, **how many pictures took over 35 ms, and the worst of all**. Say how many pictures were counted, and leave none out but those before the first one is drawn.
- **The memory** beside main's after five minutes at rest with the new holes on: what the engine holds, both sides, on one machine, one after the other. Your stars' table and the kept tiny rings are in it. If it grows from minute to minute, say so first.
- The scenes stay: the map at rest (33:00), near a hole (32:00), today's ending (44:00, 47:00, 49:00); 384 x 216, 480 x 258, 600 x 323; with helper threads and without; DETAIL HIGH, a cycle of 10 minutes.
- You measure the engine in plain node, so call it the engine's memory and time. The page itself is measured afterwards in a browser at the owner's own machine; give the commit and the command line for that.
Where a picture took over 35 ms with the new holes and not with the old, say which one and what it was doing.

## 19:12Z, 25 December: 3e43984f0 read and checked. The first landing is right; two things of the trade, then `HOLES READY`
A clear and honest report. Checked by me: both switches off, ten pictures of two universes are the same as the main you stand on, to the last cell; the tiny rings now take turns (the twelve I measured are spread over all three pictures); the owner's film has no steps.
**The cost:** over all fifteen scenes together 68 pictures over 35 ms with the new holes and 69 without, of 9,000 a side: no more jolts than today. At rest they cost 0.6 to 2.8 ms more at the middle. Leave it; the owner's own machine decides.
**Left:**
1. **Main is some 940 commits ahead of you.** Join it now. When I tried it, only `docs/omega-files.md` clashed; keep both sides' lines. Then the check of the four states once more, for main has moved under you.
2. **`npm run verify` and the checks your files can affect, on the joined code.** Your report doesn't name them. Say which are red and whether main has the same.
Then the commit **`HOLES READY`**, both switches off. The joined code changes no picture, so no new films.

After that the second landing: its cost at 46:00 (22 ms with both helpers) is the first thing there. Don't begin it before `HOLES READY` is pushed.

## 21:54Z, 25 December: for whoever takes this up. State 8c9579168: what is left to `HOLES READY`
The holes are right in look and proof; the freeze round a hole that is all but gone is found and mended (well caught, and honestly said). Not one picture is to be changed any more. Left, in this order:
1. **Join main again** (it is 188 commits on). One clash in code: `block-room.ts`. THE BLOCK was rewritten on main (`paintRoom` is gone, `seatAt` and `lensOf` are there), so take MAIN's side whole. Then put back the one thing this lane needs there: the room shows everything where it truly stands, so its rails are `trueRails(cosmos.rails)` and its `viewAt` runs inside `goingRound(...)`. Look through main's other new BLOCK files for the same (whoever reads `cosmos.rails` there). With `MASS.on` off this changes nothing; with it on THE BLOCK would else be drawn out as the map is.
2. **The four states** once more on the joined code: `check-omega-one-hole.cjs` (off is main, cell for cell), `check-omega-holes-first.cjs`, `check-omega-one-hole-dark.cjs`, and THE BLOCK's own checks.
3. **`npm run verify` and the checks your files can affect.** Say which are red and whether main has the same. Nothing about this stands in `2/NOTES.md` yet.
4. The commit whose title begins **`HOLES READY`**, both switches off. If a step can't be done where you run, push what there is and say so in the title; don't wait in silence.
Then the second landing: `2/NOTES.md`, "The second landing", the cost at 46:00 first.

## 23:37Z, 25 December: THE SECOND LANDING, the new ending. Its order
**The first landing is out of your hands:** 386bbb633 was proved once more on GitHub's computers (your twelve checks and THE BLOCK's, types, lint, build: all green; `ending-dust` too) and is on its way to main, both switches off. **Change nothing about the holes any more.** If you find a fault in them, push it by itself with a title that says so, at once.
**A new branch, `claude/new-ending`, from 386bbb633.** Leave `claude/one-hole-2` as it is.

**1. No hunting for milliseconds.** Your 22 ms at 46:00 are your machine's. I ran `Temp/ending/split.cjs --sweep` at 386bbb633 on another (EPYC 9V74, 600 x 323), all sides by turns, middle / 95th:
| | Live | Drawn out, with the holes, no helper | With both helpers |
|---|---|---|---|
| 42:15 | 5.7 / 14.2 | 15.2 / 18.9 | 8.7 / 12.1 |
| 44:00 | 4.7 / 10.8 | 16.8 / 19.9 | 9.1 / 12.5 |
| 46:00 | 4.4 / 10.0 | 18.8 / 22.7 | 10.7 / 13.0 |
| 47:00 | 3.6 / 7.3 | 20.5 / 23.5 | 10.0 / 13.7 |
| 47:48 | 3.8 / 9.4 | 16.0 / 19.8 | 10.1 / 14.0 |
| 49:00 | 3.1 / 5.1 | 17.2 / 19.6 | 11.1 / 15.2 |
| 50:12 | 2.2 / 4.8 | 13.2 / 15.0 | 8.7 / 12.3 |

Within 14 / 18 at every one of them with both helpers. The owner's own machine decides, and only if it says no does somebody work on it. (Then begin with the stars of the rings, 3 to 4 ms, and the bending, 2 ms: `left.cjs` at 46:00 and 47:48.)
**2. What a middle doesn't show:** the new bar for this ending as well: six pairs by turns, live against new with both helpers, pictures over 35 ms, the worst of all; and the same with a helper that answers late every third time. A helper that is late may cost a dearer picture, never a wrong or an empty one.
**3. Look where nobody has looked:** the dark comes from the RIGHT in half of all universes (`massSide`), and every film so far has it on the left. Stills at 46:00, 47:48, 49:36 and 50:12 of three universes, at least one from the right, resting and whole. Mend what is wrong there and say what it was.
**4. The small hole beside the swelling** (foot of `NECK.png`), in motion: if one sees the dark take no notice of it, count its nearness from where the dark stands in that row. If one doesn't, leave it and say so.
**5. The film for the owner:** the whole view, 46:00 to 51:00 at real pace, in ONE run, today's ending left and the new one right, no words but TODAY and NEW. Beside it, for us, the same at rest.
**6.** Newest main joined, the four states, your checks, `npm run verify`; `left.cjs --less` looks for a line that is gone (`cells: 28,`): mend it or take it out. Last commit: **`ENDING READY`**, `MASS.on` off.
Push after each point, and say in the title which.

## 00:34Z, 26 December: one thing still for the HOLES, behind the ending's six points, as a small push of its own
No hurry, nothing of the ending waits for it; but the holes are not switched on before it is there. Your point 4 of the ending (99c375bee) is right, by the way: leave it so.
**The tiny rings take their turns by the visitor's own count of pictures** (`laidAgain` in `one-hole-map.ts`). That was my advice of 25 December, and it was wrong: two people whose pages have shown a different number of pictures, or run at another pace, see the same ring up to 0.07 seconds apart. **Everybody sees the same at the same moment**, so a turn goes by the moment of the universe.
**The law:** time is cut into steps of 0.1 seconds, and each ring's steps begin a third of one later than the last one's, by its number: `moment = (floor(t / 0.1 - third) + third) * 0.1`, `t` the seconds of the universe, `third = (one.id % 3) / 3`. A tiny ring is ALWAYS drawn as it is at its `moment`, all of it: its dots, their heat, its fading, and the place of its hole then. Whoever comes to it for the first time works it out for that `moment` too, not for now. What was kept is laid again only while the `moment` is the same and the view is EXACTLY the same; today's allowance (less than a cell, a hundredth of the scale) goes, for it lets what one did before be seen as well. The disc, which is one thing with its ring, goes by the same `moment`.
At 30 pictures a second a third of them still falls to each picture. At other paces it is spread less evenly: say what it costs at 60, 30 and 15.
**Its own claim:** three pages of the same moments: one from 31:00 at 30 pictures a second, one from 31:20 at 60, one from 31:40 at an uneven 13 to 40, one of them with a roll in and out on the way. At twenty common moments after that **the dots of all tiny rings are the same: 0 apart.** (Compare the rings' dots, not whole pictures: today's map itself still differs by what was drawn before, and another lane is mending that.) Break it once by the count of pictures and once by the old allowance.
Your claims AT REST and BY TURNS go by the count: change them to the law. The owner's film changes by single cells of the rings; it needn't be made again for that.
**Push it so that it can be taken by itself:** on `claude/new-ending`, one commit, only `one-hole-map.ts` (and `one-hole.ts` if need be) and the check, title beginning `HOLES: `.

## 00:37Z, 26 December: the other ways of seeing, from a second reader's look at 386bbb633 with both switches on
Other universes (457, 461, 470), whole and at rest, two and four panes, and `omega-laws` were looked at there and are right. Two finds.

### FIRST OF ALL (01:13Z, 26 December): join `claude/ending-on-holes`, before you write 7, 8 or 9
Another hand has made the ending cheaper meanwhile, on the same ground: `claude/ending-on-holes`, 769307f6e. It holds your 99c375bee and is simply further on, so your branch only moves forward to it, without a clash (`git merge --ff-only`; if you have pushed since, an ordinary merge).
**What it changes:** the band before the edge has a file of its own, `mass-band.ts` (some 300 lines out of `mass-draw.ts`), and the rings' helper works it out beforehand. By its own count 2 to 2.5 ms less at 47:48, 49:00 and 50:12.
**The picture is the same,** counted by me without helpers: seven moments (42:15, 44:00, 46:00, 47:00, 47:48, 49:00, 50:12), resting and whole, 600 x 323, in four universes, two with the dark from the left (456, 457) and two from the right (458, 459): 56 pictures, not one cell apart from yours. With both switches off another ten, the same. With the helpers running I have not compared: its own checks (`check-omega-ending-rings.cjs`, `check-omega-drawing-out-look.cjs`) do, so run them once after the join.
**From then on `mass-draw.ts`, `mass-band.ts` and the helpers are yours alone.** WEIGHT's own chart (7) needs the edge's line but not the band; the band's inks for HEAT and GASES (8) now belong into `mass-band.ts`, and the helper must not keep inks of another view.
For your point 3, the dark from the right: universes 458, 459, 460, 462, 463 have it there; 456, 457, 461, 464 to 467 have it on the left.

**Its maker's rules for the new files** (nobody else writes in them any more):
1. `mass-band.ts` has three steps: `gatherBand` (who stands in it), `planBand` (how each looks, but for its own ink), `layBand` (lays it). The page and the rings' helper use the same lines, so a change of its look goes into `planBand` or `layBand`, and both have it. Your `straysOf` is in there.
2. A file the helper loads must never lead to one that starts a worker: `mass-band.ts` may not import `mass-draw.ts`.
3. **`planBand` runs ahead of the picture, in the helper: it may use only what follows from the cycle and the moment.** What only the page knows (the pointer, the palette, a way of seeing such as WEIGHT or HEAT) belongs into `layBand`, or into the helper's key (`ringsAhead` in `mass-draw.ts`). For 8 that means: inks in `layBand`. For 7: in WEIGHT don't ask the helpers at all.
4. The page makes the band itself where the helper's is beside the moment by over a tenth of a step, or where a galaxy in it is drawn off its own place.
After any change there: `node Temp/check-omega-ending-rings.cjs` (with `--plants bandwhen,bandaside,anylook`), `node Temp/ending/same.cjs <folder with the other app/lib> --part 0..3` where the picture is meant to stay, `node Temp/ending/split.cjs --threads` for the times and `--cold` as a visitor meets it.
**A weak place, not explained yet:** cold, for some 30 pictures until both helpers have answered, a picture takes 26 to 29 ms at GitHub, one in twenty 53 to 70. That is somebody opening the page in the middle of the ending. The cause and what to try: point 10, at the foot.

### 7 of the ending, a MUST, before `ENDING READY`: WEIGHT is wrong in it
WEIGHT is a map of what weighs, not of light. Today a hole is the top of its scale, a pale disc. In the new ending a hole is black with coloured rings, as if it weighed nothing: `massPane` in `sim.ts` draws the whole picture of LIGHT and then only puts it on the scale (`weighLight`), and black has no light. The same would be true of the great dark itself, the heaviest thing there is.
**So in WEIGHT the ending draws its own chart and none of the light:** no rings, no bent light, no gold and no red (they weigh next to nothing), no `weighLight` over it.
- **The great dark:** all of it, up to the edge as it stands in each row (`layLine`, swellings and necks with it), at the TOP of the scale. Before it a halo of its pull, falling off evenly outward and reaching the farther the more it has taken (`massIn(shellAt(t))`), so that one sees it grow heavier and not only wider.
- **The holes:** each a disc at the top of the scale, as `putMass(..., hole = true)` draws them today, at the places and sizes the ending has them. One that flows into the dark flows into it here too: same tone, so no seam.
- **The galaxies and the web:** small round weights as today, at their drawn-out places. Where the threads are pressed together it is thicker, and that shows by itself. If today's sheet (`weighWeb`) can't be laid drawn out at a fair price, leave the sheet out and lay each galaxy and grain of dust as its small weight; say which you did.
- **From one to the other:** at the turn (36:00) today's chart passes into this one without a jump, and at the end into what WEIGHT shows of the black today.
**Its claim:** in WEIGHT at 46:00, 49:00 and 50:12, resting and whole, dark from the left and from the right: the mean tone of the dark is not under that of anything else in the picture, every hole is brighter than what lies round it, and no cell has a colour that is not on WEIGHT's scale. Break it by today's way.

### 8, smaller: HEAT and GASES say what they say of everything
The rings keep their orange, and the ending's dust its blue, where all else has that view's colours. Each view reads the one thing we know of a ring's star, its heat (0 to 1), in its own way:
- **HEAT:** by the view's own run (`eyeOf('heat', palette).scale`, `along`), cool to hot. The band before the dark goes the same way: as it reddens it gets cooler and then falls out of the view altogether; its last blue points are not seen there.
- **GASES:** three gases for three heats: sulphur's red for the cool, hydrogen's gold, oxygen's teal for the hottest, passing over from one to the next. The ending's dust in the dyes `darkmatter.ts` gives the map's dust in this view (`GAS_DYES`), in HEAT likewise (`HEAT_DYES`).
That is another table of 65 inks for each view and no more work for a picture. What is kept from picture to picture (the tiny rings, the inks) must be made anew when the view changes. If it turns out dear after all, say so and leave it.
**The rings' half of 8 is a matter of the holes on today's map as well:** push it as a commit of its own, title beginning `HOLES: `, apart from the ending's dust and band. NATURAL and off stay as they are, cell for cell.

### 9 of the ending, a MUST (00:42Z, 26 December): PARALLEL's other panes
`renderCyclical` in `sim.ts` sets `SHEET.flat` once, by the first pane, and every pane is drawn with it. PARALLEL's panes stand at different moments of the cycle, so while the first is in the new ending the others are drawn as if they didn't go round either (and the other way about).
**Seen**, at 386bbb633 with both switches on, four panes, 480 x 270, each pane 32,400 cells, the picture as it is against the same with the sheet set for each pane:
| The first pane at | The second shows | Cells apart in the second |
|---|---|---|
| 42:12 | 57:12 | 429 |
| 43:00 | 58:00 | 1,259 |
| 44:12 | 59:12 | **4,603** |
| 44:36 | 59:36 | 1,096 |
| 48:36 | 3:36 of the next | 391 |

That is the small universe of the crunch and the opening, which is seen many times over: its neighbours are missing. At other moments nothing shows, because PARALLEL looks from the resting camera: two panes at 47:00 and 30:00 are the same to the last cell, so that pair proves nothing.
**The mend:** in the loop over the panes, before the pane's view is asked for (`viewAt` reads the sheet too): `SHEET.flat = pane.rails.flat === true;`, and after the loop back to the first one's. With `MASS.on` off nothing changes.
**Its claim:** four panes with the first at 42:12, 43:00, 44:12 and 48:36: every pane is the same as that pane with the sheet set for it before anything of it is asked, 0 cells apart. Break it by today's line: it must fail at 44:12.

### 10 of the ending (01:18Z, 26 December): the first pictures for somebody who opens the page in the middle of it
The weak place is measured (`Temp/ending/cold-why.cjs` on `claude/ending-on-holes`; one run on one of GitHub's computers, EPYC 9V74, 600 x 323). Until the rings' helper has made its own cycle, the page does its work itself, with code that isn't warm yet: `drawHoles` 18 ms of a picture of 31, against 4 of 11 later. Both helpers are there from the 23rd or 24th picture.
| Of the first 60 after the first picture | over 35 ms, the worst: live | the holes, no helpers | both helpers |
|---|---|---|---|
| opened at 43:00 | 0, 23 | 1, 41 | 2, 71 |
| opened at 46:00 | 0, 13 | 1, 56 | 3, 99 |

All of them are among the first four pictures. A page that comes to 42:00 by itself doesn't meet it (0 over 35, worst 18). The very first picture takes 1.0 to 1.2 seconds with today's ending too: not ours.
**To be tried:** ask the rings' helper once already IN the first picture (today only from the second on, when the step is known), and throw that answer away. It then makes its cycle during that long first picture, and should be there within a few pictures instead of 23. The same when another universe is gone to in the middle of the ending. Measure with `cold-why.cjs` before and after, six openings each way; write down what it brings, even if it is nothing.
**Not to be done:** fewer dots a ring until the helper has answered. Somebody who has just come would see another picture than everybody else at the same moment.
**Enough is:** the helpers there within ten pictures, and at most two pictures over 35 ms after the first. If the first two or three stay dear, say so and leave it.

## 01:28Z, 26 December: d41c65327 looked at in full size. Points 2, 3, 4 and 5 are done
**The film for the owner is right** and goes on. Counted picture by picture: the dark stands at 32 in 100 of the picture at 47:58 and at 44 at 50:29, grows evenly and never steps back; the whole light never changes by more than 3 in 100 from one picture to the next. It is made again only if a point still open changes a picture in the usual way of seeing.
**From the right** it is as good as from the left, in both views. That a check of its own had a side is well found.
**Your times:** yes, your machine is some 2.3 times slower than the one I measured on. A late helper costs time and never a wrong picture: that is what was wanted. Leave both.
**Left, in this order:** join `claude/ending-on-holes` ("FIRST OF ALL"); the tiny rings by the moment (its own commit, `HOLES: `), for the holes wait for it; 7 WEIGHT; 9 PARALLEL's panes; 10 the first pictures; 8 HEAT and GASES; then 6, and `ENDING READY`.

## 01:43Z, 26 December: point 10 is weightier than it said, a MUST. The way INTO the ending, at 36:00
**A correction:** the ending begins at 36:00 (`WIDTH.turn`), and the page of the table in point 10 had been started at 40:30, inside it already. Measured again from 34:00 on (one run, EPYC 9V74, 600 x 323), the 60 pictures round 36:00:
| | over 35 ms | the worst |
|---|---|---|
| live | 0 | 24 |
| the holes, no helpers | 3 | 81 |
| both helpers | **12** | **121** |

So everybody who is watching meets it, once a cycle. And for the seconds after it the middle stays at 18 to 20 ms with both helpers (live 7): by the code because `comesOver` draws TWO whole pictures for 0.7 of a minute. Nobody has timed 36:00 to 43:00 yet; the table of the second landing begins at 42:15. (`node Temp/ending/cold-why.cjs --moments 43` on `claude/ending-on-holes`: cases map, into, into+1s, into+2s.)

**10a. Be ready before it comes.** One knows beforehand that 36:00 is coming. At 35:00 (ten seconds before, at a cycle of 10 minutes) start both helpers, let them make their cycle and ask them for the first moments after 36:00; and practise the ending's own code in quiet pictures till then, a little each, into a picture nobody sees. What point 10 says of opening the page in the middle stays, as the smaller half.

**10b. One picture, not two.** I laid the old and the new picture of the same moment beside one another. In the opening view at 36:00, 129,600 cells: 1,538 clearly apart, and by the look of it that is the dust. Galaxies, holes and rings stand at the very same places, as the law has it. So draw them ONCE, the new way, from the first picture on; and let only the DUST pass over, the old haze going out cell by cell as now and the new grains coming in one by one by their luck, over the same 0.7 of a minute. No second set of rings, no second bending.
Check that nothing but dust differs at 36:00 before you build on it: say what else you find.

**10c. Time it:** 35:00 to 43:00 like the rest, six pairs, middle, 95th, over 35 ms, the worst; the 60 pictures round 36:00 apart. **Enough is:** round 36:00 no more pictures over 35 ms than two, and from 36:00 to 36:42 no dearer than at 37:00.

**Not yet for you:** one zoom step in from the opening view the web is a woven fabric before 36:00 and loose dust after it. That is a fault of the design, not of your work; it is being tried on a bench and comes here as point 11.
Order: this comes right after the join and the tiny rings, before 7.

### 11 of the ending (01:46Z, 26 December), before `ENDING READY`: near by, the web keeps its THREADS
One zoom step in from the opening view (0.30 of the map) the web is a woven fabric until 36:00; from then on the ending draws its dust as loose grains, and the threads are gone. That was missing in the design. `WEAVE.png`: left as it is, right as wanted; 36:00, 44:00, 46:00, 47:48. The threads stay what they were, are drawn long with everything else, run unbroken into the band, and redden there.
**How the bench does it:** the fabric is not made anew. It is the LIVE map's own (`drawUnseen`), laid as ever on the map as it stands before it is drawn out (the true rails, `goingRound`), and then READ through the law. For each cell of the picture: its column gives `r` and so `X`, by the table of `fallen` turned round; its row gives `Y = (y - down) / s * X / r`; the place on the map is `X - slide(Y) - far + 0.5` along and `Y` across, both folded into the map; its ink is what the live fabric has there. Where the picture is narrower than the map (`X / r` rows on one), the brightest of them. Reddening and thinning in the band as the grains have them now (`tonesOf`, `through`).
At 36:00 the law changes no place, so there is nothing to pass over: **the changeover of 10b falls away in this view.**
**Not in the wide views.** In the opening and the whole view the loose grains are finer and stay as they are; there the fabric gives solid blue patches (tried). So it goes by the zoom: all grains in the opening view, all threads at one step in, and between them grain by grain, as one rolls.
**What is still to be found:**
- The live fabric fades towards ITS ending, by `f`. Hold its strength as it is at 36:00. But where matter really has become little (47:48 and after) it must not just go dim: there the threads FRAY into their loose grains, more and more of them grains as they thin; by 49:30 all grains, as now.
- At 44:00 one thread ends in a level cut at the left (`WEAVE.png`, second row). I think it is where a hole has swallowed its own part of the map; fray it as you frayed the band.
- **The cost:** my reading took 4 to 30 ms, in plain code that works out every cell by itself. The columns' `X` can be had once a picture, and the rows are then straight sums: it should come to 1 to 2 ms. The fabric itself only for the part of the map that is seen, in slices as the live map does; it changes slowly, and what moves is only the reading.
- From the right as well (tried at 458: right).
**Its claims:** at 36:00, one step in, the fabric before and after is the same but for cells the galaxies' light changes; a thread followed from 42:00 to 47:30 never breaks; in the opening view nothing changes against today's branch. Films of ten seconds: one step in, 35:30 to 36:30, and 46:30 to 47:30.
Order: after 7 and 9.

#### To 11 (01:50Z, 26 December): a law on PLACES, not a fabric of the ending's own
Today's web will be replaced: `claude/the-web`, one cloth from the whole down to a single galaxy, comes to main switched off. If the ending drew TODAY's fabric only, there would be a break at 36:00 again on the day the new one goes on. So the drawing-out is one law with two ways to ask it, in `drawing-out.ts`, pure, with nothing in it of how a web looks:
- **`outOf(place, t)`**: where a place of the map is carried, or that it is taken: `along` and one share for every way ACROSS (`drawnOut` says it already; a sheet has one way across, a room two, `y` and `z` alike).
- **`backOf(cell, t)`**: which place of the map stands at a cell of the picture, or that none does. This is the table of `fallen` turned round, as in 11.
Today's fabric is a picture, so it is read with `backOf`. The new web is a cloud of points, each with a place of its own: each goes through `outOf` before it is looked at, and nothing is read back.
**Claim:** `outOf(backOf(cell))` is that cell, to a hundredth of a cell, at twenty moments, from both sides; and the law's file imports nothing that draws.
**Done and right by my count, 1438e90b0:** the join (28 pictures the same) and point 9, PARALLEL's panes (at 43:00, 44:12 and 48:36 as with my own mend). And to the last point of the list: the look in a real browser is also taken with the window put away for a minute and brought back.

#### To 10b (01:55Z, 26 December): one picture instead of two is enough, measured
By turns on one computer (Xeon 6975P-C, 600 x 323, both helpers in time; `node Temp/ending/coming.cjs <word>` on `claude/ending-on-holes`), middle / 95th in ms:
| | as it is, two pictures | without the changeover |
|---|---|---|
| 36:08 to 36:10 | 15.3 / 26.3 | 8.3 / 9.7 |
| 36:20 | 14.6 / 16.9 | 8.9 / 10.5 |
| 36:33 | 14.3 / 21.9 | 9.2 / 11.1 |
| 37:09, when it is over | 8.7 / 15.8 | 8.8 / 10.4 |

So the changeover is the whole difference, and most of the slow pictures. Where only the dust passes over, the old dust is still drawn for those 0.7 of a minute: something between the columns, nearer the right one; measure it. The jolt AT 36:00, before the helpers answer, isn't in this table: that is 10a, and both are needed.

### 12 of the ending: memory (02:08Z, 26 December), a MUST before ENDING READY
Measured once, both switches on, 28:00 to 58:00: +71 MB where 20 are allowed, all of it picture buffers: 80, 86, 109, 139, 149 MB at 34, 40, 46, 52 and 58 minutes. With both off it falls to 45. Which list it is, is being measured now, and comes here with its number; mend nothing by guess. Three that are looked at:
- `FELL` (`one-hole-map.ts`): a list for every hole of every body; drawn out, each copy of the map and every union has bodies of its own. Where a galaxy fell from stands once for all in `meals.from`.
- `WAYS_KEPT` (`one-hole.ts`): up to 4 million cells.
- What the rings' helper sends is new arrays every picture. Sent back and used again, as the dust's lists are, they don't pile up.
**Claim:** from 28:00 to 58:00 no more than 20 MB more, after a clearing as well as before one, both switches on; and seen red with one list kept for ever.

### Done and right (02:37Z, 26 December)
The tiny rings (ac70ac990) and HEAT and GASES for the rings (711b6a49f, the first half of point 8): read whole, proved on main alone (15 of 15, off is main cell for cell), looked at at rest and near by. They go to main with point 9 as 1a4cdcfe8. **Join main before your next push** once they are there, and take main's side in `mass-draw.ts` only where it is the same line. Next: 36:00 (10a to 10c), then 7.
**To the last point of the list, the real browser:** note the page's memory there too, at 28:00, 36:00, 46:00 and 58:00, both switches on beside both off. All that is measured so far (12) was measured in node, which doesn't see what a browser keeps for the picture.
**To 12, memory (02:40Z, 26 December):** it doesn't come back in the next universe either. 28:00 to 82:00, both switches on beside off, picture buffers: +94 MB at 52:00 and 58:00, +114 from 64:00 to 82:00 (the next one's 22:00); the heap only +3.5. The bar is +20, and nothing more with a second ending. The two helpers are looked at first: each has the engine and a whole cycle of its own, and should be gone 20 seconds after its last question. The number comes here.
**One more claim:** after an ending and 30 seconds of the next universe both workers are gone and nothing of the old cycle is held (`LAST`, `INKS.of`, `RINGS.of`, what the helpers keep); seen red with one of them left standing.

### 13 (HOLES, before anything else; 02:41Z, 26 December): the store of bent ways never lets go
`waysOf` in `one-hole.ts`: past its limit a new entry goes in with `used: 0`, so it is the first in the list of those unused for longest, and the loop stops at `one === kept` before it has thrown anything out. From then on every new size is kept for ever, over cycles too. **It concerns the holes by themselves:** zooming past holes, one passes up to 458 sizes at 600 x 323 (109 MB) and 504 at 960 x 540 (298 MB), and as many again for a hole that thins out. The holes' switch waits for this.
- A new entry is used NOW (`used: WAYS_KEPT.turn`); the one just asked for is never thrown out, the others go oldest first till there is room.
- The limit is 16 MB of the 20 allowed: half of it, if no more tables are made anew at rest and in a slow zoom over two holes; say what you find.
- **Claim:** a slow zoom from the whole map to one hole and out again, then to a second one: never more than the limit is kept, and at rest no table is made twice; seen red with `used: 0`.
Its own commit, its title begins with `HOLES: `. The rest of the ending's memory (12) is still being measured: wait for that.

### 7 and 8 are DONE and right (02:50Z, 26 December; 3228e4de9)
Looked at in full size at 45:55, 47:48, 49:00 and 50:12, the dark from the left (456) and from the right (458), and your check run: green, 7 plants red. WEIGHT is a chart one can read: the dark and the holes at the top, the slope before the edge, the dust faint, none of the light. HEAT and GASES keep the ending's look in their own colours. Nothing to change.
**To 13 (02:52Z): the limit stays at 4 million, that is counted already.** Six slow zooms past three holes, in and out twice, 600 x 323, one computer: never letting go 308 tables made, 34 MB; the one line at 4 million 1,937 made (1,629 of them again), 16 MB, the slowest twentieth of whole pictures 0.9 to 1.4 ms dearer, the worst no dearer; at 2 million 2,268 made and dearer still. A table only for a size asked for a second time is no better. So: the one line, nothing else, and the claim.

### 14 (HOLES, right after 13; 02:53Z, 26 December): a tiny ring ticks; let each cell go over at its own moment
Counted at 60 pictures a second, the biggest tiny ring of the resting map (456, 30:00 and 33:00), light changed from one picture to the next:
| | stands still in | on average | at the most |
|---|---|---|---|
| worked out for every picture | 0 of 59 | 21 to 25 of 100 | 34 to 67 |
| as it is, a step of 0.1 s | 49 of 59 | 10 | 64 to 66 |
| **a step of 0.1 s, each cell at its own moment** | **0 of 59** | **11** | **25 to 61** |

(The 61 and 67 are the one moment the map spreads by a step: everything moves by a cell there.) So today it stands for five pictures and then two thirds of it change at one stroke, ten times a second.
- Keep of each tiny ring TWO steps, this one and the next (the next one's becomes this one's: no more work than now). `u`: how far into the step the universe is, 0 to 1.
- Each cell of the ring has a luck of its own, by where it lies from the hole's middle and by the hole's id. Below `u` it shows the next step, otherwise this one: a dot of the one list or of the other, never a mix. **No fading** (tried: it blurs), no finer steps (0.05 s still stands in 39 of 59).
- The same for everybody: `u` and the luck come from the universe's moment and the hole alone.
- In a picture in which the view has changed, this step alone will do: nothing is drawn twice while one zooms.
**Claims:** EVERYBODY as it is; at rest no ring stands still for two pictures at 60 a second, and none changes more than 40 of 100 of its light in one, but where the map spreads; the cost at rest no more than 0.3 ms over today's. Seen red with one luck for the whole ring.

**To 12, memory (03:04Z, 26 December), measured over three cycles:** it doesn't pile up; a second ending adds nothing. But one whole old universe stays held in the next one, with 41 MB of its web: +101 MB at 64:00 and about as much on to 208:00, both switches on beside off. The helpers have no part in it. The holes ALONE do the same for a while at the beginning of the next cycle (+26 at 64:00, +32 at 190:00, else +2 to +8), so this too comes before the holes' switch. Who holds it is being looked for: `NOW`, `ASIDE`, `LAST`, `INKS` in `one-hole-map.ts`, `RINGS` in `mass-draw.ts`. **Letting the web's lists go in `drawUnseen` does nothing (tried): not that.**
**To 13, for the ENDING only:** with the one line, 3,118 tables of bent ways are made in half a cycle there instead of 421: 16 MB is too little for the ending. That is no reason to wait with 13; it belongs to 12: a table without its corners outside the circle and its outermost ring, where a way is a cell or none, is a fifth to a third smaller. To be counted before ENDING READY.

#### To 10a (03:15Z, 26 December): what the jolt AT 36:00 is, and its cure: PRACTISE THE ENDING BEFOREHAND
Measured by turns, four pairs, the 60 pictures round 36:00, 600 x 323, one computer (Xeon 6975P-C; `node Temp/ending/thrown.cjs rounds=4 practise=4` on `claude/ending-on-holes`):
| | pictures over 35 ms | the worst, ms | one in twenty, ms |
|---|---|---|---|
| no helpers, as it is | 3, 3, 2, 3 | 71, 71, 69, 70 | 33 to 37 |
| no helpers, practised | 0, 0, 0, 0 | 32, 32, 31, 34 | 22 to 23 |
| both helpers, as it is | 2, 4, 3, 2 | 85, 99, 81, 87 | 32 to 38 |
| both helpers, practised | 1, 0, 1, 1 | 49, 29, 39, 40 | 28 to 30 |

**Why:** in the ending's first picture 100 to 150 pieces of the browser's quick code are thrown away, because objects get another shape there, or a field is written for the first time. Practised, that has happened before.
**How:**
- Pictures of the ending on a sky of its own, shown to nobody: the real code with the real shapes, the changeover (36:21) and the ending proper (43:00).
- **Never several whole ones at once: the practice costs as much as the jolt.** Spread over quiet pictures well before 36:00, small ones first, as `practise` in `starfieldplus/gas/ahead.ts` does it (on `claude/gas-air`, 22d80cbfd). How small they may be and still work isn't known: count it.
- The sky it practises on is a whole cycle more: let go of it as soon as it's done (12). And nothing of what is seen may change by it: not a cell, no store, no "last one" that remembers it.
- It also starts the helpers and asks them once, so they are ready at 36:00. Who opens the page between 36:00 and the end gets no practice before his first picture: that is point 10.
**It doesn't touch the middle:** 15 to 17 ms there are the two pictures of the changeover (10b), still to do.
**Claim:** the 60 pictures round 36:00 in a page that has run for two minutes: none over 35 ms that isn't there with the switches off; no practice picture costs more than 3 ms at once; the pictures from 35:00 to 36:00 are the same cell for cell with and without practice. Seen red without it.

## 03:28Z, 26 December: d8ea1cc22, the way into the ending, read whole
**This is right, and well thought out:** everything stands where it stood, only the dust passes over; the helpers are woken, the code practised in the quiet pictures before. My look at it and the timing follow; go on meanwhile. Three things from the reading:
1. **`HAZE.left` counts pictures.** The old haze is laid anew at every third picture of a page, so two visitors at 30 and at 60 a second see another haze at the same moment. Let it go by the universe's moment: steps of a twentieth of a second, as the tiny rings' `momentIn` has them, and the haze AS IT IS at the step's beginning.
2. **`PRACTICE.of` (with its rails), `HAZE.of` and `RINGS.woken` remember a cycle** beyond the picture that needed them. That holds the whole old universe in the next one (next point). `PRACTICE` can go as soon as 36:00 is there, `HAZE` when the dust has come; `woken` needs the cycle's number, not the cycle.
3. How much a practice picture costs (every twentieth, 12 seconds long) please say in your notes: the claim is no more than 3 ms at once.

### To 12: who holds the old universe, PROVED by a snapshot of the engine's memory
Four places, and each holds all of it by itself, so all have to go: `INKS.of` and `ASIDE.cycle` in `one-hole-map.ts`, `hole` and `given` in `one-hole-fast.ts` (these are ordered from the other lane, `claude/holes-rest`; don't touch them), and **`RINGS.of` in `mass-draw.ts`: yours**, with the three under 2. Compare by a `WeakRef`, or hang it on the cycle by a `WeakMap`.
**The proof:** `node --expose-gc --max-old-space-size=6000 Temp/ending/who-holds.cjs one` (from `claude/ending-on-holes`, 82a11ef31), after joining the other lane's commit: "NOBODY, the old universe is gone". The helpers' threads work with the same files, so it serves them too.
The tables of bent ways go altogether (the other lane builds the bend without a store): nothing to do for you there.

### To 12 (03:41Z): a second ending, measured on both sides
On 769307f6e, no helpers, on beside off, after a clearing: +81 MB at 58:00 and +83 at 118:00, +101 at 64:00 and +107 at 124:00, +102 at 88:00 and +108 at 148:00. So the second ending adds 2 to 7 MB; what weighs is the first (the tables, the web, the old universe). Another ride at a page's own beat shows some 70 MB more from 112:00 on; why is still being looked for.
**Before `ENDING READY`, once all your mends and the other lane's are in, fly it again:** `node --expose-gc Temp/ending/memory.cjs one clear cycles=2 each=6`, and the same with `off` (from `claude/ending-on-holes`). No more than +20 anywhere, and no growth from one ending to the next.

### 14 of the ending (03:47Z), small: a helper that gave up twice never comes back
In `mass-dust-helper.ts` and `mass-rings-helper.ts` `failed` goes up in `lost()` and nothing but the checks' own `endDust` / `endRings` sets it back. Each helper is ended after an ending and started anew for the next, so a page left open starts one every cycle; two slow starts in all its life, and it stays off until the page is loaded again. From then on every ending costs what it does without helpers.
- In `heard()`, after a good answer: `failed = 0`. Not where it is set to 2 on purpose, when a cycle can't be made.
- **Claim:** lost, heard, lost, heard, lost: it is asked again; lost twice without an answer between: it isn't. Red without the line.
The helpers' own memory is all right: some 24 and 11 MB while they work, and both end by themselves.
**And the table over two endings above (the second adds 2 to 7 MB) isn't settled yet:** a ride by the machine's own clock shows more. Build nothing on that figure.

### c8b568287 (03:48Z): read, right
The four places of yours, the practice and the web's unused threads: good, and the threads were the missing third of it. Two things for the join with `claude/holes-rest` (it goes to main soon as one number):
- That lane has the same function in `one-hole-fast.ts`, called `done()`, and calls it after every ring; it also empties `INKS` and `ASIDE`. **Take its side in `one-hole-fast.ts` and `one-hole-map.ts` whole;** `forgetHole` goes, and `letGoOfOld` needs it no more.
- `dropThreads`: say in your notes whether two of PARALLEL's panes can share a cycle, one before 36:00 and one after: then the one would throw away in every picture what the other makes. If they can't, one line is enough.
Still open from the last reading: the haze by the universe's moment (1), and what a practice picture costs (3).

## 03:49Z: 10a to 10c, THE WAY INTO THE ENDING: looked at, counted, timed: RIGHT (d8ea1cc22)
- **Looked at** at 35:59, 36:00, 36:18 and 36:51, at rest (456, 458), whole, and one step in: nothing jumps at 36:00, every galaxy and ring stands where it stood, the haze goes over cell by cell.
- **Counted**, 660 pictures each: of 100 cells 1.4 to 1.7 are another in the first picture after 36:00, 1.6 to 2.1 in the ordinary ones after it; the most in one picture 4.0 (36:05.7). The light goes from 43 to 53 in seven seconds, evenly.
- **Timed**, four rounds, 600 x 323, today's -> yours, middle / one in twenty / worst: 35:00 to 35:57 4.8 / 10.5 / 25 -> 5.6 / 12.9 / 28; round 36:00 4.8 / 14.7 / 19 -> 7.0 / 15.3 / 38 (2 of 240 over 35, before 12 of 60); to 36:42 4.6 / 9.3 / 13 -> 7.7 / 14.8 / 29. Within 14 / 18 there; the owner's machine has the last word.
- Your checks and mine: green, 10 plants red in `ending-ways`.

**What is left of it shows one step in: 11, THE THREADS.** Because everything else now stands still, one sees nothing but them going: at 36:00 a woven web, at 36:51 loose grains in its place. So 11 is next, and it is a MUST now, before the haze by the moment and 14. The rule and the law stand above (11, with "a law on PLACES"); `dropThreads` (c8b568287) then waits until the last picture that reads the live fabric: near by to the end of the web's light, in the wide views when the dust has come.

### To 12, a correction (04:00Z): the table over two endings is WITHDRAWN
It was flown in the view of the whole universe, not in the one the page opens with. In the opening view a second ending adds a good 60 MB more (769307f6e: 225 MB at 112:00, 245 at 130:00), nearly all of it tables of bent ways, some forty new large ones each time. They go altogether with the other lane's bend without a store. So nothing changes in what you have to do. But:
- **The bar isn't met until it is measured in the OPENING VIEW**, as a page shows it, no `action('survey')` before it: memory over two endings, and the times round 36:00. If a bench of yours calls that action, fly both views.
- The names of who holds the old universe stand, and so does the practising: its figures are being flown again in the opening view.

### 36:00 in the WHOLE view (04:11Z): right as well
My word above that I had looked at "whole" was wrong: those stills were the opening view again. Now truly drawn with `action('survey')` (456 and 458, c8b568287): in the first picture after 36:00 3.3 to 3.4 of 100 cells are another, 2.1 to 2.3 in those after it; nothing jumps, what the map shows of itself round its borders goes over cell by cell.

### The times of the ending in the OPENING VIEW (04:17Z; ac70ac990, so before your last three mends; both helpers, one computer)
The middle is as in WHOLE. **One in twenty is dearer than there at every moment: 17.0 to 18.0 ms, at 47:00 20.8** (WHOLE 10.4 to 15.6, 18.7), where the limit is 18. That is the number to watch now. My guess are the tables of bent ways, larger and more often anew in this view; they go with the other lane's bend. So: once `claude/holes-rest` is on main and joined, time 42:15, 45:00, 47:00, 48:30 and 50:12 again, opening view, and put middle and one in twenty into your notes.

### 2fa5f0899 (04:19Z): read, right
The practice in thirds, the haze's threads held as at the turn (25 ms saved, and it says something true: they live on no more), and who opens in the middle has both helpers from picture 8 to 15 instead of 29 to 39: so point 10 is as good as done. The haze still counts pictures (`HAZE.left`): with its threads held still that only shows where a galaxy has just moved, so it is small now; do it when you pass by there.
**Next, and the last MUST of the picture: 11, the threads near by.**

### One in twenty in the opening view (04:27Z): it is NOT the tables, my guess was wrong. Do nothing about it yet
Timed inside each picture (240 at five moments): most of the slowest have no table in them, and no clearing of memory. **Today's page has them too** in this view (one in twenty 9.4 to 14.0), and at every moment they are the same pictures by their number since the page was opened (17, 21, 59, 71, 77, 85, 225). So they most likely are today's own opening, prepared piece by piece in its first seconds, and not the ending. It is being measured with a page that has been open for half a minute. For your own times: let the page run 30 seconds before you count.

### HOW TIMES ARE TAKEN FROM NOW ON (04:28Z): the real stopwatch, the opening view, a page that has been open for a while
`Temp/THE-VIEW/load.cjs` gives the engine a pretend stopwatch that goes on by a quarter of a millisecond each time it is ASKED. For pictures that is right (the same work in the same picture). For TIMES it is wrong: what the page makes ahead is held to its few ms by that watch, so with it the slow pictures come out dearer than they are, on both sides. All our timing benches had it, mine too.
- **What stands:** the middles by turns, as differences. **What counts for nothing:** one in twenty, the longest, and how many over 35 ms, on either side.
- **In a bench that times**, after `engine()`: `const S = own.lib('cyclical/sim.ts').CYCLICAL_CLOCK; S.perf = () => performance.now(); own.lib('starfieldplus/grand.ts').CARE.now = S.perf; own.lib('cyclical/aim-path.ts').AIM_CLOCK.now = S.perf;` In checks that compare pictures leave it as it is.
- **The opening view** (no `action('survey')`), and 30 seconds of pictures before the first that counts; the first seconds after opening are a row of their own.
- Main beside it by turns, on one computer, always.
For you: `way-in.cjs` and `split.cjs` that way, and all times for `ENDING READY` anew: 35:00 to 36:50, 42:15, 45:00, 47:00, 48:30, 50:12, and who opens mid-ending. My "2 of 240 over 35 ms" round 36:00 was by the pretend watch, like the 12 of 60 before it: that it is much better stands, the numbers themselves don't. The threads (11) come first all the same.

### One in twenty in the opening view (04:46Z): most of it is the page's own first seconds; 47:00 is the ending's
In its first seconds the page makes galaxies ready and practises the dive (`lookAhead` in `dive.ts`), today's page just the same: that is most of the slow pictures of a page just opened. Measured with the machine's own stopwatch, c8b568287, both helpers, opening view, on one of the fleet's slower computers, middle / one in twenty, ms:
| | 43:00 | 45:00 | 47:00 | 49:00 | 50:12 |
|---|---|---|---|---|---|
| just opened | 14.2 / 18.6 | 14.5 / 21.3 | 15.5 / 26.3 | 12.7 / 19.8 | 9.0 / 15.4 |
| open for 30 seconds | 13.3 / 16.8 | 14.6 / 16.8 | **15.3 / 20.3** | 10.8 / 18.1 | 8.8 / 11.5 |

47:00 is over 14 / 18 there for everybody, and that is the ending's own: `drawHoles` 10.6 ms in the slow pictures against 6.3, `gatherBand` 2.3 against 1.1, some without the helper's rings. **Mend nothing yet:** the other lane takes the tables, much of the bend and the rings nobody sees out of `drawHoles`. When the two are joined, 47:00 is measured first.

### To 14, weightier than I thought: the helper that gave up twice
In all nine rides of 30 seconds the dust's helper was gone for good at 43:00, 45:00 and 47:00. A bench's thread starts slowly, a page's is ready sooner; but when it happens it is for the rest of the visit. So, besides `failed = 0` after a good answer: **count its patience in SECONDS, not in pictures** (240 pictures are 4 seconds at 60 a second and 2 at 120): 6 seconds, by the page's own watch. Claim as above, and at 120 pictures a second as well. Please do it before `ENDING READY`.

### 9d07047df and da9ec7fb7 (04:46Z): read, right
The haze by the universe's time, the helper that works again counts as new, the benches by the real stopwatch. Of 14 only the patience in seconds is left (above). My verdict on the threads comes as soon as they are drawn.

## 04:53Z: 11, THE THREADS NEAR BY: looked at, RIGHT, and beautiful (d60b9df93)
Drawn from 35:59 to 49:31 with the dark from the left (456) and from the right (458), one step in, half a step and a step and a half: the woven web stays woven, is drawn out long with everything else, bows round a hole, runs into the gold and the red, and frays from 47:18 on. In the half step grains and threads share the picture as they should. That a thread ends as if cut is today's web's own (your `thread-end-today.png`): not yours. **With that the last MUST of the picture is done.**
Two things, small, and one red check:
1. **At 36:00 1.5 to 1.7 of 100 cells change in one picture near by, where 0.1 do in the ones before and after** (your claim: 1.14, and 0.08 without threads). `layWoven` lays the threads into every cell at once; let a cell keep the old haze until its turn (`at >= come`), and only then have its thread or its grain. Under 0.5 then.
2. **The frays round the holes are counted every 30 PICTURES** (`counted`), and a new fabric comes in over 20 pictures (`there`): by the universe's moment, please, for the first; for the second by seconds.
3. **`check-omega-ending-ways` is RED at d60b9df93:** the plant "loose grains near by" isn't caught (MISS): with the threads switched off the claim THREADS still says 216 of 216 points. It follows a place where the dust lies as well. Let it ask what only a thread has: neighbours along it lit in a row, a dark cell beside it.
And measure the fabric's room at the nearest (4.6 times the picture's width: some 2,760 x 1,380 cells, 15 MB, and a quarter more): it counts into the +20.

## 04:53Z: 36:00 and the ending, timed anew: the real stopwatch, the opening view, 30 seconds of running, each side in a process of its own (2fa5f0899)
Round 36:00, 900 pictures of each side on three computers of the fleet: over 35 ms today 0, before your mend 29, **after it 0**; the longest 20 to 22, 57 to 63, **20 to 23**; one in twenty 13.2 to 17.9, 26.5 to 35.9, **9.5 to 13.2**. So the mend is proved there. 37:00 to 51:00 on the slowest of them: middle 5.9 to 9.6, one in twenty 7.5 to 11.7, none of 25,200 over 35. Your helpers are imitated in that bench and always in time; the owner's window has the last word.

## 05:06Z: timed a second time by another hand (c8b568287, the real stopwatch, helpers that answer as fast as a page's): 47:00 is struck out, and one slow picture is left at 36:00
- **47:00 at 15.3 / 20.3 (04:46Z) IS STRUCK OUT:** it was measured without the dust's helper, which had given up in that bench. With it, once the page has been open for 30 seconds: 47:00 11.9 / 15.6 and 10.7 / 14.4, 49:00's second 11.2 / 14.0, 43:00, 45:00 and 50:12 below that. **The whole ending is inside 14 / 18 there.** So there is nothing to measure first at 47:00 after the join; it is one moment among the others.
- Who has only just come: 12.7 / 17.3, 12.2 / 17.8, 13.6 / 18.7, 11.5 / 21.1, 8.4 / 16.1 at the five moments: a little over in one in twenty at 47:00 and 49:00. The page's own first seconds are most of it.
- **36:00: 1 of 60 pictures over 35 ms, the worst 40** (before the mend five, and 98). In my own run it was 0 of 900, the worst 23, on other computers. The one left is the fourth picture, and 24 of its 40 ms are `shareOut` in `mass-draw.ts`: **`turnsOf` works out the turn of all 193,800 cells in one picture.** They never change for a window. So work them out ahead, a strip of rows in each picture from about 35:30 on (or as soon as the window has another size), and whoever comes later does it at once as now. Small; with your next commit.
- Opened cold in the middle of the ending: 5 over 35, the worst 91, helpers there from the 16th picture. As known.
- To the table of turns: **make it for the window's TRUE size.** There is only one (`turnsFor`). If your practising before 36:00 draws on a smaller sheet, it makes the table for that sheet, and the first real picture makes it anew: that would be why it is still there. Some 20 rows a picture are enough; the picture stays the same cell for cell.

## 06:04Z: one small thing seen in the film: a thread that ends as if cut with scissors
From near by, 456 one step in, 46:30 to 47:50: the great thread ends at the right in a dead straight, slanting edge, while all of it is drawn out long. I wrote above that such an end is today's web's own and not yours, and so it is; but drawn out it is plain to see, and the ending may well go on before the new web does. **So let a drawn-out thread fray at its end.** After what you have in hand, before `ENDING READY`:
- Where a cell gets its thread, look into the fabric a second time, a little farther along the way it is drawn out, to both sides. Is there nothing there, the thread ends here: then the cell keeps it only by its own luck (its place in the fabric, so that it goes along with the thread), the nearer to the end the more rarely.
- How far in from the end it frays goes by how far it is drawn out: nothing at 36:00, some eight cells of the fabric at 47:00. So the way in at 36:00 stays the same cell for cell, and a thread that isn't drawn out yet keeps its side.
- Only the cells of threads are asked, two looks more for each: time it, it has to stay under 0.1 ms.
- Stills for me: 456 one step in at 44:00, 46:30, 47:18 and 47:50, before and after.
If it turns out larger than that, write it down and leave it: the new web has no such ends.
- The place for it is there already: in `readRows` each cell of a thread asks its `left` against `luck(m, at, 97)`. One more factor in `left`, for how near the end is, and it frays by the same luck, in one piece with the fraying at the end of the hour. (Work the factor out only for a cell that has a thread.)
