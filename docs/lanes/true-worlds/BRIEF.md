# TRUE WORLDS: a world as big against its sun as it is

Branch `claude/true-worlds`, from the newest `claude/near-ways` with `origin/main` merged in; merge both whenever they move. One switch, `TRUE_WORLDS.on`, with two parts (`size`, `trails`), **off** in the last commit; it does nothing unless `NEAR_WAYS.on` is.

## Why
Everything here shall stand at its true scale. On the page a world is still drawn **nine times too big for its sun**: a world's radius counts in units of 12.5 Earths, a sun's in units of one Sun (109.2 Earths), and both are drawn alike. A system therefore looks like a toy: large balls close round a lamp. True, one goes to a spark in a wide dark plane of dust, and it opens into a world.

## What is there
`claude/true-sizes` (562f5a3b9, READY, 24 December) did this before the near ways were built. **Never merge it:** it is 868 commits behind and clashes with `near-ways` in `draw-worlds.ts`, `framing.ts`, `step-visit.ts` and `terrain/globe.ts`, for both rebuilt the way to a world. Read its REPORT.md and its films, and carry over by hand:
| Piece | What becomes of it |
|---|---|
| **2. True sizes** (`true-bodies.ts`: `WORLD_TRUE`, `worldShare`, `setNear`): disc, rings, moons, how near one comes | **take it.** One number, asked only by the drawing; what moves bodies stays untouched |
| its own way to a world (`toWorld`) | leave it: the near ways' `world-way.ts` is that way now |
| **1. Trails** (`trails.ts`): each world draws where it has been, in dots of its own colour, brightest at the world | **take it,** in place of today's dotted circles; it lies in the plane of the near ways' dust and must not turn that dust to grain |
| **3. The true cloud deck** (`terrain/deck.ts`) | leave it: the new land and its weather have their own |

## What will go wrong, and what to do
1. **The way gets longer:** nine times farther in is some five rolls more with the near ways' roll of 1.6. The report says "mostly dark". That was without dust, band and light ahead: look again with them on. No roll may show less than the one before it.
2. **One must not lose the world.** The report's cross of light, longer as one nears, is good; it must be the sun's light on that world, so weaker far from its sun, and none on the night side.
3. **A world is taken up by the wheel once it stands clear of its sun** (`CLEAR_OF_SUN`): the numbers there were set for worlds nine times too big. Try all worlds of twelve systems.
4. **Whatever is told in a world's radii must follow:** where air begins, where the ground is drawn, `NEAR_PLANE`, the night's `calmed`, gas worlds (`claude/gas-world`, `GAS_WAY`), and the new land's hand (`claude/fly-the-land`, from 2.4 radii). AT a world every picture is what it was, cell for cell: that is the first claim.
5. **Moons and rings** go with their world. A gas world is large for real: beside its sun a tenth, not a hundredth.

## Prove: `Temp/check-omega-true-worlds.cjs`, each with a planted fault seen red
Off: as `claude/near-ways` cell for cell · on: ten worlds' radii over their sun's, measured from the picture, within a tenth of the true ones · at a world the picture as before · no picture brings a world more than 1.1 times nearer by a click · in and out by the same rolls the same pictures · a trail lies where the world truly was · no picture dearer than the near ways by more than a twentieth.

## Show
Before and beside: a system whole, half way, at the world, three suns (young, middle, old), near-black; a film of 25 s, by the wheel, in and out.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine; checks about a minute, side by side. `Temp/` by `git add -f`. Never push `main`, no pull request, no database, no drawn artwork, no names, no typed words of the owner. Another builder works on `claude/near-ways`: touch its files only where this needs a line, and name each in `REPORT.md`. Never ask, never wait. `docs/lanes/true-worlds/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. First push within the hour: one system, sizes true, three stills. At the end a commit whose subject starts with **TRUE WORLDS READY**.
