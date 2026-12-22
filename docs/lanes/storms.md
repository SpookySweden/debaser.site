# Lane: storms (`cloud/storms`, from `swarm/weather-2`)

Storms you can ring, name and ride into (R1205-20), and weather that goes at TIME's pace and unwinds with BACKWARDS (R1205-19).
Everything is in `storms.ts`, `climate.ts` and `StormTags.tsx`; this is the wiring in the shared files, to be put back after
`sim.ts` is split. All of it is behind `features.omega`: STARFIELDPLUS is frozen, and check-starfield-storms.cjs pins its pictures.

## The lines in `app/lib/backdrops/starfieldplus/sim.ts`

| Where | The line | What it does |
|---|---|---|
| imports | `import { makeStorms, rideGround, rideOrbit, stepStorms, stormAct, stormAir, stormRings, stormUnder, type Storms } from './storms';` | the storms |
| `StarState` | `storms: Storms;` | the followed planet's storms and the one ridden |
| `newStars` | `storms: makeStorms(),` | none, to start with |
| beside `worldClock` | `const airClock = (state: StarState): number => (state.features.omega ? state.t + state.heldT : state.clock);` | the clock lightning and thunder go by: OMEGA's follows TIME and BACKWARDS |
| beside `worldClock` | `const skyNow = (state: StarState) => ({ systems: state.systems, weather: state.weather, clock: worldClock(state), time: simTime(state) });` | what a ride reads of the sky |
| `stepStars`, after `state.clock += 1 / 60` | `state.heldClock += state.features.omega ? 1 / 60 - sandboxStep : (1 - slow) / 60;` (was `state.heldClock += (1 - slow) / 60;`) | weather and turning keep TIME's pace, and go back with BACKWARDS |
| `stepStars`, right after `stepWeather(...)` | `if (state.features.omega) stepStorms(state.storms, state.weather, state.visit, worldClock(state));` | finds, follows and names the storms |
| `actOn`, first thing after `const visit` | `if (state.features.omega && stormAct(state.storms, action, visit)) return;` | a name clicked, FOLLOW, ESC: the storms' own keys. Before TERRAIN's keys, or ESC climbs as well |
| `visitStep`, after the idle turn (`visit.yaw += ...`), before `visit.arrive` | `if (state.features.omega && state.storms.ride !== null && visit.planet >= 0) rideOrbit(state.storms, skyNow(state), visit, skylineZoom(state, visit, values), PITCH_MOST_ORBIT, dx !== 0 \|\| dy !== 0);` | the ride from orbit; a drag ends it |
| `terrainStep`, before `keepOver(...)` and `cameraStep(...)` | `if (state.features.omega && state.storms.ride !== null && rideGround(state.storms, skyNow(state), c, c.held !== null \|\| terrain.turning)) terrain.sun = null;` | the ride near a rocky world's ground |
| `clickSky`, right after `const best = pickedInVisit(...)` | `if (state.features.omega && best >= 0 && best === visit.planet && stormUnder(state.storms, x, y)) return;` | a click in a ring rides it |
| `drawStars`, right after the planet is drawn (`else drawPlanet(level >= 1);`) and before its air | `if (state.features.omega && mine && frame !== undefined && (level >= 1 \|\| terraHere)) stormRings(state.storms, ...);` (whole, below) | the rings, over the planet and under whatever is nearer |
| `drawStars`, at `skyLights(...)` and again at `skyHear(...)` | in `const ground = ...`: `grid: state.features.omega ? stormAir(state.storms, climate) : climate` (was `grid: climate`) | riding, the storm's lightning is all round you |
| the same two calls | `airClock(state)` (was `state.clock`) | lightning at TIME's pace |

The rings' line, whole:

```ts
if (state.features.omega && mine && frame !== undefined && (level >= 1 || terraHere)) stormRings(state.storms, state.weather, pixels, w, h, white, { cx: s.sx[n], cy: s.sy[n], r, cap: s.cap[n], frame, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], globe: (state.features.terrain || TERRAIN.on) && s.bands[n] === 0 && terrainWorld(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) !== null, camera: terraHere && terrainNow !== null ? terrainNow.basis : null, fovHalf: Math.atan(h / 2 / focal), aim: state.aim, solids: env?.solids ?? [] });
```

## The lines elsewhere
- `cyclical/dive.ts`: the import (`stormMarks, stormRingAt`); `OmegaState.stormsNamed`; `marks:` goes through `stormMarks(...)`; in
  `press:`, `toStorm` (a plain press on a ring is not for the EDIT card).
- `marks.ts`: `Marks.storms`, read in `setBackdropMarks`. `settings-sheet.ts`: FOLLOW's help. `globals.css`: `.storm-tag`.
- `Backdrops.tsx`: `<StormTags />` in its own `<Contained>`.

## ESC
`StormTags.tsx` hears the key on `window`, on its way down, before any docked window (`DockWindow.tsx` listens on `document`). While
the sky says a ride has the view (`StormTag.held`) it sends `storm:` (let go, nothing else) and stops the key there. It gives way to
what `DockWindow.tsx` gives way to (a dialogue, an open list, a field with words in it). That list is a copy (`OVER_ALL`,
`OWN_ESCAPE`), because `DockWindow.tsx` is not this lane's file: a new thing that takes ESC first goes in both.

## Proof
- `npm run checks -- --only check-cyclical-storms`: the ride from end to end; also check-starfield-storms, check-starfield-weather-time.
- `node Temp/weather/run.cjs Temp/weather/drive-storms.cjs` (and with `--rocky`): the real browser, ESC past the windows. The place
  is chosen by `Temp/weather/place.cjs` with the sky's own code, so it is the same storm every run.

## Known limits
- Near a rocky world's ground a press takes hold of the land (TERRAIN) and is never a click: a ring there can't be clicked, its
  name can, and a press still opens EDIT as it always did.
- Over a gas world at TIME 3 BACKWARDS, a storm near a pole can slip out of reach for a few seconds (the low view may not look
  that far round, `PITCH_MOST_CLOSE`): the ride climbs, waits for the planet to bring it round, and comes down again.

## Merging `lane/planets` (tried 2026-12-22 at 66a44300, thrown away)
One conflict, in `cyclical/dive.ts`'s imports: take PLANETS's three lines and add
`import { stormMarks, stormRingAt } from '../starfieldplus/storms';`. `sim.ts` merges by itself. With that, check-cyclical-storms
(64), check-starfield-storms (54) and check-starfield-weather-time (23) all pass; the ride comes to the same 1.06 drawn radii.
