STATE: blocked (the work is done and committed, 70bdaee on claude/cloud-omega-edit, but the push was refused: this cloud session has no GitHub access to SpookySweden/debaser.site)

# REPORT: CYCLICAL OMEGA, INSPECT and EDIT (SPEC-starfield-3.md push 5, Luke's D6 "EDIT EVERYTHING")

Cloud lane, branch `claude/cloud-omega-edit` (never main). Mock only: no database, keys, network or `.env*`.

## What was built (three new files; no shared file touched)

| File | What it is |
|---|---|
| `app/lib/backdrops/cyclical/edit-model.ts` | Pure model, no React: every property row of any body in real units, edits that set the body loose under gravity, RESET to the rails. |
| `app/components/backdrops/InspectCard.tsx` | The card: props only, type and bracket keys, sliders, `[ RESET ]`. No `'use client'` (it has no state of its own). |
| `Temp/check-omega-edit.cjs` | The proof (runs under `npm run checks --only check-omega-edit`; its compile line is in its header). |
| `Temp/cloud/prove-omega-edit.cjs` | Red-first: plants four faults one at a time in a copy of the build and shows the check catching each. |

Not touched: `CanvasBackdrop.tsx`, `engine.ts`, `backdrop.worker.ts`, `BackdropSettingsWindow.tsx`, `sheet.ts`,
`globals.css`, every `cyclical/*` file other than the new `edit-model.ts`. No CSS added: the card uses Tailwind token
names only (`frame`, `bg-paper`, `text-label`, `text-ink`, `text-accent-ink`, `rule-pixel`, `accent-bubble`) and the
shared key classes from `app/lib/ui/controls.ts` (`PLATE`, `PLATE_PRESSED`, `TITLE_BAR`). `npm run tokens` passes.

## The API (`edit-model.ts`)

State:
- `makeEditState(systems, all, k, time = 0): EditState`: system `k` on its rails at sim time `time`. `systems` is
  `makeUniverse()`, `all` is `makeBodies(systems)`. Bodies: the sun(s), planets, moons (the ringed giant's data-only extra
  moons included), each an `EditBody` `{id, name, role, type, parent, m, r, heat, spin, axis, air, rings, orbit, held,
  loose, x, y, z, vx, vy, vz}`. The ids are bodies.ts's own (`s{k}`, `s{k}b`, `s{k}p{p}`, `s{k}p{p}m{m}`); names are the
  system's name with roman numerals (`TEL LUXSA IV`, `TEL LUXSA IV-A`). `rails` is a frozen copy RESET goes back to.
- `stepState(state, seconds, h = 1/60): EditState`: moves time on. With nothing loose it just places every body on
  its rail (no physics cost). With something loose or a hole it steps the bodies under gravity with `cyclical/nbody.ts`
  (kick-drift-kick, merges): each body feels its parent chain, every top-level body, and every hole. Rails bodies stay
  kinematic, placed round wherever their parent is now. Steps are counted on the clock's own 1/60 grid, so many small
  calls add up to the same motion as one big one. When something is swallowed, the bodies that went round it, or round a
  body whose mass changed, leave their rails.
