# HOLES REST: what the new black holes still need before they can be switched on
The new holes (`ONE_HOLE.on`, `app/lib/backdrops/cyclical/one-hole.ts`) are on main, **off**. They are looked at and right. Four things keep them off: a store that never empties, an old universe that is held on to, tiny rings that tick, and a resting map that costs too much. All four are measured; the causes are named below. **Change nothing of how the holes look**, but for the tick.

**Your branch: `claude/holes-rest`.** Start from the newest main if `1a4cdcfe8` is in it (`git merge-base --is-ancestor 1a4cdcfe8 origin/main`), otherwise from `origin/claude/holes-tiny-rings` with the newest main joined. Both switches stay off; off is main, cell for cell.

**Yours alone:** `one-hole.ts`, `one-hole-map.ts` and `Temp/check-omega-one-hole-dark.cjs`, `Temp/check-omega-one-hole.cjs`, `Temp/check-omega-holes-first.cjs`. In `sim.ts` only what is asked and drawn for the holes (`holesAsk`, `inkThen`, the block from `const holes =` to `drawBodies`). Another lane works on the ending (`claude/new-ending`): `mass-*.ts`, `drawing-out.ts`, `drawing-in.ts` are its. What those files take from yours (`bendRound`, `drawBodies`, `shownNow`, `addBehind`, `isBehind`, `layBehinds`, `ringOf`, `fallingAt`, `LATER`, `HEATED`) keeps its name and its meaning.

**Four commits, each pushed by itself as soon as its own check is green, in this order.** Each claim is seen red first, by a plant in the check. In each commit say what you counted, and whether the pictures are the same cell for cell.

## 1. The store of bent ways never lets go (`HOLES: ` first of all, it is awaited)
`waysOf` in `one-hole.ts`: past its limit a new entry goes in with `used: 0`, so it is the first among those unused for longest, and the loop stops at `one === kept` before it has thrown anything out. From then on every new size is kept for ever: up to 109 MB at 600 x 323 while one zooms past holes.
- `used: WAYS_KEPT.turn` when it is made. The limit stays at 4 million: counted (`ways-ride.cjs` beside this): 16 MB, 1,937 tables made instead of 308 in six zooms, 0.9 to 1.4 ms more in the slowest twentieth. At 2 million it is worse; a table only at the second asking is no better.
- **Claim:** more sizes than fit, and never more kept than the limit; the pictures of a zoom are the same cell for cell as before. Red with `used: 0`.
- Only if the zoom turns out too dear on the owner's machine (you will hear it in FEEDBACK.md): leave out of a table the corners outside its circle and its outermost ring, where a way is a cell or none.

## 2. The old universe is held in the next one
With the holes on, ten minutes into the next cycle +26 and +32 MB of number lists are held more than with them off (at other times +2 to +8). Single places keep the last thing they were asked for, and with it the state and the whole cycle, till they are next written: look at `LAST`, `INKS`, `NOW`, `ASIDE` in `one-hole-map.ts`. Which it is, is being measured and comes into FEEDBACK.md; you may be sooner.
- Let go of them when the cycle is another one, or when the holes stop being drawn. Better still: keep only what is needed, not the whole asking.
- **Claim:** after a cycle and 30 seconds of the next, with garbage collected, nothing of the old cycle is held (a `WeakRef` to it is empty). Red with one of them left.

## 3 and 4. The tick, and the cost at rest: one piece of code, two commits if you can
**The tick.** Tiny rings (`TINY`) are worked out every tenth of a second, and then the whole ring jumps. At 60 pictures a second the biggest stands still in 49 of 59 pictures and then changes 64 to 66 of 100 of its light at one stroke (`tick.cjs` beside this).
- Keep two steps of each tiny ring, this one and the next (the next one's becomes this one's: no more work). `u`: how far into the step the universe is, 0 to 1.
- Each cell of a ring has a luck of its own, by where it lies from the hole's middle and by the hole's id. Below `u` it shows the next step, otherwise this one: a dot of the one list or of the other, never a mix. No fading (it blurs), no finer steps for that.
- `u` and the luck come from the universe's moment and the hole alone: everybody sees the same (the claim EVERYBODY stays).
- In a picture in which the view has changed, this step alone will do: nothing is worked out twice while one zooms.
- **Claims:** at rest no ring stands still for two pictures at 60 a second, and none changes more than 40 of 100 of its light in one, but where the map spreads by a step. Red with one luck for the whole ring.

**The cost.** The resting map with 22 to 28 holes on the picture: +1.4 / +2.4 ms on a laptop at 480 x 258, in every picture. Allowed is **+0.5 / +0.5**. Where it goes, own time a picture at 480 x 258 (`rest-cost.cjs` beside this, on one of the fleet's computers, where a laptop's half millisecond is about a quarter):
| | ms |
|---|---|
| A. what stands behind the holes: `gatherBehind` 0.150, `behind` 0.144, `arc` 0.062, `layBehinds` 0.021 | 0.38 |
| B. working out the rings: the kernel 0.199, `onlySeen` 0.072, `lay` 0.043, `ringOf` 0.040, `add` 0.022 | 0.38 |
| C. the bend: `bendAll` 0.072, `bendOne` 0.025 | 0.10 |
| D. laying the kept dots | 0.12 |
| what the old holes no longer cost | -0.5 |

- **A:** at rest nothing there moves by a cell in seconds. Which galaxies stand behind a hole, and which cells the two arcs of each light and how strongly, is worked out once a step (by `momentIn`, a third of the holes at a time) and kept for the very same view. In each picture only today's ink goes into those cells, for galaxies sparkle; and those galaxies are marked for the web not to draw (`not`), as now.
- **B:** a ring's step by its size: a dot goes about a cell in 0.1 s at a hole of 3.2 cells and in 0.2 s at one of 1.6. So 0.1 s from 2.4 cells up, 0.15 from 1.6, 0.2 below that. With the cells going over one by one nothing of it is seen.
- C and D may stay.
- **Claims:** the mean own time of A and B together under 0.25 ms by `rest-cost.cjs`; no galaxy behind a hole is drawn twice and none is missing; the view changed, everything is right in the very next picture. Red with a list kept over a change of view.
- What else you find cheaper: say so in your report first, then do it.

## Proving
Everything heavy goes to the fleet (`node scripts/fleet.cjs`, how: its first lines). Copy the three benches into `Temp/` by their own names (`--also`). At each commit your three checks and `check-omega-ending-ways` if it is there; at the end types, lint, build, the holes' and the ending's checks and `verify`.
The last word on time has the owner's own window (600 x 323) and a laptop, measured by somebody else with your number: +0.5 / +0.5 at rest, the zoom no dearer than today's page, no single picture over 35 ms that isn't there without the holes; memory no more than +20 MB at rest and while zooming, over three cycles. Then a look in a real browser.

`FEEDBACK.md` beside this: read it whenever you push. Your report: `NOTES.md` beside this on your branch, what isn't right first. Add files under `Temp` by their own names, never `git add -f Temp`. No pull request, nothing to main yourself. Commits 1 and 2 begin with `HOLES: `; the last subject is `HOLES REST READY`.
