# LAND GROWN BY RAIN: the design (sections 1, 2, 3 and 7 of the thinking behind it)

The bench it speaks of: `Temp/living-ground/` on origin/claude/laughing-tesla-a81b0e. Take its laws, never merge that branch.

## 1. The amounts
One place holds:
| Amount | Unit | Who changes it |
|---|---|---|
| ROCK, the height of the bare bed | the world's heights | lift, rain, ice, the hot spot, coral |
| SOIL | the same | slope sheds it, roots hold it, reed and wood make it, floods bring it |
| SAND | the same | wind moves it, rivers and beaches leave it |
| WATER | depth | hollows keep it, rivers carry it, the sun takes it (salt is what is left) |
| ICE | depth | snow over the snow line, melts under it |
| SALT | what is dissolved in the water, and what lies dry | a sea that dries leaves it; rivers bring a little |
| COVER | which kind, and rounds since it was last cleared | the contest, fire |

How hard rock is isn't stored: it is a law of the bed's height (a short list of beds for each world). What is drawn is the sum of the heights; the cover decides the tone.

**Why this and not a picture:** his later step, a hand that changes a planet, then needs no second system. It adds water or takes away soil, and the same laws answer. His own research came to the same amounts for the same reason (`inspiration\2026-12-23-planet-research\1-pixel-physics-and-depth.md`: each place a column of rock, soil, sand and water).

## 2. The causes, in their order
"Reach" is how far one place can feel another. It decides everything about how a cause may be cut in pieces.

| # | Cause | Reads | Changes | Reach | Bench |
|---|---|---|---|---|---|
| 0 | The world's facts: size, sun, air, water, age, plates, hot spots | its body | the air: warmth, winds, how much rain there is | whole world, once | exists (`planet.ts`, `biome.ts`) |
| 1 | LIFT: plates and hot spots raise rock | plates, age | rock | whole world | `begin`, `lift` |
| 2 | RAIN SHADOW: wind takes up water over the sea and drops it where land lifts it | heights, wind | how wet each place is | a row of the wind | `life.cjs` `rains` |
| 3 | RAIN: streams join and cut; slopes give way | heights, wet, hardness, roots | rock, soil | all the way down a river | `rain` |
| 4 | ICE: fills those valleys, grinds them wide and deep, melts | heights, warmth | rock, lakes | down a valley | `ice` |
| 5 | SEA AND SHORE: deltas, old shorelines | rivers, sea level over time | rock, sand, soil | about a river's mouth | `delta`, the salt basin |
| 6 | DROUGHT: brine, salt, cracks | water, soil | water, sand, lines | a plate of mud | `cracks` |
| 7 | WIND: dunes | sand, wind, rock in the way | sand | a few dunes | `wind` |
| 8 | LIFE: the contest | warmth, wet, soil, slope, floods | cover; then soil and wetness | pointwise, but what neighbours do counts | `settle` |
| 9 | THIRST: stripes and spots where rain is short | wet, slope | cover | 3 stripes | `thirst` |
| 10 | CORAL: grows to the light on sinking shores | depth, open sea, river mouths | rock | a reef's width | `coral` |
| 11 | FIRE: runs through old cover, stops at water | cover's age, wind, slope | cover's age | a scar | `fires` |

**Round again:** roots hold soil, so wooded land is cut less. On the bench life runs after the land and only its own rounds feel it. In the real thing 3 and 8 should be run twice, which is card 6.

