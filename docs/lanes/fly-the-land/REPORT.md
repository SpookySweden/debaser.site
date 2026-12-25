# FLY IT: report

**To fly it:** open the site's board with `?land=1` in the address (`/forum?land=1`), put the site's window away, and roll the wheel. The page opens over the prepared world; 27 rolls take one to a river's bank, the arrow keys walk, and rolling back takes one out until the world is a small ball. Without the key nothing is different.

## Since the landing (25 December, 20:00Z): two faults the first proof missed
`main` has the flight as it stood at 00d44ced8. **It lacks the first two cures below; both faults are on `main` now.** They show on worlds whose land is made as one flies, seldom on the prepared one.

| Commit | What one saw | Why | The cure |
|---|---|---|---|
| **0c2716260** (one line in the line's `round/squares.ts`) | **Coming down there was no ground below, only a flat pale colour:** in four of about 195 drops on random places, and now and then all the way down | The box a piece of land is found by was told by its four corners. On a ball the middle of an edge bulges past them, for a whole face by 22 of 100. So along the edges of the ball's six faces a strip of up to 800 km was neither drawn, nor missing, nor asked for | Points along the edges too. After it: 295 drops, no lasting hole |
| **4f2c9bbc1** (`fly-the-land-on.ts`) | **The fall stood still for good,** at 224 km or 875 m | It waits for finer land under the eye, but the drawer asks only for what is in the picture | The fall asks for that square itself |
| **3e833df32** (one line in the record's `grown/record-live.ts`) | not seen by itself, found in a dump: the height under one read as nought after a long journey | The store threw out the ball's two coarsest levels, which nobody asks for twice | They stay (15 MB at the most) |

**For the keeper, not mended:** since things grow by themselves (b5458551a) a landing on another world wants 38 to 44 squares of level 8 at once. A level is handed out whole, so the fall hovers at 55 m until the last is made, though the one under the eye has long come: 14 to 42 s for the whole way down here, once over 70 on a busy machine. Handing out those round the eye first would cure it (`RecordLand.ask`, `held`).

**Joined:** the line up to 445adec1a, `main` up to 8fae29506. What stood in `for-the-line.patch` is in the line, so the file is gone.

**Proof over that join,** `node Temp/check-fly-the-land.cjs --plants`, every plant found; `npm run verify` passes. All in this container, the fleet wasn't used.
| Claim | Found |
|---|---|
| BOX (new) | pieces of 8 sizes lie wholly in their boxes; planted, by four corners: 552 km out |
| FOOT (new) | the fall gets down though the drawer never asks for the land under the eye; planted: it stands at 56 km |
| FIRST | 0 questions too early; 118, 136, 183 ms. **Not in it:** the first use of `close`, for which one picture waited 14 to 16 s on this imitated card (point 2 below) |
| SAME, QUIET | 0 of 1,008 pictures differ from `main` without the key |
| BENCH | 0.00 cells of 100 at all five heights |
| LAND, LOST, NONE, ANY | hold; ANY in 22 s |

FIRST was red once in between (over a second, no land within 25 s) and FOOT once (55 m after 70 s). The standstill was 105 to 189 ms in five goes by itself right after, and three more with its plants; I take the red for a busy machine but didn't prove it. FOOT's was the hovering above; it now has 170 s and says how long it took. "Without land" counts, on other worlds, only pictures that differ from what lies behind in under 2 of 100 cells: open sea has one ink in both.

**Open, read at 19:16Z and not begun:** the land takes some 2,200 MB over the page without it on the small chip, the aim is 500 (FEEDBACK.md on `main`).

The strips are new, taken over this join; I looked at both sheets, and at the bank in full size. The film is still that of 4c3fe3d0b.

## The second flight (25 December, evening): the paper map on the real page

**Kept:** the bank, the river, the walk; every picture without the key (0 of 1,008 differ). **Better:** one world in one style from a ball to the bank and back out: the printed map lies on the real page. The page opens on it. Nothing stands still while the card gets ready.

### What isn't right
1. **NO REAL CARD HAS DRAWN THIS VERSION.** Everything here was drawn by a processor imitating one. **Please time on the small chip:** the longest standstill at a first visit, the first use of `close` (the ground at one's feet), and `READ BACK` in the corner from one to seven rolls out.
2. **The first use of `close` may still be felt.** It is done as soon as the program is there, on one cell, and no ground is made with it before the card says it is through, so the sky's thread never waits for it by itself. But a card does one thing after another: while it puts that program together other pictures wait. By the last measure on the small chip that was 0.0 to 2.1 s, before the calm patches left the program. Here, on the imitated card, 15 to 19 s: that number says nothing about a real one, and it is NOT inside the 200 ms below.
3. **52 MB lie in `public/land`, on this branch only.** The feedback of 15:40Z: they don't go to `main`. They are the picture to hold the land against that is made as one flies. First come 19 KB (the small ball), then 4.6 MB (ball, map, inks), the rest while one looks. They grew from 35 because the record plants twice the trees: the near things are 22 MB of it.
4. **The landing lies some 17 m from the first flight's and looks another way** (32 degrees): a clean copy of the bench picks it so since the record is in.
5. No clouds under one, seen from above; the sky has them.
6. Rolling out past 12,000 km the ball turns upright by itself. That is the page's orbit, which holds every world upright.
7. The world's year stands still as its day does. It keeps one face to its sun and ran round it in some nine seconds; from out in the sky it whirled away beneath one.
8. On the ground the meadows from 100 m to 10 km are still the broad smears of the line. `country` is for that.

### What one sees, second by second (this container, four processor cores, no card)
The universe's web for some 2 s (the prepared world is looked for meanwhile, a slice a picture) · then the world, a small ball in the map's own inks · after 6 s the card's ball comes over it by the patch, finer, in the same colours. If the wheel is rolled before that, the fall waits at 1,600 km.

### The first visit
| | Before | Now |
|---|---|---|
| Questions to a program that wasn't done, which wait | all of them | **0**, down to the bank |
| Longest standstill of the sky's thread until the land lies there and 3 s more | 1,800 ms here (34 s on the small chip) | **130, 165, 195 ms**, three goes |
| Long programs that write several pictures | 2 | 0 |

What held the thread besides the programs, found by a profile, and what became of it: the prepared world looked for in one picture (1,500 ms: now 12 ms a picture) · the near things put in order and cut into tiles (630 ms: a thread of its own does it once and ends) · the first picture laid down waits for all the card has been asked (1,850 ms: the card is never asked for a second picture before it has drawn the first) · the world's first tiles (250 ms: in steps) · the roof of leaves over the landing (190 ms: in strips).

### Faults found by looking at the flight, and mended
- **Rolling out, the ball left the picture:** a turn left over from the flight before was taken up again at the border.
- **...and came back with another side:** the year, point 7 above.
- **Double rims as the ball shrank:** the drawer took an eye for still that only sees wider.
- **Shards in the sky:** the skirt of a whole face (world-afar's mend).
- **Rolls made before the land was there were lost:** on another world one stayed hanging at 1,600 km. They are kept now, and the fall goes on by itself.
- **The corner said cycle 495 beside a galaxy "from cycle 503":** the words now tell the picture's own hour.

### Proof: `node Temp/check-fly-the-land.cjs --plants`
| Claim | Found | Its fault, planted |
|---|---|---|
| FIRST | 0 questions too early; 130, 165, 195 ms at the most; no long program with several pictures | asked at once: 48 questions · two pictures: `close`, `skin` · the world looked for in one go: 1,283 ms |
| SAME: without the key | 0 of 1,008 pictures differ from `main`'s in any cell | 154 of 168 |
| QUIET | the one switch file, no thread, no file | 35 files |
| BENCH: page against bench at 400 km, 40 km, 4 km, 160 m, 1.7 m | 0.00 cells of 100 at all five | 4.8 to 55.9 |
| LAND, LOST, NONE | 108 pictures, none bare, no hole; card lost: that very picture is drawn again; no card: words | 12 bare · put there as it was · it draws |
| ANY: another living world | 312 pictures to 2.7 m, none bare, no hole (by luck of the place: see above) | 61 with a hole |

FIRST was run once more over the join with e75454e3e, the others just before it. `npm run verify` passes over that join, in this container; the fleet wasn't used. GROWN is gone from the check: it held the old grower, which nobody uses; the record's helpers have `check-record-alive.cjs`. The standstills are of an imitated card on a rented processor with four cores: near the 200, so a busier machine may well go over.

**The film:** `films/flight-2.mp4`, the whole flight, down, some steps on foot, and out again. **The strips:** `stills/2-down.png`, `2-up.png`, `2-first.png`, made by `Temp/fly-the-land/strip.cjs`: the real page in Chromium, a real mouse's wheel, a still each roll. I looked at every one of them in the sheets and at some in full size: none bare, none frozen, none in the old style. It is paced, for the machine is slow: a picture is let go when the last has been taken.

### For the keeper of the line
All that stood here is in the line by now.

`claude/world-afar` (d83d6cdbe) and `claude/record-alive` (READY, by way of the line) are joined here. Its patch `for-fly-the-land.patch`, 1 MB in place of the 52, is the next piece, not begun. `fly-the-land-grow.ts` is used by nobody any more: the record's helpers make all land that isn't in a file. I left the file; it can go.

---

# The first flight (25 December, noon)
## What isn't right
1. **No real card has drawn it yet.** Everything here was drawn by a processor imitating one. How fast it runs, nobody knows; the line in the corner is there to tell (below).
2. **35 MB are fetched, only with the key:** the land 22.1 MB in five files (the coarse ball first, 1.6, then finer), the near things and the water **13.1 MB**. Land is in the picture as soon as the first file is; until the rest has come it is plainer. Laid down as they were made the near things would be 24 MB; rounded as they are (2 mm, one in 4,000) single blades move, to the eye the bank is the same.
3. **Away from the way down there is only coarse land.** The files hold what one meets on the way to the landing, all round it, and 150 m on foot. Elsewhere the ball is drawn from squares some 40 km a sample. Finer land grown in the page is the third part.
4. **No clouds under one.** The page draws the clouds over its sky as ever, but not yet those seen from above, nor their shadows: they were part of today's ground.
5. **Farther out than 2.4 radii the page's own ball is there still,** and the change between the two is a change of style at once.
6. **OMEGA's corner words tell the real hour, the picture another one.** The universe is a new one every hour and in some hours no sun is lit; so with the key the page always opens at the same hour of it. The panel (cycle, age, "fading") goes by the real clock.
7. **The day stands still at the prepared hour** over this one world, so that everybody sees the same light.
8. The page's camera looks where the page's camera looks: the horizon a third from the top. The bench's fall looked down more steeply.
9. Walking straight on from the landing one comes into the river after some metres; one wades on its bed.
10. While the eye is still, a new shadow takes some dozens of pictures to be all there (the drawer lets no cell go by more than 8 steps a picture). On a quick machine that is half a second.
11. While the land is drawn the page still works out which cells are sky one by one; today's ground is neither baked nor grown meanwhile.

## What there is
- `films/fall.mp4`: the real page, from orbit to the bank and on foot, moved by the wheel and the arrow keys alone. It was let go one picture at a time, for the machine is slow; its bars and corner words are out of sight.
- `stills/five.png`: the page's picture beside the bench's at five heights.

## Proved: `node Temp/check-fly-the-land.cjs --plants`
| Claim | Found | Its fault, planted |
|---|---|---|
| SAME: without the key, six journeys (the map, a system, down to an orbit, the ground, on foot there, STARFIELDPLUS) | 1,008 pictures, none differs from `main`'s in any cell | the card asked for with no key: 154 of 168 on the way to the ground |
| QUIET: without the key, the page's own thread file in a browser | of the land only the one switch file is there, nothing fetched, as many threads as `main`, no hand made | sent for without the key: 17 files |
| BENCH: with it, the page's picture and the bench's at one eye, sun and moment | 400 km, 40 km, 4 km, 160 m, 1.7 m: **0.00 cells of 100** by over 8 steps of 255 | the eye a hundredth of its height aside: 9.3 to 48.4 cells of 100 |
| LAND: a fall by the wheel, land not waited for | 108 pictures, none without land, none with a hole at the foot | |
| LOST: the card taken away | that very picture is drawn again with today's ground, and the corner says so | |
| NONE: only a card the processor imitates | words, today's ground, no error | |

`npm run verify` passes; in the built site all that comes with the key is a file of its own (176 KB), fetched only with it.

**How BENCH is held:** both read the same files (the bench by its own unpacker), and both have settled with their shadows laid at that eye. Against the bench's unrounded squares some 0.2 to 0.8 cells of 100 differ from high up.

**Thin still:** QUIET counts threads on the map only (none there, as in `main`); LAND, LOST and NONE have no planted fault yet.

Two things the proofs taught: the journeys of `Temp/SPLIT-OMEGA/same-sky.cjs` go down to a world whose sun isn't lit at that hour, so **their ground is never drawn** (mine pick a lit one, and count that ground was drawn); and the bench's picture hangs on how one came there (19 cells of 100 at the bank) until its near things and shadows have settled.

## Which lines ask the switch
`fly-the-land.ts` is the switch, `fly-the-land-on.ts` all that comes with the key. `backdrop.worker.ts`: a message, before a step, after a picture. `globe.ts`: one question at the head of `drawOnce`; where the card draws the ground nothing is baked, the ball is smooth, and its cells are left alone. `CanvasBackdrop.tsx`, `Backdrops.tsx`: the key read from the address, the line in the corner, OMEGA worn (never saved). `last-hand.ts`: a card the processor imitates counts with `?land=soft`, for checks and films.

**Merging the line's news is enough,** as long as `Round`, `Near`, `lookOf` and `finerOf` keep their doors; new kinds of squares need `Temp/fly-the-land/pack.cjs` run again (after `Temp/round-ground/fall.cjs` and `things.cjs`).
