# ROUND GROUND: one drawer for a world's land, from high orbit to the bank
**What one will see:** one falls toward a world and lands in it. The land under one is the same drawing all the way; nothing is swapped, nothing pops.

**Start** from `origin/claude/world-ladder` at its newest, merge `origin/claude/last-hand` (they join cleanly); branch `claude/round-ground`. From `origin/claude/one-ink-one-air` don't merge: take `one-ink.ts`, `one-air.ts`, `ground-inks.ts`, `sun-hue.ts` (all under `terrain/`) as they stand and leave them unchanged. **Yours:** a new folder `app/lib/backdrops/starfieldplus/terrain/round/`, `Temp/round-ground/`, `Temp/check-round-ground.cjs`, `docs/lanes/round-ground/`. Nothing else: joining it to the site is a later piece. **Read first:** `docs/lanes/world-ladder/PIECE.md`; `last-hand.ts` (your drawing is its `land(gl, w, h)`); the two reports of LAST HAND and ONE INK; on `origin/claude/valley-3`: `docs/lanes/valley-3/FEEDBACK.md`, `Temp/valley/page/` (`shaders.cjs`, `card.cjs`, `lists.cjs`). Then the bench, `git fetch origin claude/think-paper-fits-48e9d8 && git worktree add ../bench db200dbb8`: `Temp/whole-world/journey.cjs`, `look.cjs`: five pictures down one river. It is read and run, it doesn't ship.

## 1. The budget comes first
The floor is a laptop's built-in chip, 16.7 ms a picture at 600 x 323; the rest of the picture needs some 4 of them. Measured: the valley's second round takes 6 ms on a GeForce RTX 3060, and about **300 ms on an Intel UHD 630** with everything there, 20 to 40 ms with only the coarse land. The laptop's chip is taken as three times that one. **So a picture may take 38 ms on the small chip: an eighth.** By proportion, not by measurement:
| A picture | Valley, round two | You |
|---|---|---|
| Faces, shadows and all | 3.65 million, 19 a cell | **400,000**, 2 a cell: 180,000 land, 120,000 what stands on it, 100,000 shadows |
| Looks | 388,000 | 194,000: one a cell |
| The ground's colour | worked out from noise at every look | **read from a kept skin,** three readings at most |
| Skins made new | | two pieces at most (33,000 looks) |
| Shadows | near and wide, when moved | near ones only, one picture in eight; hills' shadows kept in the skin |

**Which rung that is:** the coarse land alone fills the budget today, since it works its colour out anew at every look. So your rung is the LAND, with its colour kept, and nothing standing on it. What that frees goes to near things, from the feet outward, by valley-3's rungs: take its table when it is there (the rung at 38 ms or less on the small chip) and its things as they are. Make no ladder of your own.
A **skin** is a piece's own small picture, a texel a sample: ink, slope, wetness. Drawn once by the card with the valley's own sums, then only read.

## 2. How
- **Pieces of the ladder at every height,** each level from where its sample is a cell wide: some 14 in view a level. The mesh needs a step only every three or four cells, finer along the skyline; the skin's slopes give the light. Above COUNTRY the same squares, read by `groundAt`.
- **What is new grows:** every fourth sample of a child is its parent's, so a piece comes in lying on its parent and rises into its own shape. A piece is shown only when its neighbours are there; until then the parent is.
- **Exact:** every piece is told from the eye, its middle worked out in doubles; a card's numbers from the world's middle are half a metre off. From a hand's breadth to 2,300 km one plain depth is not enough: spread it by the logarithm.
- **Cracks:** a skirt along every rim, over a cube's edges too.
- **Height glides.** From orbit the site draws land ten times too tall; on the ground it is true. The bench had 3 at 400 km, 2 at 40, 1.25 at 4, 1 below. One smooth curve of the eye's height; the eye rides on what is drawn.
- **Rivers** as on the bench: which are drawn hangs on nearness alone, never on the slant.
- Light, air and inks: the two files of ONE INK, and the sky the site already has as `behind`.

## 3. Order, a push after each
1. **Within three hours `Temp/round-ground/measure.html`:** one file, no server: the land alone, out of the ladder's three real pieces and the bench's levels, from 40 km, 4 km and 1.7 m, half a minute each, turning; in large letters milliseconds a picture (the card's own clock where it has one), faces, looks. It is run on a small chip for you. Over 38 ms there: go down before you go on. 2. The five heights, one below the other, beside the bench's (`stills/five.png`), by the evening of the first day. 3. **The fall, a film of 20 seconds,** 2.4 radii to the bank (`films/fall.mp4`). 4. The near things. 5. Low sun, red sun, thin air, none.

## 4. The first proof (`check-round-ground.cjs`)
| Claim | Planted fault that must turn it red |
|---|---|
| In 1,200 pictures of the fall the skyline never jumps by over a cell more than the eye's own way explains | a piece shown at once in its own shape |
| Never sky under the skyline | no skirts |
| 1,000 places land on the screen where the ladder's own heights put them, to half a cell, at five heights | places told from the world's middle |
| Eye still, pieces coming in: no cell changes by over 8 steps of 255 from one picture to the next | a skin swapped, not eased |
| The budget is counted in every picture and never passed | a mesh twice as fine |
| The card lost and given back: the land is there again within two seconds | |

**Nothing switched on:** nothing on the site reads the folder. `REPORT.md` begins with what isn't right. Push early and often, read `FEEDBACK.md` here whenever you push, add files under Temp by their own names. The repository is public: no names, no private paths, no quotes. No drawn artwork. Last commit: `ROUND GROUND READY`.
