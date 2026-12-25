# WORLD LADDER: report

The land of a world no longer ends at 6.2 km a sample: five levels under COUNTRY, each four times finer, down to 6 m, on every green, ocean, sand and ice world. The river found from 400 km up is the same river at 100, 25, 5 and 1 km. Branch `claude/world-ladder`. **Its switch, `GROWN.deep` (`grown/deep-switch.ts`), is off:** the land and its tiles are the branch's it began from, number for number, and nothing more is loaded.
**To look at:** in `stills/`, one river each from 400 km to 1 km, my own shaded relief from above: `one-river.png` (green, between hills), `bends.png` (green, flat), `sand.png`, `ocean.png`, `ice.png`; `site.png`: the site's own picture, left without the ladder, right with it. The way down as films: `down.mp4` (green, 20 s), `down-sand.mp4`, `down-ice.mp4` (12 s each). What a piece is: `PIECE.md`; three of them as files: `pieces/`.

## What isn't right
1. **Floors move the land more than on the bench.** Where a level lays a valley's floor of its own, the ground there and at its foot is off what the level above says by 1.5 to 13 % of the land's spread (DISTRICT 1.5, VALE 8, PARISH 12.6, FARM 6.6, FIELD 7.4); on the bench it was up to 1.2 %. All else keeps to 0.15 to 0.38 %. The cause: by the brief's law a floor is as wide on a steep hillside as on a plain. I'd let it narrow with the river's fall; that changes the law, so I left it.
2. **One river in some 3,000 doesn't go on beyond a joint:** water that the level above hadn't handed down and that each of two pieces gathers for itself in its own way, or two COUNTRY pieces that disagree at a cube's edge.
3. **One stretch in 2,000 of what is handed down is no longer where it was** (53 of 103,714): lesser rivers beside a greater one, led to it sooner or cut off by a swing. None of them is a great river of the piece.
4. **Here and there a gorge that has no cause:** where COUNTRY's own pieces lie up to a hundred metres apart at their joint, the river cuts down to go on falling, and the land beside it is heaped up a little for what was taken. Seen in one piece of some 200, `temperate:0` at PARISH: 20 m deep in a plain. I tried damming it instead, and heaping up less: both made the land as a whole fit worse, by two to five times.
5. **Side arms sometimes end blunt,** a few widths from their river, and small brooks (under 64 samples of land) may break off at a joint: each piece finds those for itself. The site draws rivers from 564 samples of full rain on, so it hardly shows them.
6. **When DISTRICT comes in, a river moves aside a little,** by one or two of COUNTRY's samples: COUNTRY draws its lines with a wide bend that its own beds don't have. Likewise where a river begins to swing: up to two and a half of its widths.
7. **The site can't show FIELD:** its finest tiles have 48 m a sample, so it asks as far as FARM.
8. **Ice is only laid over:** its surface is COUNTRY's, smooth, its edge ragged. No crevasse, no moraine, and the tongues keep their own lines.
9. **Banks:** the river's width now changes along it, and it has islands where an arm runs beside it. Bars and what lies on them aren't made here.
10. **Lightly looked at:** deltas and the beds of canyons on top of the ladder. Both are laid over it as they were over COUNTRY; I judged no picture of one closely.

**In a real browser** (development server, every land and the ladder on, a green world from orbit to the ground: `Temp/world-ladder/browser.cjs`): the page's own helpers grew DISTRICT, VALE and PARISH on the way down, no error; FARM came in one run and not in the other, which stopped sooner; I didn't look into why. The built site with the switch on I haven't ridden.
11. **From low down in the site's own picture a river with arms is a blotchy belt:** its water, islands and arms are each hardly wider than a sample. Rivers with little water I draw broader than they are, or they were rows of dots.

## What the feedback asked for
| | |
|---|---|
| Hills combed | It was COUNTRY's small rivers, one a sample, handed down side by side. Small water now goes over to greater water a sample or two beside it: they branch, get fewer and deeper downhill. And under some 3 samples of land no water cuts at all |
| Side brooks straight and evenly apart | The same, and on flat ground a brook bends twice as much |
| The great river must bend | It swings: a wave of some 11 widths, up to 2.6 to either side, decided at the level under its floor's, less the steeper it falls. On flat floors rivers are 1.44 times as long as their valleys (the net's own steps make 1.17 of it) |
| Banks like a pipe | Width that changes, side arms with three tenths of the water, islands between |
| A dry and an icy way down | `down-sand.mp4`, `down-ice.mp4`; ice worlds have the ladder now |
| The land as it is read, true shape, wetness, level 8 | `landOver` and `neededFor`, `shapeOf`, `wetness`, METRE in `ACROSS`: PIECE.md, 7 |

