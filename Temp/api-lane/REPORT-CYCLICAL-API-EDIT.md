STATE: done

# REPORT: CYCLICAL-API-EDIT (hardening the cloud lane's INSPECT/EDIT model to CYCLICAL's rules, push 5)

Branch `claude/omega-api-edit` (on top of bc392895). Never main. No database, keys, network or `.env*`.

## What I did (the four jobs)
1. **PORTABLE marker**: `PORTABLE: EDIT` in `edit-model.ts`'s header comment.
2. **Check and plants (rule e)**: `git mv Temp/check-omega-edit.cjs Temp/check-cyclical-edit.cjs` (header, env var `CYCLICAL_EDIT_OUT`
   and the last line renamed; every old assertion kept). New `Temp/cyclical/mutate-edit.cjs`: **24 plants** (the cloud lane's 4 kept,
   20 new), shaped like `mutate-governor.cjs`. `Temp/cloud/prove-omega-edit.cjs` removed with `git rm`.
   Also `Temp/cyclical/run-edit.cjs`: one command (the compile line, then the check, then with `mutate` the plants), because
   heavy-step wants one real command per call. New check sections: 3f (bad words and NaN), 3g (density), 3h (dwarf), 3i
   (additive stepping), 3j (frozen inputs plus a snapshot compare), 3k (a hole swallows by reach), 4b (MOONS and RESET),
   4c (added bodies), 7 (frame cost).
3. **data-explain**: every `<button>` already had one; the slider (`<input type="range">`) had none. Added
   `explain('SETS <label> BY SLIDING', row.tip)` to it. Section 6 now asserts, for every button and every slider, a non-empty
   one-line `data-explain` and a `data-explain-why` (106 keys and sliders over the three cards), and that every row's tip is one non-empty line.
4. **Frame cost**: section 7 of the check. Busiest system = system 0 (19 bodies), planet s0p0 loose, 120 warm-up calls, then 600 calls
   of `stepState(s, 1/60)`. Numbers below. Asserted only: 95th percentile under 2 ms.

## Two real bugs found by the new assertions, fixed minimally (`applyEdit` in edit-model.ts)
`applyEdit` did not validate the value:
- a choice row accepted any word: `applyEdit(s, 's0p3', 'type', 'banana')` set the planet's type to "banana" (a planet could also be
  made type 'star', a sun type 'rock', a class 'Z'); a switch (rings) read any word as off;
- a slider or count row given NaN or a non-number (`'heavy'`) set the body's mass and so on to NaN (the clamp of NaN is NaN).

Fix: three early returns in `applyEdit` (the state comes back untouched, as an unknown body already did): a choice value not among the
row's options; a switch value that is not a boolean, `'on'`, `'off'`, 0 or 1; a range or count value that is not a number or is NaN.
Plants that prove each: "a choice row accepting a word it has not got", "a switch row accepting any word", "a slider row accepting NaN or a word".
What the card itself sends is unchanged in behaviour (the old sections 5 and 6 pass as before). The API is unchanged.

## The API and how CYCLICAL wires it (unchanged; the cloud lane's report is `Temp/cloud/REPORT-omega-edit.md`)
```ts
import { makeEditState, cardOf, applyEdit, stepState, reset, edited, addToState } from './edit-model';
let state = makeEditState(systems, all, k, simTime);   // systems = makeUniverse(), all = makeBodies(systems)
const card = cardOf(state, clickedId);                 // null when there is no such body
<InspectCard card={card} onEdit={(key, value) => (state = applyEdit(state, card.id, key, value))}
             onReset={() => (state = reset(state))} onFollow={...} onClose={...} />
state = stepState(state, dtSeconds);                   // every frame while edited(state)
({ state, id } = addToState(state, { type: 'hole', x, y, z, vx, vy, vz }));
```
`applyEdit` returns the SAME state object for an invalid value, so `next !== state` tells CYCLICAL whether anything changed.