- `reset(state): EditState`: the rails, exactly, at the state's current time. Added bodies go, removed moons come back.
- `edited(state): boolean`: whether anything differs from the rails (to light `[ RESET ]` or show a "changed" mark).
- `addToState(state, {type, x, y, z, vx?, vy?, vz?, m?, r?, heat?}) -> {state, id}`: an added body (`a1`, `a2`...),
  loose, top level (the hook for push 5's "add a body"; the card edits it like any other).

Card:
- `cardOf(state, id): Card | null`: `{id, name, line, loose, rows}`. The line says what it is in words, e.g.
  `GAS GIANT · 9 MOONS · ON RAILS`, `STAR M · STILL`, `BLACK HOLE · LOOSE`.
- `rowsOf(state, id): Row[]`: each row is `{key, label, tip, unit, kind, value, text, min, max, step, options?}`.
  The kinds: `range` (a slider), `choice` (a few words), `switch` (on/off), `count` (moons), `worked` (read only).
  The rows a body gets:
  - Mass: SUNS (0.05–1000) for suns and holes; EARTHS (1–100000) for worlds.
  - Size: SUN'S (0.1–20) / EARTHS (0.2–30).
  - Density: worked out from the two (g/cm³).
  - Holes: reach (worked out).
  - Suns: KELVIN (3200–14080), class (B A F G K M, a choice), brightness (worked out, in Suns: R²(T/5772)⁴).
  - Worlds: warmth (worked out, the equilibrium temperature in K).
  - Spin: TURNS/MIN (0–120); axis tilt in DEG (−90–90).
  - Speed: KM/S (0–400), with heading and climb in DEG (the direction).
  - Orbit: distance AU (0.05–40), stretch (eccentricity 0–0.95), tilt DEG (0–180).
  - Year (a moon's month) in YEARS: worked out.
  - Air: % (0–20), when the body has air.
  - Rings: on/off, for ringed or gas worlds.
  - Moons: 0–12, add and remove.
  - Type: star / dwarf / hole for a sun; rock / ice / gas / metal / anomaly / hole for a world.

  Every row has a one-line tip.
- `applyEdit(state, id, key, value): EditState`: value in the row's shown unit (a choice by its word, e.g. `'hole'`,
  `'G'`; a switch `true`/`false`; moons by the count). The value is held to the row's range. The body leaves its rail
  (`loose: true, orbit: null`) and keeps its new numbers under gravity. A sun's mass change sets its planets loose too
  (their rails were made for the old mass). Speed, heading and climb change the velocity. Distance, stretch and tilt
  rebuild the motion from the orbit's elements round its parent. Type `hole` makes it a hole of the same mass that
  swallows. A new moon is set loose on a circular orbit beyond the others.
- `elementsOf(state, body)`, `yearOf(state, body)`: the orbit worked out from the position and speed relative to the
  parent (rails: from the rail itself).
- `UNITS`, `kelvinOf`, `heatOfKelvin`, `classOfKelvin`, `holeRadiusOf`, `figure`, `STEP`, `MOST_MOONS`: the conversions,
  exported so CYCLICAL's readout can say the same numbers.

The real units (UNITS): 1 sim unit = 0.25 AU; mass 1 = 1 Sun; a sun's radius 1 = 1 Sun's radius; a world's radius 1 =
12.5 Earths; a world's mass on the card is 100 EARTHS per sim mass (see "not proved" for why). 1 second at TIME 1 =
0.0883 years (so a planet 1 AU round 1 SUNS has a year of exactly 1.00 YEARS at 29.8 KM/S, as the check shows).

## How CYCLICAL wires it (the local lane owns `cyclical/*` and the hookup files)

1. A client component (SANDBOX's) holds `let state = makeEditState(systems, all, k, simTime)` for the system shown,
   made when SANDBOX opens or the system changes. `systems`/`all` are the ones STARFIELDPLUS already builds.
2. A click on a body (CYCLICAL's picking) gives a bodies.ts id; keep it as `picked`.
3. Mount `<InspectCard card={cardOf(state, picked)} onEdit={(key, v) => state = applyEdit(state, picked, key, v)}
   onReset={() => state = reset(state)} onFollow={...} onClose={() => picked = null} />` at the screen's edge over the
   canvas (absolutely placed, so it moves nothing: frontend rule "reveals take their space"). It is `w-80 max-w-full`.
4. Each frame (or each worker tick): `state = stepState(state, dt * timeScale)`, then draw from `state.bodies` (x, y, z,
   r, type) or hand them to CYCLICAL's own Gravity. Either works: the model's bodies are plain numbers. If CYCLICAL keeps
   its own `nbody` world in the worker, use `applyEdit` only for the new numbers of the edited body (position, velocity,
   m, r, type) and copy them in. The rows' "worked" values then come from `cardOf` on a state refreshed from the worker.
5. The card re-renders from `cardOf` whenever `state` changes. A slider sends values on every move: throttle in the
   caller if needed (the model call itself is cheap; see "not proved").

## Proof: `node Temp/check-omega-edit.cjs` output word for word (after the header compile)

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
5. every row in range: 28097 rows of every body in all 320 systems on their rails; 178 edits pushed past both ends held inside
6. the card rendered for a ringed giant, a twin sun and a partner moon: 39 rows, every label, value, tip, slider and key, [ RESET ] and [ FOLLOW ]; no svg, img or canvas
check-omega-edit: all held
```

What each section holds:
1. **Units.** The card's factors are the check's own constants; 1 AU round 1 SUNS gives 1.00 YEARS and 29.78 KM/S.
2. **Ten bodies** across the odd systems: ringed giant s0 (sun, planet 3, a data-only extra moon), metal world s7p1,
   anomaly s14p1, twin star s29 and its second sun s29b and planet s29p0, double planet s3p2 and its partner s3p2m0. In
   132 rows, each card number equals bodies.ts × the unit, and the position and speed equal `placeOnOrbit` (the speed by
   a centred difference).
3. **Edits.**
   - a. Set loose with nothing changed: the orbit holds a year on.
   - b. A heavier sun (×1.5) gives a shorter year (1.631 → 0.821 YEARS on the card), and stepping measures 0.822. On
     its rail the same measure gives the rail's year.
   - c. A faster planet (+15%) gives a wider orbit (0.993 → 1.71 AU), and stepping takes it to 10.25 units against the
     rail's farthest 4.63.
   - d. A planet made a 60 SUNS hole swallows its partner moon in 2 s, and (being heavier than its sun) the sun and
     three planets too. The mass is kept exactly and the card says BLACK HOLE.
   - e. A distance edit holds, and the planet's moons ride along on their rails.
4. **RESET** after edits, 3 s of stepping, an added hole and a swallowing: deepEqual to a freshly made state at the
   same time, and stepping on from it equals the rails.
5. **Range.** Every row of every body in all 320 systems is within its range (28,097 rows). Edits pushed to ±1e9 are
   held inside (178).
6. **Render** (server render, `react-dom/server`). Cards for the ringed giant, a twin sun and a partner moon show:
   every row's label, value, unit and tip; a slider and `[ - ]`/`[ + ]` keys per range row; the choice keys;
   `[ - MOON ]`/`[ + MOON ]`; `[ RESET ]` and `[ FOLLOW ]`; the `frame` class; `data-explain` on every button; no svg,
   img or canvas.

## Red first: `node Temp/cloud/prove-omega-edit.cjs`, word for word

```
PLANT 1 (wrong units (a planet's size in Earths read as the raw sim number)): CAUGHT
  AssertionError [ERR_ASSERTION]: 1. the card's earthsPerRadius
PLANT 2 (an edit not setting the body loose (it stays on its rail)): CAUGHT
  AssertionError [ERR_ASSERTION]: 1. the planet is 1 AU out: 0.9565095146139513 against 1
PLANT 3 (reset leaving drift (the edited bodies kept, only marked as on rails)): CAUGHT
  AssertionError [ERR_ASSERTION]: 4. RESET is, number for number, the state as made at that moment
PLANT 4 (a row let out of its range (the clamp on an edit taken away)): CAUGHT
  AssertionError [ERR_ASSERTION]: 5. s0 mass pushed to -1000000000: held at -1000000000, within 0.05..1000
REAL BUILD: GREEN
prove-omega-edit: every plant caught, the real build green
```

Each fault is planted in a copy of the compiled model (`OMEGA_EDIT_OUT`, the real build untouched), and each turns the
check red in one run. Plant 2 is caught first by section 1, whose 1 AU planet is placed by an edit and stays on its
rail. 3a's own "an edit sets the body loose" would catch it next, but the run stops at the first failure.

## Checks run on this machine

- `npm run verify` ran in full here and passed (exit 0):
  - lint: 0 errors, 14 warnings, none in these files; `eslint` on the two new files alone is clean.
  - tokens: passed.
  - typecheck: passed.
  - build: compiled successfully.
- The first verify run failed typecheck only on `PageProps`/`LayoutProps` in route files. Those types are generated by Next and
  had never been made in this fresh container; after `npx next typegen` (it writes only the ignored `.next/` types) the
  second run passed. No error was ever in the new files.
- `checks:changed` / `npm run checks` were not run: this cloud container is not one of the house machines, and the
  heavy-step turn is not reachable from it. `node Temp/check-omega-edit.cjs` was run directly on a fresh compile
  (its header compile line), as was the red-first proof.

## Push

`git push -u origin claude/cloud-omega-edit` was refused twice with a 403: "Claude doesn't have GitHub access to
SpookySweden/debaser.site for your organization". The commit is local only (`70bdaee`, one commit on top of `3fc8294`).
Fix: Luke reconnects GitHub at https://claude.ai/connect-github and, if the Claude GitHub App is not installed on the
repository, installs it from the same page; then this session (or a new one) pushes the branch. Until then, the four
files can be copied by hand from this report's list, since they are all new.

## What wasn't proved

- **No browser drive, no live wiring.** The card has only been rendered on the server. Nothing mounts it yet; that is
  CYCLICAL's job. The slider's feel, focus order and look beside the canvas are unseen: capture and audit belong after
  wiring.
- **Frame cost not measured.** `stepState` builds a small nbody world each call (tens of bodies). That's cheap, but it
  hasn't been timed against the frame budget. Calling it once per frame for the shown system is the intended use.
- **Planet masses on the sim's own scale.** Moon rails were made with a planet's mass = 4 × its radius, so the model uses
  that (otherwise a planet set loose would lose its moons). That makes a world about a quarter of a Sun in pull. The card
  shows it as EARTHS at 100 per sim mass, a display scale, not real physics. A sun swallowing a planet gains that much.
  If CYCLICAL's Gravity uses powers.ts's lighter planet mass (0.04 + 0.1r), the two disagree: pick one before wiring.
- **The twin's second sun is fixed** where bodies.ts puts it (separation, 0, 0). Loose bodies feel its pull; rails
  bodies don't (their rails ignore it). Editing it sets it loose like any sun.
- **Spin is TURNS/MIN on screen at TIME 1**, not hours of a real day.
- **Sliders are linear.** The mass ranges are wide (0.05–1000 SUNS, 1–100,000 EARTHS), so the slider is coarse at the
  light end; the `[ - ]`/`[ + ]` keys give fine steps. A log slider would be better; the card can take one later without
  changing the model.
- **Big edits are honest gravity.** A sun made ×2 at once flings its inner planets (one crashed into it in testing), and a
  60 SUNS hole eats its own sun. That's the "set loose" behaviour asked for, but it can surprise.
