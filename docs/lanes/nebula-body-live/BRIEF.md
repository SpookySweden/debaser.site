# NEBULA BODY, LIVE FIX: a cloud stays where it is while you zoom
Branch: `claude/nebula-body-live`, cut from the newest `main`. One small push of its own. Luke waits for this one.

**His words (2026-12-23):** "with the nebula , the trouble im having in the live version is that they are really buggy and zip around as you zoom and dont look cohesive at all"

**What is wrong on main:** `drawnOff` in `app/lib/backdrops/starfieldplus/nebulae.ts` moves and shrinks every cloud when the view is near ANY star, one only passed too, and lets it spring back. And a hollow drawn round the followed star turns the cloud into a ring that jumps from star to star.

**The fix is written:** `docs/lanes/nebula-body-live/live-fix.patch` (that one file; `git apply` it). A cloud keeps its place and its size; night only dims it where it stands, from half way in to a star; the hollow goes. Measured without a browser, slow wheel in, pictures that jump by over 40% of a cloud's light: 7 to 0, 4 to 0, 3 to 0 on three flights.

## Do
1. Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `docs/omega-files.md`. Apply the patch, read it line by line, tidy what it leaves unused (`GAS.edge`, `look.sun`, `awayBy`) only where nothing else reads it.
2. **STARFIELDPLUS must stay cell for cell.** `draw-gas.ts` calls `drawClouds` for both, and the patch takes the hollow out for both. Find out by drawing, not by reading, whether the old sky ever shows these clouds. If it does, the new way is for OMEGA alone (`state.features.omega === true`) and the old sky keeps the old lines.
3. **Look at the planets of a star inside a cloud,** close up, now that the hollow is gone: do they and their orbits still read against the gas? In a real browser, three stars in clouds, DETAIL HIGH. If not: dim the gas between you and the system smoothly as you come near, over the WHOLE cloud, never a ring round the star.
4. A check that would have caught it, `Temp/check-omega-cloud-stays.cjs`: on a slow roll in past other stars a cloud's middle goes where the camera says it goes, its size likewise, and no picture of it jumps. Red on main's code first, green after. Under a minute. Checks whose claim is the old hollow (`check-starfieldplus-nebulae` claim 6, maybe `check-omega-nightsky`, `check-omega-gaslight-real`, `check-omega-seeing*`) are reworded to the new law, never merely dropped: list each in the report.
5. `npm run verify`, the checks that read these files, the laws check. A film of 20 s, BEFORE beside NEW, from the browser: slow roll into a star in a cloud and out again.

**Not yours:** `starfieldplus/nebula/` (the new clouds, another session), the light, `faraway.ts` for stars and galaxies.

## Rules
Your own machine for every test; never push `main`; no pull request; no database; no artwork by code; nothing under a rule "red twice = stop and report". Split slow steps and run the parts side by side, and don't end your turn while a test still runs. Read `docs/lanes/nebula-body-live/FEEDBACK.md` on main whenever you push, if it exists.
Report: `docs/lanes/nebula-body-live/REPORT.md`, short, what was not checked said plainly. Last commit's subject starts with exactly **NEBULA BODY LIVE READY**.
