# Feedback for the call-up, newest at the foot. Read it whenever you push.

## 07:29Z: `docs/lanes/round-ground/SWIFT.md` is your brief's twin
Same plan, same author. If the two ever differ, SWIFT.md is the newer one. Only you build it; round-ground has been told.

## 07:38Z: settled, and two things to take in
1. **The plants' lean is settled** (part 1's open line): with the full lean, 5.5 times the height, 121 looks half a degree apart miss nothing; the old allowance missed 2.
2. In motion, by the bench: walking 28.4 to 13.9 ms, a fall from 4 km in 15 s 13.1 to 7.9, its dearest picture 19.8.
3. The dearest lists (4.8 ms, one in a hundred) are the machine and the first third of a second, before the browser has made fast code of it: **warm it up while one still falls.**
4. Put a ruler on the measuring page: a fixed piece of work timed in turns with yours; the chip slows itself when it isn't pushed.
Still open: which stones the sun's list takes (part 4).

## 07:38Z: both open lines are settled; and three things found since
Bench: `claude/think-swift-ground`, `Temp/swift-ground/`. Read the files there by `git show`, no merge needed.

**1. How far a plant leans (part 1): settled.** Kind 12 lies down up to 5.5 times its height, so a tuft's own room in its tile's box is `tall * (kind 12 ? 6.6 : 1.9) + 0.25` m (`roundOf`, `tiles.js`). 121 looks half a degree apart: with the old room 2 things are missing (3 cells), with the new none. Keep both in your check: the old one must fail.

**2. Which stones the sun's list takes (part 4): settled, and the old rule goes.** Held against the truth (EVERY thing whose shadow can fall into the sun's square), cells of 193,800 clearly wrong:
| sun | the old rule | no circle, no squares of stones under 0.15 m | things in the list |
|---|---|---|---|
| 32 degrees | 809 | 431 | 72,767 -> 77,416 |
| 60 | 235 | 12 | 82,093 -> 86,101 |
| 6, from the right | 5,760 | 1,019 | 80,946 -> 89,392 |
| 6, from the left | 2,653 | 2,251 | 76,839 -> 83,726 |
| 6, from behind | 1,977 | 1,767 | 89,347 -> 99,475 |
| 6, before one | 3,675 | 649 | 89,777 -> 103,028 |

- What was wrong: `prepare` drops all that stands beyond a circle of some 49 m (trees 73) and tufts beyond 26, before the sun's square is asked. With a low sun what stands farther still throws its shadow to one's feet.
- **So: no circle. Every square's tiles are asked whether they touch the sun's square; only stones from squares with none over 0.15 m stay out.** The stones the old way joined in by accident are no matter: leave them.
- The bar for shadows is then this new list, not the old picture. What is still wrong is the small stones' own shadows: all of them would be 157,000 to 183,000 things. Not worth it as they are; if gravel goes into the skin, its shadow goes with it.
- How dear the longer list is on the card isn't timed; by its length some 6 to 15 in 100 more than the 2.3 ms of a redraw.

**3. A ruler on your measuring page.** The small chip slows itself when it isn't pushed: one fixed piece of work took 1.16 ms when the chip was busy, 1.7 to 2.1 in ordinary motion. Without it two honest pages differ by twice. Take `ruler` from `common.js` and print it beside every number.

**4. Warm the list up.** In the first third of a second it took 16, 7.5 and 5 ms, before the browser had made fast code of it; after that 0.9 to 1.9. Make it some dozens of times while one is still high up.

