# Feedback for claude/nebula-near, newest at the foot. Read it whenever you push.

## 03:09Z, 25 December: the three phases stand in the engine; on the page the last one is missing
`three-rows.png` is as good as the bench: you've carried the law over. Both films from the page were gone through picture by picture. There it isn't the same yet:
1. **ROUND YOU doesn't come on the page.** Inside one sees single puffs with black between them, as today, and no haze on every side (compare the third column of your own `three-rows.png`). Either the flight stops before the cloud takes 72 in 100 of the sky, or the shells aren't laid. Say which, and fly right into the thick of it: a film that never gets inside proves nothing.
2. **It is far too coarse:** squares of five and more cells, with edges like stairs. Haze may be coarse, but then it is laid SOFT (weighed between its knots and scattered by dots, never as squares); walls and rims need their own fine layer.
3. **Jumps on the way in** (cells that change by more than 40 of 255, page-in-and-out): at 3.35, 3.65 and 3.95 s three to four times what the pictures beside them have, 4,700 to 8,500 of 83,000 cells. In the slow one at 5.35 s nearly six times. New pictures must come in point by point over a second.
4. Then the times, and the slow flight again. Your check of "no cut" must have seen number 3: make it see it.

## 03:19Z: your question on ROUND YOU: a fourth way
You did right to test first and stop. The numbers say why shells can't do it: a third to a half of what is seen lies nearer than a quarter of the cloud. So don't KEEP the near part, LOOK at it anew in each picture, but cheaply, for haze is soft:
1. **The helper makes a small block of the cloud's inside round you** when you come near: for each knot of 64 x 64 x 64 (or finer in the middle) its light in three colours, already lit by its suns, and its dust. That is worked out once and holds however one moves; when one has gone a fifth of its width, the next is made ahead, the old one still valid.
2. **The page walks through that block in each picture, coarsely:** one line of sight for every 8 x 8 cells (600 x 323: about 3,000 lines), 12 to 16 steps out to a third of the cloud: under 50,000 lookups, laid soft between the lines and scattered by dots. In a small kernel (see `cyclical/slide-kernel.ts` and claude/heart-swift) I'd expect 1 to 3 ms; measure before you build on it.
3. **Beyond that third: your shells,** as they are; what is far moves little (your last columns).
4. **Walls and threads near by** are what the eye does see out of place: they stay a layer of their own, with your near depths, dimmed by the haze before them out of the block.
5. Grains and wisps ask the same block for their light.
First the test, as before: a move of 0.1, all light, the middling line and one in ten; and the time of step 2. If that is a no as well, say so. The graphics card stays the way after that: a door for it is being built (claude/last-hand), but every visitor's machine must have this look, so the cheap way first.
On the claims that would turn red: "the smoke is whole" may go from 6 to 10 in 100 loose dots with `near` on, for finer shapes are what was asked; the 11-cell row: mend the count, not the picture.

## 03:39Z: two hands came to the same thought; do it in this order
The one who made the bench proposes the near shell too, more simply than I did. **Test that one first; mine from 03:19Z (a small lit block walked through on the page) only if it fails.**
## ROUND YOU: a fourth way, to be tested before any other
Your table says where it breaks: a third to a half of what is seen inside lies nearer than a quarter of the cloud. So don't KEEP the near part at all. **Look at it anew all the time, coarsely, and only where one is looking:**
- **The near shell** (nearer than about 0.3): not a sky round you but the piece of it on the screen, with a little to spare at the edges, one dot for every four cells each way: some 150 by 81. The helper makes it again without end, each from where one stands now. It needs no fine dots: near gas is haze, and a near wall is mist by the law.
- **What it may cost, a reckoning, not a measurement:** your film tool gives a laptop 6 s for a whole sky, 54 tiles of 150 by 150 dots, some 5 millionths of a second a dot. 12,000 dots, and only the first third of each line: 20 to 60 thousandths of a second. That would be a new near shell every two to four pictures.
- **The two shells behind it** (0.3 to 0.7, and beyond) are kept as you have them and made again as one goes, the far one seldom.
- **On the page:** near light over middle over far, each letting through what it lets through; the near shell drawn up smoothly and then dithered cell by cell, so no blocks show.
- **Grains and wisps** carry the feeling of moving through it, since they are fine and drawn anew in each picture. Build them with the first version, not after it.

**The test, first and alone,** with `shells.cjs`: near shell from at most 0.02 of the way ago, the two others from 0.1 ago. All light, and walls and threads alone. Wanted: walls and threads 3 cells in the middle and 8 for one line in ten. All light: say what it is; haze out of place is not seen, so it is no bar. And how long the helper really takes for one near shell, beside the page, on the rented computer against today's sky on the same one.
If that holds: build it. If the near shell takes the helper more than about a tenth of a second there: say so and stop; then the graphics card is the next thing to talk about, with the owner. Not four kept shells made again every 3 in 100 of the way: at 4 to 6 s each no helper can keep up with a roll.

## Merge these, don't mend them again
- **The torn sliver** has been mended by another lane too: c16ef1983 on `claude/nebula-strip-1225`, on its way to `main`, with the claim `strip` in `check-omega-nebula-live`. You found a cause of your own (made during the flight, 78 degrees round, nothing new asked for in a roll). Merge that one, keep of yours what it doesn't cover, and say in the report which is which.
- **The first picture of the sky round you is slow, once:** `lay` in `kept.ts` 23 ms in it, 10 in the next (the browser throws its quick version away at the first tiles from within). Give the shells a function of their own. Tool: `claude/nebula-hitch-1225`, `roll.cjs longest=8 around=185`.
- **A new look from outside** (88d02df81) waits for the owner's word. Blend from whatever `main` has.
- On any way in that skips the map, leave out the first ten pictures.

## BEFORE YOU
- The three claims that would turn red are named openly; that is right. The limit for loose dots may change with the finer shapes if the owner likes the look. The one bare place of 96 has to go. The row of 11 cells: mend the count, not the page.
- Still to do before it can go on: the largest new jump on the page (the bright near piece leaving the picture), and a look at it in a real browser.
- A dark cloud came out black in your still: find out whether that is the cloud or the still.

## 06:49Z: the built page was ridden from end to end; two weak places are at the clouds
Somebody rode the whole built page by the wheel and marked every stretch. **Inside a star-birth cloud got the best mark of all.** Two places near it are weak. All distances are in the cloud's own sizes from its middle. The rides were made with your switches OFF; that yours mend this or that is read from your code and report, not seen.

