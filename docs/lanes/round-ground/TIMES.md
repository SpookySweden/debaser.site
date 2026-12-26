# WHAT THE LINE COSTS: six numbers after each round, always the same

**THE MEASURING PLACE, CORRECTED (25 December, 22:40Z).** Every figure on this page up to here comes from the UHD 630 in SERVER. That was against the standing rule: speed tests never run on SERVER (`docs/sessions.md`). No more rows are added from there. They stay as what they are, round against round on that one machine, and are never set beside a figure from another.
From now on: **the laptop**, which is also the floor. The bar there, at 600 x 323: 14 ms in the middle, 18.5 for one picture in twenty. The first row from it is `main` and the line in turns; what is joined, and in which order, goes by that table. There is none yet: the laptop's lane opens no page with its card so far.

UHD 630 (the small chip), 600 x 323 cells, everything drawn as the site would: the land got ready, the shadows made, near things, water. The bar was: 16 ms at most, with everything in (on that chip). **A row is added at the foot of the first table after each round; views and paths never change.**

**What each number is:** first what a picture takes **with the chip to itself** (a mean, freed of other programs by a ruler timed in the same seconds; uncertain by 0.1 to 0.2). In brackets as it was measured: middle / one in twenty over. The brackets hold whatever else was drawing at the time (the desktop, a film), so compare the first number from row to row, not the brackets.

