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
