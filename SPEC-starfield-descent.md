# SPEC: STARFIELD DESCENT (R1204-02)

Interview: coordinator-1204 with Luke, 2026-12-04, four rounds. Folds in R1201-40's close-zoom part (held) and R1202-08
(planets' night sides). Background material: the scout report `I:\DEBASER\sessions\handovers\starfield-descent-scout.md`
and the STARFIELD lane's corrections
(`...\side-session-notes\local_83ffacf4-d0e5-4ea5-85f8-10f25b0fe103\starfield-descent-lane-notes.md`).

## Luke's words (2026-12-04, "Website ideas on Thursday"; "planetary annhialation titans*" typed as a correction)
"We can take inspiration from planters ammhialstiom titans and the successor which is being openly worked on. We want to
take inspiration on the way systems are set up and lay down the fundamental groundwork into our code to achieve the same
affects when it comes to planetary interaction and orbits to some degree while maintaining a balance with the universe
simulator 2 style and chrome experiment style also. We need.to conduct a long interview on the way that zooming down to a
planets surface should work with LODS and be done in such a way that doesn't interfere with the current aesthetic and feels
seamless on the way down to the surface, I had the idea that with this we could separate into queued visual layers. One for
orbits, from satellites to moons, etc on different layers and vectors, in the same visual folder, if that makes sense, all
subtle and queued not interfering with current aesthetic, then being able to zoom further onto a plant or a moon, you enter
it's atmosphere and can more easily detect things such as close orbital stations or also work on and interview me on
specific ways this system will interact with rings and gas giants or other anomalous systems. The atmosphere also shows
some intercontinental ballistic missiles or shooting stars or whatever else might show up there. Int eh demo include
intelligent life made stuff as a toggle for now which will be off by default. It will all result emergency from a similar
at some point but not for now. Past the atmosphere we are given the sky where we can see jets, misslles, weather, smoothly
going down to boats and mountains and cities along with monuments and holy sites and anomalies and all peering through the
weather with a unique way of forming like previously described in the style for star field we are going for. We stop
before reaching the ground currently."

## His answers, word for word (LUKE, 2026-12-04)
| Question | Answer |
|---|---|
| What should the first piece you can see contain? | "Groundwork only" |
| Zooming past today's closest view into its air, what should it look like? | "Gradual, dithered (Recommended)" |
| How do you go down into a planet? | "Keep scrolling (Recommended)" |
| On a weak laptop (1366x768), how much can the descent cost? | "at most 4ms more per frame" |
| What should the hidden planet data cover? | "Data + odd systems and then a system editor." |
| How should the orbit layers show? | "Faint, visited only (Recommended)" |
| What moves in a planet's sky? | "Same + lightning" |
| Should a planet's weather be the same every visit? | "Weather needs to be emergent and understandable from the environment" |
| What should drive the weather? | "Combination of 1 and 3 similar to universe simulator 2" (1 = the planet's own conditions; 3 = a full weather sim now) |
| Where should the descent stop for now? | "Low, across the ground (Recommended)" |
| Rings, gas giants and odd bodies? | "All three their own way (Recommended)" |
| Where does the made-by-life toggle live? | "One MAN-MADE switch (Recommended)" |
| Where should the climate run, inside the 4 ms? | "Move all to a worker first" |
| Which odd systems should the groundwork hand-set? | "Five, more variety" |
| The system editor: this SPEC or its own? | "Its own SPEC later (Recommended)" |
| R1202-08 (night sides) vs the descent's city lights? | "Fold into DESCENT (Recommended)" |
Earlier, same day: drawing rule "Lights and trails only (Recommended)"; start "Scout first, then interview (Recommended)".

## What already exists (do not rebuild)
- STARFIELDPLUS is a CPU pixel-grid renderer (Uint32Array onto a 2D canvas), not three.js. Everything stays dithered cells
  in the site's inks.
- The wheel already goes in to SKYLINE (`zoomLeast`, sim.ts ~668: 1.1 planet radii, the horizon across the screen); the
  followed planet has its own near projection (sim.ts ~744). The descent continues below SKYLINE on that path.
- ATMOSPHERES are live (closeup.ts ~221): the thin air rim, thicker on giants. The descent's air takes this over.
- R1201-40 push 4 (zoomfx.ts): the spring camera (`visit.zoom` target, `visit.shown` drawn), LOD ripples (`rungs`,
  `rungOf`, `rippleDraw`), far-stage ripple, EYE ADJUSTING. Descent decisions read `visit.zoom`; new layers are new rungs.

## The pushes, in order (nothing visible before push 3)
1. **Groundwork data** (his "Groundwork only"; "Data + odd systems"). Every body gets: kind (rocky, gas giant, moon,
   metal, anomaly), parent, visual layer, air thickness, rings, spin, distance from its star, all from a new seed stream
   (as makeHoles uses UNIVERSE_SEED + 7). Shaped so a system editor and the simulator game can feed it later. **Five
   hand-set odd systems** placed among the 320 where a visit can find them: a ringed gas giant with many moons, a metal
   planet, an anomaly system, a twin-star system, a planet with a moon big enough to be a planet. Nothing on screen
   changes: every pinned Temp/check-starfieldplus*.cjs print stays dot for dot.
   **Built 2026-12-04 (STARFIELD lane):** `app/lib/backdrops/starfieldplus/bodies.ts` (`makeBodies`, seed UNIVERSE_SEED + 11),
   proved by `Temp/check-starfieldplus-descent.cjs` (red first; print pinned). Kinds: banded worlds (radius over 0.36) are
   gas, the small ones rocky (6% metal), moons keep one face to their planet; size, ring, air and axis as the sky draws them.
   The five: system 0's fourth planet the ringed giant (its 3 moons plus 6 data-only ones), system 7's second planet the bare
   metal world, system 14's second planet the anomaly (pattern 0-7), system 29 the twin star (second sun 0.55 of the mass,
   1.15 sun-widths apart, well inside the first planet), system 3's third planet the double planet (its moon 0.6 its size,
   with air). All among the first 220, far apart. Nothing reads it yet.
