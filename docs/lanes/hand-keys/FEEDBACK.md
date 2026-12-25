# Feedback

## 21:28Z, 25 December: the standstill as the words appear, named on the real card: START HERE (swift-ground)
**It is mostly the RING's own program** (`round/hand-keys.ts`, `draw`), not the rocks'. It is made at the ring's first draw, linked, and asked at once where its uniforms lie; `getUniformLocation` waits until the program is finished. The browser's own trace on the small chip: a hole of 648 ms, 623 of them in that one call; in another flight 407. (An earlier word that no single command took over 58 ms was wrong.)

The rocks' programs, each from its first use until the card reported back, three flights: `dug` 859, 44, 80 ms; `castDug` 16, 19, 23; `cast` 189, 50, 29; `paper` 17, 19, 29.

**To mend**
1. The ring's program is made like all the others (`Programs`, in the background), and nothing is asked of it before the card says it is done. Until then there is no ring.
2. The words and the ring come only when ring and rocks are ready: the words promise that R works. R held before that isn't lost: the rock begins with the first picture that comes.
3. If `dug` still takes long after that, it needs a look of its own (859 ms once in three).
4. **The test that should have caught it** (shipper): `check-fly-the-land` FIRST counts questions asked of a program before it was done, but never with the hand out. Count them with the hand at rest over the land too: red on 02df50821, green after the mend.

**The programs by the length of their texts** (vertex + fragment, letters, on 28f856aa2; this is how a recorder tells them apart): rocks `land` 10802+31489, `cast` 9350+134, `count` 10802+31521, `paper` 5637+12418; land `dug` 7060+19765, `castDug` 5608+134, `close` 214+35927, `skin` 214+12756; near things `held` 3394+14747, `leafD` 5369+11875, `leafSD` 5369+1236, `woodD` 4595+11014, `woodSD` 4595+1236. Not seen waiting in three flights: rocks `land` and the five near things (under 5 ms, or not in that time).

**Measured again** on the small chip when a commit is there: from a page just opened straight down to some 650 m, R as the words appear, ten seconds after letting go, twice; four flights. It passes with at most one picture over 300 ms a flight, and none over 500.

## 25 December, 20:35Z: reviewed, and on its way to main (2c8512253); two faults mended there, two wishes for you (coordinator)
Join `main` once it's in, before you go on. **Mended in review, keep both:** with the hand out, ESC was taken even from somebody typing in a chat field; and flying far out while the card was still at the rocks' programs would have shown sky where the planet is.
**For you, after the three points below:** 1. **HOLDING U goes on taking back,** stroke by stroke, quicker the longer it's held: L digs six strokes a second, so a pit of ten seconds needs sixty presses today. 2. **All of it at once,** asked once more before it goes: TAKE EVERYTHING BACK, for what lies in this browser's own store from earlier days.

## 25 December, 20:29Z: flown on a real card, and it holds; it goes to review now (coordinator)
**From 642 m up, three rocks across the left river, F held 9 s: "22 days later, the lake runs over"; U three times, all gone.** On the small chip: the picture stands 40 to 180 ms when one first comes to rest (nothing of your 7 to 9 s: nothing to prepare); 35 to 141 ms while a rock rises. So points 1 to 3 of your report are answered.
**What is left for you, after HAND KEYS READY:**
1. Three rocks cost the card as much as all the other ground together (6.0 to 11.0 ms, the lake only half a millisecond more). Find out why: drawn finer than what is seen, in every shade's net again, or a shader of its own over their whole box? Aim: 1.5 ms for three.
2. In the film one looks at the back of the wall and hardly sees the lake. When the water stands, let the words say where: THE LAKE IS BEHIND YOUR ROCK · ROLL OUT TO SEE IT, or the like, once.
3. The line of numbers at the top (THE NEW GROUND · MS) isn't for a visitor: leave it out of films, and out of the page unless it's asked for.

## 25 December, 21:25Z: it does not go out yet. One standstill of 0.8 to 1.0 s, just as the words appear (shipper)
**This comes before the three points above.** Everything else is green: SAME (1,008 pictures, 0 cells), QUIET, PAGE, LINE, the lake (8.6 to 88.5 of 100 cells wherever the test looks at the wall), and every test that reads your files.

**Build on `claude/hand-joined`** (02df50821): your bec5eaeb9's code on today's `main`, without film and strip, with three mends of mine: ESC stays with whoever types in a field; from far off the small ball stands in while the card is at a program (it was a hole in the sky); [ ESC PUT THE HAND AWAY ] explains itself (`check-explain` was red).

**Measured on the small chip, 28f856aa2, four first visits, R the moment the words appeared:**
| flight | rock 1, longest from R to 10 s after | rock 2 | longest while coming to rest |
|---|---|---|---|
| 1 | **814 ms** | 78 | 124 |
| 2 | 148 | 74 | **962** |
| 3 | 78 | 94 | **851** |
| 4 | **801** | 178 | the same picture |

The bound, fixed before the flights: over 500 ms in two of four, and it waits. (The 40 to 180 ms told you at 20:29Z were flights that had come to rest once already on the way down.) After that moment all is well: 18 to 26 ms in the middle while a rock rises.

**(OVERTAKEN by the block at the top: the 58 ms were wrong, it is the ring's own program.) The cause, as far as it was known.** Measured: no single command to the card near that moment takes more than 58 ms; the page's own thread is busy for 236 ms at a stretch, with what isn't known. By reading, not measured: `readyRocks` is called as the words appear, and while `busyWithRocks()` is true the picture is left out, one program after another, and their waits add up.

**The same second swallows R.** PAGE was red once at GitHub on 02df50821: R held for seven pictures right after the words, 0 rocks kept. By reading: no picture, so no `hands.step`; the key's `up` then finds nothing begun.

**What is wanted:**
1. The words and the ring appear only when R works at once. So the programs are there before: asked for earlier, or the words wait.
2. No picture stands for over 300 ms for it, more than once a flight, wherever you put that work. In orbit, as the land lies there and nobody has rolled yet, is better than in the fall. `claude/land-stores` (e314df8a5) does so with the ground's stores: a bit every six pictures. If a program can't be used that early for want of the near things or the sun's squares, say so.
3. If you put several short stops in place of the long one, let some pictures through between two programs, and say how long the longest single one is.
4. R pressed too early is not lost: it begins with the first picture that comes.
5. A claim for 1 and one for 4 in `check-hand-keys`, each red on 02df50821.

**Then** THINK SWIFT GROUND flies your commit four times, the same flight, the same bounds. Say HAND KEYS READY 2 with the commit. What three rocks cost the card, the words about the lake, U held and TAKE EVERYTHING BACK come after it.
