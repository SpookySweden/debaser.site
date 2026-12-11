# SPEC: CYCLICAL OMEGA, ONE UNIVERSE (STARFIELD-3, R1206-08) (drafted by the STARFIELD-3 scout, committed by coordinator-1206 2026-12-06)

No interview, by Luke's word. Background material: the scout page `I:\DEBASER\sessions\scouts\R1206-08.md` (the full
inventory of both backgrounds, costs, collisions), the REUSE CARD `I:\DEBASER\sessions\reuse-cards\R1206-08.md`, the
STARFIELD lane's import notes (2026-12-06, quoted under "What may be imported"), `SPEC-starfield-2.md` (CYCLICAL OMEGA
pushes 1-4 as built), `SPEC-backgrounds.md` (STARFIELDPLUS), `SPEC-starfield-descent.md`.

## Luke's words
2026-12-06 ~15:04Z: "okay i love the ideas implemented, but cyclical omega is supposed to be a new itteration of
starfieldplus, i want it to retain the planets and stars and the controls we have there too, if need be put a lot of work
into combining the ideas and the interactability, scale it up to be like universe sandbox 2"
2026-12-06 ~15:08Z: "stop asking for permission regarding cyclical omega, i want it made at full speed autonymously and i
want to take a look when its very good"
So: no questions to Luke on this SPEC. The coordinator settles every choice under those words (D1-D5); the builder settles
the smaller ones and writes them here. "Universe Sandbox 2" is the genre only: nothing of that game's look, interface,
names, sounds or assets; every tool is named in the site's own words, and nothing calls this a recreation.

## Luke's additions (2026-12-06, later; these OVERRIDE anything below that disagrees)
2026-12-06 ~16:58Z: "regarding cylical omega, make sure that like in universe sandbox 2 you can click on a body to edit
its proportions with all the same aspects."
2026-12-06 ~17:00Z: "regarding cyclical omega, ensure it runs well even on poorer hardware, find ways with lods and keeping
necessary things loaded and using the servers ram if that somehow helps, find ingenious enginuitive ways also you mentioned
something about "frozen in point b" i want the simulation to still be running when zoomed in on a system and i want the
process of zooming in to have the same inspiration as we had in starfield plus when loading lods and zooming on a planet"
Settled by coordinator-1206 under those words:
- **D6 EDIT EVERYTHING:** click any body (sun, planet, moon, black hole, added body) and its card lists every property the
  simulation actually uses, each editable live: mass, radius, density (from the two), surface temperature / brightness for
  suns, spin, velocity (speed and direction, drag-to-aim on the body), orbit (distance, eccentricity, inclination, shown and
  set), composition/type (rock, ice, gas, star class, dwarf, hole), atmosphere and rings where the body has them, and its
  moons (add, remove). A change acts at once: a heavier sun pulls harder, a faster planet takes a wider orbit, a body made a
  hole swallows. Units real (from `bodies.ts`), with a plain tip per row. `[ RESET ]` restores the rails exactly. Push 5 is
  widened to this; the original card was mass, radius, speed and orbit only. Our own words and layout: no copied look.
- **D7 NEVER FROZEN INSIDE A SYSTEM:** POINT B's stillness is the COSMOS scale only (the web stops). Zoomed into any galaxy
  or system, orbits, spins and live gravity keep running in every phase, POINT B included. The phase still decides WHAT is
  there (young suns, dwarfs, holes); it never stops the motion. This replaces "POINT B = the galaxy is not stepped" in How it
  works and push 3's "POINT B frames identical inside a galaxy" (that proof becomes: inside a galaxy at POINT B, orbits
  advance and only the cosmos web is still).
- **D8 THE ZOOM FEELS LIKE STARFIELDPLUS'S:** every rung change loads the way STARFIELDPLUS's close-ups and DESCENT do:
  coarse first, then detail refining in place as it arrives (its dithered progressive look), never a blank or a pop. The
  dive (push 2) and system/planet close-ups reuse STARFIELDPLUS's own loading path by import wherever it fits.
