# LAND GROWN BY RAIN, part 1: the chain (no picture yet)
Branch: `claude/land-by-rain`, cut from the newest `main`. Behind `GROWN.rain`, **off**. Luke's word: "Yes, build it" (2026-12-23), to the question whether every world may get new hills and valleys while seas, coasts and continents stay.

**What he will see when both parts stand:** every green and dry world has river trees: valleys that join, ridges between them, from orbit down to the ground, the same place always the same, for everybody.
**This part** makes the land and proves it. Part 2, another session, lets the picture read it.

Read `docs/lanes/land-by-rain/DESIGN.md` whole: the amounts, the causes, the pieces, the proof, the cost. The working first form is on `origin/claude/laughing-tesla-a81b0e`: `Temp/living-ground/round.cjs` (the chain), `round-look.cjs` (reading it), `round-check.cjs` (its proofs), `round-time.cjs` (its stopwatch), `causes.cjs`, `grid.cjs`, `life.cjs`. Another builder is at work on life's settling (`claude/who-lives-where`, `GROWN.on`, `terrain/grown/life.ts`): don't write that law again. Until it is on `main`, leave its place open (the chain hands height, water, rain and warmth on; who lives there is asked afterwards).

## Build
1. `app/lib/backdrops/starfieldplus/terrain/grown/`: one file a law (rain, water's way, rim doors, roughness), one for the pieces (WORLD, REGION, COUNTRY, VALLEY), one that answers a place: height, water, how much rain, at a fineness. TypeScript, flat arrays, no picture code.
2. The WORLD step runs when a system is entered, where the river net is made now; it must be over before a fall begins (1.1 s on the laptop, once).
3. A new job for the helper threads: pieces by nearness to the camera's coming place, coarse first; asked for on the way down; a job no longer wanted is dropped. Kept pieces: a limit in number and in bytes, the farthest go first. The tiles' own baking is not starved: say how they share.
4. Nothing reads it yet but the check and a small bench picture.

## Hold
- **The same for everybody:** only `+ - * /`, `floor`, `sqrt` in what decides land (no `pow`, `exp`, `sin`, `cos`); water never chooses by the order it looks, but by a number fixed to the place; no draw from the world's own `random()` stream. Fingerprints of a few worlds' pieces written down in the check.
- **Coasts and continents stay** where today's world has them, to within a width you name and measure over ten worlds.
- Seas, airless, volcanic, metal, shattered and EYE worlds: say what each does; where in doubt, as today.
- Switch off: `main`, cell for cell (`same-sky.cjs`), no byte more loaded on a page that shows no OMEGA, and no job for the helpers.

## Prove (each with a planted fault, seen red; a minute a check, the long ones split and side by side)
Any order, one thread or two: the same to the bit. Joints before the blend: mean under 0.02, worst under 0.1 (a sheet). Every river of a parent in its child within two of the parent's samples. Water only runs down. The rim's doors lose no water. A dropped job leaves nothing half made. `npm run verify`, the terrain checks, the laws check.
**Time,** here as a pointer beside `round-time.cjs` on the same machine: no slower than the bench. And a tool the laptop can run later, `Temp/land-by-rain/laptop.cjs`: a fall of 2 and of 3 seconds with the page drawing, two helpers: when COUNTRY is whole, and what the picture's middle and slow times are against `main`.
Two pictures for the report: one world's WORLD step from orbit and one COUNTRY piece from above, from your code, beside the bench's.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md` first. Your own machine for every test; never push `main`; no pull request; no database; no artwork by code. Push early and after every step. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/land-by-rain/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/land-by-rain/REPORT.md`, short: what part 2 has to know, what was not checked. Last commit's subject starts with exactly **LAND BY RAIN 1 READY**.
