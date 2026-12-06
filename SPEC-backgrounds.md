# SPEC: MORE BACKGROUNDS, AND AN EXPERIMENTAL SETTINGS WINDOW (Luke, 2026-11-15/16)

Luke, after the AQUARIUM settings window went live (`SPEC-aquarium-settings.md`): "make it so that the fish can get bigger and
put more experimental effort into the sliders and the ui doing more research into google experiments website with their fluid
and physics projects that have the physics and simulation features, put this same effort into adding a few more of these kind
of themes for the background, add 2 more for now."

## Luke's answers (2026-11-16)
- **Backgrounds:** he ticked all four offered: FLUID, SAND, STARFIELD, MYSTIFY. He asked for two "for now", so they come in that
  order: SAND and FLUID first (the two physics ones), then STARFIELD and MYSTIFY (the two Windows 98 screensavers, small).
- **Art rule:** code-drawn abstract simulations are fine: "i like the idea but allow yourself liberty for the sake of quality
  and style". Recorded in `.claude/rules/core.md`, Asset Rules.
- **Fish size:** up to 12x. Done ahead of this SPEC (`FISH_ROOM` in `app/lib/aquarium/sim.ts`: the sea holds fewer fish the
  bigger they are; GIANT MODE is 16x, two fish).
- **No test row on live:** he will try account saving himself.

## What Luke sees
1. **PREFERENCES > BACKGROUND** lists AQUARIUM, SAND, FLUID, STARFIELD, MYSTIFY and TILE, each with `[ SETTINGS ]` beside it
   (TILE has none). AQUARIUM stays the default.
