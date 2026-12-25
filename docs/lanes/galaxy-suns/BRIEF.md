# GALAXY SUNS: the suns and clusters one flies among

Branch `claude/galaxy-suns`, cut from `claude/think-galaxy-posts2-1225` (the bench) with the newest `main` merged in.

Lane B of two; lane A is `docs/lanes/galaxy-arms/` (read its brief first: the five places, the bench, the seam). **You own** `starfieldplus/arms-suns.ts`, `arms-knots.ts`, their kernel under `Temp/posts2/`. You touch nothing of A's.
**Goal:** the suns in `../galaxy-arms/aim.png` (young). Then `aim.png` beside this: an old galaxy is made of almost nothing else. Its first and third places are right in kind; its second is too thin, and three and four look too alike.

## What one sees
- **Every glow is made of suns.** They stand in clouds and gaps, never evenly like sand; between them it is black.
- **Great ones and small ones.** A sun is a point however near it is: near, it is only brighter, and the more light there is the wider it spills. So near suns go by, large, each its own; a thousand small ones stand behind.
- **Clusters one passes:** a hundred suns within 30 to 150 light-years; from afar one dot, near by a ball one looks into. In an old galaxy a halo of such balls on every side.
- **The heart** is a crowd of its own, small and far: from the second place to the fourth it hardly grows, and it says where one is.
- **By what the galaxy has:** young: blue ones in knots where the arms are. Old: gold, red giants, no blue. One law, by the gas and young suns it has left, never two lists.

## The bench (`claude/think-galaxy-posts2-1225`)
- `Temp/posts2/stars.cjs`, `drawStars`: space in boxes of six sizes, each half the last; a box always holds the same suns, dealt from its own number; large boxes the few bright ones, seen from far; small ones the faint, seen from near. `crowdOf`: the heart.
- `Temp/posts2/near.cjs`, `gather`: great suns by brightness, `ball` (clusters, halo), the torn stream; the spill of light is in `layAll`.
- `Temp/posts2/within.cjs`: `clump` (clouds and gaps), all numbers. Rides: `../galaxy-arms/RIDE.md`.

## The core: quick and still
Your share of a picture: **4 ms in the middle, 5 one in twenty, 10 the longest,** in every one of the three windows; the whole picture's limits are in A's brief. Today on the bench, plain code, 384x216 alone: young 8 ms (17,000 suns) and 6 to list the near ones; old 12 to 16 ms (64,000 suns), 5 to list, 5 to lay.
**Measured, one piece at a time** (old galaxy, ten slow rolls; GitHub run 51792453912; all of it: 24,422 flashes / 12,975 leaps):
| Changed | flashes / leaps |
|---|---|
| no clouds (lane A) | 24,331 / 12,631 |
| **no great suns** | **8,756 / 1,856** |
| a quarter of the small suns | 16,784 / 13,217 |
| all small suns a third as bright | 15,985 / 13,186 |

- **The great suns make nearly all the leaps** and most of the flashes; the 64,000 small ones, nearly one to a dot, a third of the flashes.
- **It is not new lots in each picture:** every box deals the same suns from its own number (read in the code). **My best guess (not proved):** the spill of a great sun, up to 13 dots, is laid on the screen's own 4 x 4 pattern, so it glitters as the sun moves; it hops from dot to dot; and where suns stand so thick, each hop changes its whole square. Part is no fault: a bright sun that truly goes by counts too. First make the dear truth (each dot the mean of 8 x 8 places) and count that.
**Known good:** about 19,000 one-cell suns, dimmer, with no clusters and no spill: 71 flashes and 34 leaps on the same old galaxy, 2.9 ms in plain code. **Begin there** and add one thing at a time, counting after each.
**Ways to try, in this order:**
1. **Fewer, and only as many as one can tell apart:** where suns stand thicker than about one in four dots, their light goes into the smooth glow and not into more dots.
2. **A sun between two dots shares its light** between them, so it glides and does not hop. This is the first thing to try against flicker: not tried on the bench.
3. **The spill of light on the sun's own grid,** not on the screen's 4 x 4 pattern: there it crawls as the sun moves.
4. **Kept:** a box's suns are dealt once and kept while it is in sight, not dealt anew in each picture; whole boxes out of the picture are never asked. Then the kernel, four suns at once.
5. A cluster always has the same suns; the faint ones come up one by one from nothing, by a fixed order.

## The seam
A gives `veil` and `veilFar` a dot (`arms-seam.ts`): a sun farther off than `veilFar` is dimmed by `veil`. Until A has pushed it, take planes that hide nothing. A calls `sunsIn(pixels, w, h, camera, unit, look, share)`; the brighter of the two stands in every dot, a sun never darkens. Switch: A's `ARMS.on`.

## Proof: `Temp/check-omega-arms-suns.cjs`, each with a planted fault seen red
1. A sun's place in ten pictures, worked back into the galaxy, is one place. 2. None appears or goes at more than a twentieth of full light from one picture to the next. 3. With the eye still, no flash at all. Slow way, ten rolls, three young and three old: no more than a tenth over the dear truth's own count. 4. In and out alike. 5. Behind a cloud no sun shines through; before it none is dimmed. 6. Your share of the time, in Chromium, five rounds.

## Show
Ten seconds at the speed of a hand through places 3 to 5, young, then old, near-black. Rules, words and report as in A's brief. Last commit: **GALAXY SUNS READY**.

`claude/torn-galaxy` tears a galaxy out of the same suns: when it is on `main`, a sun it carries off is not drawn by you as well.
