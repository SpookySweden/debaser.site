# THE LAND'S BOARD: report

## What isn't right
1. **Round 2 must not go into the line as it is: four of ten views got worse** (3 km, 700 m, 160 m, 17 m), all by one fault: the gorge has lost its rock and its dark wood and is one yellow slope. The gain, hard edges from the ball down to 15 km, is great. The record's own feedback on `main` names the cause.
2. **Round 1 made two views worse:** the valley from 160 m and the river close by. Neither is mended in round 2.
3. **Nothing in any round comes near the bar in views 4 to 6:** no mountain higher than the eye, no hard shade, no range beyond.
4. **Milliseconds are by software, on four shared cores:** good for telling twice as dear from as dear, for nothing finer. Between two runs of one round they moved by up to a third. A card says something else.
5. **"Shapes" is my own measure** (what the picture falls into at 30 by 16 cells, counted by weight). It holds still between pictures one can't tell apart (within some 8 in 100), which three earlier tries did not. Its scale isn't the one the bars were judged by: the bar for the valley has 7, for the river 22, ours 42 and 16. Compare a view with its own bar, never one view with another.
6. **"The same land" punishes a crisp edge** that lies a cell off (the record lane found this too). A falling number after hard edges came in isn't always a loss.
7. **The film shows near things coming in as they do at 15 pictures a second;** they need some fifty pictures, so they lag behind more than at 60. The ten views wait until all is there.
8. Row 11 (the town, last hour) isn't there: the line can't draw land without a prepared landing yet.

## Round 2: round 1 with the land's record (f42e8b453) joined on this machine only: `boards/1-2/`
**Kept:** heights, rivers and coasts, and the ground at the landing to the last bit. **Better:** ball, map, coast. **Worse:** 3 km, mountains, valley, 17 m.

| View | Than round 1 | What changed | To the bar |
|---|---|---|---|
| 1 Ball | **better** | every kind of land has an edge; the desert's parts can be told apart | no pale rim, one blue sea; light crumbs strewn through the woods |
| 2 Map | **better** | woods and dry land hard-edged, the teeth gone | no line for height, no rim; meadows in the wood are even spots, like camouflage cloth |
| 3 Coast | **better** | clear pieces for airbrush; the green strips along the great rivers are gone | one blue sea; new: dry rings round both lakes, dry just where water is |
| 4 Country, 15 km | same | won: edges. Lost: the near woods; the rest is torn into shreds | nothing stands up, no shade, no far range; the left half one green |
| 5 From 3 km | **worse** | rock gone from the wall, wood gone from the left | no dark ink of shade, no flat pieces |
| 6 Mountains, 700 m | **worse** | the rock wall is a yellow meadow (its folds do read better) | nothing higher than the eye |
| 7 Valley, 160 m | **worse** | calmer, and a real wood by the river: good; the wall is lemon yellow, its rock a few scraps in rows | no great shadow, no scree, a soft floor |
| 8 From 17 m | **worse** | the hill's rock gone; more trees, at the right only leaves in the air | (no bar) grass a stretched smear |
| 9 Bank | same | the hill is warm, as the bar asks, but lemon; a young tree in mid view | no sand band, one gravel on both banks |
| 10 River, close by | same | a tree's shadow on the water: good | one even depth, no white, no sand; the stones in the shade still flat |

### What clashes, for the ground lane
`python3 Temp/land-board/join-record.py <checkout>` does all of it once the merge has been begun; it was tried on a fresh checkout and stops loudly if either side has moved.
1. **`round/words.ts`, `landF`'s first line:** keep the line's side (the shadows' words, `vHow` of three, the square looked up); add `uK`, `uCut` and `uKinds[5]`.
2. **`round/words.ts`, the start of `landF`'s look at the ground:** the record's four lines (which skin a cell reads, its kind, its river's cut), THEN the line's grain with its `uGrain`. The record still has the grain without it.
3. **`round/words.ts`, `PROGRAMS`:** both, `cast` and `cut`.
4. **`round/round.ts`, three places:** the card's list and its making (`chances`, `places` and `cut`, `cuts`, `cutFrame`; three skins instead of two), and `land`, where the record's old lines for the shadow go and its `uK`, `uCut`, `uKinds` stay. They use the card's places 6 and 7, which are free.
5. **Not seen by git:** (a) with an empty folder the landing can't be found, for METRE asks for its woods and they for the ball's sums, which nobody has made: call `ball.cjs` `ready(W)` first. (b) The bench then picks ANOTHER landing, 11 m along the river, so every older film shifts. The board pins its own; `world.cjs` `river()` should too.
6. `main` itself clashes with the line since today (`terrain/read.ts`, `terrain/globe.ts`, `Temp/check-terrain-dusk-sea.cjs`). I touched nothing under `app/`; from `main` I took this folder and the goal.

## Round 1 (536a31b24) against round 0, the film's state (25c784867): `boards/0-1/`
**Kept:** everything from the ball down to 3 km, for it is the same picture. **Better:** the bank. **Worse:** the valley, the river close by.

| View | Than last round | What changed |
|---|---|---|
| 1 to 4 | same | nothing, not one cell |
| 5 From 3 km | same | a few trees |
| 6 Mountains, 700 m | same | calmer, and softer |
| 7 Valley, 160 m | **worse** | trees throw shadows: good. The grain ends at 160 m now (that was asked, for its cost) and nothing took its place: the floor is a blur of soft patches |
| 8 From 17 m | same | a little shade under bushes |
| 9 Bank | **better** | every blade has a lit and a dark side and throws a shadow |
| 10 River, close by | **worse** | see below |

**Row 10, what was lost** (asked at 11:56Z): the stones under the near bank. The bank and its grass throw a real shade on them now, and inside it they have no form: no lit side, no dark side, one flat grey-green smear, the great ones not to be told from the small. Before, they had light tops and dark feet. The shade is right; the light left in it models nothing. In the bar, stones in the shade are dark and still round.

The numbers of both rounds follow with the next push.

## How the board is made
`node Temp/land-board/board.cjs <branch or commit> --against <commit>`: takes both states out of git into a folder of its own and draws them with their own code.
- **The ten stands** (`Temp/land-board/views.cjs`): the world, the landing, the hour and the way down of `Temp/round-ground/fall.cjs`. The coast is in sight from 160 km on the same way (a river's mouth), so no other stand was needed. The river close by is the bank's own spot, the head turned 35 degrees to the left and 26 down. Never to be changed.
- **`--quick`** the views and the board only. **`--words`** the verdicts, a small file as in `Temp/land-board/words/`. A round is drawn once, land that is the same is grown once (`LAND_BOARD_KEPT` says where).
- **A push names what it changes** with a line `Views: map, coast` in a commit's words (or `--named`). A view that changed by more than 5 cells in 10,000 without being named: the board ends with an error.
- **`node Temp/land-board/check.cjs <round>`** is the check's own proof: one round drawn twice is the same to the last cell; planted, a patch of 30 by 12 cells, a wrong name, a blur: all seen. It failed the first time, rightly: near things take some fifty pictures to come in, and my first board had round 1 half arrived. Each view now has a stage of its own and is drawn until nothing changes.
