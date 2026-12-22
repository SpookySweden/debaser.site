# Lane: storms (`claude/storms-land`, 2026-12-22; made on `cloud/storms`)

Storms you can ring, name and ride into (R1205-20), and weather that goes at TIME's pace and unwinds with BACKWARDS (R1205-19).
Everything is in `storms.ts`, `climate.ts` and `StormTags.tsx`; below is the wiring in the shared files, put back after
`sim.ts` was split. All of it is behind `features.omega`: STARFIELDPLUS is frozen, and check-starfield-storms.cjs pins its pictures.

## What makes a storm (honestly)
Nothing is rolled but the name. The planet's weather is a 16 x 32 grid stepped ten times a second (`climate.ts` stepClimate).
- **Starts:** warm air rises and pulls the wind in; where winds meet over wet, warm air, the air is pushed up; pushed hard enough,
  that is storm. Still the winds, or dry the air, and there is none at the next step (check-starfield-storms holds both).
- **Where:** on cooler worlds on the sunny side, over ground up to twice as warm as the planet's middling; round a hot sun on the
  night side, where the winds from the day side meet (39 worlds measured).
- **EYE worlds** (one face to their sun): over the living ring at the twilight, where their storm cloud is drawn.
- **Moves:** it keeps its place under the sun (about 0.02 radians a second against it) while the ground turns beneath (0.14), so
  over the land it goes at the planet's day. It is not blown along by the wind.
- **Grows and shrinks:** its ring follows how much ground its strong cells cover, and its lightning its strength.
- **Ends:** when the winds stop meeting there (the day moves on over sea and dry land, the season shifts the sun), or two
  run together. It fades from the ring in 1.5 seconds (4 if you were in it).
- **Lives:** from a few seconds round a hot sun to over four minutes on cool gas worlds.
- **Momentum:** some. With no place left warmer than another, the winds run on and half the storm is gone in about 4 seconds.

**Not there yet (written down, not mended: each changes the weather STARFIELDPLUS is frozen with, so it needs an OMEGA-only law):**
- A storm does not turn: no eye, no spiral, though the planet's spin does bend its winds.
- It hardly feeds itself: rain warms the air a little, but the grid is pulled back to the sun's heat within about a second
  (`HOLD`), so a storm dies nearly as soon as its cause does. That is the one to change for "momentum felt for some time".
- It leaves nothing behind (no wet or cooled ground, no broken cloud).
- **Inside one, it does not look like a storm:** lightning is all round you, but the sky is no darker and the cloud no thicker than
  elsewhere (see `storms/*-2-riding.png`). On a world with ground it can be nearly clear blue. How it should look is Luke's choice.

## The wiring
| File (`app/lib/backdrops/starfieldplus/`) | What stands there |
|---|---|
| `state.ts` | `StarState.storms`; `airClock` (lightning, thunder, meteors, trails, the clouds' own drift, a gas world's storms from low down: OMEGA's go with TIME and BACKWARDS, and are held with SANDBOX's clock by `heldAir`, at `airRate`: as slow by the ground as from orbit); `skyNow` (what a ride reads) |
| `new-stars.ts` | `storms: makeStorms()`, `heldAir` |
| `step.ts` `stepStars` | `heldClock` at TIME's pace, or SANDBOX's slow one (so `cyclical/dive.ts` `paceGalaxy` no longer holds it itself, and sets `airRate`); `heldAir` beside it; `stepStorms` right after `stepWeather` |
| `keys.ts` `actOn` | `stormAct`, before TERRAIN's keys, or ESC climbs as well |
| `step-visit.ts` `visitStep` | `rideOrbit`, after the idle turn, before `visit.arrive` |
| `step-ground.ts` `terrainStep` | `rideGround`, before `keepOver` and `cameraStep` |
| `hands-picks.ts` `clickSky` | `stormUnder`, right after the pick: a click in a ring rides it |
| `draw-open.ts` | `solids` handed on (where the windows are) |
| `draw-bodies.ts` | `stormRings` right after the planet is drawn; `stormAir` and `airClock` at `skyLights` and `skyHear`; `airClock` for `low` (`giants.ts`) and for `terrainDraw` |
| `terrain/globe.ts` | the clouds' `drift` by `airClock` |

- `cyclical/dive.ts`: `OmegaState.stormsNamed`; `marks:` goes through `stormMarks(...)`; in `press:`, `toStorm` (a plain press on a
  ring is not for the EDIT card). `marks.ts`: `Marks.storms`. `settings-sheet.ts`: FOLLOW's help. `Backdrops.tsx`: `<StormTags />`.
  `tokens.css`: `--z-index-sky-name`, under every menu, window, the corner's words, SANDBOX's strip and the EDIT card.
- `CanvasBackdrop.tsx`: the wheel over a name goes through the sky's own roller. `globals.css`: `.storm-tag`.

## Time stopped, and slow
SANDBOX's PAUSE, at every speed of your own clock, stops a storm: where it is, its cloud, its lightning (a flash caught half way
stands), a gas world's ovals and belts. REAL TIME and 1 MINUTE/S slow all of that. Before 2026-12-22 the weather stood and the
lightning, the clouds' drift and the ovals went on. Still going when paused, as everywhere in the sky: your own flight (a ride
finishes coming down, a view beside a world turns), the stars' twinkle, water's ripples, the northern lights, and a ring or a name
that was just coming in or going, for a second or two.

