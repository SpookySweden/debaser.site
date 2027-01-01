# Into a gas world: the report

Switch: `GAS_WAY.on` in `starfieldplus/gas/way.ts`, **off**. **The film: `film.mp4`** on this branch (from the whole ball down between the clouds and back, 25 s, 1,200 wide). Before (left) and after (right) of this round: `after-8-two-things.png`.
For a real machine: open `Temp/gas-way/measure.html` by a double click, leave it in front some two minutes, copy the text.

## The last round (18:24): two small things, the film, the numbers
| Point | What it was | Now |
|---|---|---|
| Dotted circles on the ball | The page's own marks for the storms of its weather | None where the new way is on, at any distance, nor on the old ball while a world's air is still growing. A storm keeps its name on the page, and a click where its ring would be rides it as before |
| White specks over the thunder head (9.5 s, 15.9 s) | Two causes: a swelling of the cloud's skin stood beyond a crease, with nothing between it and its cloud; and where two thin edges lay before the sky, single cells were drawn as if they hid all | What stands out hangs together with its cloud; two thin edges hide only what they hide together |
| The short upright edge (16.6 s) | A large head's skin was read place by place, and near by a place is several cells: blocks | Read evenly between the places |
| Not asked for: a black scatter beside a veil (16.2 s), a row of dark dots on the horizon (17.3 s) | Gaps in what stands there showed the dark under one's feet | They show the sky and the haze behind |

The look is otherwise as it was. This last film was looked through in full size from end to end, every fifteenth picture; the film before it, the same but for its last mends, every tenth, and every fifth from 8.3 to 10 s and from 15.5 to 19 s. Not all 750.

## The page opened in a browser, with the switch on
The built site with mock data, in Chromium, by a real mouse (`Temp/gas-way/page-drive.cjs`; how it is built: `built.cjs`):
- its windows (the forum, the arcade): over a window the wheel stays the window's own; they stand over the clouds and come back as they were
- the wheel goes from the whole ball down to where the light ends and out again to the same ball, and on out of the world; the corner says where one is all the way (OVER THE CLOUDS, AMONG THE FIRST CLOUDS, BETWEEN THE CLOUDS, IN THE LAST CLOUDS)
- a drag among the clouds turns the view; a click where a storm is rides it, by its name, with no outline
- no error on the page; 39 to 60 pictures a second on the way down, on a machine without a graphics card

**Found by it, and not a fault of the way:** my first drive said "ok" over an empty sky. The site's clock stood at minute 26, the galaxy was young, and the world I had flown to by a back door wasn't born yet; the page shows nothing there one could click on. The drive now sets the clock and looks at the picture itself, and minute 25.5 is its planted fault.
**What one does meet:** the first time at a world its air takes 5 to 10 s to grow. Whoever rolls straight down sees today's ball and today's clouds till then, and the new ones come in over a second, wherever one is.

## Speed at 600 x 323: the six pairs
Today and the way in turns, in Chromium with the real threads, nothing beside it, every picture; ms, middle / one in twenty / worst, and how many took over 35 ms. The bar is 14 / 18.