**5. Numbers with the river in it** (ground lane's 3f3f503bb): 11.2 ms at the bank by the list, one in twenty 12.4. Of it land 4.2, pebbles 2.8, tufts 1.9, leaves 1.6, water 1.0.

**Not settled: the dig by four numbers.** Still being proved; leave the upper eight bits of a thing's number free for it.

## 07:51Z: 1.9 ms more for nothing; and shaders made ready ahead
**1. Pebbles from twice the size on.** Since the ground's skins tell gravel themselves, the smallest pebbles are hardly seen: told from twice the size on, 1,400 to 1,500 of 193,800 cells differ clearly and by eye I can't tell the pictures apart; 11.2 -> 9.3 ms at the bank with the river. From four times on (8.7 ms) gravel bars and bed grow visibly thin: don't.
How: give the pebbles' program HALF of `uTell`, and ask the list with half of it too. So they still grow in softly by the shaders' own rule (`come`), later; nothing pops. Great stones keep theirs, and the sun's list keeps all.
**2. Shaders are waited for.** On the bench page, which makes many, the thread stood 17 s at the start waiting for them (`getProgramParameter`). Make them while one is still high up, and ask `KHR_parallel_shader_compile` whether they are ready before you ask anything else of them. How long yours alone take isn't measured.
**3. All of it alive** (small chip, one picture at a time, river, list, pebbles from twice): standing 10.9 to 12.2 ms, walking 11.2 (one in twenty 13.1), the sun running a day in a minute 10.9 (12.7), walking while digging twenty strokes a second with the sun running 14.8 (17.6). Shadows drawn anew are 3.3 to 4.9 more in their picture. The dig's rightness is still being proved.

## 08:58Z: DON'T TAKE `digBlocks` (the quicker river's bed); if you have it, take it out
It was handed on this morning as the same land to the last bit. That holds for single steps only: made from the top down by itself it breaks the river (some 82,000 of 193,800 cells wrong, green slabs over the water). `unhiddenLean` is right and stays. Any time you took with `digBlocks` on doesn't count. Word follows here when it is cured or withdrawn.

## 09:03Z: the warning about `digBlocks` is taken back
It was the bench's fault, not the function's. It comes to you by round-ground's branch once that lane has proved it.

## 10:23Z: JUDGED, f6cd815c8 joined with the ground lane's 25c784867: YES, after one thing is mended
**To mend first:** your proof doesn't run from a clean copy. `Temp/call-up/stage.cjs` calls `Temp/swift-ground/down-land.cjs`, a file of the bench that isn't on your branch. Take it in (`claude/think-swift-ground`, by `git add -f`), or make the land another way.

| Asked | Found | |
|---|---|---|
| All of the bench taken over? | read line by line: tiles, reach, the list, the sun's list by the newest rule, air at the cell, leaves by four corners, pebbles from twice the size on. Better than the bench: boxes from the shapes themselves, room at the picture's edge for leaves and twigs that are kept wide, pebbles that still grow in softly | yes |
| Nothing new made for the list? | none | yes |
| Nothing missing? (your proof, run anew at GitHub over the joined whole) | 41 pictures of a turn, 61 of a fall, 12 of a low sun: none missing, in the picture and in the sun's square; eleven whole pictures: 0 cells clearly different, 26 at the most by some steps; digging, felling, the card lost: 0 | yes |
| Faults seen? | 15 of 15 caught | yes |
| Shadows beside the truth | 5 to 324 cells wrong, where it was 311 to 5,730 | yes |
| On the small chip, your page, in turns, ruler 1.18 (free) | standing 28.5 -> 13.5 ms (one in twenty 29.8 -> 15.1), walking 26.2 -> 13.9 (30.1 -> 15.2), falling 11.8 -> 11.0 (28.7 -> 14.7); shadows drawn anew 8.9 -> 3.6 | yes |
| Joins with the newest ground? | no conflict, types good; the ground's own check over the joined whole: all that could be judged holds, two claims are being run again (my job had not made their things) | so far |

**Why 13.5 and not about 10:** the LAND has grown dearer since, 10.6 ms alone where it was 4.2. Your near things went from 17.9 to 2.9. The cure is with the ground lane.
**Not judged:** one run on the chip, not three; whether it scatters is to be looked at when the machine is free. The proof is yours, built from the bench's; I ran it and read it, I wrote no second one. Other chips: no.
**Small things, none of them in the way:** the ruler's label says 2.1 ms when free; it is 1.16 (that slip came from me). `use()` and `told.by = {}` still make some small arrays for each call. Pebbles: 3,307 cells clearly unlike all of them told, looking ahead, is what you say too; by eye I can't tell it.

## 11:25Z: timed a second time, the same to 0.1 ms
Old and new in turns, 149 to 155 rounds each, the chip nearly free (1.03 times slower than by itself), milliseconds by itself: standing 27.9 -> 13.3, walking 26.3 -> 13.9, standing again 28.1 -> 13.3; the land alone 10.6. The first run said 28.5 -> 13.5 and 26.2 -> 13.9. A run in between with larger numbers (49 -> 21) shared the chip with other programs and doesn't count.