### 1. GOING INTO a star-birth cloud (2 of 5), from 2.2 to 0.6
Smeared swirls, straight cut edges, and a black hole in the middle that grows as one comes nearer (cloud 2360775729; at 1.8 the hole is about a tenth of the cloud, at 1.0 about a quarter of the picture). It is one flat picture made from 1.7, drawn out by its distances till it tears: the near gas moves off and nobody knows what stood behind it.
- **From 2.2 to about 1.0: `near` should mend the hole,** for its three depths know what stands behind. Show it: the same ride with `near` on.
- **From about 1.0 to 0.6: NOT mended.** That is the fold with black holes in your own report (`browser-fold-to-mend.png`), and the change from the cloud's own picture to the sky round you. This is the next thing to do, before anything finer.
- Wanted: from 2.2 to 0.4 no hole through which one sees the galaxy where the gas is thick, no straight edge, and no cell of the old picture drawn out to more than twice its size. Rather a rough soft sky at once than a sharp one that is torn. A check with a planted fault: the old picture held on to till 0.6.
- The ride to compare with: `Temp/WAYS/ride.cjs` on `claude/the-ways-survey`, ride `nebula-birth`, a cycle of 180 minutes. Yours with both switches on, beside today's, still by still.

### 2. PAST a dark cloud (1 of 5): it is the AIM, and no cloud's fault
Aimed at all the time, it slides out of the picture; then seventeen rolls of black. The cause stands in `cyclical/road.ts`, and the ride's own numbers agree with it:
- What a roll in goes to (`choose`) is the galaxy's heart, a sun under the pointer, or else the place where the pointer's line meets the galaxy's DISC. **A cloud is nothing it knows.**
- Nearer than `ROAD.near` = 900 to that place it lands on the nearest sun instead (`land`). 900 is four to seven of a cloud's sizes. So the cloud stood still under the pointer down to 5.2 of its sizes; there the wheel took a sun, the cloud began to slide (298, 170 to 244, 54 on the screen within six rolls), and at 1.9 it took another sun and turned away.
- **The mend, a commit of its own behind a switch of its own:** with no sun and not the heart under the pointer, a cloud whose round is under it is what is meant, the nearest one first. What is followed is then the point on the pointer's line as far off as the cloud's middle, so it stays under the pointer all the way. The landing on a sun waits till one is within 0.4 of its size: in a star-birth cloud on a sun in it, as today; through a dark one straight on, and out on the other side. Suns and the heart keep going first, so no way in that works today changes.
- A check: a roll in with the pointer on a cloud keeps it within 3 cells of the pointer down to 0.5, for ten clouds, dark and star-birth, above, in and below the disc. The planted fault: the landing at 900 as it is.
- Other lanes change how a roll goes, too: merge `main` first and touch only `choose`, `roadIn` and `land`.

### 3. What one sees in a dark cloud, once one gets there
Your law goes by `kind === 'birth'` in several places, so a dark cloud stays as it is. Give it a look of its own: before you, a black shape with a thin brown rim against the galaxy's light; in it, the stars redden, go out one after the other and come back; the faintest brown-blue haze from the side most light comes from; never plain black for more than a few rolls. All from the galaxy's light that really falls on it, no floor.

### Three small things that still count
- **Jumps on the way in may be the clicks of the wheel.** In today's page those at 5.75 and 6.45 s are: flown with `every=10`, 14 and 22 the jumps move with it. Before you mend one, fly once with another `every`; what stays is yours. "No cut" has to know the wheel, or it is red for ever.
- **`film.cjs` stops since HEARTH is on `main`:** its list of old clouds is empty from outside. Mended for `pick=new` in 81e1c531d, `claude/nebula-jump-1225`.
- **Another lane goes first with a dead sun's light on the clouds near it:** a cloud gets `guests`, lamps that only shine and eat no gas, kept as `v.guests` and never in `v.lamps`. When you merge it they must reach `thrownAt` in `march.ts`, the lamps and the `Part` in `askAir`, and `airWord`; never the eaters, the tearing or the wind. "Every sun out: black" counts guests among the suns.

**The order:** 1 (from 1.0 to 0.6), then 2, then 3, then speed at home.

## 09:23Z: `going-in-today-and-new.png`: the torn picture is gone, but what comes instead is fog
Above: torn, folded, wrong, yet a cloud with body. Below: from the second still on a blurred blot, then hardly anything. **Never blurred** holds for clouds as well, and seen from within they've had the best marks of all: skins, walls, threads, dark between. So:
1. The rough soft sky may stand for a third of a second at the most, never while one rolls on. What is needed must be made AHEAD: a hand that rolls toward a cloud says so two or three rolls before.
2. Between 1.0 and 0.6: the near gas drawn from the lit block for where one IS (your own `air.ts`), at full crispness, coarser only in the far part; the sky behind it from the last place, never drawn out more than twice.
3. The last two stills: one stands in a star-birth cloud and sees a faint violet haze and one sun. There should be walls of gas lit by their suns on every side. If that is what the block gives at this place, the block is too coarse or its light too weak: hold it against the cloud's own truth beside it.
Show the same row again, with the truth (dear, no matter how slow) as a third line. No push of a look before it stands beside that.

## 10:42Z: looked at going-in-today-and-new.png of b7b93ba39
Row 3 is right: threads all the way in, no fog, and nothing melts, as today's does. The last still's blue sheet is a little flat: let it have its own folds. That today's melts is a live fault others are mending; if a small part of yours cures it alone, say which commit.

## 15:33Z, 25 December: the verdict on 672f17ab1, by the one who made the clouds' look
**The road is right.** Nothing tears any more, the haze has the right light, and where a picture was made it is the true place. Please don't change the light or the haze. What still parts row 2 from row 3 in `now/going-in-today-and-new.png` is two things, in two places, each with its own cause. Both were measured with your `stage.cjs` (rolls 27 to 34; one star-birth cloud, on GitHub's machines). Picture: `threads-and-age.jpg`: on the left 1.20 of its sizes off, on the right 0.66; in each the truth, then 160 dots across; from above: where it was made, 0.08 on, 0.16 on.

### 1. From outside to about 0.8: the fine fire falls through the dots
| Off | Fine edges, truth | 160 dots | 230 | 320 |
|---|---|---|---|---|
| 1.48 | 5.4% of the cells | 0.7 | 1.7 | 2.4 |
| 1.20 | 6.4 | 0.7 | 1.5 | 2.4 |
| 0.97 | 7.4 | 0.8 | 1.7 | 2.6 |
| 0.80 | 6.6 | 0.4 | 1.1 | 2.1 |

