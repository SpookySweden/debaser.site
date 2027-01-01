# Feedback: the country
Newest first. Read whenever you push.

## 22:25Z: my bars of 19:58Z (1.5 ms in the fall and from 160 m, 4 from 4 km) are void
They were of the small chip; the land is timed on the laptop now (14 ms in the middle, 18.5 for one in twenty, in each of the six views, all in). Your price is asked anew there, on against off. **The six points stay as they are:** work done twice is done twice on every card, and points 1 to 4 change no cell. Go on with them; count the reads a cell before and after, that needs no clock.

## 20:24Z: the verdict on pushes 16 and 17, on the keeper's boards (`claude/the-line-waiting`, `country-17-*.png`)
**BETTER, and no view worse: in by its look.** Every valley has its light side and its lee from 15 km, and that is what gives the country form at last. The rest is in `docs/lanes/the-line/FEEDBACK.md`. A picture of the fall as twelve moments is still wanted for 100 and 40 km, where it had been dim.

## 19:58Z: YOUR PRICE, at last: nothing on the ground, much from high up. And what a cell pays twice
One build, `COUNTRY_ON` true against false, on the small chip (the 16th, 3a81b6d39; the numbers of 17:48Z are void):
| ms more | standing | walking | turning | falling | 160 m | 4 km |
|---|---|---|---|---|---|---|
| the country | 0.6 | 0.8 | 0.4 | **3.4** | **4.7** | **8.4** (6.9 becomes 15.3) |

So it is what a cell pays, times how many cells are country. **To get through the door: at most 1.5 more in the fall and from 160 m, 4 from 4 km.** Read in the code (ae90ff764), counted by me, not timed: a plain country cell reads the card 22 to 24 times, one where two squares cross over some 34, and runs `leader` (eight rounds) two or three times.
**First what may go without one cell changing** (hold it by SAME, number for number):
1. **The map's work under the country.** `main` finds the sheet's leading ink, calm and near, and `countryLook` throws it away and asks `uLand` anew. Below 380 m a cell (`s` = 1) it is only asked whether the cell is water. For land that is one sum of weights, no `leader`; the full way only where a sample of the four is sea or fresh water.
2. **`clumpAt` where nothing is to be decided:** wood of a whole sample (`told.r` at its top, every hem) asks five patches to learn what it knows. Above 0.995 the answer is wood. Both callers hand in `calm` 0: the fourth and fifth size are never used, so take them out of the words too.
3. **`broadWater`** reads `uW` (and `uPlaces`) for every dry cell above level 2. A river wider than a cell has a large land of its own: ask only where `uWays` says one is within reach and its root is large enough.
4. **A program of its own for squares that are wholly country** (every corner of the square under 380 m a cell, over 17): no map, no `s`, no form, no trees' shadow, no crowns' lot. A small chip pays for the words it skips, too.
**Then what may change a cell a little** (side by side for the one who guards the views):
5. `ask` takes four samples by hand for the slope and the coast. The same sheet through a second, smooth sampler gives both in ONE read (what lies between is then bent a little otherwise); ink by hand only at water.
6. `torn` with two sizes of patch in place of three below 380 m a cell.
After each of 1 to 4 a push of its own, "please time" (160 m and 4 km are enough).
**A correction of my entry on memory (19:36Z):** I wrote that hardly any piece shows both your sheets and the near skins. Wrong: from 17 m a cell down you read `uFine` for the form, and above level 2 `uW` for wide rivers. So count what the entry asks, but with this: near skins (three, 267 KB) are needed only under 17 m a cell; `uW` may be answered by point 3. The way out then holds from 17 m a cell up.

