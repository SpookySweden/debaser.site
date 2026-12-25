# Feedback: the land's record
Newest first. Read whenever you push.

## 25 December, 13:12Z: READY (989818ace), looked at in full size: **it goes into the line**
**Kept:** places, heights, rivers. **Better: the gorge has its wall again, from 16 km down, and woods lie along the streams, where one sees why.** Six of the board's ten views are better. Your list of what isn't right is as good as the work.
**One thing is still owed, small and worth it: the lit rock.** Before, a good third of the left wall at 143 and 22 m (by eye) was pale rock with wood between; now it is scraps. One wall lit and one dark was the gorge's form (board, row 5; it would help rows 5 to 9). The order on steep ground is what does it: rock first where it is steepest AND where the sun dries it, then scree under it, then wood in what is left, most on the side turned from the sun. By your own count the amount told (0.49) and grown (0.54) is right over many places, so it is the WHERE. Prove: on both walls of the landing gorge, rock on the sunny one at least 25 in 100 of the ground over 0.6 of slope, on the shaded one less than half of that. Look at 143 m beside BEFORE.
**Step 6, the helper that makes shares, has a lane of its own now:** `docs/lanes/record-alive`. Don't begin it.

## 25 December, 12:58Z: GREEN OR YELLOW at the known place: your climate is right, one ink is wrong. A small change, and it touches the gorge's yellow wall
The bench `Temp/geography` showed sand and straw where the line shows meadow. Settled by causes: **the line is right, the bench was wrong.** It counted dryness three times (its own rain shadow over the site's, warmth's thirst, and a law that is a thirst already). Mended there in 235879efc. **Take no climate from that bench.**