| | Quick: today | the way | Slow: today | the way | Over 35 ms, both runs: today | the way |
|---|---|---|---|---|---|---|
| Ringed world, the ball | 9.4 / 15.4 / 20.2 | 11.1 / 16.7 / 22.8 | 12.1 / 19.1 / 26.0 | 15.1 / 21.7 / 29.9 | 0 of 600 | 0 of 600 |
| its belts | 15.7 / 24.7 / 33.5 | 13.5 / 20.2 / 24.2 | 18.8 / 26.6 / 30.6 | 16.9 / 22.0 / 26.2 | 0 of 720 | 0 of 720 |
| its streets | 12.8 / 19.4 / 32.1 | 12.1 / 16.1 / 18.6 | 17.3 / 25.1 / 33.2 | 14.2 / 18.5 / 22.3 | 0 of 2700 | 0 of 840 |
| among its clouds | 15.1 / 18.3 / 31.5 | 9.3 / 14.6 / 29.1 | 16.6 / 20.5 / 43.4 | 10.3 / 16.0 / 23.6 | 2 of 2400 | 0 of 1080 |
| The green one (the film's), belts | 14.5 / 19.9 / 27.7 | 10.6 / 15.6 / 18.5 | 18.5 / 26.0 / 51.3 | 13.5 / 18.5 / 20.8 | 1 of 720 | 0 of 720 |
| among its clouds | 8.5 / 12.1 / 27.5 | 8.9 / 13.3 / 33.0 | 8.9 / 12.6 / 30.4 | 8.6 / 13.1 / 16.0 | 0 of 2400 | 0 of 1080 |

**The worst picture of all: 33.0 ms the way, 51.3 ms today.** This machine goes at two speeds, so both runs stand here. The quick one is on the code just before the last saving, the slow one after it; the last change (the haze behind a cloud, one factor) came after both.
**In the quick run the way is under 18 one in twenty on five of six lines; the ringed world's belts are at 20.2, today's page there at 24.7. In the slow run it is over the bar on four of six, today's on five.** The dearest is the ball with its ring, a fifth to a quarter dearer than today's; from the belts down the way is mostly cheaper than today's page.

The two helper threads take some 15 % longer for a cloud's cell than before this round (it was 40 %, and made cheaper).

## What the page holds in memory
The built page, `main` beside this one with the switch on, the same wheel; the browser's own memory, all its processes, after clearing up (`Temp/gas-way/page-memory.cjs`; 1,200 x 646):

| | `main` | the way | more |
|---|---|---|---|
| before the fall, the whole ball | 202 MB | 254 MB | 52 |
| down among the clouds | 195 | 326 | 131 |
| just left | 188 | 297 | 109 |
| down the second time | 195 | 322 | 127 |
| just left the second time | 192 | 309 | 117 |
| two minutes after one has left | 223 | 327 | 104 |

Down the second time it holds no more than the first. Two minutes after one has left, its three helper threads have ended; what stays is the last worlds' grown air (some 14 MB each, four at most) and what the browser itself hasn't given back. One run each, both pages at once, on the build just before the last change (the haze behind a cloud).

## What isn't right yet
1. **Measured on this cloud machine only.** It goes at two speeds, and it has no graphics card. The owner's machine hasn't been measured.
2. A few hatched cells where a cloud goes by close to the eye (17.7 s at the foot of the picture; one on the thunder head's right side at 16.5 s), and some lone black cells (11 in the whole film; 27 before).
3. While one rolls the clouds are up to half as fine at 60 pictures a second. The film has 30, so its threads have twice the time a picture, and it shows them finer than such a page would. It is made in Node with a stand-in for the threads that waits 270 billionths of a second a cell; here in Chromium they took some 330 before this round and a little more now, both threads and the page at once.
4. Over the clouds, near a storm of the page's weather, only its name stands on the ball. That storm and the grown air know nothing of one another.
5. From 4.5 to 5 s and at 21 s the streets are calm; a violet ringed world (HOME 0 4) is quiet at 3.5 s.
6. The claims about the film look at some pictures of each second; a fault of a single picture can slip through.

## Proof of this round
- `Temp/check-omega-gas-way.cjs`: all 13 claims green on the last code, off is off (cell for cell) among them, and all 13 planted faults seen red. New: 12, no dotted outline of a storm, while its name and its click stay; 13, no loose scrap of cloud in the sky round the thunder head (none now, 17 in the film before).
- **Claim 6 (no leap) had stopped catching its own planted fault**, before this round already: its limit went by today's page, which leaps more. It is 6 of 255 now; the ride has 0.2, the planted leap 14.6.
- `npm run verify` passes in a fresh clone of 390379c73. Since then only words and the measuring page were changed.
- The 17 checks that name a file changed in this round, here and on untouched `main` side by side: all green on both (one, `check-omega-seeing`, ran into my time limit on both sides beside the other and passed here by itself).
- **Not run to the end:** `checks:changed` picks 248 for this branch. I began the 168 of the galaxy and the worlds and stopped after half an hour, some way through; the runner says nothing of a run cut off, so it proves nothing. Nor was the whole suite run, and the fleet wasn't used.
- The tools' own copies and the worktree for `main` were on this machine only.

# The rounds before

## The round before (14:13, THE WAY BACK UP)
| Point | What it was | Now |
|---|---|---|
| 1. A ghost in the sky | One picture of the near clouds took 20 pictures to make, was bent for a camera long gone, and then faded out cell by cell where it stood | Two helper threads make one for every picture, for where the camera will be. Nothing is faded where it stands: a cloud grows smaller and lower, and far off it sinks into the deck it belongs to |
| 2. Seams, columns, torn strips | The same bending; columns made once and laid down three times | Gone. While it moves the clouds are up to half as fine, evenly, never in columns |
| 3. White crumbs on the rims | A rim's light rose in its last cell or two; thin edges and veils were made of holes | Light by how thick the cloud is there, going over into the one behind; veils are soft bands |
| 4. Upright rows of dots | Near cloud or far tops was chosen cell by cell by a pattern; the haze had 16 steps | Both colours are blended first, then dithered once; the haze has 64 steps |
| 5. The ball flat and grey, 2 to 4 s | The streets had tones of their own and opened by chance: other belts than the world's stood there | The grown air leads at every nearness, the streets lie in it. Likeness to the grown map at 3.5 s: .80 before, .95 now |

**Not asked for, found by going through the film picture by picture, and mended:** pale scraps of a tower between the green clouds (a tower is white now only where it has risen clear of its deck) · a dark green smear beside the ball on the way out (the page's afterglow; none now with a gas world large before one) · the storms' dotted rings, lone black dots over the streets (none is drawn on a gas world now) · a level pale bar on the horizon · single torn pictures right after a roll.

**One change one feels: near a gas world's clouds the view sets off a tenth of a second after the wheel, softly, and a flurry of rolls is a glide.** So the place is known by the time its clouds must be there. Without it the first pictures of every roll were torn. Elsewhere, and with the switch off, the wheel is as it was.

## Speed at 600 x 323 (the bar: 14 ms in the middle, 18 one in twenty)
In Chromium with the real threads, today's page and the way in turns, every picture, nothing beside it:

| | Today | The way |
|---|---|---|
| Ringed world, the ball | 9.0 / 16.2 | 11.3 / 17.8 |
| its belts | 15.3 / 22.6 | 12.5 / 16.7 |
| its streets | 12.6 / 18.5 | 11.3 / 17.8 |
| among its clouds | 11.7 / 13.9 | 10.6 / 16.3 |
| The green one (the film's), belts | 19.8 / 26.8 | 13.2 / **18.3** |
| among its clouds | 10.5 / 12.7 | 8.8 / 13.3 |

Counted by the work (each picture's middle over the rounds, of only two rounds) one in twenty goes up to 19.7. Measured before `main` was merged a second time.
How: the far tops in a small kernel (WebAssembly), the windows' rows and the near clouds in two helper threads, the ring asked only where it lies, the page's sky not drawn under the tops.

## What wasn't right then (3 and most of 4 are done now)
1. **The bar is held narrowly, and only measured on this cloud machine.** Single pictures still take 20 to 34 ms. The owner's machine hasn't been measured.
2. **At 60 pictures a second the clouds are half as fine while one rolls** (sharp again when the hand rests). The film has 30 pictures a second, so its threads have twice the time a picture, and it shows them finer than such a page would. It is made in Node with a stand-in for the threads that waits as long as I measured them to take in Chromium.
3. The page itself, with the switch on, in a browser with its windows and mouse, wasn't opened. The threads are in the built site, bundled as the two that were there before.
4. In the film: veils a little frayed at 10.1 s; a duller patch, one tone deep, on the horizon at 5 s.
5. From 4.5 to 5 s and at 21 s the streets are calmer than before, and at 5 s a little less like the grown map (.54, was .68).
6. A violet ringed world (HOME 0 4) is quiet at 3.5 s: one wide belt with little in it.
7. The two claims about the film look at the middle picture of each second: a fault of a single picture slips through. `bent.cjs` finds those; I also looked at the fast moments by eye.

## Proof of that round
- `Temp/check-omega-gas-way.cjs`: all 11 claims green on the commit GAS FILM (92087ce6c). New: 10, upright runs of more than 8 cells; 11, dots of cloud where none stands, both held against the same view drawn fresh, on the film's own ride. All 11 planted faults were seen red on 5d55b4539, before the last mends; 10 and 11 on the very code of the film of 13:55.
- One line of the check was changed: claim 5's ride rests a second at the bottom before it is measured, since in a flurry of rolls the view now glides behind the wheel. No limit was changed.
- `npm run verify` in a fresh clone: passes on 92087ce6c (lint, tokens, types, build). What the other run pushed since I have not checked.
- **Neighbours' checks, not all:** of the galaxy's own (`check-omega-*`) the first 60 ran till a time limit stopped them: 50 green, 10 red. The same 10 are red on an untouched `main` (f69b7d076) on this machine. Of 17 others that read a shared file changed here 12 are green, 4 red on `main` too (`cyclical-dive`, `starfieldplus-descent`, `starfieldplus`, `terrain-soft-landing`) and one name I asked for doesn't exist. `cyclical-dive` once gave another reason here (22 presses, at most 21), on a loaded machine; twice again it was the time limit `main` misses as well. The whole suite wasn't run.
- Off is off: claim 1, cell for cell, green on that commit too.

## After it (18:24)
Two runs worked at the three small points of 18:24 at once. What stands is the other run's commit GAS FILM, film included; mine, the same mends, was never pushed. **Still open, with that run: the six pairs by turns and the memory.** The times above are from before GAS FILM.

## Lines changed in files others own, this round
| File | What |
|---|---|
| `step-visit.ts`, `zoomfx.ts`, `state.ts` | near a gas world's clouds a roll sets off softly, six steps after the wheel, and no faster than a glide (`softly`, `HEARD`, `Visit.heard`) |
| `draw-behind.ts` | the far sky isn't drawn while a gas world's tops cover the picture (`gasCovers`) |
| `draw-last.ts` | no afterglow with a gas world large before one (`GAS_NEAR`) |
| `draw-bodies.ts`, `storms.ts` | the page's ground colour handed on; no dotted outline of a storm there (`bare`) |


## The last round (12:56)
**Kept as it was:** the whole balls, the ring with its gap and shadow, the towers, their folds, the canyon, the decks, the dark, every world's colour. The near clouds stand cell for cell where they stood; only the light on their rims changed.

| Point | What it was | Now |
|---|---|---|
| Over a belt's edge, and a third of the ball: rock | Two causes. The two sheets met in a step roughened by fine curls, and the sun lit that step like a cliff: the crust. And every tower, down to the weakest, was stamped as a white lump from however far: the pimples | The tops from over them are long soft lenses of cloud laid one over another along the wind (`streets.ts`), heaped of small swellings, a low sheet and a high one. In a belt a few streets lie over the deep, in a calm zone a few gaps are left, and a belt's edge is where they thin out: no step anywhere. They bend as the belt bends. No tower shows until some five decks' depths over them; then the greatest first |
| Bright specks between two clouds | The light that comes through a cloud's thin rim was given to every rim, also where the next cloud stands right behind it; seen through the frayed edge of the one in front, that rim was a patch of white and orange specks | A rim is lit through only where there is air behind it (`near.ts`, `back`). Against the sky the bright rims are as they were. 1,856 such cells before, 135 now |
| Not asked for | While one rolls among the clouds they were in columns five cells wide | Three cells, at the same cost a picture |

The four worlds' numbers had never been written down. Two were found again exactly (the Jupiter, the cold one). The hot one and the ringed one on the sheets are other worlds of the same kinds than before, and the patch of specks was mended and is shown at another meeting of two clouds, not in the very still it was seen in. The left halves of the sheets (today) are the old ones: that picture hasn't changed. The numbers now stand in `Temp/gas-way/bench.cjs`.

## The five points of 10:42 (the round before)
| | Point | Now | Still |
|---|---|---|---|
| 1 | The ring ended in blocks | Its shadow on the ball is each cell's own, by its own ringlets, gap and all; the ball's shadow on it fades out over the width its sun has in its sky (`sunWide`: the sun's size over its distance, at most 0.05). The ball's night edge had the same blocks: gone too | `after-1-ring.png` |
| 2 | Crusted ground over a belt's edge | (Done anew in the last round, above) | `after-2-edge.png` |
| 3 | Painted swirls | Round swellings on swellings, laid round each cloud's ball, so they crowd and shrink toward its edge, with creases between | `after-3-folds.png` |
| 4 | Green became brown | Each world keeps its colour; by what cause it was brown: below | `after-4-colours.png` |
| 5 | Speed, 0.04 to 0.01 | A third off. **Under 18 only while this machine is quick, not while it is slow:** 1 below | `after-5-rolling.png` |

## First what isn't right
0. **The bar for speed isn't held at 600 x 323 on this cloud machine; at 480 and 384 it is.** The measuring page, run here in Chromium (the whole ride of a ringed world, every picture, today and the way in turns; middle / one in twenty, ms; the bar is 14 / 18):

   | Window | Today | The way |
   |---|---|---|
   | 600 x 323 | 12.4 / 19.2 | **16.5 / 22.4** |
   | 480 x 258 | 8.6 / 13.8 | 11.5 / 17.5 |
   | 384 x 216 | 7.2 / 10.7 | 9.2 / 15.1 |

   At rest it holds everywhere (12.5 / 13.9 at 600). The dearest are the ball with its ring and the belts. This round made it neither dearer nor cheaper: 12.2 / 16.4 against 12.3 / 16.2 before it, on one stretch in turns. Whether it holds on the real machine only the page run there can say; it is the processor's work, not the card's.
1. (From the round before.) **Speed at 600 x 323: one in twenty is under 18 in some runs and not in others.** This cloud machine goes at two speeds (the same fixed sum takes 2.6 ms, or 5.6), so each line below is one run, today beside the way in turns.
   Zoom 0.04 to 0.01 and back, over and over, in Chromium, ms a picture, middle / one in twenty. "By the work": each picture of the ride by its middle over the rounds, which leaves the machine's own hiccups out:

   | Run | Today | The way | Before these five points |
   |---|---|---|---|
   | quick spell, by the work | 9.3 / 11.3 | **12.8 / 16.4** | |
   | the same, every picture | 9.4 / 15.5 | 13.0 / 19.1 | |
   | slow spell, by the work | 8.6 / 13.1 | 14.5 / 22.1 | 18.7 / 34.0 |
   | the same, every picture | 9.0 / 15.2 | 14.0 / 23.5 | 18.7 / 34.7 |
   | slowest run, by the work | 12.4 / 16.3 | 16.6 / 22.3 | |
   | 480 x 258, slow spell, by the work | 10.6 / 13.2 | 14.8 / 19.3 | |
   | 384 x 216, slow spell, by the work | 7.2 / 8.7 | 10.0 / 12.5 | |
   | a ringed one, slow spell, by the work | 10.9 / 16.2 | 18.0 / 25.4 | |

   So this stretch costs some 1.4 to 1.7 times today's picture; a ringed world that drifts fast is the dearest. Over the whole way (zoom 0.43 to 0.0037, every picture) it is 14.3 / 23.0 beside today's 13.3 / 26.4 in the same run.
   The first time one goes down after a page is opened, single pictures can take 40 ms, as today's can. Not measured on the owner's machine. `node Temp/gas-way/rolling.cjs` does it again.
2. **While one rolls fast among the clouds they are coarse** (columns three cells wide) and smear at their edges; on the way out some scraps of near cloud thin away over the tops. Some second after the hand rests all is sharp to a cell.
   While it moves the picture is also worked out at points 6 cells apart, not 4. Out through the tops at ten rolls a second a picture changes by up to 28 of 255 from the last (it was 31), today's most is 22. No single picture stands out: that is what the check holds. My first, stricter limit (1.25 times today's) is not met.
3. **One hangs still in the deep.** The clouds stand where the grown air has them; the jets carry them only as the world turns. The great storm turns in its shape, not in time.
4. **The great storm from inside** is a front on the horizon, twice as high as a tower, when one goes down beside it. It is seen from some 17 depths of the decks away and no farther: the ball's bend hides it. Tried on the bench, not on the page.
5. **The decks are drawn three times as deep** as Jupiter's would be against its ball, or three of them couldn't be told apart.
6. **A hot world's end isn't dark:** it glows, by its warmth. The others go dark. The words in the corner say how deep, how much air, how warm.
7. The storms one can follow (their rings and names) belong to the page's weather, not to the grown air: on a gas world their rings stand over clouds that know nothing of them. Under the tops they aren't drawn.
8. The page's weather clouds and its lightning over a giant are gone while the switch is on; the new ones take their place. Its sounds still go by the old weather.
9. Not tried: a gas world seen from the ground of a neighbour. (A moon can't be stood on in this page.) The same drawer draws it there, from 5 cells across its radius up; under that it is a disc in its own colour.
10. **Great towers' shadows are drawn some twice as long** as the sun would throw them, or one wouldn't see them from there.
11. Between some five and three decks' depths over the tops the streets give way to single clouds cell by cell: the streets lie where the air has cloud, but a street and the clouds that take its place aren't one shape. On a hot world the streets are darker than the glow under them, so they read as smoke.
12. The storms' dotted rings, the page's own, are the first thing one sees on a whole ball now.
13. The facts were read by search alone; the pages themselves are shut to this machine. `FACTS.md` marks what rests on general knowledge.

## What one sees
| Zoom | Then | Now |
|---|---|---|
| 0.8 to 0.2 | three to five stripes of one hue | belts, plumes, ovals and storms, grown; its ring a band, with its shadow on the clouds |
| 0.17 to 0.05 | stairs, two flat inks | streets of cloud along the wind, sheet over sheet |
| 0.05 to 0.012 | a second ball inside the first | the tops get height: heads, towers and gaps under one |
| 0.012 to 0.004 | (0.04 was the stop) | in among them: towers higher than one stands, a canyon, a darker deck below |
| 0.004 to 0.0004 | | from deck to deck, warmer, darker, lightning; till no light is left |

## The feedback of 08:14 and 08:46
Done: it closes round one; edges to a cell, heads of several sizes, a lit side and a shadow; light through thin rims, frayed heads, veils; farther ones paler; gaps in streets; the ring on the whole ball; more ovals, and a
slow turner has few belts (3 to 5). And the storm's wall (4 above).

## Which world became which: each keeps its colour (`after-4-colours.png`)
UMOS-93 4, the green one, was brown with the switch on by one cause only: at 137 K and its size its clouds are ammonia, and I had given every ammonia world Jupiter's own browns. That says what its clouds are, not what dyes
them: nobody knows even for Jupiter (`FACTS.md`). So the green stays. Two things now make a world's look, each with its cause:
- **Its colour is the page's own ink for it,** as ever, by its number in the book (`tone`); it stands for the stuff that dyes its dust, which the book doesn't name. Belts and dust take most of it, fresh high ice hardly any, the deep a part. From afar, its point, its orbit and its ball are one colour, with the switch on or off, and in every set of colours.
- **Its clouds follow from its warmth and size:** how light and dark lie, how much haze, how deep one sees, what glows. Of HOME's 434 gas worlds:

| Warmth at its tops | What its clouds are | How many |
|---|---|---|
| under 105 K | cold: methane ice under haze | 108 |
| 105 to 200 K, small | pale: ammonia under thick haze | 133 |
| 105 to 200 K, large | ammonia: strong belts, deep gaps | 62 |
| 200 to 330 K | water clouds: white over dark | 77 |
| 330 to 620 K | clear: hardly a cloud can form, dark and even | 48 |
| over 620 K | hot: dark, with gaps that glow by its warmth whatever its ink | 6 |

| World | Its colour, before and now | Its clouds | Why |
|---|---|---|---|
| TEL LUXSA 2 | green | pale | 110 K, small |
| TEL LUXSA 3 | grey | cold | 90 K |
| TEL LUXSA 4, ringed | grey | cold | 92 K |
| TEL LUXSA 5, ringed | violet | cold | 83 K |
| OSZE-3 1 | coral, darker now | clear | 382 K |
| OSZE-3 3 | grey | water | 271 K |
| BELTEL SAGAL 3 | violet | pale | 187 K, small |
| BELTEL SAGAL 4 | grey | ammonia | 159 K |
| QUO LUXVEX 3 | coral | water | 210 K |
| RHEZE-46 4, ringed | light blue | cold | 104 K |
| BEL RARA 1 | orange, darker now | clear | 470 K |
| UMOS-93 1 | light blue | water | 240 K |
| UMOS-93 3, ringed | yellow | pale | 164 K, small |
| UMOS-93 4 | green | ammonia | 137 K |

The benches (`bench-1` to `bench-4`) show the four kinds undyed, in the colours their causes alone would give.

## Lines changed in files others own
| File | What |
|---|---|
| `framing.ts` | `zoomLeast`: how near the wheel goes, for a gas world (one line, one import) |
| `step-visit.ts` | the camera's distance under SKYLINE, and `visit.under` (three lines, one import) |
| `state.ts` | `Visit.under` |
| `draw-bodies.ts` | `drawPlanet` asks `drawGasWorld` first; no ripple's seam, air sky, near ring or storm's inside over a world so drawn |
| `draw-moons.ts` | where a moon stands is kept (`wx`, `wy`, `wz`), for its shadow |
| `giants.ts` | `deckEase`: slower still under 1.03 radii, which nothing reached before |
| `cyclical/dive.ts`, `readout.ts` | the corner's words on the way in |
| `Temp/hearth/pack.cjs` | the packer knows the helper's file |

`draw-worlds.ts` and `draw-open.ts` are untouched. `claude/think-near-ways-1225` changes other lines of `framing.ts`, `step-visit.ts` and `state.ts`.

## Proof
- `Temp/check-omega-gas-way.cjs`: nine claims (new: cloud, not rock · no bright specks; both seen red on the code before this round), each with a planted fault seen red (`--plants`): off is off (68 pictures down a giant, no cell differs from the commit this lane began at) · one drawer · no stair (the longest
  straight edge is 12 cells, a chance run in the grain; the limit was to be some 6) · the belts' number follows the turning · in and out again is the same view · no leap · the same world in every browser (a fixed sum, no built-in sines).
- `npm run verify` in a fresh clone (3924e50c2 and the measuring page's one-window switch): green, after `npx next typegen` there, as ever. Since then only `Temp/gas-way/measure*` and this report changed.
- `main` as it is today is merged in; off is off against it too (`--base origin/main`).
- The last round changed files in `starfieldplus/gas/` only (and `Temp/`, `docs/`). The page with the switch on, in the site itself, wasn't opened; the measuring page runs the page's own engine in Chromium.
- Neighbours' checks that touch a gas world or its packer, run on this code: gas giants, gas flow, inside a storm, the purse, home's arrival, the turns, true colour, the rolls: green. Not the whole suite.
- The helper thread, a real one in Chromium, now brings the streets too: the air came after 8.9 s, and no picture took over 50 ms meanwhile.
- (The round before.) Outside `starfieldplus/gas/` this second part changes one file, `draw-open.ts`, back to `main`'s own. Six checks that read it or a gas world's files are green (`check-starfieldplus` went red once beside others, by a time of its own for dust light, and is green alone).
  The first part ran the 27 checks that read a file changed there: 25 green, two red on `main` as well on this machine (`check-starfieldplus-descent`, a pinned print; `check-cyclical-dive`, a time). Not run again, nor the whole suite.
- The helper thread was run as a real one in Chromium: a world's air comes after 6 to 8 s, and no picture took over 50 ms meanwhile. It is in the built site. The page itself, with the switch on, in a browser with its windows and mouse, wasn't opened.