## Proved: `node Temp/check-world-ladder.cjs` (some four minutes on four cores; `--plants` two more)
| Claim | Count | Its planted fault, seen red |
|---|---|---|
| JOINTS | ten worlds, 995 joints (91 over a cube's edge), 2,974 great rivers: 1 lost | handed down only from 400 samples: 34 of 284 lost |
| MEANS | DISTRICT 0.38 %, VALE 0.15, PARISH 0.37, FARM 0.17, FIELD 0.20; floors by themselves, see 1 | a floor widened again: 5 % |
| RIVERS | 300 pieces: 0 of 6.1 million steps climb; 53 of 103,714 stretches not where they were; none stops on dry land | a bed raised by a metre: 498 climb; broken ends left: 69 stop |
| BENDS | 13 rivers on flat floors: 1.44 times their valley, a wave 11 widths; 36 of 1,922 places of the line told lie off the next level's bed | no level told to bend: 1.17 |
| BELOW | 4,356 heights as they are read, both sides of a rim alike; 32 ways as long as on the ball | its own say alone at the rim |
| SAME | 40 pieces in two orders and by a helper: to the last bit | a neighbour read that may not be there: 8 differ |
| NAMES | 16,000 places on eight levels lead back; PIECE.md and the code say the same numbers | 4,096 places a side: 3,921 don't |
| READ | 2,969 places as the tiles read them: the ladder's height; 14,095 places on its rivers: all wet; none wet where none runs | COUNTRY's line kept: nearly all dry |
| WANT | straight down: 18 DISTRICT, 17 VALE, 17 PARISH, 14 FARM asked for, coarse first, near first, after their parents; off: none | the farthest first |
| OFF | 208 pieces and tiles, fifteen depths, four kinds of world, all other lands on: the branch's | a millionth added: 180 differ |

What I allow myself: JOINTS one in a thousand (see 2), RIVERS three stretches in a thousand (see 3; a river counts as there when a greater one that swings over its place has taken it up), and MEANS is held over all of a level's pieces together, not by each: the worst single piece is off by 19 % (see 4). On a world with ice a river may stop at the ice.
**The films, measured:** from one picture to the next, the zoom taken out, a cell changes by 2 of 255 in the middle and 5.5 at the most (green), 0.6 and 0.9 (sand), 0.7 and 1.0 (ice); the greatest changes lie side by side, no single picture stands out.

## Speed
`node Temp/world-ladder/time.cjs`, alone on the machine and on mains, a minute and a half: each level beside a COUNTRY piece of the same run, and whether one is dearer. Cloud machine, one thread, every land on:

| ms, the middle one | COUNTRY | DISTRICT | VALE | PARISH | FARM | FIELD | longest step | a tile 11 deep, with / without |
|---|---|---|---|---|---|---|---|---|
| green | 142 | 71 | 70 | 78 | 69 | 93 | 40 | 6.3 / 5.0 |
| sand | 148 | 76 | 70 | 77 | 67 | 92 | 35 | 7.4 / 6.9 |

One in twenty takes 95 to 160. The first tile on a new piece also works out that piece's river lines, once in each thread: some tens of milliseconds, not in the table.
A piece is 307 KB. Straight down from orbit 66 are asked for, 20 MB in each thread that holds them; 80 are kept at the most.

## Other checks
Green: `npm run verify` (lint, tokens, types, build); LANDS TOGETHER 2 and LANDS TOGETHER, LAND BY RAIN, land in the picture, seas, canyons, deltas, ice, reefs, who lives where, thirst, dunes, dried sea, fire, the helpers' own (bake 2). They ran before the last changes to how the tiles read the ladder, which touch nothing while it is off; the ladder's own check, `verify`, the times and the browser ran after them.
**Red: `check-terrain-soft-landing`**, one claim: the practice ground `main` brought knows fewer kinds of ground than the lands together have. It is as red at the commit I began from, the two just merged; the practice ground isn't mine to change. It wants a bigger one before the lands go on.
Not run: the site-wide laws and the other terrain checks.

## What I changed that others may lean on
- `grown/ball.ts`: from DISTRICT on a piece's name is greater than an int32 (PIECE.md, 2); REGION's and COUNTRY's are what they were. `ACROSS`, `SIZE` and `NAMES` go on to METRE; `FINEST` is still COUNTRY; the last that is made is `DEEPEST`, FIELD.
- Merging `main` met four files outside my own (`BackdropThreads.tsx`, `backdrop.worker.ts`, `globe.ts`, `tiles.ts`): both sides kept, but the first pictures' practice is `main`'s new one. The lands had asked for the old one on small screens too; whether the new one does all they need there I haven't looked at.

## Decided alone
- All is worked out as on a ball of the Earth's size; another world is the same land at another scale (`deepestFor`).
- The coast bends below COUNTRY's samples at every level: its own steps by six kilometres.
- DISTRICT also lays the floors wider than its share, to 9 km: nobody above it does.
- A river that breaks off is led to the nearest water, higher water counting as farther; where there is none it ends in a pool.
- Under COUNTRY the helpers are asked for no more than is seen, to spare memory.