2. **STARFIELDPLUS into a background worker** (his "Move all to a worker first"): the simulation and drawing move off the
   page's main thread (OffscreenCanvas), before any climate or descent drawing, on the existing FLUID worker path
   (PERF 1b: `app/lib/backdrops/backdrop.worker.ts`, `threads.ts`, `app/BackdropThreads.tsx`, CanvasBackdrop's thread
   path); PHOTO gets its picture from the worker (`photo.ts` is shared with ANDROID's R1202-13: tell the coordinator before
   touching it); MUSIC's loudness is sent from the page; the still frame stays on the page as today (STARFIELD lane's
   correction, coordinator's OK 2026-12-04). The settings, AFTERGLOW, input, resize and
   the account copy keep working; the pins stay dot for dot. Measure the main thread before and after on one machine.
3. **Orbit layers** ("Faint, visited only"): each layer (moons, satellites, stations) its own set of faint dotted rings at
   about 10-20% brightness, only on the system being visited, fading in by on-screen size as orbits do today. Satellites
   and stations only with MAN-MADE on.
4. **Into the air** ("Keep scrolling", "Gradual, dithered"): the wheel keeps going past SKYLINE; the camera tilts to look
   across the planet on the way in; ESC or scrolling back climbs out. The air rim thickens into a haze band and the stars
   fade behind dithered sky bands in the planet's colours. No cut. Each layer is a rung, so it ripples in.
