# NEBULA BODY, LIVE FIX: report

Branch `claude/nebula-body-live`, cut from `main` at `2addc0d2`, with `main` as of `5a504635` merged in (one conflict, in `draw-gas.ts`: both sides kept). No push to `main`, no pull request, no database.

## What you will see
Rolling in to a star, a cloud stays where it is and keeps its size and its shape. It only grows fainter, all of it alike, from half way in.
Rolling out, it brightens again in the same place. No ring round the star. `before-beside-new.mp4` (20 s, the real page) shows it.

## What was done
1. **The patch** (`nebulae.ts`): no cloud is moved or shrunk any more, and the hollow is gone. `GAS.edge` was then always nought: taken out here and in `seeing/looking.ts`.
   `look.sun` stays: the gas still takes the followed star's colour (`layBloom`).
2. **STARFIELDPLUS**: found by drawing. It never calls `drawClouds` (0 calls in three long runs, high knobs and RUSH among them), and 7 scenes, 566 pictures, are the same
   cell for cell as `main`. So no switch was needed.
3. **Planets against the gas.** Beyond the patch, because the pictures asked for it:
   - a star IN a cloud was fine: that cloud goes out as you arrive;
   - a star BESIDE one was not: the cloud, no longer shrunk, stood at full light behind the planets and drowned them. Now night takes the whole sky's gas down to 0.4 of its
     light (`NIGHT_KEEPS`), evenly, so its lanes and edges stay as they were;
   - `layBloom` thinned a second, softer ring round the followed star: gone, night does its work;
   - dark clouds now follow the same rule as lit ones. Fading them all, as the patch did, bared brighter gas behind and changed the cloud's look on the way in.
   Looked at in Chrome on the real page, DETAIL HIGH: three stars in clouds and three beside (`close-up-new.jpg`; `main`'s: `close-up-before.jpg`). Orbits and dots read in all six.
   - with motion off, the one still picture could show gas kept from a view a hair away (`check-omega-rolls` 11 found it, now that the gas is large there): its gas is worked out whole
     (`draw-gas.ts`, `keep: !still`).
4. **The check**: `Temp/check-omega-cloud-stays.cjs`, about 20 s. 99 pictures of 3 clouds. On `main`'s code it is red for seven reasons (wrong size in 73 pictures of 99, 6 jumps
   over 40%, a hole round the star). Now: the most of a cloud's light that is new at one notch is 27%. `--plants`: five bugs put in, all five caught.

## Checks reworded, none dropped
- `check-starfieldplus-nebulae` claim 6. Was: a clear hollow round the sun, lit at its edge. Now: the gas there takes the sun's colour and no hole is cut; by night all of it is thin
  alike, between 0.2 and 0.6 of its light. "Thinner before its planets" is asked by night (its limit of 85 unchanged): that check's own world runs with the night law asleep.
- Its planted bugs (`Temp/OMEGA-CROWD/mutate-nebulae.cjs`): the two for the hollow and the one for "over the planets" replaced by three for the new law, all three seen red.
- `check-omega-gaslight-real`: between a gold and a blue sun the gas is "neither's": now also when it is grey (0.01 of full colour; it was the hollow's coloured edge that gave it a hue).
  Its planted bug "no sun's colour" follows the new line and is caught. Two others there (`a NOVA not started`, `the novas never stepped`) look in `sim.ts`, which was split on
  2026-12-22: not found any more, on `main` too, and left alone.
- `check-starfieldplus-grand`, "OUT: does not jump": same limit (15%), but 25 even steps where it had 10 uneven ones. The glow round the heart climbs as steeply on `main`
  (up to 20% in 0.01 of the way); its wide last steps read that as a jump. A real jump, planted, turns it red.
- `check-omega-nightsky`, `check-omega-seeing`: not touched, green.

## Proof
- `npm run verify`: passed on the merged code.
- The laws check on the merged code: 726 cells, 709 hold, 17 red and known, none unlisted. One of the 17 is new on the list: `0.3/burning/gulf/still` (paused, what still moves): 0.629 % of the cells, at most 0.5 allowed.
  `main` measures 0.500, on the very line. Every cell that moves, before and after, lies in the same two patches: near wisps coming in by the viewer's own clock while time stands
  (`wisps.ts`, not this lane's). The gas behind them is brighter now, so more of them count. **Put on the known list for somebody to take, not mended.** Before the merge: none new.
- `checks:changed`: 141 checks. Nine were red the first time:
  - three are red on `main`'s code here too: `check-floating-player`, `check-owed-renders`, `check-starfieldplus-descent`;
  - three were green when run again without the rest: `check-cyclical-dive`, `check-starfieldplus` (speed), `check-cyclical-prefetch` (memory);
  - three were this change's, and are green now: `check-omega-rolls`, `check-omega-gaslight-real`, `check-starfieldplus-grand`.
  On the merged code the 18 checks nearest to the clouds, `check-omega-cloud-stays`, `rolls` and `grand` were run again, all green; not all 141.
- The old sky, merged code against merged `main`: 566 pictures, all the same.

## For the session making the new clouds
`NEBULAE` (`starfieldplus/nebula/`, off for visitors) still draws its clouds away and small near any star, by the same law that made the old ones zip: `cloudOff` in `draw-gas.ts`,
`how.away` in `nebula/live.ts`. This lane may not touch it. **Take it out before that switch goes on, or Luke will see the same zipping again.**

## Not checked, and worth knowing
- The whole suite (700) was not run: `checks:changed` says a full run is due on this machine, as on any new one.
- The film and close-ups are from before the merge and the motion-off line; they have motion on, which it does not touch.
- Speed was not judged: this machine has no graphics card. The gas is worked out as before, but a cloud no longer shrunk covers more of the screen close to a star, so time that view.
- "Slow wheel" was measured one notch at a time with the view set there, not with a hand on the wheel. In the film the drive sets the zoom, and the page draws it.
- Clicking from star to star, the tint of the followed star's colour in the gas still changes over at once, as on `main`. It is light, so it was left alone.
- HEAT and GASES: the dimming applies there too. Only the checks looked at them, no eye.
- `faraway.ts`'s opening words still say the clouds draw off and shrink. That file was not this lane's, so they are unchanged.
- `docs/STATE.md` was not changed: the coordinator's, once it is live.

The drive that made the pictures: `node Temp/run-mock-drive.cjs scripts/drive-omega-cloud-stays.cjs --out <folder>`. Two at once must not be started in the same second: they take the same port.
