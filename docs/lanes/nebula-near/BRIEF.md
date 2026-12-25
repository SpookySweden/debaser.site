# A cloud in three ways: afar, before you, round you
**Your branch: `claude/nebula-near`, cut from `claude/nebula-near-1224`** (it holds the bench and the pictures this brief speaks of); merge the newest `main` at the start and before the end. Read first: this file, `Temp/nebula-near/law.cjs`, then `app/lib/backdrops/starfieldplus/nebula/` (`march.ts`, `kept.ts`, `live.ts`, `helper.ts`, `volume.ts`). Another lane may be changing how a cloud looks from OUTSIDE in the same files: fetch `main` often, and leave that look alone.

**One sees:** a cloud is one body and has one law, but is met in three ways, and each goes over into the next without a cut, going in and coming out.
1. **AFAR** (it is a thing in the sky): exactly as today, to the last cell.
2. **BEFORE YOU** (it fills the picture): a landscape. Dark cliffs with lit rims, bays one can fly into, towers. Smaller shapes come out of the large ones all the way in, down to a cell. Its near parts slide past the far ones.
3. **ROUND YOU:** no surface any more. Haze on every side, brighter towards suns that stand hidden in it; red where the gas glows by itself, blue where it only throws light back, brown-black in dust. Stars redden, go out, and come back. Wisps and grains stream past the eye. Now and then a wall of dust, or a clearing round a young sun. Never black gaps in rows.

**The measure:** `docs/lanes/nebula-near/three.png` (the three, side by side), `three-today.png` (the same places today), `film-sheet.png` (sixteen pictures of ten seconds in and out), `cut-from-above.png` (the gas itself). Make the films yourself, about ten minutes on GitHub's Linux computer, and watch them before you write a line:
`bash Temp/nebula-near/film.sh in-and-out way=right film=10 fps=30 size=600x323 big=2 crf=20` and the same with `in-and-out-today ... law=old`.
The bench is the look to reach, not the way to reach it: it looks at every cell anew, 1.6 to 7 s a picture.

## Why it feels like layers today (measured on one cloud, 1,000 lines of sight from each place)
| Cause | Measured from inside | Where |
|---|---|---|
| The gas itself lies in thin veils | a line meets about 4 pieces, each 0.1 of the cloud's size, with 0.15 to 0.18 of nothing between; the longest gap 0.7 to 1.0 | the hollow's glow goes by the square of e to the 7 times the fold: between threads next to nothing is left |
| What is near is not counted | 2.4 to 2.7 times as much light lies there as is shown, nearly all of the difference nearer than 0.3 | `march.ts` `NEAR` = 0.62 |
| One distance for all on a line | after a move of a tenth of the cloud, what is seen is 11 to 15 cells out of place, one line in ten 23 to 54 | `kept.ts`: one `near` a knot. So the picture goes by as a shell, and the next takes its place |
Our steps along the line are NOT a cause: steps a fourth as long find the same light and dust within some 7 in 100 (light at one place 13) and still more, still thinner pieces.

## The law
**One number decides, and nothing else: how much of the SKY the cloud takes** (`skyOf`: 0 far off, a half at its edge, all of it in its middle). Not time, not a key, not which way one flies.
- `near` goes from 0 to 1 between 4.5 and 19 in 100 of the sky; `inside` from 0 to 1 between 42 and 72 in 100. At 0 and 0 no number of today's look may change.
- **`near`:** finer grain in the threads, as fine as a cell is there (`finerAt`); walls stand out toward their suns and are drawn out along the light, towers on towers (`towersAt`). A size comes in when it is about as large as a cell, so nothing pops.
- **`inside`:** near gas counts (0.62 goes to 0.05); thin gas lies between the threads, softly uneven, and ends where the cloud does; it has dust in it, with threads of its own; that dust throws light on mostly the way it was going, so it is bright towards a sun; a wall right before the eye is mist and no foil; the eye is set darker; slow slopes of light run into each other by scattered dots, not in steps.
- **Grains and wisps** have places of their own in the cloud, are there only where there is gas, and are lit by what light there is. Dots, no lines.
- The numbers to begin with stand in `law.cjs` (`PHASE`) and `see.cjs` (`INSIDE`). They were chosen by eye on ONE cloud at ONE age.
- **No light without a cause:** every sun of the cloud out, and it is black inside too. No tint and no pattern laid over the picture.
- The same for everybody: what decides a colour or a shape may not hang on a built-in sine, exponential or power that differs between browsers in its last digit (`x * Math.sqrt(x)`, not a power of 1.5), nor on chance or a clock.

## How it could be made quick enough (a guess, nobody has tried it: test it first)
1. **Before you:** today's one picture from outside, but with the finer shapes in it, kept in two or three DEPTHS, each laid with its own shift.
2. **Round you:** the sky round you kept in three shells, for instance nearer than 0.25, up to 0.7, and beyond. Each keeps its light, what it lets through of red, green and blue, and its distances; laid from the farthest to the nearest. A line already tells its gas in pieces with a distance each (`told.at`). The far shell holds for long; the near one is coarse, for haze has no edges, and is made anew often.
3. **The nearest** (grains, wisps) is drawn afresh in each picture by the page: a few hundred points, no look through the gas for each: the helper hands over which there are and their colours.
4. Suns behind and within: dimmed and reddened by the shells before them.
Try this before anything is built on it: do three shells hold the move of a tenth to 3 cells in the middle and 8 for one line in ten? If they don't, say so and stop there.