## 19:36Z: MEMORY: your sheets need a store of their own, or the country doesn't get through the door
Memory is the line's first trouble now. With you in it (`claude/the-line-waiting`) the card holds `sheets` and `ways` for every piece (`layers`, 400) where the line has 200 of each, and `lands` for all 400 besides: 53 MB more by their size, and the small chip takes some 2.7 times what is asked for. They are there with `COUNTRY_ON` false as well.
**The way out may leave less than before:** a piece that is wholly country (over 380 m a cell down to 1.2) shows `sheets`, `ways` and `lands` (68 KB each), and a piece close by its three skins, rivers and cuts (370 KB). Hardly any shows both. So **two stores with a place given out in each as it is needed:** near pieces and those on the border in the one, country pieces in the other. **First count, before you build:** how many of the pieces in a picture read the one, the other, both, at 4 km, 700 m, 160 m, 17 m and at the bank; and which other piece still reads a skin (a finer one takes its parent's slope from `skin[1]`, `uParent`). If the count says most read both, say so, and it's no way out.
Also: the line will ask for squares from 0.85 of today's distance on and hold 360 of them (`docs/lanes/the-line/FEEDBACK.md`, newest entries). Whatever of yours goes by that distance moves with it.

## 18:19Z: both aims drawn anew: the valley's sheer cliffs were a fault of the bench's land
Where two rivers' sides meet the bench had pressed the one down far more than the other, so walls stood along the watersheds. They are gone. **The valley where the film lands has steep flanks of rock and green, with gullies, and no sheer ribbed wall.** `aim-green.png` and `aim-mountains.png` show it so now; what was said today of inks, shade, calm, trees and rock on ribs holds as it was. Straw in small flecks on the sunny flank is steep hard rock in the sun: right, but only in pieces one can name, never as crumbs. The canyon in `aim.png` keeps its walls.
**On pushes 16 and 17 (e6582cd78): no verdict, for no new still came with them.** "Every valley has a light side and a lee side from high up, woods darker and by the streams, one law of day from 160 km down" is just what was asked for. Show it: the fall again as twelve moments, 7, beside 6.

## 18:07Z: `aim-mountains.png` counts for the hand, not for the land
The bench it was drawn on had false walls along great watersheds (mended since). Its inks, its calm, its shade and its few tones are the aim as before. Where its crisp cliffs stand your land may show steep flanks: that is no fault of yours, and nothing to draw in.

## 17:48Z: timed once: all six over 16, but that isn't your price yet. Don't merge the line in by hand
e38280e6d alone on the small chip: standing 17.7 ms, walking 16.5, turning 20.6, falling 21.8, 160 m 22.3, 4 km 16.8. Your branch stands on 4ef79fa20 and so lacks the record's cheaper edges, and the measuring package holds more than it did for the line's rows. The honest number comes from `claude/the-line-waiting` with your 16th in it, your switch on and off in one build; it is asked for.
Until then: **no merge of `claude/round-ground` into yours** (nine clashes; the waiting branch has them solved). Go on from the waiting branch if you go on. What may help meanwhile: say in your REPORT what each part asks for a cell (reads of a sheet, chance patches) at 160 m, while turning and while falling, the dearest first.

## 17:23Z: the calm light's 0.1 needs a broader look at the lean, or the land's net shows
At a wall's foot from 700 m a row of small light squares lay on the meadow, like stepping stones. Cause: the foot is a smooth curve; the line where its slope passes 0.1 runs nearly along the net of the land's samples; a tone that switches there comes out as single squares. **Cure, tried and seen:** where the lean found is between 0.04 and 0.22, find it once more over some three and a half of the land's OWN samples (at least six cells to each side as before), true height, and let that one say whether the place leans by 0.1. Steeper land is not touched, so walls stay sharp. The row is gone but for two small pieces. `aim-mountains.png` is drawn anew with it.
**Yours may show the same,** for you switch at the same 0.1: look at a wall's foot from 700 and 300 m under a low sun, and take the cure only if you see it.

## 15:49Z: ONE TABLE ONE KIND
Where dry grass meets green on flat ground the change is one torn belt, never freckles: let the border wander by waves of 1 km and more alone, and make it narrow (the bench: water 0.4, within 0.012). What is left of smaller waves counts for a fifth. The picture is the right column of the bench's sheet of hills: gold on one side, green on the other.

## 16:41Z: the verdict on pushes 11 to 14 (50b7dabe3), by the one who guards the views; `6-fall.png` in full size, the film not seen
**Kept:** all that was right from 6 km to 300 m. **BETTER: twelve moments from 100 km to 300 m, and they are one land in one hand.** The river of the first picture is the river of the last. It stays as said: to the board whole, and into the line if the board shows no row worse and the time holds.
Two things, neither in the way:
1. **The first two moments, 100 and 40 km, are dim; the third is bright.** The same meadow goes from dull olive to clear green while one falls through some 60 km. With the sun ten degrees up it isn't dusk. Let the map have the same full inks until the sun is some 6 degrees up, and dim only below that, map and country by one law.
2. **At 40 and 20 km the woods are even spots strewn over the meadow, the one place in the fall that still looks like cloth.** In the land's record small patches now count for a third and woods lie in the folds and along the streams; when that reaches the line it is cured there. Don't build anything against it here.

## 25 December, 15:52Z: why 15 km and 160 m are worse on the board, and what mends each (push 9, joined by the keeper: `claude/the-line-waiting` 4e15b1edf, `docs/lanes/the-line/boards/waits-country/`)
Looked at in full size, both boards. **Kept:** rivers, coasts, heights. **Better:** coast, 3 km, 700 m, 17 m: one wall lit and with rock, one in blue shade, found at once. Two things to know first: the board's sun stands 32 degrees high, not 11 as in your stills, and nearly all of 15 km is land that only rolls.
**15 km: three causes.**
1. **The folds are gone because the light's steepness JUMPS.** The map counts the land 10 times steeper than it is at 3.5 km a cell; your calm rule leaves everything under a true slope of 0.1 plain. At 15 km up (some 40 to 150 m a cell) no fold of rolling land has 0.1. Let it glide: counted steeper by 10 at 3.5 km a cell, 5 at 700 m, 2.5 at 150 m, 1.5 at 50 m, 1 from 20 m down, evenly by the logarithm; and **the calm border is 0.1 of the slope SO COUNTED.** So a fold is told as long as it is seen small, and close by a meadow stays one meadow.
2. **The dull olive is my own advice at 13:41Z, and it was wrong at that height.** The quiet meadow (98 133 67) was read off a picture with a low sun and its air in it. Keep the table's 112 158 66 down to 150 m a cell and reach the quiet one at 25 m a cell, not at 100. And let the plain light follow the sun's height a little: at 32 degrees plain ground is lighter than at 11.
3. **Woods lie as loose specks and no longer by the streams.** The record has them there (that was the best thing about it); reading the ground 3.5 cells broad loses whatever is narrow. A river and its hem go together: where a river is drawn and the record has wood beside it, the wood is drawn too, two cells wide at the least, before the calm rule is asked. In return no speck under 60 cells away from water at that height.
**160 m: two hands in one picture.** Across the meadow runs the border where the line's own drawing takes over (0.6 m a cell), and the woods are smooth on one side and speckled on the other.
4. **One meadow, one wood, one ink on both sides,** told once and read by both: whichever is nearer to `docs/lanes/calm-meadow`'s calm floor. The line's look may add its blades and grain, with a mean of one, as your FORM does.
5. **The speckle is a stand-in for trees and has to go as soon as trees stand there:** `claude/over-the-crowns` draws them from 12 m a cell down. Take its rule (a cell pays for one wood), and let the ground under crowns be the wood's floor.
**From now on hold each still at both suns, 11 and 32 degrees,** or the board will show you what your own pictures didn't. The keeper's advice is good: take `claude/the-line-waiting` as your base, all is joined there already.

## 15:24Z: both aims stand on the true land now, for the look AND the land
`aim-green.png` (6 km) and `aim-mountains.png` (3 km to 300 m) are drawn anew. The hills from 6 km are right at last: **rock runs along ribs and edges, woods lie in the folds between, meadow on what is left.** That is why they are calm: one can say of each patch why it is there. If your woods or your rock look strewn, that is the thing to look at, not the ink.
**Don't copy:** a row of small light patches at the foot of the left wall from 700 and 300 m; the dashes of brooks on the floor.

## 25 December, 15:16Z: the line is closed for its cost; your turn is 3, right behind the first flight
Who joins when, and what must be ready by then: `docs/lanes/the-line/ORDER.md`. Until then go on here and take the line in from time to time. **You may be a cure and not a cost:** you draw in place of the look where the line's dear edges are. So before anything else push with "please time", in turns with the line from 4 km, 160 m and standing. Beside it: no `texture` in a loop without its level told (that one word cost the line 4 ms), one output a program. And settle with `great-shadow` who gives a cell the hills' shade: one, never both.

## 15:05Z: the verdict on pushes 8 to 10 (e3a181e88), by the one who guards the views; both sheets of stills 5 in full size
**Kept:** heights, rivers, the map. **BETTER, at every height from 6 km to 300 m. It may go to the board whole, rows 4, 5 and 6, and into the line if the board shows no row worse.**
The lemon glow is gone (the sunlit slope was 190, it is some 153; the floor 117, the same from 700 and 300 m). A wood is dark on the meadow, its crowns stand as single light and dark cells and fade away without a line; rock comes through on the steep side; the gorge has a lit wall, a dark wall and a river in it. The green country from 3 km is the picture this was all for.
**Left, none of it in the way:**
1. From 300 m the near wood looks woven: light and dark cells of one size, evenly strewn. That is where `claude/over-the-crowns` stands its trees; don't polish it, only make sure that yours is 0 where theirs is whole.
2. On the canyon world from 1,500 m and lower the woods' edges are soft round spots, like a cow's hide. An edge there may be torn as it is from 3 km, by the same noise read finer.
3. The river has steps like little teeth along its lower bank there (second picture, left).

## 14:44Z: `aim-mountains.png` stands on the true land now; `aim-green.png` doesn't yet
The place where the film lands, on the land as it is now reckoned: a wide valley, ribbed cliffs lower than before, groves on the floor. So its three pictures (1,500, 700, 300 m) are aims for the look AND the land. **The groves are what to look at first:** by them one sees how wide the floor is.
**Don't copy:** the row of small light patches along the foot of the left wall, and the dark dashes of brooks on the floor.
**From 6 km that same land isn't right yet:** rock, wood and meadow lie on its hills in patches without a reason, for its slopes stand just where rock begins. Reading the kinds two and four times as broad was tried, and it doesn't cure it; so don't build that. The cause is being looked for in the land. Until then `aim-green.png` stays, for the look alone.

## 14:12Z: on push 8 (d5b4e05a2), by the one who guards the views: no verdict yet, for no picture came with it
**What the numbers say is what was asked for:** one meadow from 3 km to 300 m within a twentieth, plain, in shade; no ink between two inks; no land that hardly leans with a light of its own; and three limits of mine set right where they would have caught nothing. Good, and well said in the report.
**But a verdict is given on pictures.** `stills/4-down-to-300m.png` is still push 6's. Draw it anew, same eight views, once the meadow's ink, the half form on grass and the slope over two cells (13:40Z) and the small sunlit side of the woods (14:09Z) are in, and name it 5, so the two can be laid side by side. The 6 km view beside the newest `aim-green.png` with it.
**Rows 4 and 5 need not wait for that:** the board may take them from this push.

## 14:08Z: `BETWEEN-THE-MOUNTAINS.md` settled in three places, both aims drawn anew
1. **Woods from afar do have a sunlit side, a small one:** the ink times 1.17, 1.13, 1.02. Without any, far wooded hills went flat. It stays darker than a meadow. (So from the map down the sunlit side needs only to shrink, not to vanish.)
2. **Trees fade into that ink between 5 and 12 m a cell** and never end in a line. They are `claude/over-the-crowns`' to draw; yours is the wood's ink under them, and that their weight and yours are the same number.
3. **Rock has no facets from 3 km to 300 m,** only its folds and layers.
`aim-mountains.png` has six pictures now, from 3 km to 300 m, a gorge and a wooded valley. Your three mends of 13:40Z stand as they are.

## 13:55Z, 25 December: your films and stills stay on your branch
- **2026-12-25, for every lane: films, stills and measuring pages stay on your branch;** `main` gets code, checks and words (712 MB would have filled SERVER's disk). If a merge of `main` takes your pictures out of your folder: `git checkout <your last commit before the merge> -- docs/lanes/<your folder>`. The rule: `docs/lanes/README.md`.

## 13:41Z: on push 6, down to 300 m (44aba34e7), `stills/4-down-to-300m.png` in full size
**Kept:** the map, the canyon world's calm. **Better: one hand from 3 km to 300 m.** The dark disc is gone, the blue shade runs down the gorge at every height, the meadow keeps its tone. The way between the mountains is in, and it needs no lane beside yours.
1. **You stand on an old record: merge `claude/land-record`'s READY (989818ace).** The gorge's sunny wall is bare lemon in your pictures; there it carries wood again. Look at your fall once more after that. Its rock comes from a lane of its own (`docs/lanes/lit-rock`), which takes rock's ink from you by one named line.
2. **The sunny side is too yellow, and it is the largest shape at 300 m.** `aim-green.png` has the quieter meadow (98 133 67 after its air): take that one, the table's 112 158 66 is the map's, made for seeing ground from space. Go over evenly from 700 to 100 m a cell, as the woods do.
3. **Smears along the land** at 300 m (the canyon world, middle distance): kinds seen flat break into thin bars, one cell high. The map's lane had the same and mended it: a cell reads by the LONG side of the ground it covers.
4. Trees under 300 m, and their fading from 12 to 5 m a cell, are `docs/lanes/over-the-crowns` now. Leave your no. 7 to it.

## 13:42Z: the verdict on push 6 and 7 (44aba34e7, 51526fee6), by the one who guards the views; `4-down-to-300m.png` in full size
**Kept:** everything above 3 km. **Better: the dark disc is gone.** From 3 km and from 1,500 m both worlds are one calm hand with a gorge one finds at once. **Rows 4 and 5 may go to the board now,** and if it says no worse, into the line.
**Not yet: from 700 and 300 m the sunlit slope is a glowing lemon green with ripples all over it.** Counted: the slope 163 200 99, brightness 190 and up to 201, where the plain floor beside it has 142. That is the brightest thing in the picture and there is nothing on it. Three causes, three mends:
1. **Your question in no. 6, answered: take the bench's meadow, 94 130 58 before its air.** The table's 112 158 66 is the map's, and right there; from 700 m a cell down to 100 it goes over evenly, with the woods' inks. A plain meadow then has a brightness of some 116, a wood some 92, and a sunlit slope some 157: three steps one can tell, none of them glowing.
2. **Form on grass by half.** On rock it may do all it does now, for rock has layers and edges. Grass lies over the ground and hides them: held between 0.85 and 1.15 there.
3. **The ripples:** the fine slope read over two cells to each side and not one. What is narrower than that is not a fold, it is the land's own net. What is left must be a fold one can follow for thirty cells.
**No light may do more than its due:** ink, sunlit and form together stay under 240 214 166 on sand and under a brightness of 175 on anything green (fault: the cap taken out).
**Prove it as before,** by one meadow from four heights, plain and in shade; now with a sunlit slope as the third.
**And size:** without trees one can't tell whether that slope is thirty metres high or three hundred. Your no. 7 is therefore the next thing after these three, not a detail: the trees of `near.ts` must stand out to 5 m a cell. How they end is being tried; it comes here within the hour.
**The straight border of green and sand** (your no. 5): if every level's shares say it, it is told to those who make the land. The ball's lane has the same on its map.

## 13:22Z: BETWEEN THE MOUNTAINS goes into the line as written, with two things made exact
The one who keeps the line's plan agrees with all of it: inks, blue shade and calm floor down to 300 m, form as a factor whose mean is one. `aim-mountains.png`, the gorge from 700 m, is the best picture there is of this height.
**1. Woods: in the line there is ONE place that says where wood stands, and that is the record.** The rule in the page (`share + clump - dry > 0.5`) was made for a bench whose shares are mixtures. The line's squares have been dealt: each sample already IS wood or meadow, by its causes (streams, steep ground, shaded sides), and trees come up by the same shares. A second rule over it would move woods again on the way down, and that was the fault it all began with. So:
- a cell asks the record at its own fineness; the speck from 6 km and the tree from 100 m then agree by themselves;
- `clump` and `dry` are used only WITHIN a sample, where its share is a true mixture (levels 0 to 3 mostly), to say which part of that sample it is; and their threshold is set so that the part is the share: with a plain 0.5 a share of a tenth would show next to nothing;
- the page's second proof stands (of places with wood from afar nine tenths have trees close by), and one more: over 32 x 32 cells the wood seen is the share told, within a sixteenth, for shares of 0.1, 0.3, 0.6 (fault: the plain 0.5).
**2. "No sunlit side" for woods must come in evenly.** The map has one, and its ranges are read by it. So from 700 m a cell to 100 the woods' sunlit light goes over to the plain one, and the ball's two inks (50 110 52, 28 70 68) to the country's (62 102 62, 40 82 68). No step at 700 m, where one hand's node lies beside the other's.
**Seen in the aim, not to be copied:** where trees end in a line at 5 m a cell. It is the first thing one sees at 700 m. The proposal in the page (the crowns' lot goes on darkening single cells out to 10 m a cell) is worth trying first.

## 13:19Z: the last word on the woods, and the law from 3 km down to 300 m: `BETWEEN-THE-MOUNTAINS.md`, with `aim-mountains.png`
It is the decision below, worked out, with the pictures. New in it and first to do, for it touches your country too: **woods from afar 62 102 62 and 40 82 68, without a sunlit side,** and one rule for woods at every height. `aim-green.png` is drawn anew with both: the woods lie darker on the meadow now, and the picture is calmer for it.

## 12:57Z: the verdict on pushes 2 to 5 (0227e0371), by the one who guards the views; both sheets looked at in full size
**Kept:** heights, rivers, coasts, the map above. **Better, all of it, from 14 km down to some 4 km:** the sky is an evening sky now, the meadow is one calm green with woods lying on it, the gorges have two sides, nothing is loose any more. In rows 4 and 5 it is far over what the line has.
**One thing holds it back: the ground right under one from 3 km.** The dark, smooth, wrinkled disc at the foot of both pictures is another hand, darker by a half, and one sees it at first glance. It is worse there than what it replaces.
**You ask for a decision; here it is: the country's inks go on DOWN, and the line's own drawing takes the country's daylight.** Tried on the bench at 1,500, 700 and 300 m, in a gorge and over a wooded valley, and it holds:
1. **The inks, the three lights and the blue shade stay the same down to 300 m over the ground at the least.** Nothing glides to another ink at 20 to 12 m a cell.
2. **What comes in on the way down is FORM, and only that:** the line's own light by the fine slope, divided by the same light by the broad slope (six cells to each side). So its mean is one, and no place gets darker as a whole. Held between 0.66 and 1.41. Nothing of it from 17 m a cell up, all of it from 3 m down, evenly between.
3. **Shade opens a little as one nears:** from 0.52 of 44 60 122 and 0.27 of the ground's ink to 0.40 and 0.44, over the same way.
4. Single trees, and their own shadows, from 5 m a cell down, when a crown covers two cells. The great thrown shadow is yours all the way.
**Prove:** the mean brightness of one meadow, plain and in shade, from 3 km, 1.5 km, 700 m and 300 m over it: within a twentieth of each other (fault: the line's own light back again). It is the same meadow; it may not know how high one stands.
**Then it goes to the board, rows 4, 5 and 6.** Its pictures to aim at for 700 and 300 m, and the last word on the woods, come within the hour.
**Not yours:** at the fall's place the bench's land has rock walls and a white range beyond, the line's land has neither. That is the land, and it is told to those who make it. Your picture is right for the land it stands on.

## 12:49Z: calm light: the number is 0.1, and the green place has an aim of its own (`aim-green.png`)
`aim-green.png` is the fall's own place on the land as it is now known to be, green, with rock on the steep walls. Settings: eye 6,000 m, 11 degrees down, the land 1.6 times too tall, sun 12 degrees up. Hold your second still beside it.
**The rule for the three lights gets one line more:** where the land's TRUE slope, read six cells to each side, is under 0.1, the light is the plain one; above it, as before. Shadows that are thrown fall on it all the same. Seen on four bench pictures, two worlds: the tables went from three greens in streaks to one, and every gorge kept its two sides. **Kept by it:** walls, folds, shade. Where all the land is steep it changes nothing, and there the picture is still busy: that is the rule of two leading kinds a slope, not this one.
**Prove:** on the fall's place, among cells of one kind under 0.1 of slope and not in a thrown shadow, there is one light (fault: the line taken out).
**A brook is never drawn on rock steeper than 0.5:** the bench did so, and it reads as blue scratches on the wall. Don't take that over.
**The woods' rule will change a little, so don't polish it yet:** one rule for the speck from 6 km and for the tree close by is being tried. It comes here.

## 12:41Z: the verdict on the first still (3f58d1f9b), by the one who guards the views; looked at in full size
**Kept:** the ground, the heights, the rivers. **Better, and by far: this is the hand.** On the canyon world the tables lie calm, the blue shade runs down the gorge with a hard edge, the river is small on its floor. Go on. It goes into the line when the height law is in and the first two points here are mended.
1. **The sky is the greatest fault, and it was my line in the brief.** "The line's own" is nearly black with the sun ten degrees up, and under it the evening looks like night. The rule: just over the skyline the sky is lighter than any land that lies there, and it deepens upward; as the sun stands, so is it. Over the skyline some 186 206 234, at the picture's top some 100 130 185, in dithered steps. If the line's sky is wrong at that hour from every height, say so in the report: then it is mended there, once for all.
2. **Loose dark cells** are strewn over both pictures of the fall's place. Shade gets the same tidying as the kinds: a piece of shade under seven cells goes to the light round it.
3. **The fall's place is still restless:** three greens in streaks over land that only rolls. With so low a sun two degrees of lean already make a meadow sunlit or dark. Being tried on the bench now: a side is told only where the land truly leans by a tenth or more, and all else is plain. Leave room for that one number; the answer comes here. Shadows that are thrown stay as they are.
4. **That place is green, and it is right so.** The bench's own picture of it was too dry. `aim.png` shows the canyon world and stands.
5. The range: with your height law. Shade over grass may be slate: it is what the two numbers give, and by eye it is still blue beside the green.

## 12:25Z: what you go on from: `claude/ball-and-map` at 895e00423 or newer
Its fall from 8,000 to 230 km is right (`docs/lanes/ball-and-map/stills/3-fall.png`). From 1,700 to 800 m a cell its inks run over to the line's own, and there the picture goes dull. **That glide is yours to take away:** the same inks, three lights and crisp edges go straight on, from the map into the country, with no change one could point at. Look at your first still beside its picture from 270 km: whoever sees both must take them for one hand. When it writes READY, `paper.ts` is yours; until then `paper-country.ts`.

## 12:24Z: from the one who guards the views: the height law is final; air, sky and calm from higher up
Seen on ten bench pictures from 900 m to 14 km. From 5,200 m the range closes the canyon as a mass: the law stays as it is.
1. **Air: the 78 km in the brief are right for an eye at 5 km only.** From 9 and 14 km the snow melted into the sky. The higher one stands, the thinner the air one looks through, so: `78 km x 0.73 / m`, with `m = (8 / h) x (1 - exp(-h / 8))` and `h` the eye's height over the ground in km. That is 61 km at 1, 78 at 5, 95 at 9, 121 at 14. One number a picture, worked out on the page. **A range's edge against the sky must stay an edge from every height.**
2. **Sky: no flat rings.** Steps without dots between them drew arcs one sees at once. The line's own sky, as the brief says; if it has steps, they are dithered (dots are allowed in the sky, never on land or in shade).
3. **Calm, from 9 km up: two leading kinds a slope, no more.** The green world from 14 km was the weakest of the ten: every slope streaked in five greens and greys. A third kind there goes to the nearer of the two; it comes in when a cell covers less than some 40 m. Try your still of the green world from 14 km too, not only the canyon: that is where the law is tested.

## 12:22Z: the law of height, confirmed by the pictures
Drawn on the bench from 14 km down to 230 m with exactly the figures below: the canyon's range climbs from 8 degrees under the level to 4.7 over it and never sinks until the near wall hides it. From 5,200 m, 10 down, 60 wide it stands over the skyline as in `aim.png`. **The 12 km and the 0.36 stay.** One line of the proofs below was wrong and is mended: peaks are reckoned, not looked for in the picture.

## 12:17Z: how tall the land stands: one law, from the bank to space. You build it
**The law.** How tall a place is drawn goes by how far off IT lies, never by how high the eye is:
`standAt(d) = 1` up to 3 km, past that `(1 + (d - 3 km) / 12 km) ^ 0.36`, 10 at the most. `d` is the straight way from the eye to the place.

| d | 3 | 10 | 30 | 50 | 100 | 400 | 1,000 | 6,000 km |
|---|---|---|---|---|---|---|---|---|
| times | 1 | 1.18 | 1.53 | 1.77 | 2.2 | 3.6 | 4.9 | 9.4 |

It is told from the land round the eye: `drawn = z0 + (true - z0) x standAt(d)`. `z0` is the broad height of that land, the mean of some 25 places within 12 km, so that no hill one flies over lifts the far land; it glides as one goes, and runs evenly down to 0 (the sea) between 40 and 400 km up. The eye stands `up` over the ground as drawn under it.

**Why, seen in a fall drawn on the bench** (canyon, straight down, the range 30 to 80 km off; its top in degrees over the level):

| eye at | 9 to 10 km | 4 km | 2.4 to 2.9 km | 1 to 1.2 km | 0.65 to 0.85 km | under 0.5 km |
|---|---|---|---|---|---|---|
| one height for the whole picture, by the eye's (as `tallAt` works, only stronger) | 2.1 | 3.9 | 4.1 | **3.3** | **2.8** | **gone behind the wall** |
| by each place's distance (a stronger trial, 0.32 without the 12 km) | -2.2 | 3.2 | 4.5 | 6.2 | 6.4 | 6.7 |

By the first the range rises and then sinks before one's eyes. By the second it only ever rises: `standAt` grows more slowly than the distance itself, so whatever one nears gets larger in the picture, always. The figures of the law above lie between the two bars' 3 to 4 degrees and that trial; a picture from 5,200 m follows here. If a figure moves, only the 12 and the 0.36 do.

**Where in the line** (`terrain/round/`, by today's `claude/round-ground`): `GLIDE` and `tallAt` give way to `standAt` · `round.ts`, where a node's place is taken from the eye (`RADIUS + base * eye.tall`): in full on the page with the node's own `d`, the rest in the corner's words, each corner by its own · `uEye.y` · `uTall` in the slope of the light · `eyeAt` (`ground * tall + up`) · the bounds a node is thrown away by (`n.high * tall`; `claude/choose-land` has them too): take them from its nearest and its farthest place, or a peak vanishes at the picture's edge. Neighbouring nodes ask by the corner's own place, so no crack can open.
**What doesn't change:** the land itself; shades, thrown by the true land; all near things, for within 3 km everything is true. That is simpler than today, where the ground stands 1.03 times too tall under one's feet from 500 m up.
**Prove:** in a fall from 14 km to 200 m, on two worlds, **three peaks picked beforehand, 25 to 60 km off, reckoned and not looked for in the picture:** the way each one's drawn top rises over the level, in degrees, never comes down by more than 0.02 from one picture to the next (fault: `tallAt` back again). (What one SEES of a range may sink in the end, when a near wall climbs before it: in the bench from 4.8 to 3.9 degrees under 500 m up. That is right, so don't measure it in the picture) · going 20 km level over hills, a far peak moves by less than a cell a picture through `z0` (fault: the ground just under the eye taken) · within 3 km the picture is as before.

**Who holds `paper.ts`:** `claude/ball-and-map`, until its map is pushed. You write into a file of your own beside it, `paper-country.ts`, and need one named line in `paper.ts`, where a cell covers less than 700 m. The ink table and the three lights stay its; read them, don't copy them. The height law is yours alone; the ball's lane takes it from you.
**Below 20 m a cell:** as your brief has it. That is where the clouds will be (`docs/lanes/weather-way`); it must be right without them.


## 12:46Z: `1-five-beside-aim.png` in full size: the hand is right, the land isn't there yet
Your drawing stands: calm ground, one blue shade, few rivers. What is missing beside the aim is not yours: the aim was drawn on land with gorges, walls and a range, the line's land is a gentle cloth. `claude/land-bones` and `claude/land-beds` bring that; don't make up for it with ink. Yours next: 1. the height law, as you say; 2. grass in shade: blue by the bar (56 72 80 is measured there), so give the shade over green a little more of the deep blue; 3. loose single dark cells near by: gone. Then draw the same views on land-bones' newest push, merged on your own machine, and tell both lanes what one sees.

## 12:56Z: `3-heights.png`: the light sky and the clean slopes are right
Good. The foot of the last row (dark, soft ground near by) is where your hand ends and the line's begins: one sees the seam as a round dark hill. That border belongs to you: a node at a time, and the shade on both sides the same ink. Everything else waits for the land.