## The check, word for word (`node Temp/cyclical/run-edit.cjs`, gaming PC, through heavy-step)
```
1. real units: a planet 1 AU round 1 SUNS has a year of 1.00 YEARS at 29.8 KM/S
2. ten bodies across the five odd systems match bodies.ts and the rails (132 rows): s0, s0p3, s0p3m8, s7p1, s14p1, s29, s29b, s29p0, s3p2, s3p2m0
   e.g. TEL LUXSA IV: GAS GIANT · 9 MOONS · ON RAILS; MASS 292 EARTHS, SIZE 9.11 EARTHS, SPEED 10.6 KM/S, DISTANCE 3.25 AU, YEAR 7.27 YEARS
3a. set loose unchanged: its orbit's size a year on is off by 0.000% (bound 1%)
3b. sun half as heavy again (x1.5): s7p1's year 1.631 -> 0.821 YEARS on the card, 0.822 measured by stepping (rail measured 1.631)
3c. 15% faster: distance 0.993 -> 1.71 AU; farthest out 10.25 against the rail's 4.63 (units)
3d. made a black hole of 60 SUNS: 1 of 1 moons swallowed in 2 s, and with them s3, s3p0, s3p1, s3p4; its mass 60 -> 64.6775, the system's total kept
3e. orbit edit holds: 5.00 AU half a second on; its moons ride along on their rails
4. RESET after edits, 3 s of steps, an added hole and a swallowing: 7 bodies back exactly (deepEqual), and on from there
3f. an edit with a word the row hasn't, or a number that isn't one, changes nothing; the real ones still work
3g. density follows mass and size (x2 mass: x2; x2 size: /8) for a planet and a sun
3h. star -> dwarf keeps 0.6 of the mass and 0.3 of the size and lets its planets go; and back
3i. stepState is additive: 100 calls of 0.01 s and 600 of 1/600 s end where one call of 1 s does
3j. frozen states: 246 edit, step and RESET calls (and add, card, edited) never changed what was handed in
3k. a hole of 25 SUNS (reach 2.64) swallows a body 2 away in 3 steps and leaves one 4 away
4b. MOONS: the outermost (s0p3m8) goes, edited() sees it, RESET brings it back; two added get ids s0p3+1 and s0p3+2 and go on RESET
4c. added bodies: a1 and a2, a hole of 25 SUNS and 1.2; RESET takes them away
5. every row in range: 28097 rows of every body in all 320 systems on their rails; 178 edits pushed past both ends held inside
6. the card rendered for a ringed giant, a twin sun and a partner moon: 39 rows, every label, value, tip, slider and key, [ RESET ] and [ FOLLOW ]; no svg, img or canvas; 106 keys and sliders, each with its data-explain and why
7. frame cost, system 0 (19 bodies, s0p0 loose): stepState 1/60 s over 600 calls: median 0.068 ms, 95th percentile 0.118 ms, worst 1.926 ms (bound: 95th under 2 ms)
check-cyclical-edit: all held
```

## Frame cost (section 7)
The line above is the final run: the median and 95th percentile are well under the 2 ms bound (two runs gave median 0.068 to 0.081 ms and
95th percentile 0.118 to 0.134 ms; the worst single call was about 1.9 to 2.1 ms, once, near the end of the 600). Measured on the gaming PC,
one Node process, shared with other lanes; not SERVER's slower CPU and not a browser tab, and without the cost of drawing. CYCLICAL should time it inside its own frame budget.