## Steps, each by itself behind one switch, off till the owner says yes
1. The law in `march.ts` with `near` and `inside` handed in; at 0 and 0 the same numbers. Stills from the engine itself beside `three.png`.
2. BEFORE YOU, on the page. 3. ROUND YOU: shells. 4. Grains and wisps. 5. Dark clouds, a dying sun's shell, a blast: the bench leaves blast and shell as they are and has not looked at a dark cloud; each needs a look of its own, or a word why it stays as it is.

## What the bench does not do well: mend it
- **A dust wall wipes past the eye** in about a fifth of a second (pictures 96 to 101 and 206 to 210), dull and grey-brown. Let one feel it coming: darker, its threads seen, its edge lit.
- **Grains come and go in bunches** there: the bright single cells fall from 382 to 255 from one picture to the next. Each grain should fade in and out.
- **Small shards beside a near tower flicker** from picture to picture (188 to 191). Near walls look combed.
- Straight through cold gas it is black for two seconds: true, but dull.
- The clearing round a young sun has no sharp lit skin yet.

## Two things on the same way in, in the page as it is
- **The torn strip is found and mended: merge it, don't mend it again.** With a slow helper a cloud was for about a second a thin torn strip: a ready picture from the right side lay there and was not taken, and one six dots wide, seen from another side, was shown. The mend is c16ef1983 on `claude/nebula-strip-1225` and comes to `main` by itself. Its claim (`strip`, in `check-omega-nebula-live`) has to go on holding whatever step 2 does.
- **Pictures that change far more than those beside them,** at 5.75 and 6.45 s of the flight into cloud 284718271 of galaxy 1: nobody has looked into these, and the mend above does not change them. They are yours: check 4 asks for just that. `Temp/NEBULA-LOOK/pair.sh` films it (`steady=1` makes two versions comparable); `film.cjs whynot=1 stills=...` on the strip branch says for each picture what is shown, what lies ready, and from which side each was seen.
- **The first picture of the sky round you is slow, once:** `lay` in `kept.ts` takes 23 ms in it and 10 in the next, 34 to 39 ms for the whole picture on a slow computer (35 is allowed). The browser had made its quick version of `lay` for clouds seen from outside and throws it away at the first tiles from within. You rebuild just that part: give the shells a function of their own, or lay a small round sky once beforehand, at rest and out of sight. Tool: `claude/nebula-hitch-1225`, `roll.cjs longest=8 around=185`. (On any way in that skips the map, leave out the first ten pictures: there the great hole is bent for the first time, which the page practises on the map.)
- **A new look from OUTSIDE is waiting for the owner's word** (88d02df81: thinner dust behind a cloud's front; from 0 at 0.98 of its size to 1 at 1.4). Between 4.5 and 19 in 100 of the sky you will meet it: blend from whatever `main` has there, and take no number of it for your own.

## Checks, each with a planted fault that is seen red
1. AFAR IS THE SAME: under 4.5 in 100 of the sky, cell for cell as today, three clouds.
2. FULL: from ten places inside, no line has a gap longer than 0.1 with nothing in it (today 0.7 to 1.0), but for a clearing round a sun.
3. IT MOVES AS A BODY: after a move of a tenth of the cloud, light is out of place by 3 cells at most in the middle, 8 for one line in ten (today 11 to 15, and 23 to 54).
4. NO CUT: in, turned back half way, and out: no part of the picture changes over 1.6 times what it does in the pictures beside it; the single bright cells never change by more than a fifth from one picture to the next.
5. EVERY SUN OUT: black. One sun out: only its own light goes.
6. What must stay true of the clouds as they are: the outline and the brightness on the way in; the claims named flight in and out, smother and flood. Tell the owner in plain words if one of them has to change, and why.

## Time
Say what you guess before you measure. The bar is fixed now, for the page's part, live beside new in turns with the clouds' own thread running, in three windows (384 x 216 and 480 x 258 scaled to the laptop; 600 x 323 plain, dots of 4, detail HIGH, a cycle of ten minutes): the middle picture under 14 ms, one in twenty under 18, no single one over 35, on the way in, inside, and out. The helper's part: the first sky round you no later than today's, and it may never fall behind so far that a picture is shown from more than a tenth of the cloud away. A speed is never judged on a rented computer: hand over the commands.

## Done is
1. The three stills from the engine itself beside `three.png`, on near-black, large, and what still falls short, said by you. 2. A film of ten seconds in and out, and one flown slowly, thirty seconds, stopped once inside and turned round. 3. The checks above. 4. `REPORT.md`: what is live behind the switch, what it costs, what you could not check.
Stop and ask before you go beyond this file. Commit and push early and often, and push stills as soon as you have some; read `FEEDBACK.md` here whenever you push. Add files under Temp by their own names. Last commit: `NEBULA NEAR READY`.
