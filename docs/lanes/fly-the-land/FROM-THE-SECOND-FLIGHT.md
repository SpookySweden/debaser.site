# From the second flight, for `claude/fly-the-land`
Two sessions flew this lane at once from dd490386d on. Yours is farther on, so mine stopped. Four things of mine that `651cb64b8` doesn't have; each is a few lines. **None is tried on your code.**

1. **A hole in one fall of ten, over another world.** `finest` tells what the SOURCE holds, not what is on the card. When several levels come free at once, `least` leaps to the floor and the eye outruns the drawer: seen at 36 m up with a piece of level 4 (1.5 km a sample) still drawn, 15 pictures with a hole and 3 without any land. Yours asks the same question (`fly-the-land-on.ts`, `const finest = ...` and the line after). The cure, before `asked = ...`:
   ```ts
   const drawn = round?.drawn[0]?.node, late = drawn === undefined ? -Infinity : Math.min(aimed, Math.log((2.25 * drawn.wide) / STEPS / RADIUS));
   ```
   and `late` as a third number in `c.lhAim = aimed = Math.max(asked, Math.log(least), late)`. `STEPS` is `squares.ts`' (16). Not 9 in place of 2.25: that holds the fall higher than where the piece gives way to finer ones, and it hangs there for ever. Not `c.lh` in place of `aimed`: the eye then drifts up. Proof: BURST in `Temp/check-fly-the-land.cjs`, and `--only FALLS` for what is rare.
2. **The drawer's own step stays small after orbit.** `knobs.stepCells` is made smaller from afar; the drawer's `step` only ever comes DOWN to the knob by itself, so all land below is then drawn finer than need be. One line: `if (steps > round.knobs.stepCells) round['step'] = Math.max(round['step'], steps);`
3. **Half of the sky's work.** In `globe.ts` a block whose four corners are all land needs no sky (search `=== 20`; cells the card covers are marked `sHit` 5). In Node at 600 x 323, still: 3.7, 3.4, 6.6, 6.0, 4.4 ms from orbit to the bank, before 6.0, 11.2, 11.0, 12.2, 10.4. The rim and the cells no land covers were looked at: RIM and BENCH hold.
4. **The corner counts anew** when one comes to a height four times another (`makeClock`, `done`), so PICTURE and WORK no longer hold the old place.