2. **The key on the sea** (wide screens) is named for whichever background is on and opens its window.
3. **Each background has its own settings window**, built like the AQUARIUM one (floats, no dimming, `[ 50% ]`, tabs, RESET,
   PARTY, looks along the foot), saved to the account in the same row (`user_aquarium.settings`, under a key per background;
   no database change: the row is capped at 4 KB and all five fit in about half of it).
   Since 2026-11-17 (SETTINGSUI, Luke: "more readable ... ideally i dont want any scrolling to be necessary to see all the
   settings") the window has no tabs: every knob is on one sheet, each old tab a titled section and the looks a LOOKS section,
   in two or three columns, one aligned line per knob (name, control, value, `~ ? =`), `[ THEME ]` at its head. It opens as
   big as its sheet, which fits a 1366 x 768 screen whole (`app/lib/backdrops/sheet.ts`, `scripts/drive-settings-sheet.cjs`).
   Since 2026-12-01 (card R1201-10; Luke, to "SETTINGS windows on a 1366x768 laptop: STARFIELDPLUS is the one window that
   still doesn't fit once THEME and the live meters move up beside [ 50% ]. How should it fit?": "Numbers on title line
   (Recommended)", put to him as "The meters show as numbers only on the title line, and THEME sits on top of the first
   column. Nothing is removed.") the head is on each window's title line on a computer: `[ THEME ]`, the theme's name and the
   live meters with their graphs, beside `[ 50% ]` (that `[ THEME ]` goes on the title line too was the coordinator's
   reading, reversible). STARFIELDPLUS's five meters are numbers only there, with `[ THEME ]` atop its first column. Every
   window is three columns wide, since only a three-column title line holds the head beside a long theme name (FLUID,
   STARFIELD and MYSTIFY were two). The guest strip stays two rows. Every window now fits a guest's 1366 x 768 whole; on a
   phone the head stays over the sheet.
4. **The windows get stranger controls** than plain sliders (below), the AQUARIUM's included.

## The new controls (all backgrounds)
Researched from Tweakpane, lil-gui, dat.GUI and the Google Experiments panels (sources at the end). Each is plain HTML and pointer
events in the site's look, works from the keyboard, and has its value written out.
- **XY PAD:** two knobs on one square, dragged with one finger. AQUARIUM: CURRENT x GRAVITY. SAND: WIND x GRAVITY. FLUID: WIND
  (both ways). STARFIELD: where the stars come from. Arrow keys move it; a double-click centres it.
- **BOUNCE:** a key on every pad. Let go with a flick and the puck keeps going, bouncing off the pad's walls, so the two knobs
  change by themselves until you catch it. The physics is in the control.
- **BAND:** one strip with two handles for a from-to pair. AQUARIUM's HIGHEST and LOWEST become one DEPTH band.
- **SWAY (`~`):** a key beside every slider. On, the value sways slowly between two marks you can drag, by itself. The saved
  setting is the pair of marks and the switch, not the moving value.
- **DIE:** a key beside every knob: that one knob somewhere at random.
- **LOCK:** a key beside every knob: PARTY and the looks leave it alone.
- **MORPH:** a slider at the foot between any two looks: every knob slides from one look's value to the other's (switches flip
  at the middle).
- **GHOST POINTER:** `[ RECORD ]` takes ten seconds of your pointer and loops it, so the fish (or the ink, or the sand) keep
  being chased while your hand is elsewhere. `[ STOP ]` ends it. Never saved.
- **METER:** a small live strip under a few knobs showing what the sea is really doing (fish in view, grains, ink left,
  frames a second), drawn as 1-pixel columns.
Sway, bounce, morph and the ghost pointer stop under reduced motion.

## SAND
A falling-sand toy behind the site (after SandSpiel and the Noita write-up): a grid of grains, each a few pixels, stepped bottom
to top. Canvas 2D, an `ImageData` the size of the grid, scaled up with `image-rendering: pixelated`.
- **Grains:** SAND, WATER, STONE, PLANT, FIRE, SMOKE, OIL, and EMPTY to rub out. Sand piles and slides; water levels; fire
  climbs plant and oil and leaves smoke; water puts fire out; oil floats on water; plant grows slowly where water touches it.
- **The page is part of it:** the site window is solid. Grains land on its top edge, pile up, and pour down the sides. Docked
  windows too (switchable). This is the thing the other toys can't do.
- **Pouring:** hold the pointer down on the bare sea to pour the chosen grain; RAIN pours from the top by itself so the
  background is alive untouched; DRAIN opens the floor so it never fills.
- **Knobs:** GRAIN (which), BRUSH size, POUR rate, GRAIN SIZE (2-8 px), GRAVITY x WIND (pad), RAIN (what, how much, where),
  DRAIN, WINDOWS ARE SOLID, WATER RUNS (how runny), FIRE SPREADS, FIRE LASTS, PLANT GROWS, EVAPORATE, COLOURS (the site's dyes /
  desert / neon / mono), SPECKLE (how much each grain differs), TIME; keys: `[ SHAKE ]` (jumbles it), `[ CLEAR ]`,
  `[ FLOOD ]`, `[ BURN ]`. Looks: DUNES, RAINSTORM, FOREST FIRE, HOURGLASS.

## FLUID
Ink in water, stirred by the pointer (after Jos Stam's stable fluids and Pavel Dobryakov's WebGL Fluid Simulation, the best
known of the Chrome Experiments). Solved on the processor on a small grid (about 128 x 72 cells, a knob), not WebGL: it is
chunky on purpose, it needs no graphics card, it can't lose its context, and its maths can be run in a check. Drawn to a small
canvas, coloured through a palette in steps with an ordered dither, scaled up pixelated.
- **Stirring:** moving the pointer anywhere drags the water and trails ink; a click on the bare sea is a big splat; AUTO SPLATS
  keep it alive untouched.
- **Knobs:** THICKNESS (how soon the water stops), INK LASTS, SWIRL (the one that changes its character), SPLAT SIZE, PUSH,
  WIND (pad), BUOYANCY (ink rises or sinks), GRID (cell size), COLOURS (dyes / fire / sea / mono / rainbow), COLOUR STEPS,
  DITHER, AUTO SPLATS, POINTER (stir / ignore), WALLS (the site window is solid, as in SAND), KALEIDOSCOPE (2, 4 or 8 mirrored
  wedges), TIME; keys: `[ SPLAT ]` (a random burst, as Dobryakov's has), `[ CALM ]` (stills the water), `[ CLEAR ]`.
  Looks: INK, SMOKE, LAVA, OIL SLICK.

## STARFIELD and MYSTIFY
The two Windows 98 screensavers, rebuilt as code (dots and lines; nothing of Microsoft's is copied).
- **STARFIELD:** stars rush out of a point. Knobs: STARS, SPEED, WARP (streak length), SIZE, SPREAD, COLOURS, TWINKLE, SPIN,
  REVERSE, STEER (the pointer moves the point they come from), a pad for the same; a click on the sea is two seconds of
  hyperspace (since 2026-11-28 a double click unless PRESS A STAR is OFF: "A star, pressed" below). Looks: 98, WARP, SNOW
  (slow, falling, sideways drift).
- **MYSTIFY:** shapes whose corners bounce round the screen, trailing echoes. Knobs: SHAPES, CORNERS, TRAILS, SPEED, LINE,
  COLOUR CYCLE, GRAVITY (corners fall and bounce), SPRINGS (corners pull on each other, so shapes wobble), POINTER (pull /
  push / ignore), WINDOWS ARE SOLID (corners bounce off the site window too), TIME. Looks: 98, JELLY, CAGE.

## How it works (for the builder)
- **Shared frame first.** Generalise what the aquarium has, without changing how it looks or saves:
  `app/lib/backdrops/knobs.ts` (the knob kinds, parse / clamp / party / morph, with the new kinds: `pad`, `band`, and `sway`,
  `lock` as per-knob state), `app/lib/backdrops/store.ts` (one store for every background's settings: browser copy per
  background, the one account row, the debounce and guards from `app/lib/aquarium/settings-slot.ts`), a generic
  `BackdropSettingsWindow` that draws any background's knobs, and `app/lib/ui/backdrop-slot.ts` listing all six. The aquarium's
  saved shape stays readable (its knobs are the row's top level today; new backgrounds nest under their own key).
- **Each background** is a pure simulation module (`app/lib/backdrops/<name>/sim.ts`: numbers in, numbers out, no browser, run by
  checks) and a small component that owns a canvas and one `requestAnimationFrame` loop, as `Aquarium.tsx` does. One background
  runs at a time.
- **CSS:** the sea rules keyed on `data-backdrop='aquarium'` become "any background but TILE"
  (`html[data-backdrop]:not([data-backdrop='tile'])`).
- **Obstacles:** the site window's and docked windows' boxes are read with `getBoundingClientRect` a few times a second (never
  per frame) and handed to the simulation as solid rectangles.
- **Calm by default:** the loop stops in a hidden tab, and while the site window fills the screen (nothing to see: this also
  spares the aquarium). Reduced motion: one still frame (a settled pile, a few resting swirls of ink, still stars, still shapes)
  and no loop. Steps are whole frames at 15, 30 or 60 a second (a knob; 30 by default for SAND and FLUID).
- **Flashing:** fire, disco and rainbow are held in code to under three changes a second and small changes of brightness
  (WCAG 2.3.1), whatever the sliders say.
- **Colours** come from the dyes in the token files, read from the page's CSS variables at run time; a canvas pixel is data, but
  no colour value is typed into a component (`npm run tokens`).
- **Art rule:** dots, grains, lines and fields of colour that a simulation produces are not artwork (core.md, 2026-11-16). Nothing
  here depicts a thing; if a background ever wants a picture, that is Luke's drawing or a named exception.

## Order of work (each step goes live by itself)
1. The shared frame, with the aquarium moved onto it and nothing visibly changed; then the new controls, on the aquarium.
2. SAND.
3. FLUID.
4. STARFIELD and MYSTIFY.

## Proof
- A check per background (`Temp/check-backdrop-<name>.cjs`) on its pure simulation: sand grains are neither made nor lost
  without a source or drain, sand rests on a solid box, water levels; the fluid stays finite, ink fades at the rate set, a still
  fluid stays still, a push moves ink the way it was pushed; stars and corners stay in bounds; every knob, look and party in
  range; old saves read back. Each proved to fail first. `Temp/check-aquarium.cjs` keeps passing through step 1.
- A local browser drive per step on the mock server (the pattern is `Temp/browse/drive-aquarium.cjs`), including frame time
  with each background running behind `/forum`.
- The house loop (verify, checks:changed, capture + audit, commit, push, deploy-status, `npm run read`). While League is being
  played on the desktop: the priority watcher on, heavy steps at low priority.

## As built (2026-11-16)
Where the build differs from the plan above, and what a later session should know:
- **Where the code is:** the frame is `app/lib/backdrops/` (`knobs.ts` the machinery, `store.ts` the one store, `runtime.ts` what
  moves by itself, `engine.ts` what a simulated background is, `registry.ts` the list); each background is
  `app/lib/backdrops/<name>/` (`sim.ts` the rules, `def.ts` the knobs); `app/components/backdrops/CanvasBackdrop.tsx` runs any
  engine and `Backdrops.tsx` mounts them; the window is `app/components/BackdropSettingsWindow.tsx` with its controls in
  `backdrops/BackdropControls.tsx`. A new background: an engine and a def, a line each in the registry, `Backdrops.tsx` and
  `BACKDROPS` (`app/lib/ui/backdrop-slot.ts`).
- **Checks:** `Temp/check-backdrops.cjs` (the frame), `check-backdrop-sand.cjs`, `check-backdrop-fluid.cjs`,
  `check-backdrop-savers.cjs` (STARFIELD and MYSTIFY), `check-aquarium.cjs`. Each was shown to fail on deliberate breaks.
- **Roll and lock** are on sliders, choices, the pad and the band. A plain switch has neither: it is one press either way.
- **BOUNCE and the GHOST POINTER are not saved**; SWAY's two marks and the locks are (beside the values, as `_sway` and `_locks`).
- **MORPH** goes from the settings as they are when the slider is first moved to the look named beside it (a key cycles which).
- **SAND** gained SIFT (a heap resting on a window slowly sifts away through it, so heaps are always being fed, never just
  sitting) and its rain comes in under whatever covers the top of the screen. The bars along the top and bottom are solid too.
- **FLUID** is solved on the processor at about 190 x 108 squares, with over-relaxation in the pressure step; splats that come
  by themselves land where they can be seen (not under the site window); clean still water is not worked out at all.
- **STARFIELD** fans its far stars wide on purpose: the middle of the screen is under the site window, so a sky that only spread
  as stars arrived would show almost none. FALL and WIND were added for the SNOW look.
- **MYSTIFY** has TRAIL GAP (how far apart the echoes are) beside TRAILS.
- **The key on the background** is named for the background that is on and opens its window.
- **All four simulated backgrounds went in**, not two: Luke ticked all four.

## A star, pressed (STARFIELD, 2026-11-28)
Luke (to the coordinator): "new task, in the starfield bakcround theme make it so that clicking on individual stars interacts
with them in a few different ways that are selectable in the settings, physics inspired some options including laser beams,
nudges, drag/throw, all with creative and interesting but still subtle graphics generated".
Luke's answers (the coordinator's box, same day):
- "Which of the builder's own extra modes should be added?": "PULL,BURST,TIE"
- "which mode should be on for everyone until they change it in settings?": "NUDGE (Recommended)"
- "With a PRESS A STAR mode on, what should a press that misses every star do?": "Hyperspace on double press" (the option read:
  a single missed press does nothing; a quick double press on bare sky sets off the rush).

As built:
- **The knob:** A PRESS, in its own section PRESS A STAR: NUDGE (as it comes), LASER, THROW, PULL, BURST, TIE, OFF, with the
  line PRESS EMPTY SKY TWICE: HYPERSPACE under the keys. Saved like the other knobs. The looks, MORPH and PARTY leave it as the
  reader has it; RESET puts NUDGE back.
- **NUDGE:** the star is shoved away from the pointer and swings back on a damped spring; its neighbours stir; a faint dotted
  ring. **LASER:** a pulse one dot wide from the nearer side of the screen (a line and a fade, nothing drawn at its source); the
  star glows toward white, recoils, throws a few single-dot sparks, cools. **THROW:** hold, drag, let go; it leaves at the
  hand's speed, then WIND and FALL bend it, SPEED carries it, WARP streaks it, until it slows and is a star again; thrown off
  the screen, a new star arrives far off. **PULL:** the star is heavy for two seconds; stars within 180 pixels bend towards it
  as two dotted rings close in, then spring back. **BURST:** eight faint dots that slow and fade inside a second, together going
  the way the star went; a new star arrives far off. **TIE:** one star, then another: a dotted thread swings them on a damped
  spring for six seconds; the same star twice lets go.
- **Finding the star:** within 28 screen pixels of its dot or of the last tenth of a second of its way; never one under a window.
- **The empty sky, a mode on:** one press does nothing; two on empty sky within half a second and 30 pixels are hyperspace. A
  first press on a star does not count towards it, and a drag is not a press (so a throw never sets it off). So hyperspace takes
  a double press for everyone who has not chosen OFF.
- **Round a fullscreen room video** a double press already leaves fullscreen, so there one press on empty sky stays hyperspace
  (the builder's call, not put to Luke).
- **OFF** is the starfield exactly as it was: one press anywhere on the sky is hyperspace.
- **Presses** reach it as before (bare desk only, nothing taken from anything in front); while a press on the sky is held and a
  mode is on, text can't be selected. With the GHOST POINTER looping, a held star stays in the real hand.
- **Reduced motion:** a still frame, as before.
- Where it is: `app/lib/backdrops/starfield/touch.ts`; `Temp/check-starfield-play.cjs`, `scripts/drive-starfield-play.cjs`.

## STARFIELDPLUS, a universe (2026-11-29)
Luke (to the coordinator): "i need an overhaul of the interactions created in the starfield backround take direct inspiration
from universe sim 2, do this in five steps and have the prototype ready in an hour, keep the same style and vibe but instead of
things rushing past make it a universe with planets and systems that orbit, make it run extremely well and research similar
designs and techniques, there will still be a rush mode that now feels more dynamic like rushing through a cosmos. the other
interactions need to be massively reworked to be more fun powerful and meaningfully interactive, allow also the ability to orbit
systems and locate them everything you can reasonably consider."
Then, the same day: "make sure the new one is a separate starfield called starfieldplus". So the universe is a background of
its own, STARFIELDPLUS, listed under PREFERENCES > BACKGROUND straight after STARFIELD, with its own settings window and knobs.
STARFIELD stays exactly as it was (its rushing stars, its knobs, "A star, pressed" above, its checks).
("universe sim 2" read as Universe Sandbox 2: its ideas only, real orbits, gravity you can disturb, flying to and orbiting
bodies, time speed, collisions. Nothing of its look, names, interface, sounds or assets.) No interview, by his wish for speed.
Five steps, one push each: 1 the universe, 2 rush through a cosmos, 3 locate and orbit systems, 4 sandbox powers (STARFIELDPLUS's
own answer to pressing a star), 5 a measured speed and polish pass.

As built, step 1 (the universe):
- **What you see:** some 220 star systems (SYSTEMS, 20 to 320) packed through a thick cloud, never so close that two systems'
  orbits cross (where room is tight, a system keeps fewer planets). Each is a sun (a disc with a dithered glow, coloured by how
  hot it burns, red to blue) with one to seven planets on real orbits, moons round the bigger ones, rings on a few, and dotted
  orbit paths once a system is near enough. Planets are lit on the side facing their sun. The camera drifts slowly round a
  wandering loop through the cloud, so systems come near, open up and pass; faint far stars twinkle behind everything. The same
  universe on every visit (one seed); SYSTEMS shows the first so many of the same list. Still the site's pixel style: one dot
  is a cell of GRID, colours are the dyes (and the theme's inks with THEME on).
- **Knobs:** FLIGHT: DRIFT, LOOK AROUND (the gaze turns slowly as you drift), TIME (orbits and drift). UNIVERSE: SYSTEMS,
  PLANETS (the most a sun keeps), MOONS, ORBITS (how clearly paths are dotted; 0 hides them). SKY: FAR STARS, TWINKLE, GLOW.
  LOOK: SIZE, GRID, COLOURS (SKY as it comes, WHITE, DYES, WARM, RAINBOW). Looks: UNIVERSE, CROWDED, QUIET.
- **A press** on the bare desk is a warp jump: two seconds rushing along the way, the suns streaking.
- **How:** orbits on rails (Kepler's equation solved each step from the time: nothing drifts however long the page is open;
  years grow with orbit size to the power 1.5 and shrink with the sun's mass; planets hurry near their suns). A 3D camera with
  perspective; each body is a disc sized by its real radius at its distance, drawn far to near; orbits dotted only when a few
  cells across (level of detail). Measured in Node at 1920 x 1080: about 1.1 ms a step and picture on average on a quiet
  machine. In a real browser (dev build, SERVER): 60 frames a second in most runs, about 3.3 ms of the page's main thread a
  frame above TILE.
- Where it is: `app/lib/backdrops/starfieldplus/{universe,sim,def}.ts` (it borrows STARFIELD's line drawing by import, nothing
  else); `Temp/check-starfieldplus.cjs` (the maths, the engine, the cost), `scripts/drive-starfieldplus.cjs` (a real browser:
  draws, moves, frame cost, warp jump, the window, reduced motion, 390 wide).

As built, step 2 (rush through a cosmos):
- **MODE** in FLIGHT: DRIFT (the slow loop above) or RUSH. In RUSH the camera flies on along its heading through an endless
  cosmos: the systems repeat in every direction (the cloud tiled, so it never runs out), come out of the dark, swell, open their
  orbits and pass with parallax. Speed builds up and eases off, never jumps (RUSH SPEED); WARP is how long the streaks are when
  you go fast (0: none); REVERSE flies backwards, everything falling away; STEER turns the flight toward the pointer; LOOK
  AROUND turns the heading slowly; the flight wanders a little on its own, and the lens widens with speed.
- **SKY** gains DUST (specks close by that fly past and streak at speed) and NEBULAE (great faint dithered clouds of colour
  among the systems, drawn every other cell so a screenful costs a quarter of one). A look RUSH. A warp jump in RUSH is a burst
  of five times the speed.
- Measured in Node at 1920 x 1080: a full rush (dust, nebulae and streaks all up) about 4 ms a step and picture on average.

As built, step 3 (locate and orbit; Luke: "allow also the ability to orbit systems and locate them"):
- **FIND**, a fifth section of the settings window, has five keys: NEAREST (the nearest sun, ahead preferred over behind),
  NEXT (a tour: the nearest sun not yet seen on it, then round again), A BIG ONE (the nearest sun with six planets or more),
  FOLLOW (ride with each planet in turn, outward, then back to the sun) and WIDE (leave).
- The camera flies there, slow at both ends (1.6 to 4 seconds by the distance, on the clock, not TIME), turning to face the sun
  early in the flight, and stops a little above the system's plane, with the system in the biggest bare patch of desk (clear of
  the site window, the windows open on the desk and the bars; the whole screen when the site window is put away), sized to fit
  that patch; when a window moves, the view glides to the new bare patch. There it goes slowly round by
  itself (LOOK AROUND turns it faster or the other way). A drag on the bare desk turns it round and tips it up or down; the
  wheel over the desk comes nearer or goes farther (held between a fifth and six times the first distance); with nothing
  focused, the arrow keys turn it, + and - zoom, ESC is WIDE. A press on one of its planets follows it, on its sun goes back to
  the sun; a press on nothing does nothing there, so a drag can start.
- Out in the open a press on a sun flies to it; on the empty sky it is still a warp jump.
- WIDE in DRIFT flies back to the drift's loop over two seconds, no jump; in RUSH the flight goes on from where you were,
  building speed again. In RUSH a visit goes to the repeat of the system in front of you.
- A third strip in the window's head names where you are: FREE FLIGHT, or AT (the system's name), with ", PLANET n" when
  following one.
- A look POP (Luke, 2026-11-29, a screenshot of his own settings: "i like this preset so make it an option"): DRIFT 76, LOOK
  AROUND -40, TIME 1x, SYSTEMS 320, PLANETS 7, MOONS on, ORBITS 35, FAR STARS 360, TWINKLE 100, GLOW 100, SIZE 5, GRID 2px,
  COLOURS RAINBOW, and no DUST or NEBULAE (his were set before those came). Named POP, not VIVID: a five-letter name left it
  alone on a third line of LOOKS.
- **The starting look since R1201-34 (2026-12-02)** (Luke: "identify these preferances and default them for all users", "The
  look only", "Everyone once"; to "Everyone's starting starfield (what first-time visitors see): which POP?": "(A) Bigger dots
  (Recommended)"): STARFIELDPLUS comes as POP on a 3 px grid (GRID 3, so its dots are bigger and it draws fewer of them than
  POP's own GRID 2); AFTERGLOW stays 10. The POP look itself is unchanged (GRID 2). What it came as before is frozen
  (`STARFIELD_PLUS_OLD_DEFAULTS` in `def.ts`): it is the UNIVERSE look, and CROWDED, RUSH and QUIET are still built on it.
  Saved settings keep what they had (`store.ts`, `MOVED_DEFAULTS`): a copy leaves out the values that were the default when it
  was written, so a copy written since carries the stamp `_d: 2`, and a copy without it that holds knobs is filled out from the
  old defaults. With nothing saved for STARFIELDPLUS (or only locks), you get POP on GRID 3. **The limit:** somebody who chose
  exactly the old defaults saved nothing, so they move to POP too. On 2026-12-02 no account row held any STARFIELDPLUS numbers,
  so every signed-in account moves to the new start; only browser copies with a moved knob keep the old ground.

As built, step 4 (sandbox powers; Luke: "the other interactions need to be massively reworked to be more fun powerful and
meaningfully interactive"; `app/lib/backdrops/starfieldplus/powers.ts`):
- The seeded systems stay on their rails until something disturbs them; then the whole system (its sun, its planets still
  going round it) moves under gravity. What you add, and what is set loose, are free bodies moved by real gravity of the same
  strength the rails are made with (two small steps a frame). An untouched universe runs none of it.
- **POWERS**, a sixth section, has PRESS (what a press on the bare desk does), GRAVITY (how hard black holes and the well pull)
  and four keys. BACKWARDS, in FLIGHT beside TIME, runs time back: planets go back round, what you threw flies back; your own
  flight still goes forward.
- PRESS: FLING (the first setting): take hold of a sun, its planets and all, or of anything added, and throw it (let go, it
  keeps the hand's speed); a press without a drag on a sun flies to it, and a press on nothing does what LOOK does. SUN and
  PLANET make one where you press, in your hand to throw; a planet let go still goes into a round orbit about what pulls it
  hardest, in the plane facing you. HOLE makes a black hole (a disc of true black with a bright edge and a flat dotted ring of
  hot matter turning round it). WELL pulls everything toward the pointer while held (rings drawn in toward it). NOVA blows up
  the sun pressed. LOOK is step 3's press.
- Keys: NOVA (the sun you are at, or the nearest ahead), BLACK HOLE (beside the system you are at, or ahead), SHOWER (a dozen
  planets thrown in across the view), CLEAR (the universe as it was).
- Collisions: a planet that hits a sun is swallowed (the sun grows, with a flash); a sun thrown hard into a sun blows both; two
  free bodies merge when slow (mass and momentum kept) and the smaller shatters into sparks when fast; a black hole swallows
  whole systems and anything else that comes near, and grows. Systems that meet merge (the bigger takes the smaller's planets,
  set loose round it) or, fast, the smaller blows apart. A nova leaves a small white dead sun, its planets thrown out, a
  shell of sparks and a flash.
- A fourth strip, ADDED, counts the bodies added and set loose (160 at most; the oldest goes first).
- Measured in Node at 1920 x 1080: five showers, a black hole and a nova at once about 5.6 ms a step and picture. In a real
  browser (dev build, SERVER, 2026-11-29) the drive passed all its POWERS steps (a sun by press and by drag, SHOWER, BLACK
  HOLE, NOVA at A BIG ONE, CLEAR), but only at about 20 frames a second, a busy universe included: SERVER was running a game
  at the time (TILE alone 60), and the page's own work was about 6 ms a frame against step 3's 5. Measured again in step 5.

As built, step 5 (speed and polish; Luke: "make it run extremely well"):
- **Measured.** Step 3's code and step 4's timed side by side in Node, the same seeded universe, twice: the same, about 3.0 ms
  a frame drifting and 5.4 ms rushing, so POWERS adds nothing until it is used. The real-browser drive's 20 frames a second
  was SERVER being busy (a game running); the old STARFIELD measured 45 in the same browser, TILE 60.
- **Faster.** The picture no longer makes a small throwaway list for every star and body each frame (less memory for the
  browser to clean up, 9% of the time down to 4%), and a nebula is filled only along each row's span inside its circle, its
  shades worked out once instead of for every dot. RUSH about 18% cheaper (5.4 to 4.4 ms a frame), drifting 3.0 to 2.8.
  The picture is the same: compared dot by dot with step 3's, nothing moves and no shade is more than 1 in 255 apart.
- **Memory.** In a real browser, half a minute of showers and black holes (154 bodies), then CLEAR: 0.1 MB more while full,
  1.1 MB left after (the drive's MEMORY step). The sparks live in one fixed block; the bodies are capped at 160.
- **Already in place:** every key, option and slider has its [ EXPLAIN ] line from its tip; reduced motion is one still frame
  that a press doesn't move; nothing scrolls sideways at 390 wide; the settings sheet fits 1366 x 768 whole; an untouched
  sandbox runs nothing. The background stays on the page's own thread: at about 3 ms a frame a worker thread isn't needed.

### STARFIELDPLUS-2, five more steps (2026-11-30)
Luke (to the coordinator): "i really like the starfieldplus vibe at the moment, coordinate 5 more steps to imrpove it
recursively, i can see a lot more potential in this and i am sure you can too so lets make it the best it can be". Recursively:
each step is picked by looking at the last one's result (what is weakest, or has the most untapped potential); the vibe he
likes is kept (same inks, pixel feel, calm drift by default). The plan as it stood at the start: 1 THE GALAXY, 2 MOMENTS (rare
events in the drift), 3 CLOSE UP (what a visit shows), 4 DISCOVERY (systems remembered, a clean still of the sky), 5 SPEED.

As built, step 1 (THE GALAXY; picked because round one's shots showed most of the screen as an even grey sprinkle, so the
universe read flat; `app/lib/backdrops/starfieldplus/galaxy.ts`):
- **What you see:** the sky behind the systems has a shape. A band of faint stars runs right round the sky (the galaxy the
  universe sits in, seen from inside), aslant across the view when you face it, thicker and warmer toward its heart, bluer out
  along it, with star clouds along it and a dark lane of dust down its middle. Its glow is an ordered dither on every other
  cell, as the nebulae are, so it stays pixels, never a smooth wash. Nine far galaxies hang off the band: small tilted dithered
  ovals with a bright core. The far stars take their heat's colour (blue-white, white, pale, yellow, orange, red; COLOURS SKY),
  most faint and a few bright, the brightest glinting with a small plus. All of it is at infinity, like the far stars: it turns
  as you look round, glides in RUSH and never comes nearer.
- **GALAXY**, a new knob in SKY (0 to 100, 60 to start with): how strong. **GALAXY 0 is the sky as it was, dot for dot**
  (checked against fingerprints of step 5's pictures). Every look has GALAXY 60, POP too: the knob didn't exist when Luke saved
  POP, every knob he set is as he set it, and GALAXY 0 brings back POP's old sky (the coordinator's call, 2026-11-30).
- Simulated, per the art rule: every star, the band and the far galaxies come from the same seeded generator; nothing drawn
  by hand, no picture, no outside image.
- **How:** the band is 24,000 seeded stars in 64 stretches along it, and a picture only looks at the stretches in front of
  it; the glow is worked out exactly every 16 cells along a row and in a straight line between (it changes slowly), and rows
  well off the band are skipped. Measured in Node at 1920 x 1080 (640 x 360 dots), the galaxy alone, fastest of seven passes
  over a drift: about 0.8 ms a frame at GALAXY 60 and 0.9 at 100, while SERVER was running a game.

As built, step 2 (MOMENTS; picked because step 1's shots showed the bare strips of desk either side of the site window calm
and sparse between systems, with nothing ever happening there; `app/lib/backdrops/starfieldplus/moments.ts`):
- **What you see:** now and then something happens in the sky. A shooting star: a short bright streak with a fading tail,
  gone in under a second. Every minute or two a shower: for six to ten seconds streaks fly out of one point of the sky, all
  away from it. A comet: a bright head with a dithered haze, its tail a stream of specks blown one way, crossing for some
  twenty seconds as the sky turns. A far star flaring: up in under half a second to a cross of light with a faint dithered
  halo, fading over five to nine seconds. Each is born where the desk is bare (a spot no window covers), so it is seen, not
  hidden behind the site; all of it is at infinity, so it turns with the view like the stars. Nothing happens in the first
  four seconds, so the still frame shown when motion is off never has one.
- **MOMENTS**, a new knob in SKY (0 to 100, 50 to start with): how often. At 50 a shooting star about every eight seconds, a
  shower and a comet every few minutes, a flare about every minute; at 100 twice as often. **MOMENTS 0 is step 1's sky, dot
  for dot** (checked against fingerprints of step 1 after fifteen seconds), and turning it to 0 clears whatever is under way at
  once. Every look has MOMENTS 50.
- Simulated, per the art rule: streaks along paths in the sky, specks that drift and fade, dithered glows; nothing drawn by hand.
- **How:** its own seeded generator (so nothing else's chances change); a few dozen cells a frame at most, so it costs next to
  nothing.

As built, step 3 (CLOSE UP; picked because step 2's zoomed-in shot showed the sun as a flat white disc with a ring of dither, and
a planet's ring as a dark scratch across it; `app/lib/backdrops/starfieldplus/closeup.ts`):
- **What you see, only when a body is big on the screen** (a sun more than 8 cells in radius, a planet more than 5; far views are
  untouched): the sun has a surface (the sun's surface since R1201-27: see "A close star's surface" below). Its heat colour deepens toward the edge in dithered rings (the middle is bright), granulation
  mottles it, a few dark sunspots sit on it, and all of it turns slowly with the sun's spin. Round it a corona: streamers of dithered
  haze reaching out into the dark, turning slowly (GLOW still sets how far; GLOW 0 takes the corona away). Big planets: gas giants
  are striped, bands tipped at their own angle with dithered edges; rocky ones have dark patches that turn slowly, like seas and
  land; both keep the lit and night sides. A ringed planet shows three rings with gaps, the back halves behind the planet, the
  fronts before it. A planet's ring no longer reads as one dark scratch.
- No new knob: it shows only close up, and there is nothing to choose. **With the close-up switched off in the check, the sky is
  step 2's, dot for dot** (fingerprints at 40 and 900 steps), and a far view with nothing big in it is the same with it on.
- Binary suns were left out: a second sun would change the orbits of the systems that have one (the universe is fixed by its seed).
- Simulated, per the art rule: one seeded noise map on a sphere, read by longitude and latitude, plus a table of streamers; nothing
  drawn by hand. **How:** the map is built once; a big sun costs one arcsine a cell and two table lookups (drive: 60.1 frames a second with a big sun in view, main thread 233 ms a second against 221 drifting, SERVER quiet).

As built, step 4 (DISCOVERY; picked because the sky now rewarded looking but gave no reason to go anywhere in particular, and
nothing remembered where you had been; `app/lib/backdrops/starfieldplus/atlas.ts`):
- **What you see** (FIND in PREFERENCES > BACKGROUND > STARFIELDPLUS): every system you fly to (NEAREST, NEXT, A BIG ONE, a press
  on a sun) is written in an ATLAS, kept in this browser only (IndexedDB: the engine may run in a worker, which has no
  localStorage; nothing goes to the server, the database or an account). In the open sky the window's AT strip reads FREE FLIGHT, ATLAS 12
  (how many systems you have been to, its bar filling toward all of them), and it says (NEW) the first time you reach a system. A sun you have been to wears a faint
  dotted ring in the open sky, so you can see where you have been. **UNVISITED** flies to the nearest sun you have never been to
  (the gentle goal: visit them all); **FORGET ATLAS** wipes it, here and in the browser's storage, and the sky is as it was.
- No knob and no new strip (the sheet at 1366 x 768 has no room for another row; the drive caught that), and a ring only ever shows once you have visited: **FORGET ATLAS
  brings back the old sky, dot for dot** (checked), and a browser that has never visited anything shows step 3's sky exactly.
- Left out: a PHOTO key (a clean still of the sky without the site). A saved picture has to be read off the background's canvas,
  which the background worker owns (shared files: `backdrop.worker.ts`, `Aquarium.tsx`, outside this work's files), so it is
  asked of Luke instead; and the sky breathing with the sound (`app/lib/audio/**` is read-only for this work).
- Simulated, per the art rule: the rings are dotted lines, as the orbits are. **How:** one flag a system (320 bytes), a dotted
  ring drawn for the few visited suns on the screen.

As built, step 5 (SPEED, measured first: a frame costs 3 to 6 ms to draw at 640 x 360 in node, against 16.7 ms to spare, so the sky
was never short of time; the largest pieces are the star and body drawing (20%), single dots (15%), the nebulae (10%), the galaxy
(10%) and the garbage collector (9%)):
- **What you see:** nothing different. The sky is the same dot for dot (every fingerprint in the check is unchanged). Dots, orbit
  points and projections no longer make a small throw-away list for every dot; measured before and after (the check's cost lines,
  twice each), the difference is inside the noise (2.3 ms a frame drifting, 4.0 ms a full rush, 3.8 ms a busy sandbox, either way):
  the browser's engine had already been doing that for us. The honest finding of this step is that the sky has room to spare.
- Frame rates in a real browser at 1920 x 1080 (the drive, 2026-11-30): 60 frames a second in every mode on both machines, 95% of
  frames within 16.8 ms. On SERVER (software graphics): drifting 60.0, RUSH 60.1, a big sun up close 60.1, busy POWERS 60.2; the
  sky's own cost about 4.7 ms of each 16.7 ms frame. On the gaming PC (its RTX 3060, through the heavy lane): 60.1, 60.1, 60.1,
  60.3; about 2.5 ms a frame. Memory stays flat (about 22 MB, a full sandbox and CLEAR included).
- The drive's "a drag turns the view" rule was a coin toss near a sun (a short drag against a shorter rest; it failed on steps 4
  and 5 by chance): the drag is now twice as long and the rest lasts exactly as long as the drag did (2.5 times resting on SERVER,
  1.4 on the PC, against 1.3 needed).
- Fixed (the code review over steps 3 to 5): the atlas waits for what was kept before writing anything. Before, a find in the
  first moment after the sky started (before the browser's storage answered) wrote a list of one and wiped the kept atlas, and
  FORGET ATLAS pressed in that moment could be undone when the old list arrived. Check section 10 proves both, failing first.
- No new knob (nothing to bring back; the proof that the sky is unchanged is the old fingerprints).
- Not done: moving the drawing onto the graphics card (the 2D pixel buffer is the look; a card would change the dither); two tabs
  open at once each keep their own atlas, and the last one to write wins (a small loss; noted, not fixed).

As built, step 6 (the two things step 4 left out; Luke, 2026-11-30, asked about each: "Yes, a later session adds it
(Recommended)" for PHOTO, "Yes, add it with a knob (Recommended)" for the music):
- **PHOTO** (LOOK): saves a picture of the sky as it is at that moment, the size of the screen, dots square, without the windows,
  to the browser's downloads as `debaser-sky-<date>-<time>.png`. Nothing is sent anywhere.
- **MUSIC** (LOOK, 50 to begin with, every look): while something plays, the glow around the suns and the drift (and RUSH, less)
  rise and fall with how loud it is. It eases, a second or two each way, so it follows a song's swells, never its beats.
  **MUSIC 0 brings back the old sky** (dot for dot, checked); with nothing playing it is the old sky at any setting.
- It only moves when the player bar's sound graph really hears the sound: not when the graph is only showing its gentle swell
  (a sound it can't measure), not under reduced motion or in a hidden tab, and not where there is no player bar.
- **How:** neither needed the shared files named under step 4: STARFIELDPLUS draws on the page itself. PHOTO copies the sky's
  canvas (`photo.ts`); MUSIC reads the two values the bar's sound graph already writes on its own canvas, once a second
  (`music.ts`). Nothing under `app/lib/audio/**` changed.

### STARFIELDPLUS-3, five more steps (2026-11-30)
Luke (to the coordinator): "new task, 5 steps, use every tool available, iteratively and emergently and inspirationally
continue the project of the starfield theme. using its second state, starfieldplus-2 from earlier today as the main
inspirational jumping point, work on everything". As in -2, each step is picked from the last one's real result, one push
each; every new knob's 0 is the previous sky dot for dot; the sheet fits 1366 x 768; 60 frames a second.

As built, step 1 (PAN, ZOOM AND FOLLOW BY DEFAULT; card R1130-41, given as the first pick; Luke, 2026-11-30: "currently in the
starfield theme, by default you can accidentallly click and move a planet when trying to pan around, make panning around and
zooming on planets and following them the default mode"):
- **Why it happened:** PRESS started on FLING, which took hold of a sun (its planets and all) the moment the button went down, so
  a drag meant to look round threw a system instead. In a visit the drag only turned the view where no sun sat under it; out in
  the open a drag did nothing at all.
- **What you see now** (PRESS as it comes, LOOK): a drag on the bare desk always pans, even one that starts on a sun or planet,
  and moves nothing. Out in the open the sky goes with the hand (in DRIFT the gaze turns and tips, then the drift carries on from
  there; in RUSH the heading turns); in a visit the view turns round what it follows, as before. A click (let go where it was
  pressed) on a sun or a planet flies to it and follows it: the view stays with it, centred in the bare patch of desk, until a
  drag turns round it, the wheel or ESC/WIDE takes you out, or another body is clicked. A click on the empty sky is still a warp
  jump. The wheel goes to what the pointer is over: rolled in over a sun or planet it flies there and follows it, over a
  planet of the system you are at it follows that planet, anywhere else in a visit it comes nearer; rolled out it goes farther,
  then out a step (from a planet to its sun, from the sun back to the open sky); a quick flick stops at the farthest view, and only a fresh roll after a pause steps out, so one flick never throws you out of what you follow. Out in the open over empty sky the wheel does
  nothing, so it never jumps you somewhere you didn't point. The keyboard is unchanged (+ and - zoom, arrows turn, ESC leaves).
- **Moving a body is on purpose only:** hold SHIFT and drag a sun (or anything POWERS added) to move and throw it, whatever
  PRESS is; or set PRESS to MOVE (FLING's new name) to do it without SHIFT. The PRESS help line says so ("HOLD SHIFT AND DRAG A
  SUN TO MOVE IT"), and so do LOOK's and MOVE's. PRESS's other powers (SUN, PLANET, BLACK HOLE, WELL, NOVA) act on a plain
  press as before when chosen.
- **A saved PRESS of FLING reads as LOOK** (decided, not asked: the coordinator left it to this step). The sheet saves every knob,
  so a FLING saved before today is the old default carried along, and keeping it would keep the accident Luke reported; MOVE is
  one click away, and SHIFT does the same in any mode. Every other saved setting is untouched.
- No new knob. Nobody dragging, the sky is the old one dot for dot (every fingerprint in the check unchanged).
- **How:** a press under LOOK only notes where it was; each step measures how far the held pointer has gone (`dragStep`); a
  press let go within 2 dots of where it began is a click (`clickSky`), which finds what is under it in the list of bodies the
  last frame drew (`bodyUnder`), so planets out in the open can be clicked too. The wheel and SHIFT reach the engine through the
  shared `CanvasBackdrop.tsx` and `engine.ts` (SHIFT as an optional sixth argument of `press`; the wheel as `wheel-in` /
  `wheel-out`, read at the pointer). Check section 5d holds it, each rule seen failing under a mutation (a plain press grabbing
  again, a click finding suns only, a drag not panning).

Step 2 (BLACK HOLES BETWEEN THE SYSTEMS, AND THE SKY BENT ROUND THEM; card R1130-33):
- **Picked because:** step 1 made the sky something you move through by hand (drag round, click to follow, roll in), and its
  shots show what you then look at: a sun and its dotted orbits in a sky where nothing happens between the systems. Steps 1 of
  -2 to 5 gave the systems a galaxy behind them, moments over them and close-ups of them; the space between them is still
  empty. Black holes were only ever something you add with POWERS, and even then they sat on the sky like a sticker: the stars
  behind one went on as if it were not there. A different part of the background from step 1 (the universe, not the touch),
  simulated only (it moves the sky's own dots, it draws nothing new), and it is the one thing on the brief's list nobody would
  expect from a pixel sky.
- **What you see:** a few black holes out among the systems, true black with their thin bright edge and turning ring when you are
  near. Wherever a black hole is in front of the sky (one of these, or one added with POWERS), the far stars, the galaxy's band,
  its far galaxies and the clouds behind it are bent round it: a star right behind it is pulled into a ring, one nearly behind
  into two arcs either side, and the sky close round it is stretched outward, as gravity bends light. Far off a hole is only a
  faint warp in the stars; nearer, the ring is plain. It moves as you drift past, so the bending slides and the arcs swing round.
- **The knob:** BLACK HOLES, in UNIVERSE under ORBITS, 0 to 100, 50 to start with, every look at 50. How many black holes are out
  there (none to twelve) and whether the sky bends round any black hole. **BLACK HOLES 0 brings back the old sky** (dot for dot;
  holes added with POWERS look as they did).
- **How:** twelve black holes from a seed of their own (the systems stay where they were), each put in the widest gap of thirty
  tries, clear of every system's reach and of each other (`universe.ts`, `makeHoles`); the knob shows the first so many. Their
  discs are drawn as the ones added with POWERS are, with the bodies, nearest last. The bending (`lensing.ts`) is the lens
  equation of a point mass run backwards for each cell near a hole: a cell `theta` from it shows the sky `theta - ring^2/theta`
  from it on the same line; the ring is five times the disc, the pull fades out between 1.6 and 3.2 rings so there is no seam,
  and the ring is held to 64 cells at the most, so a hole filling the view costs under 8 ms a picture at 1920x1080. Holes are
  bent in depth order as the bodies are drawn: each bends the far sky and every sun and planet behind it, never one in front,
  nor the dotted orbits in front of it (those are drawn after it has bent). While BLACK HOLES is on a disc is never drawn
  bigger than a fifth of the biggest ring, so a close pass shows the bent ring round it, not a black screen. At most eight
  holes are bent a frame, the biggest rings first, about two screens of sky in all, so a crowd added with POWERS stays smooth.
  Reuses the site's own POWERS black holes and their disc; the lens equation is textbook; no library (none does this to a
  pixel buffer).

Step 3 (FLY-BYS IN RUSH; card R1130-33):
- **Picked because:** step 2's shots, and a RUSH picture of the same engine twenty seconds in: the screen almost empty black
  with a few streaks. RUSH flies straight on along a slowly wandering heading and meets a system only by chance, so for
  most of a rush nothing passes close and there is no feel of going past anything; the systems you fly between are specks.
  Steps 1 and 2 were the touch and the universe; this one is the flight, a third part of the background.
- **What you see:** in RUSH the flight leans toward the next system ahead and passes close beside it, one after another:
  a sun swells from a speck, its planets swing round it as you near, it sweeps past one side of the screen, and the flight
  eases off a little as it passes (a slingshot) and speeds away to the next. Which side it passes is the side the sun is
  already on, so it never crosses in front of you. LOOK AROUND, REVERSE and the wander still turn the flight; STEER with the
  pointer on the desk wins over it (the flight goes where you point); a warp jump carries straight on.
- **The knob:** FLY-BYS, in FLIGHT under RUSH SPEED, 0 to 100, 50 to start with, every look at 50. How hard the flight leans
  toward the systems ahead, so how close and how often it passes them. Only RUSH. **FLY-BYS 0 brings back the old rush** (dot
  for dot; DRIFT is untouched at any setting).
- **How:** each step of a rush (`fly`), if FLY-BYS is above 0 and nothing is chosen, the system ahead with the smallest angle
  off the heading, within a cone and a range, is chosen (`nextFlyBy`, from the systems in sight, in the repeat nearest the
  camera); the flight aims at a point beside it, out to the side it is already on by a part of its reach, and turns toward
  that at a capped rate (seek with a capped turn, after Reynolds' steering behaviours; a few lines, no library). Once the
  system is behind the camera, or too far off the heading to reach, it is let go and the next one chosen after a short
  cruise. Near the pass the speed is eased a little and builds back after. Only systems within a third of the universe's
  height above or below are chosen (it repeats every 300 up), and one that ends up farther off, or any held when STEER or a
  warp jump takes over, is let go, so the flight never turns toward a repeat of it 300 away (the code review's finding).
- **Also in this push, ESC (the coordinator's ruling, 2026-12-01, until Luke says otherwise: "one ESC does one thing"):** since
  R1130-46 ESC shuts the front window, and on STARFIELDPLUS the same press also stepped the view out of a visit or a follow.
  Now, with a window in front, ESC only shuts it (the view keeps following); with no window open, ESC steps the view out as
  before (`CanvasBackdrop.tsx` leaves a key the window already took).

Step 4 (THE NEAR DUST; card R1130-33):
- **Picked because:** step 3 made you sweep past suns, but the near dust you sweep through stays grey-white beside them: the
  sky close by takes no light from the systems. Steps 1 to 3 were touch, the universe and the flight; this one is the sky close
  by and its light. Step 3's shots also showed a star of grey lines crossing the vanishing point in the middle of the screen.
  Honest correction, found while building: most of that star came from the scratch renders, which drew only every 10th step
  (a streak runs back to where the speck was at the last drawing, so a stale drawing makes streaks many times too long). Drawn
  every step, as the site does, the rush shows clean speed lines. The star does come back on the site when drawing falls behind
  the simulation (a busy or slow machine drawing every second or third step), so the streak is now stopped short of the
  middle; that is the smaller half of this step.
- **What you see:** the near dust takes the light of the sun you are passing: near a red sun the specks and their streaks go
  red, near a white one white-hot, brighter the closer, grey again in the dark between the systems. On a slow or busy machine
  the streaks no longer cross through the middle of the screen; they stop short of it, as speed lines do.
- **The knob:** DUST LIGHT, in SKY under DUST, 0 to 100, 50 to start with, every look at 50. How strongly the dust takes the
  colour of the suns nearby, and how far out. **DUST LIGHT 0 brings back the old dust** (white, dot for dot with the dust after
  the clamp). The clamp itself has no knob: it is a fault, proved by its own rule seen failing. The pinned prints are one
  drawing after the steps, so they hold no streak: none had to be re-pinned (the older ones now say DUST LIGHT 0).
- **How:** a dust streak's far end is stopped at a tenth of the speck's way to the vanishing point (a radial clamp on the same
  streak formula; the systems' streaks never reach the middle, measured, so they keep theirs). Its rule: in thin dust (DUST 5)
  drawn every step and every 3rd step, no drawing lights the middle with no speck within 40 px of it (the step 3 engine: 11
  to 46 such drawings). Each frame the suns whose light reaches the dust's box are listed once (nearest
  repeat), at most six: in a crowd the six the camera is deepest in the light of (code-reviewer's finding: kept in order of
  number, the sun being passed was left out in about a quarter of a rush at DUST LIGHT 100). Each speck mixes toward the
  nearest one's colour by how near it is, scaled by DUST LIGHT. Said plainly: DUST LIGHT 0 is the old sky dot for dot in
  every still picture, but the clamp is on at every DUST LIGHT, so a streak that used to run through the middle stops short
  at 0 too (it is a fault, not a look).
- **The settings window (found with DUST LIGHT in):** at 1920 x 1080 the window cut the foot of [ PHOTO ] by about 4 px.
  sheet.ts counted the head over a three-column sheet as one line, but STARFIELDPLUS's head is three ([ THEME ], its four
  meters, then STEPS A SECOND); a column estimate that ran 34 px high had hidden it. Now a background says how many lines its
  head takes (`headLines` in its def, 1 when left out; STARFIELDPLUS 3; gone since R1201-10, the head being on the title
  line) and the window is 25 px taller for each line more:
  STARFIELDPLUS 574.5 -> 624.5 px; AQUARIUM, SAND (one-line heads, three columns) and the two-column windows are unchanged
  to the pixel. drive-settings-sheet now drives STARFIELDPLUS too, holds the last key of every column whole inside the window
  at 1366 x 768 and 1920 x 1080, and holds each head to its headLines both ways (no more, and not a line less), so a wrong
  number shows either as a cut or as an empty band (coordinator's ruling, 2026-12-01). It measures after 33 s: its old look
  at 600 ms came before the meters filled and could not see a filled head (one line then; three once the strips widen).
  At 1920 x 1080 every key is now inside (before: [ RECORD POINTER ] cut by 32 px). At 1366 x 768 the window gets only about
  575 px above the music bar and STARFIELDPLUS is still cut, as it already was ([ RECORD POINTER ] by 32 px; DUST LIGHT's row
  adds a 7 px cut of [ PHOTO ]): no fix inside this background's own files fits, so the shared head's redesign is its own
  card, R1201-10.

Step 5 (AFTERGLOW; card R1130-33):
- **Picked because:** step 4's shots (Temp/browse/starfieldplus/step4-look-*.png) are each one instant: a planet going round
  its sun, a shooting star, a sweep past a system, a drag round the view all leave nothing behind, so a still look hardly says
  anything moves. Steps 1 to 4 were touch, the universe, the flight and the light close by; this one is time on the screen
  itself, the way an old monitor's phosphor glows on after the beam has passed.
- **What you see:** whatever moves leaves a fading glow behind it: planets draw short tails along their orbits, a shooting
  star or a comet leaves a line that dims away, a fly-by smears the sun past you, and a drag or a FOLLOW sweeps the far stars
  into short arcs. Turned up high it is a long exposure: following a planet, the stars wheel into circles. PHOTO saves what is
  on the screen, glow and all.
- **The knob:** AFTERGLOW, in FLIGHT under TIME and BACKWARDS, 0 to 100, 10 to start with since R1201-31 (below), every look at 10. How long the
  glow lasts: a bright planet’s tail about 0.6 s at 30, 1.6 s at 50, 6 s at 100; a faint star’s a third of that. **AFTERGLOW 0 brings back the old sky** dot for dot:
  each drawing is the picture as it was, nothing kept from the one before (proved by pixel prints of four moving scenes against
  step 4's compiled engine). Luke chose the start, 2026-12-01, to "STARFIELDPLUS, AFTERGLOW (step 5, being built: moving
  things leave a fading glow, slider 0-100): what should it be set to for someone who has never touched it?": "On at 30
  (Recommended)" (the option: "Everyone's sky gets short glowing tails on planets and shooting stars straight away, if the
  lane's speed measurement on a machine like SERVER shows it costs little."). PHOTO saves the screen, so the glow is in
  the picture; RECORD POINTER records the pointer's path, not pixels, and its ghost replays into a sky that glows as usual.
- **10 to start with (R1201-31, 2026-12-01):** Luke, about 17:33Z: "did we find out what was causing the blur and afterimages to
  happen on the starfield backround because it seems to turn itself on randomly". Told it is AFTERGLOW, showing only on what
  moves and dropped whenever two drawings are more than 0.25 s apart (so it seems to come and go), and asked what it should do
  (Make it steady (Recommended) / Off unless I turn it up / Leave it as it is), he typed: "lets do 10 percent default". It
  replaces his "On at 30". Asked again (about 18:40Z, the box: "your \"10 percent default\" is built as 10 on the slider,
  which is close to off because the slider is squared. Is that what you want?", choices "10, close to off" / "A third of
  before (17)"), he chose "10, close to off". The slider is squared: 10 is a half-life of 0.04 s, a bright tail about 0.07 s (four drawings), a
  faint star's about one; the cut-out at 0.25 s stays (he did not pick the steady option). Who gets 10: everyone who never
  moved AFTERGLOW and is signed in (the account's copy keeps only what differs from the defaults, and it is put on at every
  sign-in), and every browser that never kept a copy. A browser's own copy used to keep every value, so one where a STARFIELD
  knob was moved or someone signed in held the old 30; the coordinator's ruling (17:46Z): "Once per browser (a marker, so a 30
  chosen AFTER it stays), AFTERGLOW only, STARFIELDPLUS only. No database change: an account's saved copy is not rewritten." So
  the first time a browser reads STARFIELD after this, a kept 30 becomes 10 and a marker (`...starfieldplus.afterglow10.v1`)
  says it is done; a 30 set after it stays 30, any other kept value is left alone. And the browser's copy is now saved lean like
  the account's (only the knobs moved), so a default changed later reaches every knob nobody moved, signed in or out. Left as
  it is: someone who chose exactly 30 before today, signed in, has nothing about it in their account row (30 was the default
  then) and gets 10. Proof: `Temp/check-backdrops.cjs` (every background's moved knob comes back after a reload and after
  signing in on another machine, the copy holds only it, a kept 30 reads 10 once, a later 30 stays, red first) and
  `Temp/prove-r1201-31.cjs` (three mutants, each caught).
- **How:** the engine keeps the last drawing; each new drawing keeps, for every dot and colour, the brighter of what is drawn
  now and the last drawing faded by the time passed (a half-life on the engine's own clock: 0.36 s at 30, 1 s at 50, 4 s at
  100, so a slow machine's glow lasts as long as a fast one's). Each colour fades toward a little below black and stops at
  black, as a phosphor's light does, so a faint dot is gone in about a third of the time a bright one takes: found in the
  first look renders, where a plain fade at 30 smeared the faint galaxy band into dashes in a FOLLOW. Behind everything is
  black, so the glow fades to the page behind. A drawing again of the same instant (a knob moved while the sky rests, a screen
  that draws faster than the steps) is laid on the instant before, never on itself: found by the old GLOW rule, which saw a
  corona kept after GLOW was turned to 0. A new sky (GRID, a new size) starts the glow afresh; a gap of more than a quarter of a second
  (the tab asleep) drops it. Under reduced motion the sky is one still frame made 30 steps after the last, so it never
  glows: AFTERGLOW is off in effect for whoever asked for less motion (a rule in the check: the still frame, a second one
  after a knob moved, and a key's repaint are each the plain drawing). The near dust is left out: it already draws its own speed streaks, and glowing those turned a
  RUSH into a web of lines that crossed the middle of the screen (the first look renders and step 4's middle rule), so the
  dust is drawn over the glow and never kept in it. Cost: one pass over every dot a drawing, about 2 to 3 ms at 1920 x 1080
  (measured with SERVER busy; inside the engine's 8 ms). RUSH shows it most: its far stars and galaxy band streak into fine
  lines like rain.
- **The settings window:** its row goes in column 1, under BACKWARDS. Column 3 stays the tallest, so the window keeps its
  size (624.5 px) at both screen sizes; at 1366 x 768 with the head filled, column 1's foot comes 25 px lower (measured by
  drive-settings-sheet, told to the coordinator before the push).

### STARFIELDPLUS far stages (R1201-11, 2026-12-01)
Luke, 2026-12-01: "give starfield much more impressive render distance using creative multi stage lods that look good and
unique at every distance as they sttle into distant colourful stars". REUSE CARD: `docs/catalogue/cards/R1201-11.md`
(built in-house, no new dependency; ideas taken: switch on size on screen, hand over by a cross-fade, keep the light equal).

**What was wrong.** A system was drawn out to 1100 and no farther (in RUSH, half a repeat). It dimmed to a quarter from 550,
then dropped out at 1100: a pop, and the far end of the wheel zoom sat right on that edge.

**The four looks.** A system recedes through four looks, chosen by its size on the screen (its reach in cells, `r`), so a wide
screen and a narrow one hand over at the same look (`app/lib/backdrops/starfieldplus/stages.ts`):
- **WHOLE** (r 2.5 and up): as it always was, dotted orbits, planets, moons. One change: an orbit fades in over 3 to 5 cells
  across instead of appearing whole at 3, so a receding system's outer orbit fades out rather than vanishing in one step (that
  step was the biggest pop left once the 1100 edge was gone). Where every orbit is 5 cells across or more, the same picture
  dot for dot (a rule in the check); past 1100 the orbits dim with the system.
- **HALO** (r below 2.5): the orbits are past telling apart. Each planet is one cell of its own colour where it is on its orbit,
  at least a cell out from the sun: a small ring of colours round the sun that turns slowly. Before, a system this small was
  only its sun.
- **SPARK** (r below about 1.2): one cell in the system's own colour, with a four-cell cross glint like the brightest far
  stars. The system's colour is its sun's heat with a third of its biggest planet's tone. The glint is whole where the system
  has just become all SPARK and gone by half that size (by size, like the stages: tied to distance, a big system on a wide
  screen became a SPARK only after its glint had gone). An arm too faint to see (under 2.5% of its colour) is not drawn.
- **DISTANT STAR** (on from about 1300): that one cell, twinkling as the far stars do with TWINKLE. It never goes fainter than
  12% of its colour while in view, and it fades to nothing only over the last 300 before 4000, so nothing pops out at the
  edge. 4000 is past the whole cloud (760 across) from anywhere the camera goes.

**Reach.**
- **DRIFT and visits:** a system is drawn to 4000 where it stopped at 1100, about 3.6× farther.
- **RUSH:** push (b) (with R1201-14's NEVER LOST, below). The universe repeats every 900 in RUSH, and a system was drawn only
  out to half a repeat (450). Now the repeats beyond that, out to 1800, are drawn too, as single cells in each system's own
  colour (DWARF white), twinkling as the far stars do. They fade in between a quarter and half a repeat (225 to 450) while the
  nearest system's own body fades out there, fade with distance like any distant star, and fade out over the last 300 before
  1800, so none pops in or out. A cell is laid only where it is brighter than what is drawn, so the systems you fly through look
  as before; kept out of AFTERGLOW like the other far cells. Counted: 1265 cells lit with the stages off, 3768 with them on, at
  640 x 360 (`check-starfieldplus-stages.cjs`, the RUSH rule: at least 1.5 times as many, and 40 more).

**Hand-overs.**
- **HALO to SPARK** is a cross-fade across a band of ±20% in size. Each system's band is moved a little by its own number, so
  a crowd of systems at one distance changes one by one, not all together.
- **The weights are smooth in size**, so a system sitting on an edge has nothing to flicker between.
- **WHOLE to HALO:** the planets turn into their cells where they are.
- **An orbit shrinking away** fades out over 5 to 3 cells across.
- **Inside and outside 1100:** the sun's dot past 1100 is the same colour at the same light as inside it.
- **The rule in the check:** a system walked away in steps of 5% never loses more than half its light, or gains more than
  double, from one step to the next, from 550 out to the edge. Before, the same walk dropped to nothing at 1100. (Nearer than
  550 a small sun still shrinks from a disc to a single dot in one step: older than the stages, left for a later step.)

**What stays as it was.**
- Inside 1100 a sun is the body it always was: clicked, followed, counted in SYSTEMS IN VIEW, glowing with AFTERGLOW.
- Past 1100 a system is drawn only; since R1201-14 step 2 (A STAR TO CLICK, below) a click on its far star flies to it. The meters count
  what they counted. Black holes and what POWERS added stop at 1100 as before.
- No settings row (none until R1201-10) and no saved setting changes. FIND, FOLLOW, the atlas, PHOTO and RECORD POINTER work
  on the systems' places, as before.

**Cost.** Counted, not timed (SERVER is shared): at the defaults a picture draws the same work with the stages on or off, 5840
orbit dots and 73 bodies at 1920 x 1080, 5272 and 73 at 1366 x 768, because from the drifting camera every system is inside
1100 already. With the camera backed 1500 out of the cloud, 2203 orbit dots and 699 bodies at 1920 (114 and 39 before, when
nearly everything was gone): less than an ordinary view draws. Timed alone on SERVER's turn (2026-12-01): 1920 x 1080 at the
defaults, a step and a picture 4.21 ms with the stages off and 3.91 on (16:24Z), 60 steps a second at the lowest; the check's
busy sandbox (five showers, a black hole, a nova, 640 x 360), five rounds alternating, 6.21 ms a frame off and 6.31 on (~18:10Z,
within the rounds' own spread of 6.1 to 10.9). Its cost is AFTERGLOW's, not the stages': 4.26 ms at 0, 6.22 at 10, 6.50 at 30.
A black hole filling the view, quiet on SERVER (~22:40Z): 7.44 ms a picture with the stages on and 7.38 off, under the 8 ms.
The check judges that one against itself as well as the 8 ms (the coordinator's ruling, 2026-12-01): five rounds of 300 pictures,
stages on and off by turns, and the middle of each; the stages may add at most 15%, judged on any machine, since both sides ran
on the same one. The 8 ms itself is left unjudged, and says so, when the check's own 1920 picture runs over 1.5 times its quiet
3.91 ms (the machine is busy). Proved: a black-hole picture made to cost 3 ms more with the stages on stops the check there.

**AFTERGLOW and reduced motion.**
- **AFTERGLOW:** the far stages' cells are kept out of the glow. They are taken out of the drawing before the glow is laid
  and put back after. So a twinkle, or a hand-over fading, leaves nothing behind. A rule in the check: at AFTERGLOW 30, a
  distant star twinkling and a system going away through HALO and SPARK are drawn as at 0 in every drawing.
- **Reduced motion:** the still frame shows a distant star at its whole light, never caught mid-twinkle (a rule in the
  check: one light whatever the time). CanvasBackdrop tells the engine it is drawing the still frame (`env.still`).

**Colours.** The far stages use only the theme's heat inks and the planets' own inks. They fade toward the ground the empty sky
is painted (black, or a theme's tinted desk; CanvasBackdrop tells the engine, `env.ground`), not toward black, so the faintest
distant star stays in sight on a tinted ground: faded toward black it sank to 5 off SHERBET's plum ground, now at least 20 off
in every light theme family (`Temp/r1201-11-look.cjs`: DEBASER, SHERBET, MARMALADE, TIGERBREAD and CLEMENTINE; never brighter
than a near sun, never an ink outside the heat inks).

### A close star's surface (R1201-27, 2026-12-01)
Luke, 2026-12-01: "im not a huge fan of the texture on the stars when up close", and "the rest of the aesthetic is coming
together very nicelyt". He named two games for the manner he means: clean flat shapes, few tones, hard edges. The manner only:
nothing of either game is copied, named in the site or used, and the surface is made by code (the art rule's simulated
background, as it stands).
- **What you see** (only when a sun is big on the screen, as before: radius over 8 cells; far views, planets, dust and fly-bys
  untouched): instead of dithered grain, the sun is a few big flat shapes in its own tones (five in all: its hot middle, its colour
  lifted, its colour, two deeper). The heat deepens toward the edge in two hard steps, a bright hard rim runs round the edge,
  two or three big dark spots sit on it, and all of it turns with the sun's spin. Round it a flat collar of three rings with
  chunky streamer wedges, and beyond that the haze thinning into the dark in a dither (the only dither left). The collar is
  lit: faint dust and far stars behind it are covered, so it has no holes; planets and anything brighter stay on top.
- **The cells** (`makeSunMap()` in `closeup.ts`): 48 convection cells with a thin darker seam between them. Two looks were
  shot side by side (A, these cells with seams; B, fewer, broader cells and no seams; today's surface beside them, in DEBASER and
  DARK). LUKE, 2026-12-01, to "STARFIELD close-up star: which surface do you want?": "A, with seams". As shot, no tweaks; B is
  deleted.
- **Growing in:** from radius 8 to 16 the shapes come in with fewer steps and no seams, and the rim from 10, so a sun growing on
  the screen does not jump from the plain disc. Seams only from radius 40, where one is a whole cell wide and never breaks into
  dots.
- **Turning:** the shapes slide across as whole panels (the map is 512 across, so an edge steps about 2 px at a close sun's
  size); two frames 2 s apart show no crawl at the edges (`Temp/r1201-27-look.cjs`).
- **Text over it:** body text over LIQUID GLASS over the brightest tone at close range reads 15.19:1 in DARK (the clearest
  glass, 70%), against 12.05:1 today; 13.18:1 in DEBASER against 14.62:1 (both far over 4.5:1).
- **Proof:** the close-up rules in `Temp/check-starfieldplus.cjs` (section 9): the middle brighter than the ring near
  the edge, the rim brighter than inside it, 3 to 5 tones on the disc, under 1% speckled cells inside (no grain or dither) and
  under 2% in the collar; A's seams over 1% of the middle of the disc (inside 0.7 of the radius, where the limb's steps make no
  thin bands of their own). Red on today's surface first (6 tones, 24.78% speckled, the halo 58.71% speckled, no
  rim). `Temp/prove-r1201-27.cjs` breaks the sun six ways (no rim, grain in the shapes, the collar dithered, no limb steps, many
  tones, seams never drawn) and each is caught. Three pinned pictures of the sky in later sections (MUSIC, BLACK HOLES, DRIFT,
  DUST LIGHT) had a close sun in view and were re-taken: they moved the same way in every rule, only the sun's cells changed. So were
  AFTERGLOW 0's four motion prints (every drawing of a DRIFT, RUSH, POP and FOLLOW sequence): the compiled engine differs from
  main's only in `sunClose()`, drawn only for a sun over 8 cells, and main's code still gives the old prints.
- **Cost** (`Temp/r1201-27-cost.cjs`, run alone on SERVER's turn, 2026-12-01 ~17:45Z, a 640x360 sky, GLOW 1): a close sun draws
  in less time than today's at every size: radius 12, 0.22 ms today, 0.11 A (0.11 B); radius 60, 1.84 / 1.59 (1.65);
  radius 200, 7.60 / 5.93 (5.78) (no grain to work out per cell, one map read). (An earlier run at 16:47Z was on a saturated machine and is
  not used.)
- **Every view of a close sun** goes through `sunClose()`: the one caller is `renderStars` in `sim.ts`, so THE GATE's fly-in
  and the idle tour (R1201-14) draw it the same way.

### STARFIELDPLUS-4 (R1201-14, 2026-12-01): decisions
Luke, 2026-12-01: "currently when zooming out too far in starfield you loose track of and despawn the star you were looking at,
at want this issue solved indirectly with another 6 step process on top of the last one with similar intentions with a few
steps geared towards this being the loading screen and backround of the site by default now and making it presentable as such,
with a loading screen." The six steps: NEVER LOST, A STAR TO CLICK, THE DEFAULT, THE LOADING SCREEN, PRESENTABLE, IDLE TOUR.

**His answers (2026-12-01, about 14:40Z):**
- When the loading screen shows: "First page of each visit (Recommended)". You see it once when you open debaser.site in a new
  tab or after closing the browser; moving between pages never shows it again.
- What it shows: "Fly-in, wait for a click". The fly-in from far coloured stars to a star system, with DEBASER in the site's
  own letters; the site appears only when you click or press a key. A title screen, one extra click on every visit it shows.
- An idle tour: "Yes, after 3 minutes (Recommended)". After 3 minutes untouched the view slowly pulls out and travels to
  another star system; any touch, key or mouse move stops it and gives control back. Off for reduced motion.

**Defaults the coordinator took (not Luke's words; reversible):**
- Who gets STARFIELDPLUS by default: every browser and account that never chose a background (Q1 A). Anyone who chose keeps
  their choice.
- The far end of the zoom: rolling out keeps backing away until the whole universe is a disc of coloured stars, with the star
  you followed marked in the middle; ESC or a click elsewhere goes back to the open sky (Q4 A).

### Step 1, NEVER LOST and the PULL-BACK (R1201-14, 2026-12-02)
**What was wrong.** Following a sun, the wheel stepped out to zoom 6 and stopped. One more turn of the wheel left the sun and
went back to the open sky: the star you were looking at was gone, with nothing to find it again by.

**What you see now** (`sim.ts`: `zoomMost()`, `ZOOM_SYSTEM`, `PULL_FAR`, `BRACKET`):
- **Rolling out on a sun** carries on past 6 instead of leaving it. The camera keeps backing away from the sun you follow until
  it is 3400 out (in RUSH, 380), so the whole cloud of systems sits in the middle of the screen as a disc of coloured stars (the
  far stages draw it: R1201-11). How far that is in zoom depends on the system and the screen (about 62 for a typical system
  at 640 x 360). The `+` / `-` keys stop at the same place.
- **The star you followed is marked** by a dotted bracket: four corners of three dots round its sun, four cells out, in the
  sky's own ground colour lifted a little over halfway to white (55%). It fades in as you pull back and is whole at three times
  the old far zoom (18). Dotted lines are allowed by the art rule; nothing is drawn as a picture.
- **The sun never goes by itself.** Rolling out holds at the end however long you roll. Rolling back in comes back to the same
  sun.
- **Leaving:** ESC (WIDE) goes back to the open sky as before. So does a click on empty sky while pulled back past 6. Near a sun
  (6 or closer) a click on empty sky still does nothing, as before.
- **Unchanged:** a planet you follow still steps out to its sun, then holds at 6. FIND, NEAREST, NEXT, FOLLOW, the drag and the
  atlas work as they did. No settings row, no saved setting.

**Proof** (`Temp/check-starfieldplus.cjs`, the NEVER LOST rules): 90 turns of the wheel out end at the far end, 3400 out within
3%, on the same sun, its sun drawn, at least 11 of the bracket's 12 dots at the ink's light; 30 turns in come back under 6 on the
same system; ESC leaves; a click on empty sky leaves when pulled back and does nothing near a sun. `Temp/prove-never-lost.cjs`
breaks it three ways (rolling out leaves the sun again, the bracket not drawn, a click in the PULL-BACK doing nothing) and each
is caught. Pictures: `Temp/p1-look.cjs` (the old far end, a third of the way out, the end; RUSH with the far stages off and on).

### Step 2, A STAR TO CLICK (R1201-14, 2026-12-02)
**What was wrong.** A system past 1100 was drawn as a far coloured star but could not be clicked: out in the PULL-BACK, the
whole cloud was there to look at and none of it to go to. A click on the star you followed, there, even took you to the open
sky (its far star was not counted as the sun).

**What you see now** (`sim.ts`: `farStarUnder()`, `FAR_PICK`, `comeBack()`):
- **A click on a far star** flies to that system and follows its sun, as a click on a near sun does. The nearest far star to
  the click within 3 cells counts (a single cell is hard to hit; a near sun's own reach is 5).
- **In a visit, another star clicked** (a near sun or planet of another system, or a far star) is flown to. Before, a click in
  a visit only picked the visit's own sun and planets.
- **Out in the PULL-BACK, a click on the star followed** flies back down to it, to the distance it first fits the view at.
  A click on nothing there still goes back to the open sky; nearer in, a click on nothing still does nothing.
- **The wheel:** rolled in over a far star out in the open or from the PULL-BACK, it flies there. Nearer in (at the far zoom
  or closer) the wheel only comes nearer, so the pointer passing over a faint star while you zoom on a sun never jumps you
  somewhere else.
- **Unchanged:** RUSH's repeats (R1201-11 push (b)) are drawn only, not clickable. No settings row, no saved setting.

**Proof** (`Temp/check-starfieldplus.cjs`, the A STAR TO CLICK rules): out in the PULL-BACK at least 20 far stars are drawn to
click (220 in the check's sky); a click on one flies to that system and follows its sun; the star followed, clicked out in the
PULL-BACK, is flown back down to; nearer in, rolled in over a far star, the wheel only comes nearer; from the PULL-BACK it flies
there; out in the open, rolled in over a far star, it flies there. The "click on the empty sky" rules now pick a spot clear of
far stars as well as suns. `Temp/prove-star-to-click.cjs` breaks it five ways (no far star found, the click on the star followed
doing nothing, the wheel jumping nearer in, the wheel not jumping from the PULL-BACK, the empty-sky click in the PULL-BACK doing
nothing) and each is caught.

### Step 3, THE DEFAULT (R1201-14; already live since R1201-34, 2026-12-02)
Nothing new to build: `DEFAULT_BACKDROP` is `'starfieldplus'` (`app/lib/ui/backdrop-slot.ts`), on the `.v3` key ("Everyone once",
so wider than Q1 A: everyone landed on it once, and anyone who chose since keeps their choice), painted by the boot script before
the first frame, starting as Luke's POP on GRID 3. Its check is `Temp/check-new-defaults.cjs`. The coordinator folded its one
new proof, a browser drive, into step 4's push (`scripts/drive-starfield-default.cjs` part A: a fresh browser opens on the sky,
drawn; a browser that chose FLUID keeps FLUID).

### Step 4, THE LOADING SCREEN (R1201-14, 2026-12-05)
**What you see.** The first page of a visit (debaser.site opened in a new tab, or after the browser was closed) opens on the sky
alone: the site's windows are hidden, and in the lower part of the screen (the middle is left to the system flown to), on a
black plate, DEBASER in the site's own letters (set type, no
drawing), `[ ENTER ]` under it and OR PRESS ANY KEY. Once the sky's first frames are drawn it flies in to a star system (FIND's
A BIG ONE: the nearest sun with a full family of planets) and goes round it. A click, a tap or any key (ENTER, SPACE, ESC, TAB,
a letter) enters: the windows come in over 0.6 s in six whole frames, and the press that entered does nothing else. Moving
between pages, reloading the tab, or a page of the site opened from the site in a new tab never shows it again. Under reduced
motion: no fly-in and no fade, the still sky, DEBASER and the click.

**Who sees it** (`app/lib/ui/gate.ts`, decided by the boot script before the first paint, `<html data-gate="up">`): only a
browser whose background is STARFIELDPLUS (coordinator's A, 2026-12-01). Never in a frame; never on the phone's own pages (`/m`
and under it); never on a sign-in's return (`?code=` or `#access_token=` / `#error_description=` in the address: the Google
return lands on `/account` or `/media`); never in a window the site opened (an opener on this site: REMOTE's unlock pop-up); never
when the page came from a page of this site (a same-site referrer: the same visit); never in a browser a script drives
(`navigator.webdriver`) unless it sets localStorage `debaser.gate.drive`. The gate is only ever over the stars: a page that puts
another background on before its first paint (a profile opening in its owner's look, PROFILE PAGES 3b, whose script runs after
the gate's) has it step aside at once, with no fade, the visit counted as begun. The tab's own mark is `sessionStorage`
`debaser.gate.entered`; nothing else is stored. No PREFERENCES switch (coordinator).

**How.** The gate's keys and press are plain script in the boot script, not React, so a slow bundle or a failed sky can never
keep anyone at it. `app/components/LoadingGate.tsx` is the first child of `<body>`, hidden by its own stylesheet unless the mark
is up; while it is, every other layer of `<body>` is hidden except the backgrounds, so the page is still all in the HTML.
`app/components/GateSky.tsx` sends the fly-in and holds the first-visit tour until the gate has gone. The sky does not rest
behind the gate on a page that fills its window (`runtime.ts`, `backgroundCovered`).

**Waiting on STARFIELD:** an engine action `arrive` (start pulled far back, every system a far coloured star, and fly in over
about 3 s) to replace A BIG ONE, asked 2026-12-05; one string in `GateSky.tsx` when it lands.

### Step 5, PRESENTABLE: a slow machine steps down (R1201-14, 2026-12-06)
**What you see.** On a machine that cannot keep STARFIELDPLUS at 50 steps a second, after the sky's first 5 s and 3 s more of
it staying slow, the sky quietly draws half the systems (to tens, never under 60). If it is still slow after another 5 s and
3 s, each dot is one size bigger (that starts the sky again, once). Then it stops trying. Nothing is saved: a new visit starts
whole. The settings window shows what is drawn (the fewer systems); moving any knob there makes the sky yours again: only the
knob you moved is saved, and the stepped-down ones go back to your own. A tab out of sight, or a sky resting behind a filled
window, never counts as slow.

**Who.** Only a reader who never moved a STARFIELDPLUS knob, never while a profile's look is worn, and never in a test browser
unless it sets localStorage `debaser.sky.ease.drive` (other lanes' drives run the sky on a slow software renderer). A knob of
your own ends it: from then on the sky is yours.

**How.** The rule is `app/lib/ui/sky-ease.ts` (pure), fed by `app/components/SkyEase.tsx` from the sky's own STEPS A SECOND
meter; the knobs are worn through the store's EASED layer (`app/lib/backdrops/store.ts`), under a profile's worn knobs and over
the reader's own, never written anywhere. The coordinator dropped the other half of the old plan (the busiest moments kept off
the middle): it is inside the engine, an idea for STARFIELD's list.

### Step 6, IDLE TOUR (R1201-14, 2026-12-06)
**What you see** (Luke: "Yes, after 3 minutes (Recommended)"). After 3 minutes with no mouse move, key, wheel, touch or scroll,
the sky pulls back four steps (about 2 s) and travels on to the nearest sun not yet seen (FIND's NEXT). While still untouched it
goes on to the next one every 60 s (the coordinator's default, 2026-12-06). Any touch stops it at once, mid-pull too.

**Never:** while the tab is out of sight, while the loading screen is up, under reduced motion, on another background, or while
a room's window is open, a video is in the player, the music plays, or any sound or video plays on the page. Never in a test
browser unless it sets localStorage `debaser.idle.drive` (a number in it, 1000 ms or more, is the drive's own shorter wait).

**How.** The rules are `app/lib/ui/idle-tour.ts` (pure); `app/components/IdleTour.tsx` watches the page and sends the sky only
what it already understands (`zoom-out`, then `next`). Proofs: `Temp/check-sky-ease.cjs` and `scripts/drive-starfield-default.cjs`
parts D and E.

### R1201-40 push 3, SKYLINE and ATMOSPHERES (2026-12-02)
Luke, 2026-12-01: "for the starfield, make it so that zooming with lods is much cooler with a slighly rippling or bouncing
affect and an eye adjusting affect, make it so planets have atmospheres and you can zoom up real close this is where the lods
take most affect, they load in ripples kind of/". This push is the second half of that sentence; push 4 is the ripple, the
bounce and the eye adjusting.

**His answers (2026-12-02, through the coordinator):** to "how close can you zoom on a planet?": "Skyline (Recommended)"; to
"how thick should planet atmospheres look?": "Thin, thicker on giants (Recommended)".

**What you see now** (`sim.ts`: `SKYLINE`, `zoomLeast()`, `LIMB_FROM`, `projectNear()`, `facingFrame()`; `closeup.ts`:
`airOf()`, `bandedDisc(..., air, cap)`):
- **Following a planet, the wheel goes past the old nearest zoom (0.2)** and stops when the camera is 1.1 of the planet's radii
  from its middle. On the way in the view tips up, so the planet's curved edge ends a third of the way down the screen with space
  above and the planet filling everything below, like standing just over its horizon. Rolling back out undoes it. A sun still
  stops at 0.2. A window closing (more bare desk to fit into) never takes the camera inside the planet.
- **Close up it is drawn at its true size**: from four radii in, the planet is drawn as big as a ball that near really looks,
  blended in so nothing jumps; farther out it is drawn as it always was. Small planets no longer vanish when you come very close.
- **Lit as what you really see**: close up only the cap of the ball nearer than its horizon is visible (from 1.1 radii, about
  25 degrees of it), and it is lit as that cap, facing its sun. So when it is day under you the ground is lit and the air glows
  along the skyline; at night the ground is dark and so is the skyline, unless the sun is just under the horizon.
- **Atmospheres**: giants (radius over 0.5) have the thickest air (3 to 5% of the radius, the bigger the thicker), the middling
  banded planets thinner (1.7%), the small rocky ones a hairline (0.8%) or none at all (about half of them). Drawn only once it
  is at least three quarters of a cell thick on the screen, so a planet seen from afar looks as it did. Where drawn: a rim
  against space on the side toward the sun, in three stepped shades of the planet's own colour paled, dithered only where it
  fades out; a lit haze just inside the edge on the sunny side; a thin, dim twilight band where day turns to night. The rim only
  lands on empty sky, so stars behind it show through.
- **Unchanged:** no settings row, no saved setting; the bracket round the sun stays small (Luke, 2026-12-02: "Keep it small
  (Recommended)").

**Proof** (`Temp/check-starfieldplus-skyline.cjs`, called from `Temp/check-starfieldplus.cjs` as 5k): a big planet rolled all
the way in passes 0.2, stops 1.1 radii out, reaches past the screen's edges with its edge a third of the way down, fills the
bottom row and leaves the top row mostly space; a sun stops at 0.2; with a window gone the camera stays outside; a small planet
SKYLINE close is drawn and fills the lower screen; ten big planets at SKYLINE: every one whose sun is up over its skyline has its
air glowing there, every one whose sun is down a dark skyline, day under the camera lights the ground, night darkens it; the air's
thickness by size; the rim on the sunny side only, three shades, the haze, the twilight band, nothing black added, air thinner
than a cell not drawn, stars behind the rim kept. `Temp/prove-p3.cjs` breaks it eleven ways (the wheel stopping at 0.2, no
floor on the camera distance, no tip, the near plane clipping, no true size, the rim on the night side, air however thin, every
small planet with air, lit in the tipped camera frame, lit as half the ball, no twilight band) and each is caught. Pictures:
`Temp/p3-look.cjs` (a giant, a middling and a small planet at zoom 1, 0.2, half way and SKYLINE, and a giant in daylight).

### R1201-40 push 4, BOUNCE, RIPPLE and EYE ADJUSTING (2026-12-02)
The first half of Luke's sentence (push 3 above): "zooming with lods is much cooler with a slighly rippling or bouncing affect
and an eye adjusting affect ... they load in ripples kind of/".

**His answer (2026-12-02, through the coordinator):** to "how much should the zoom bounce when you roll the wheel?": "Gentle
(Recommended)" (about 4%, settled in about 0.6 s).

**What you see now** (`zoomfx.ts`, new; `sim.ts`: `Visit.shown`, `Visit.swing`, `state.rungs`, `state.eye`, `EYE_GAP`):
- **BOUNCE:** a roll of the wheel sets where the zoom is going at once; the camera follows on a gentle spring, so one roll goes
  about 4% past and settles back in about 0.6 s. However far a roll (or a string of rolls) goes, never more than 4% past. The
  limits (SKYLINE, the PULL-BACK's end) are where it is going, so the spring only swings round them briefly. Everything that
  decides what is drawn (the PULL-BACK, the far stages, which planet is followed) reads where the zoom is going, not the swing.
- **RIPPLE:** every sun and planet drawn has its level of detail (a sun's surface close up; a planet's bands, its true-size
  close look, its SKYLINE look), chosen from where the zoom is going with 5% of slack either way, so the bounce's swing never
  flips a look twice. When a body's look changes it spreads from its middle over 0.4 s: inside a ring the new look, outside it
  the old, and a lighter seam at the ring's front. The ring crosses only what is on the screen (at SKYLINE, the planet's middle
  is far under the screen, and the ring still takes the whole 0.4 s to cross what is seen). A body covering more than a quarter
  of the screen ripples by its seam alone (drawing it twice there would cost too much). A body not drawn for half a second is
  seen fresh next time, with no ripple; the free bodies of POWERS and bodies under 2 cells never ripple.
- **The far stages ripple too** (the coordinator, 2026-12-02: "The far stages' hand-over ripple: YES, include it ... if it
  holds the 8 ms budget"): zoomed onto a system, each far system's look (HALO, SPARK and its glint, the whole system) follows its
  size on screen from the middle out: one near the middle catches up in a few hundredths of a second, one at the edge in about
  a third of a second, so a roll's hand-overs spread across the sky as a ring. Out of a visit, under reduced motion, after a
  pause, or the first time a system comes on screen, each is as it is at once. Only the look follows: where it is and whether it
  is drawn never lag. What it costs, measured on the gaming PC (Ryzen 5 3600; the sky is drawn by the processor, so no graphics card is
  involved) at 1920 x 1080 in the PULL-BACK with the wheel rolled every half second, on and off in turn: nothing measurable
  (median 15.9 against 16.4 ms a picture, the slowest twentieth 19.1 against 19.9).
- **EYE ADJUSTING:** only while zoomed onto a system (the eye is for zooming). The screen suddenly much brighter (zooming into a
  lit giant, a sun close up): the picture dims
  one to three steps at once and comes back a step at a time over about 1.2 s. Suddenly much darker (pulled back out of a bright
  close-up): it starts two to five steps dim and brightens in over about 1.5 s. Measured as how many times brighter or darker
  (1.3 times is noticed), so it works on a screen that is mostly black; a change has to last two drawings, so one bright frame is
  not a glare; a slow change (under about 1.5 times a second) never adjusts it. It never flashes: the brightness changes at most
  once every 0.2 s, down or up (the coordinator, 2026-12-02: "Keep any change to at most one per 0.2 s in both directions, so it
  stays far under three flashes a second"); light flickering every frame waits out the 0.2 s. The far stages' cells are left as drawn, so the distant stars keep their floor of light. A tab
  asleep or the still sky starts it afresh. Out in the wide view and in RUSH it never adjusts (a full rush's light swings between
  suns several times a second, and adjusting to it kept the rush dimmed nearly the whole time); a dimming begun goes on back up
  a step at a time, so leaving a system never flashes.
- **Under reduced motion none of the three runs:** the camera is where the roll set it, looks change at once, no exposure.
- **Unchanged:** no settings row, no saved setting.

**Proof** (`Temp/check-starfieldplus-zoomfx.cjs`, called from `Temp/check-starfieldplus.cjs` as 5l): one roll overshoots
3.8% and is within 0.05% at 0.6 s; a big jump never past 4%; reduced motion is there at once; in the engine a roll changes
where it is going at once and the camera follows, resting where the roll set it; the ring half way (new inside, one seam
cell, old outside), the same look shows only the seam, a ripple done is the new look; at SKYLINE the seam is half way up the
screen half way through; a body over a quarter of the screen is drawn once; a planet rolled from 4.1 to 4.95 cells (the bounce
carrying it past the 5-cell edge) does not ripple, rolled to 6 ripples once from its first step, rolled back to 4.9 stays
(the slack); mid-ripple its middle is new and its edge old; still: no ripple. The eye: a slow brightening and a slow darkening
never adjust it, one bright frame does not, the measured real zooms (0.17 to 0.37 of light in 0.6 s into a giant; 0.23 to 0.09
in 1 s pulled back out) do; suddenly bright it dims at least 2 steps and is back in 1.0 to 1.4 s; suddenly dark at least 3 and
back in 1.33 to 1.67 s; five hostile lights (flicker every 1, 2 or 3 frames, big jumps, noise; 3000 drawings each) never
change it twice within 0.2 s, though they move it over 100 times; the far stages: a frame after a roll a system at the middle
is far further on its way than one at the edge, every one on its way and none there yet, all there within 1.5 s, and under
reduced motion at once; a gap and reduced motion start it afresh; not zoomed onto a system, light
swinging six times over never adjusts it, and a dimming begun comes back a step at a time; a full rush in the engine (600
drawings) never dims it; dimmed in the PULL-BACK the far stages' stars keep their light. AFTERGLOW's pinned prints of four sequences in motion were re-taken: with BOUNCE, RIPPLE,
the slack and the eye switched off in a copy of the compiled code (`Temp/p4-neutral.cjs`) all four come back as they were, dot
for dot. `Temp/prove-p4.cjs` breaks it 23 ways and each is caught. Speed, on the gaming PC (Ryzen 5 3600, 2026-12-04): a full rush 5.4 ms a frame at 1920 x 1080
(under its 8 ms line); DUST LIGHT 22.6 against 22.7 ms; the far ripple nothing measurable (above). At the defaults push 4
costs what push 3 did; while a followed planet ripples and the eye adjusts, a picture costs about 3 ms more at SKYLINE and
7 ms more at zoom 0.2, for the 0.4 s it lasts (SERVER, 2026-12-02).

## Out of scope
Sound, sharing a background with other people, drawing pictures, 3D Pipes (reads as drawn objects, and heavy), a phone layout
(desktop first; nothing may break at phone width).

## Sources (research, 2026-11-15)
Pavel Dobryakov, WebGL Fluid Simulation (MIT; its knobs and "random splats"): https://github.com/PavelDoGreat/WebGL-Fluid-Simulation ;
GPU Gems ch. 38, fast fluid dynamics: https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu ;
David Li, Fluid Particles: https://experiments.withgoogle.com/fluid-particles ; SandSpiel: https://experiments.withgoogle.com/sandspiel
and https://github.com/MaxBittker/sandspiel ; falling sand, bottom-up order (Noita):
https://80.lv/articles/noita-a-game-based-on-falling-sand-simulation/ ; Gravitational Particle Sandbox:
https://experiments.withgoogle.com/gravitational-particle-system-sandbox ; Tweakpane (point pad, interval, graph):
https://tweakpane.github.io/docs/ and https://github.com/tweakpane/plugin-essentials ; lil-gui: https://lil-gui.georgealways.com/ ;
starfield write-up: https://kaeruct.github.io/posts/2024/08/31/starfield-visualization-js/ ; flashing limits (WCAG 2.3.1):
https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
The die, lock, sway, bounce, morph and ghost-pointer controls are this project's own ideas, not taken from a source.
