# THE WEAVE ON THE PAGE: report
**Look at, in `Temp/WEAVE-PAGE/stills/`:** `film.mp4` (50 s, out of the engine itself: by the wheel from the whole to depth 5, three seconds' rest at each depth, and back out), `beside-C-2-to-5.png` (left lane C, right this: the same place from the same side), `thirteen-by-dice-3.png`, `-4`, `-5`, `in-chrome.png` (the page itself, on mock data), `film-in-stills.png`.
The switch is off; `?journey=1` shows it. Growth is 2.

## What isn't right
1. **Inside the greatest ropes and knots, depths 4 and 5 are a glowing wash with short bright worms in it,** not threads (`thirteen-by-dice-4.png` and `-5.png`, places 11 to 13). It is not that many leaves lie behind one another: a single leaf alone is a wash there too (`knot-one-leaf-too.png`), nor does a thinner layer help. So it is the gathering of a leaf that has been folded through a heap many times. Lane C's one wide cloth through the rope keeps its threads in such places; how to have both is open. A thinning place by place was tried, was worse, and is out again. One who steers at the brightest spot does come there.
2. **At 600 x 323 one picture in twenty takes 21.5 ms,** the bar is 18.
3. At place 1 a quarter to a third of the cells at depths 4 and 5 hold nothing at all (elsewhere 0 to 13 in 100).
4. **Depth 5** stands as threads now, but is dimmer and browner than lane C's, and its galaxies are few.
5. **Depth 1** has more and thinner threads than the original and no great golden rope. Lane C's calmer ripples for the block are not taken over.
6. **At depth 5 the matter doesn't add up:** rope 0.77 to 1.26, hollow 0.42 to 0.91 of the coarse web's; at depth 4 the hollow 0.73 to 0.90. Depth 3 is within a tenth.
7. The leaves stand still while the minute runs on, until the next patch comes; then the picture goes over into it.
8. While rolling quickly some pictures show broken threads for a moment, where near and far cloth lie in one cell.
9. All times are from this machine (4 cores, a shared one) in node. In Chrome I looked at pictures and errors, not at times.

## How it is made
- **The list** (`web-leaves.ts`): flat sheets a quarter of a picture apart, square to each of the box's three ways. A plain count: the same for everybody, from every side, all through a cycle; every fourth leaf of a depth IS one of the depth before. No rope is looked for, so every hollow has its leaves. This is lane B's leaves; its fan through a rope is not used.
- **The gathering** (`web-weave.ts`, `web-weave-kernel.ts` from `scripts/web-kernel/weave.c` round lane A's `cloth.c`).
- **A picture** (`web-throw.ts`): parts thrown, cut into eight slices of depth, light by the square of the thickness in each (lane B). In a heap what is near takes the light of what is behind (lane C's `HAZE`). A way of leaves counts by how squarely it faces the eye (lane C).
- **From depth to depth:** every part knows where it stands on the coarser leaf and goes from there to its own place.
- **Until the finer cloth is there** the coarser one is drawn afresh from its dots for where one stands: crisp threads, never a picture enlarged (`one-cloth-from-nearer.png`: depth 3's cloth seen from depths 3 to 5).
- **The looms** (`web-loom.ts`, `web-thread.ts`): the web's helper and one more (two more where there are over four cores) weave by one list, what faces the eye first, every fourth leaf before the rest.
- **Galaxies** shine on threads: on a piece of leaf that hasn't drawn together one is far fainter. Dealt by where on the even beginning they are.

## Measured
| | wanted | now |
|---|---|---|
| a picture of the page while moving, middle and one in twenty, 384 x 216 | 14, 18 ms | 6.9, 13.7 |
| 480 x 258 | 14, 18 | 9.1, 16.7 |
| 600 x 323 | 14, 18 | 12.3, **21.5** |
| the hand waits for the web (rolling in over 26 s) | | 0 to 0.7 s (20.2 before the last mends) |
| the first woven picture after the first patch is asked for (that is when one nears depth 1) | 10 s | about 4 s, with the helpers reckoned twice as quick as this machine's |
| a picture made by the helper, at 384, 480, 600 | | 57, 80, 117 ms |

Laying is far over lane A's 12 ms, because many leaves are laid and not three cloths. It no longer decides anything: the page carries the last picture meanwhile, and a new one is there every 0.15 to 0.3 s.

**The matter** (`matter.cjs`, one place, three ways, growth 2, nothing set by hand):
| depth | whole | rope | hollow |
|---|---|---|---|
| 3 | 1.00 to 1.01 | 1.01 to 1.02 | 0.96 to 1.10 |
| 4 | 0.94 to 1.03 | 0.98 to 1.03 | **0.73 to 0.90** |
| 5 | 0.98 to 1.11 | **0.77 to 1.26** | **0.42 to 0.91** |

*Fault,* every second leaf left out (growth 1): 0.47 to 0.53 of the whole. This check found a third of a great rope's matter lost in the cutting (0.71 instead of 1.01).
**The film** (`leaps.cjs`, 1,000 pictures): none leaps, no second of mere grain.
**The join** (`glide.cjs`, growth 1): where a finer patch takes over at depths 2, 3 and 4 a cell changes by 0.016, 0.025 and 0.033 doublings; *fault,* the finer leaves at their own places at once: 0.068 and 0.135 at 3 and 4.
**The same in every browser** (`same.cjs`, depths 2 and 3): leaves, parts, galaxies and a whole picture in Chrome's worker and in an engine whose sines differ in the last digit are node's, byte for byte; a second loom that was only sent the patch weaves the same. *Fault,* an engine off by a millionth: red.
That check and the film found three more faults, all mended: a crash when depth 2 followed depth 1, rows filled up with old memory, and pictures that no longer covered the window holding up the next.

## Changes in others' files
`web-cloth.ts` (`GROW` 2, by the word of 09:23Z), `web-zoom.ts` (hands over how its matter flows, only when asked), `web-hairs.ts`, `web-still.ts`, `web-thread.ts`, `web-near.ts`, `web-cast.ts`, `kernel.c` (a picture of fewer cells than the window is read softly; nothing uses that any more), `cloth.c` (one name), `build.cjs`.

## Proved at the end
- `npm run verify`: passes, here and in a fresh clone (after `npx next typegen`, as `verify:clean` does it; without that step any fresh clone fails its type check on pages this lane never touched).
- `Temp/check-omega-web-depth.cjs`: all 81 claims hold; the six or seven that growth 1 had turned red are green again.
- `Temp/check-omega-seeing.cjs`: 92 claims and 53 planted faults, all as they should be.
- `?journey=1` in Chrome on mock data: down to 5 million light-years across and turned, no error in the page.
- The switch is off in the last commit, and `off` in that check says it still gives main's picture and fetches no file.
- Not done: nothing was run on the live site; the database was not touched.