5. **Climate and weather** ("Combination of 1 and 3 similar to universe simulator 2"; "emergent and understandable from
   the environment"): the planet's own conditions (air thickness, star distance, day and night sides, spin) drive a coarse
   climate grid per planet (heat, wind, moisture) in the worker. Full climate for the visited planet and its neighbours;
   others get the conditions rule alone. Clouds and storms drawn as dithered bands, so you can see why they are where they
   are. Weather is not random and not a fixed loop.
6. **The sky** ("Same + lightning"; "Lights and trails only"): dotted contrails and missile trails, moving glints, meteor
   streaks, lightning inside storms. Never the shape of a plane, missile or anything else: only its light and trail.
   Life-made ones only with MAN-MADE on.
7. **Low across the ground** ("Low, across the ground"): the descent stops at one fixed low height, looking across the land
   through the weather: hills and coasts as dithered shading from the planet's own map; the night side (R1202-08, folded
   in) with city lights and boat wakes as lights, with MAN-MADE on. Rings ("All three their own way"): a dotted particle
   disc you fly through. Gas giants: no ground, you stop in the cloud tops among moving bands. Anomalies: each its own
   dither pattern, a pattern never a picture. Monuments, holy sites, mountains and cities show only as light, shading or
   pattern: no silhouettes.
   **7b built (first 2026-12-06 and never landed; brought onto TURNS and OMEGA 2026-12-19, GAS GIANTS):** `giants.ts`, OMEGA's
   galaxies only (STARFIELDPLUS is frozen). At the bottom of the descent a gas giant shows its cloud tops (belts, jets, oval
   storms), the odd world its own pattern (one of eight), a ringed giant its ring across the sky. All of it lies on the world's
   true axis and turning, so a drag slides over it; time slows from SKYLINE down (to 1%), or the clouds would race. Rolled down
   to with no hand on the view, the orbit of a ringed giant goes round to where its ring stands in the sky ahead by day; about
   one in four cannot be, the way they lie to their sun. Proof: `Temp/check-omega-gas-giants.cjs`, `Temp/gasgiants/`.

## Settings
- **MAN-MADE**: one row in STARFIELDPLUS settings, off by default, saved with the other knobs (def.ts -> store.ts -> the
  account copy; both the mock and Supabase paths). It turns every life-made thing on or off together.
- New knobs are gated at 0 / off at first, as STAGES.on was, so a gated-off build leaves every pin as it is.

## Budget
- At most **4 ms more a frame** than today at 1366x768 (his number). Measure today's frame on that size at the start of
  push 3 and hold every later push to it, on one machine, labelled (SERVER or PC). A screen-filling planet is every cell, so
  close-in drawing can't rely on "skip tiny things"; a body over a quarter of the screen already ripples by its seam alone.
- **Taken 2026-12-04, 14:07-14:09Z, ALONE on SERVER (i5-8500 x6, node 24; heavy-step --alone, nothing in the second lane),
  live code bef9a742**: a step and a picture of the engine (what the background thread runs each frame) at 456x256 dots
  (1366x768 at the default 3 px grid), median of 3 rounds of 600 frames: OPEN SKY 5.30 ms (95% within 7.53), RUSH 6.45
  (8.10), A SYSTEM VISITED (NEAREST) 3.05 (4.06), A PLANET AT SKYLINE (FOLLOW, zoomed in) 5.39 (7.35). Ceilings for every
  later push, the same measure on SERVER: 9.30 / 10.45 / 7.05 / 9.39 ms.