## Every plant (`node Temp/cyclical/mutate-edit.cjs`, word for word)
```
green  unplanted, the real compile: check-cyclical-edit: all held
green  unplanted, transpiled like the plants are
red  wrong units (a planet's size in Earths read as the raw sim number): AssertionError [ERR_ASSERTION]: 1. the card's earthsPerRadius
red  an edit not setting the body loose (it stays on its rail): AssertionError [ERR_ASSERTION]: 1. the planet is 1 AU out: 0.9565095146139513 against 1
red  RESET leaving drift (the edited bodies kept, only marked as on rails): AssertionError [ERR_ASSERTION]: 4. RESET is, number for number, the state as made at that moment
red  a row let out of its range (the clamp on an edit taken away): AssertionError [ERR_ASSERTION]: 5. s0 mass pushed to -1000000000: held at -1000000000, within 0.05..1000
red  RESET leaving an added body: AssertionError [ERR_ASSERTION]: 4. RESET is, number for number, the state as made at that moment
red  RESET not bringing a removed moon back: AssertionError [ERR_ASSERTION]: 4. RESET is, number for number, the state as made at that moment
red  RESET keeping the count of added bodies: AssertionError [ERR_ASSERTION]: 4. RESET is, number for number, the state as made at that moment
red  a sun's mass edit not loosening its planets: AssertionError [ERR_ASSERTION]: 3b. its planets leave their rails (made for the old mass)
red  a choice row accepting a word it has not got: AssertionError [ERR_ASSERTION]: 3f. a planet made a "banana": nothing changed
red  a switch row accepting any word: AssertionError [ERR_ASSERTION]: 3f. rings set to "banana": nothing changed
red  a slider row accepting NaN or a word (the body goes to NaN): AssertionError [ERR_ASSERTION]: 3f. mass NaN: nothing changed
red  density not following the size (a planet: radius squared, not cubed): AssertionError [ERR_ASSERTION]: 2. s0p3 density: 19.354950494928786 against 2.124626296853131
red  a sun made a dwarf keeping all its mass: AssertionError [ERR_ASSERTION]: 3h. a dwarf keeps 0.6 of the mass: 0.6516981157181438 against 0.3910188694308863
red  MOONS taking away the innermost moon, not the outermost: AssertionError [ERR_ASSERTION]: 4b. the OUTERMOST (s0p3m8) is the one taken
red  edited() blind to an added or removed body: AssertionError [ERR_ASSERTION]: 4b. a moon taken counts as edited though nothing is loose
red  an added body always getting the id a1: AssertionError [ERR_ASSERTION]: 3k. the body inside the reach (not touching) is swallowed
red  a black hole not swallowing by its reach (it is stepped as a planet): AssertionError [ERR_ASSERTION]: 3k. the body inside the reach (not touching) is swallowed
red  stepState not additive (each call floors its own seconds into steps): AssertionError [ERR_ASSERTION]: 3i. a hundred small steps against one: s0p0 x: -1.7463295035533268 against -0.39076358503126585
red  an input state mutated (the bodies copied shallow): AssertionError [ERR_ASSERTION]: 3a. the state handed in is not changed
red  a frame that costs 2.5 ms (a busy wait in the 1/60 s call from time 0): AssertionError [ERR_ASSERTION]: 7. the 95th percentile of stepState is 2.637 ms, over the 2 ms bound
red  the card drawing an svg: AssertionError [ERR_ASSERTION]: 6. s0p3: type and keys only, nothing drawn
red  [ RESET ] missing its data-explain: AssertionError [ERR_ASSERTION]: 6. s0p3: every key carries its EXPLAIN words
red  a slider missing its data-explain: AssertionError [ERR_ASSERTION]: 6. s0p3: a non-empty data-explain on <input type="range" min="1" max="100000" step="1" aria-label="MASS" aria-valuetext="292 EA
red  a key's data-explain empty: AssertionError [ERR_ASSERTION]: 6. s0p3: a non-empty data-explain on <button type="button" class="key cursor-pointer px-1 py-1 text-label focus-visible:outline
mutate-edit: unplanted green, all 24 plants turned the check red
```
Unplanted: green twice (the real tsc compile, and the transpile the plants use, so the two agree). All 24 plants red. No equivalent mutant dropped.
How a plant works: it transpiles the planted `.ts`/`.tsx` (on LF text) into a copy of `Temp/omega-edit-out` under `Temp/edit-plant-*` and
points the check at it with `CYCLICAL_EDIT_OUT`. Notes:
- "a black hole not swallowing" was first STILL GREEN: a heavy hole also swallows by contact, so section 3d could not tell. I added 3k (a
  body inside the reach but not touching) and the plant is now red.
- "an added body always getting the id a1" is stopped first by 3k (which adds three bodies); 4c would stop it too.
- "a frame that costs 2.5 ms" is a busy wait only in the 1/60 s call from time 0, so it hits section 7 alone.
- The first mutate run had the plants that load the card fail on a missing `react` (the temp copy sat in the OS temp dir); the copy now lives under `Temp/`.

## Checks run
- `tsc --noEmit -p .` (heavy-step, gaming PC): clean, exit 0.
- `eslint` on `edit-model.ts` and `InspectCard.tsx`: no output (clean). The repo's eslint ignores the Temp scripts.
- `npm run tokens` not run: the only change to the card is one `data-*` attribute, no class or size.

## Commits
`git log claude/omega-api-edit` (my commit(s) are on top of bc392895), pushed to origin on that branch only.

## What wasn't proved
- Not run on SERVER and not in a browser: the card was only server-rendered to a string. Not seen: the hover box showing the words, or how the card looks.
- `npm run checks --only check-cyclical-edit` (the repo's runner) was not run; I ran the file directly after the compile line. I found no reference to the old names outside the files I moved or removed and the cloud lane's report.
- Frame cost is one machine, one process, a few runs; no real frame around it.
- `Temp/cloud/REPORT-omega-edit.md` still names the old check and prove file; I left it as a historical record.

## Choices beyond the brief
- The two bug fixes above (the brief allowed it, with a plant each).
- `Temp/cyclical/run-edit.cjs` (a one-command wrapper), and the slider's explain wording `SETS <label> BY SLIDING`.
- Section 7 lives in the check, not a separate time file.
- Env var renamed `OMEGA_EDIT_OUT` to `CYCLICAL_EDIT_OUT` (nothing else read it).

## Questions for CYCLICAL
- Should a rejected edit (invalid value) stay silent, as now, or should `applyEdit` say why? The card never sends one, so I kept it silent.
- `reset` removes added moons and bodies (the SPEC's "back on its rails"). If CYCLICAL wants added moons to survive RESET, say so.