- **D9 RUNS WELL ON POORER HARDWARE** (reference machine: the LAPTOP, Ryzen 5 3500U with Vega 8, 5.9 GB: the cosmos, a
  galaxy and a system view each hold 30 fps there at the AUTO step it picks, measured alone and labelled LAPTOP):
  (a) LOD rungs by distance with hysteresis; only the rung in view and its two neighbours are resident; the next rung is
      prefetched in the worker's idle time while the zoom heads toward it; far bodies drawn as cheap stand-ins;
  (b) a frame governor: AUTO steps detail down on measured frame time and back up only after a quiet spell (no flapping);
  (c) KEEP LOADED: generated galaxies and atlases kept in an in-memory LRU in the worker plus IndexedDB, so a revisit is
      instant and a reload doesn't regenerate;
  (d) THE SERVER HELPS (Luke: "using the servers ram if that somehow helps"): everything is a pure function of seeds, so
      SERVER can pre-bake the expensive pieces (the cycle's field, 63-102 ms each; galaxy atlases) once and keep them in
      its RAM (bounded LRU, a disk copy for restarts) behind one small read-only, cacheable route. A weak client fetches the
      bytes instead of computing them; the bytes must equal the local computation exactly (checked), and the client falls
      back to computing locally whenever the route is slow or down. No accounts, no database, no per-user data; rate-limited.
  (e) the graphics-card path where it helps (D4), CPU Barnes-Hut where it doesn't; a hidden tab draws nothing.
- **Who builds what:** CYCLICAL builds (a)-(c), (e)'s wiring, D6-D8 in its pushes. GRAVITY builds (d) as its push 4
  (the route, the server cache and the client fetch-or-compute helper, given the pure functions by CYCLICAL), after its
  three physics pushes. Weak-hardware numbers on the LAPTOP ride every push from 2 on.

2026-12-06 ~16:55Z: "okay make sure most updates that can be easily are applied to starfield and every single one is worked
into the new omega"
- **D10 BOTH WAYS** (replaces D5's "STARFIELDPLUS unchanged" and "STARFIELDPLUS itself gets no editor"; STARFIELDPLUS keeps
  its list entry, gate, defaults and saved knobs, and new things arrive as additions):
  (a) **EVERY STARFIELDPLUS update works in OMEGA, everywhere in it**, not only in the home galaxy: any system in any galaxy
      you dive into gets the same planets, moons, close-ups, DESCENT (into the air, weather, the sky, and the ground of
      DESCENT push 7), MAN-MADE, rings, gas-giant cloud tops, and the same controls and keys. By import of `starfieldplus/`
      modules on per-state instances (R1/R3 shape), never a fork. Standing rule: every STARFIELD push line has an "OMEGA:"
      line (works by import / needs CYCLICAL hookup X / not applicable, why), and CYCLICAL's next push wires any hookup.
      CYCLICAL keeps an "OMEGA parity" list at the end of this SPEC: each STARFIELDPLUS feature, and whether it works in
      OMEGA yet.
  (b) **The OMEGA updates that are easy go into STARFIELDPLUS too.** Easy means: built as a module with no cyclical-only
      dependency, wired by the STARFIELD lane in one small push, within STARFIELDPLUS's frame budget, its pins dot for
      dot with the feature off, and STARFIELDPLUS at rest looks as before unless the feature is used. Expected easy: the
      D6 click-to-edit card on STARFIELDPLUS's bodies; D9 (a) LOD hysteresis, (b) the frame governor, (c) the keep-loaded
      cache, (d) the SERVER pre-bake for its expensive seeded pieces; the hover label (R5); time pause/speed/rewind (from
      `sandbox.ts`, with R7); live-gravity pokes (GRAVITY's `nbody.ts` through R4) behind a SANDBOX key. Not ported (no
      sense outside OMEGA): the cosmic cycle and its phases, the cosmos web, the dive between galaxies.
  (c) **How it is built:** CYCLICAL and GRAVITY write each portable piece with no cyclical-only import and name it in their
      push line ("PORTABLE: X"). The STARFIELD lane takes ports between its own pushes, after the R-requests, one small
      push each, red-first, with an "OMEGA:" line. A piece both use may live in a new `app/lib/backdrops/shared/`; whoever
      builds it first owns it and the other only imports; the coordinator names the owner in the push word.

## The decisions (coordinator-1206, 2026-12-06, under Luke's words)
- **D1 WHERE:** the background stays calm behind the windows, as CYCLICAL OMEGA is today. A full-screen **SANDBOX** mode
  works every control: the windows are tucked away, ESC returns them. It reuses STARFIELDPLUS's FULLSCREEN and HIDE WINDOW
  where it can.
- **D2 COMBINE:** ONE universe. Zoomed out it is the cosmic web running Luke's cycle. Zooming into a knot reaches a galaxy,
  then its stars, then planets, then close-up and DESCENT, with every STARFIELDPLUS control kept. The cycle's phase decides
  what is found there: FRICTION young, bright stars; EVENT HORIZON dying stars and growing holes; POINT B still.
- **D3 POWERS:** all of them, in value-for-cost order: time speed, pause and rewind (so the hour-long cycle can be watched);
  place stars, planets and black holes with real gravity; collisions and merging; select a body to see and edit its
  numbers; follow cam; WATCH THE CYCLE; the hover label. Original design only.
- **D4 SCALE:** a graphics-card path (three.js GPU compute, already installed), with today's dot look as the automatic
  fallback on weak machines.
- **D5 NAMES:** STARFIELDPLUS stays in the backgrounds list unchanged. CYCLICAL OMEGA (id `cyclical`) becomes the combined one.
  (coordinator-1206 briefly told the lanes the opposite, growing STARFIELDPLUS in place under its id; this SPEC's D5 is
  final: the site's default background, its gate, looks and saved knobs stay untouched, and CYCLICAL OMEGA carries
  STARFIELDPLUS whole as its home galaxy, by import.)

## Settled by the scout under D1-D5 (the builder may revise; each says why)
- **Time in SANDBOX is yours; the calm background never leaves the shared clock.** SPEC-starfield-2 fixed "real clock, same
  for all" (Luke, 2026-12-05) and "your pokes are yours and fade back". So: in SANDBOX you can pause, speed, scrub and
  rewind; on leaving, the universe glides back to the shared moment (about 2 s, eased, no cut), and what you changed fades
  back as pokes do. The calm background is always the shared moment.
- **Home always alive, the rest by its stage.** D2 says the phase decides what is found. Read literally for the whole
  universe, there would be no living suns before FRICTION and none at POINT B, which breaks "retain the planets". The rails
  already give every matter dot its own ignite, burn and swallow times, so each knot (and each dot in it) is at its own
  stage of the cycle: diving into a burning dot finds a young bright galaxy, an ash dot a galaxy of dying suns and grown
  holes, a dot already swallowed finds the hole. Whatever the shared phase, some dots are burning (FRICTION to EVENT
  HORIZON) and the hover label says which. Before FRICTION and at POINT B there are none: then a dive finds what the phase
  says (dark-matter threads with no stars yet; or everything still at POINT B), which is Luke's theory, shown, not fixed.
  The **home galaxy** (STARFIELDPLUS's 320 systems, seed 1998) is the knot the view starts in and comes back to, and it
  is **ALWAYS ALIVE** (coordinator-1206, 2026-12-06 ~15:20Z, under Luke's "i want it to retain the planets and stars"):
  the phase layer leaves it neutral in every phase, POINT B included, so its planets and suns never go out. The scout's
  first draft let home follow the cycle; that stays as the one switch in the phase layer, off.
- **Numbers in real units** on the inspector (MASS 1.2 SUNS, RADIUS 0.9 EARTHS, ORBIT 2.4 YEARS, 5,800 K), from what
  `bodies.ts` already holds; the site's type.
- **Only what you touch comes alive** under live gravity, as STARFIELDPLUS does today (an untouched universe runs none of
  it and costs nothing); a LIVE key in SANDBOX turns a whole system or galaxy live on purpose.
- **Crashes keep mass:** slow ones merge (mass and momentum kept), fast ones throw debris that keeps gravity and can fall
  into rings or gather into moons (GPU path; on the fallback, sparks as today).
- **The system editor is folded in:** DESCENT's "Its own SPEC later" editor is this inspector's EDIT. The STARFIELD lane is
  told. One editor (coordinator-1206, 2026-12-06, on Luke's standing OMEGA words and D10): DESCENT's own editor is
  dropped; once EDIT is live it comes to STARFIELDPLUS as a PORT ("PORTABLE: EDIT"), off until opened, pins dot for dot
  when off. EDIT reads bodies through bodies.ts by import and edits only OMEGA's per-state copy.

## What Luke will see
**The calm background (behind the windows, as now).** CYCLICAL OMEGA's cosmic web on the shared clock, the corner readout,
PARALLEL panes, the realm's pulse: as pushes 1-4 built it. New: the **hover label**: with the pointer resting on the bare
desk over a knot, a hole or (zoomed in) a body for half a second, a small line of the site's type beside it names what it
is: `KNOT 41 · FRICTION · 12 SUNS BURNING`, `BLACK HOLE · 3.1 MILLION SUNS · SWALLOWING`, `TEMBA IV · GAS GIANT · 14 MOONS`.
Type only, no box art, gone when the pointer moves. A press on the calm background does what CYCLICAL's POINTER says (push 5
of SPEC-2: FRICTION / BLACK HOLE / IGNORE, folded in here).

**[ SANDBOX ]** (a key in the settings window and on the window's title line; the dock's OS button also brings the windows
back). Every window is tucked away (HIDE WINDOW's mark, the gate's "only the backgrounds" layer); the universe has the whole
screen and every pointer press, wheel and key. Along the bottom, one strip of bracket keys and words in the site's type
(no icons):
- **TIME:** `[ || ]` pause, `[ < ]` rewind (held: runs back through the last two minutes of what you did, merges undone),
  the speed ladder `x1 x10 x100 x1K x10K x100K x1M` (the rails make any speed free), and the **cycle strip**: the seven
  phases in Luke's words as text cells, with your moment marked; drag along it to scrub the cycle ("what if": any moment
  is a formula of seed, cycle and time). `[ NOW ]` glides back to the shared moment.
- **WATCH THE CYCLE:** one key that runs the whole cycle in about a minute from the OPEN MOMENT, the camera pulling back to
  see the web form, burn, be swallowed, go still and zoom into the next; any touch stops it where it is.
- **TOOLS** (what a press does): LOOK (drag pans, wheel zooms, click follows: the default), MOVE, STAR, PLANET, HOLE, WELL,
  NOVA (STARFIELDPLUS's PRESS, the same words), and at the cosmic scale FRICTION and HOLE (CYCLICAL's pointer). With STAR,
  PLANET or HOLE, a press-and-drag aims: the body's predicted path is drawn ahead as a dotted line, and letting go throws
  it. `[ LIVE ]` makes the system or galaxy in view fully live.
- **INSPECT:** click any body (or SHIFT-click while another tool is on): a card at the screen's edge with its name, kind and
  numbers in real units, `[ FOLLOW ]`, `[ EDIT ]`. EDIT turns the numbers into small `[ - ]` / `[ + ]` keys and sliders
  (mass, radius, speed, orbit); an edited body leaves its rails and moves under live gravity; `[ RESET ]` puts it back.
- ESC: clears a chosen body first, then a tool back to LOOK, then leaves SANDBOX (one ESC does one thing, the house rule).

**One universe, zooming (both modes; the calm background zooms only by the wheel over the bare desk, as STARFIELDPLUS does):**
1. **COSMOS:** the web, the whole periodic universe, Luke's cycle. Drag pans (the web is periodic, so it wraps), the wheel
   zooms in where the pointer is.
2. **KNOT:** zoomed into a knot, its matter dots spread apart and each becomes a small dithered smudge of light (a galaxy
   seen from afar), coloured by its potential, lit by its burn, as now; holes lensed.
3. **GALAXY:** rolling in on one dot, it cross-fades into STARFIELDPLUS's PULL-BACK picture (the whole cloud as a disc of
   coloured stars, the far stages), at that dot's stage of life. From here it is STARFIELDPLUS: roll in to a system, FIND,
   FOLLOW, close-up suns, SKYLINE, DESCENT into the air and down to the ground, MAN-MADE, every knob.
4. Rolling out at the far end of the PULL-BACK (where STARFIELDPLUS holds today) keeps going: the galaxy shrinks back into
   its dot in the knot, then the web. ESC from a galaxy's open sky climbs one rung.
What the phase shows inside a galaxy: OPEN MOMENT to DARK MATTER: no suns, faint threads of dark matter only; FRICTION: most
suns young, hot, bright (blue-white), few holes; EVENT HORIZON: suns redden and dim, a growing share are dead white dwarfs
(STARFIELDPLUS's own DWARF), more and bigger black holes swallowing whole systems; POINT B: everything still, only holes;
the turn: the zoom carries you out to the next cycle.

**The settings window** carries every STARFIELDPLUS knob (its six tabs, imported from `STARFIELD_PLUS_DEF`, the same words
and tips) plus CYCLICAL's CYCLE tab (CYCLE, PARALLEL, SPREAD, PBH SPREAD) and LOOK's DETAIL, READOUT, and a SANDBOX tab
(SCALE: AUTO / CARD / DOTS, the GPU choice; SCENES). One GRID for both.

## How it works (for the builder)
- **One engine, `cyclical`, wrapping two.** The combined engine (CYCLICAL's files) holds a cosmos state (today's cyclical
  state) and, when a galaxy is entered, ONE STARFIELDPLUS `StarState` made with that galaxy's seed. It routes step, render,
  press, wheel, keys and actions to the rung in view; during a hand-over it draws both once each at a cross-fade, never
  longer than the hand-over (about 1.2 s). Only one galaxy state exists at a time (so STARFIELDPLUS's module-level scratch,
  `drawnBy` and flight smoothing, which assume one sky a thread, stay safe: STARFIELD lane's item 2).
- **A galaxy's seed** from (cycle seed, cycle number, dot index); its stage from that dot's rails fate at the moment.
  `makeUniverse(seed)` already takes a seed; the home galaxy is seed 1998 (STARFIELDPLUS's `UNIVERSE_SEED`).
- **The phase layer:** the stage becomes values laid over the reader's own (as the store's EASED layer does): BLACK HOLES
  up through EVENT HORIZON, SYSTEMS of living suns down, GLOW down, plus the per-state `age` hook (request R3) for sun heat
  and dwarfs. POINT B = the galaxy is not stepped (truly still), as the cosmos already is.
- **Time:** sim time (rails, gravity, cycle) is split from flight time (camera), so x1M never flings the camera (request
  R7). Rails jump straight to any time. Live bodies: a leapfrog integrator (kick-drift-kick, softened), substeps capped per
  frame; past the cap the speed shown drops to what is really simulated (the strip says so) rather than breaking orbits.
  **Rewind:** a snapshot ring of the live bodies, one a second for two minutes (merges and crashes undone exactly within
  that window; the `[ < ]` tip says so). The cosmos rewinds for free (rails).
- **Live gravity:** CYCLICAL's own pure `cyclical/nbody.ts` (all-pairs on the CPU to ~1k bodies; an octree, Barnes-Hut,
  beyond), called through a stepper hook in `powers.ts` (request R4), so STARFIELDPLUS's own drawing of free bodies,
  collisions and sparks keeps working and STARFIELDPLUS itself is unchanged (hook unset).
- **The graphics-card path (D4):** three's `GPUComputationRenderer` (installed, MIT) on a hidden WebGL2 OffscreenCanvas
  inside the worker, after three.js's protoplanet example (all-pairs gravity and merging in a fragment shader; source
  named in a comment). It never draws the picture: (a) live bodies' positions are read back one frame late and drawn as
  today's cells; (b) for the cosmos's millions-of-dots look, the card splats dots into a density grid at the cell size and
  that grid is read back and dithered by the existing CPU picture, exactly as the goo is drawn now. So the dot look is the
  same on both paths. **AUTO** chooses: card if WebGL2 + `EXT_color_buffer_float` in the worker and its measured frame
  beats the CPU's; otherwise today's CPU path at today's counts. Over budget, AUTO steps down (fewer bodies, then the CPU
  path) and never climbs back in the same visit (CYCLICAL's ladder, STARFIELDPLUS's PRESENTABLE). WebGPU: not now.
- **Coordinates:** nested frames (cosmos > galaxy > system > planet), Float64 on the CPU; anything on the card in a local
  frame (float32).
- **Saving:** knobs through the store as every background's (only moved knobs; the row must stay inside `ROW_ROOM` 3400
  bytes with every knob of the combined window moved: measured in the last push). Scenes (a sandbox setup) in IndexedDB
  under CYCLICAL's own database name (never STARFIELDPLUS's `debaser-starfieldplus` atlas: item 4). The combined universe
  keeps its own ATLAS of visited systems, keyed by galaxy seed and system, in that same own store. No database change.

## What may be imported, and the requests to the STARFIELD lane
The STARFIELD lane (local_24c2f2e4) owns `app/lib/backdrops/starfieldplus/*` and `scripts/drive-starfieldplus.cjs`;
anything inside is imported, not changed, unless it agrees. Its notes, 2026-12-06:
- **Safe to import as they are:** `bodies.ts`, `universe.ts` (`makeUniverse`, seeded), `def.ts` (`STARFIELD_PLUS_DEF`),
  `layers.ts`, `stages.ts` and `zoomfx.ts` functions, `ground.ts` drawing, `air.ts` `airSky`, `climate.ts` functions (one at
  a time), `lensing.ts` (already imported).
- **Never toggle the module gates** (`AIR.on`, `GROUND.on`, `WEATHER.on`, `LAYERS.on`, `SKY.on`, `STAGES.on`, `CLOSE`,
  `LENS`, `SPRING`): they are shared by every importer in a thread. A per-state version is a request.
