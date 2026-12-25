# DOTS AND GLOW: each galaxy as misty as its own gas and dust make it

From `origin/claude/hearth-ways-main` (HEARTH and the nine lenses are on there; it goes to `main` in the next hours: merge `main` whenever it moves). One switch, `GLOW.on`, **off**. **A sheet and a film first.**
Read: `docs/cosmology.md` ("A galaxy's life"), `docs/lanes/hearth/` (`REPORT.md`, `FEEDBACK.md`), `docs/omega-files.md` ("A galaxy seen from outside"). Goal: `GOAL.png` beside this brief.

**He sees:** galaxies are no longer all alike in mist. One that has used up or lost its gas is single suns, crisp, black between them: the dotted look. A rich one has all of HEARTH. Everything between, evenly, each by its own life. Nobody chooses which.

## The law
The glow between suns is their light thrown back by dust. Dust is the ash of dead suns, held in the gas. What isn't glow is suns, each a dot: **the same light, only gathered.**

| | |
|---|---|
| gas left | `g = gasAt(x)` (`fate.ts`), `x` the burn times since it lit |
| dust in it | `d = e * g * ln(1/g)`: none in a newborn, 1 when 37 in 100 of the gas is left, gone with the last of it |
| its kind holds | spiral 1 · dwarf 0.35 (too light to keep its ash) · giant 0.08 (its gas too hot for dust) |
| a crowd tears out | `1 - 0.8 * c * c`, `c = min(1, count / SURROUND.full)` (`surroundings.ts`). **Not its `crowd`:** that is on a log scale and strips nearly everybody |
| meetings tear out | each one times `discLeft` (`pair-make.ts`), for each of the two by the OTHER's weight over its own (`SURROUND.weights`), easing in from `start` over `len` (`great.ts` `meetingsOf`; all of them, not only the ones shown; ready in slices: `meetingsSoon`) |
| **glow** | `1 - e^(-3 * dust)`; dust = the four above multiplied |

The gas that is left is `g` with the same two losses.
**Estimates, not measured:** 3, 0.35, 0.08, 0.8. Dust half as thick: no galaxy is full. Twice as thick: 41 to 43 in 100 are. Write that beside the law in the code, keep the four numbers together, and ask nobody for others.

**What came out on the bench** (cycles 456 and 460, minutes 12 to 57; "dotted" under 35 in 100 glow, "full" over 80: two edges only for counting):

| in 100 | dotted | between | full |
|---|---|---|---|
| all | 39 and 36 | 46 and 48 | 16 and 16 |
| spirals | 30 and 26 | 39 and 42 | 31 and 32 |
| dwarfs | 30 and 28 | 70 and 72 | 0 |
| giants | 100 | 0 | 0 |

At 21:00 46 in 100 are full, at 33:00 one, at 45:00 none. Meetings did their part: without them 34 and 31 dotted, 19 and 20 full. (On the bench each meeting has the middle pass, `spin` 0 and `gap` 1; take the true ones from `planPair` where it has them.)

## Where it goes
Bench, to read and not to ship: `Temp/GALAXY/vary.cjs` on `claude/think-galaxy-1224-955730` (`lawOf`; the drawing under it; `node Temp/GALAXY/vary.cjs <folder> count` and `... draw`).
1. **`cyclical/glow.ts`, new, pure:** the law: a galaxy's `{ gas, dust, glow }` at a moment. One place; the map, the hover and the check ask it too. The same for everybody (`hearth-sums.ts`' sums where a digit could matter), and it runs back when time does.
2. **`dress` (`hearth.ts`):** `Left` grows by two: `dust` scales the lanes (`tau`), `glow` scales old suns, suns a while old, young suns and births. The violet cold gas goes by `gas`. A spiral's heart keeps at least a third: it is a crowd of suns.
3. **`drawPoints` (`hearth-live.ts`):** more dots as the glow goes: 700 at full glow, about 9,500 at none (a spiral today has 28,000 grains, of which these are the brightest that show from far). Taken from the galaxy's own grains where they stand, each in its sun's ink, brighter and fewer steps the less glow there is. **None ever comes or goes at once:** each has its own place in the order and fades in over a twentieth of the glow.
4. **A giant** keeps its glow of the heart and its grains; nothing new.
5. **The hand-over among the arms** stays HEARTH's: dots and grains are the same suns, so a dotted galaxy hands over the easier. Look at it.
6. The glow changes slowly: a new dress each fiftieth, as age does today, never two dresses in one picture.

**The nine ways of seeing** (if they are on `main`): the law works in each by what it shows; dots only in NATURAL and WHAT IS LEFT. Look at all nine once.

## Hour one, before all else
The cost of the dots. HEARTH's hand-over was not through its timing on 24 December; read what stands now. Fix the bar before the first table: against `main`, HEARTH on, the middle picture and one in twenty, whole and rolling, **in three windows: 384 x 216, 480 x 258, 600 x 323.** Not one of them over what `main` has by more than a twentieth, and no new picture over 16.7 ms. Over it: fewer dots (say how many), before anything else. The last word is the gaming PC's: give the coordinator one command that takes about a minute.

## Show
**Sheet**, at most 2,400 x 2,500, near-black, large words: the eight of `GOAL.png` out of the ENGINE, dotted to full, each with kind, gas left and glow. Beside each other also one torn galaxy and one of the same age that met nobody.
**Film (25 s):** one spiral over its life, from ragged and rich to single suns, the camera still; then a roll out over a knot, where dotted and full ones stand side by side. Straight out of the engine.

## Proof: `Temp/check-omega-glow.cjs`, each with a planted fault seen red
1. Off: every picture as `main`. (Switch on.)
2. The light is the same: a galaxy's whole light with glow 0.1, 0.5 and 0.9, all else equal, within a tenth. (Dots left out.)
3. Nothing jumps: over its whole life, no dot of the picture leaps by more than a tenth between two dresses. (All dots at once at half glow.)
4. The law: a newborn has no dust, one in the thickest knot loses 80 in 100, one that met a heavier one is dotted sooner than its twin. (`crowd` instead of `count`; `discLeft` with the weights the wrong way round.)
5. The shares of two whole universes, printed, not judged: they are what comes out.
6. The same `{ gas, dust, glow }` at both ends of DETAIL, and going back in time.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine for every test; checks about a minute, long ones split; new files under `Temp/` by `git add -f`; your checks again in a fresh clone. Look yourself at every picture on near-black at full size, and once on the page's own brown. Never push `main`, no pull request, no database, no drawn artwork. No name and no typed words of the owner in any file. Read `FEEDBACK.md` beside this brief on `main` whenever you push. `REPORT.md`: first what is not right.
Last commit's subject starts with exactly **DOTS AND GLOW READY**.

## Not in this lane
New gas runs · a galaxy's shape after a meeting · lens-shaped galaxies (the site has none: an old spiral without gas stands in) · among the arms · the map.
