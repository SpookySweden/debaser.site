# FEEDBACK (coordinator, 2026-12-22 19:25Z): the law changed in three places, then a second film

The law as built (923a5732) is on `main`, switched off. The film is good and shows one fault: in WHOLE, from about 42:00 to 44:00, the dark is a clean drawn circle. That is to be cured, not blurred. `FALL.power` stays 1.5; 14.9 in 100 at the turn is accepted as it came out.

# Part 1: `drawing-in.ts` (branch `claude/drawing-in-law`, still switched off; its last commit says DRAWING IN LAW 2 READY)
1. **The edge reaches out to each hole.** `REACH_OUT = { share: 0.5 }`. For a place `p` (its end place, as now): `d` = the shortest way round from the heaviest hole's end place; `near` = the least shortest-way distance from `p` to the end place of any OTHER hole; `pull = (1 - min(1, near / spacing)) ^ 2`; `dOut = d - min(REACH_OUT.share * spacing * pull, 0.5 * d)`. The edge's date is `edgeDate(dOut)` wherever it was `edgeDate(d)`. A hole joins at `edgeDate(dOut)` of its own place (`near` is 0 there). `edgeAt(f)` keeps its meaning for the plain rim. Add `insideAt(p, f)` = `edgeDate(dOut(p)) <= f`, and `coastWay(p)` = the unit way square to the slope of `dOut` at `p` (two more reads a cell apart).
2. **A hole that has joined takes no more.** If a galaxy's (or dot's) date by its hole is later than that hole's joining, its hole date is `Infinity` and the edge has it (`by` = the edge). This settles the 2.6 in 100 of `COUNTS.md` that fell into holes already gone.
3. **`shownAt(date, lead, f)`** = `clamp((date - f) / lead, 0, 1)`: how much of a thing the edge will take is still drawn. Pure.

The heaviest hole is the heaviest at the END, as built. Drop the claim that it is also the heaviest at the turn (it held in 37 of 40): the figure stays in `COUNTS.md`, not in the check.

**Count again and write it in.** Taken at the turn must not move by more than 0.1 in 100 (the edge takes nothing before it). Expect the half 20 to 40 seconds sooner than 42:48 and the first joining one to two minutes sooner than 39:23. These were reasoned, not counted: write what comes out, set the check's ranges round it, and say so if it is far off.

**New claims, each seen red by its break:**
- no hole joins within 0.005 of the turn (break: take out the `0.5 * d` cap);
- no galaxy is taken by a hole after that hole joined (break: change 2 out);
- read in 72 directions from the heaviest hole at 42:00, 43:00 and 44:00, the rim's distance differs by at least a quarter of its mean (break: `REACH_OUT.share` 0);
- everything is still inside by `LAST_SWALLOW`.

# Part 2: a second film (branch `claude/drawing-in-film`, with part 1 merged in; never shipped; its last commit says DRAWING IN FILM 2 READY)
The same three clips, the same universe (420), beside the first film's right-hand side, with:
- part 1's three changes;
- galaxies the edge takes drawn at `shownAt(date, 0.03, f)` of their light, so that nothing vanishes at the rim;
- the blue dust the same: wherever dust dots are counted into squares (`sim.ts` `countGoo` and `countSlice`, `darkmatter.ts` `fieldOf`), a dot the edge will take counts `shownAt(its date, 0.03, f)` and not 1. No square goes from full to empty in one step along the rim: the dust's sharp cut is what read most as drawn;
- a joined hole and its ring not drawn from its joining on.

Add one resting-view clip of a universe whose heaviest hole is on the screen at rest (in 420 it is off it, so that clip showed no rim at all). The corner's bar stays hidden. H.264 MP4 under 15 MB each, and one sheet of stills with large labels, in `docs/lanes/drawing-in-law/film-2/`.
**In FILM.md, for each clip: can a round rim still be made out, and from when to when?** Look at every film yourself. If the circle is still there, say so plainly and try once more within these rules (the share, the lead), not by drawing anything over it: no ring, no glow, no line, no filled shape.