**What makes each picture true** (the real cases, for whoever tunes them)
1. River tree: any rained-on upland; the rule is the stream power law (Braun and Willett's solver, 2013).
2. Delta: Wax Lake and the Mississippi, Lena. A mouth's bar splits it; branches part at about 70 degrees (Coffey and Shaw 2017: 70.4 measured over ten deltas).
3. Canyon: the Colorado Plateau. The river is older than the rise of the land, so it keeps its bends.
4. Dunes: the Namib, Rub' al Khali. Werner's slabs of sand (1995): waves where sand is plenty, horned dunes where it is scarce.
5. Ice: Patagonia, Norway, the Finger Lakes. Hollows ground deepest where two streams of ice met.
6. Salt: Uyuni for the plates, Bonneville for the steps, Natron for the red. Each new crack stops square on an older one.
7. Reef: Darwin, 1842: fringe, barrier, ring; the Hawaii and Society chains show all the ages in a row. Reefs are open where a river's fresh water comes out.
8. Stripes: tiger bush in Niger and Somalia. Plants help each other close by and rob each other farther off. As rain falls short: whole cover, gaps, mazes or bands, spots, nothing (Rietkerk, Klausmeier). Real ones are 10 to 200 m apart.
9. Fire: the boreal forests of Canada and Siberia. Under a red sun leaves should be dark, to use what light there is: a fair guess of the astrobiologists, not a thing anybody has seen.

**Size is not honest, on purpose.** Stripes, dunes and cracks are drawn hundreds of times larger than life, as the mountains already are. A pattern is given the size at which it can be read from where a visitor first meets it. Say so if he shows it to a scientist.

## 3. Pieces: how a world is grown without growing all of it
**Four finenesses.** Each is four times finer than the one before.
| | Covers | Samples | A sample is | When |
|---|---|---|---|---|
| WORLD | all | 6 faces of 96 x 96 (`rivers.ts` has this net now) | 0.02 radii | once, on arrival, in a helper thread |
| REGION | a quarter of a face's side | 128 x 128, and 32 more all round | 0.004 | seen from orbit |
| COUNTRY | a sixteenth | the same | 0.001 | in the air |
| VALLEY | a sixty-fourth | the same | 0.00025 | near the ground |

Finer than that the ground is today's own fine noise and small streams, as now.

**How a piece is made**
1. Its parent's land, made finer by a smooth curve, with a little roughness fixed to the place.
2. The water that the parent says runs in over its rim is let in there, as much as the parent has.
3. A few rounds of each cause that applies. The big shapes are the parent's; a piece only sharpens them.
4. The 32 samples of margin are thrown away, but for a narrow band where it is blended with its neighbour.

**Do two pieces meet?** (`Temp/living-ground/seam.cjs`: one step, twice as fine, two pieces grown apart, compared on the line where they join. A sheet is 0.1.)
| Margin | Rounds | Apart on the line, mean | Worst |
|---|---|---|---|
| 16 | 6 | 0.013 | 0.037 |
| 32 | 6 | 0.010 | 0.020 |
| 32 | 14 | 0.018 | 0.046 |
| 64 | 6 | 0.004 | 0.016 |

So: **a margin of 32 and few rounds.** What is left is a tenth of a sheet, gone in a blend 16 samples wide. More rounds make it worse, because each piece goes its own way. Rounds belong at the coarse steps.
Thirst needs more margin and fewer rounds (`seam-thirst.cjs`: two squares from the same start, blended over 24 samples BEFORE the pattern is made sharp; "mush" is ground in the blend that is neither cover nor bare):
| Margin | Rounds | The two differ | Mush in the blend | Mush in open ground |
|---|---|---|---|---|
| 32 | 24 | 22% | 10.4% | 7.6% |
| **48** | **24** | 2.3% | **7.8%** | 7.6% |
| 48 | 40 | 6.3% | 8.5% | 8.2% |
| planted fault: another start | 24 | 44% | 16.7% | 7.6% |

So 48 and 24: the joint is as clean as the ground beside it. Without the blend 6% of the line would have cover on one side only. (Measured on flat test ground; not looked at in a picture.)

### THE PROOF: one whole round world of his (temperate 11), 2026-12-23
`Temp/living-ground/round.cjs` grows it, `round-check.cjs` measures it, `FILM-from-orbit-to-the-ground.mp4` shows it: the site's own camera, from orbit to the foot of a snow mountain that can be seen from space.
| Claim | Measured |
|---|---|
| Whichever piece is asked for first | the same land to the bit |
| Another machine | Linux and Windows: the same to the bit at all four finenesses (both V8; Firefox and Safari not tested) |
| Twelve computers, each growing its own share of the film | the shares fit; no jump at a share's end that I can see |
| Joints before the blend (a sheet is 0.1) | 0.000 to 0.018 mean, 0.07 worst; over a cube's edge 0.010 mean, 0.07 worst |
| Another cover just at the joint | 0 to 23% of the line, before the blend. Not seen as a line in any picture |
| The parent's rivers found in the child | 94% REGION to COUNTRY, 100% COUNTRY to VALLEY |
| One river followed from orbit to the ground | at each step within 0.7 of the parent's samples of where it was, with its water |
| Land rising as one comes nearer | 0.01 of height a step, a tenth of a sheet |
| Pieces to land | 6 REGION, 12 COUNTRY, 17 VALLEY |

**How the water gets in at the rim** (the heart of it): where the parent's river crosses a piece's rim inward, that is a door: its water is let in there, once, at the lowest sample, and the rim round the door is shut so that it can't run out again. Everywhere else the rim is open. Three samples to either side are enough.
**Over a cube's edge** a piece simply goes on past the edge in its own face's plane; its neighbour lies askew to it, and the blend joins them.
**Roughness at each step** is the world's own noise, fixed to the ball; near the sea it is the world's own finer coast (`sample` at this fineness less `sample` at the parent's), so bays and capes stay his.

**The same for everybody.** A piece may read only its parent, its place and the world's seed. Two traps, both in the bench now:
- `Math.pow`, `exp`, `sin` and `cos` may differ in the last digit between browsers, and a river that hangs on a last digit goes another way. `planet.ts` keeps to `+ - * /`, `floor` and `sqrt` for this reason. The causes must too (roots by `sqrt`, curves from small tables).
- Water never chooses between two equal ways by the order it looks at them, but by a number fixed to the place.

**From orbit to the ground without a seam.** Orbit draws the WORLD's and REGION's land; a VALLEY is made from them, so a river is where it was. Colours agree because every fineness asks the same contest with the same rain and warmth; only the slopes get finer, so a border sharpens and doesn't move. As tiles do now, a finer piece dissolves in.

**Free for each cell or worked out once?** All causes run once for a piece, in the helper threads. The contest can also be asked for one sample alone, since what neighbours do is read from the coarser land. So a tile can ask it at any fineness. Nothing here is paid for each cell of each picture: PAPER LAND's cost stays as it is.

## 7. Cost
Measured on Luke's laptop, alone, 2026-12-23 (`time.cjs`): one piece of 192 x 192 (128 and its margin), plain JavaScript, one thread.
| | Milliseconds |
|---|---|
| Rain, 6 rounds | 71 |
| Where water goes, once | 9 |
| Rivers as lines | 20 |
| Crumbs away | 8 |
| Who lives where, 3 rounds | 283 (812 at first: nearly all of it was noise for ragged edges, now asked for only where it can decide; the same answer at every place) |
| Thirst, 30 rounds (dry land only) | 105 |
| Ice (cold land only) | 14 |
| Wind, 10 rounds (sand only) | 120 |

(That table is the first cut. The round world's pieces, on the same laptop, stand at about 150 ms (134 to 176): rain 61, contest 24, roughness 21, the parent's land 14, water 13, lines 10, the rest 6. The WORLD step is 1.1 s, once.)

### A landing in two seconds (the number that decides card 3)
**Whole means:** COUNTRY pieces in to 0.1 radians round the camera, REGION beyond to the horizon. PAPER LAND reads the ground some nine cells apart, so at 1.014 radii VALLEY is only seen within 0.03; it dissolves in after.
| On the laptop, two helpers (piece times measured, the order of work played through, not run in the engine) | REGION whole | COUNTRY whole | VALLEY in |
|---|---|---|---|
| From cold | 0.6 s | **1.5 s** | 2.7 s |
| Coming down in 2 s, from touching the ground | 1.4 s before | **0.5 s before** | 0.7 s after |
| Coming down in 3 s | 2.4 s before | **1.5 s before** | 0.4 s before |

**What gets it there, by what each gave:**
1. **Growing on the way down.** REGION is asked for when the fall begins, COUNTRY soon after, VALLEY at a third of the way. It hides about three seconds.
2. **Something true from the first picture.** The WORLD step is there before one falls; a coarser land is always drawn until the finer is in. Nothing is ever blank, and nothing is wrong, only soft.
3. **The contest without idle work:** 283 ms, then 124, then 24. Noise only where two kinds can still win; no curve worked out where a need is plainly met or plainly not; warmth and slope judged once and not every round. The same answer at every place: all four fingerprints unchanged.
4. **Fewer pieces:** by what the drawing can show, not by what the eye might wish for.
5. **Water's way looked for every second round,** roughness at every second sample.

**So card 3 is affordable.** What can still spoil it, and isn't measured: the helpers share the laptop with the drawing and with the tiles' own baking; and the WORLD step's 1.1 s must be over before the fall begins (it can run when a system is entered, as the river net does now). The dearest part left is rain; it is plain arithmetic on flat arrays.
**Not measured:** the helpers doing this while the page draws and bakes tiles; memory (a piece kept as height and cover is about 80 KB; 200 kept is 16 MB); the WORLD step's new rounds of cutting (55,000 cells: by the table above about a tenth of a second for six rounds).
**For each picture: nothing new.** Tiles are read as today.
**Orbit:** needs up to 48 REGION pieces for the side one sees. Too many at once: from orbit draw the WORLD step's land, and let REGION pieces come as the camera nears.