**What the place is** (rain 0.56 of a rainforest's 1; 25 degrees by the river, 16 to 24 on the high ground): about as much rain falls as the warmth could drink. So it is GREEN country with woods in it, no dry land with one green floor:
| | What grows | Why |
|---|---|---|
| High flat ground | meadow, calm and wide, woods in patches | water just enough for trees; flat ground is browsed and burnt |
| Slopes | wood on the shaded and steep ones, meadow on the sunny; bare rock over some 0.6 | fire and grazing leave steep ground alone |
| Floor | meadow, a hem of wood along the bank, reed in wet hollows | the river's water. The bank's look stays as it is |

**What to change: straw goes by WATER, not by warmth.** Today `HERE` in `Temp/round-ground/world.cjs` makes every SAVANNA straw, and `lives` says SAVANNA for all grass from 20 degrees up, however much rain falls. So a wet warm land is yellow from afar and green at the bank. Where `lives` says GRASS or SAVANNA, ask:

    falls = 2.9 * rain / (0.3 + 0.05 * T)        T: degrees at that height, held between 3 and 30
    water = falls / (1 + falls)                  0 to 1; + - * / only
    STRAW under 0.4, MEADOW over it, both by share within some 0.05 of it

0.4 is where two thirds of what the warmth could drink falls: the usual border of the dry lands on a map. It cuts both ways: a cool land with little rain turns to straw too.
| | rain | degrees | water | ink |
|---|---|---|---|---|
| the known place, by the river | 0.56 | 25 | 0.51 | meadow (today straw) |
| 90 km down wind of it, the driest on that line | 0.48 | 27 | 0.45 | meadow |
| the same warmth with a third of the rain's most | 0.30 | 25 | 0.36 | straw |
| a cool plain, little rain | 0.15 | 10 | 0.35 | straw (today meadow) |

`lives` itself, woods, deserts and marsh stay as they are. **One place for the rule,** asked by every level and by the ball, before the shares are summed: so ball, map, country and bank say one thing.
**The gorge's wall:** this makes its grass green instead of lemon yellow. It does NOT bring its wood and rock back; the share of wood for steep and shaded ground, asked for below, still does that.
**Proof:** at the known place meadow has over nine tenths of what is grass, at every level; the joins as they are. **Fault:** warmth alone again. Not tried in your code, only worked out and seen on the bench (four places, 7 levels).


## 25 December, 12:23Z: on f42e8b453, stills/last.png in full size. **The map waits for you alone now: the gorge's wall first, nothing else**
**Kept:** places, edges, heights. **Better:** four changes of kind on the way down where there were twelve; each cell reads one of two skins; 944 to 367 m 3.2 where it was 15.0.
**Still WORSE than before, at 944, 367, 143 m: the left wall of the gorge is bare lemon yellow where wood and rock stood** (`things.md`, J and N: "grass > wood" before, "grass" now). `claude/ball-and-map` stands on you and is ready; with your push it goes into the line, and without it not.
**The shortest way, if the one below (11:36Z) takes longer than an hour:** you don't deal walls, for their place is a height. **Do the same for wood on steep and shaded ground.** From level 4 down a sample that is steep by its own height (say over 0.25, and more easily on the side turned from the sun) answers for WOOD, scree and rock by its own causes, as the land did before the record; it comes off the parent's share first, as rock does. The coarse level is told by `steep-table` how much that will be, in wood as in rock, so that the dark line is there from the map down. Then `things.md` J and N may say wood from 16 km down, or change ONCE, above 16 km.
**Good enough for the line is:** the stills at 944, 367 and 143 m no poorer than BEFORE beside them, and the joins no more than two points worse than now. Push it as soon as that stands; the rest can follow.
**After that:** `claude/land-bones` step 2 is there (685c7945b): `cutsOf(land, name, least)` gives each river's true depth and width. It takes the place of `cutOf`'s guess once the bones are switched on; until then leave yours.

## 25 December, 11:45Z: a word between the two lanes, nothing to do now
`cutOf` and `steep-table.ts` are measured on today's land, and `claude/land-bones` is about to make that land steeper. So: its rivers will carry their true depth and width, and take the place of `cutOf`'s guess; and whoever of you is READY second makes the tables anew with the bones switched on and shows that the shares still fit. Keep `fit-dug.cjs` and whatever fills the steep table as commands that run by themselves, and write them into REPORT.md. **First the gorge's wall, as below.**

## 25 December, 11:36Z: on 2427055e0, looked at in full size (stills/step-5.png), read, not run
**Kept:** the place of every coast, river and wood on the way down; heights and rivers to the last bit. **Better:** crisp edges from 703 km to 16 km, where all was airbrush; the joins: by your measure that lets an edge lie a cell off, all at 3.4 in 100 or under but one (367 to 143 m: 6.3, was 15.7). That measure is the right one; mine by single cells punishes a crisp edge. Go on with yours alone.
**WORSE, and so it doesn't go into the line yet: the near valley has lost its wall.** At 944, 143 and 22 m the left side of the gorge had dark wood with rock coming through. Now it is one lemon yellow slope: wood 100 in 100 before, 0 now. That view was the better one.
**Why:** the coarse land says grassland there by its climate, the child obeys, and the reason for that wood is one the coarse can't see: ground too steep to burn or be grazed, and shaded, carries wood in a grass climate too. It is the same fault as the wood beside the river, and has the same cure:
1. **The coarse level is TOLD how much of its ground is steep, and how much lies beside rivers** (you have both sums: `steep-table`, the length of rivers), **and gives wood a share for it,** more on the sides turned from the sun. Then the child puts it where the slopes and the banks are. So the gorge has a dark line of wood from the map down, and that is how one finds it again.
2. Rock comes through where it is steepest within that, as before.
3. Proof: things 10 and 11 of `things.json` (the gorge's two walls) are wood or rock from 16 km down to the valley, as they were, and the join figures stay where they are now. The stills at 944, 143 and 22 m beside BEFORE: not one of the three may be the poorer picture.
**Two smaller ones.** (a) From 703 km the woods' edges are round and soft-cut, like blobs of paint: tear them down to a single cell; only detached pieces under 16 cells go. (b) At 143 m a wood lies on the floor as a flat dark green patch with hardly a tree on it: where single trees are told, the ground under them is the wood's floor, not its ink.
After that I'd put it into the line. The ball and the map (`claude/ball-and-map`) build on your kinds from here; tell them if a name changes.

## 25 December, 11:30Z: step 5, timed on the small chip
The land alone, 600 x 323, four looks a cell, old and new in turns; about 0.2 ms uncertain.
| | from 120 m | from 4 km |
|---|---|---|
| one ink, two skins (today) | 4.0 | 3.0 |
| kinds by four plain readings weighed, own skin; the parent as today | 5.3 | 4.4 |
| kinds, both skins | 6.6 | 5.2 |
| one plain reading by chance, both skins | 5.4 | 4.2 |

**So: four plain readings weighed, and NEVER both skins. The way by chance is out** (it saves nothing and brings noise).
But don't mix the parent's ink in either, as the second row has it: that is the blur this lane is there to end. Instead, while a finer square comes in, **each cell reads ONE of the two, its own or the parent's:** which, says a patch fixed to the ground (some four to eight cells wide) against how far the square has risen. By your shares the two agree in 96 to 99 of 100 places, so hardly anything is seen to change, piece by piece, and no cell is ever half of both. Expected cost: the second row or a little less. The skin's slopes may go on being mixed as today; only what LIES there is chosen.

## 25 December, 10:55Z: on steps 1 to 3 (d37ce323e), read, not run
**Very good. Twelve joins measured, ten of them cured in half an hour (17 to 0.9, 12 to 3.6).** Your four departures, one by one:
1. **Walls are not dealt: right, keep it.** A wall is like a shore: its place is a height, not a share. Say it so in `shares.ts`: water AND walls have no share. That sixteen children then aren't their parent's sum on 0.06 to 1 in 100 of the land is no fault of the law; go on counting it.
2. **240 parts instead of 16: right.**
3. **The measured sum gets the amount, not the place** (57 to 77 in 100 off, place by place): then don't let it place anything. The coarse land knows WHERE a gorge is by another road: the river. Its line runs through every level, and you measure how deep a cut goes (126 m against 124). So:
   - give each stretch of a river from level 2 on how deep it lies in the land beside it and how wide that cut is, told once, from the level that digs it, by the same measured sum;
   - while the cut is narrower than a sample, rock's share goes to the samples that river runs through, first of all; what is left over goes to the steepest;
   - then draw it (your 6): dark wall on the side away from the sun, light wall on the other, as wide as the cut, never under a cell while its river is drawn.
   A river and its gorge are the first thing one looks for on the way down. **This before step 5.**
4. **The river's own height:** today every level lays the bed at its next lower sample, so the same river sinks by 154 m on the way down. Its height too belongs to the line, told once from spring to sea.

**Your 8, fewer woods by the landing river (4 in 100): not a matter of taste.** The coarsest level that can hold it says grass, and by section 3.7 nobody asks again. But wet ground beside a river grows trees under a grassland's climate as well: that is a cause the coarse level can't see, like rock. So let the coarse level know it the same way: a share of wood for the land's river strips, by the length of rivers in the sample. If it then still says 4 in 100, it is 4.

**Step 4 is now the one that counts:** 14 and 34 in 100 remain, both below 944 m, where the owner's eye found it worst. METRE's ground and trees by the shares above it, before anything else but the gorge.

**For step 5, prices reckoned on the small chip (not timed yet):** four plain readings weighed, the leading one's ink from a table: + 0.5 to 1.4 ms, and double that where a finer square grows out of its parent, for both skins are read. Cheaper, not tried: ONE plain reading at a place moved by chance, the chance being the weights, fixed to the ground: + 0.3 to 0.6; two kinds then mingle by share where they meet. Try both, look at both in motion: a border may be torn and have islands, it may not be salt and pepper, and nothing smaller than some four cells may stand alone. Kinds are whole numbers: never let the card blend them, and make the smaller copies of a square by adding up shares.

## 11:27Z: one page for all who work on the ground
Read `docs/land-goal.md` on `main` now: what the land is for, which pictures are the bar and WHY they work, and how it is built on, not begun again. In short: `claude/round-ground` IS the land and everything good goes into it; ten fixed views (`docs/lanes/land-board`) show each round beside the bar and the last one, and a push that makes one of them worse stays out; your report begins "Kept: ... Better: ...".