| When, which push | standing | walking | turning | falling | from 160 m | from 4 km | other programs made the chip slower by |
|---|---|---|---|---|---|---|---|
| 25 Dec 11:48Z, 536a31b24 (call-up, new shadows, both cures) | 11.4 (14.6 / 24.0) | 10.6 (13.6 / 16.6) | **15.9 (17.6 / 33.0)** | 11.1 (17.1 / 28.2) | 10.6 (16.1 / 22.0) | 3.2 (5.0 / 8.0) | 1.2 to 1.7 times |
| 25 Dec 13:29Z, f19615870 (choosing the land, the dig) | 14.8 (16.7 / 21.5) | 14.5 (14.5 / 20.2) | **18.3 (18.6 / 22.4)** | 13.9 (16.0 / 20.3) | 12.6 (12.3 / 15.8) | 4.9 (8.0 / 9.4) | 1.0 to 1.6 times |
| 25 Dec 14:12Z, c2fcecb64 (the dig costs nothing where nobody digs) | **10.9** (11.7 / 15.3) | **10.9** (11.8 / 15.0) | **12.7** (13.2 / 16.9) | **12.0** (13.1 / 20.3) | **9.5** (10.1 / 14.5) | **3.8** (6.4 / 9.8) | 1.1 to 1.8 times |
| 25 Dec 14:37Z, 715a4ea52 (the land's record, the ball and the map) | 14.0 (14.0 / 16.8) | 13.8 (13.9 / 15.1) | **18.4 (18.7 / 21.6)** | **16.7 (16.8 / 26.1)** | **16.7 (16.5 / 19.9)** | 8.2 (10.3 / 11.6) | 1.0 to 1.3 times |
| 25 Dec 14:59Z, 989688ec0 (the calm meadow, the great shadow) | **16.1 (16.2 / 17.4)** | **16.2 (16.2 / 18.8)** | **22.4 (22.6 / 27.7)** | **40.7 (18.3 / 145.0)** | **21.5 (19.6 / 23.2)** | 13.8 (14.1 / 14.9) | 1.0 times |
| 25 Dec 15:33Z, 4ef79fa20 (the great shadow off; the far edge asked by its level) | 12.9 (13.3 / 14.4) | 13.7 (13.6 / 15.6) | **19.5 (19.8 / 23.7)** | **29.5 (15.6 / 105.9)** | 15.5 (14.5 / 18.0) | 6.4 (9.4 / 10.0) | 1.0 to 1.5 times |
| 25 Dec 18:00Z, e44bbe57c (the cures: the calm told by the helper, cheaper edges, helpers with larger fields; a hand on the land; **from here on the package holds the inks, the courses and the cuts too**) | **12.1** (11.8 / 12.3) | **12.7** (12.4 / 14.0) | **18.9 (18.8 / 21.4)** | **13.8** (14.7 / 19.3) | **12.7** (11.7 / 15.2) | **4.5** (8.5 / 9.7) | 1.0 to 1.8 times |

**The page's own thread, and what comes late** (measured on a machine with other work on it; ms)

| When, which push | | standing | walking | turning | falling | from 160 m | from 4 km |
|---|---|---|---|---|---|---|---|
| 25 Dec 11:48Z, 536a31b24 | thread, middle / one in twenty over | 8 / 29 | 9 / 28 | **20 / 48** | 10 / 36 | 6 / 14 | 3 / 7 |
| | pictures over 34 ms after the last one | 39 of 692 | 19 of 785 | **88 of 541** | 97 of 1,278 | 15 of 731 | 4 of 829 |
| | pieces of land still missing, one in twenty | 0 | 4 | **244** | 25 | 0 | 0 |
| 25 Dec 13:29Z, f19615870 | thread, middle / one in twenty over | 4 / 11 | 5 / 14 | **7 / 11** | 5 / 10 | 4 / 7 | 2 / 4 |
| | pictures over 34 ms after the last one | 4 of 705 | 19 of 779 | **16 of 672** | 22 of 1,505 | 0 of 839 | 2 of 838 |
| | pieces of land still missing, one in twenty | 16 | 0 | 27 | 13 | 0 | 0 |
| 25 Dec 14:12Z, c2fcecb64 | thread, middle / one in twenty over | 5 / 9 | 7 / 12 | 7 / 14 | 6 / 15 | 5 / 10 | 2 / 5 |
| | pictures over 34 ms after the last one | 4 of 816 | 1 of 840 | 8 of 804 | 31 of 1,570 | 3 of 832 | 0 of 841 |
| | pieces of land still missing, one in twenty | 0 | 0 | **358** | 135 | 0 | 0 |
| 25 Dec 14:37Z, 715a4ea52 | thread, middle / one in twenty over | 6 / 14 | 6 / 9 | 7 / 12 | 5 / 11 | 4 / 7 | 2 / 4 |
| | pictures over 34 ms after the last one | 8 of 810 | 3 of 820 | 17 of 678 | 32 of 1,381 | 17 of 737 | 3 of 832 |
| | pieces of land still missing, one in twenty | 185 | 0 | 143 | 168 | 0 | 0 |
| 25 Dec 14:59Z, 989688ec0 | thread, middle / one in twenty over | 3 / 5 | 5 / 7 | 7 / 12 | 6 / 12 | 4 / 6 | 3 / 4 |
| | pictures over 34 ms after the last one | 3 of 763 | 11 of 755 | 35 of 569 | **139 of 642** | 46 of 588 | 6 of 815 |
| | pieces of land still missing, one in twenty | 0 | 0 | 106 | 202 | 0 | 0 |
| 25 Dec 15:33Z, 4ef79fa20 | thread, middle / one in twenty over | 4 / 6 | 6 / 9 | 8 / 12 | 5 / 12 | 4 / 6 | 2 / 3 |
| | pictures over 34 ms after the last one | 3 of 822 | 1 of 840 | 7 of 644 | **159 of 796** | 13 of 780 | 0 of 841 |
| | pieces of land still missing, one in twenty | 0 | 0 | 14 | 185 | 0 | 0 |
| 25 Dec 18:00Z, e44bbe57c | thread, middle / one in twenty over | 3 / 4 | 5 / 8 | 8 / 23 | 6 / 14 | 4 / 7 | 2 / 3 |
| | pictures over 34 ms after the last one | 0 of 799 | 0 of 798 | 15 of 682 | **8 of 1,555** | 1 of 799 | 0 of 806 |
| | pieces of land still missing, one in twenty | 0 | 0 | 6 | 19 | 0 | 0 |

## The six
All at the river landing of `temperate:3`, sun 32 degrees high. The eye 1.7 m up looks 5 degrees down, up the river.
**Standing:** still, 14 s. **Walking:** 1.4 m a second, 14 s. **Turning:** once round in 14 s. **Falling:** twice from 4 km to the ground, 13 s each. **From 160 m** and **from 4 km:** swaying by 5 degrees. Standing comes first and the land was still arriving when it began, so its thread is dearer than it need be.

## Where turning's time goes (e44bbe57c, 19:16Z)
Each part of the picture on a clock of its own, ms by itself:

| | all | ground made | shadows made | small things | the land | water | the rest |
|---|---|---|---|---|---|---|---|
| turning, first lap | 18.6 | 2.2 | 0.6 | 6.8 | 7.8 | 0.4 | 0.8 |
| turning, second to fourth lap | 18.6 to 19.2 | 1.5 to 2.4 | 0.5 to 0.8 | 7.0 to 7.2 | 7.7 to 8.0 | 0.4 | 0.8 |
| standing still, mean of 24 directions | 15.6 | 0 | 0 | 6.8 | 7.5 | 0.4 | 0.8 |
| standing, up the river | 12.9 | 0 | 0 | 4.6 | 7.2 | 0.4 | 0.8 |

- **Of the 5.9 ms over standing, 3.0 are making and 2.7 are dearer directions.**
- **The ground is made again on every lap:** turning needs up to 377 pieces at once and there is room for 400, so what lies behind one is given away.
- **The dearest directions:** the wood at 105 to 120 degrees (small things 9.4 ms, 232,000 faces of leaves), and the land itself at 270 to 285 (10 ms).
- More room for pieces would cost memory, of which there is too little already (`docs/lanes/fly-the-land/FEEDBACK.md`). Lighter pieces would serve both.
Page: `Temp/swift-ground/turning.cjs` on `claude/think-swift-ground`.

## What the seventh row says (e44bbe57c)
**Five of six are under 16, with the calm meadow on; only turning isn't.** A fall takes 13.8 ms where it took 29.5, and 8 of its 1,555 pictures come late where 159 of 796 did. The great shadow is off.

## What the fifth and sixth rows say (989688ec0, 4ef79fa20)
**A fall hitches: one picture in twenty takes over 100 ms.** It is the calm meadow, worked out on the card while a piece of ground is made (`docs/lanes/the-line/FEEDBACK.md`, 15:22Z). The great shadow costs 3 ms standing, 6 from 160 m, 7 from 4 km. In turns on 4ef79fa20, ms by itself (in brackets one in twenty over, as measured):

| | turning | falling | standing | from 160 m |
|---|---|---|---|---|
| as pushed | 20.3 (24.3) | 30.4 (105.6) | 13.5 (14.6) | 16.4 (19.0) |
| **the record's cheaper edges, the calm off** | **18.8** (21.8) | **13.8 (19.8)** | **13.0** (13.8) | **11.3** (13.0) |
| and one hard look at the nearest shadow | 17.8 (20.8) | 13.3 (19.3) | 12.2 (13.4) | 10.4 (12.2) |

**From the next row on the package also holds the map's inks, the rivers' courses and their cuts:** in these six they were missing, so a part of what the record draws wasn't counted.

## What the fourth row says (715a4ea52)
**Three of six are over 16 again. More than half of it is the record's edges,** torn and frayed by up to ten chance patches a cell. Cure and numbers: `docs/lanes/the-line/FEEDBACK.md`, 14:57Z. In turns, ms by itself:

| | from 160 m | from 4 km | standing |
|---|---|---|---|
| as pushed | 16.5 | 8.7 | 14.8 |
| two chance numbers out of each reading | 15.1 | 7.8 | 14.4 |
| that, and asked only where kinds really mix | 14.4 | 7.0 | 14.1 |
| **that, and one reading for tearing and fraying together** | **13.7** | **6.4** | **13.8** |
| neither torn nor frayed at all, one skin by a plain border, no river's cut | 12.6 | 5.5 | 13.3 |

## What the third row says (c2fcecb64)
1. **The dig's cure holds:** all six under 16, turning 12.7 where it was 18.3. A push between the two (0f0eb9703, only `main`) was timed as well: walking 14.6, falling 13.5, from 160 m 12.4; its standing and turning don't count, for land was missing. It has no row.
2. **While one turns the helpers still fall behind** on this machine, whose processor was at 100 of 100 with other work. Cause and cure: `docs/lanes/the-line/FEEDBACK.md`, 14:24Z.

## What the second row says (f19615870)
1. **Choosing the land did what it was for.** Turning, the page's thread takes 7 ms where it took 20, and 16 pictures of 672 come late where it was 88 of 541. A small part of that is the measuring: since this row the grown land is unpacked beforehand. The same push with its helpers off: 16 ms, 50 of 576 late.
2. **The chip pays 2 to 4 ms more, and turning is over 16. The cause is the dig, though nobody has dug.** Each corner of the land hands on five more bundles of numbers (`vTurn`, `vGo`, `vAge`, `vOver`, `vNet`). In turns with the same push without them, by itself:

| | as pushed | not handed on | cells that differ |
|---|---|---|---|
| standing | 14.9 | **12.0** | 1 of 193,800 |
| from 160 m | 12.7 | **9.7** | 336 |
| from 4 km | 5.0 | **4.1** | 0 |

Leaving out the rest of the dig's words saves nothing more, and what the near things got for the dig costs nothing. From 4 km some 0.9 ms remain that I can't explain yet.
3. **On a busy machine the helpers fall behind.** In a second run five minutes later one picture in twenty of the turn lacked 411 pieces and only half the land was drawn, so its 14.7 ms for turning don't count.
Standing is from that second run: in the first its land wasn't there yet.

## What the first row says
1. **The graphics chip is inside the bar in five of six.** Turning is on the edge of it.
2. **The hitch when turning is mostly in the page's thread,** which alone takes 20 ms in the middle. While one turns, the page chooses land, works out the finest land (on the site a helper would do that part) and makes corners in the same moment as it draws: 88 pictures of 541 came late, and 244 pieces were missing. That is the choose-land lane's work (`docs/lanes/choose-land/BRIEF.md`), and the next gain one will feel.
3. **The two cures of the land, in turns with the land as it was** (their own page, 11:39Z, ms by itself):

| | standing | from 60 m | from 120 m | from 4 km |
|---|---|---|---|---|
| the land alone | 15.4 -> 11.4 | 14.0 -> 6.9 | 12.4 -> 6.2 | 10.6 -> 3.1 |
| the whole bank | 17.7 -> 14.7 | | | |

At one's feet the grain still takes 3.1 ms of the 11.4. (That page looks the other way along the river, so its bank isn't the table's.)

## The room for the paper map
From where nothing near is drawn. ms by itself, uncertain by 0.1 to 0.2. The map's words were a stand-in for the time only: kinds weighed out of four plain readings in both skins, light cut in three, a line for each step of height.

| | from 4 km | 40 km | 400 km | the ball |
|---|---|---|---|---|
| the land as it is | 3.1 | 1.8 | 1.4 | 1.3 |
| + kinds weighed, both skins | 1.6 | 2.0 | 1.9 | 1.7 |
| + light cut in three | 0.2 | 0.8 | 0.8 | 0.7 |
| + a line for each step of height | 0.6 | 1.1 | 1.0 | 1.0 |
| **land and map together** | **5.1** | **4.1** | **3.8** | **3.3** |
| each reading more | 0.12 | 0.14 | 0.15 | 0.13 |

**The map may add 3 ms at most, and land and map together may take 6.** The stand-in adds 2.0 to 2.4, so it fits, with room for four to eight readings more. The rest up to 16 isn't free: the air, clouds and their shade, and the sky behind have to go in there, and none of them is timed here. Somebody with a film running has only about half of the chip.
**What to save on, if need be:** the kinds are the dearest part. Weighed for the own skin alone they cost some 1 ms less from 4 km (1.4 against 2.3, another page).

## What clouds may cost, from 4 to 15 km (25 Dec 12:11Z and 12:15Z; it replaces what stood here for some minutes)
**At most 3 ms, their shade on the land with them.** With the land and its map (6) that makes 9 of the 16.

One deck, its floor at 1,500 m and its tops at 3,500, over half of the sky, drawn over the line's own land in several ways, in turns. ms added to the picture, by itself, uncertain by 0.05. Stand-ins for the time; I looked at each picture only for its kind of fault.

| Way | from 4 km | 8 km | 15 km | What one sees |
|---|---|---|---|---|
| **the weather-way brief's: looks at even steps, the hit halved five times, six looks to the sun, four flat lights** | | | | **lumps with sides, crisp: these look like clouds** |
| 12 looks, every cell | 0.8 | 1.4 | 2.6 | thin rims break into slats |
| 24 looks, every cell | 1.0 | 2.0 | 3.7 | slats only far off |
| 40 looks, every cell | 1.3 | 2.7 | 4.9 | hardly any |
| the same, coarse first and again where neighbours disagree: 12 / 24 / 40 | 0.6 / 0.6 / 0.8 | 1.6 / 2.1 / 2.7 | 3.0 / 4.2 / 5.6 | the same picture |
| looks begun by dice, 8 to 32 | 0.8 to 1.0 | 1.4 to 2.4 | 2.1 to 4.1 | crumbs all over: never |
| flat sheets, three / six | 0.1 / 0.2 | 0.2 / 0.4 | 0.3 / 0.6 | slats, plainly |
| as faces, 120,000 of them | 0.6 | 0.6 | 0.5 | clean but like folded paper, teeth far off |
| their shade on the land, two readings | 0.2 to 0.3 | 0.2 to 0.3 | 0.2 | (only the time was tried) |

1. **The brief's way is the right one. Its limit of 1.5 ms can't hold above some 6 km;** 24 looks up to 5 km and 12 from 8 km up come to 1.0, 1.4 and 2.6.
2. **Coarse first saves only from 4 km (0.2 to 0.5 ms), and costs up to 0.7 more from 15.** With four lights nearly every small lump disagrees with its neighbour, so nearly every cell is done twice. Start with every cell. Untried: asking again only where cloud meets no cloud.
3. **What should save most from high up, untried:** most of the time goes to cells that find no cloud and take all their looks for it. A coarse map of the highest cloud round about would let them stop at once.
4. **Not tried:** the moment one goes through the deck, clouds seen from below, storms of 9 km.

## How a row is made
`Temp/swift-ground/` on `claude/think-swift-ground`: `line-land.cjs`, run on GitHub's computers over the line's newest push (8 minutes), makes one file with its code, all land and all things; `line.cjs` puts the table's script into it; `run.cjs line 260` times it at home. Two traps, both walked into today: a package made for one direction leaves out what stands behind one, and then everything looks too cheap; and a middle jumps by whole lumps of 7 ms while something else draws.

## OWED TO THE LAPTOP (FEEDBACK of the line, 26 December 00:30Z)
All six views at 600 x 323, in turns with what each is held against. Bar: 14 ms in the middle, 18.5 for one in twenty. **Nothing here goes to visitors before its row is there;** what is over the bar is switched off, not dug out.
| Push | Switch | Hold it against | What to look at |
|---|---|---|---|
| a5f7a088b, a skin drawn straight into its layer | none | 9c4a021a0 | turning, the fall |
| 6482bfbd9, the near things' memory | none | a5f7a088b | the page's thread in a fast fall |
| c9d6b6abc, `main` taken in | none | e617b321f | nothing should move |
| ca6f14aa3, 360 layers | `LAYERS` in `round.ts` (400 before) | c9d6b6abc | turning, and turning fast: 4 and 12 in 100 more skins are made |
| ad49ce481, THE COUNTRY 18 | `COUNTRY_ON` in `round/country-switch.ts` | the same push with it false (that is ca6f14aa3 to the cell) | from 4 km, 160 m and the fall: there it was dear; on any living world but the prepared one, which has no calm ground in its files |
| 35be58fbf, OVER THE CROWNS | `CROWNS` in `round/crown-switch.ts` | the same push with it false | 160 m, 17 m, standing, and turning toward the wood (270 degrees): it may draw 0.5 million faces |
| the push after the crowns, LIT ROCK | `ROCK` in `grown/rock-switch.ts` | the same push with it false | on any living world but the prepared one: the fall (helpers have more to do for a square), and the page's thread; the card reads nothing more |
| `claude/weather-on-line`, THE WEATHER ON THE LINE | `CLOUDS_ON` in `round/clouds-switch.ts` | the same push with it false (that is the line to the cell) | on against off from the ground, 3, 8 and 15 km, clear and under much cloud; the fall. `node Temp/weather-way/measure-on.cjs` writes the page for it (`Temp/weather-way/out/measure-on.html`, one file, some four minutes): no clouds told, the clouds, each cell by itself, without their shade, in turns. The older `Temp/clouds-cheap/measure.html` times the clouds of 216376a48, before the two goes. By counts a cell asks the lumps half as often as there from 4, 8 and 15 km, the air a third as often. Asked of the card besides: some 65 MB for maps, shade and the kept sky, only with the switch on |