## Rules that hold
- Art: "Lights and trails only". Planets, weather, terrain and climate are simulation (art.md: "A simulated background isn't
  artwork"). No shapes of planes, boats, buildings, skylines, monuments or holy sites.
- Precision: the per-frame scratch is Float32; anything at ground scale runs in a planet-local frame.
- No new package without Luke's quoted OK (the scout found none needed: hand-rolled in the pixel engine).
- Desktop first; at 390 wide only don't break it.

## SKY SOUND (R1205-18, its own push after 7a; CYCLICAL OMEGA only)
OMEGA ONLY (Luke, 2026-12-06, through coordinator-1206: STARFIELDPLUS is frozen as tag `starfieldplus-1`; "the new version of
starfieldplus 2 will actually just be the new cyclical omega combination"). STARFIELDPLUS has no SKY SOUND knob and its
galaxies hear nothing; an OMEGA galaxy made with `features: { skySound: true }` hears, and OMEGA's def (`cyclical/def.ts`,
CYCLICAL's) carries the knob.
LUKE, 2026-12-05: "Build it, off by default (Recommended)". Card: "wind and storm sound from the climate, off by default,
own knob". Scout: `I:\DEBASER\sessions\scouts\R1205-18.md` (accepted by coordinator-1206, 2026-12-06). Four questions went
to Luke on 2026-12-06 through the coordinator; until he answers, the build takes the recommended answers (coordinator's
word), and his words go here when they come. Where each answer lives (one line each, except 3B):
1. The knob: a 0-100 volume, 0 = off, starting at 0 (Recommended). His answer: (not yet). Lives in: OMEGA's knob line in
   `cyclical/def.ts` (B, an on/off switch, is that line as a switch).
2. The sounds: wind, storm rumble and thunder after each flash (Recommended). His answer: (not yet). Lives in: `HEARD` in
   `starfieldplus/skysound.ts` ('all'; B 'no-thunder', C 'wind').
3. Where: only down in the air, fading in from SKYLINE (Recommended). His answer: (not yet). Lives in: how the sky hears
   (`sky.ts`, `near`). B, "faintly from orbit too", is not one line: the followed planet's weather would have to be read
   from orbit, where the sky over its horizon isn't drawn (a small addition when he chooses it).
4. With music playing: the sky sound dips under it (Recommended). His answer: (not yet). Lives in: `UNDER_MUSIC` in
   `app/components/backdrops/SkySound.tsx` (0.35; B 1).

What is heard: down in a planet's air only, a soft wind that follows the wind at your spot on that planet's own weather
grid (the same spot the contrails drift by); in a storm a low rumble under it; a thunder roll a moment after each lightning
flash the sky draws (the same flashes, counted as they light). Silent in space, on an airless world, with weather off, and
in calm air. Nothing starts before a press of something on the page (the site's rule: the shared sound engine, woken by a
press; no sound engine and no node is made before a press and a fresh reading, so every other background costs nothing),
and every sound node is stopped at 0, out of the air, with the tab hidden, or with no fresh reading for 1.5 s.
- How it travels: the sky's thread writes a per-state reading as it draws the sky (`StarState.hear`), and the engine's
  meters carry it to the page every half second, only for a galaxy with `features.skySound` and while the knob is up (WIND
  HERE, STORM HERE, FLASHES, LAST FLASH NEAR; OMEGA's dive passes its galaxy's meters through), as CYCLICAL's
  readout reads its meters. No new message between the page and the thread: `engine.ts`, the worker and `CanvasBackdrop`
  are untouched. The page side is `app/lib/backdrops/starfieldplus/skysound.ts` (plain Web Audio: one looping noise,
  three filters, gains that ramp) on `app/lib/audio/shared-audio.ts`, mounted by `app/components/backdrops/SkySound.tsx`.
- Proof: `check-starfieldplus-descent` (without `features.skySound` nothing is heard and no readings even with a knob up;
  the reading is zero above SKYLINE, with weather off and with the knob at 0 adds no meters; wind follows the grid; the
  flashes counted are the flashes drawn), each proved red first; STARFIELDPLUS's pins dot for dot. The drive
  (`drive-starfieldplus` 4j): STARFIELDPLUS costs nothing (no readings, the page part off with no node, no sound engine before
  a press). On OMEGA once CYCLICAL's hookup lands, a local drive reads the synth's own output level: silent at 0, silent
  before a press, sound in a storm, silent within 1 s of leaving the air, nodes stopped when the tab is hidden. No check can
  judge how it sounds: Luke's ears.

## Later, not in this SPEC
- **The system editor**: its own interview and SPEC once push 1 is live ("Its own SPEC later").
- **The simulator game** (R1204-03, backlog): Luke's separate emergent simulator on SERVER, "dont worry about it for now".
  The data in push 1 is shaped so it can feed planets one day.

## Proof for every push
- Every Temp/check-starfieldplus*.cjs print unchanged with the new things gated off.
- A new Temp/check-starfieldplus-descent.cjs, proved red first, for what the push adds (push 1: the data and the five
  systems are there and stable from the seed; push 2: the worker draws the same dots; later: layers appear at the right
  zoom, MAN-MADE off hides all life-made things).
- Frame cost measured against the 4 ms, labelled by machine. A local browser drive for each visible push.