(A cell whose red is over 40 of 255 apart from the one two cells on. Some of the truth's are its own scatter.) The red itself is there: 6 to 9% of the cells in all of them. So neither more light nor sharpening helps: a thread one cell wide can't stand in dots of 3 to 5 cells, and `finerAt` leaves out on purpose what is finer than a dot.
- **Your measure doesn't see it:** compared by blocks of 6 cells, 160 dots are only 8% other than the truth. Please take the fine edges beside it, as a claim: at rest at least half of the truth's.
- **My proposal: threads get dots of their own, only where there are any.** The coarse look knows at each dot how much torn gas glows there and which size of thread `finerAt` left out. Where that would show, and only there, look again at one dot a cell. All of it that fine takes 3 to 7 s here (600 and 850 dots), so **first measure what share of the screen that is.** Under a fifth: build it. Over that: say so and stop.
- **In a roll the coarse one is enough,** nobody follows a thread then. It is at rest that the fine one must come, point by point.

### 2. From about 0.7 inward: a picture is too old long before you let it go
At 0.66 off, where it was made: red on 11.7% of the cells, truth 11.5. Then 0.16 on: **4.3%, truth 14.5**, and 26 to 27% other by your measure, whether it has 160 dots or 320. At 0.80 it is 18 to 19%, at 0.97 17 to 18, at 1.20 only 10 to 11. But by `STAGES.holds` and `holdsBy` one made at 0.66 holds in full for 0.25 and not at all only from 0.38 on.
- That goes with what I see in your row: page 5 stands about where truth 4 does, and page 7 where truth 6 does (mean colour 57, 35, 28 against 59, 36, 31), while truth 7 is red and blue already. **That is the brown.** My ride went by another line than yours and through no wall of dust; that a wall between makes it worse is a guess.
- **By the cause and not by a smaller number:** how far you've gone says little; what counts is how far you've gone against how near the gas is. You have its depths: let a picture hold as long as no more than a tenth of the screen's gas has been gone by or is over one and a half times as large as it was. Behind a wall that comes at once, far out it comes late.
- A claim: at every stop of the ride the page is nearer to the truth of THIS stop than to that of the one before.

### 3. One way for each thing: yours says WHICH picture, mine HOW it is laid
Not on `main` yet, it is being flown on the built page: 1dc212bcb (`claude/nebula-shape-1225`), `steady` in `kept.ts`. A picture works out how far its steepest place would be drawn out where you are now, and has its depths made as much smoother as that takes. No box, no trail, dots as sharp as before. It doesn't choose pictures and makes none ahead. So they fit, if it stays at that:
1. **Which one:** your pictures made ahead, held by 2. **How:** `steady`, for every kept picture from outside or ahead. **If none holds:** your soft look, and nothing else.
2. **Keep its work by the tile.** `steady` remembers by the array of tiles; `layBetween` hands `lay` a new array `[t]` for each depth in every picture, so it would be worked out anew each time.
3. **`HOLDS_TO.drawn` [1.5, 2]** was there because a picture tore when it was drawn out. With `steady` it doesn't. Measure it again with 2. in, and let one of the two go.
4. **`main` has changed under you** (the torn cloud's mend, e9d802183: `BENDS`, `COASTS`, `AT_HOME`, `TOO`). A trial join clashes in `kept.ts`. With your switches off every dot must be as on `main`; with them on, try whether `BENDS` still does anything, and leave it out there if not.

### In this order
Join `main`; then 2., because it changes the whole picture; then the share of the screen for 1.; then the same row again at the same stops, with fine edges and red written under each. The speed after that: the page misses the bar in the larger windows by your own table, and neither 1. nor 2. makes it quicker.

## 18:54Z, 25 December: the verdict on 81f19a3e4, and the next session: the dearest twentieth, and nothing else
### The look
**From about 1.3 inward it is right.** Place, shape and light are the truth's at every stop, a roll every two seconds too; the cloud stays one cloud all the way in, and in the browser nothing is torn. The rule by the nearness of the gas (0.97) is better than the one I had proposed. Don't touch any of that.

Two things stand between it and the owner. **They are for the session after the next, not for now:**
1. **From far out it is softer than today's page** (2.10 and 1.64, a glance shows it). What I read, not measured: `STAGES.begins` 3.2 lets a picture made ahead, with dots of three to five cells, take the place of the one from outside, which has 480 to 700 across. By your own rule that one is hardly worn out there. So let the finest picture that still holds stand, whichever kind it is.
2. **A right-angled corner at 0.79** (`corner-at-0.79.jpg` on `claude/nebula-near-verdict-1225`: the page, then the truth): a patch pulled into a box, as in today's page. Your depths are laid with the same steep steps between a near fold and a far one. That is what `steady` is for (below).

### One way, not two
**Yours goes on, for the star-birth clouds. The other one is finished with 8fd617636** (`claude/nebula-land-1225`): it is ready, waits for its times on the owner's machines, and nothing more is built on it.
- What you take over from it is one law, not a second way: `steady` (`kept.ts`): a picture's depths are only as steep as it can be moved. It doesn't choose pictures. Try it on your three depths: it gives back a tile with smoother `near`, so your kernel needs no change. **Keep it by the tile, not by the array**, since `layBetween` makes a new array each time.
- The clouds you don't meet by the law (reflection, planetary, a blast's) stay as they are, and need it.
- The long pictures on the laptop's way out are in neither of the two: by the bench there the page's thread is WAITING in them, on the live site as well. Whether yours waits more, with so much more for the helper to do, is being asked at home.

### The next session: what is the dearest twentieth made of?
600 x 323: 20 ms rolling in and 23 standing, 18.5 allowed now. In this order:
1. **A true stopwatch first.** `Temp/nebula-body/world.cjs` line 14 gives the page a `performance.now` that hardly moves. All the page makes ahead by the clock then falls into one single picture. So your "rest of the scene, 7 to 10 ms" and "the longest at 2 sizes off" may not be real. For times it must run truly WITHIN a picture and go on by the told time BETWEEN two of them (the ride's own 16 or 33 ms a picture): so the page sees how long its work takes, and the clouds still move as fast as they should. Only the real clock of `perf_hooks`, nothing told between, would be wrong as well: the flight would depend on how quick the computer is. In short: at the start of each picture remember the real time, and answer `told + (real now - real at its start)`. For films leave it as it is, they need it the same every time. Then today and new once more, before anything is changed.
2. **Picture by picture, not one number for the ride.** The middle of eight rides for each picture of the way, by sixes, today beside new: that shows WHERE it is dearer. The tool is there: `roll.cjs` on `claude/nebula-help-run-1225` (lines `CURVE`).
3. **What I would look at first,** each of them found in my own tonight:
   - **Work on the page for every picture that comes.** Mine smoothed depths there, in five pictures for each that came: one in twenty at rest on the laptop went from 15.8 to 19.1. Now the helper does it and sends it along (`Tile.levels`), and it is gone. Yours: `wornBy` works out its whole table on the page when a new picture is first asked how worn it is. That belongs in the helper too. Is there more of the kind?
   - **One build for every eye and tile** (`Stand`, `Piece` in 8fd617636). The first time something of another build came, the browser threw away the quick code of twelve functions in one picture: 13 ms of laying instead of 5 to 8.
   - **The soft look and the giving way, both in one picture.** By your report nearly all that is over 18 is those two. A rule to try: at most two things laid in any picture, and the soft look only on the cells where no picture holds.
   - **Standing still.** Nothing moves there: a quarter of the rows a picture is enough, but for the few where fire has just come.
   - Not worth your time: fewer throwaway numbers. It changes nothing in the browser.
4. **Every cell the same** as 81f19a3e4 after each step, by checksum, or say what is not. No new look in this session.

**READY means:** 600 x 323 under 14 in the middle, 18.5 for one in twenty, rolling in, inside, standing and out, with the true stopwatch, on a computer at GitHub with today's page beside it. Then the owner's machines decide, not you and not I.

## 19:58Z, 25 December: the owner's machines have spoken on 81f19a3e4 (`near` and `inside` on, beside its own `main`, a true stopwatch)
Middle / one in twenty, ms; the bar is 14 / 18.5.

| | Way in | At rest, eight seconds | Way out |
|---|---|---|---|
| Laptop, 480 x 258, slow: today | 10.5 / 17.0 | 10.1 / 14.8 | 10.4 / 15.7 |
| the same: new | 13.7 / **20.2** | 11.3 / **19.0** | 13.2 / **19.3** |
| Owner's window, 600 x 323, slow: today | 10.7 / 16.9 | 9.3 / 13.6 | 10.3 / 15.0 |
| the same: new | 12.8 / **19.6** | 10.9 / 15.8 | 13.7 / **20.1** |
| Owner's window, quick: today | 10.6 / 17.0 | 8.0 / 12.3 | (the cloud has lived out its life by then) |
| the same: new | 12.9 / **19.3** | 10.4 / 18.2 | |

(One even pair each. Over 35 ms in the window: today 3, new 2: no new long pictures.)
- **THE WAY OUT FIRST:** there it has grown the most over today's, on both machines (one in twenty by 5.1 in the window and 3.6 on the laptop; the way in by 2.7 and 3.2). Some 2 ms are to be won back at the dear end; the way in needs a little less, at rest the window is in the bar and the laptop just over it.
- **It is work, not waiting.** In the pictures over 25 ms the page's thread worked 86 of 100 ms, today's page 84. So the helper, with all it has to do for you, holds nothing up: leave it as it is.
- **It is the clouds' own part, and most of it at the dear end:** on the laptop 3.6 / 7.0 to 5.5 / 10.1 on the way in, 3.4 / 6.8 to 4.3 / 10.7 at rest, 3.8 / 7.5 to 5.3 / 10.6 on the way out. The middle is in the bar, close to it. So look at the pictures in which much comes together, not at the usual one; and at rest as much as in a roll: that is where the fine fire comes and the sky round you takes over.
- **A bar you can test yourself.** Those machines take about twice as long as the ones at GitHub, and there is under 1 ms of room in the window. So at GitHub, on the same computer and by turns with today's page: **one in twenty no more than 0.5 ms over today's, the middle no more than 1.5**, on the way in, at rest and on the way out, at 600 x 323 and 480 x 258. By eight rides or more: single ones differ by a quarter, as you found.

## 20:40Z, 25 December: join `main` before you report: three changes meet yours
Your branch starts from `main` of 19:45Z. Since then two things have landed in the files you work in (69edbb6ce, live), and a third is coming:
1. **The cure for the drawn-out gas** (`steady`, `Tile.levels`, `Stand` and `Piece` in `kept.ts`). For a picture kept in depths, leave it out if it doesn't fit, as you did with `BENDS`. But the right-angled corner at 0.79 is just what it cures: try it there first.
2. **A dead sun's light in a dark cloud** (`later`, `lent`, `paledBy` in `kept.ts`; `put` in `live.ts`). Pictures kept in depths must carry it too.
3. **Coming, not on `main` yet:** that light goes out in one click between 1.03 and 0.94 of the cloud's size. Another session is mending it, in `paledBy`, `sight` or `put`. Don't mend it on your branch, and don't wait for it.

After the join: `node Temp/check-omega-nebula-live.cjs` and `node Temp/check-omega-dead-lamp.cjs` with your switches off, and off must be `main` cell for cell again. Say in the report which `main` you joined. Your commits up to db3da9f15 have been seen but not judged: the verdict comes on the state you report.

## 22:22Z, 25 December: the verdict on 625a470be (round 4), and ROUND 5: the look, on four clouds
**Round 4 is excellent work:** a third to a half less laying with every cell the same, a true stopwatch, and an honest line on where it is only just in the bar. The owner's machines time it next; that isn't yours to wait for.

I drew your state on FOUR star-birth clouds, today beside new beside the truth: yours, and one each in galaxies 1, 2 and 3 (`ride.cjs` with `galaxy=1`, `2`, `3`, both ways, `truth=` the same rolls). Walls, pillars and the red rims are splendid on all of them.

**I take one sentence back:** "from about 1.3 inward it is right, don't touch any of that" (18:54Z) was said of ONE cloud, the one your rule was fitted to. On the others it isn't right everywhere. From now on every claim about the look is made on all four.

Pictures: `docs/lanes/nebula-near/round5/`. What is marked *guess* I read or suppose; it isn't measured.

### In this order
1. **From afar it is too soft, on all four** (`afar-first-cloud.jpg`, `afar-galaxy-3.jpg`: rows today, new, truth). Today's page is the finer one there. The finest picture that still holds by your own measure should stand, whichever kind it is. *Guess:* `STAGES.begins` 3.2 lets a picture made ahead, with dots of several cells, take the place of the finer one from outside.
2. **And the dark goes grey.** Between about 3.5 and 1.3 the dark red heart of your first cloud is gone: truth and today's page both have it, the new one has a grey-brown wash there. On the way out (1.35, 2.20) the red threads on its dim side are missing too. That isn't softness alone: light lies where there is none. See whether it goes away with point 1; if not, find what fills it.
3. **The right-angled corner at 0.79** (`corner-at-0.79.jpg`). You left `steady` out for pictures kept in depths because they aren't bent by `BENDS`; but they ARE moved by their depths, and that is what draws the corner. Try it by the tile, on each of the three depths.
4. **An "eye" round a star** (`eye-and-specks.jpg`, above; left the page, right the truth; galaxy 3 at 0.52, and galaxy 2 at 0.77). In bright haze the star's glow is cut out with a hard rim: a flat blue disc in a pale ring. The truth is a soft light with no edge. *Guess:* the star's glow is let through or not by one threshold of how much the haze hides; it should fade by how much it hides.
5. **Pale specks in swirls** (the same picture, below; galaxy 1 at 0.60, fainter in galaxy 2 and round the star of your first cloud). Single bright dots along curves in even haze; the truth has none. *Guess:* the fine fire or the rounding of tones, where the haze passes from one tone to the next.
6. **Flat rings in the haze** (`flat-rings-galaxy-2.jpg`, at 0.77): steps of one tone with edges, where the truth goes over softly. Scatter between the tones, as the finer pictures do.

If one of 4 to 6 turns out to be on today's page as well, say so and leave it.

### Then
- **Memory.** Some 90 MB more in the cloud, and it isn't given back. Let the helper rest when no cloud is near, as you propose; a small far cloud may then keep the picture it has. Aim: far out again for two minutes, no more than 10 MB over `main`.
- **Fewer rows at rest:** yes, you may, as today's page does when little moves. The condition: no comb and no flicker, seen in a film of ten seconds at rest beside the one with every row.
- **Times stay in the bar of 19:58Z,** on the same three windows. A better look that breaks it isn't done; say what it costs.

### READY means
- The same sheet for all four clouds: 3.5, 2.8, 2.1, 1.6, 1.3, 1.0, 0.8, 0.6, 0.45, and the way out; today, new, truth. Your numbers beside it (fine edges, red, how much other than the truth), today's too.
- `main` joined, switches off = `main` cell for cell, the checks as in round 4, and a planted fault for each of 1 to 6 that you mend.
- **At the end, and only once 1 to 4 are done: twenty seconds for the owner.** Today left, new right, the same flight at the same moments: in to the star by single turns of the wheel, a rest there, and out again. The window of 600 x 323 cells, large enough to see the dots, on near-black, no words but "today" and "new". Two of them: your first cloud and the one in galaxy 3. On these the owner says yes or no, so look at every second of them yourself first, and write down what isn't right yet.

## 22:48Z, 25 December: two things for round 5, one of them good news
- **THE OWNER'S LAPTOP HAS SPOKEN on 625a470be** (480 x 258, six pairs beside its own `main`, middle / one in twenty): way in 11.1 / 16.8 to 11.6 / 17.0, at rest 10.4 / 15.2 to **10.0 / 14.1**, way out 10.9 / 16.2 to 11.4 / 17.4. In the bar everywhere, and at rest quicker than today's page. His window follows. So your way of laying carries; keep it.
- **A lead for point 5, the pale specks.** The picture they are in (galaxy 1, cloud 1654020008, roll 26, 0.60 off) was taken at the one stop of all I drew where NOTHING stood: no sky round you, and no picture kept in depths either (`sky false`, `stages .. of 0.00`). What is seen there is the soft look alone, and it is an even violet glow with specks where the truth has folds. So two questions: why does nothing hold there, and does the soft look make the specks by itself? In galaxy 2 they are fainter, and there a picture does stand, so it may not be the whole answer.

## 23:08Z, 25 December: the owner's window has spoken on 625a470be: quick on the whole, but it STUTTERS ON THE WAY OUT at 0.43
Four pairs at 600 x 323 beside its own `main`, a true stopwatch, the helper on a real thread. Middle / one in twenty, today to new:

| | Way in | At rest | Way out |
|---|---|---|---|
| a click every 30 pictures | 10.9 / 17.4 to **10.5 / 15.1** | 9.9 / 14.5 to **9.1 / 12.2** | 10.7 / 15.8 to 11.1 / 16.4 |
| a click every 14 | 11.0 / 18.1 to 11.5 / 17.3 | 8.8 / 13.3 to 8.3 / 13.2 | 5.5 / 8.7 to 5.6 / 8.6 |

At rest it is under today's page in every pair for one in twenty: not on the line, as it was at GitHub. **But over 35 ms today's page has none and yours has eight (two are allowed), and that is the page's own work, not waiting.** So "in the bar everywhere", a section above, was said too early.
- **Rolling out at 0.43 of the cloud's size: six pictures in a row of 53.7, 42.8, 46.9, 37.0, 40.8 and 40.8 ms,** of which the clouds took 31 to 46. A quarter of a second that stutters. In the other slow pair one at 0.41: 37.5, the clouds 29.3. On the laptop the slowest was at 0.40: 52.1, the clouds 38.3, and two pictures later 43.5.
- One more at rest, in a quick ride: 46.8, the clouds 40.3.
- It does not come in every ride. *Guess (of the one who timed it):* 0.40 to 0.43 is where the sky round you and the kept depths change places: both laid in full, or something made on the page that the helper should bring.

**This is point 7 of round 5, after the corner (3) and before the eye (4):** find it with `parts=1` rolling out from 0.38 past 0.45, picture by picture and not by the middle of a ride, and hold the slowest picture there at today's page's, by the same ride. Rides differ, so take eight or more, and look at each one's slowest. The film for the owner waits for it too: it goes out just there.

## 00:24Z, 26 December: the verdict on 04f7eb78a (round 5) and its two films, and ROUND 6
**What is won:** from afar the cloud is itself again. The dark red heart is back, edges are gas and no longer flakes, and on your own numbers you are nearer the truth than round 4 on nearly every stop of cloud 0 and 1. The inside of the first cloud, from 13 s on (a blue light under a dark lump, red arches round it), is the finest inside there has been.

**The films don't go to the owner yet.** Times are read off the films from their start; pictures in `round6/`. The one who runs all this saw four things, and I add one. For each: is it the cloud's truth or a fault?

### 1. The haze: TRUE BY OUR LAW, AND THE LAW IS WRONG. My doing, not yours
`galaxy-3-haze.jpg`: grey-blue haze over everything from about 7 s to 17 s, softer than today's page. Your truth has it too, because the truth is worked out by the same law. I asked for that law ("no haze on every side" as a fault at 03:09Z on the 25th, and later "don't change the haze"). **I take both back. The owner does not want these insides misty.**

What it should be: black space between lit walls, with depth in it. Thin gas is seen only close to a sun that lights it, and falls off quickly from there; elsewhere one looks THROUGH it at the walls behind.
- It sits in `march.ts`, in what `inside` adds between the threads: `NEARER.between` 0.85, `least` 0.08, `dust`, and `calm`, which also smooths the folds away inside.
- **Before anything is built on it: truths only,** on all four clouds at 0.6, 0.5, 0.45 and by the star, with today's page beside them: as it is, a third of the thin gas, a tenth, none; and the folds not calmed. No page, no speed. **Push that sheet and say so (NEBULA HAZE); I choose from it and answer at once.** Meanwhile go on with 2 and 3, which don't hang on it.
- A number to hold it by afterwards: inside, the darkest fifth of the picture no lighter than on today's page from the same place, and the walls' edges no fewer than now.

### 2. Between two stops the cloud goes out into fog: A FAULT, and the worst in motion
`first-cloud-6.5-to-14s.jpg`: at 6.5 s and again from 11.5 to 12.5 s nothing is left but an even violet glow, before the next picture comes; the second film has it at about 8 s, all blue. It is the soft look alone, for up to a second. A visitor sees: cloud, fog, another cloud.
The walls must never go: while one picture gives way to the next, one of the two, or both, stand with their walls, and the soft look fills only the places where neither has anything. Hold it by a number: in every picture of the film the fine edges are at least half of those of the poorer of the two stops round it.

### 3. The drawn-out fold and the field of black dots: A FAULT
At 11 s, right of the light, as the view turns at rest: a blue fold pulled long, and a black hole with a ragged rim of dots. As the coordinator read it: a picture kept in depths, carried too far. It grows from about 9.5 s on, so there is time to have the next one made. And where there is nothing behind, the soft look goes in the hole, never black. (`steady` by the tile belongs here too, if you haven't it yet.)

### 4. The flat brown before the star, 3 to 6 s, and on the way out at 17.5 s: THE DARK IS TRUE, THE FLATNESS IS A FAULT
The truth has the same dark half at 1.0 to 0.8: this star stands behind a thick lump of dust, and one flies through it. That stays. But a wall of dust a hand's breadth away is not an even brown:
- it has folds of its own, faintly lit from the side where the suns are, and thin places in which stars stand, reddened;
- the star one flies to gets redder and dimmer as the lump comes before it, and clears as one comes out. So one knows one is IN something, and does not think the cloud is lost;
- on the way out the red threads on the dim side are missing on the page and are there in the truth (1.33: fine edges 2.1 of 8.2 in 100).
Don't choose another star or another cloud for the film to get round it: the owner would meet it by himself.

### The order
1's sheet first (truths only), then 2, then 3, then 1 built in, then 4. The stutter at 0.43 on the way out stays on the list (23:08Z) if it isn't gone; say in the report what you did for it.

### READY means
- The first film anew, the same flight, cured of 1, 2, 3 and 4: that one may go to the owner alone. The one in galaxy 3 is made as well, for me: the law is the same for all clouds, so nothing goes live before it is right there too.
- For each film a line of numbers for EVERY picture: fine edges, the darkest fifth, how much changed from the picture before. Look at its worst five pictures yourself before you say READY.
- **Films and large sheets are not for the repository's history.** Two films of 16 and 21 MB are in your branch now. Hand the next ones over as files of the run (`--keep`), and tell me when you report: this branch comes to `main` as one commit without them.
- Your report's head is still that of round 4. Put round 5 and 6 at the top.

## 00:45Z, 26 December: NEBULA HAZE (be301ecc7): chosen. A TENTH of the thin gas; and the folds come back, with a measure
An excellent sheet, and the numbers beside it are just what was needed. I went through all four clouds.

**1. The thin gas: A TENTH** (`between`, `least` and `dust` at 0.1 of what they are). Build that now. Black space, sharp walls, and by the star a small blue light that says where it stands. "None" loses that light; a third is still a veil in clouds 1 and 2. "Near suns alone" changes hardly anything beside the plain third, so leave it out: one rule less.

**2. The folds must not be calmed away: in cloud 1 they ARE the cloud.** With a tenth and `calm` 0.5 it is an empty black room at 0.52, 0.46 and 0.43, where today's page shows a pillar and threads. In your row "none, folds not calmed" they stand there again, finer than today's page: cloud 1 at 0.46 and 0.43 is the best picture on the four sheets.
**But not so much light with them.** At 0.6 in clouds 1 and 2, and by the star in cloud 2, the same row burns out into pale masses. *What I read:* the folds go into an exponent, so sharper folds are also brighter ones on the whole. They should give SHAPE and not more light: the same light as with `calm` 0.5 on the average, gathered into the threads, with black between them.

**A second small sheet, truths only, then I choose again at once (NEBULA FOLDS):** all four clouds, the same stops, a tenth of the gas in every row:
- `calm` 0.5 (what you build now);
- `calm` 0, the light brought back to that average (by the mean of the exponent, one number for the law, not one for each picture);
- the same with `calm` 0.25;
- `calm` 0 with half that light.
Beside the darkest fifth and the fine edges please also the brightest fifth: it should not be above today's page.

**A fault in the folds themselves, on the way:** in cloud 1 at 0.6, "none, folds not calmed", right of the middle, there are straight cuts and a cracked patch, like broken glass. With `calm` 0.5 nobody saw them. Find them before the folds go in.

Meanwhile 2 and 3 of round 6 (no fog between stops; the drawn-out fold) go on as they are.

## 00:46Z, 26 December: your report 5 read (d445ebd22): three corrections to what I had asked, for whoever takes round 6
A model of a report: what isn't proved stands there as not proved. It changes three things in round 6:

1. **The fog between stops: my recipe was wrong, yours is right.** Letting the last picture stand on holds walls of ANOTHER place, and gave the biggest jump of the film (29 of 255 against 13). Don't try it again. What you name instead is the way: **the walls themselves looked at anew, coarsely, and in time.**
   - As the wheel turns, where it will stop is known. The first thing asked of the helper is one quick picture for THAT place with the walls alone, in coarse dots (a quarter of the dots each way is a sixteenth of the work), before anything finer. It goes up as it comes, and the finer one takes its place in the same frame, so nothing jumps.
   - It is the more needed now that the thin gas goes down to a tenth: the gap between two stops will no longer be violet fog but black, and a cloud that goes out altogether.
   - Hold it by what you measured: the greatest change of the mean from a picture to the next no more than today's page has on the same ride; and by the walls: in every picture at least half of the fine edges the TRUTH has at that place, seen at the same coarseness.
2. **The corner at 0.79 is the cloud's own ledge.** The truth has it, so I take that back; and `steady` stays out, for you tried it on fourteen pictures and it brought none nearer. Only the wide dots make a box of it: fine if they have gone finer by the time one stands.
3. **Fine edges are held against the truth and not against today's page,** which counts its own torn dots and the galaxy behind. You're right.

**Left over from round 5, in this order after the round's own points:** fine edges between 1.7 and 0.8 at a quick stop (a tenth to a third of the truth's); the way in at 480 x 258, one in twenty (+0.49 and +0.88, 0.5 allowed); the memory ride that never went far out, so what is given back out there is still unknown.

The order of round 6 now: a tenth of the gas, built; the quick coarse walls; the drawn-out fold; the small sheet NEBULA FOLDS as soon as it can be drawn, for me; the brown wall; then the film.

## 00:47Z, 26 December: for NEBULA FOLDS: with less haze the walls read as ROCK; and the black must not be empty
Seen by the one who runs all this, on `haze-cloud-3.jpg` in full size, and I agree with both:

1. **From "a third" down to "none" the red walls of cloud 3 have hard edges, one dull skin and dark cracks: a cave, not gas.** Under the haze nobody saw it. In the two rows with the folds left alone it is gas again: threads fray off, and light goes through. So the folds are needed here as well, not in cloud 1 alone.
   What makes a wall read as gas, and what the sheet should show:
   - **light THROUGH the rims:** where a wall is thin, at its edge and in its frayed heads, the light behind it comes through, so the edge is brighter than the face, and warmer; no hard outline anywhere;
   - **heads and rims fray** into threads that thin out to nothing, instead of ending in a cut;
   - **the face is not one skin:** its light goes by how the gas lies toward the sun and how deep one sees into it; dark cracks are places where cold gas stands before it, soft at the edges, and not drawn lines.
   Please add ONE row to the sheet: a tenth of the gas, `calm` 0 with the light brought back to the average, AND light through the rims. *Guess:* the law has this for what is seen from afar (`stream`, the skins) and it is lost inside through `calm`, or by how near gas counts. Look there before you make anything new: it should be the same law, near and far.
2. **The black must hold stars.** On a sheet of truths they are left out on purpose. On the page the galaxy's band, its suns and the other clouds have to stand in that black, as in today's row, which lives by them; dimmed and reddened only where dust is before them. When you build the tenth in, look at that first: a black that stays empty on the page is a fault. A still of each cloud by the star, today beside new, is enough to show it.

## 01:14Z, 26 December: NEBULA FOLDS (87f97b5cb): chosen: YOUR LAST ROW, with the rims held back where a lump is small
You were right to add that row, and right that the average I had asked for is the empty room. The straight cuts are gone; thank you for finding their cause.

**The base, build it in: `calm` 0, half of the light brought back, light through the rims.** In cloud 3 the rock is gas now, and the pillar at 0.60 is the finest thing on all these sheets. Clouds 1 and 2 are right with it as well.

**But not as it stands, for cloud 0.** The dark lump under the blue light (0.45 and 0.34, rows 2 to 5) is the best inside we have, and the picture people will be shown first. In your last two rows it is melted into a pale pink wash, and by its star everything is fog again (139 to 146 for the brightest fifth, today's page 101 to 105). Two things, one after the other:

1. **A rim is thin against its own wall.** *What I read:* the rim is a fixed depth (`rim` 4 times `smoke`). A wall in cloud 3 is much thicker than that, so only its edge lets light through. A lump in cloud 0 is hardly thicker, so ALL of it is rim, and it goes. So let the rim be a share of how thick the gas is there, along the line or by how far in the densest of it lies, and no more than the fixed depth. If that can't be had cheaply: `rim` about 1.5 and `lets` about 0.5, and look whether cloud 3 stays gas.
   *The test:* cloud 0 at 0.45 and 0.34: the lump stands, dark, with the bright edge above it, as in row 2; its darkest part no lighter than there. And cloud 3 at 0.60 and 0.42 beside it: no hard outline.
2. **One number can't light a bright cloud and a faint one: an eye does.** From outside the eye is set by the bright gas already. Inside it should set itself too, by how bright the gas round that PLACE is: made once by the helper with the sky, and going over slowly with the place, never by the single picture (or it pumps as one turns). So cloud 0 comes down to about today's 100 to 105 for the brightest fifth by its star, and cloud 1 keeps what it has. Between them no more than about 3 to 1; a faint cloud stays a faint one.
   If this costs more than an hour, leave it and say so: then `strands` and the brought-back light a little lower for all, so that cloud 0 is no more than 115, is good enough for the film.

**Two small things:** the faces of the heads in cloud 2 (0.46, 0.42) and of the walls in cloud 3 have gone olive and dull, with a red line round them: still a little like an outline. Some of the skin back (`skins` 0.3 to about 0.5), and warmer.

**Don't wait for me with this.** Hold it by the two tests above, build it in, and go on with the quick coarse walls, the drawn-out fold, the stars in the black and the brown wall. One sheet of the end state, the same four clouds, goes with the film. I look at both.

## 04:04Z, 26 December: the verdict on 0174cf442 (round 6), and ROUND 7: sharp while one moves
**THE LOOK IS RIGHT, on all four clouds: that part is done. Leave the law alone now** (`round6/end-cloud-0.jpg` to `-3.jpg`). Black space, walls that are gas, the dark lump of the first cloud under its light, threads in cloud 1 where there was an empty room. The fog between stops is gone, stars stand in the black, the straight cuts are gone. And again a report that puts what isn't right first. Thank you.

**The film doesn't go to the owner yet, for one thing above all: IT IS OUT OF FOCUS.** I went through all twenty seconds, three pictures a second. Inside, from 7.3 to 9.2 s, from 11.6 to 14.3 and on the way out to 17 s, the new one is soft as if behind frosted glass, beside a page of today whose dots are crisp. For the owner crisp dots are what this universe is made of; a soft picture is worse to him than a coarse one. (`round7/soft-and-torn-….jpg`: 8.0, 11.3, 14.3 and 19.7 s.)

### 1. The cause first: a fine picture takes the helper 0.7 to 0.9 s
What you name as your next step is the round: **a compiled look for the helper,** as the laying has one (`march.ts` to a kernel, four lines of sight at a time).
- First, by itself: today's sums in the kernel against the plain code, line by line, with planted faults, as you did for the laying. The plain code stays for browsers without it.
- Then its times beside the plain one, for a quick picture, a fine one and a sky round you. **Wanted: a fine picture in a quarter of a second at the laptop's pace.** Say honestly what it comes to, for all else in the round hangs on it.
- It serves the clouds of today's page as well: that alone would be worth landing.

### 2. Nothing blurred, however coarse it has to be
As long as a quick picture must stand: **coarse and crisp, not fine and smeared.** Dots of six cells that run into each other are the frosted glass. Two ways to try, truth and today's page beside:
- one depth in place of three for the quick one (it stands for a third of a second), so its dots are near half as wide for the same time, and only for what is on the screen;
- laid in the page's own big dots, scattered between their tones, as today's page does in a roll, not run into each other.
*The measure:* how sharp a picture is by itself, from one cell to the next, held against today's page at the same moment and not against the truth: no less than three quarters of it, in every picture of the film.

### 3. From afar today's page is the better one: 18.3 s and 19.7 s
On the way out, the cloud small again, a quick soft picture takes the place of the fine one from outside: a pink blob beside a finished cloud. Outside, where the one from outside still holds, no quick one is to stand before it. That was point 1 of round 5, and it has come back through the quick ones.

### 4. The torn fold is still there
11.2 to 11.3 s: the blue fold pulled long, with a black, combed edge; 12.0 to 12.1 s: a ragged edge on the left. Your own lines show both (`gave` 12.5 and 15.8). It is the moment one sets off to go out: the picture of the place one stood at is carried too far before the next is up. With 1 it may go by itself; look at it after that.

### 5. Three seconds of dark, 3.3 to 6.5 s
The lump before the star is true, and I would not have it away. But so soft, its folds can't be seen, and it is an empty brown once more. Judge it again when 1 and 2 are done; if it is still empty then, its folds need more light from the side of the suns.

### Then
- the two red claims (limits stay as they are; they should turn green by 1);
- times: one in twenty, the way out first (+3.1); two pictures giving way to each other need no soft look at their rim if they are crisp and wide enough;
- `check-omega-nebula-live` to its end, and `npm run verify` as one command;
- the stutter at 0.43 rolling out, picture by picture; the way in at 480 x 258; the memory ride.

**READY means:** both films (cloud 0 and galaxy 3), the same flights, every picture's sharpness beside today's page; no film in the repository (they are handed over); and one still, 600 x 323, at each stop. The film may go to the owner when I can't tell at any moment that the new one is the softer of the two.

## 04:17Z, 26 December: STANDING STILL, a goal of its own for round 7 (after its points 1 and 2)
I had the page of round 6 rendered as it stands when the wheel is let go: all four clouds, fifteen stops, after 1.4 s and after 5.4 s, with the truth of that same moment. (`round7/standing-1.4s-5.4s-truth.jpg`: cloud 0 at 0.60, cloud 2 at 0.45, cloud 3 by its star; left to right 1.4 s, 5.4 s, truth. The tool: `Temp/NEBULA-LOOK/rest-look.cjs` on claude/nebula-restlook-1226, a branch for looking, never to be joined.)

**Good: the stars.** They stand in the black in all four clouds, the band and the suns too, 88 to 107% of today's in the same places. Nothing to do there.

**Not good: it doesn't come to rest.**
- **It goes back.** Cloud 3 by its star is crisp after 1.4 s and frosted glass after 5.4 s. Cloud 2 at 0.45 is softer after 5.4 s than after 1.4 s.
- **It isn't there after five seconds.** Cloud 0 at 0.60 stands in blocks, with dark upright slits in the violet hollow that the truth doesn't have. Cloud 1 at 0.60 is still haze where the truth has threads.
- What I think is behind it, not proved: the view goes on circling the star when the wheel is let go (about a sixth of the picture's width in those four seconds), so a fine picture is worn before the next is made, and a quick soft one steps in.

**The goal,** at the laptop's pace, 600 x 323, all four clouds, four stops each, measured as in `film-told.cjs` against the truth (fine threads, blocks of 4 cells):
1. two seconds after the last turn of the wheel: at least half;
2. four seconds after it: at least 65% (that's what your four good stops have already);
3. **from there on never under it again for as long as one stands, thirty seconds long:** the next fine picture has to be up before the one that stands is worn. A quick one never takes the place of a fine one while the wheel is still.
If a stop can't be brought there, say which and why, rather than an average.

**In the report please keep apart what is truth and what is page.** The stills `end-cloud-*.jpg` said "as built" and are the truth, the gas alone, without stars; two of us took them for the page. READY's stills are the page's own, after four seconds of standing, with the truth beside them.

## 05:36Z, 26 December: 7.3 looked at (f9efa8e41); no bricks
**The frosted glass is gone. That's the greatest step this lane has made,** and in two hours. I had the page rendered on the flight of the film (clouds 0 and 3, sixteen moments each) and standing still (all four, after 1.4 and 5.4 s). Black space, torn walls, cloud 2 at rest close to its truth, and from afar the finished cloud again. By my own measure of sharpness cloud 3 holds what was asked at every moment, cloud 0 at twelve of sixteen (by blocks of 4 cells; the other four, 3.5 to 6.5 s, have 72 to 74%). 7.4 and 7.5 I haven't seen yet; they're being rendered now, so leave out whatever is mended already.

### 1. BRICKS: what now stands where the glass was
While one moves, a quick picture's dots lie as clean rectangles with straight edges, some four to eight cells wide. A torn edge becomes a flight of steps, the veils become masonry. (`round7/bricks-today-and-7.3-14s.jpg`: the same 260 cells at 14 s, today's page left, yours right.) Today's page has coarse dots too, and nobody sees them as squares, **because their edges are frayed:** which of two neighbouring dots a cell takes its colour from is decided by the scatter, the more evenly the nearer it is to the border between them.
- So: no blending of tones (that was the glass), but a border scattered between neighbours, over about half a dot's width on each side.
- It costs a lookup, no work for the helper. If the laying has a kernel for it already (today's dots go through one), take that.
- *The measure:* how much of the picture's steps from cell to cell fall on straight lines of three cells or more, level or upright, beside today's page at the same moment: no more than a tenth over it. And sharpness as before, not to be lost over it.

### 2. It still goes back at rest: cloud 3 by its star
After 1.4 s fine, after 5.4 s in bricks (`round7/seen-7.3.jpg`, the lowest pair). The quick one must not take a fine one's place while the wheel is still: point 3 of "Standing still".
Cloud 0 at 0.60 isn't through after 5.4 s either.

### 3. The dust before the star: folds, not a lighter brown
At 5.5 s (same sheet, top left) it's now a lighter, even brown, and as empty as before. More light everywhere doesn't draw a fold; what draws it is the difference: lit on the side towards the suns, black in the crease. Rather take half of that light away again and give it to the slopes. If from that near there truly is nothing in it to be seen, say so with a truth beside it, and I'll accept it as it is.

### 4. Level streaks right of the star, 7.5 and 8.5 s (same sheet, top right)
The bright fold is pulled sideways into level lines. If the bricks' cure takes them along, good; if not, it's one depth seen from too far off.

**Everything else as it stands in round 7.** For me this order: 1, 2, 4, 3.