## Words
Names are 20 px on the ruler's dark strip, `ESC OR DRAG TO LEAVE` 16 px under the ridden one's. `storms.ts` keeps their room
(`LETTER`, `LINE`, `HINT_*`): a change of size in `StormTags.tsx` goes there too; drive-storms.cjs measures the two against each
other. No name lies over a window or another name, or is cut by the screen's edge.

## ESC
`StormTags.tsx` hears the key on `window`, on its way down, before any docked window (`DockWindow.tsx` listens on `document`). While
the sky says a ride has the view (`StormTag.held`) it sends `storm:` (let go, nothing else) and stops the key there. In SANDBOX too: the first ESC lets go, the next leaves SANDBOX. It gives way to
what `DockWindow.tsx` gives way to (a dialogue, an open list, a field with words in it). That list is a copy (`OVER_ALL`,
`OWN_ESCAPE`), because `DockWindow.tsx` is not this lane's file: a new thing that takes ESC first goes in both.

## Proof
- `npm run checks -- --names check-cyclical-storms.cjs,check-starfield-storms.cjs,check-starfield-weather-time.cjs`.
- `node Temp/weather/prove-lines.cjs`: each wired line and each new claim broken in a copy, and seen red.
- `node Temp/weather/run.cjs Temp/weather/drive-storms.cjs` (and with `--rocky`): the real browser. The place is chosen by
  `Temp/weather/place.cjs` with the sky's own code, so it is the same storm every run. Pictures: `docs/lanes/storms/`.
- `node Temp/weather/time.cjs <old> <new> <old again>`: the cost, in turns. On the cloud machine (4 cores, not Luke's laptop), a
  picture at his 600 x 323, new less old, with old less old beside it (ms):
  | | new - old | old - old |
  |---|---|---|
  | gas world, followed, up to 3 names | -0.05 | 0.14 |
  | gas world, riding | 0.27 | 0.08 |
  | rocky world, followed | 0.02 | 0.09 |
  | rocky world, riding | 0.25 | 0.14 |

  **BACKWARDS is dearer** (weather gone by is worked out again): a step 0.35 to 0.44 ms more on average, and one step in twenty
  0.7 more. Only while BACKWARDS is on; doing less a frame made the weather stand still for over a second, so it stays.

## The one view to time
Galaxy 1, sun 0, planet 1 (the gas world), STORM VOREL ridden, TIME 1 forward, 600 x 323: `time.cjs <main> <this branch> <main again>
400 gas`, its `riding` line. It draws the most the storms add (the air's sky, rings, names). Not judged here: this machine is no
measure of his laptop.

## Landing (2026-12-22), what was run
On this branch with `main` of 75e85d0f in it:
- The browser drive on Windows (gas world) and on Linux (gas and rocky): all held. It now presses PAUSE while riding, ESC in
  SANDBOX, opens a real window over the planet, and lays a name on SANDBOX's strip and the corner's words.
- `same-sky.cjs` against `main`: 27 scenes, 1,576 pictures, all the same (no scene of it stays on a planet long enough for a storm).
- Typecheck, lint, tokens, build: green. `prove-lines.cjs`: each line broken is seen red.
- `checks:changed`: 160 picked, 151 green at the first go. `check-specimen` was this branch's (the names' new layer was not on the
  list) and is mended. `check-cyclical-dive` (with its limits off) and `check-cyclical-prefetch` are green run again.
- **Red on plain `main` too, on the same machine:** `check-floating-player`, `check-starfieldplus-descent` (one old print; with it
  put right the other 15,702 claims are green on both), and the time limits of `check-starfieldplus-dots` and `-grand`.
- **Not judged here:** speed. `check-starfieldplus.cjs` is green with its time limits off (`SFP_TIMING=0`), red with them on this machine.
  `check-build-trace` is green on the fresh build.

## Known limits
- At the pole of a gas world low down, the clouds draw as spokes round one point: the weather's grid meets itself there, as on `main`.
- Near a rocky world's ground a press takes hold of the land (TERRAIN) and is never a click: a ring there can't be clicked, its
  name can, and a press still opens EDIT as it always did. With an EDIT card open the first ESC shuts the card, the next leaves.
- Over a gas world at TIME 3 BACKWARDS, a storm near a pole can slip out of reach for a few seconds (the low view may not look
  that far round, `PITCH_MOST_CLOSE`): the ride climbs, waits for the planet to bring it round, and comes down again.
- BACKWARDS pressed within the first seconds at a planet: the weather may hold still for a moment while its earlier states are worked out.
- The room kept for names is in plain screen pixels: with the site's `--scale-type` other than 1 (it is 1 in every theme) they would need it too.
- The corner's words, SANDBOX's strip and the EDIT card are not windows to the sky, so a name can come to lie partly under one.
- With reduced motion the sky is one still picture: no storm is watched, ringed or named.
- check-starfieldplus-descent.cjs is red on plain `main` too ("the groundwork's print is pinned"): not this lane's.
