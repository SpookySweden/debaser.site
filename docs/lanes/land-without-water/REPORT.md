# LAND WITHOUT WATER: report

**Kept:** with the switch off (`LAND_WITHOUT_WATER.on`, `terrain/round/dead-land.ts`, off in every push) no thread more starts and every world has today's ground; a world's own hue. **Better:** through the page's own thread a dead world is a printed ball with its ringed basins, its dark flood and its rays, from space down to 400 km, under a black sky.

## Step 1: WHAT A SQUARE COSTS, now and before
On the page's own helpers in a browser, four cores, quiet; one run of each in its last form (earlier forms lay within a tenth of it):
| | one helper before | now | two before | now |
|---|---|---|---|---|
| a square | 68 ms | **20 ms** | 71 ms | 26 ms |
| the ball stands (54 squares) | 3.1 s | 1.8 s | 2.0 s | 1.7 s |
| ...and the map (64 more) | 7.1 s | 2.9 s | 4.0 s | 2.3 s |
| all 224 of a view down to level 8 | 15.3 s | 4.7 s | 8.1 s | **3.1 s** |

A second world, with three rays: 29 ms with one helper, 34 with two, 4.0 s for the 224. Two threads share this machine's memory, so each is slower than one alone. By level on the bench: 16 to 20 ms at 1 to 4, 7 to 14 from 5 on, 45 at level 0 (six squares in all). The first second is code being compiled in the helpers; it goes by while one still flies there, if they begin at the choosing.
**How** (`round/dead-fast.ts`): what is smooth over a square is reckoned at every second or fourth sample and laid between; what happened to the world is laid down over the whole square, one thing after another; each small crater is looked up once a square. The heights are `sample`'s: the greatest difference 0.013 of a sample's step at any level, in the middle under a centimetre; two neighbours on a face have the same edge to the last bit (`Temp/land-without-water/fast.cjs`).
**The price of it:** that file says over again what past.ts, planet.ts and finish.ts keep to themselves. So each helper first holds three squares against `sample`; if they disagree the world is made the plain way, slower, never another land. `guard.cjs` asks the same of all 279 dead worlds and must be run whenever one of those three changes.

## The first count (made plainly, each sample asked for by itself)
On the page's own helpers in a browser, four cores (another job of this lane ran beside it):
| | one helper | two |
|---|---|---|
| a square | 68 ms | 71 ms |
| the ball stands (levels 0 and 1, one side: 54 squares) | 3.1 s | 2.0 s |
| ...and the map (level 2, 64 more) | 7.1 s | 4.0 s |
| all 224 of a view down to level 8 | 15.3 s | 8.1 s |

By level (one thread, the bench): 45 ms at levels 0 and 1, 70 to 77 at 2 and 3, 74 to 85 from 4 to 8. **A world with few hits (37 things in its list) costs as much as one with many (113).** That is three times over the 25 ms.

**What makes it dear** (middle levels): the ground from before its past 50 of 80 ms, for each sample goes through up to 30 waves though most of them are as good as even over a whole square; small craters 25 in 100, for each sample looks into 8 cells of each of up to 14 sizes. The great things of the list (basins, flood, gorge) cost next to nothing, and so do the kinds.

## Stills (`stills/`, 600 x 323, the page's own thread; the world's turning held still)
`basin-8000-km.png`, `basin-1800-km.png`, `basin-400-km.png`: one world, its ringed basin in evening light. `today.png`: the same world today. `flood-1800-km.png`: a drowned basin. `low-sun-400-km.png`, `-1-km.png`, `-foot.png`: the sun 7 to 8 degrees up.
