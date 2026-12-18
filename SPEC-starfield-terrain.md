# SPEC: STARFIELD TERRAIN (R1206-09): real planets, orbit to surface, in Luke's LOD stages
Written by the TERRAIN SCOUT (read-only, Opus 5.5), 2026-12-06; settled and committed by coordinator-1206 the same day.
Every question at the end is settled: 1-3 answered by Luke, 4 by the coordinator.
Background: `I:\DEBASER\sessions\scouts\R1206-09.md` (how the descent works now and the ground's bugs, B1-B14),
`I:\DEBASER\sessions\reuse-cards\R1206-09.md` (the REUSE CARD), `SPEC-starfield-descent.md` (pushes 1-7a, live),
`I:\DEBASER\sessions\scouts\SPEC-starfield-3.md` (CYCLICAL OMEGA, D10 and "What may be imported").

## Luke's words
2026-12-06 ~17:02Z, after DESCENT push 7a (the ground) went live: "its live but super buggy, i need the terrain to be like a
better version of planetary annhialation titans, get to work on different biomes and terrain generation, or find free
code online that does this and reverse engineer or implement it, and make it so that we still strictly adhere to the lod
method and the weather looks nice and we zoom in stages like i described before, we need to adhere to those design
aspects for it to work, zooming to the orbitstage,  atmosphere stage, sky stage, terrain stage and all the way down now
like pa titans, make it so camera movement is much claener too when close to a planet"
2026-12-06 ~17:06Z, with three screenshots of the live ground: "these look nice but i need them to look fantastic and
alluring scenes".
2026-12-06 ~16:55Z: "okay make sure most updates that can be easily are applied to starfield and every single one is
worked into the new omega" (SPEC-starfield-3 D10).
2026-12-04 (SPEC-starfield-descent): the surface "should work with LODS and be done in such a way that doesn't interfere
with the current aesthetic and feels seamless on the way down to the surface"; "Lights and trails only (Recommended)".
"Planetary Annihilation: Titans" names the FEEL only (a whole round world you zoom from orbit to the ground, smoothly).
Nothing of its look, names, code or assets.

## Fixed (not reopened)
The five stages and the LOD method (coarse first, refined in place, rippling: `zoomfx.ts` rungs). STARFIELDPLUS's
dithered dots on its worker; its list entry, gate, defaults and saved knobs. Art: terrain, weather, planets are
simulation ("A simulated background isn't artwork"); lights and trails only for anything life-made; never a silhouette of
a city, building, boat, plane, monument or tree. Module gates are shared by every importer in a thread. No database
change, no keys, no new package (none needed: methods are ported). Test locally.
ROUND EIGHT, two decisions (Luke, 2026-12-18 05:29Z, "you have the yes", to his list's D8 and D9, relayed by the coordinator):
(1) D8, "keep the detail": round eight keeps its 3-cell spacing of samples. A 4-cell spacing (T6) is out, with no switch left in
the code: it was cheaper (range 1.01 about 2.6 ms a frame, the bake about 20% less) but the snow-rock faces lost their mid-tone
shadow shapes (strip: `I:\DEBASER\sessions\handovers\terrain-t6-strip.png`; 39 to 43% of the close cells differ).
(2) D9, the bake gate means the ground LOOKS complete within about a second, built with two helper threads and the picture as
judged; the total bake work may stay about 1.4 s.
ROUND EIGHT, two more (Luke, 2026-12-18 about 11:24Z, "you have all approvals", settling his list with its recommended answers, relayed by coordinator-1218):
(3) D10, the frame cost: keep the close-up ground's detail at about 3 ms more a frame (measured alone on the gaming PC: range 1.01 12.2 ms against
8.7, valley 1.004 12.6 against 10.3). `R8.on` goes on after B2 is wired and proved in a browser, on the coordinator's word.
(4) D3, the four ground looks as recommended: Q10 three planes and edge lines; Q11 look down longer; Q14 solid blocks; Q15 names and a few captions.

## What Luke will see
Following a rocky world with air, the wheel goes down through five stages. Each loads coarse first and sharpens in
place with the ripple he already knows; nothing pops, blanks or jumps; scrolling back climbs out the same way.
1. **ORBIT** (from the system view down to 2.4 radii): the whole round world turning, the same world he will land on:
   continents with mountain ranges and basins, coasts with pale shelves, ice caps, deserts, forests and jungles in their
   belts, seas that glint where the sun hits them, the cloud bands of its own weather casting soft shadows, a thin
   glowing rim of air, and a warm band of sunset along the day-night line. The night side shows its coasts by city light
   (MAN-MADE), lava glow on a volcanic world, aurora curtains near the poles of a world with thick air.
2. **ATMOSPHERE** (2.4 to 1.1 radii, today's tipping to SKYLINE): the curve of the world fills the bottom of the screen,
   the rim of air thickens into a glowing band, the cloud deck lies below with storms you can look down into (lightning
   flickering inside them), the land under it sharpening.
3. **SKY** (1.1 to about 1.01): you are inside the air. A sky coloured by its own air (blue, amber, violet: worked out
   from the planet's air and sun), a hazy horizon, the sunset glow if the sun is low; you pass DOWN THROUGH the cloud
   deck (a moment of grey-white dither, then the land below in the clouds' shadow); contrails, glints and meteors as now.
4. **TERRAIN** (about 1.01 to 1.0015): the land seen across, in perspective: mountain ranges rising against the sky with
   their sunlit and shaded faces, valleys with rivers winding to the coast, forests giving way to grassland and desert
   behind a range (its rain shadow), snow on the peaks, the far land fading blue into the haze.
5. **SURFACE** (down to about 1.00005, a low flight over the land): close relief, each biome with its own dither of ground
   (sand ripples, forest speckle, snow, rock, ice), surf on the shore, waves catching the sun, and at night only lights:
   city lights along coasts and rivers, boat lights with dotted wakes (MAN-MADE), lava, aurora.
The camera close to a world moves smoothly (Q3): it glides, turns and tilts on soft springs, the horizon never leaves the
screen below SKY, and it never snaps to a top-down view. Left alone near the ground it drifts slowly across the land,
turning toward coasts and mountains: a scene worth stopping on.
Gas giants, rings and anomalies keep DESCENT 7b's plan (stop in the cloud tops, fly through the ring's particle disc,
each anomaly its own pattern), drawn with this SPEC's globe and air (T8).

## The look (built as carefully as the engine)
- **Palettes from each world's own colours** (Q2): every biome has a natural hue (sea blue-teal, shelf turquoise, sand,
  grass, forest, jungle, tundra, ice, rock, snow, basalt, lava, rust, metal) mixed toward its world's colour and the
  theme's inks, so two worlds never look alike and each sits in the site's palette. Each biome is a 5-tone ramp whose
  shadow end leans cool (toward the world's night colour) and lit end warm (toward its sun's colour): light, not grey.
- **Light from its sun across relief**: normals from the height's gradient; low sun gives long dithered shading, ranges
  read as ranges. Terminator: a band of the air table's sunset colour on land, cloud and sky.
- **Air**: one small table per planet (sun angle x view angle x height -> colour, `terrain/atmosphere.ts`, ported from
  glsl-atmosphere, Unlicense) gives the rim glow, the sky's colour, the horizon haze and aerial perspective: far land
  shifts toward the sky's colour. Thin air: dark sky, crisp horizon; thick air: bright hazy sky, soft far land.
- **Oceans**: colour by depth (shelf to abyss), a sun glint (a short dithered streak of bright cells toward the sun),
  surf lines on shores, swell dithers at SURFACE.
- **Clouds**: the climate grid decides WHERE (as now); a detail noise drifted by the grid's wind gives their SHAPE at
  each stage; tops lit, undersides darker, shadows offset toward the sun on land and sea.
- **Night**: never empty: dim moonlit land when a moon is up (its light from bodies.ts), coasts traced by lights
  (MAN-MADE), lava glow, aurora on thick-air worlds near the poles (curtains of dithered light, light only).
- **Dither that stays on the ground** (`terrain/dither.ts`, our own from runevision's Dither3D idea): the pattern is tied
  to the ground's coordinates and doubles or halves by whole Bayer levels as the scale changes, so zooming through a
  stage never crawls or seams; screen-tied dither stays for the sky and space.
- **Target pictures** (the builder proves each push with a stage sheet the coordinator judges before `verify:clean`):
  ORBIT: a marbled globe with three or more biomes visible, clouds with shadows, rim and sunset band. ATMOSPHERE: the
  curve across the lower third, glowing rim, cloud deck with a storm. SKY: coloured gradient sky, haze, the deck from
  below or the land through its gaps. TERRAIN: a range across the middle distance, a river valley in front, haze behind.
  SURFACE: low over a coast at golden hour, surf, sand, forest behind, long shadows. NIGHT: a lit coastline and a river
  of lights under aurora. Each at 1366x768 and 1920x1080, on four worlds: wet temperate, desert, ice, volcanic or metal.

## The terrain model (one planet, shared by every stage and by the weather)
- **One seeded function on the sphere** (`terrain/planet.ts`): height and gradient at any point of the unit sphere in
  3D (no latitude/longitude, so no seam and no pole). Layers: continents (warped low-frequency noise, sea level from the
  world's water), ranges (ridged noise along cellular "plate" edges, so mountains come in chains), hills and valleys
  (derivative-damped fbm: each octave quieter where the land is already steep, which reads as erosion), craters on
  airless worlds (cellular). The noise: 3D simplex with its gradient, ported from webgl-noise (MIT). Octaves are added
  by LOD: a sample only computes the octaves its footprint can show (this is the LOD at its root).
- **Orbit equals ground**: every stage reads this function (through tiles); bandedDisc's 128x64 patch map retires for
  rocky worlds close up (it stays for gas giants and far discs). climate.ts reads its seas and heights from it too (H5),
  so the weather comes from the real land.
- **Tiles** (`terrain/tiles.ts`): a cube-sphere quadtree (6 faces), tiles of 33x33 samples (height, biome, river), baked
  in the worker in priority of their size on screen, at most ~1.5 ms a frame; the parent always exists (the six roots are
  baked on arrival, under 5 ms), so nothing is ever blank; between levels heights MORPH (CDLOD) so a finer tile arriving
  never steps, and it ripples in through `rungOf`/`rippleDraw` as every LOD change does. LRU cache ~600 tiles (~8 MB),
  keyed by (galaxy seed, system, planet).
- **Precision**: the camera lives in the PLANET frame in doubles: a ground point (unit vector) plus height in radii; rays
  are made in that frame; tiles store heights relative to their own mean in Float32; noise is sampled in doubles (the
  finest octave at SURFACE is about 2^17 waves round the planet: well inside a double). The Float32 scratch rule holds.
- **Rivers** (`terrain/rivers.ts`): mapgen4's method on a coarse cube-sphere grid (6 x 96 x 96), priority-flood then flow
  accumulation, baked in slices when SKY begins; drawn as dithered lines that widen downstream, refined by noise
  meanders at SURFACE.
- **Spin**: the camera turns WITH the planet below 2.4 radii (the land never slides under you); the sun moves across the
  sky at the day speed (Q1).

## The biome model (`terrain/biome.ts`)
- Inputs per point: mean heat and water from the climate grid (bilinear), height above sea (heat drops with height),
  latitude, distance to coast, RAIN SHADOW (height upwind along the grid's wind: mapgen4's method), river nearness.
- A Whittaker table (heat x water): ice sheet, tundra, boreal forest, temperate forest, grassland, savanna, hot desert,
  cold desert, jungle, wetland; plus coast sand, shelf, deep sea, bare rock and snow by height and slope.
- World types from bodies.ts and the climate: METAL (metal plains, mirror flats that glint, rust), VOLCANIC (basalt,
  glowing lava channels, ash), ICE WORLD, OCEAN WORLD (archipelagos), DESERT WORLD (dunes, salt flats), AIRLESS (regolith
  and craters, no air stages: ORBIT then straight to TERRAIN).
- Biome edges dithered (never hard lines); the same biome map drives the palettes, the ground dithers and where lights
  can be (cities on coasts, rivers and plains; never on ice, high rock or open desert).

## Weather over the terrain
climate.ts stays the weather's brain (Luke's "emergent and understandable"); this SPEC draws it better: clouds by
stage (bands from orbit, a deck with storms in ATMOSPHERE, the deck crossed in SKY, low cloud and fog in valleys at
TERRAIN), cloud shadows, rain as dithered grey veils under storms, snow over cold biomes, lightning (sky.ts) inside
storms. Weather and land in one frame (fixes B2), turning with the planet.

## The camera near a planet (`terrain/camera.ts`)
- Below 2.4 radii a planet-local camera replaces the orbit's Euler yaw/pitch: ground point, heading, tilt, height (log).
  Each has a target and a critically damped spring (no overshoot; ~0.25 s pan, ~0.35 s height, ~0.3 s turn), so every
  move eases in and out. No world "up", so no pole lock and no gimbal swing (B3).
- Tilt follows height by default (looking at the planet's middle at 2.4 radii, toward the horizon lower down, the
  horizon about a third from the top at SURFACE), plus the user's offset; below SKY the horizon is always on screen.
- Hand-over at 2.4 radii: the orbit's pose becomes the ground point and heading once, blended over 0.5 s; climbing out
  the reverse.
- Controls (Q3): drag grabs the ground (the point under the pointer stays under it), the wheel goes down toward the
  pointer, right-drag (or SHIFT-drag) turns and tilts, arrows pan, ESC climbs one stage. Idle near the ground: a slow
  scenic drift (Luke's IDLE TOUR can use it). Windows: the horizon is placed in the bare patch of desk, as today.
- Wheel: each notch takes the same share off the height (log height, as now), about 26 notches from 2.4 radii to the
  floor; a fast flick of the wheel moves farther.

## The bug fixes (from the scout, B1-B14)
- **Now, STARFIELD lane's sweep** (small, each live on its own): B3 pitch guard in the air; B5 night/ripple order; find
  and fix B10 (dark strokes) and B11 (the near body cut at a vertical edge); B9 depth by surface for glints and near bodies.
- **By this SPEC:** B1, B2, B6, B12-B14 by T2/T3/T5; B4, B7, B8 by T2/T4/T6 (one renderer per stage, no mixed dithers;
  relief, biomes and a lit night); `ground.ts`'s groundView retires after T5 (its light rules move); its removal is
  Luke's word, asked then.

## Budget
DESCENT's ceilings hold, alone on SERVER at 1366x768 (456x256 cells): every stage's view at most the SKYLINE ceiling,
9.39 ms median, 95% under 12 ms, labelled; the gaming PC measured too. The terrain REPLACES bandedDisc, nightTexture,
groundView and cloudDisc for the followed planet (together ~5 ms close up today), which pays for it. Tile, river and
air-table baking in slices of at most 1.5 ms a frame. Over budget: PRESENTABLE steps down once (globe samples per 2x2
block, then raycast columns two cells wide). A hidden tab draws nothing; reduced motion: one still frame.

## The pushes (each live on its own; red first; verify, checks:changed, capture + audit, the stage sheet judged by the
coordinator, push on the coordinator's word, deploy-status, npm run read, docs/STATE.md)
1. **T1 THE WORLD AS DATA (M):** `terrain/noise.ts`, `planet.ts`, `biome.ts`, `palette.ts`. Nothing on screen changes.
   `scripts/starfield-terrain.cjs <system> <planet>` prints a world's map (a PNG of height, biomes, palette) for the
   coordinator. *Proof:* same seed same world on every machine; 20 worlds all distinct; deserts in dry belts, ice at the
   poles, rain shadows behind ranges, airless worlds cratered; a sample under 2 us. *Red first:* a seed ignored, a
   biome table flipped, no lapse rate.
2. **T2 THE GLOBE (L, ORBIT and ATMOSPHERE):** `globe.ts`, `tiles.ts` (roots and first levels), `atmosphere.ts`,
   `dither.ts`; hook H1. Each cell a ray onto the sphere (perspective right: fixes B1's mapping close up), relief light,
   biomes, ocean glint, rim and sunset band, night coasts, clouds through the same projection (H5 so they sit over their
   seas). *Proof:* 1000 points: the globe's sea/land equals planet.ts's (>= 99%); no seam across cube faces; never a
   blank cell while tiles bake; ripples on each arrival; budget. *Red first:* a face rotated, a stale tile, a missing
   parent.
3. **T3 THE CAMERA (M):** `camera.ts`; hooks H2-H4. *Proof:* 1,000 random drags, wheels and turns: the horizon always on
   screen below SKY, no frame-to-frame jump over a set bound, no pitch lock, the ground point stays under the pointer
   while grabbed, the land does not slide (co-rotation), the hand-over at 2.4 radii without a step. *Red first:* Euler
   clamp restored (B3 returns), springs off, co-rotation off.
4. **T4 SKY AND WEATHER (M):** the sky from the air table, the cloud deck crossed, cloud shapes from detail noise on the
   grid's wind, cloud shadows, rain veils, valley fog; H6 (sky.ts's lights placed on the true horizon). *Proof:* clouds
   stay over the same land as time passes (B2), shadows offset toward the sun, the deck crossed with no blank frame.
5. **T5 TERRAIN (L):** `raycast.ts` (Voxel Space columns in the planet frame: near to far, a y-buffer, curvature, LOD by
   distance from the tiles with morphing), `rivers.ts`; the wheel's floor down to 1.0015; MAN-MADE lights moved onto it.
   *Proof:* hills hide what is behind them; a coast in TERRAIN matches the same coast seen from orbit; no LOD seam
   (adjacent levels differ by under a set height at their border); budget. *Red first:* no y-buffer, no morph, wrong
   curvature sign.
6. **T6 SURFACE (M):** the floor to 1.00005; extra octaves near; biome ground dithers; surf and waves; the idle scenic
   drift; night lights, lava, aurora. *Proof:* the floor holds, dither tied to the ground (a still camera's dither does
   not change as the clock runs; a zoom adds dots without moving the old ones).
7. **T7 OMEGA AND THE LOOK PASS (S):** the per-state API checked from CYCLICAL's wrapper (a galaxy's world lands the same
   as STARFIELDPLUS's), the look pass on the coordinator's notes from the sheets, the budget re-measured on SERVER and
   the PC, PRESENTABLE's terrain step. It owns T5c's speed gap (As built, "THE SPEED GAP"): every height from 1.03 to
   1.002 under DESCENT's ceilings on SERVER before `TERRAIN.on` turns on for visitors.
8. **T8 GAS GIANTS, RINGS, ANOMALIES (M; DESCENT 7b on the new globe):** cloud tops among moving bands, the ring's
   particle disc flown through, anomaly patterns. The coordinator decides whether this is the TERRAIN builder's or the
   STARFIELD lane's (it shares the globe and air: I'd give it to TERRAIN).

## File ownership
- **TERRAIN builder (new lane)** owns `app/lib/backdrops/starfieldplus/terrain/*` (`noise.ts`, `planet.ts`, `biome.ts`,
  `palette.ts`, `rivers.ts`, `tiles.ts`, `globe.ts`, `atmosphere.ts`, `dither.ts`, `camera.ts`, `raycast.ts`,
  `weather-view.ts`, `index.ts`), `Temp/check-starfield-terrain.cjs`, `scripts/starfield-terrain.cjs`,
  `scripts/drive-starfield-terrain.cjs` (its own drive, so it never edits the STARFIELD drive).
- **STARFIELD lane (local_24c2f2e4)** keeps `sim.ts`, `air.ts`, `ground.ts`, `climate.ts`, `sky.ts`, `closeup.ts`,
  `zoomfx.ts`, `stages.ts`, `layers.ts`, `bodies.ts`, `scripts/drive-starfieldplus.cjs`. The hooks are requests to it,
  each small and behind `TERRAIN.on` (off: every STARFIELDPLUS pin dot for dot):
  - **H1** drawPlanet: for the followed rocky world close up, `terrainDraw(...)` instead of bandedDisc + nightTexture +
    groundView + cloudDisc.
  - **H2** visitStep: below 2.4 radii the camera's basis comes from `terrain/camera.ts` (set rx..fz directly, no Euler).
  - **H3** input: drag, wheel, arrows and ESC in a terrain stage go to the terrain camera.
  - **H4** zoomLeast / airDistance: the floor follows the stage (1.03 today, 1.0015 after T5, 1.00005 after T6).
  - **H5** climate.ts conditionsOf reads seas and heights from `terrain/planet.ts` for rocky worlds (its pins move: gated).
  - **H6** sky.ts places its lights along the terrain camera's true horizon.
  - **H7** (the sweep) depth by surface for glints and near bodies (B9).
  If a hook can't land in time, the push ships without that part and says so; nothing in `starfieldplus/` is forked.

## What CYCLICAL OMEGA reuses (D10)
- `terrain/index.ts` exports pure functions: `makeWorld(body, seed)` (from bodies.ts's descriptor), `terrainDraw(ts,
  ...)`, `terrainCamera(ts, ...)`. All per-view state lives in a `TerrainState` held by the `StarState` (tile cache,
  camera, air table, rivers); module level holds only the shared gate `TERRAIN.on` and screen-sized scratch, safe
  because CYCLICAL keeps one galaxy state per thread (SPEC-3).
- Tiles are keyed by (galaxy seed, system, planet), so a dive into another galaxy never reuses another world's tiles.
- An optional `age` (SPEC-3's R3, 0 young to 1 spent) feeds the world: young worlds more volcanic and sharper, old
  worlds smoother and more eroded, spent worlds frozen. Unset = as STARFIELDPLUS.
- Nothing here needs the GPU; CYCLICAL's card path (D4) may later bake tiles there, behind the same API.

## Questions for Luke (ready for the box; at most four, recommendation first)
1. **Time: ANSWERED.** Luke, 2026-12-06 ~17:45Z, typed to the coordinator: "time should be similar to universe sandbox 2,
   if you think its appropriate then adjsut it when zoomed, but make this clear in a scale on the screen that is subtle
   still". So:
   - time runs at a stated rate, the way a sandbox shows it;
   - the rate eases slower as the camera nears the ground (about 10 minutes a day at the bottom is the starting curve);
   - a small, dim time-scale readout in the theme's ink always says the current rate (for example "1 S = 1 DAY") and
     changes as it eases;
   - the rate and its readout are one piece shared with CYCLICAL OMEGA's time controls (SPEC-starfield-3 D10);
   - "Universe Sandbox 2" names the feel only.
2. **Land colours: ANSWERED.** Luke, 2026-12-06 ~18:50Z, in the question box: "Natural, tinted (Recommended)": green
   forests, sand deserts, white ice, blue-teal seas, each shifted toward its world's own colour and the theme.
3. **The mouse close to a planet: ANSWERED.** Luke, 2026-12-06 ~18:50Z, in the question box: "Grab the ground
   (Recommended)": drag slides the land under the pointer, the wheel goes toward where you point, right-drag turns and
   tilts, left alone it drifts slowly over the land.
4. **Mountains: SETTLED by coordinator-1206, 2026-12-06: our own free erosion method** (ridges and eroded slopes from
   derivative-damped noise and the rain-shadow and river pass; nothing MPL comes into the site, so nothing to ask Luke).

## Proof for every push
Red first (a planted fault per claim, each caught); every Temp/check-starfieldplus*.cjs print unchanged with
`TERRAIN.on` off; the new `Temp/check-starfield-terrain.cjs` for the push's claims (it tests what is drawn and what the
camera does, not strings); frames measured alone through heavy-step, labelled by machine; the stage sheet (four worlds x
the push's stages x day/dusk/night, 1366 and 1920) sent to the coordinator, who judges it against "fantastic and
alluring scenes" before verify:clean; a local drive (its own `scripts/drive-starfield-terrain.cjs`, the gaming PC first).

## As built
- **T1 THE WORLD AS DATA** (live 4a327038, 2026-12-06): as planned. A sample is under 2 us at ORBIT only (2.5-5 us
  closer, gaming PC alone); tiles carry it from T2 on.
- **T2 THE GLOBE** (2026-12-06, behind `TERRAIN.on`, on screen once H1 lands). Two deviations, accepted by
  coordinator-1206:
  1. Not "each cell a ray": one ray a cell cost 7-110 ms a frame on SERVER. A ray every SN cells, by the disc's size
     on screen (SN 1 up to 6000 cells, 2 up to 24000, else 3); the cells between are blended from the four samples
     round them (the biome picked by a dither, the tone from samples of the same sea/land kind, so coasts stay crisp).
     Tile level from the geometric mean of a cell's two footprints (sqrt of facing), so coasts along the limb stay sharp.
  2. GLOBE is not ">= 99%": a coast's edge is dithered one tile sample wide by design, so a coast's cells may take
     either side. The claim is >= 95% of 1000 cells AND at most 2 of 1000 wrong with no coast within two cells.
     Measured 97.1% (0 inland) and 96.1% (1 inland) at two turns; a rotated face or a stale tile breaks it.
  - Budget, gaming PC alone, settled, median of 20 (s3p1 temperate / s5p0 desert): 1366 ORBIT 2.0-3.2 ms, ORBIT LOW
    4.8-7.9, ATMOSPHERE 3.0-5.2, ATMOSPHERE LOW 3.0-4.7; 1920 ORBIT 2.3-2.9, ORBIT LOW 9.5-12.2, ATMOSPHERE 6.2-7.7,
    ATMOSPHERE LOW 6.5-8.3. ORBIT LOW and 1920 are over the ~5 ms share. SERVER not measured alone (busy all session).
  - **Gate condition** (coordinator-1206): `TERRAIN.on` does not go on for Luke until ORBIT LOW and 1920 are inside the
    share, measured alone on the gaming PC AND on SERVER.
  - Look order (coordinator-1206): the sunset terminator first in T3 (a narrow warm band following the sphere's curve,
    dithered into night, not a straight brown column; ATMOSPHERE LOW's heavy sunset with it); desert flatness and
    blocky cloud edges in T4/T7.
- **T3, first part: THE LINE INTO NIGHT** (2026-12-06, behind `TERRAIN.on`). By the sun's height mu (the cosine from
  overhead), so every edge is a circle about the sun's point and bends with the globe: night dithered in from mu 0.02 to
  -0.045 (T2: 0.07 to -0.16); the warm band within 0.02 (T2: 0.07), a share of its cells that falls to a third close in
  (ATMOSPHERE LOW); clouds lit above 0.04, dark by -0.04; the air warms only once under 0.4% of the blue gets through (T2:
  12%) and its light is gone by mu -0.05. Seen edge-on (the print's SUNSET light) any circle is a straight line, so the
  print has a DUSK column too, a low sun from the camera's side, where the band curves. TERMINATOR claim: on open sea the
  air's warmth lies within 0.04 of the line (measured 0.019), night is whole past -0.06, nothing above 0.04 is night; T2's
  band, night dither and warm haze each turn it red. The fast paths still match the per-cell path (4-150 cells of 2-4
  million differ, the block-averaged haze colour, as in T2).
- **T3b: BIOME CONTRAST UNDER THE TINT** (2026-12-06, coordinator-1206 after H1's look note: "the tint as a lean, not a
  wash"). `palette.ts`: each natural hue is pushed further from its own grey before the tint (land 1.4, water 1.2), the
  world's colour leans in by 15% on land and 8% on water (T2: 24% and 12%), the lit end lightens less (land 0.08 and 0.2
  toward white, was 0.14 and 0.32; its first step takes 0.16 of the sun, so pale ice still leans to a pale blue sun), and airless worlds get pale, slightly warm highlands (REGOLITH: moon-ink with
  sepia-paper) on near-black maria (MARE: nigrosine). CONTRAST claim, under a mint and an orchid world: highlands at least
  2.5 times as light as maria (measured 3.08; T2 1.41), the living biomes' middle tones spread at least 78 (measured 84.4;
  T2 52.1); T2's tint, muted hues and grey highlands each turn it red. Known: at ORBIT LOW an airless world's highlands
  read near white, with little shading (fixed in T3b2).
- **T3b2: AIRLESS HIGHLANDS TEXTURED, MARIA SHORES RAGGED** (2026-12-06, coordinator-1206 on T3b's pictures: "highlands
  clearly lighter than maria but still textured, so crater rims and shadows read in them ... and a dithered, uneven edge
  between highland and mare"). `palette.ts`: REGOLITH is a mid-light warm grey (nigrosine with 0.55 moon-ink and a little
  sepia-paper), not T3b's near-white, and its lit tones step further toward white (0.16 and 0.36, as T2's did: `STEP_LIT`);
  MARE a touch darker to keep them apart (highlands 2.75 times as light). `tiles.ts`: the maria end at a cliff in the
  height (where plates meet), sharper than a sample, so no rule on the height could move the line; an airless world's
  mare or highland sample near the shore's height is decided by the height read a little to one side (a domain warp: up
  to 0.012 radians by two octaves of noise tied to the ground, plus a fine noise of 3.5 footprints for the dither). Tied
  to the point on the sphere, so shared tile edges agree and the ragged coast is the same from orbit to the ground; only
  its fine dither, a sample wide, is drawn anew at each level, as the biome jitter is. The shift is taken in all three
  directions, so no axes along the ground are picked and nothing jumps near the poles (the credit review caught the first
  version switching axes about 6 degrees from each pole: a jump of up to 0.038 radians there, now 3e-8). RELIEF claim:
  an airless world from orbit, where the sun is high (mu 0.6 up), neighbouring highland cells differ in lightness by at
  least 6.9 on average, 70% of T2's 9.91 (measured 8.06; T3b's palette 2.52, red first); T3b's near-white highlands and
  the longer lit steps off each turn it red. Temperate and desert prints are unchanged pixel for pixel; ATMOSPHERE LOW
  airless looks as before.
- **T3c: THE CAMERA AND TIME, AS PURE MODULES** (2026-12-07, behind `TERRAIN.on`; nothing is drawn through them yet:
  T3d makes `globe.ts` draw through the camera, and STARFIELD wires them into OMEGA). `time.ts` (Q1, the split with
  CYCLICAL): ONE pure function, `timeEase(away, floor?)`: 1 from 2.4 radii out (`away` is the distance from the
  planet's middle in radii, as GlobeView.away, so 1 is the ground), then a smootherstep in log height down to 1/600 at the
  floor (a day in about ten minutes when the orbit runs a day a second); no label and no drawing (CYCLICAL owns the rate,
  the readout and its drawing). `camera.ts` (Q3, "Grab the ground"): the pose lives in the planet's frame (a ground
  point, a heading carried along by parallel transport, so no world up and no pole lock, log height, the user's tilt);
  every aim is reached through a critically damped spring (pan 0.25 s, height 0.35 s, turn 0.3 s). Tilt follows height:
  straight down at 2.4 radii, the horizon about a third from the top at SKY (1.1) and below, held on screen. Drag grabs the
  ground (the point under the pointer stays under it; one drag move is capped at 3 heights, and a cut move re-grabs),
  letting go glides, the wheel takes the same share off the height each notch (26 from 2.4 radii to the floor) toward the
  pointer, right-drag turns and tilts, arrows pan, idle near the ground drifts slowly after 8 s. `cameraFromOrbit` is
  the hand-over at 2.4 radii (exact, no step); `worldBasis` turns the planet-frame basis into the scene's, so the land
  turns with the planet (co-rotation). TIME claim: exactly 1 from 2.4 radii out, never rising coming down, 1/600 at the
  floor, no step over 1% across 4,000 even steps in log height (worst 0.34%). CAMERA claim: 1,000 seeded random drags,
  wheels, turns and pans: every grabbed point held to 1e-14 (601 holds), at most 15% of drag moves cut (58 of 659), the
  horizon on screen in all 15,176 frames below SKY, no frame turning more than 0.2 rad (worst 0.125), moving more than 8
  heights (worst 6.0) or changing height by more than 0.12 in log (worst 0.074), 35 pole crossings with no lock, the land
  not sliding, the hand-over exact. Red first: time in eight steps, a bottom ten times too fast, springs off, the heading
  locked to north (the pole lock), co-rotation off and the hold never pinned each turn their claim red. The credit review
  found two let-go faults, both fixed and claimed red first: a still pointer sends no moves, so a pan's last speed was
  flung on let-go after a pause (0.9 of a height; now the held speed fades over 0.1 s, HOLD_FADE: 2e-7), and after a hold
  past 8 s the idle drift began the moment the ground was let go (letting go now counts as input). Hooks H2-H4 now go
  to OMEGA's per-state `features.terrain` (STARFIELDPLUS is frozen at tag starfieldplus-1).
- **T3d: THE GLOBE DRAWN THROUGH THE CAMERA** (2026-12-07, behind `TERRAIN.on`). `GlobeView` takes an optional
  `camera` (camera.ts `cameraBasis`, in the planet's frame) and `fovHalf`; with one, `terrainDraw` draws from wherever
  the camera is: ORBIT down through ATMOSPHERE, SKY and TERRAIN with the horizon and the air above it. The basis is turned
  into the disc's facing frame by M's transpose, so every ray is the disc's own arithmetic and the land turns with the
  planet for free; without a camera every frame is byte for byte the same as before (the stage prints of an airless, a
  temperate and a desert world compared). Rays that miss are kept as samples near the planet's side (within a stride and a
  half) so cells at the horizon blend from four; blocks at or above the horizon take each cell's own ray (ground, air or
  empty); the air from inside is the rim at the ray's lowest height (a full sky gradient from below is T4). Cloud shadows
  through a camera take the disc's own step (0.035 radii toward the sun along the ground) as the camera's screen shows it,
  and are left out where that step is longer than 8 samples (close in it spanned the screen and copied far clouds as
  straight-edged blocks; T7's clouds bring their own shadows; that cap is proved by the prints, not a claim). CAMVIEW
  claim, judged against plain ray arithmetic in the check: a camera at the disc's own viewpoint, the planet turned and
  leaning, draws 99.90% and 100% of the cells as the disc does (bar 99.5%, at 2.4 and 1.6 radii); low at 0.06 radii every
  cell whose ray meets the ground is drawn (no holes; ground 62% of the screen, bar 30%, the horizon across it); with no air
  no cell more than 2 cells clear of the planet or looking away from it is drawn (0 of 11,742), nor any looking
  straight up from 0.06 radii (where every ray's line run backward meets the planet). Red first: the basis turned
  by M instead of its transpose, every block taken as wholly on the ground, and ground met behind the camera each turn
  CAMVIEW red. `node scripts/starfield-terrain.cjs --low <s> <p>` prints 1.4, 1.1, 1.03 and 1.01 radii at four lights
  (a settled frame 5-11 ms at 1366 on a busy machine; the alone figure goes with the gate). `terrainEase` (time.ts) is
  `timeEase` in shared/time-scale.ts's `TimeEase` shape (height above the ground, 0 the ground), the one to wire where a
  TimeEase is wanted (coordinator-1206: called straight, timeEase would read the ground a radius too low); claimed equal to
  timeEase(1 + h) from the ground out, the bottom at the ground, red first with the radius dropped. Next: OMEGA's
  `features.terrain` (H2-H4) asked of STARFIELD through the coordinator.
- **T4 (first part): THE SKY FROM BELOW** (2026-12-07, behind `TERRAIN.on`). Through a camera lower than 0.1 radii
  above the ground (`SKY_FROM`, the SKY stage's 1.1) the sky fills what the ground leaves, fading in on a smootherstep to
  all of it at 0.01 radii (`SKY_FULL`), on worlds with air only: coloured by the air table at the sun's height over the
  camera, deeper overhead (a fifth of the way to the night's air) and paler at the horizon (lifted toward white: the
  haze), with a warm glow toward a low sun near the horizon that outlasts sunset a little (the twilight arch). Its
  strength is drawn in five dithered steps (the screen's own Bayer); from 0.3 it covers what is already there (the stars,
  by day), fainter it fills empty cells only, so stars stay at night and show through at dusk. The rim (the shell seen from
  outside) fades out as the sky fades in. Without a camera, or above 1.1 radii, every frame is byte for byte as before
  (the disc's stage prints of three worlds compared). SKY claim (judged against each cell's own ray in the check, a level
  camera over the temperate world): at 1.01 radii by day the sky covers 100% of 15,530 open-sky cells, the stars beneath
  it included (bar 95%), the horizon 1.46 times lighter than overhead (bar 1.15); at night 100% of the stars stay and no
  sky cell is lit; at 1.2 radii no star is covered; coming down from 1.12 radii the sky rises with a worst step of 4.4%
  of its whole rise (bar 12%). Red first: the sky begun a radius up, never drawn over the stars, the gradient flipped,
  lit as by day whatever the sun's height, and switched on in one step each turn SKY red. The first run of the claim
  caught a real fault: low down, the rim's glow (a limb seen from outside) beat the sky and left half the day sky's stars
  showing; hence the rim's fade.
- **T4 (second part): DUNES, EACH KIND'S AIR, VALLEY FOG** (2026-12-07, behind `TERRAIN.on`; the cloud lanes written off,
  coordinator-1206). DUNES (`terrain/dunes.ts`): sand seas on a world's dry, hot, low and gentle ground (a desert world's
  sand reaches wetter and cooler ground than an Earth-like one's; none on airless or volcanic worlds, under the sea or in
  wet ground), read from the climate biomeAt leaves and the biome's fixed slope, so a place has the same sand at every
  level. Transverse dunes: a whole number of waves round the planet's axis (no seam), bent by slow noise so the crests
  wander and fork, each wave a long windward slope and a steep slip face (three times steeper), broken into fields and
  bare flats; draa (~27 km apart on an Earth-sized world, up to ~760 m) and dunes a fifth the size on them, their crests
  a little oblique. Each fades in once its crests span four footprints, so nothing pops and from orbit the deserts are as
  before. The sand seas fade out from 60 to 75 degrees of latitude, where the waves would crowd into spikes (credit
  review). Added to the tile's height and slope after the biome (the biome is unchanged). EACH KIND'S AIR
  (`atmosphere.ts` `KIND_AIR`, coordinator ruling 1): desert air butterscotch by day with a cool, pale dusk round a low
  sun (as Mars's), volcanic sulphur and ash, ice thin and pale, ocean a deeper blue; Earth-like air as before. VALLEY FOG
  (`globe.ts` `fogOf`): mist lying in ground lower than its surroundings (read three tile levels coarser), on wet worlds
  (Earth-like, ocean, ice), while the sun is low, gone by midday, lit as the haze is (so unseen in the dark), close in
  only (from a footprint of 0.0024 radians); it thickens the cell's haze share, so it takes the air's own colour and every
  drawing path carries it unchanged. A view's `fog: false` turns it off (a settings switch; the checks compare with it).
  Claims: DUNES (59% of desert-world land is sand sea, all in dry biomes, none where it does not belong, 0.119 tall close
  in and 0 from orbit, worst step coming down 0.0098 against a bar of 0.018), SLOPE (the dunes' slope exact at every one
  of the points tried), TRANSVERSE (the slope east 1.7 times north, the slip face 3.06 times the windward slope),
  KINDAIR (the desert's day air warm, the temperate world's blue, the kinds 213 to 237 apart, ice lighter; drawn from
  1.01 radii 100% of the desert's sky warm, none of the temperate world's), FOG (fogOf's shape; at morning low over the
  temperate world it changes 6,266 of 28,800 ground cells, and nothing at noon, at night, over a desert world or from 1.4
  radii). Red first: the dunes stepping in, the crests along the wind, sand everywhere, no slip face, the bend left out of
  the slope; each kind's air ignored, the globe's air made without the kind; the fog read from its own tile (no valleys),
  all day, glowing in the dark, seen from orbit, stepping in. Found on the way: the fog first took the haze's colour
  without its light and glowed red on the night side (fixed: lit as the haze is, and the NIGHT claim guards it); STARFIELD's OMEGA frame at 1.008 radii showed the page
  (brown) through a faint night sky from below (fixed: inside the air the sky leaves no bare cell, the black dithered in as the sky fades in so there is no step
  coming down; SKY claims at 1.01 and 1.07 radii). Still
  T4: the cloud deck crossed and rain veils, with T7's clouds (an API run, `omega-api-clouds-head.md`).
- **T5 (first part): RIVERS AND LAKES** (2026-12-07, behind `TERRAIN.on`). `terrain/rivers.ts` came from an API run
  (`omega-api-rivers-head.md`, Sonnet; its report `Temp/cloud/REPORT-terrain-rivers-api.md`, its own check
  `Temp/check-terrain-rivers.cjs` and 23 plants): pure functions over a 6 x 96 x 96 cube-sphere grid of the world's own
  heights, flooded from the sea (priority flood), the pits left as lakes with one level each, rain by wetness flowing
  downhill, channels drawn between cells and meandering by octaves that fade in by footprint, valleys carved under the big
  rivers (at most 0.03). On Earth-like, ocean, ice and desert worlds only. Wired here through `tiles.ts`: a land sample
  that a river or a lake covers is water (the shallow sea's biome, or sea ice where the ground is frozen or on an ice
  world), a lake's samples lie flat at its level, the carve is taken from the height; the edge dithered as the coasts are.
  The rivers' width halved from the API run's (`RIVER_WIDTH` 2.5e-4: the greatest about 35 km across on an Earth-sized
  world; at 5e-4 they read as seas close in). Baked in slices the live way: the rivers take half of the tile budget until
  done (about 0.2 s of work for a temperate world, spread over frames), then every tile baked before them is baked again,
  coarsest first, after the wanted tiles, keeping its fade-in time. The checks and prints bake them at once
  (`riversAtOnce`); GLOBE and FIRST, whose bars are planet.ts's own sea and land, turn them off (`riversOff`). Claims:
  RIVERS (near the greatest river and on lakes 2,139 land samples water with the rivers, none without; 49 carved, none
  raised; 1,899 lake samples all at their lake's level; an ice world's rivers frozen (65 samples), an airless world's none;
  coming in by slices the settled frame is the same as at once, and dry first). Red first: the tiles never baked again
  once the rivers are done, the carve ignored, a lake not at its level, rivers never frozen. The rivers check's NO POP
  claim now descends on 400 river points (was 60): with thinner rivers 60 left the meander pop-in plant green.
- **T5 (second part): TRIBUTARIES AND GREEN BANKS** (2026-12-07, behind `TERRAIN.on`; coordinator-1206's polish note: "at
  1.01-1.03 the tributaries should read as thin winding lines over land, reaching inland"). Close in (a footprint under
  `LINE_FP` 0.004, fading in over a factor of two) a channel is drawn at least `LINE_W` 3 footprints wide with a
  footprint-soft edge, and channels from `LINE_SHOW` 0.5 cells of flow show (fading in from 0.15): the small rivers as
  thin lines, every wet enough cell draining; truly dry ground (wetness under about 0.2) none. The great rivers keep
  their width; from orbit nothing changes. River nearness: inside a big river's valley (its carve) dry biomes (hot and
  cold desert, dunes, salt) turn to grass and savanna to forest, strongest at the channel and dithered out to the
  valley's rim (the Nile's green strip). Limit: the river grid is 96 cells a face (a cell ~110 km on an Earth-sized
  world), so right under a 1.01 camera there are only a cell or two and no finer channels; sub-cell tributaries would be
  their own piece. Claims: the rivers check's 12 LINES (close in 141 of 12,000 points on thin lines, none from LINE_FP,
  worst step coming down 0.029 against 0.06), RIVERS green banks (32 dry samples greened, none outside a valley). Red
  first: no thin lines, the lines popping in, the lines seen from orbit, no green banks, banks outside the valleys.
  Found on the way: a line about a sample wide with a half-footprint edge jumped 0.19 between points 3e-6 apart as the
  meander bent it (the rivers check's seam claim): the edge is now a footprint soft close in. Prints:
  `TERRAIN_AT=river|inland`.
- **T5c: THE GROUND STANDS UP (RAYCAST)** (2026-12-07, behind `TERRAIN.on`). Through a camera under 1.03 radii the hills
  stand up and hide what is behind them. `terrain/raycast.ts` came from an API run (`omega-api-raycast-head.md`, its
  report `Temp/cloud/REPORT-terrain-raycast-api.md`, its own check `Temp/check-terrain-raycast.cjs`): Voxel-Space-style
  columns, one plane per sample column through the camera, walked over the sphere near to far with a y-buffer, the
  ground met exactly between march points, a step of one footprint (growing with distance). Added here: the march's
  `step` (globe.ts walks 2 footprints and reads the heights as smooth, so nothing finer than a step flickers) and each
  column's skyline `top` (the highest view angle the ground reached, finer than the rows, so only the sample rows are
  filled and a ridge's line is still placed to the cell). `terrain/heights.ts` reads the height from the baked tiles at
  a footprint: the continuous level whose samples are a footprint apart, the next level fading in over the last half of
  each octave (no LOD seam coming down), a new tile dissolving in from its parent's height, the sea at 0. globe.ts: from
  1.03 the heights grow in to all of them at 1.02 (a smoothstep), drawn as tall as the light draws the relief close in;
  the camera rides that far above the ground under it; hits are drawn from the grid, a miss just over a ridge stands on
  its top, and at the horizon a cell is ground below the line drawn between the columns' skylines. Claims: COASTMATCH (at
  1.01 and 1.003 over a temperate coast the sea lies flat, 307 of 307 samples, and level ground is met where the smooth
  sphere meets it, 638 of 638 within 3 footprints; 87% of hits raised), LODSEAM (coming down from a footprint of 0.01 to
  1e-6 the worst step is 11% of a level's difference, 24 points), the raycast check's 9 (4b SKYLINE new: the first row met
  is the first at or below the skyline, which does not move with ten times the rows). Red first: heights read in the
  wrong frame (sea flat 1 of 337), no morph between levels, the skyline taken where the ground starts, the skyline part of
  a row low; the raycast check's 17 plants. Limits (the API's, judged in the prints): each column walked in one plane, so
  at 1.003 the bottom rows land up to 2.5 footprints aside (a smooth shift underfoot, never a seam); vertical streaks on
  steep faces. Found on the way: the heights first asked for the tiles they read (as the ground does), so under a settled
  view the bake queue kept going and two draws of the same state differed (STARFIELD's descent check, "no hole bends the
  view": 795 cells, 216 with the camera lift alone); globe.ts now reads them without asking (`heightAt(..., ask)`), only
  what the drawn ground asked for, the coarser tile standing in elsewhere (the prints unchanged). Prints:
  `TERRAIN_AT=range` (before the highest range), LOW rows at 1.005 and 1.002.
  **THE SPEED GAP (T7 below):** T5c's frames were 14-20 ms close in against DESCENT's 9.39 ms median, 12 ms 95%.
- **T7 SPEED AND THE GROUND'S LOOK (2026-12-11, before anything else of T7: coordinator-1211).**
  **Speed.** The whole engine frame (the step and the picture) on SERVER at 456 x 256 cells, STARFIELD's skip of the hidden
  afterglow and orbit dots counted in (9d628f7d: gone below 1.1 radii), median / 95%:

  | height | ordinary priority | raised priority | ceilings |
  |---|---|---|---|
  | 1.1 | 5.7 / 10.2 ms | 5.3 / 6.7 ms | 9.39 / 12 ms |
  | 1.03 | 8.5 / **17.3** ms | 7.9 / 9.5 ms | 9.39 / 12 ms |
  | 1.01 | 6.7 / 11.3 ms | 6.2 / 7.1 ms | 9.39 / 12 ms |
  | 1.005 | 7.7 / **13.5** ms | 6.9 / 8.7 ms | 9.39 / 12 ms |
  | 1.002 | 6.9 / 10.8 ms | 6.4 / 7.7 ms | 9.39 / 12 ms |

  Alone in SERVER's queue, 2026-12-11 04:07-04:11Z. Every median passes; at ordinary priority the 95% misses at two
  heights. The same build with the timing's priority raised over SERVER's other programs passes everywhere, and the
  processor time a frame is much the same both ways, so the misses look like those programs taking the processor (read
  from that, not proved); coordinator-1211 ruled on the raised run (the budget measures our drawing): the gate passes. 1.03 is the dearest because the sun was up in that view: STARFIELD's sun up close (`sunClose`,
  `sunDisc`) is 2 to 3 ms of it.

  Measured by `node Temp/terrain/frame-one.cjs <compiled> [--skip] [--high]` (settled first, the land turning under the
  camera). What was cut: the march reads two columns a stride and steps two footprints along the ground; blocks of one thing
  (sky, space, solid cloud, one biome by day, two biomes, night) drawn without asking each cell; the haze once a block; the
  clouds read at every other sample below 1.12 radii; the sky's colours from a table. Above all, the per-sample and per-block
  loops moved out of terrainDraw into functions called a row at a time with their numbers in locals: the one long function
  was compiled and thrown away again and again by the engine (thousands of times a minute). Any new hot loop goes the same
  way. The ground keeps its 3-cell samples (4 was tried and put back: coarser, and not needed).
  **Look** (the coordinator's three notes on T5c's picture; all close in, below the raycast's 1.03, unless said):
  steep faces are rock by slope (`ROCK_FROM`, rust on desert and metal worlds, basalt on volcanic ones) in bands following
  the height, no longer snow stretched down the face; other faces a fine grain lit from above (`grainMap`); the white
  lozenges were craters a few cells wide, so a world with air now draws none finer than `CRATER_WORN`; a frozen stream on a
  steep face stays snow (`FROZEN_STEEP`); the painted clouds thin off the ground as it stands up (on a mountain they were
  flat patches; clouds overhead are the CLOUDS step's); at night, from 1.16 radii down, starlight on the slopes turned to one
  side of the sky, on water and on cloud (`starPal`). It costs 0.2-0.3 ms a frame. Claims CLIFF (bare rock low over the
  range) and STARLIT (the night ground's dither), red first with three new plants (64 in all); SAME repinned (the craters).
- **T7 CLOUDS OVERHEAD (2026-12-11).** Under the cloud deck (`DECK`, 0.022 radii up; growing in over the last `DECK_FADE`
  as the camera comes down through it) the planet's own clouds hang in the sky: each sky sample's ray to the deck's shell,
  read there as the clouds are from above with two finer turns of the detail map, every other sample asked and the ones
  between blended; white by day, dark under their thick parts, warm at sunset, faint at night, paler toward the horizon.
  Only on the sky: the ground is the same to the cell. About 0.7 ms a frame. Alone on SERVER, raised priority, skips stubbed,
  median / 95% ms: 1.03 6.9/9.0, 1.015 8.5/10.1, 1.01 9.4/10.9, 1.005 8.5/9.9, 1.002 8.2/9.7, all inside 9.39 / 12; 1.018 was
  OVER at 10.2/11.8 (9.0/10.7 without the clouds), where the sun is in view and costs about 2 ms more outside the terrain's
  code. Trimmed a little since (the same picture, not timed alone again). The API run's clouds (29cdb2e8) are not used:
  1.7 us a read was too dear for every sample. With it: lake shores and river banks ragged at every scale (a lake close up
  was a straight-sided slab), and a lit rock ledge no longer takes the sun's gold, nor a lit snow facet goes one flat white. Claim DECK (none above the deck, some
  coming through it, a fifth of the sky at least under it, no ground changed); 3 plants (67 in all).
- **T7 SMALL STREAMS (2026-12-11, `terrain/subrivers.ts`, the API run's, read our own way).** From tile level 10 (about 1.005
  radii down on wet land) branching streams run through the country between the rivers and into them: water in the bed, ice
  in the cold, a shallow valley (the deeper of it and the river's, never both), green banks in dry country, none on a face
  too steep to hold one. A tile gathers the streams near it ONCE (`streamsNear`) and each of its samples reads that handful
  (`streamAt`): about 0.1 to 0.25 ms more a tile at levels 10 to 12, nothing beyond, and nothing a frame once baked (the API run's way, every sample
  searching for itself, was 0.4 to 72 ms a tile). Streams cover 2 to 5% of wet land. Lake shores are ragged further out
  (SHORE 12). Claims STREAMS (six: water where a stream is and nowhere else, the valley, steep faces, ice, tile edges) with
  6 plants (73 in all), and the API run's own check, `Temp/check-terrain-subrivers.cjs`.
- **T6 NIGHT LIGHTS (2026-12-11, `townLight` in globe.ts).** With MAN-MADE on, a town close in was one yellow slab as big as
  its 1/900 radian square. Now its ground is halved again and again as the camera comes down (never under about a cell and a
  half, eight times at most): a lit square keeps its light in one quarter, new ones come on in the dark between, thick in the
  town's middle, so it opens into a small cluster of points. From far it is as it was to the cell. At night with MAN-MADE on
  it costs about 0.2 to 1 ms a frame (busy SERVER, the draw alone), by day nothing. Claim TOWNS (four) with 3 plants (76 in all).
- **T7 CRISP ROCK AND SNOW, AND WISPS (2026-12-11, coordinator-1211's LOOK notes).** From 1.0095 radii down (all of it by
  1.0075), by day, under no cloud, rock, snow, ice and steep faces are drawn a cell at a time (`crispBlock` in globe.ts):
  stepped tones with no dither, a hard ragged snow line, loose stones as single cells, thickest under the faces. The grain
  and the stones are read off the ground (two scales, blended), so they stay put as the camera moves; the smooth grain those
  grounds had is no longer worked out there. Not on the speckled frost of an ice world's plains (COLD_DESERT), which in hard
  cells was a checkered cloth. Beside other work on SERVER it costs about 0.1 to 0.4 ms a frame against the build before;
  alone there the whole frame is 7.67 ms at 1.01 (95%: 9.26), 9.07 at 1.005 (10.49), 7.84 at 1.002 (8.81): inside the gate.
  With it: far off the clouds overhead are worn into wisps and gaps (`DECK_WORN`), where their underside was one smooth
  line that read as hills floating over the horizon. Claims CRISP (two) and WISPS with 5 plants (81 in all).
- **T7 SQUARE EDGES (2026-12-11, coordinator-1211's LOOK notes).** The grey patches with straight sides and right-angled
  corners at 1.27 radii were the SEA'S SHORE: the land ran so smoothly into the sea that its shore had nothing finer than
  a few dozen cells, and a smooth line read every 3 cells draws as straight sides. (Not a coarse tile, a cube edge or a
  lake: each ruled out in the scene itself.) So land near the sea's height now wanders about it (`COAST_*` in planet.ts):
  bays, inlets and islands from orbit, beaches still clean from low down; heights and slopes stay exact. The square cloud
  was cut off along the climate grid's lines (`cloudAt` in globe.ts): it now thins out to its edge. A lake's shore no
  longer follows the river grid's lines either (rivers.ts). Claims COASTS (9) with 5 plants (86 in all). No cost a frame.
- **T7 SPEED IN OMEGA (2026-12-11, coordinator-1211's order: 17 ms in the middle at every stop of the gaming PC's flight,
  nothing over 50 on the way down).** The slow stops were the rocky worlds (the gas giants beside them were 17 already).
  Four cuts, all in terrain/: A VIEW AT REST (rest.ts) keeps its samples and takes a new set a quarter of the rows a frame,
  drawn once it is whole; the first frame that moves is sampled whole. A FAST MOVE on a big screen (over 120,000 cells)
  samples every 4 cells in place of 3, sharp again when it stops. THE WARM-UP: code run for the first time ran uncompiled,
  a long frame at each new thing on the way down (the sky, the ground standing up, the night, the deck), so when a world is
  first drawn on a big screen 48 pictures of 64 by 36 cells, from every height by day, dusk and night, are drawn out of sight,
  one every other frame, once a page; and a frame's numbers are said once to be any number (\`loosen\`). A NEW WORLD's
  cloud detail map is made over 16 frames, not in its first one. Check: REST, 5 plants. The gaming PC, 1920 by 1080, the
  middle frame before and after: home close 32 to 17, over the cold ground 32 to 17, down to it 32 to 17, down through the
  living sky 31 to 17; the worst on the way down 82 to 42. Left at 31: a planet in front of a sun that fills the screen
  (the sun's own flames, `sunBurn`, STARFIELD's), where the terrain's share is under half.
  A PLANET MET FOR THE FIRST TIME (2026-12-11) was made whole in the frame it was first drawn, one frame of about 80 ms.
  In a browser `terrainWorld` now makes it 4 ms a frame and says null till it is whole (about 15 frames: the planet, 5 to
  40 cells across by then, keeps the look it had); node's checks still get theirs at once (`TerrainState.sliced`). Check:
  MEET, 3 plants. Rolling out from home 58 to 40. What is left over 50 on arriving anywhere is the settings window's
  layout (`sheetLayout`, sheet.ts: 19,683 ways tried at every render while it is open), not the sky.
