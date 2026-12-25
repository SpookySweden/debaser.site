# GALAXY ARMS: into a galaxy, by five places

Branch `claude/galaxy-arms`, cut from `claude/think-galaxy-posts2-1225` (the bench) with the newest `main` merged in.

Lane A of two. **You own:** the way in and what hides and glows on it (dust, clouds, the joining). Lane B, `docs/lanes/galaxy-suns/`, owns the suns and clusters. The seam is fixed below, so neither waits.
**Goal:** `aim.png` (a young galaxy; the bench's pictures). After it an old one: `../galaxy-suns/aim.png`, a direction, not yet a goal.

## What is wrong on the page today
One rolls into a galaxy with arms, lanes and a warm heart. Within four rolls the light goes out and the arms with it: grey-brown dust, single suns. Some rolls on, round orange glows all alike hang on black, with level rows of dots between them: no arms, no lanes, no near and far, nothing to steer by.

## Your neighbours: leave theirs alone
- **`claude/light-stays`** mends the four rolls in which the light goes out on today's page (`HANDS` in `hearth-live.ts`). Merge it as soon as it is green and build on it: with your switch off its picture stands, dot for dot.
- **`claude/galaxy-map`** has the names, roads and ruler. `post-map.ts`, `post-names.ts`, `PostNames.tsx` and `POST` in `posts.ts` are its own. You keep the way down and the haze: `PATH`, `Low`, `HAND`, `posts-haze*.ts`, `haze.c`.
- **`claude/torn-galaxy`** tears a galaxy at a black hole out of the galaxy's own suns. They are the same suns lane B draws. What your arms do in a galaxy while it is torn is not settled: say what you find.
- **`claude/the-sky`** takes your work in: join there, not each lane by itself.

## Five places, the young one first
| Place | Kind | What one sees | Why it works |
|---|---|---|---|
| 1 The whole | one stops, chooses | the galaxy, black round it; names come at rest (`galaxy-map`) | calm; everything can be read |
| 2 The coast | one goes through | the disc tips up; torn dark clouds before it, arms like headlands, the heart far behind | what was a picture gets an edge and a horizon |
| 3 Between the arms | one goes through | rose and blue clouds beside and under one, dark lanes one before the other, the band all round | near things go by fast, far ones hardly: that is what closes round one |
| 4 A neighbourhood | one stops, chooses | seen a little from above: bright suns, each its own; one rose cloud | calm again; one can pick |
| 5 On to one sun | one goes through | level again; the cloud has grown great, suns go by | what one saw from afar is now round one |

Every place grows out of the one before by distance alone, the same rolls out as in. Nothing comes or goes at once. Hand over to today's sun at some 500 light-years.

**The bench:** branch `claude/think-galaxy-posts2-1225` (it joins the finished `claude/the-posts` with a `main` of this morning; kernel: `bash Temp/posts/build-haze.sh`, needs clang, GitHub has it).
- `Temp/posts2/near.cjs`: `madeOf` (where dark and lit clouds lie: by HEARTH's own maps, long along the arm), `cloud` (how one is drawn), true sizes: 300 to 4,000 light-years.
- `Temp/posts2/within.cjs`: `CURES` (the road: `PATH`, `HAND.leaves`, small black holes at their true size), all numbers. `strip.cjs`: a ride, roll by roll. `inside.cjs`: flashes, leaps, time.
- The exact ride of `aim.png`: see `RIDE.md` beside this.

**Already solved in `claude/the-posts`, take it as it is:** the lower road and the way back out along it, the march through the gas (`haze.c`) that cannot step over the disc, how much dust lies before a place. From the bench on top of it: a line asks the rough gas five times as often, on a quarter of the lines, every line anew (rows in turn made it flicker); the faintest light thins out instead of ending in a circle (`FADES`).

## The core: quick and still
Limits, whole picture, in all three windows (384x216, 480x258, 600x323): **middle 14 ms, one in twenty 18, longest 35.** The bench is plain code at 70 to 119 ms in the smallest window; the other two are not timed.
**Measured, one piece taken out at a time** (384x216, young galaxy, ten slow rolls; GitHub run 51792453912):
| Without | flashes / leaps | clouds, ms |
|---|---|---|
| nothing taken out (whole picture 91 ms) | 9,734 / 13,737 | 53 |
| the dark clouds | 5,837 / **4,848** | 8 |
| the lit clouds | 9,452 / 12,253 | 60 |
| the great suns (lane B) | 4,776 / 10,028 | 49 |
| clusters, halo, stream (lane B) | 8,809 / 13,063 | 46 |
| all of these | 453 / 143 | 0 |

- **Time: the dark clouds.** Some 600 of them, each asked for every dot it covers, two looks into the folds a dot, in plain code; a near one covers the whole picture. After them: small suns 8, listing 6, and **12 ms for `edgeOf`, which draws nothing at these settings: leave it out.**
- **Flicker, my best guess (read, not proved), in this order:** the folds of a cloud are asked where the line passes nearest to its middle, and that place slides over the cloud as the eye moves, so its pattern swims; clouds are sorted into 40 shelves of distance, and one that changes shelf changes places with another at once; within 2.6 of its own lengths a cloud goes from its box to the whole picture. Part of the count is no fault: a black cloud before bright gas that truly goes by counts as a leap. So first make the dear truth (every dot asked 8 x 8 times) and count that.
**Ways to try, in this order:**
1. **Made once, kept:** where the clouds lie, with the galaxy's maps, in its helper. The folds are one block already.
2. **A line for 4 x 4 dots,** in the kernel, four at once; evenly between; only the edge is cut dot by dot. That is how the march got from 8 ms to 2.
3. **Far clouds kept as small pictures** until the view of them has turned by more than about two degrees; only the few near ones anew.
4. A cloud smaller than three dots is one dot. One wholly behind another dark one is not drawn.
**Rules against flicker:** what is painted on a cloud hangs on places in the cloud, never on the screen or on how far off it is; no hard threshold without a soft edge at least one dot wide; the order of two clouds never flips at once.

## The seam with lane B
Once a picture you give two planes, one number a dot: `veilFar` (how far off the cloud stands that hides here, in the galaxy's radii; none: Infinity) and `veil` (how much light still comes through it, 0 to 1). Your clouds are laid first; B lays its suns after, each dimmed by `veil` if it stands farther than `veilFar`. New file `starfieldplus/arms-seam.ts`, **pushed in your first hour** with planes that hide nothing, so that B can start. You own `posts.ts` (but for `POST`), `posts-haze*.ts`, your lines in `hearth-live.ts`, `Temp/posts/haze.c`, new `arms.ts`, `arms-clouds.ts`; B owns `arms-suns.ts`, `arms-knots.ts`. One switch for both, `ARMS.on` in `arms.ts`, **off** in the last commit; `?arms=1` turns it on for one tab.

## Proof: `Temp/check-omega-arms.cjs`, each with a planted fault seen red
1. Off: every picture as `main`. 2. In and out by the same rolls: the same pictures. 3. The light in areas never falls below two thirds of the roll before, whole to 500 light-years. 4. A cloud's mark, worked back into the galaxy from ten pictures, is one place. 5. Slow way, ten rolls (`inside.cjs`), clouds alone: with the eye still, none at all; on the way, no more than a tenth over the dear truth's own count, on three galaxies. 6. The time limits, in Chromium, five rounds, all three windows.

## Show
First a film of 20 s, near-black, the whole to a sun and back, straight out of the engine; then the five places beside `aim.png`. Not before it looks as it will look.
Rules: `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`. Never push `main`, no pull request, no database, no drawn artwork. No name and no typed words of the owner. Read `FEEDBACK.md` beside this on `main` whenever you push. `REPORT.md`: first what is not right. Last commit's subject: **GALAXY ARMS READY**. Films and stills stay on your branch (`docs/lanes/README.md`).