- **Never push into `universe` / `holesOut`** (THE universe, indexed by the atlas); build other galaxies with their own maker.
- **Not STARFIELD's and not to edit:** `closeup.ts`, `photo.ts` (shared with ANDROID), `knobs.ts`, `sheet.ts`.
- sim.ts, ground.ts and climate.ts change most often (DESCENT 7b, `arrive`, R1205-19/18/20): import, never copy.
**Requests (each small, each gated so STARFIELDPLUS's pins stay dot for dot; the lane takes them between its pushes):**
- **R1 a universe per state:** `newStars` takes the systems (and holes) to use, default THE universe; the atlas is passed
  in (or off) per state. Needed by push 2.
- **R3 an `age` per state** (0 young ... 1 spent, undefined = as now): sun heat toward red, a share of suns DWARF, holes
  larger. Needed by push 3 (until then the values layer alone).
- **R4 a stepper hook in `powers.ts`** (`sb.stepper`, unset = today's step) and a per-state free-body cap (MOST_FREE 160 is
  module-wide). Needed by push 4.
- **R7 sim time split from flight time** (today `values.time` scales the orbits AND the drift, `stepStars` line ~499), and
  time 0 / very large time safe. Needed by push 1's galaxy half and push 4.
- **R5 hover data:** the body under a cell without a click (`bodyUnder` exists; exported read-only). Push 1.
- (R2, per-state flight smoothing and scratch, only if two galaxy states ever share a frame: this design avoids it.)
If a request can't land in time, the push ships without that part and says so; nothing in `starfieldplus/` is forked.

## Budget (labelled by machine, measured ALONE through heavy-step)
- **The calm background, cosmos view:** CYCLICAL's own: median 4 ms, 95% 6 ms at 1366x768 (456x256 cells) on SERVER, CPU path.
- **The calm background, inside a galaxy:** STARFIELDPLUS's DESCENT ceilings on SERVER at 1366x768: OPEN 9.30, RUSH 10.45,
  SYSTEM 7.05, SKYLINE 9.39 ms (today 5.30 / 6.45 / 3.05 / 5.39); the wrapper adds at most 0.5 ms.
- **A hand-over** (cosmos <-> galaxy, about 1.2 s): no frame over 12 ms on SERVER.
- **SANDBOX:** it is the thing in front: median 8 ms, 95% 12 ms on SERVER on the CPU path with 1,000 live bodies; the card
  path judged on the gaming PC (RTX 3060) and the LAPTOP (Ryzen 5 3500U, iGPU), never on SERVER (software graphics).
  Body counts promised only after the LAPTOP measurement (estimates: CPU all-pairs ~1-2k, octree ~10k, card several
  thousand on an iGPU, far more on the 3060).
- Page main thread unchanged (everything on the background thread). Memory under 80 MB in SANDBOX.
- Fallback ladder as above; a hidden tab draws nothing; reduced motion: one still frame, the hover label and the inspector
  still work, SANDBOX's time keys do nothing.

## The pushes, in order (each live on its own; Luke looks when the coordinator calls it very good)
Every push: red first (planted bugs, each caught), `verify`, `checks:changed`, capture + audit for visible ones, drives on
the gaming PC through heavy-step (mock data), frame budget ALONE and labelled, push line to the coordinator, push on the
coordinator's word, `deploy-status`, `npm run read`, `docs/STATE.md`.

1. **SANDBOX and TIME on the cosmos, the hover label (M).** The [ SANDBOX ] key, windows tucked away, the bottom strip,
   ESC's order, the dock bringing windows back; pause, speed ladder, cycle strip scrub, `[ NOW ]` gliding back, WATCH THE
   CYCLE; the cosmos camera (pan with wrap, wheel zoom to KNOT with the smudge rung); the hover label on knots and holes;
   CYCLICAL's POINTER (SPEC-2 push 5) on the calm background.
   **Proof:** `Temp/check-cyclical.cjs` new section: a scrubbed moment equals the rails' moment; pause is still frame for
   frame; leaving SANDBOX lands on the shared moment within 2 s and no frame-to-frame change over a set bound; WATCH THE
   CYCLE passes all seven phases in order in about a minute; the label's words for each phase and for a hole. A drive:
   SANDBOX in and out (windows hidden, back, ESC order, the dock), the strip's keys, the label appearing after the rest and
   going on a move. Cosmos frame within 4/6 ms on SERVER at KNOT zoom. Red first: scrub off the rails, ESC leaving at once,
   the label shown while moving, the glide cutting.
2. **The dive: galaxies with every STARFIELDPLUS control (L).** The combined engine wrapping one `StarState` (R1); seeds per
   dot; KNOT -> GALAXY cross-fade into the PULL-BACK picture and back out from its far end; every STARFIELDPLUS knob in the
   window (imported def, one GRID); press, wheel, keys and actions routed by rung; the hover label on suns and planets (R5);
   its own atlas store.
   **Proof:** the home galaxy (seed 1998, phase layer neutral) draws STARFIELDPLUS's pinned pictures dot for dot through
   the wrapper (`check-starfieldplus` prints reused, not copied); a dive and a climb-out land on the same dot; two dots give
   two different galaxies, the same dot the same galaxy on every machine; hand-over frames under 12 ms and their biggest
   change under a set bound; STARFIELDPLUS's own background unchanged (its checks green, its atlas untouched). Drive: dive,
   FIND, FOLLOW, SKYLINE, DESCENT to the ground, climb all the way out to the web. Red first: wrong seed, gates toggled
   globally (caught by STARFIELDPLUS's own pins), atlas written to STARFIELDPLUS's store, a hand-over that cuts.
3. **The phase decides what is there (M).** The values layer plus R3 (`age`): FRICTION young bright suns, EVENT HORIZON
   dying suns, dwarfs and growing holes swallowing systems, POINT B still, before FRICTION threads only; the realm's pulse
   in a galaxy's holes too; the readout names the scale (`COSMOS`, `GALAXY`, `SYSTEM`, `PLANET`) after the phase.
   **Proof:** counts by phase (share of hot suns falls, dwarfs rise, hole mass never falls, none before FRICTION); POINT B
   frames identical inside a galaxy over ten seconds; a dot's galaxy matches its own rails stage, not the shared phase.
   Red first: phase ignored, holes shrinking, POINT B stepping.
4. **Real gravity, aiming, rewind, collisions (M).** `cyclical/nbody.ts` (leapfrog, softening, all-pairs to the CPU cap)
   through R4; STAR / PLANET / HOLE / WELL / NOVA / MOVE in SANDBOX with the dotted predicted path; `[ LIVE ]`; the
   snapshot rewind; merges keeping mass and momentum; follow anything (added bodies and holes too); time speed through R7.
   **Proof:** momentum kept to a set tolerance over 10,000 steps, energy drift bounded; the predicted path matches the
   flight within a set error for 10 s; rewind returns to a snapshot exactly, a merge undone; x1M never moves the camera;
   SANDBOX frame 8/12 ms with 1,000 live bodies on SERVER. Red first: Euler instead of leapfrog (energy), rewind skipping a
   merge, the path drawn from the wrong start, camera scaled by sim time.
5. **INSPECT and EDIT (M).** The card in real units from `bodies.ts` (period, temperature, speed worked out); EDIT's keys and
   sliders; an edited body set loose; `[ RESET ]`; the label and card on added bodies.
   **Proof:** the card's numbers match `bodies.ts` and the rails for ten bodies across the five odd systems; an edit changes
   the orbit as gravity says (a heavier sun, a faster year); RESET restores the rails exactly. Drive: click, card, edit,
   follow, reset. Red first: units wrong, edit not setting loose, reset leaving drift.
6. **Scale (L).** The octree (CPU, beyond ~1k); the card path in the worker (`GPUComputationRenderer`, protoplanet
   pattern); AUTO choosing and stepping down; galaxy collisions (`[ THROW A GALAXY ]`: a second galaxy's stars into this
   one); debris that keeps gravity and forms rings and moons; the cosmos's denser dot look by the card's density grid.
   **Proof:** CPU and card give the same positions within float tolerance for 1,000 steps at 512 bodies; AUTO falls back
   with WebGL2 forced off and under a 4x slowed processor, and stays down; frame numbers on the gaming PC and LAPTOP,
   labelled; the picture identical in look (same dither, same inks) on both paths at the same moment within a set count of
   cells. Red first: no fallback, AUTO climbing back, readback a frame wrong.
7. **SCENES, the window and the finish (S-M).** Save and load a setup in this browser; the settings window whole at 1366x768
   (`drive-settings-sheet`) with every tab; the account copy inside `ROW_ROOM` with every knob moved; reduced motion; 390
   wide one look; a speed pass. **Proof:** the checks for each; `docs/STATE.md`.

## File ownership
- **CYCLICAL lane (local_5fb73819) builds it:** `app/lib/backdrops/cyclical/*` (the combined engine; new `nbody.ts`,
  `octree.ts`, `gpu-gravity.ts`, `sandbox.ts` for the time and tools, `phase-layer.ts`), `CyclicalReadout.tsx`, new
  `app/components/backdrops/SandboxStrip.tsx` and `InspectCard.tsx`, their globals.css block, `Temp/check-cyclical*.cjs`,
  `scripts/drive-cyclical.cjs`.
- **STARFIELD lane:** `starfieldplus/*` and its drive; requests R1, R3, R4, R5, R7 through it.
- **Shared hookup files, one push at a time and named in the push line:** `CanvasBackdrop.tsx` (SANDBOX taking every input,
  the hover rest), `engine.ts` (an optional `hover` and `wheel` route if needed), `backdrop.worker.ts` (the hidden WebGL2
  canvas), `BackdropSettingsWindow.tsx` and `sheet.ts` (the [ SANDBOX ] key, a longer window), `site-hidden.ts` / the gate's
  layer (tucking windows away), `store.ts` (nothing expected), `registry.ts` (nothing: `cyclical` is already there).
- **Untouched:** STARFIELDPLUS's list entry, defaults, gate, idle tour, PRESENTABLE, profile looks (D5).

## Risks
- **Speed:** STARFIELDPLUS's calm sky already runs 5.3-6.5 ms on SERVER; the wrapper must add next to nothing and never
  draw both engines whole outside a hand-over. SANDBOX gets its own budget; the card path can't be proved on SERVER.
- **Scope:** three L pushes and four M/S. Each push is useful on its own; push 6 is the one to cut first if time runs out.
- **The STARFIELD lane's queue:** R1/R3/R4/R5/R7 land between its pushes (DESCENT 7b, `arrive`, weather TIME, sky sound,
  storms). A late request delays its push's part, never forks sim.ts.
- **Shared module state:** gates and scratch are per thread; one galaxy state at a time; never toggle a gate; checks that
  flip gates must run the combined engine in its own process.
- **The real clock:** SANDBOX time is yours and glides back; the calm background never leaves the shared moment.
- **Rewind honesty:** exact only inside the snapshot window (two minutes); the tip says so.
- **Precision across scales:** nested frames; Float64 on the CPU; local frames on the card.
- **Art:** particles, fields, dithers, dotted paths and light only; the strip and card are type and bracket keys, no icons;
  no silhouettes of anything (DESCENT's "lights and trails only" holds); any emblem is a slot for Luke. Genre only: no names,
  layout or look from Universe Sandbox 2.
- **Saving:** scenes never in the 4096-byte shared row; an account copy of scenes would be a database change (Luke's OK).
- **Reduced motion / phone:** a still frame with the label and card working; desktop first, 390 wide only not broken.

## Later, not in this SPEC
- WebGPU compute (bigger counts) once it is on every browser the site serves.
- Sharing a scene with another person (needs a table: database change).
- Sound for the sandbox (`app/lib/audio/**` is another lane's).
- The simulator game feeding planets (R1204-03, Luke: later).

## Physics core (as built, the GRAVITY lane, 2026-12-06; nothing wired yet: CYCLICAL's push 4 and 6 hook it in)
- **`cyclical/nbody.ts`** (push 4's engine). A world of live bodies (Float64, 3D, ids never reused) with a `forces` hook.
  Leapfrog (kick, drift, kick), softened, on a **fixed step** (default 1/60 s) with the rest of each frame carried. So the
  same throw flies the same way at any frame rate, and the dotted aim line (`predictPath`, the same step) is the flight:
  exact up to 64 bodies; beyond that only the thrown body moves through the others' pull, 5e-6 off over 10 s in the
  check. A frame stops at 8 steps and at a **5 ms processor budget** (the next step starts only if it still fits), and
  returns the speed it really simulated. Merges keep mass and momentum (centre of mass, size by volume, a hole stays a
  hole) and leave events for sparks. The snapshot ring (1 s, 120 kept) restores exactly: merges undone, and the replay is
  identical number for number. Every path (CPU pairs, octree, card) wears one `Gravity` shape: add, remove, set,
  advance, snapshot, restore, positions out, takeEvents.
- **`cyclical/octree.ts`** (push 6's CPU half). Barnes-Hut as a `forces` hook. It walks once per leaf, over bodies packed
  in tree order, and opens a cube unless it is farther than size/theta plus how far its mass sits off its middle.
  Theta 0.5 on a clumped 2,000-body scene: force within 0.12% (median) and 1.2% (99th percentile) of all pairs (check
  bounds 0.5% and 2%). `pairsOrOctree` uses exact all pairs up to 1,024 bodies.
- **Measured** (physics only, nothing drawn, labelled): 1,000 bodies, one all-pairs step is **4.2-4.5 ms on SERVER
  (i5-8500) and 4.2 ms on the LAPTOP (Ryzen 5 3500U)**. SERVER at x1 (one step a frame): median 4.2 ms, 95% 10.4 ms with
  the site and other lanes running beside it. The pair loop's cost is its square root and division (packed and one-sided
  loops measured the same), so in JavaScript **about 1,000 live bodies at x1 is the CPU's ceiling** within SANDBOX's
  8 ms. Faster speeds drop to what fits and say so. Octree on the GAMING PC (Ryzen 5 3600, sharing with two other jobs):
  4,000 bodies 30-61 ms a step against 73-177 ms for all pairs, 8,000 bodies 88 against 310 ms (theta 0.7 is about half
  of 0.5). So the CPU octree serves big scenes at a slower simulated speed, not real time at 10k. **Real-time scale is
  the card path (push 3 of this lane, `gpu-gravity.ts`).** The SPEC's estimate "octree ~10k" does not hold in JavaScript.
- Proof: `node Temp/gravity/prove.cjs nbody|octree`, one call each: red with no module, every planted bug caught by its
  named assertion (Euler, merge without momentum, rewind leaving a merge, aim line from the wrong start, cap ignored;
  centre instead of centre of mass, theta ignored, a split losing bodies), green. Check: `Temp/check-cyclical-nbody.cjs`.
  Bench: `Temp/gravity/bench-nbody.cjs` (`--alone`).
- **`cyclical/gpu-gravity.ts`** (push 6's card half, push 3 of this lane). `gpuGravity(world)` wears the same `Gravity`
  shape. It is built on three's own `GPUComputationRenderer`, after three.js's GPGPU protoplanet example, on a hidden
  WebGL2 OffscreenCanvas, so it also runs in the backdrop worker. One texel per body. Each step is a few full-screen
  passes: drift, half kick, all-pairs pull, half kick. With merges on, two more: each body finds its eater (the heaviest
  heavier body it touches), then the merge, which keeps mass and momentum exactly. In a chain (A eats B while B eats C)
  C waits and merges the next step only if it still touches: one of nbody.ts's own outcomes, since it takes touching
  pairs in sweep order. The rules match nbody.ts, in float32 against a float64 origin. While paused, the caller keeps
  calling `advance` at speed 0 (it collects the last frame and its merge events).
  - **Readback is exactly one frame late:** each frame first collects what the last one computed, through a pixel
    buffer, then runs its own passes. An edit or a snapshot collects the frame in flight first, so the CPU copy is
    exactly the card's state.
  - **Fallback:** `probe()` false (no WebGL2 with float colour buffers), a card that won't start, or a lost context gives
    the CPU path (all pairs, octree past 1,024 bodies) on the same world, with `reason` saying why. A context lost
    mid-frame is noticed on the next call (the context is asked, not only its late event): the frame in flight is
    dropped, the clock is put back to the last frame read, and the CPU works that frame again. `dispose` lets go of the
    context at once (browsers keep about 16).
  - **Rewind on this path:** go through `gravity.snapshot()` and `gravity.restore()`, not `ringTick` straight on the
    world.
  - **Not built:** the density-grid splat for far-off dust (drawing can use `positions()`). Frame times on the real
    card are not measured yet.
  - **Proof:** `node Temp/gravity/prove.cjs gpu`, in Chrome on SwiftShader (`Temp/gravity/check-gpu-gravity.cjs`). It is
    red with no module, and seven planted bugs are each caught: no fallback, readback in the same frame, drift without
    the half kick, a merge dropping momentum, a lost context not asked about, the clock not put back, dispose keeping
    the context. Green:
    - card and CPU agree within 4e-4 over 1,000 steps at 512 bodies (bound 2e-3, scene 20 across);
    - every frame matches the CPU's previous frame, and the nearest wrong frame is 3.8e-2 away;
    - probe false gives the CPU's numbers exactly;
    - merges of two bodies and of three at once keep mass and momentum, and a hole eating a heavier sun keeps the sun's
      id and becomes a hole;
    - a restore undoes a merge and the replay repeats 120 frames bit for bit;
    - add, set and remove land before the next step;
    - a context lost mid-frame: the very next advance is on the CPU, its clock exactly the CPU's after 40 frames, the
      bodies within 1.7e-5; after `dispose` the context is lost at once.
  - **On a real card** (`node Temp/gravity/bench-gpu.cjs`, the gaming PC alone, RTX 3060 through ANGLE D3D11, frames
    at 16.7 ms, one step a frame, merges on). One `advance` in a real frame (median, 95%), and reads still not done one
    frame later:
    - 512 bodies: 0.50 ms, 0.60 ms; 0 of 120 late.
    - 4,096 bodies: 0.60 ms, 0.80 ms; 0 of 120 late.
    - 16,384 bodies: 1.40 ms, 1.90 ms; 4 of 60 late (that read waited).
    - Back to back with no frame between (the card's own pace): 0.93, 4.76 and 10.14 ms a frame.
    - For CYCLICAL's wiring: at the top size a read may still be one frame late (and then waits); this is expected,
      as every read is collected one frame late already, so the drawing must take the world as of the frame before.
- **THE SERVER HELPS** (D9(d), push 4 of this lane; reuse card `docs/catalogue/cards/R1206-08-bake.md`). SERVER bakes
  the deterministic seed fields once, keeps them, and hands every visitor the same bytes, so a slow machine downloads
  in a moment what would take it seconds. Nothing is wired yet: CYCLICAL's cycle field and galaxy atlas join
  `shared/bakers.ts` as kinds when it sends them; until then a stand-in kind (`standin`, smooth float32 noise) proves
  the pipe.
  - `app/lib/backdrops/shared/bakers.ts` (PORTABLE): each kind is a pure function from a key to bytes, built so every
    engine gives the same bits. A key is `v<version>-<rest>`, so the version is in the address.
  - `app/api/omega/bake/[kind]/[key]/route.ts` gives:
    - 200 with the bytes, `Cache-Control: public, max-age=31536000, immutable`, and `X-Bake-Sum` (FNV-1a);
    - 400 for an unknown kind, a bad key, an old version or another spelling of a key (`v01-`, `05`): each bake has one
      key, so one cache entry and one URL;
    - 403 from another site's page;
    - 429 past 60 a minute or 600 an hour from one address;
    - 503 when 8 bakes already wait.
  - `app/lib/backdrops/shared/bake-cache.ts` (server only):
    - Memory tier: 96 MB, BROWSER's `createCache` with no expiry. A bake over 12 MB lives on disk only.
    - Disk tier: 512 MB, the oldest out first, in **`OMEGA_BAKE_DIR`** (an environment variable; default: the system's
      temp folder, `debaser-omega-bake`, made if missing, and tried again if it can't be made yet). A file is written to
      a side file, then renamed into place. Only the cache's own file names are counted, trimmed or cleared, so the folder
      may hold other things.
    - Baking runs inline, one at a time, with at most 8 waiting. Next.js documents a server `new Worker()` only as left
      unbundled, which would need its own build step, so there is no worker.
    - Pre-baking: after a real request, the next keys of that kind, one at a time, only while the queue is empty and
      the processor is under 80% busy over the last second (sampled each second from the first ask; unmeasured counts as
      busy), otherwise skipped.
  - `app/lib/backdrops/shared/bake-client.ts` (PORTABLE): `fetchOrCompute(kind, rest)` returns the server's bytes when
    their sum matches. It bakes in the page instead when the server is down, busy, limited, slow (8 s) or cut short.
  - **Proof:**
    - `node Temp/gravity/prove.cjs bake` (node, against the compiled modules, the route called as Next calls it): red
      with no module. Seventeen plants are each caught: a byte flipped in the cache, an old version served, a version or
      a seed spelled with leading zeros, other files in the folder taken for the cache's, a failed folder never tried
      again, the disk never trimmed, a restart forgetting the disk, no queue cap, no de-duplication, no processor gate, the gate moved
      to 95% or to 70%, the client trusting a cut download, the client not falling back, a byte flipped in the route,
      no per-address limit.
    - Green, 22 assertions: the same bytes from the cache, the route and the page; 10 bad keys and 5 other spellings
      refused; 3 files of someone else's kept in a shared folder; a folder freed later is used; memory
      ≤ 1 MB and disk ≤ 512 KB under small test bounds; after a restart, served from disk with 0 bakes; 8 served and 6
      told to come back; one bake for 5 asks at once; pre-baked at 79% busy and skipped at 81%; the route's 200, 400,
      403 and 429.
    - `node Temp/gravity/drive-bake-route.cjs`: a real local `next dev` (no keys) serves 256 KB with the right sum and
      the year-long Cache-Control, answers the second ask from memory, and refuses bad keys with 400.
  - **Not built:** the real seed kinds (waiting for CYCLICAL's functions). Not tested: the host's own processor reading
    (the tests hand the cache theirs) and a side file removed after a failed write.

## As built
### Push 1: SANDBOX and TIME on the cosmos, the hover label, POINTER (2026-12-06, CYCLICAL; SPEC-2's push 5 folded in)
- **What Luke sees.** CYCLICAL OMEGA's settings window has a `[ SANDBOX ]` key on LOOK. It puts every window away (HIDE
  WINDOW's mark, plus `html[data-sandbox]` for the rest), the dock's row with them (the coordinator's read of the first
  pictures: its row peeked out under the strip); the corner label (moved to the top-left) and a strip along the bottom stay. The strip: TIME `[ || ]`, x1 to x1M, `[ NOW ]` (a 2 s eased glide back to the shared moment),
  `[ WATCH THE CYCLE ]` (the whole cycle in about a minute from the OPEN MOMENT, on through the turn, then x1; any press,
  wheel or key stops it where it is), TOOLS (LOOK, FRICTION, HOLE), `[ LEAVE ]`, and the seven phases in his words to drag
  along (the phase you are in filled, a mark for how far through; a long name wraps to a second line, whole, never cut, and
  the drive fails on any cell whose words overflow it). ESC puts the tool back to LOOK first, then leaves; whatever brings
  the windows back (the dock's OS button, put away here) leaves too. Leaving glides back to the shared moment. Not offered under 640 wide or with motion off.
- **The camera** (the one universe on the screen; PARALLEL's panes keep the home view): the wheel over the bare desk zooms
  where the pointer is, 1.25 a notch, up to 16; `+`/`-` at the middle, the arrows pan a tenth (wrapping), ESC home. From 3x
  each matter dot is a small dithered smudge (the KNOT rung). Home is the picture it always was (the six pinned pictures
  unchanged).
- **POINTER** (FRICTION, BLACK HOLE, IGNORE; FRICTION first): on the calm background a press or stroke on the bare desk stirs
  the matter under it to burn, or drops a small hole that grows like the others; each poke fades back into the timeline over
  three minutes, on the real clock, this browser's own. In SANDBOX the tool decides instead.
- **The hover label:** half a second still on the bare desk asks the sky's thread once (`Engine.probe`, the worker's
  `probe`/`probed`; one question out at a time, a late answer for a place left behind dropped): `KNOT 41 · FRICTION · 12
  SUNS BURNING`, `BLACK HOLE · 3.1 MILLION SUNS · SWALLOWING`, `BLACK HOLE · YOURS · ... · GROWING`, the phase alone while the
  universe is drawn small. A move, a wheel zoom or a camera key clears it. Other engines have no `probe`: unchanged.
- **AUTO** (DETAIL's default): a median frame over 8 ms in the first five seconds steps HIGH to MEDIUM, a minute later to LOW,
  never back; at least 5 frames decide (a 300 ms machine steps too); SANDBOX's own time and the glide back are not counted;
  a DETAIL chosen by hand is never stepped. The 4-pixel grid rung is the page's GRID, not AUTO's.
- **Changed from the plan:** the proof is its own check, `Temp/check-cyclical-sandbox.cjs` (not a section of
  check-cyclical); there is no title-line `[ SANDBOX ]` key (a settings action, as 1206 folded); rewind `[ < ]`, MOVE, STAR,
  PLANET, WELL, the inspector card and follow cam come with the later pushes; SANDBOX shows the main timeline alone.
- **Proof:** `Temp/check-cyclical-sandbox.cjs` (clock, the sky's copy, camera, POINTER, label words and rest, the ladder,
  knobs, the goo's frame sequence), red under 25 plants (`Temp/cyclical/mutate-sandbox.cjs`); `check-cyclical-readout` red
  under its 13 (the time scale's 5 among them); the drive's
  step 9 (`--plant esc` red). Files shared with STARFIELD (told 2026-12-06): `engine.ts` (`probe?`), `backdrop.worker.ts`
  (probe/probed), `CanvasBackdrop.tsx` (the rest, the label cleared on a camera move, CYCLICAL widened into the universe
  gates).
- **Frame (456 x 256 at HIGH, physics and picture, alone):** gaming PC (Ryzen 5 3600) home median 2.26 / 95% 3.09 ms, KNOT
  zoom 16 2.72 / 3.81 (inside 4/6). SERVER (i5-8500) was busy with other sessions throughout (clock time about 7x processor
  time), so its absolute numbers say little; measured in the same run, 4b and push 1 taking turns: 4b home median 5.87,
  push 1 home 5.85, push 1 KNOT 6.43 ms. Push 1 costs nothing at home; KNOT adds about 0.6 ms. The saved row with every knob
  of every background moved: 2,545 characters (ROW_ROOM 3,400; the table's 4,096).
- **Under the later decisions (D7-D10):** nothing below the cosmos exists yet, so nothing freezes inside a system (D7).
  AUTO steps down only: D9 (b)'s climb back after a quiet spell comes with push 2's LAPTOP numbers. Portable now: the hover
  label path (`engine.ts` `probe?`, `probe.ts`, the worker's question); `sandbox.ts` still imports `cycle.ts` (the cycle's
  epoch and length) and the strip its phases, to be split for STARFIELDPLUS when it takes the time controls.
- **The time scale** (Luke, 2026-12-06: "time should be similar to universe sandbox 2 ... make this clear in a scale on the
  screen that is subtle still"): a third, dimmed line in the corner label says how fast the universe runs, in words:
  `1 S = 28 MILLION YEARS` at x1 with a 60-minute CYCLE, `1 S = 28 TRILLION YEARS` at x1M, `TIME STOPPED` when paused. It
  follows the speed keys and CYCLE length, and it is shown only while READOUT is on (my call: the label is READOUT's). The
  cycle is taken as 100 billion years (`CYCLE_YEARS` in `sandbox.ts`, a choice: the philosophy notes give no length).
  PORTABLE: time readout, `app/lib/backdrops/shared/time-scale.ts` (`YEAR_S`, `TimeEase`, `NO_EASE`, `easedRate(base,
  ease)`, `scaleWords(perSecond)`). It imports nothing; the ease is passed in (a number or a function of height in radii),
  so TERRAIN's `terrain/time.ts` and STARFIELDPLUS's `simRate` (R7) can join it later without touching it. OMEGA's cosmos
  passes `NO_EASE` until push 2 has a zoom below the cosmos to ease by.
- **Luke's scan lines** (2026-12-06: "cyclical has these kind of scan lines when viewing that i didnt notice before, from top
  to bottom, as the pixels update"): since push 2 (82e0a8a7) the goo was redrawn one band of rows a frame (16 bands)
  straight onto the shown picture, so for 16 frames the screen showed a seam of new rows over old. Now the bands are drawn
  into a hidden back picture from counts frozen at the round's start, and the finished picture is swapped in whole.
  Shipped alone first (R1206-17, 06c1e7d1), with check-cyclical's own frame sequence and `Temp/cyclical/mutate-scanlines.cjs`.
  Here too: `check-cyclical-sandbox` section 8 reads the shown layer over 64 frames (it changes at most once a round, and each
  change covers more than one band); red under the plant "the goo's bands drawn straight to the screen".

### Push 2a: the dive into the HOME galaxy, with every STARFIELDPLUS control (2026-12-06/07, CYCLICAL)
The coordinator split push 2 (R1206-08, SPEED-UP): 2a dives into the HOME galaxy (THE universe, seed 1998) from every dot, by
import and STARFIELD's R1 (`newStars(w, h, { atlas })`, 0d82685); 2b gives each dot its own galaxy (R1's `{ systems }`).
- **What Luke sees.** Zoom the web all the way in (the wheel, or `+`) and roll once more over a dot: the web dissolves dot by
  dot into a galaxy, a disc of coloured stars round one sun, STARFIELDPLUS's own PULL-BACK picture at its far end (held there through the hand-over: `zoomMost` reads the galaxy's aim, set by its first step). From there it
  IS STARFIELDPLUS: roll in to the system, FIND (NEAREST, NEXT, A BIG ONE, UNVISITED), FOLLOW, the close-up suns, SKYLINE,
  DESCENT into a planet's air, POWERS, PHOTO, every STARFIELDPLUS knob in OMEGA's window (FLIGHT, UNIVERSE, SKY, LOOK, FIND,
  POWERS after CYCLE). Resting the pointer on a sun or a planet names it (`TOVUM-29 · SUN · 5 PLANETS`, `TOVUM-29 III · PLANET
  · 2 MOONS · RINGED`). Roll out past the PULL-BACK's far end (or `-`, or ESC from the open sky) and the galaxy dissolves back
  into its dot, the web round it at the deepest zoom.
- **One engine wrapping two** (`app/lib/backdrops/cyclical/dive.ts`, `omegaEngine`, id `cyclical`; the page and the thread
  both run it). The cosmos is CYCLICAL's own state as pushes 1-4 built it; the galaxy is ONE STARFIELDPLUS state, made, stepped,
  drawn and steered by `starfieldplusEngine` itself (imported, never copied). Rate 60 (STARFIELDPLUS's flight is stepped a
  sixtieth at a time); the cosmos is stepped every second step (its 30 a second as before) and not at all while out of sight:
  its rails run on the real clock, so it is where it should be when it comes back. A galaxy runs on its own time and is never
  frozen (D7); SANDBOX's clock and tools are the cosmos's, whatever is in view.
- **The hand-over** (`DIVE.steps` 72, 1.2 s): both skies drawn each frame (the cosmos into a second picture, STARFIELDPLUS last,
  because its hover lookup reads the last sky it drew), mixed cell by cell by a 4x4 ordered dither: the fade is made of the
  site's own dots. With reduced motion it is made at once (no steps run between still frames).
- **The knobs** (`cyclical/def.ts`, `withGalaxy`): STARFIELDPLUS's def imported and merged: CYCLICAL's knobs, then every
  STARFIELDPLUS knob but its GRID (one grid, CYCLICAL's 2-6 px, since the cosmos and the galaxy share the canvas); CYCLE first,
  then STARFIELDPLUS's tabs, LOOK shared; [ SANDBOX ] then STARFIELDPLUS's keys. OMEGA's own copies: changing one in OMEGA's
  window leaves STARFIELDPLUS's as it is. PORTABLE: KNOBS (`withGalaxy(own, galaxy)` is generic).
- **The atlas** (`cyclical/omega-atlas.ts`): visits inside OMEGA's galaxies are kept in OMEGA's own IndexedDB
  (`debaser-cyclical`, key `home`; 2b keys by seed), never STARFIELDPLUS's. The galaxy is made with OMEGA's store (STARFIELD's R1,
  `newStars(w, h, { atlas })`: THE universe's systems and holes, the finds kept where it is told), so STARFIELDPLUS's own
  code keeps them there, the late answer from the browser's storage included; `atlasStore.current` is never touched.
- **Untouched.** No STARFIELDPLUS switch (AIR, WEATHER, GROUND, LAYERS, SKY, STAGES, TERRAIN, CLOSE, LENS, SPRING) is set; nothing
  in `starfieldplus/` changed; GateSky, IdleTour and SkyEase still speak to STARFIELDPLUS only.
- **Proof.** `Temp/check-cyclical-dive.cjs`: STARFIELDPLUS's pinned DRIFT and RUSH (check-starfieldplus's own prints) through
  the wrapper with OMEGA's merged settings, dot for dot; from the moment a dive lands, every picture, reading and hover answer
  through the wrapper equals a plain STARFIELDPLUS's (the same seeded dive replayed) through FIND, FOLLOW, the wheel into the air,
  the keys, a press and ESC; a press on a planet drawn; the dive only at the deepest zoom and only over a dot; the climb comes back at rest where the web was aimed, the dot dived into still under the pointer (even rolled in fast with motion off); the
  hand-over never cuts (both skies in the middle, each frame a dither step) and its frames inside 12 ms at 1366 x 768 (run
  alone); the switches as shipped; STARFIELDPLUS's store never read or written, including the late answer; the thread dives as
  the page does. Red under every plant of `Temp/cyclical/mutate-dive.cjs`. Drive step 10 (`--dive-only`): the = key dives,
  FIND then FOLLOW, DESCENT into the air, ESC up, out of the visit, out onto the web; in again (frames through the hand-over)
  and out with `-`.
- **Not yet** (2b and later): a galaxy of its own per dot (R1); the phase layer on a galaxy; THEME's STARFIELDPLUS colours
  inside a galaxy (under THEME it takes OMEGA's); STARFIELDPLUS's looks in OMEGA's window (CYCLE only); D9(b) the frame
  governor climbing back.

### Push 2b: a galaxy of its own in every dot; the governor climbs back; galaxies kept loaded (2026-12-07, CYCLICAL)
- **What Luke sees.** Each dot of the web now holds its own galaxy: dive into two dots and you find two different skies of
  320 systems (other suns, other names, other planets), each with every STARFIELDPLUS control as in 2a. The same dot always
  holds the same galaxy, on every machine and at every DETAIL. The dot that starts the cycle in the middle of the universe
  (where the view starts) holds the HOME galaxy: STARFIELDPLUS's own universe, its pictures dot for dot. Each cycle's web
  holds new galaxies (home stays home). Diving back into a dot already visited is instant. On a slow machine DETAIL AUTO now
  steps back up after a quiet minute instead of staying down for good.
- **The seed** (`cyclical/galaxies.ts`): the SPEC's (cycle seed, cycle number, dot index), with the index made machine-proof.
  A dot's index changes with DETAIL and SHARE, so the dot is named by where it STARTED the cycle, on the coarsest lattice
  there is (LOW's matter, 94 x 47 patches): `hash(CYCLICAL_SEED, 12, universe, cycle, column, row)`. Two dots that started side
  by side in one patch share their galaxy (one galaxy seen from two of its stars) and land round different suns of it (an 8 x 8
  grid inside the patch picks the sun). The HOME patch (the universe's middle, 47, 23) is seed 1998 in every cycle, made by
  `newStars` with no systems, so it is THE universe STARFIELDPLUS makes once for the page; no other patch hashes to 1998.
  Every other galaxy is `makeUniverse(seed)` and `makeHoles(systems, seed + 7)` (its holes from its own seed, as THE
  universe's are from 1998 + 7), STARFIELDPLUS's own makers by import, handed in through R1
  (`newStars(w, h, { systems, holes, atlas })`).
- **Kept loaded** (D9 (c); `cyclical/keep.ts`, PORTABLE: KEEP, from the API lane, wired here): a galaxy takes about 27 ms to make
  on a busy SERVER (87 at worst) and holds about 800 KB (`Temp/cyclical/galaxy-cost.cjs`), so the thread keeps the last thirty
  or so (24 MB), the one in view pinned, the oldest let go first. Only systems and holes are kept, never a sky's state: one
  galaxy state at a time, as the SPEC says. Not put in the browser's storage: making one again (27 ms) is cheaper than reading
  800 KB back, and a galaxy's finds are kept there already. Each galaxy's atlas has its own key in OMEGA's database (`home`
  for the HOME galaxy, as in 2a, and `g<seed>` for the rest).
- **The governor** (D9 (b); `cyclical/governor.ts`, PORTABLE: GOVERNOR, from the API lane, wired here) replaces AUTO's one-way
  ladder (`sim.ts` `watchFrame`). Windows of 5 s back to back: a median frame over 8 ms steps DETAIL down one; a minute of calm
  windows (a median at most 0.6 of 8 ms) climbs it back one; between the two nothing moves (the dead band, so it never flaps);
  a climb that fails at once doubles the quiet it waits for next time (up to 16 minutes); a hidden tab's gap starts the window
  afresh. Still blind to SANDBOX's own time and glide, and to a DETAIL chosen by hand. It watches the cosmos only: inside a
  galaxy the cosmos is not drawn, and STARFIELDPLUS has no frame ladder of its own (a galaxy's detail on a slow machine is
  D9 (a), later); coming back out, the gap starts its window afresh. A slow machine now steps down a window at a time (5 s), not one step a
  minute.
- **The + key dives into the dot nearest the middle.** At the deepest zoom the dots lie some 40 cells apart and the dive
  reached 6 cells, so the key (which has no pointer to aim with) found a dot about one press in fifteen (the drive found it by
  luck in 2a). It now takes the dot nearest the middle anywhere on the screen; the wheel still dives only into the dot under
  the pointer. Section 2 of the dive check holds both; two plants (the key narrowed, the wheel widened) are red.
- **Proof.** `Temp/check-cyclical-dive.cjs` section 7: HIGH's and LOW's dots that started in one patch hold one galaxy (over
  a hundred dots checked); a pinned seed (patch 10, 7 of cycle 24: 2441969781) on every machine; the next cycle holds a new
  galaxy there; the web's dots hold over 4,000 galaxies; the HOME patch's dot dives into THE universe (the very systems
  STARFIELDPLUS makes); two dots of two patches give two galaxies, each `makeUniverse`'s at its seed; diving back into the
  first gives the same systems and makes nothing; each galaxy's atlas asked of OMEGA's store under its own key, the HOME
  galaxy's under `home`, STARFIELDPLUS's never. `Temp/check-cyclical-sandbox.cjs` section 6: steps down a window at a time to
  LOW and no further; nothing climbs before a quiet minute; a quiet minute climbs one, another climbs back to HIGH; frames in
  the dead band never climb. The API lane's own `check-cyclical-governor` and `check-cyclical-keep` (15 and 19 plants red on
  its branch). Plants: `mutate-dive` 25 of 25 red (12 new: SKY SOUND off in every galaxy, PARTY turning SKY SOUND up, the + key narrowed, every galaxy's holes from THE universe's seed, the wheel widened, the seed from the dot's index, the cycle left out, another hash, home not THE universe, every galaxy the HOME galaxy, one atlas for all, nothing kept; the seed ones each caught by section 7 itself), `mutate-sandbox` 26 of 26 (the ladder never steps, never climbs back, the dead band climbs). Drive step 10 takes its pictures with every window put away (the site's own SANDBOX rule), last, after every promise: hiding the windows in the middle of a visit re-centres it, and after that two ESCs from a planet's air did not leave the visit in the browser (not reproduced in Node; told to the STARFIELD lane as a suspected STARFIELDPLUS quirk)
  and dives into a second dot: another galaxy round a sun of another name.
- **Not yet:** the phase layer on a galaxy (push 3: a burning dot's young galaxy, an ash dot's dying one; home always alive);
  D9 (a)'s prefetch of the galaxy under the pointer (the 27 ms to make one falls on the dive's first frame: the hand-over's own
  frame times are measured after it); planets' details (`bodies.ts`) are seeded from STARFIELDPLUS's own seed and a system's
  place, so system 12 of two galaxies shares its surface rolls while its sun, orbits and planets differ (STARFIELDPLUS's to
  change, if wanted).

### Push 3: the phase decides what is there; the label names the scale (2026-12-07, CYCLICAL)
- **What Luke sees.** A dot's galaxy now looks its age, by the dot's own stage on its rails (not the universe's shared
  phase: two dots side by side at one moment can be a young galaxy and a dying one). Diving into a dot that is still dark
  (UNLIT, before its spark) finds a nearly empty, dim galaxy; a YOUNG dot's galaxy is the brightest, full of hot suns; as a
  dot burns and fades its galaxy has fewer and dimmer suns, more white dwarfs and bigger, more numerous black holes eating
  systems; a SPENT or SWALLOWED dot's galaxy is mostly holes and dwarfs. It keeps ageing while you are in it, read again about
  once a second. The HOME galaxy is always alive: your own look, whatever its dot's stage. The corner label's title names
  the scale in view after the phase (`... · COSMOS` on the web, `· GALAXY` at the far end of the PULL-BACK, `· SYSTEM`
  closer than zoom 8 round a sun, `· PLANET` while a planet is followed), and inside a galaxy that is not home a line says
  why it looks as it does: `THIS GALAXY · BURNING · 2.1 BILLION YEARS IN`. The time scale's line inside a galaxy reads the
  galaxy's own rate (TIME's speed at one day a second), not the cosmos's.
- **How** (`cyclical/dive.ts`): at the dive, and then every `PHASE_EVERY` (60) steps, `dotPlace` reads the dot's own fate
  at the cosmos's moment (`fate.ts` `fateAt` on its rails, PORTABLE: FATE), and `phaseLayer` (`phase-layer.ts`, PORTABLE:
  PHASE) lays its stage over the reader's holes, systems and glow; STARFIELDPLUS steps, draws and answers presses with those
  laid values (`galaxyValues`; the reader's own are never written). The age goes to STARFIELDPLUS's R3 (`newStars(..., { age })`
  when the galaxy is made, `ageStars` when the age moves by 0.02 or the stage changes): dwarfs, holes grown by copy from
  `holesBorn`. An unlit galaxy is dark (holes none, systems at their least, no glow, no age). Home: `phaseLayer`'s home is
  neutral, no age.
- **D7 over the SPEC's "POINT B still":** Luke's word is that the simulation keeps running when zoomed in, so a galaxy always
  steps (the phase layer's `stepped` is ignored by OMEGA); the dive check holds a spent dot's sim time moving (the plant
  "POINT B frozen inside" is red). The SPEC's "POINT B frames identical" proof is dropped by D7.
- **The readings are quiet** (`engine.ts` `Reading.quiet`): OMEGA hands the label `scale`, `galaxy-stage`, `galaxy-age`,
  `galaxy-years` and `galaxy-rate` as readings marked quiet, which the settings window's meters skip (they are the label's).
  `SCALES` and `galaxyLines` live in `readout.ts`, the page's, so the label never pulls the engine into the page.
- **The time convention** (`GALAXY_DAY_S`, 86,400 sim seconds a real second at TIME 1x): STARFIELDPLUS's orbits read as a
  day a second, TERRAIN's own reading. A choice, stated, as `CYCLE_YEARS` is the cosmos's. Easing the rate by height near a
  planet's ground (`terrainEase`, `starfieldplus/terrain/time.ts`) needs TERRAIN's camera height, so it comes with
  `features.terrain` in push 7.
- **Proof.** `Temp/check-cyclical-dive.cjs` section 8: dots of at least five stages across seven moments, each dive's stage
  the dot's own, its laid values `phaseLayer`'s, its galaxy's age the layer's, unlit dark, young the brightest; two dots of two
  stages at one moment two looks (not the shared phase); one dot's life from young to 0.86 inside its galaxy in 0.02 steps: at
  least three stages, holes never fewer and never smaller, systems and glow never more, dwarfs never fewer and rising; a spent
  dot's sim time moving (D7); the scale 1, 2, 3 (GALAXY, SYSTEM, PLANET) and COSMOS on the web; the label's words and the rate
  (86,400; -172,800 at TIME 2 BACKWARDS); home neutral with no stage named (taken at the latest moment its patch still has a dot
  of the web: by 0.7 all of them can be swallowed). The cherry-picked `check-cyclical-fate` and `check-cyclical-phase` green.
  Plants: `mutate-dive` 34 of 34 red (9 new: the phase ignored, the galaxy made without its age, the stage never read again,
  every dot read as dot 0, holes shrinking, POINT B frozen inside, no PLANET, the readings drawn among the meters, the label
  keeping the cosmos's time line). Drive step 10: the title's scale at the landing (GALAXY), a followed planet (PLANET) and
  back on the web (COSMOS), and a galaxy that is not home naming its own stage.
- **Not yet:** the realm's pulse in a galaxy's holes (the SPEC's "too"; with push 4's gravity, where holes become bodies);
  THEME's colours inside a galaxy.

### Push 3b: the stages made plain at the landing distance (2026-12-07, CYCLICAL; coordinator-1206's ruling)
- **Why.** On push 3's pictures the stages read alike: where a dive lands the frame holds one sun and the far sky, so the
  galaxy's own knobs had little to act on (lit cells 1571 against 1575 at the extremes). The coordinator's ruling: young
  brighter than the reader's own, spent clearly ash, swallowed a hole you see, unlit a web, not an empty field.
- **What Luke sees.** A YOUNG or early BURNING galaxy is brighter than his own settings: all 320 systems, full glow, more far
  stars, a stronger band, some nebulae, fewer holes. By the end of burning it is back to his own look. FADING into SPENT it is
  ash, drawn in the sky's heat colours (SKY: R3's cooled suns and dwarfs show as dull and red): about a quarter of the suns,
  little glow, few far stars, a faint band, holes nearly at the top. A SWALLOWED dot's galaxy shows the hole that took it, in
  the middle of the view, with the light bent round it into a ring, few or no suns. An UNLIT dot's galaxy shows the
  dark-matter web it will form from: threads of goo, no suns. The HOME galaxy is untouched. As you roll in to a system, the
  web or the hole thins out through the dither and is gone by the SYSTEM scale: inside a system the stage is only the real
  suns and holes.
- **How.** `phase-layer.ts`: a youth lift toward each knob's top (`LIFT`) that runs out at age 0.6 (`LIFT_TO`), then the ash
  (`ASH`, `END` for swallowed), holes from half the reader's own at birth to most of the way to the top (`YOUNG_HOLES`,
  `SPENT_HOLES`), FAR STARS, GALAXY and NEBULAE moved too (`LOOK_RANGES`, from def.ts), COLOURS 'sky' from fading on.
  `veil.ts` (the STAGE VEIL, for unlit and swallowed only): `dive.ts` paints the cosmos's own picture into `state.veil`. It
  is painted at the dive and each time the stage is read again (the cosmos is stepped to now first), with the cosmos camera
  put on the dot for that one picture (`VEIL_ZOOM`: 2 for the web, 8 for the hole) and given back after. A swallowed dot sits
  on its hole (rails.ts), and the cosmos's own render lenses that hole for this picture (`lensAlso`, beside its few biggest).
  `mixVeil` lays the picture over the galaxy's through the hand-over's 4x4 dither, and only where the cosmos's cell is the
  brighter, so no sun is ever covered. `veilShare` is the stage's share (0.75 unlit, 0.95 swallowed) times `veilFade` of the
  zoom: whole at the PULL-BACK's far end, nothing from SYSTEM scale (zoom 8) in, none at a planet or at home. Nothing is drawn
  that the two simulations don't draw themselves.
- **Proof.** The stages sheet at the landing distance
  (`I:/DEBASER/sessions/handovers/starfield-2-pictures/push3b/stages-sheet.png`, burning | spent / swallowed | unlit; by
  `Temp/cyclical/stage-pictures.cjs`). Cells lit (channel sum over 90) and their colours: young 909 in 751, burning 431 in
  278, fading 440 in 227, spent 247 in 148, swallowed 76,213 in 90, unlit 9,815 in 95. `check-cyclical-phase` holds the
  widened layer (36 plants red). `check-cyclical-dive` section 9: for an unlit and a swallowed dot, the veil whole at the
  landing, its picture byte for byte the cosmos's own render round the dot, with light in it, and the shown picture differing
  from the bare galaxy; the swallowed hole's disc in the middle and lensed; the veil fading as you roll in, zero at
  SYSTEM scale and below (the picture byte for byte the galaxy's alone) and at a planet; lit stages and a HOME dot of a
  veiled stage with none. The hand-over check now compares against OMEGA's own galaxy picture (the laid knobs, the veil).
  Plants: veil off, wrong stage, home veiled, veil at SYSTEM scale (`mutate-dive`).
- **Taken out, 2026-12-11.** Luke: "the universe overlay glitches and appears at times it should not and sometimes both are
  visible at once". `dive.ts` paints no veil any more; `check-cyclical-dive` section 9 holds that the web is never laid over a
  galaxy, whatever its stage.

### D9 (a): the galaxy under the pointer made ahead (2026-12-07, CYCLICAL)
- **What Luke sees.** Nothing new to look at: the dive no longer stalls on its first frame on a slow machine. Making a galaxy
  takes about 27 ms (87 at worst on a busy SERVER); it used to fall on the dive's first frame, a dropped frame or three at
  the moment the zoom should feel smoothest. Now it is made while the pointer rests over the dot, before the wheel turns.
- **How.** `cyclical/prefetch.ts` (PORTABLE: PREFETCH, from the API lane's `claude/omega-api-prefetch`, f0b61948: its own
  check and 23 plants come with it) picks, on every cosmos step, the dot the visitor is most likely to dive into: the nearest
  to the pointer, or one ahead of it as it moves, held against flapping (a rival must lead by a margin for 0.4 s). Only near
  the deepest zoom (from 0.6 of it), only within 40 cells of the pointer, the nearest 32 dots weighed (`sim.ts` `dotsNear`,
  by `dotUnder`'s rules, nothing allocated per step). Its galaxy is made and kept, not pinned (`galaxies.ts` `makeAhead`:
  the keep's LRU lets the oldest go, never the one in view); never the HOME galaxy (THE universe, made once for the page),
  never one already kept, so it is made once however long the pointer rests. The prefetch's clock is the steps counted
  (sixtieths of a second), no clock read.
- **The rest of D9 (a), as it stands.** Resident: the cosmos and ONE galaxy state (the one in view), the last thirty or so
  galaxies' systems and holes kept (D9 (c)); a galaxy's own close-ups load through STARFIELDPLUS's LOD path (push 2a). A
  galaxy's frame governor (D9 (b) inside a galaxy) is still to come.
- **Proof.** `check-cyclical-dive` section 10: far out, nothing made ahead; with no pointer, nothing; the pointer resting on a
  dot at the deepest zoom makes its galaxy ahead while the view is still the cosmos, once over a second of resting; the wheel
  then dives into that galaxy and makes nothing (the very systems made ahead); the HOME dot never. Plants (`mutate-dive`):
  the prefetch never asked, no zoom gate, the HOME galaxy made ahead, made again every step, the first dots in the list
  weighed instead of the nearest (the last caught the first cut: at the deepest zoom many dots lie within 40 cells, and the
  32 slots filled in list order before the dot under the pointer).

### Push 4: live gravity, the aim line and [ < ] inside a galaxy (2026-12-07, CYCLICAL)
- **What Luke sees.** Inside a galaxy, what he adds with POWERS pulls on everything else added: two planets left near each
  other fall together, a planet flung past a sun bends round it. The corner's `[ LIVE ]` reading counts the loose bodies
  (100 at most; past that the oldest goes): **100 live bodies on the CPU path; more with the card path** (`gpu-gravity.ts`,
  not wired yet). STARFIELDPLUS's own sky holds 160, but those pull nothing between them. While he holds a body, a dotted line shows where it flies if he lets go now,
  fading along, four dots round its end where it would fall into a system's sun. `[ < ]` on the SANDBOX strip takes the
  galaxy back five seconds a press (a crash undone, both bodies whole again); pressed on, back to the galaxy as it was made.
  STARFIELDPLUS's own background is unchanged (its own cap and step).
- **How.** R4 (`starfieldplus/powers.ts`, STARFIELD's): each OMEGA galaxy gets `mostFree` LIVE_MOST and the live stepper
  (`cyclical/live-step.ts`, from `claude/omega-api-livestep` e8ef1eda, on `cyclical/nbody.ts`): every pair of loose bodies
  on the CPU, softening 0.05, no octree (coordinator-1206's ruling). R5 (STARFIELD, 3ba2f502) made the collisions cheap
  (a box test first: 1000 bodies 37.6 to 7.9 ms on the PC). The stepper reads the systems' places and the free suns once a
  pass, and marks the moving systems in a flag array (a heavy free sun pulls every system; the list's `includes` per system
  was count times count a substep). `[ < ]`: `cyclical/sandbox-rewind.ts` (from `claude/omega-api-rewind` a6e10625), a
  snapshot a second of the galaxy's own time, new at each dive. AIM: `cyclical/aim-ahead.ts` (from `claude/omega-api-aim`
  5ea05b80; its sun radii now worked out once a call) flies a scratch copy ahead; `cyclical/aim-path.ts` wires it: the throw
  the let-go gives (`THROW`, exported by STARFIELD, 48a2c518), the substep the galaxy's next step takes, the other loose
  planets left out of the copy (their pulls are small; flying them all 1200 substeps ahead is too dear). Built over
  frames for poorer hardware (D7), capped by time (coordinator-1206: holding keeps the frame budget): `AIM_MS` 0.3 ms a
  frame, in pieces of 6 substeps (one point), at least one a frame, the copy resumed where it stopped (the same numbers as
  in one go), so a slower machine takes more frames, not longer ones. A new hold shows its line growing at once; then the
  last whole line stays up, moved with the body, while the next is built (with 320 systems shown on SERVER about a point a
  frame: a whole ten-second line every three seconds or so; far quicker with fewer systems). A body added starts it again;
  bodies merging do not. None in RUSH, BACKWARDS, with time stopped, or for a slow planet that the let-go sets on an orbit.
- **Budget (SERVER, ALONE).** coordinator-1206's rule: LIVE_MOST is the largest count whose WHOLE frame (step and drawing,
  455 x 256 cells, in a visit with the bodies on screen) keeps median 8 ms and 95th 12, holding a body and not. A visit's
  frame is already ~6.2 ms with no bodies (STARFIELDPLUS's own drawing), which is what sets the count. Whole frame, median /
  95th ms, not holding | holding (`Temp/cyclical/bench-omega-frame.cjs`): 0: 6.44 / 10.60 | 5.93 / 7.07; 75: 7.74 / 13.46 |
  7.43 / 9.31; **100: 7.88 / 9.36 | 7.85 / 9.32**; 125: 8.35 / 9.89 | 8.24 / 9.41 (over); before the time cap, at 4 then 2
  ms of line a frame: 250: 11.43 | 11.92, 350: 14.25 | 12.67. The step alone (`bench-omega-live.cjs`, 228 x 128, no
  drawing), median / 95th: 0: 1.86 / 3.21; 200: 4.49 / 5.26; 350: 7.21 / 8.01; 500: 11.29 / 13.05; 1000: 31.5 / 43.8.
- **Proof.** `check-cyclical-dive` section 11 (LIVE_MOST held, STARFIELDPLUS's own sky keeps MOST_FREE and its own step, the
  ring ticks untouched, a crash undone by one press and not by less, pressed on to the galaxy as made, two planets at rest
  pull together, a new dive a new ring) and section 12 (the whole line equals the real flight point for point, worst 0, a
  free sun bending it; built over more than two frames; a body added starts it again, shown growing; other planets left out
  of the copy; drawn; none in RUSH, BACKWARDS, stopped time, a slow orbit planet, or with nothing held). Plants
  (`mutate-dive`, `mutate-push4.cjs`): 9 for section 11, 12 for AIM, each red. The two brought-in modules changed here keep
  their own checks green (`check-cyclical-live-step`, `check-cyclical-aim`).

### Push 5: EDIT, a body's card inside a galaxy (D6) (2026-12-07, CYCLICAL)
- **What Luke sees.** Inside a galaxy, a click on a sun, planet, moon or black hole (or on a body POWERS added) opens its card
  at the top right: every property the simulation uses, in real units, a plain tip per row, each editable (the card from
  `claude/omega-api-edit`: mass, radius, density, brightness and temperature for suns, spin, speed, heading, orbit distance,
  stretch, tilt, year, type, atmosphere, rings, moons). Opening it changes nothing. The first change takes that system off
  its rails into the live sandbox, without a spark: every body of it becomes a loose body exactly where it was, moving as it
  was, so the change acts at once and keeps acting: a heavier sun pulls its planets into tighter, faster orbits, a planet
  made faster swings wider, a planet made a black hole is one (it swallows what falls in). Every other system stays on its
  rails. While the card is open the camera stays with that system (STARFIELDPLUS would leave a visit whose system is gone).
  `[ RESET ]` takes the loose bodies away and puts the system back on its rails, visited again; for a body POWERS added,
  as the card found it. `[ FOLLOW ]` (bodies still on rails) flies to the body. Closing the card lets the camera glide back
  to its own flight. STARFIELDPLUS's own background is unchanged (no card there).
- **How.** The card and its rules: `cyclical/edit-model.ts` and `components/backdrops/InspectCard.tsx`, from
  `claude/omega-api-edit` (its own check, `check-cyclical-edit`, 24 plants). Wired here: `cyclical/edit-live.ts` (picking:
  loose bodies first by where they were drawn, else `bodyUnder`; the takeover, R4's GONE with every body put back as a free
  body; the pull of a planet by R4's own weight, `0.04 + 0.1 r`, so a planet's card mass and its pull agree with what
  POWERS throws; moons' speeds scaled to that pull so they stay on their planets; each change applied to the edited body's
  free body: kind, mass, radius, heat, and for the orbit rows its place and speed against its parent). The edits travel
  from the page to the sky's thread as action words (`cyclical/edit-words.ts`, `edit|id|key|value`, checked on arrival); the
  card comes back with the step's reply only when it changed (and every 6 steps while loose, so its numbers follow the
  bodies), into a small store (`lib/backdrops/card.ts`) that `OmegaInspect.tsx` shows. The engine gained one optional hook,
  `card`, used by OMEGA only.
- **Limits, as built.** While the card is open on a loose system the camera looks one way (no look-around, so the system
  stays framed); close the card to fly on. Moons are put on their planets at the takeover; a moon added later on the card
  starts on its planet's path, scaled the same. `[ FOLLOW ]` is offered only for bodies still on rails. The loose bodies
  count toward LIVE_MOST (100): a system takes about ten, so with the sandbox full the oldest added bodies go first.
- **Budget.** No new per-frame work beyond the loose bodies (already inside push 4's LIVE_MOST measure) and one card built
  every 6 steps while loose. Not measured separately.
- **Proof.** `check-cyclical-dive` section 13 (28 claims: a press on a sun opens its card with every row, sent once; nothing
  changes until a row is set; a word the row has not got, or one for another body, changes nothing; the first change makes
  the system GONE and every body a free body, the sun exactly as heavy as the card says, each planet pulling with R4's
  weight for its size, still going round three seconds on; the camera held with the system; a press on a loose planet moves the same card to it; a planet
  made a hole is a HOLE; RESET puts it back on its rails, visited again; an added body's own card, its mass doubled on its
  free body and put back by RESET; closed, the page told once). Plants (`mutate-dive`): 9 for section 13, each red.
  `check-cyclical-edit` green. Not seen in a browser (the card is the API lane's, checked there by its own check).

### Push 6: SCALE, a galaxy's room for live bodies (2026-12-11, CYCLICAL)
- **What Luke sees.** Fill a galaxy with what POWERS adds, and on a machine that has the speed to spare it holds more than
  100 at once: the room grows by 50 at a time while the frames stay quick, and comes back when they don't. SERVER stays at
  about 100; the gaming PC has shown speed for about 300. Nothing is taken away when the room comes down: until they are
  fewer, a new body takes the oldest's place. The label's LIVE count is as before.
- **How.** Two pieces of the API lane's (`claude/omega-api-scale`): the systems' pull on loose bodies goes through a grid
  (`live-step.ts`, the same numbers bit for bit), and the cap (`live-cap.ts`, PORTABLE: LIVECAP). Wired in `dive.ts`
  (`roomWatch`): it is fed each frame's WORK (from the frame's first step to the end of its picture, not the wait between
  frames), the house budget its line (median 8 ms, 95th 12), only while the galaxy is within 50 of its room (an empty
  galaxy's quick frames say nothing). It starts at LIVE_MOST (100), never goes under it, and is the machine's: kept across
  dives.
- **The graphics card, not wired** (coordinator-1211's ruling: only if the cap reaches 400 live on the gaming PC). Measured
  there (whole frame): about 285 live 7.5 to 9.6 ms, 433 live 15.8, so the cap stops at about 300, and under 350 the card path
  costs 2 to 3 ms more than it saves. It waits on `claude/omega-api-scale` (`card-forces.ts`). Most of a crowded frame
  is STARFIELDPLUS's own meeting test and the drawing.
- **Proof.** `check-cyclical-scale` (the grid bit-identical over 2,000 calls; the cap's rules), `check-cyclical-dive`
  section 14 (10 claims, its own clock: no machine's speed in them), 6 plants, each red.

### Push 7: SCENES and the finish (2026-12-11, CYCLICAL)
- **What Luke sees.** SANDBOX's strip has a `[ SCENES ]` key: a name and `[ SAVE ]` keeps the universe as it is (the moment
  and speed, every knob, the galaxy you are in with the time its planets are at, what you threw, blew up, edited and added,
  and where you were looking from); `[ LOAD ]` puts it back, `[ DELETE ]` asks once more. Kept in this browser only, up to
  50. ESC shuts the row, then the tool goes back to LOOK, then SANDBOX is left. The EDIT card now stops above the strip, so
  its last keys are never under it.
- **How.** `scenes.ts` (the API lane's, PORTABLE: SCENES; its own IndexedDB, `debaser-cyclical-scenes`) keeps the text. What
  the galaxy holds beyond its seed is read out and put back by `scene-live.ts` (plain numbers; what is out of range is left
  out, never a crash). The page and the sky's thread talk in two action words (`scene-words.ts`) and one answer
  (`Engine.scene`, with the step's reply; `scene-road.ts`). A galaxy whose dot this cycle hasn't got keeps the stage of life
  it was saved in. An edited system's camera stays on its sun until you touch it. Sparks, flashes and the rewind's own
  seconds are not kept.
- **Left out then.** `features.terrain` (TERRAIN's grounds in OMEGA), on since 2026-12-11, its speed gate passed (the
  drive's own switch gone in the same push). The settings window at 1366 x 768 stays on
  R1201-10's known-short list (coordinator-1206's ruling A): `drive-settings-sheet` now opens it too.
- **Proof.** `check-cyclical-scenes` (26 plants), `check-cyclical-dive` section 15 (a scene through its text onto a sky made
  afresh: every body and system bit for bit, and the same two seconds on; 13 plants), `scripts/drive-cyclical-edit.cjs` (the
  card and the scenes in a real browser, the page loaded afresh between).

### THE ROAD, part 1: the join goes (2026-12-11)
- **What Luke asked.** "need a lot of work done on the zoom in feeling consistent, like you pick a spot and you really feel yourself going to
  it". Design: THINK OMEGA-STRUCTURE's DIVE.md, part 1.
- **What he sees.** He points at a galaxy and rolls: it grows where it is, from a dot to an oval to the galaxy, no fade, no pause, no slide to
  the middle of the screen. Rolling out, it shrinks into its own dot under the pointer. Just outside a galaxy its neighbours stay in view.
- **How.** One number says how far in (`depthOf`): the web's zoom, and inside a galaxy 48 times the far end's distance over the camera's
  (`webZoom`, `cyclical/road.ts`). Past 48 the galaxy is drawn, before it the web, and the change is one frame (`dive`, `climb`); three
  frames in which the galaxy is made still show the web. `Visit.off` is the cell what is followed is kept at; `turnCamera` turns the camera
  (not slides it, as DIVE.md has it: near a galaxy's face a slide or a yaw cannot reach) to hold it there, letting go as a system comes to fill
  the bare patch. A roll in a galaxy picks the spot under the pointer (`Visit.spot`) and goes to it; no roll starts a flight. The web's camera
  eases 0.3 of the way a cosmos step, and a roll is 0.8 or 1.25 in OMEGA. The dark matter's haze thins from zoom 12 and is gone by 46
  (`hazeAt`). `drawAround` draws the neighbouring galaxies, never yours and never the dark matter, from `outer.p` 0.7 out, only on
  empty cells. All of it in `starfieldplus/` is behind `features.omega`: STARFIELDPLUS is dot for dot what it was.
- **Proof.** `check-omega-rolls` (seven claims: the depth never jumps; never both drawn; the galaxy arrives and leaves at the same cell; the
  web alone before; at rest when let go; in and out always work; the wheel), `check-cyclical-dive` sections 2, 3, 9. Plants: `mutate-dive`'s
  eight ROAD ones.

### THE ROAD, part 3: the web has depth (2026-12-11)
- **What Luke asked.** "becoming surrounded by everything that surrounds it and weeding through the universe on the way to it".
- **What he sees.** From the second roll in, the web is no longer flat: galaxies nearer than the one he points at swell, brighten, slide out
  past the edges and are gone; those beyond it stay small and dim behind it. His own stays under the pointer. Rolled back out, all of it
  goes back where it was. Zoomed out (zoom 2 and under) every picture is what it was, dot for dot.
- **How.** `cyclical/lift.ts`, pure: a galaxy's lift is how empty its patch of the web is (voids high, knots low) plus a little of its own.
  DIVE.md eases a "view's lift"; here the one number is the camera's HEIGHT over the slab, a dot's own zoom is `1 / (height - open x
  lift)`, and the zoom on the label is that height read from the galaxy aimed at (`Cam.lift`). So picking another galaxy changes what the
  label says and moves nothing (`refocus`; the label and the haze glide there, `Root.lag`). The dark matter and the cosmos's black holes lie
  on the floor, behind all. A wheel notch over a galaxy farther off than the rest goes on until it is near, then dives.
- **The look.** A galaxy turns from a plain smudge into its shape grain by grain between its own zoom 11 and 16; a brighter one never goes
  past its own colour to white; the crowd's cells are counted by what is on the screen.
- **Proof.** `check-cyclical-lift` (25 claims, plants in `Temp/cyclical/mutate-lift.cjs`), the roller, the dive meter.

## OMEGA parity (D10 (a): each STARFIELDPLUS feature, and whether it works in OMEGA yet)
Since push 2a every STARFIELDPLUS feature is in OMEGA by import: the dive lands in ONE STARFIELDPLUS state (since push 2b the
dot's own galaxy, the HOME galaxy THE universe), made, stepped, drawn and steered by `starfieldplusEngine` itself, so whatever STARFIELDPLUS ships reaches it.
Later STARFIELDPLUS additions that sit behind its switches (terrain, sky sound) come through STARFIELD's per-state `features`.
| STARFIELDPLUS feature | In OMEGA | When |
|---|---|---|
| Planets and their orbits, moons, rings, gas-giant cloud tops | yes, inside a dive | push 2a |
| Close-ups (LOD loading; the 7a sweep's pitch clamp, horizon hider and whole big sun, 96e274f0) | yes, STARFIELDPLUS's own | push 2a |
| DESCENT (air, weather, sky, ground) | yes, as STARFIELDPLUS ships it (its switches untouched) | push 2a; later switches by `features` |
| MAN-MADE | yes, as STARFIELDPLUS ships it | push 2a |
| FIND, FOLLOW, POWERS, PHOTO, SKYLINE, the PULL-BACK | yes | push 2a |
| Controls and keys (wheel, arrows, ESC, settings) | yes: the cosmos's own outside, STARFIELDPLUS's inside; every STARFIELDPLUS knob in OMEGA's window (`withGalaxy`) | push 2a |
| Hover label (`bodyUnder`, R5) | yes: the cosmos's own `probe` outside, `bodyUnder`'s names inside | push 2a |
| The atlas (visits kept) | yes, OMEGA's own store (`debaser-cyclical`), never STARFIELDPLUS's | push 2a |
| A galaxy of its own per dot | yes: seeded by where the dot started, the HOME patch THE universe, kept loaded | push 2b (R1's `{ systems, holes }`) |
| SKY SOUND (R1205-18, OMEGA only: STARFIELDPLUS frozen without it) | yes: OMEGA's own LOOK knob SKY SOUND (0 to 100 %, 0 as it comes, PARTY never turns it up); every galaxy state made with `features: { skySound: true }`, so STARFIELDPLUS's meters carry its readings while the knob is up; `check-cyclical-dive` section 5 and two plants (`mutate-dive` 25 of 25) | push 2b; STARFIELD's drive of the sound on OMEGA after |
| The frame governor (D9 (b)) | the cosmos only, climbing back after a quiet minute; inside a galaxy, none yet | push 2b; a galaxy's rungs D9 (a), later |
| Sim time and speed (`simRate`, `simTime`, R7) | yes: STARFIELDPLUS's own time inside, never frozen (D7: a spent dot's galaxy still steps); the time scale's line reads the galaxy's rate (TIME at one day a second, `GALAXY_DAY_S`); SANDBOX's clock is the cosmos's | push 3; eased near the ground (`terrainEase`) with `features.terrain`, push 7 |
| A galaxy's age (R3 `ageStars`, `newStars`'s `age`) | yes: the dot's own stage laid over the look, the age through R3 (dwarfs, holes grown), read again each second; home always alive | push 3 |
| THEME's STARFIELDPLUS colours inside a galaxy | OMEGA's colours | later |
| Thrown bodies (SANDBOX_MOST_STEP) | not yet | push 3 (MOVE) |
