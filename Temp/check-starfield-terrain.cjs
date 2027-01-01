/*
 * R1206-09 STARFIELD TERRAIN (SPEC-starfield-terrain.md). T1, THE WORLD AS DATA: every planet gets one seeded world on the
 * sphere (terrain/planet.ts: continents, plates with ranges along their meeting edges, eroded hills, craters), biomes from
 * its own climate (terrain/biome.ts: heat by latitude and height, rain carried by its winds, rain shadows), and colours
 * (terrain/palette.ts). Nothing on screen reads it yet (TERRAIN.on is off and sim.ts does not import it).
 *
 * What is held here is what the world COMPUTES, at points on the sphere, not strings:
 *   SAME     the same seed gives the same world, to a pinned fingerprint (the same on every machine), and two makes agree
 *   GALAXY   another galaxy seed makes another world from the same body
 *   DISTINCT 20 worlds are all distinct (sea, land and biome at 600 points differ by over 15% for every pair)
 *   WATER    each world's sea covers its own share of the surface
 *   BELTS    deserts in the dry belts: on three-belt worlds, more desert at 20-38 degrees than within 10 of the equator
 *   POLES    ice at the poles: frozen biomes over 60% beyond 72 degrees, under 5% within 20 of the equator
 *   FLOES    where the sea's ice ends it breaks into floes: close to, hardly a point is ice beside water (not a field of dots),
 *            and farther out its edge is broken, not a smooth line
 *   SHADOW   rain shadows: across a range, the downwind side is much drier than the upwind, more than across flat land
 *   LAPSE    height is colder: high tropical land is mostly snow or rock, low tropical land almost never
 *   CRATERS  airless worlds are cratered (their craters change much of the ground; air worlds have none)
 *   LOD      octaves fade in over a doubling of the footprint: no step as the footprint shrinks a hair
 *   ORBIT    the world from orbit is the world on the ground: sea and land agree at 97%, biomes at 90%
 *   SLOPE    the slope `sample` gives is the height's real slope (against finite differences)
 *   SEAMLESS no seam at the date line or the poles
 *   PALETTE  every biome's tones go dark to light; under a warm sun the shadow end is cooler than the lit end; under any
 *            sun the lit tone is nearer the sun's colour than the middle one; worlds' palettes differ
 *
 * T2, THE GLOBE (terrain/tiles.ts, globe.ts, atmosphere.ts: the world drawn, behind TERRAIN.on):
 *   GLOBE    the drawn globe's sea and land are planet.ts's, at two turns: 95% of 1000 cells, and at most 2 wrong with no
 *            coast within two cells (a coast's edge is dithered one tile sample wide; anywhere else it is the world)
 *   FIRST    the first frame (only the six roots baked) has no blank cell and is already the world (85%); so is every frame
 *            while finer tiles arrive a few at a time
 *   FACES    no seam where the cube's faces meet: both faces' tiles give the same height along every edge
 *   RIPPLE   a finer tile dissolves in over DISSOLVE (little changes on its first frame, part at half time), never pops
 *   BUDGET   a settled ORBIT LOW frame at 1366 (456x256 cells, the disc filling the screen) draws in under 30 ms here (the
 *            real budget is measured alone by `scripts/starfield-terrain.cjs --stages`; this only catches a gross slip)
 *
 * T3, THE LINE INTO NIGHT (globe.ts, atmosphere.ts; coordinator-1206: "a narrow warm band that follows the sphere's curve and
 * fades into night, with the dither, not a column"):
 *   TERMINATOR  under a low sun, on open sea: the air's warmth (the cells that change when its red dye does) lies within
 *            TERM_WARM of the line in mu, so it is a band about the sun's point and bends with the globe; the night is whole
 *            past mu -0.06 (the same cells as with the sun behind the planet) and no cell above mu 0.04 is night
 *   CONTRAST    (T3b) an airless world's highlands at least CONTRAST_MARIA times as light as its maria; the living biomes'
 *            colour spread at least CONTRAST_VIVID under a mint and an orchid world
 *   RELIEF      (T3b2) an airless world from orbit, where the sun is high: neighbouring highland cells differ by at least
 *            RELIEF_LEAST in lightness on average (crater rims and shadows read; T3b's near-white highlands: 2.52)
 * T3, THE CAMERA (camera.ts, time.ts):
 *   TIME        the ease is exactly 1 from 2.4 radii out, never rises coming down, is 1/600 at the floor, never steps
 *   CAMERA      1,000 seeded random drags, wheels, turns and pans: the point grabbed stays under the pointer, the horizon
 *            on screen below SKY, no frame jump, no pole lock, the land does not slide, the hand-over at 2.4 radii exact;
 *            let go after holding still, the camera neither glides on nor starts its idle drift at once
 * T3d, THROUGH THE CAMERA (globe.ts drawn from a camera's basis):
 *   CAMVIEW     a camera placed where the disc's own view looks from draws what the disc draws (CAMVIEW_SAME of the
 *            cells, two distances, the planet turned and leaning); low below SKY every cell whose ray meets the ground is
 *            drawn, the ground fills CAMVIEW_GROUND of the screen and the horizon crosses it; with no air nothing is drawn
 *            more than CAMVIEW_OFF cells clear of the planet, nor where a ray points away from it, nor anything looking
 *            straight up
 * T4, THE SKY FROM BELOW (globe.ts, a camera inside the air):
 *   SKY         at 1.01 radii by day the sky covers SKY_COVER of the open sky, the stars beneath it included, lighter at
 *            the horizon than overhead by SKY_HAZE; at night the stars stay (SKY_COVER of them) and the sky is dark; at
 *            1.2 radii (above SKY) no star is covered; coming down from 1.12 to the ground the sky fades in with no step
 *            larger than SKY_STEP of its whole rise
 * T4b, DUNES, EACH KIND'S AIR, VALLEY FOG (dunes.ts, atmosphere.ts's KIND_AIR, globe.ts's fogOf):
 *   DUNES       DUNE_SHARE of a desert world's land is sand sea, in dry biomes and never wet ground; no sand on airless or
 *            volcanic worlds, under the sea or in wet ground; close in the dunes rise half of DRAA_TALL, from orbit not at
 *            all, and coming down no step is over DUNE_STEP of their height
 *   SLOPE       (again) the dunes' slope is their height's finite difference
 *   TRANSVERSE  the dunes' slope runs east DUNE_ACROSS times more than north (crests north to south, across the zonal
 *            winds) and the slip face is DUNE_SLIP times steeper than the windward slope
 *   KINDAIR     the desert's day air is warm and the temperate world's blue, each kind KIND_GAP apart, ice lighter; drawn
 *            from 1.01 radii the desert's sky is warm and the temperate world's not
 * T5, RIVERS AND LAKES (rivers.ts, the API run's, drawn through tiles.ts):
 *   RIVERS      near a temperate world's greatest river and on its lakes RIVER_WATER land samples are water with the
 *            rivers and none without; valleys carved, never raised; a lake's samples all at its one level; an ice world's
 *            rivers frozen, an airless world's none; coming in by slices (the live way) the settled frame is the same as
 *            with the rivers baked at once, and dry before
 *   STREAMS     close in, on a temperate and an ice world: every sample of a tile that a small stream (subrivers.ts) covers is
 *            water (ice on the ice world), and none off one; the ground is lowered by the deeper of the stream's valley and
 *            the river's, never both; none on too steep a face; two tiles agree along the edge they share
 * T6, THE LIGHTS OF LIFE (globe.ts townLight):
 *   WISPS       far off the clouds overhead are broken into wisps and gaps
 *   CRISP       close in rock and snow are drawn a cell at a time: no dither, a ragged snow line, loose stones
 *   TOWNS       from far a town is one square of ground, 5 to 9% of them; close in small lights over 3 to 30% of it, and a lit
 *            square always keeps a light at the next size down; drawn by night at 1.006, TOWN_CELLS of light and no slab
 *            three rows tall over TOWN_RUN cells wide
 *   GLINT       the sun on the sea is light on water, never a disc: short flat dashes with sea between them (no run over
 *            GLINT_RUN cells, hardly a block of 4 by 3 all lit), thick in the middle and thinning out, longer than wide low down,
 *            none of it on land or over cloud, the same from one frame to the next, and slowly changing
 *   COASTMATCH  a terrain camera at 1.01 and 1.003 over a coast, the ground standing up (raycast.ts): the sea lies flat where
 *            planet.ts has it, and level ground is met where the smooth sphere's ray meets it (COAST_SHARE each), as from orbit
 *   LODSEAM     heights.ts (raycast.ts's ground): coming down a 3% footprint step at a time the height never steps more than
 *            LODSEAM_SHARE of the difference between two neighbouring tile levels (the next level morphs in)
 *   FOG         fogOf is 0 in raised ground, far out, at noon and in the dark, grows with depth, at most FOG_MOST, with no
 *            step over FOG_STEP as the footprint shrinks; drawn, it changes FOG_SHARE of the ground low over the temperate
 *            world at morning, and nothing at noon, at night, over a desert world or from 1.4 radii
 *
 *   npx tsc app/lib/backdrops/starfieldplus/terrain/index.ts app/lib/backdrops/starfieldplus/bodies.ts app/lib/ui/themes.ts --outDir Temp/starfield-terrain-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone: `node Temp/check-starfield-terrain.cjs [out] [--mutants]`. `--mutants` is the red-first proof in one call: each
 * planted fault (a seed ignored, the biome table flipped, no lapse rate, no rain shadow, no octave fade, no craters, the
 * slope's chain rule broken; for T2 a cube face turned, a stale tile reused past its edges, a tile drawn before it is baked,
 * no dissolve; for T3 the band, the night dither or the warm haze at its T2 width, or T2's tint, muted hues or grey maria; for the camera springs off, the heading locked to north, co-rotation off or the hold never pinned; for time a stepped ease, a bottom ten times too fast or terrainEase a radius too low); for the camera's view the basis turned the wrong way (M for its transpose), every block taken as wholly on the ground, or ground met behind the camera; for the sky from below begun a radius up, never over the stars, the gradient flipped, lit as by day at night, or switched on in one step) is patched into a copy of the compiled code and must turn its claim red.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const argv = process.argv.slice(2);
const MUTANTS = argv.includes('--mutants');
const given = path.resolve(argv.find((a) => !a.startsWith('--')) ?? path.join(__dirname, 'starfield-terrain-out'));
const ROOT_OUT = fs.existsSync(path.join(given, 'backdrops')) ? given : path.dirname(given);

/** The fingerprint of three worlds' heights and biomes (SAME): pinned, so another machine must make the same worlds. */
const PINNED = 'd202013406d81bff';

const DEG = Math.PI / 180;
/** Two points this far apart (radians) are the same place, as far as a seam is concerned. */
const HAIR = 1e-8;
/** SLOPE: the share of points whose slope size is within 10% of the real one (measured 2026-12-06, see the check's print). */
const SLOPE_CLOSE = 0.8;
/** The same on land (where the land bend acts; ridge creases are thicker there): 75.5% measured, 49% with the bend's chain rule broken. */
const SLOPE_LAND = 0.65;
/** GLOBE: the drawn globe's sea and land against planet.ts: a coast's cells may take either side (dithered edges, a tile sample wide). */
const GLOBE_SHARE = 0.95;
/** ...and away from every coast (no coast within two cells), at most this many of 1000 cells wrong. */
const GLOBE_INLAND = 2;
/** TERMINATOR: the air's warmth (its dusk band, its warm haze) within this of the line into night, in mu (the cosine of the sun from overhead): measured 0.019 (2026-12-06); T2's band reached 0.07. */
const TERM_WARM = 0.04;
/** CONTRAST: an airless world's highlands against its maria (middle tones' lightness), and the living biomes' least mean channel spread. Measured 2026-12-06: 3.08 and 84.4 (T2: 1.41 and 52.1; the tint back at 0.24 alone: 73.6; no vivid push: 64.8). */
const CONTRAST_MARIA = 2.5;
const CONTRAST_VIVID = 78;
/** RELIEF: the least mean lightness step between neighbouring sunlit highland cells (mu 0.6 up) of an airless world from orbit: 70% of T2's. Measured 2026-12-06: 8.06 (T2's palette, 93b80f13: 9.91; T3b's, f24387dc: 2.52). */
const RELIEF_LEAST = 6.9;
/** TIME: the most one of 4,000 even steps in log height may change the ease, as a log (0.01: 1%). Measured: see the final line. */
const TIME_STEP = 0.01;
/** CAMERA: the most the view may turn (radians), the camera move (a share of its height) and the height change (log) in one frame. Measured 2026-12-06: 0.125, 6.0 (two moves cut at DRAG_MOST, 3 heights each) and 0.074. */
const CAM_TURN = 0.2;
const CAM_MOVE = 8;
const CAM_HEIGHT = 0.12;
/** CAMERA: the share of drag moves that may be cut short (near the horizon, DRAG_MOST). Measured 2026-12-06: 58 of 659 (8.8%) in the random walk, whose presses often fall near the horizon. */
const CAM_CUT = 0.15;
/** CAMVIEW: the share of cells a camera at the disc's own viewpoint must draw as the disc does; the share of a low view that must be ground; how far clear of the planet (cells) a ray may still be drawn with no air. */
const CAMVIEW_SAME = 0.995;
/** DECK: the least of the sky the overhead clouds cover under a cloudy weather, close in. */
const DECK_LEAST = 0.2;
/** WISPS: the least edge the far clouds may have for their size. CRISP: the least loose stones. */
const WISPS_LEAST = 0.72;
const STONES_LEAST = 390;
/** CLIFF: the least of the view under the highest range that is bare rock; STARLIT: the least of its night ground that stands out. */
const CLIFF_LEAST = 0.01;
const STARLIT_LEAST = 0.1;
/** TOWNS: the cells of light six night views at 1.006 must show, and the widest a light three rows tall may be. */
const TOWN_CELLS = 100;
const TOWN_RUN = 8;
/** GLINT: the longest dash, in cells. */
const GLINT_RUN = 20;
const CAMVIEW_GROUND = 0.3;
const CAMVIEW_OFF = 2;
/** SKY: the share of open-sky cells covered by day (and of stars kept at night); how much lighter the sky is at the horizon than overhead; the largest step in its strength between two heights 0.0025 radii apart, as a share of the whole. */
const SKY_COVER = 0.95;
const SKY_HAZE = 1.15;
/** SURFACE SKY: the share of the faintest stars (light 0.04) kept high up at night under any depth of air (its own glow hides a few). */
const SKY_KEPT = 0.85;
const SKY_STEP = 0.12;
/** DUNES: the share of a desert world's land that is sand sea; the largest step coming down, a share of the dunes' height. TRANSVERSE: east over north; the slip face over the windward slope. */
const DUNE_SHARE = 0.1;
const DUNE_STEP = 0.15;
const DUNE_ACROSS = 1.4;
const DUNE_SLIP = 2;
/** KINDAIR: how far apart two kinds' day airs must be (the sum of the three channels' gaps). */
const KIND_GAP = 100;
/** FOG: fogOf's largest change a 1% step of the footprint; the share of the ground it must change at morning; where the camera stands (ups, planet frame). */
const FOG_STEP = 0.03;
/** RIVERS: the land samples near the greatest river and on lakes that must be water. */
const RIVER_WATER = 20;
/** STREAMS: the tiles looked at on each world, and the samples in a stream that must turn up. */
const STREAM_TILES = 40;
const STREAM_WATER = 60;
/** LODSEAM: land points walked down, and the most of a level's difference one 3% step may take. */
const LODSEAM_POINTS = 24;
const LODSEAM_SHARE = 0.3;
/**
 * COASTMATCH: the share of sea samples that must lie flat, and of level ground met where the sphere meets it (within COAST_FP
 * footprints). 3, not 2: raycast.ts walks each column in one plane (its stated limit), and at 1.003 the bottom rows of the
 * screen land 2.0 to 2.5 footprints aside (18 of 604 on the first run), a smooth shift underfoot, never a seam.
 */
const COAST_SHARE = 0.98;
const COAST_FP = 3;
const FOG_SHARE = 0.05;
const FOG_SPOTS = [
  [0.3, 0.5, 0.81],
  [-0.6, 0.2, 0.77],
  [0.8, -0.1, 0.6],
  [0.1, 0.1, -1],
];

function load(root) {
  const dir = path.join(root, 'backdrops', 'starfieldplus');
  // ROUND EIGHT (finish.ts R8.on) is ON since 2026-12-19 (Luke, D17: "Switch it on"). This check judges the noise ground it was written for: pinned
  // OFF here, named, so its numbers keep guarding that ground. Round eight's own proof: check-terrain-bake2 (every tile bit for bit) and check-terrain-r8-look.
  // Run with R8_ON=1 (TERRAIN-2, 2026-12-18) it shows six reds, each named: SAME the pinned fingerprint is a different ground (by design); GLOBE 3 cells wrong
  // away from a coast against 2 allowed, all three within 0.03 of sea level (the planes move a coast a cell or two; carried by r8-look COAST); RELIEF an airless
  // world's sunlit highland relief from orbit 4.45 against 6.9 (flatter planes and ranges 0.65x as tall: by design); STREAMS 172 of 3209 stream samples dry (round
  // eight draws no stream on bare rock, nor on snow and ice but on an ice world: carried by r8-look RIVERS, which counts those left out); CRISP no checkerboard
  // (its flat tones: by design); GLINT 25 glint cells over the 'land' view against 13 allowed (the far horizon of that frame shows sea: I:\DEBASER\sessions\handovers\r8-glint-frame.png).
  require(path.join(dir, 'terrain', 'one-light.js')).ONE_LIGHT.on = false; // (ONE LIGHT, terrain/one-light.ts, 2026-12-27: OFF here, named: these claims know land, sea, day and night by the inks before it. Its own proof: check-terrain-one-light.)
  if (!process.env.R8_ON) require(path.join(dir, 'terrain', 'finish.js')).R8.on = false; // R8_ON=1: see what round eight does to its claims (measured, not kept)
  return {
    // T5: every terrain state here bakes a world's rivers in one go on arrival, so no frame depends on the machine's speed
    // (RIVERS tests the sliced way on its own state).
    T: (() => {
      const T = require(path.join(dir, 'terrain', 'index.js'));
      T.EVENING_SKY = require(path.join(dir, 'terrain', 'sunair.js')).EVENING;
      return { ...T, makeTerrainState: () => Object.assign(T.makeTerrainState(), { riversAtOnce: true }), slicedState: T.makeTerrainState };
    })(),
    B: require(path.join(dir, 'bodies.js')),
    U: require(path.join(dir, 'universe.js')),
    Hu: require(path.join(dir, 'terrain', 'hue.js')),
    E: require(path.join(root, 'backdrops', 'engine.js')),
    themes: require(path.join(root, 'ui', 'themes.js')),
  };
}

/** THE HUE RULE (P4): a copy of `world` drawn in natural colours (by the given compiled hue.js), as it was before the rule. */
const inNaturalColours = (Hu, world) => {
  const copy = { ...world };
  const real = Hu.hueOf;
  Hu.hueOf = (w) => (w === copy ? { ...real(world), look: 'not' } : real(w));
  return copy;
};

/** Every claim, run against one compiled copy; returns { name: detail } of the ones that failed, and the count passed. */
function claims(L) {
  const { T, B, U, E, themes, Hu } = L;
  const failed = {};
  let passed = 0;
  const claim = (name, condition, detail) => {
    if (condition) passed += 1;
    else failed[name] = failed[name] ?? detail;
  };
  // A planted fault can leave a later part nothing to measure (a seed ignored: no temperate world). That part stops, and
  // the stop is a failed claim of its own (CRASHED, with where), so the run goes on and reports what it had found.
  try {

  const systems = U.makeUniverse();
  const all = B.makeBodies(systems);
  /** Bodies with their suns, in the universe's order. */
  const bodies = [];
  for (const entry of all) for (const body of entry.bodies) bodies.push({ body, sun: entry.suns[0] });
  const worldsOf = (kinds, count, test = () => true) => {
    const out = [];
    for (const { body, sun } of bodies) {
      if (body.kind === 'gas' || body.kind === 'anomaly') continue;
      const w = T.makeWorld(body, sun);
      if (kinds.includes(w.kind) && test(w)) out.push(w);
      if (out.length >= count) break;
    }
    return out;
  };
  const points = T.fibonacci(3000);
  const P = (n) => [points[n * 3], points[n * 3 + 1], points[n * 3 + 2]];
  const latOf = (y) => Math.asin(Math.max(-1, Math.min(1, y))) / DEG;
  /** Height at the drawn footprint and the biome (its slope measured at BIOME_FOOTPRINT, as the stages will). */
  const read = (w, x, y, z, fp = 0.01, jitter = 0.5) => {
    T.sample(w, x, y, z, T.BIOME_FOOTPRINT, true);
    const slope = T.slopeOfOut();
    const h = T.sample(w, x, y, z, fp, true);
    return { h, biome: T.biomeAt(w, x, y, z, h, slope, jitter) };
  };

  // SAME and GALAXY.
  const firstAir = bodies.find(({ body }) => body.kind === 'rocky' && body.air > 0);
  const firstMoon = bodies.find(({ body }) => body.kind === 'moon');
  const firstMetal = bodies.find(({ body }) => body.kind === 'metal');
  const hash = crypto.createHash('sha256');
  for (const { body, sun } of [firstAir, firstMoon, firstMetal]) {
    const w = T.makeWorld(body, sun);
    const again = T.makeWorld(body, sun);
    let same = true;
    for (let n = 0; n < 500; n += 1) {
      const [x, y, z] = P(n * 6);
      const a = read(w, x, y, z, 0.003);
      const b = read(again, x, y, z, 0.003);
      if (a.h !== b.h || a.biome !== b.biome) same = false;
      hash.update(`${a.h.toFixed(9)}:${a.biome};`);
    }
    claim('SAME', same, `${body.id}: two makes of the same world differ`);
  }
  const print = hash.digest('hex').slice(0, 16);
  claim('SAME', PINNED === 'PIN-ME' || print === PINNED, `fingerprint ${print}, pinned ${PINNED} (a different world on this machine)`);
  if (PINNED === 'PIN-ME') console.log(`  (fingerprint to pin: ${print})`);
  {
    const { body, sun } = firstAir;
    const here = T.makeWorld(body, sun);
    const there = T.makeWorld(body, sun, 4242);
    let differ = 0;
    for (let n = 0; n < 400; n += 1) {
      const [x, y, z] = P(n * 7);
      if (Math.abs(read(here, x, y, z).h - read(there, x, y, z).h) > 0.05) differ += 1;
    }
    claim('GALAXY', differ > 200 && here.key !== there.key, `another galaxy's ${body.id}: only ${differ}/400 points differ`);
  }

  // DISTINCT: 20 worlds of every kind.
  const twenty = [
    ...worldsOf(['temperate', 'ocean'], 8),
    ...worldsOf(['desert'], 3),
    ...worldsOf(['ice'], 3),
    ...worldsOf(['volcanic'], 2),
    ...worldsOf(['metal'], 2),
    ...worldsOf(['airless'], 2),
  ];
  claim('DISTINCT', twenty.length === 20, `only ${twenty.length} worlds found`);
  const signatures = twenty.map((w) =>
    Array.from({ length: 600 }, (_, n) => {
      const [x, y, z] = P(n * 5);
      const { h, biome } = read(w, x, y, z);
      return `${h > 0 ? 1 : 0}${biome}`;
    }),
  );
  let closest = 1;
  for (let a = 0; a < signatures.length; a += 1) {
    for (let b = a + 1; b < signatures.length; b += 1) {
      const differ = signatures[a].filter((s, n) => s !== signatures[b][n]).length / 600;
      closest = Math.min(closest, differ);
    }
  }
  claim('DISTINCT', closest > 0.15, `two worlds differ at only ${(closest * 100).toFixed(1)}% of points`);

  // WATER.
  for (const w of twenty.filter((one) => one.hasSea)) {
    let sea = 0;
    for (let n = 0; n < 3000; n += 1) if (T.sample(w, ...P(n), 0.01, false) < 0) sea += 1;
    claim('WATER', Math.abs(sea / 3000 - w.water) < 0.05, `${w.key}: sea ${(sea / 30).toFixed(1)}%, wanted ${(w.water * 100).toFixed(1)}%`);
  }

  // BELTS, POLES, LAPSE over temperate and ocean worlds (BELTS on the three-belt spins: 3 sqrt(spin / 0.08) rounds to 3).
  const wet = worldsOf(['temperate', 'ocean'], 24);
  const DESERT = new Set([T.BIOME.HOT_DESERT, T.BIOME.COLD_DESERT, T.BIOME.DUNES, T.BIOME.SALT]);
  const FROZEN = new Set([T.BIOME.ICE, T.BIOME.SNOW, T.BIOME.SEA_ICE, T.BIOME.TUNDRA, T.BIOME.COLD_DESERT]);
  const band = { equator: [0, 0], belt: [0, 0], polar: [0, 0], tropic: [0, 0] };
  const tropicHigh = [0, 0];
  const tropicLow = [0, 0];
  for (const w of wet) {
    const threeBelts = Math.round(3 * Math.sqrt(Math.max(0.01, w.spin) / 0.08)) === 3;
    for (let n = 0; n < 3000; n += 1) {
      const [x, y, z] = P(n);
      const lat = Math.abs(latOf(y));
      const { h, biome } = read(w, x, y, z);
      if (lat > 72) {
        band.polar[1] += 1;
        if (FROZEN.has(biome)) band.polar[0] += 1;
      }
      if (lat < 20) {
        band.tropic[1] += 1;
        if (biome === T.BIOME.ICE || biome === T.BIOME.SEA_ICE) band.tropic[0] += 1;
      }
      if (h <= 0) continue;
      if (threeBelts && lat < 10) {
        band.equator[1] += 1;
        if (DESERT.has(biome)) band.equator[0] += 1;
      }
      if (threeBelts && lat > 20 && lat < 38) {
        band.belt[1] += 1;
        if (DESERT.has(biome)) band.belt[0] += 1;
      }
      if (lat < 25) {
        const high = h > 0.55 ? tropicHigh : h < 0.08 ? tropicLow : null;
        if (high !== null) {
          high[1] += 1;
          if (biome === T.BIOME.SNOW || biome === T.BIOME.ROCK || biome === T.BIOME.ICE) high[0] += 1;
        }
      }
    }
  }
  const share = ([hit, of]) => (of === 0 ? 0 : hit / of);
  claim('BELTS', band.equator[1] > 100 && band.belt[1] > 100, `too little land measured (equator ${band.equator[1]}, belt ${band.belt[1]})`);
  claim('BELTS', share(band.belt) > 1.6 * share(band.equator) && share(band.belt) > 0.08, `desert at 20-38: ${(share(band.belt) * 100).toFixed(1)}%, at the equator ${(share(band.equator) * 100).toFixed(1)}%`);
  claim('POLES', share(band.polar) > 0.6, `frozen beyond 72 degrees: ${(share(band.polar) * 100).toFixed(1)}%`);
  claim('POLES', share(band.tropic) < 0.05, `ice within 20 degrees of the equator: ${(share(band.tropic) * 100).toFixed(1)}%`);
  claim('LAPSE', tropicHigh[1] > 30 && share(tropicHigh) > 0.5, `high tropical land snow or rock: ${(share(tropicHigh) * 100).toFixed(1)}% of ${tropicHigh[1]}`);
  claim('LAPSE', share(tropicLow) < 0.05, `low tropical land snow or rock: ${(share(tropicLow) * 100).toFixed(1)}%`);

  // FLOES: 24 by 24 points about places on the ice's edge, close together (dots) and far apart (floes).
  {
    const ice = (w, x, y, z, h, jitter) => T.biomeAt(w, x, y, z, h, 0, jitter) === T.BIOME.SEA_ICE;
    const grid = (w, [x, y, z], h, step) => {
      const l = Math.hypot(x, z) || 1;
      const east = [z / l, 0, -x / l];
      const north = [-y * (x / l), l, -y * (z / l)];
      let beside = 0;
      for (let j = 0; j < 24; j += 1) {
        let before = null;
        for (let i = 0; i < 24; i += 1) {
          const q = [0, 1, 2].map((k) => [x, y, z][k] + (east[k] * (i - 12) + north[k] * (j - 12)) * step);
          const ql = Math.hypot(...q);
          // (The jitter as a tile's points have it.)
          const now = ice(w, q[0] / ql, q[1] / ql, q[2] / ql, h, T.BAYER4[(i & 3) + ((j & 3) << 2)]);
          if (before !== null && before !== now) beside += 1;
          before = now;
        }
      }
      return beside / (24 * 23);
    };
    const spots = [];
    for (const w of wet) {
      let some = 0;
      for (let n = 0; n < 3000 && some < 8; n += 1) {
        const p = P(n);
        const h = T.sample(w, ...p, 0.01, false);
        if (h > -0.1) continue;
        // The edge: a step along the meridian either way is ice at one end and water at the other.
        const l = Math.hypot(p[0], p[2]) || 1;
        const on = (d) => {
          const q = [p[0] - p[1] * (p[0] / l) * d, p[1] + l * d, p[2] - p[1] * (p[2] / l) * d];
          const ql = Math.hypot(...q);
          return ice(w, q[0] / ql, q[1] / ql, q[2] / ql, h, 0.5);
        };
        if (on(-0.03) === on(0.03)) continue;
        spots.push([w, p, h]);
        some += 1;
      }
    }
    const close = spots.map(([w, p, h]) => grid(w, p, h, 0.0006));
    const wide = spots.map(([w, p, h]) => grid(w, p, h, 0.004));
    const dots = close.reduce((sum, g) => sum + g, 0) / (spots.length || 1);
    const broken = wide.reduce((sum, g) => sum + g, 0) / (spots.length || 1);
    if (process.env.TERM_DEBUG) console.log('FLOES', spots.length, dots, broken);
    claim('FLOES', spots.length >= 20, `too few places on the ice's edge (${spots.length})`);
    claim('FLOES', dots < 0.12, `close to, ${(dots * 100).toFixed(1)}% of points are ice beside water`);
    claim('FLOES', broken > 0.08, `the ice's edge is a smooth line (${(broken * 100).toFixed(1)}% of points beside the other)`);
  }

  // SHADOW: along the wind, across mountain cells against across flat ones (each two cells either side), from the climate.
  {
    let mountains = [0, 0];
    let flats = [0, 0];
    for (const w of wet.slice(0, 16)) {
      const m = T.meansOf(w);
      const { MEAN_LAT: R, MEAN_LON: C } = T;
      for (let j = 4; j < R - 4; j += 1) {
        for (let i = 0; i < C; i += 1) {
          const at = (k) => j * C + ((i + k + C * 4) % C);
          const step = m.wind[j];
          const up = [at(-2 * step), at(-step)];
          const down = [at(step), at(2 * step)];
          const cells = [...up, at(0), ...down];
          if (cells.some((k) => m.height[k] <= 0)) continue;
          const drop = (m.wet[up[0]] + m.wet[up[1]]) / 2 - (m.wet[down[0]] + m.wet[down[1]]) / 2;
          const peak = m.height[at(0)];
          if (peak > 0.3 && peak > m.height[up[0]] + 0.12) mountains = [mountains[0] + drop, mountains[1] + 1];
          else if (Math.max(...cells.map((k) => m.height[k])) - Math.min(...cells.map((k) => m.height[k])) < 0.04) flats = [flats[0] + drop, flats[1] + 1];
        }
      }
    }
    const mDrop = mountains[0] / Math.max(1, mountains[1]);
    const fDrop = flats[0] / Math.max(1, flats[1]);
    claim('SHADOW', mountains[1] > 20 && flats[1] > 20, `too few ranges (${mountains[1]}) or flats (${flats[1]}) measured`);
    claim('SHADOW', mDrop > fDrop + 0.08, `wetness lost across a range ${mDrop.toFixed(3)}, across flat land ${fDrop.toFixed(3)}`);
  }

  // CRATERS: an airless world against itself with no craters; a thick-air world has none to take away (thin air keeps a few).
  for (const w of [...worldsOf(['airless'], 3), ...worldsOf(['temperate'], 1, (v) => v.thick >= 0.6)]) {
    const bare = { ...w, craterDensity: 0 };
    let changed = 0;
    for (let n = 0; n < 1500; n += 1) {
      const [x, y, z] = P(n * 2);
      if (Math.abs(T.sample(w, x, y, z, 0.002, false) - T.sample(bare, x, y, z, 0.002, false)) > 0.03) changed += 1;
    }
    const airless = w.kind === 'airless';
    claim('CRATERS', airless ? changed / 1500 > 0.2 : changed === 0, `${w.key} (${w.kind}): craters change ${((changed / 1500) * 100).toFixed(1)}% of the ground`);
  }

  // LOD: the footprint shrunk by a hair moves no height by more than a hair (octaves fade, never step in).
  {
    const w = wet[0];
    const moon = worldsOf(['airless'], 1)[0];
    let worst = 0;
    for (const one of [w, moon]) {
      for (let n = 0; n < 6; n += 1) {
        const [x, y, z] = P(n * 401);
        // Every footprint from the globe down to a few metres, each 0.05% finer than the last: an octave that steps in
        // instead of fading is crossed somewhere on the way.
        let last = T.sample(one, x, y, z, 0.3, false);
        for (let fp = 0.3 * 0.9995; fp > 1e-4; fp *= 0.9995) {
          const h = T.sample(one, x, y, z, fp, false);
          worst = Math.max(worst, Math.abs(h - last));
          last = h;
        }
      }
    }
    claim('LOD', worst < 0.002, `a 0.05% finer footprint moved a height by ${worst.toFixed(4)}`);
  }

  // ORBIT: from orbit (a full globe's footprint) and on the ground (a metre or so), the same sea, land and biome.
  {
    let [seaAgree, biomeAgree, total] = [0, 0, 0];
    for (const w of wet.slice(0, 6)) {
      for (let n = 0; n < 800; n += 1) {
        const [x, y, z] = P(n * 3);
        const far = read(w, x, y, z, 0.008);
        const near = read(w, x, y, z, 2e-7);
        total += 1;
        if ((far.h > 0) === (near.h > 0)) seaAgree += 1;
        if (far.biome === near.biome) biomeAgree += 1;
      }
    }
    claim('ORBIT', seaAgree / total > 0.97, `sea and land agree at ${((seaAgree / total) * 100).toFixed(1)}%`);
    claim('ORBIT', biomeAgree / total > 0.9, `biomes agree at ${((biomeAgree / total) * 100).toFixed(1)}%`);
  }

  // SLOPE: against the height's own change a small step along the ground.
  {
    const cosines = [];
    const ratios = [];
    /** The same, with the hills off: every layer left has an exact slope (the hills hold their erosion damping still). */
    const exact = [];
    /** Of those, the land of worlds with a sea (where the land bend acts). */
    const exactLand = [];
    const withHills = [wet[0], wet[1], worldsOf(['airless'], 1)[0]];
    for (const w of [...withHills, ...withHills.map((one) => ({ ...one, hillAmp: 0 }))]) {
      const out = w.hillAmp === 0 ? exact : ratios;
      for (let n = 0; n < 300; n += 1) {
        const [x, y, z] = P(n * 9 + 1);
        const fp = 0.004;
        const h = T.sample(w, x, y, z, fp, true);
        const g = [T.OUT[1], T.OUT[2], T.OUT[3]];
        // Two directions along the ground at the point.
        const e1 = Math.abs(y) < 0.9 ? [-z, 0, x] : [0, z, -y];
        const l1 = Math.hypot(...e1);
        const u = e1.map((c) => c / l1);
        const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
        const step = 2e-5;
        const along = (d) => {
          const p = [x + d[0] * step, y + d[1] * step, z + d[2] * step];
          const m = [x - d[0] * step, y - d[1] * step, z - d[2] * step];
          const lp = Math.hypot(...p);
          const lm = Math.hypot(...m);
          return (T.sample(w, p[0] / lp, p[1] / lp, p[2] / lp, fp, false) - T.sample(w, m[0] / lm, m[1] / lm, m[2] / lm, fp, false)) / (2 * step);
        };
        const fd = [along(u), along(v)];
        const an = [g[0] * u[0] + g[1] * u[1] + g[2] * u[2], g[0] * v[0] + g[1] * v[1] + g[2] * v[2]];
        const fl = Math.hypot(...fd);
        const al = Math.hypot(...an);
        if (fl < 1e-3) continue;
        if (out === ratios) cosines.push((fd[0] * an[0] + fd[1] * an[1]) / (fl * al + 1e-12));
        out.push(al / fl);
        if (out === exact && w.hasSea && h > 0.02) exactLand.push(al / fl);
      }
    }
    const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
    claim('SLOPE', cosines.length > 300 && median(cosines) > 0.95, `the slope's direction: median cosine ${median(cosines)?.toFixed(3)} over ${cosines.length}`);
    claim('SLOPE', median(ratios) > 0.8 && median(ratios) < 1.25, `the slope's size: median ${median(ratios)?.toFixed(3)} of the real`);
    // Point by point too, where the slope is exact (hills off): a factor wrong by height (the land bend's chain rule)
    // cancels out in a median.
    const close = exact.filter((r) => r > 0.9 && r < 1.1).length / Math.max(1, exact.length);
    console.log(`  (SLOPE: hills off, ${(close * 100).toFixed(1)}% of ${exact.length} points within 10% of the real size)`);
    claim('SLOPE', exact.length > 300 && close > SLOPE_CLOSE, `the exact slope's size: only ${(close * 100).toFixed(1)}% of points within 10% of the real`);
    const closeLand = exactLand.filter((r) => r > 0.9 && r < 1.1).length / Math.max(1, exactLand.length);
    console.log(`  (SLOPE: hills off, on land, ${(closeLand * 100).toFixed(1)}% of ${exactLand.length} points within 10%)`);
    claim('SLOPE', exactLand.length > 60 && closeLand > SLOPE_LAND, `the exact slope's size on land: only ${(closeLand * 100).toFixed(1)}% within 10% of the real`);
  }

  // SEAMLESS: either side of the date line (x < 0, z = 0) and round the poles, heights a hair apart are a hair apart (a
  // hair: 1e-8 radians, so even a cliff moves less than 1e-4 across it, and a step shows).
  {
    const w = wet[0];
    let worst = 0;
    for (let n = 0; n < 200; n += 1) {
      const lat = -80 + n * 0.8;
      const c = Math.cos(lat * DEG);
      const s = Math.sin(lat * DEG);
      const a = T.sample(w, -c * Math.cos(HAIR), s, c * Math.sin(HAIR), 0.001, false);
      const b = T.sample(w, -c * Math.cos(-HAIR), s, c * Math.sin(-HAIR), 0.001, false);
      worst = Math.max(worst, Math.abs(a - b));
    }
    for (let n = 0; n < 64; n += 1) {
      const turn = (n / 64) * Math.PI * 2;
      const q = Math.sin(HAIR);
      const a = T.sample(w, 0, 1, 0, 0.001, false);
      const b = T.sample(w, q * Math.cos(turn), Math.cos(HAIR), q * Math.sin(turn), 0.001, false);
      worst = Math.max(worst, Math.abs(a - b));
    }
    claim('SEAMLESS', worst < 1e-4, `a seam: heights 1e-8 radians apart differ by ${worst}`);
  }

  // PALETTE.
  {
    const palette = {};
    for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
    const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
    const cool = (c) => ((c >>> 16) & 255) - (c & 255);
    /** How far apart two colours' hues are (their shares of red, green and blue), lightness aside. */
    const hueGap = (c, d) => {
      const [r1, g1, b1] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
      const [r2, g2, b2] = [d & 255, (d >>> 8) & 255, (d >>> 16) & 255];
      const s1 = Math.max(1, r1 + g1 + b1);
      const s2 = Math.max(1, r2 + g2 + b2);
      return Math.hypot(r1 / s1 - r2 / s2, g1 / s1 - g2 / s2, b1 / s1 - b2 / s2);
    };
    /** Ground with no colour of its own (palette.ts `SUN_AS_VALUE`): an airless world's highlands and maria, a volcanic world's basalt and ash. */
    const GREY_GROUND = [T.BIOME.REGOLITH, T.BIOME.MARE, T.BIOME.BASALT, T.BIOME.ASH];
    const inks = { world: palette.orchid, sun: palette.daffodil };
    const inksOf = (n) => (n % 2 ? inks : { world: palette.mint, sun: palette['light-blue'] });
    const lists = twenty.slice(0, 6).map((w, n) => T.paletteOf(w, palette, inksOf(n)));
    for (const [n, colours] of lists.entries()) {
      const sun = inksOf(n).sun;
      const warm = cool(sun) < 0;
      for (let b = 0; b < T.BIOMES; b += 1) {
        const tones = Array.from({ length: T.TONES }, (_, t) => colours[b * T.TONES + t]);
        const ordered = tones.every((c, t) => t === 0 || lum(c) >= lum(tones[t - 1]));
        claim('PALETTE', ordered, `${T.BIOME_NAMES[b]}: tones not dark to light`);
        if (T.GLOWS.has(b)) continue;
        if (warm) claim('PALETTE', cool(tones[0]) > cool(tones[4]), `${T.BIOME_NAMES[b]}: its shadow is not cooler than its light under a warm sun`);
        // (Ground with no colour of its own takes the sun as value only: below.)
        if (GREY_GROUND.includes(b)) continue;
        claim('PALETTE', hueGap(tones[3], sun) < hueGap(tones[2], sun), `${T.BIOME_NAMES[b]}: its lit tone does not lean to the sun`);
      }
    }
    // TRUE COLOUR (coordinator-1211, 2026-12-13: "the body keeps its own hue up close and the sun's light changes value, not
    // hue"): ground with no colour of its own keeps the hue it has in the sun's light, even a vivid red sun's. Its lit tones'
    // colour (their shares of red, green and blue, less grey's) points the way its middle tone's does, or is grey. A fifth of
    // the sun mixed in turned a near-grey rock's hue whole: a world blue from afar, purple close up; an orange one, yellow-green.
    for (const world of [palette.orchid, palette.mint, palette['royal-blue'], palette.lime]) {
      for (const sunName of ['deep-red', 'rose', 'flavine']) {
        const colours = T.paletteOf(twenty[0], palette, { world, sun: palette[sunName] });
        for (const b of GREY_GROUND) {
          const away = (c) => {
            const s = Math.max(1, (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255));
            return [(c & 255) / s - 1 / 3, ((c >>> 8) & 255) / s - 1 / 3];
          };
          const [mx, my] = away(colours[b * T.TONES + 2]);
          for (const t of [3, 4]) {
            const [lx, ly] = away(colours[b * T.TONES + t]);
            const grey = Math.hypot(lx, ly) < 0.004;
            const angle = (Math.acos(Math.max(-1, Math.min(1, (lx * mx + ly * my) / Math.max(1e-9, Math.hypot(lx, ly) * Math.hypot(mx, my))))) * 180) / Math.PI;
            claim('PALETTE', grey || angle < 20, `${T.BIOME_NAMES[b]} under a ${sunName} sun: its tone ${t} turns ${angle.toFixed(0)} degrees from its own colour toward the sun's`);
          }
        }
      }
    }
    claim('PALETTE', lists[0].some((c, n) => c !== lists[1][n]), 'two worlds with different colours have the same palette');

    // CONTRAST (T3b, coordinator-1206: "dark maria against bright highlands ... stronger greens, ochres, rock and snow ...
    // the tint as a lean, not a wash"): under both inks (a mint world is the one that washed out), an airless world's
    // highlands are many times lighter than its maria, and the living biomes' middle tones keep their colour (how far
    // their channels spread) after the world's tint.
    const chroma = (c) => Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) - Math.min(c & 255, (c >>> 8) & 255, (c >>> 16) & 255);
    const LIVING = [T.BIOME.GRASS, T.BIOME.FOREST, T.BIOME.JUNGLE, T.BIOME.SAVANNA, T.BIOME.HOT_DESERT, T.BIOME.SAND, T.BIOME.SEA, T.BIOME.SHELF];
    let maria = Infinity;
    let vividLeast = Infinity;
    for (const [n, colours] of lists.entries()) {
      const mid = (b) => colours[b * T.TONES + 2];
      maria = Math.min(maria, lum(mid(T.BIOME.REGOLITH)) / Math.max(1, lum(mid(T.BIOME.MARE))));
      const spread = LIVING.reduce((s, b) => s + chroma(mid(b)), 0) / LIVING.length;
      vividLeast = Math.min(vividLeast, spread);
      if (process.env.TERM_DEBUG && n < 2) console.log('CONTRAST', n, maria.toFixed(2), spread.toFixed(1));
    }
    contrastSeen.push({ maria, vividLeast });
    claim('CONTRAST', maria >= CONTRAST_MARIA, `highlands only ${maria.toFixed(2)} times as light as maria (wanted ${CONTRAST_MARIA})`);
    claim('CONTRAST', vividLeast >= CONTRAST_VIVID, `the living biomes' middle tones spread only ${vividLeast.toFixed(1)} (wanted ${CONTRAST_VIVID})`);
  }

  // TIME (T3, Q1 as split by coordinator-1206): the ease factor is exactly 1 from 2.4 radii out, never rises as the camera
  // comes down, falls to the bottom value (a day in about ten minutes at one day a second) at the floor, and never steps:
  // over 4,000 even steps in log height no step changes it by more than TIME_STEP of its own size.
  {
    for (const away of [2.4, 2.41, 3, 10, 1e6, Infinity]) claim('TIME', T.timeEase(away) === 1, `away ${away}: the ease is ${T.timeEase(away)}, not 1`);
    claim('TIME', Math.abs(T.timeEase(1 + T.EASE_FLOOR) - 1 / 600) < 1e-12, `at the floor the ease is ${T.timeEase(1 + T.EASE_FLOOR)}, not 1/600`);
    claim('TIME', Math.abs(T.timeEase(1 + T.EASE_FLOOR / 10) - 1 / 600) < 1e-12, 'below the floor the ease moves');
    // (T3d) terrainEase, the TimeEase shape (height above the ground): the same factor a radius on, so the ground is the floor.
    for (const h of [0, T.EASE_FLOOR, 0.01, 0.4, 1.4, 1e6]) claim('TIME', T.terrainEase(h) === T.timeEase(1 + h), `terrainEase(${h}) is ${T.terrainEase(h)}, timeEase(${1 + h}) ${T.timeEase(1 + h)}`);
    claim('TIME', Math.abs(T.terrainEase(0) - T.EASE_BOTTOM) < 1e-12 && T.terrainEase(1.4) === 1, `terrainEase: ${T.terrainEase(0)} at the ground (wanted the bottom, ${T.EASE_BOTTOM}), ${T.terrainEase(1.4)} at a height of 1.4 radii (wanted 1)`);
    const N = 4000;
    const top = Math.log(T.EASE_FROM - 1 + 0.2);
    const bottom = Math.log(T.EASE_FLOOR / 4);
    let rises = 0;
    let worst = 0;
    let was = T.timeEase(1 + Math.exp(top));
    for (let n = 1; n <= N; n += 1) {
      const e = T.timeEase(1 + Math.exp(top + ((bottom - top) * n) / N));
      if (e > was + 1e-15) rises += 1;
      worst = Math.max(worst, Math.abs(Math.log(e / was)));
      was = e;
    }
    timeSeen.push({ worst });
    timeSeen[timeSeen.length - 1].bottom = T.timeEase(1 + T.EASE_FLOOR);
    claim('TIME', rises === 0, `the ease rises ${rises} times as the camera comes down`);
    claim('TIME', worst < TIME_STEP, `one step in log height changes the ease by ${(Math.exp(worst) * 100 - 100).toFixed(2)}% (a step; wanted under ${(Math.exp(TIME_STEP) * 100 - 100).toFixed(2)}%)`);
  }

  // CAMERA (T3, SPEC "The camera near a planet", Q3 "Grab the ground"): 1,000 seeded random drags, wheels, turns, pans and
  // idles, 60 frames a second, judged on what the camera does:
  //  - the point grabbed stays under the pointer while held (to 1e-9);
  //  - below SKY the horizon is always on the screen (a ray up the screen's top edge misses the planet, one at the bottom
  //    hits it);
  //  - no frame jumps: the view turns at most CAM_TURN radians a frame, the camera moves at most CAM_MOVE of its height, the
  //    height changes at most CAM_HEIGHT (as a log);
  //  - no pole lock: drags straight over both poles, the heading always a unit vector along the ground, nothing NaN;
  //  - the land does not slide: with the planet turning and no input, the ground under the screen's middle stays put;
  //  - the hand-over at 2.4 radii is the orbit's view exactly, and the tilt starts from nothing there.
  {
    let seed = 0x7e44a1;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const FOV = 0.5;
    const DT = 1 / 60;
    const basis = () => ({ px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
    const cam = T.makeCamera(0.3, 0.5, 0.81, 0, 0, 1, 2.3, 0.00005);
    let b0 = T.cameraBasis(cam, basis());
    let heldWrong = 0;
    let heldTried = 0;
    let horizonWrong = 0;
    let horizonSeen = 0;
    let worstTurn = 0;
    let worstMove = 0;
    let worstHeight = 0;
    let broken = 0;
    let lowSeen = 0;
    let doing = 'start';
    let dragMoves = 0;
    let dragCut = 0;
    let moveBy = '';
    let heldWorst = 0;
    const p = new Float64Array(3);
    const top = new Float64Array(3);
    const frame = () => {
      const lhWas = cam.lh;
      T.cameraStep(cam, DT, FOV);
      const b = T.cameraBasis(cam, basis());
      const vals = [...cam.g, ...cam.t, cam.lh, cam.user, b.fx, b.fy, b.fz, b.px];
      if (vals.some((x) => !Number.isFinite(x)) || Math.abs(Math.hypot(...cam.t) - 1) > 1e-9 || Math.abs(cam.t[0] * cam.g[0] + cam.t[1] * cam.g[1] + cam.t[2] * cam.g[2]) > 1e-9) broken += 1;
      const h = Math.exp(cam.lh);
      worstTurn = Math.max(worstTurn, Math.acos(Math.min(1, b.fx * b0.fx + b.fy * b0.fy + b.fz * b0.fz)), Math.acos(Math.min(1, b.dx * b0.dx + b.dy * b0.dy + b.dz * b0.dz)));
      const moved = Math.hypot(b.px - b0.px, b.py - b0.py, b.pz - b0.pz) / h;
      if (moved > worstMove) moveBy = `${doing} at height ${h.toExponential(2)}`;
      worstMove = Math.max(worstMove, moved);
      worstHeight = Math.max(worstHeight, Math.abs(cam.lh - lhWas));
      if (1 + h <= T.CAMERA_SKY) {
        lowSeen += 1;
        horizonSeen += 1;
        const sky = T.groundAt(cam, 0, -1, top, b);
        const land = T.groundAt(cam, 0, 1, p, b);
        if (sky || !land) horizonWrong += 1;
      }
      b0 = b;
    };
    for (let n = 0; n < 1000; n += 1) {
      const kind = rnd();
      if (kind < 0.4) {
        // A drag: press, a few small moves, let go.
        const u = rnd() * 1.6 - 0.8;
        const v = rnd() * 1.6 - 0.8;
        doing = 'drag';
        if (T.cameraGrab(cam, u, v)) {
          let x = u;
          let y = v;
          const moves = 2 + Math.floor(rnd() * 10);
          for (let m = 0; m < moves; m += 1) {
            x = Math.max(-1, Math.min(1, x + (rnd() - 0.5) * 0.12));
            y = Math.max(-1, Math.min(1, y + (rnd() - 0.5) * 0.12));
            const done = T.cameraDrag(cam, x, y, DT);
            if (done !== 'off') dragMoves += 1;
            if (done === 'cut') dragCut += 1;
            frame();
            if (done === 'held' && T.groundAt(cam, x, y, p)) {
              heldTried += 1;
              const held = cam.held;
              const off = Math.hypot(p[0] - held[0], p[1] - held[1], p[2] - held[2]);
              heldWorst = Math.max(heldWorst, off);
              if (off > 1e-9) heldWrong += 1;
            }
          }
          T.cameraLetGo(cam);
        }
      } else if (kind < 0.7) (doing = 'wheel'), T.cameraWheel(cam, Math.round((rnd() - 0.35) * 6), rnd() * 1.6 - 0.8, rnd() * 1.6 - 0.8);
      else if (kind < 0.85) (doing = 'turn'), T.cameraTurn(cam, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.4);
      else if (kind < 0.95) (doing = 'pan'), T.cameraPan(cam, Math.round((rnd() - 0.5) * 2), Math.round((rnd() - 0.5) * 2));
      const frames = 1 + Math.floor(rnd() * 30);
      for (let f = 0; f < frames; f += 1) frame();
    }
    // Over both poles: from the equator straight north and on, a drag at a time; the camera must come out the far side.
    const polar = T.makeCamera(1, 0, 0, 0, 0, 1, 1.05, 0.00005);
    let crossed = 0;
    let wasZ = 0;
    let polarTurn = 0;
    let pb = T.cameraBasis(polar, basis());
    for (let n = 0; n < 4000; n += 1) {
      T.cameraPan(polar, 0, 1);
      T.cameraStep(polar, DT, FOV);
      const b = T.cameraBasis(polar, basis());
      polarTurn = Math.max(polarTurn, Math.acos(Math.min(1, b.fx * pb.fx + b.fy * pb.fy + b.fz * pb.fz)));
      pb = b;
      if (![...polar.g, ...polar.t].every(Number.isFinite)) broken += 1;
      const z = polar.g[0];
      if (wasZ > 0 && z <= 0) crossed += 1;
      wasZ = z;
    }
    // The land does not slide: the planet turns (about a leaning axis), the camera settled, no input.
    const still = T.makeCamera(0.2, 0.9, 0.4, 0, 0, 1, 1.02, 0.00005);
    T.cameraStep(still, DT, FOV);
    const ground0 = new Float64Array(3);
    T.groundAt(still, 0.2, 0.1, ground0);
    let slid = 0;
    for (let n = 1; n <= 120; n += 1) {
      const a = n * 0.05;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // The planet's turn: about z, then leaned 0.4 about x.
      const cl = Math.cos(0.4);
      const sl = Math.sin(0.4);
      const m = [c, -s, 0, cl * s, cl * c, -sl, sl * s, sl * c, cl];
      const world = T.worldBasis(T.cameraBasis(still, basis()), m, basis());
      // Back into the planet's frame through the planet's turn now, the ray through the same screen point.
      const back = (x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
      const k = Math.tan(FOV);
      const [px, py, pz] = back(world.px, world.py, world.pz);
      let [dx, dy, dz] = back(world.fx + (0.2 * world.rx + 0.1 * world.dx) * k, world.fy + (0.2 * world.ry + 0.1 * world.dy) * k, world.fz + (0.2 * world.rz + 0.1 * world.dz) * k);
      // The sky's own frame stays put (the planet turns under it): what the camera sees is the planet as it now is.
      const l = Math.hypot(dx, dy, dz);
      dx /= l;
      dy /= l;
      dz /= l;
      const pd = px * dx + py * dy + pz * dz;
      const sd = -pd - Math.sqrt(Math.max(0, pd * pd - (px * px + py * py + pz * pz - 1)));
      const g = [px + sd * dx, py + sd * dy, pz + sd * dz];
      if (Math.hypot(g[0] - ground0[0], g[1] - ground0[1], g[2] - ground0[2]) > 1e-9) slid += 1;
    }
    // The hand-over: the orbit's camera along dir with up along up, at 2.4 radii, looking at the middle.
    const dir = [0.48, -0.6, 0.64];
    const up = [0.8 / Math.hypot(0.8, 0.64), 0.64 / Math.hypot(0.8, 0.64), 0];
    const hand = T.cameraBasis(T.cameraFromOrbit(dir, up, 2.4, 0.00005), basis());
    const handOff = Math.max(Math.abs(hand.fx + dir[0]), Math.abs(hand.fy + dir[1]), Math.abs(hand.fz + dir[2]), Math.abs(hand.px - 2.4 * dir[0]), Math.abs(hand.pz - 2.4 * dir[2]), Math.abs(hand.dx + up[0]), Math.abs(hand.dy + up[1]));
    // Letting go after holding still (the credit review of 1aeb63ce): a fast drag, then the pointer held still with the button
    // down for 1.5 s (no move events come from a still pointer), then let go: the camera must not glide on.
    const rest = T.makeCamera(0.2, 0.9, 0.4, 0, 0, 1, 1.02, 0.00005);
    for (let n = 0; n < 30; n += 1) T.cameraStep(rest, DT, FOV);
    T.cameraGrab(rest, 0, 0.2);
    for (let n = 1; n <= 6; n += 1) {
      T.cameraDrag(rest, n * 0.05, 0.2, DT);
      T.cameraStep(rest, DT, FOV);
    }
    for (let n = 0; n < 90; n += 1) T.cameraStep(rest, DT, FOV);
    const restG = Float64Array.from(rest.g);
    T.cameraLetGo(rest);
    for (let n = 0; n < 60; n += 1) T.cameraStep(rest, DT, FOV);
    const restGlide = Math.hypot(rest.g[0] - restG[0], rest.g[1] - restG[1], rest.g[2] - restG[2]) / Math.exp(rest.lh);
    // ...and the idle drift waits IDLE_AFTER from the let-go, not from the last move before a long hold.
    const wait = T.makeCamera(0.2, 0.9, 0.4, 0, 0, 1, 1.02, 0.00005);
    for (let n = 0; n < 30; n += 1) T.cameraStep(wait, DT, FOV);
    T.cameraGrab(wait, 0, 0.2);
    for (let n = 0; n < 60 * (T.IDLE_AFTER + 1); n += 1) T.cameraStep(wait, DT, FOV);
    const waitG = Float64Array.from(wait.g);
    T.cameraLetGo(wait);
    for (let n = 0; n < 60; n += 1) T.cameraStep(wait, DT, FOV);
    const waitDrift = Math.hypot(wait.g[0] - waitG[0], wait.g[1] - waitG[1], wait.g[2] - waitG[2]) / Math.exp(wait.lh);
    if (process.env.TERM_DEBUG) console.log('CAMERA rest glide', restGlide.toExponential(2), 'drift after a long hold', waitDrift.toExponential(2));
    claim('CAMERA', restGlide < 1e-6, `let go after holding still, the camera glided ${restGlide.toExponential(2)} of its height (a stale fling)`);
    claim('CAMERA', waitDrift < 1e-6, `let go after a ${T.IDLE_AFTER + 1} s hold, the idle drift moved ${waitDrift.toExponential(2)} of its height in the first second`);
    cameraSeen.push({ moveBy, heldWorst, dragMoves, dragCut, heldTried, horizonSeen, worstTurn, worstMove, worstHeight, crossed, polarTurn });
    claim('CAMERA', heldTried > 500 && heldWrong === 0, `the point grabbed left the pointer ${heldWrong} times in ${heldTried}`);
    claim('CAMERA', dragCut <= dragMoves * CAM_CUT, `${dragCut} of ${dragMoves} drag moves were cut short (more than ${CAM_CUT * 100}%: the hold slips too often)`);
    claim('CAMERA', horizonSeen > 2000 && horizonWrong === 0, `below SKY the horizon left the screen ${horizonWrong} times in ${horizonSeen} frames`);
    claim('CAMERA', worstTurn < CAM_TURN, `the view turned ${worstTurn.toFixed(3)} radians in one frame (wanted under ${CAM_TURN})`);
    claim('CAMERA', worstMove < CAM_MOVE, `the camera moved ${worstMove.toFixed(3)} of its height in one frame (wanted under ${CAM_MOVE})`);
    claim('CAMERA', worstHeight < CAM_HEIGHT, `the height changed by ${worstHeight.toFixed(3)} (log) in one frame (wanted under ${CAM_HEIGHT})`);
    claim('CAMERA', broken === 0, `${broken} frames with the pose broken (NaN, or the heading off the ground)`);
    claim('CAMERA', crossed >= 2 && polarTurn < CAM_TURN, `over the poles: ${crossed} crossings, a ${polarTurn.toFixed(3)}-radian turn in one frame (a pole lock)`);
    claim('CAMERA', slid === 0, `the land slid under the camera ${slid} times in 120 frames of the planet turning`);
    claim('CAMERA', handOff < 1e-9 && T.tiltOf(2.4, 0, FOV) === 0 && T.tiltOf(2.3999, 0, FOV) < 1e-6, `the hand-over at 2.4 radii is off the orbit's view by ${handOff}`);
    claim('CAMERA', lowSeen > 0, 'the random walk never came below SKY');
  }

  /* ---------------------------------------------------------------- T2 THE GLOBE (what terrainDraw draws) */
  const palette = {};
  for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  const temperate = worldsOf(['temperate'], 1)[0];
  const inks = { world: palette['light-blue'], sun: palette.flavine };
  const view = (over) => ({
    cx: 0,
    cy: 0,
    r: 1,
    away: Infinity,
    lx: 0,
    ly: 0,
    lz: -1,
    spin: 0.7,
    tilt: 0.2,
    colour: inks.world,
    sun: inks.sun,
    airHeight: 0,
    palette,
    clock: 100,
    manmade: false,
    weather: null,
    bakeMs: 1e9,
    ...over,
  });
  /** The planet's frame for a facing point (as globe.ts turns it: F, then the lean, then the spin). */
  const toPlanet = (spin, tilt, hx, hy, hz) => {
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    const fx = hx;
    const fy = -hy;
    const fz = -hz;
    const rx = ct * fx - st * fy;
    const ry = st * fx + ct * fy;
    const cs = Math.cos(spin);
    const ss = Math.sin(spin);
    return [cs * rx + ss * fz, ry, -ss * rx + cs * fz];
  };
  const seaInk = (w) => {
    // Each drawn colour back to sea or land (a colour two kinds share is left out). The colours as the globe draws them: with
    // the hue rule (TERRAIN P4), a hued world's land from the palette's second half (biome + BIOMES).
    const colours = (T.huedPaletteOf ?? T.paletteOf)(w, palette, inks);
    const kind = new Map();
    for (let b = 0; b < colours.length / T.TONES; b += 1) {
      for (let t = 0; t < T.TONES; t += 1) {
        const c = colours[b * T.TONES + t];
        const k = T.isSea(b % T.BIOMES) ? 1 : 0;
        kind.set(c, kind.has(c) && kind.get(c) !== k ? -1 : k);
      }
    }
    return kind;
  };
  /** A frame of a world, from orbit, flat-on, small enough that every cell is its own sample (STRIDE 1). */
  const drawGlobe = (w, ts, over = {}, size = 120, r = 40) => {
    const pixels = new Uint32Array(size * size);
    const v = view({ cx: size / 2, cy: size / 2, r, ...over });
    const stats = T.terrainDraw(ts, w, pixels, size, size, v);
    return { pixels, stats, v, size };
  };
  /** The sea or land planet.ts gives a facing point, at the footprint the globe's tiles were baked at for it (its level, as globe.ts picks it, one sample a cell). */
  const kindAt = (w, v, ux, vy) => {
    const q = ux * ux + vy * vy;
    if (q >= 1) return -1;
    const [px, py, pz] = toPlanet(v.spin, v.tilt, ux, vy, -Math.sqrt(1 - q));
    T.faceOf(px, py, pz);
    const fa = T.FA[1];
    const fb = T.FA[2];
    const facing = Math.sqrt(1 - q);
    const lx = (2 / 16) * v.r * Math.sqrt(Math.max(facing, 0.12)) / Math.sqrt(1 + fa * fa + fb * fb);
    const level = lx <= 1 ? 0 : Math.min(T.MOST_LEVEL, Math.ceil(Math.log2(lx)));
    return T.isSea(read(w, px, py, pz, T.footprintAt(level, fa, fb)).biome) ? 1 : 0;
  };
  /**
   * Sea or land drawn against planet.ts's, at up to `count` disc cells (spread by a fixed stride). `inland` counts the cells
   * that disagree with no coast within two cells of them: a coast's cells may take either side (its edge is dithered, one
   * tile sample wide), anywhere else the drawn kind is the world's.
   */
  const agree = ({ pixels, v, size }, w, count) => {
    const kind = seaInk(w);
    let same = 0;
    let total = 0;
    let blank = 0;
    let inland = 0;
    const cells = [];
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const ux = (x + 0.5 - v.cx) / v.r;
      const vy = (y + 0.5 - v.cy) / v.r;
      if (ux * ux + vy * vy < 0.9) cells.push([x, y, ux, vy]);
    }
    const step = Math.max(1, Math.floor(cells.length / count));
    for (let n = 0; n < cells.length && total < count; n += step) {
      const [x, y, ux, vy] = cells[n];
      const c = pixels[y * size + x];
      if (c === 0) {
        blank += 1;
        continue;
      }
      const k = kind.get(c);
      if (k === undefined || k === -1) continue;
      total += 1;
      if (kindAt(w, v, ux, vy) === k) {
        same += 1;
        continue;
      }
      let coast = false;
      for (let d = 1; d <= 2 && !coast; d += 1) {
        for (let oy = -1; oy <= 1 && !coast; oy += 1) for (let ox = -1; ox <= 1 && !coast; ox += 1) {
          if ((ox !== 0 || oy !== 0) && kindAt(w, v, ux + (ox * d) / v.r, vy + (oy * d) / v.r) === k) coast = true;
        }
      }
      if (!coast) inland += 1;
    }
    return { share: total === 0 ? 0 : same / total, total, blank, inland };
  };
  {
    // GLOBE: the drawn globe's sea and land are planet.ts's (1000 cells, the tiles settled).
    const ts = Object.assign(T.makeTerrainState(), { riversOff: true });
    let f;
    for (let n = 0; n < 40; n += 1) {
      f = drawGlobe(temperate, ts, { clock: 100 + n });
      if (f.stats.wanted === 0 && f.stats.baked === 0) break;
    }
    const a = agree(f, temperate, 1000);
    claim('GLOBE', a.total >= 900 && a.share >= GLOBE_SHARE && a.inland <= GLOBE_INLAND, `sea and land drawn agree with planet.ts at ${(a.share * 100).toFixed(1)}% of ${a.total} cells, ${a.inland} wrong away from a coast`);
    if (globeSeen.length < 2) globeSeen.push(a);
    // And from another side, turned and leaning the other way.
    const ts2 = Object.assign(T.makeTerrainState(), { riversOff: true });
    let g;
    for (let n = 0; n < 40; n += 1) {
      g = drawGlobe(temperate, ts2, { clock: 100 + n, spin: 2.9, tilt: -0.5 });
      if (g.stats.wanted === 0 && g.stats.baked === 0) break;
    }
    const b = agree(g, temperate, 1000);
    claim('GLOBE', b.total >= 900 && b.share >= GLOBE_SHARE && b.inland <= GLOBE_INLAND, `turned: sea and land agree at ${(b.share * 100).toFixed(1)}% of ${b.total} cells, ${b.inland} wrong away from a coast`);
    if (globeSeen.length < 2) globeSeen.push(b);
  }
  {
    // FIRST: the very first frame, nothing baked but the six roots, is never blank, and is already the world (coarse).
    const ts = Object.assign(T.makeTerrainState(), { riversOff: true });
    const f = drawGlobe(temperate, ts, { bakeMs: 0 });
    const a = agree(f, temperate, 1000);
    claim('FIRST', a.blank === 0, `${a.blank} blank cells on the first frame`);
    claim('FIRST', a.total >= 900 && a.share >= 0.85, `the first frame's sea and land agree at only ${(a.share * 100).toFixed(1)}% of ${a.total}`);
    // And while finer tiles arrive a few at a time, every frame stays the world.
    let worst = 1;
    for (let n = 0; n < 12; n += 1) {
      const g = drawGlobe(temperate, ts, { bakeMs: 0.3, clock: 100 + n * 0.1, r: 52, size: 140 });
      const b = agree(g, temperate, 400);
      if (b.blank > 0) worst = 0;
      worst = Math.min(worst, b.share);
    }
    claim('FIRST', worst >= 0.85, `while tiles bake a frame's sea and land agree at only ${(worst * 100).toFixed(1)}%`);
  }
  {
    // FACES: no seam where the cube's faces meet: at points on every edge, the two faces' tiles give the same height.
    const wt = T.makeWorldTiles(temperate);
    const P = new Float64Array(3);
    let worst = 0;
    let tried = 0;
    const tileAt = (x, y, z, level) => {
      T.faceOf(x, y, z);
      const face = T.FA[0];
      const a = T.FA[1];
      const b = T.FA[2];
      let t = T.finest(wt, face, a, b, level, 1);
      for (let n = 0; n <= level && t.level < level; n += 1) {
        while (wt.wanted.length > 0) T.bakeSome(wt, 100, 1e9, () => 0, 1);
        t = T.finest(wt, face, a, b, level, 1);
      }
      return t.level === level ? T.readTile(t, t.height, a, b) : null;
    };
    for (let face = 0; face < 6; face += 1) {
      for (let n = 0; n < 12; n += 1) {
        const b = -0.95 + (1.9 * n) / 11;
        for (const a of [-1, 1]) {
          T.facePoint(face, a * 0.999999, b, P);
          const inside = [P[0], P[1], P[2]];
          T.facePoint(face, a, b, P);
          // A hair over the edge, onto the next face.
          const out = [P[0] * 2 - inside[0], P[1] * 2 - inside[1], P[2] * 2 - inside[2]];
          const ol = Math.hypot(...out);
          const h0 = tileAt(inside[0], inside[1], inside[2], 4);
          const h1 = tileAt(out[0] / ol, out[1] / ol, out[2] / ol, 4);
          if (h0 === null || h1 === null) continue;
          tried += 1;
          worst = Math.max(worst, Math.abs(h0 - h1));
        }
      }
    }
    claim('FACES', tried >= 120 && worst < 2e-4, `across a face edge two tiles' heights differ by ${worst.toFixed(5)} (${tried} points)`);
  }
  {
    // RIPPLE: a finer tile arriving dissolves in from its middle over DISSOLVE: on the frame it arrives almost nothing
    // changes, half way some, after it all of it.
    const ts = T.makeTerrainState();
    const over = { r: 52, size: 140, bakeMs: 0 };
    // The roots alone; then one frame bakes every finer tile the first asked for (the clock still), and later frames bake
    // nothing more, so all that changes after is the dissolve.
    const before = drawGlobe(temperate, ts, { ...over, clock: 100 });
    const age0 = drawGlobe(temperate, ts, { ...over, clock: 100, bakeMs: 1e9 });
    const half = drawGlobe(temperate, ts, { ...over, clock: 100 + T.DISSOLVE / 2 });
    const done = drawGlobe(temperate, ts, { ...over, clock: 100 + T.DISSOLVE * 1.1 });
    const changed = (f) => {
      let n = 0;
      for (let i = 0; i < f.pixels.length; i += 1) if (f.pixels[i] !== before.pixels[i]) n += 1;
      return n;
    };
    const full = changed(done);
    claim('RIPPLE', full > 200, `the finer tiles changed only ${full} cells (nothing arrived to watch)`);
    claim('RIPPLE', changed(age0) < full * 0.25, `on arrival ${changed(age0)} of ${full} cells already changed (a pop, not a dissolve)`);
    claim('RIPPLE', changed(half) > full * 0.2 && changed(half) < full * 0.9, `half way ${changed(half)} of ${full} cells changed`);
  }
  {
    // TERMINATOR (T3): under a low sun, the air's warmth sits in a narrow band along the line into night and the night is
    // whole just past it. Measured on open sea (no sea biome uses deep-red), against two other frames of the same globe and
    // tiles: one with the palette's deep-red swapped (on sea, only the air's dusk and its warm haze use it, so the cells that
    // change are the air's warmth), one with the sun behind the planet (the whole disc night).
    // A low sun from the camera's side: the line runs down the right of the disc at a slant, so its band is cells wide.
    // (In natural colours: a tinted world's specks of land the open-sea test misses take their inks from the dye list, so
    // swapping deep-red re-inked them at any sun height and they read as warmth, mu -0.15 to 0.66.)
    const natural = inNaturalColours(Hu, temperate);
    const len = Math.hypot(0.62, -0.15, -0.77);
    const sunset = { lx: 0.62 / len, ly: -0.15 / len, lz: -0.77 / len };
    const swapped = { ...palette, 'deep-red': palette['light-blue'] };
    const settled = (over) => {
      const ts = T.makeTerrainState();
      let f;
      for (let n = 0; n < 40; n += 1) {
        f = drawGlobe(natural, ts, { airHeight: 0.05, clock: 100 + n, ...over }, 200, 90);
        if (f.stats.wanted === 0 && f.stats.baked === 0) break;
      }
      return drawGlobe(natural, ts, { airHeight: 0.05, clock: 150, ...over }, 200, 90);
    };
    const a = settled(sunset);
    const b = settled({ ...sunset, palette: swapped });
    const dark = settled({ lx: 0, ly: 0, lz: 1 });
    let warmTop = -Infinity;
    let warmLow = Infinity;
    let band = 0;
    let darkWrong = 0;
    let litWrong = 0;
    let seen = 0;
    // Every cell near the line, every fourth elsewhere (the open-sea test reads 17 points a cell).
    for (let y = 0; y < a.size; y += 1) for (let x = 0; x < a.size; x += 1) {
      const ux = (x + 0.5 - a.v.cx) / a.v.r;
      const vy = (y + 0.5 - a.v.cy) / a.v.r;
      const q = ux * ux + vy * vy;
      if (q >= 0.95) continue;
      const mu = ux * sunset.lx + vy * sunset.ly - Math.sqrt(1 - q) * sunset.lz;
      if (Math.abs(mu) > 0.16 && ((x | y) & 1) === 1) continue;
      if (kindAt(natural, a.v, ux, vy) !== 1) continue;
      let open = true;
      for (let d = 1; d <= 2 && open; d += 1) {
        for (let oy = -1; oy <= 1 && open; oy += 1) for (let ox = -1; ox <= 1 && open; ox += 1) {
          if ((ox !== 0 || oy !== 0) && kindAt(natural, a.v, ux + (ox * d) / a.v.r, vy + (oy * d) / a.v.r) !== 1) open = false;
        }
      }
      if (!open) continue;
      seen += 1;
      const i = y * a.size + x;
      if (a.pixels[i] !== b.pixels[i]) {
        if (mu > warmTop) warmTop = mu;
        if (mu < warmLow) warmLow = mu;
        if (Math.abs(mu) < 0.02) band += 1;
      }
      if (mu < -0.06 && a.pixels[i] !== dark.pixels[i]) darkWrong += 1;
      if (mu > 0.04 && a.pixels[i] === dark.pixels[i]) litWrong += 1;
    }
    terminatorSeen.push({ warmTop, warmLow, band, seen });
    if (process.env.TERM_DEBUG) console.log('TERMINATOR', JSON.stringify(terminatorSeen.at(-1)), darkWrong, litWrong);
    claim('TERMINATOR', seen > 1500 && band >= 20, `only ${band} warm cells within 0.02 of the line (${seen} open-sea cells measured)`);
    claim('TERMINATOR', warmTop < TERM_WARM && warmLow > -TERM_WARM, `the air's warmth reaches from mu ${warmLow.toFixed(3)} to ${warmTop.toFixed(3)} (a narrow band: within ${TERM_WARM})`);
    claim('TERMINATOR', darkWrong === 0, `${darkWrong} open-sea cells past mu -0.06 are not yet night`);
    claim('TERMINATOR', litWrong === 0, `${litWrong} open-sea cells above mu 0.04 are already night`);
  }
  {
    // RELIEF (T3b2, coordinator-1206: "highlands clearly lighter than maria but still textured, so crater rims and shadows
    // read in them"): an airless world from orbit, a big disc; where the sun is high (mu 0.6 and up, where T3b's highlands
    // washed to flat near-white), the mean lightness step between neighbouring highland cells, under the worst ink.
    const lumOf = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
    const SIZE = 240;
    const R = 110;
    let least = Infinity;
    for (const w of worldsOf(['airless'], 2)) {
      const ink = { world: palette.mint, sun: palette['light-blue'] };
      const colours = (T.huedPaletteOf ?? T.paletteOf)(w, palette, ink);
      const high = new Set();
      // (Its hued half too, as the globe draws a hued world: TERRAIN P4.)
      for (let t = 0; t < T.TONES; t += 1) for (const b of [T.BIOME.REGOLITH, T.BIOME.REGOLITH + T.BIOMES]) if (b * T.TONES < colours.length) high.add(colours[b * T.TONES + t]);
      const ts = T.makeTerrainState();
      const v = view({ cx: SIZE / 2, cy: SIZE / 2, r: R, lx: 0.55, ly: -0.25, lz: -0.8, colour: ink.world, sun: ink.sun });
      const pixels = new Uint32Array(SIZE * SIZE);
      for (let n = 0; n < 60; n += 1) {
        const s = T.terrainDraw(ts, w, pixels, SIZE, SIZE, { ...v, clock: 100 + n });
        if (s.wanted === 0 && s.baked === 0) break;
      }
      const ll = Math.hypot(v.lx, v.ly, v.lz);
      let steps = 0;
      let sum = 0;
      for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE - 1; x += 1) {
        const ux = (x + 0.5 - v.cx) / R;
        const vy = (y + 0.5 - v.cy) / R;
        const q = ux * ux + vy * vy;
        if (q > 0.85) continue;
        if ((ux * v.lx + vy * v.ly - Math.sqrt(1 - q) * v.lz) / ll < 0.6) continue;
        const a = pixels[y * SIZE + x];
        const b = pixels[y * SIZE + x + 1];
        if (!high.has(a) || !high.has(b)) continue;
        steps += 1;
        sum += Math.abs(lumOf(a) - lumOf(b));
      }
      claim('RELIEF', steps > 2000, `only ${steps} sunlit highland neighbours measured`);
      least = Math.min(least, steps ? sum / steps : 0);
    }
    if (reliefSeen.length === 0) reliefSeen.push(least);
    if (process.env.TERM_DEBUG) console.log('RELIEF', least.toFixed(2));
    claim('RELIEF', least >= RELIEF_LEAST, `sunlit highland relief only ${least.toFixed(2)} (wanted ${RELIEF_LEAST})`);
  }
  {
    // CAMVIEW (T3d, SPEC "The camera near a planet"): terrainDraw through a camera's basis. Judged against plain ray
    // arithmetic here, not globe.ts's own:
    //  - the same view two ways: a camera at the disc's viewpoint (the facing frame turned into the planet's, as toPlanet
    //    turns it) draws what the disc draws, cell for cell, with the planet turned and leaning;
    //  - low, below SKY (a pose from makeCamera and cameraStep): every cell whose ray meets the ground is drawn, the ground
    //    is a fair share of the screen, and the horizon crosses it (sky at the top, ground at the bottom);
    //  - the same pose with no air: a cell whose ray passes more than CAMVIEW_OFF cells clear of the planet, or points away
    //    from it, stays empty.
    const settle = (ts, pixels, w, h, v) => {
      let s;
      for (let n = 0; n < 60; n += 1) {
        pixels.fill(0);
        s = T.terrainDraw(ts, temperate, pixels, w, h, { ...v, clock: 100 + n });
        if (s.wanted === 0 && s.baked === 0) break;
      }
      return s;
    };
    const basis = () => ({ px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
    const light = { lx: -0.5, ly: -0.45, lz: -0.75 };
    const same = [];
    for (const [D, fov] of [
      [2.4, 0.4],
      [1.6, 0.5],
    ]) {
      // A square screen the disc covers to its edges, so both are sampled on the same grid (stride 3 from the corner).
      const W = 180;
      const H = 180;
      const spin = 1.3;
      const tilt = 0.35;
      const R = H / 2;
      const rDisc = R / (Math.tan(fov) * Math.sqrt(D * D - 1));
      const disc = view({ cx: W / 2, cy: H / 2, r: rDisc, away: D, spin, tilt, airHeight: 0.04, ...light });
      const [px, py, pz] = toPlanet(spin, tilt, 0, 0, -D);
      const [rx, ry, rz] = toPlanet(spin, tilt, 1, 0, 0);
      const [dx, dy, dz] = toPlanet(spin, tilt, 0, 1, 0);
      const [fx, fy, fz] = toPlanet(spin, tilt, 0, 0, 1);
      const camView = { ...disc, r: R, away: Infinity, fovHalf: fov, camera: { px, py, pz, rx, ry, rz, dx, dy, dz, fx, fy, fz } };
      const a = new Uint32Array(W * H);
      const b = new Uint32Array(W * H);
      settle(T.makeTerrainState(), a, W, H, disc);
      settle(T.makeTerrainState(), b, W, H, camView);
      let eq = 0;
      for (let i = 0; i < a.length; i += 1) if (a[i] === b[i]) eq += 1;
      same.push(eq / a.length);
    }
    // Low: a camera at 0.06 radii, its tilt settled, a 1366-shaped screen of cells.
    const W = 240;
    const H = 135;
    const FOV = 0.5;
    const k = Math.tan(FOV);
    const R = H / 2;
    const focal = R / k;
    const low = T.makeCamera(0.3, 0.5, 0.81, 0, 0, 1, 1.06, 0.00005);
    for (let n = 0; n < 240; n += 1) T.cameraStep(low, 1 / 60, FOV);
    const cb = T.cameraBasis(low, basis());
    const v = view({ cx: W / 2, cy: H / 2, r: R, spin: 0.9, tilt: 0.2, airHeight: 0.04, fovHalf: FOV, camera: cb, ...light });
    // Each cell's ray, in the planet's frame: 1 meets the ground (clearly), 2 passes more than CAMVIEW_OFF cells clear or
    // points away, 0 near the line between.
    const kind = new Uint8Array(W * H);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const u = (x + 0.5 - W / 2) / R;
        const w = (y + 0.5 - H / 2) / R;
        let ex = cb.fx + (u * cb.rx + w * cb.dx) * k;
        let ey = cb.fy + (u * cb.ry + w * cb.dy) * k;
        let ez = cb.fz + (u * cb.rz + w * cb.dz) * k;
        const n = Math.hypot(ex, ey, ez);
        ex /= n;
        ey /= n;
        ez /= n;
        const bb = cb.px * ex + cb.py * ey + cb.pz * ez;
        const cc = cb.px * cb.px + cb.py * cb.py + cb.pz * cb.pz - 1;
        const dd = bb * bb - cc;
        if (dd > 1e-9 && -bb - Math.sqrt(dd) > 0) kind[y * W + x] = 1;
        else {
          const tt = Math.max(0, -bb);
          const gap = Math.hypot(cb.px + tt * ex, cb.py + tt * ey, cb.pz + tt * ez) - 1;
          if (tt <= 0 || (gap / tt) * focal > CAMVIEW_OFF) kind[y * W + x] = 2;
        }
      }
    }
    const pix = new Uint32Array(W * H);
    settle(T.makeTerrainState(), pix, W, H, v);
    let holes = 0;
    let ground = 0;
    for (let i = 0; i < pix.length; i += 1) if (kind[i] === 1) (ground += 1), pix[i] === 0 && (holes += 1);
    const mid = W >> 1;
    const horizon = kind[mid] === 2 && kind[(H - 1) * W + mid] === 1;
    const bare = new Uint32Array(W * H);
    settle(T.makeTerrainState(), bare, W, H, { ...v, airHeight: 0 });
    let clear = 0;
    let drawnClear = 0;
    for (let i = 0; i < bare.length; i += 1) if (kind[i] === 2) (clear += 1), bare[i] !== 0 && (drawnClear += 1);
    // Looking straight up from the same height (the user's tilt can raise the view): every ray points away from the planet,
    // though its line run backward meets it, so with no air nothing at all is drawn.
    const ul = Math.hypot(cb.px, cb.py, cb.pz);
    const [ux, uy, uz] = [cb.px / ul, cb.py / ul, cb.pz / ul];
    const [wx, wy, wz] = [uy * cb.rz - uz * cb.ry, uz * cb.rx - ux * cb.rz, ux * cb.ry - uy * cb.rx];
    const up = new Uint32Array(W * H);
    settle(T.makeTerrainState(), up, W, H, { ...v, airHeight: 0, camera: { ...cb, fx: ux, fy: uy, fz: uz, dx: wx, dy: wy, dz: wz } });
    let drawnUp = 0;
    for (let i = 0; i < up.length; i += 1) if (up[i] !== 0) drawnUp += 1;
    claim('CAMVIEW', drawnUp === 0, `looking straight up with no air, ${drawnUp} cells were drawn (ground met behind the camera)`);
    // globeFrame (exported for OMEGA's scene camera) is the check's own toPlanet, column by column, at several poses.
    let frameGap = 0;
    for (const [s, l] of [[0, 0], [1.3, 0.35], [-2.2, -0.4], [7.9, 0.45]]) {
      const m = T.globeFrame(s, l);
      for (let c = 0; c < 3; c += 1) {
        const p = toPlanet(s, l, c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0);
        for (let r = 0; r < 3; r += 1) frameGap = Math.max(frameGap, Math.abs(m[r * 3 + c] - p[r]));
      }
    }
    claim('CAMVIEW', frameGap < 1e-12, `globeFrame differs from the facing-to-planet turn by ${frameGap}`);
    if (camviewSeen.length === 0) camviewSeen.push({ same, ground: ground / pix.length, holes, clear, drawnClear });
    if (process.env.TERM_DEBUG) console.log('CAMVIEW same', same.map((s) => s.toFixed(4)), 'ground', (ground / pix.length).toFixed(3), 'holes', holes, 'clear', clear, 'drawn clear', drawnClear, 'horizon', horizon);
    same.forEach((s, n) => claim('CAMVIEW', s >= CAMVIEW_SAME, `a camera at the disc's viewpoint (view ${n + 1}) drew ${(s * 100).toFixed(2)}% of the cells as the disc does (wanted ${CAMVIEW_SAME * 100}%)`));
    claim('CAMVIEW', holes === 0, `low, ${holes} of ${ground} cells whose ray meets the ground were left empty (holes)`);
    claim('CAMVIEW', ground >= pix.length * CAMVIEW_GROUND && horizon, `low, the ground is ${((ground / pix.length) * 100).toFixed(1)}% of the screen (wanted ${CAMVIEW_GROUND * 100}%), the horizon across the middle column: ${horizon}`);
    claim('CAMVIEW', clear > 1000 && drawnClear === 0, `with no air, ${drawnClear} of ${clear} cells clear of the planet were drawn`);
  }
  {
    // SKY (T4, SPEC stage SKY "you are inside the air. A sky coloured by its own air..., a hazy horizon"): a level camera
    // over the temperate world, its basis built here (up from the ground, looking along it), the sun put overhead or under
    // the ground through the facing frame as globe.ts reads it (a planet-frame vector into facing by the transpose of
    // toPlanet's turn). Open sky: a cell whose ray points above level (it can meet neither the ground nor, from 1.2 radii, the air).
    const settle = (ts, pixels, w, h, v) => {
      for (let n = 0; n < 60; n += 1) {
        pixels.fill(0);
        const s = T.terrainDraw(ts, temperate, pixels, w, h, { ...v, clock: 100 + n });
        if (s.wanted === 0 && s.baked === 0) break;
      }
    };
    const W = 240;
    const H = 135;
    const FOV = 0.5;
    const k = Math.tan(FOV);
    const R = H / 2;
    const spin = 0.9;
    const tilt = 0.2;
    const un = (x, y, z) => {
      const n = Math.hypot(x, y, z);
      return [x / n, y / n, z / n];
    };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const up = un(0.3, 0.5, 0.81);
    const f = un(...cross(up, [0, 0, 1]));
    const d = [-up[0], -up[1], -up[2]];
    const r = cross(d, f);
    const ex = toPlanet(spin, tilt, 1, 0, 0);
    const ey = toPlanet(spin, tilt, 0, 1, 0);
    const ez = toPlanet(spin, tilt, 0, 0, 1);
    const facing = (p) => [p[0] * ex[0] + p[1] * ex[1] + p[2] * ex[2], p[0] * ey[0] + p[1] * ey[1] + p[2] * ey[2], p[0] * ez[0] + p[1] * ez[1] + p[2] * ez[2]];
    const sunAt = (p) => {
      const [lx, ly, lz] = facing(p);
      return { lx, ly, lz };
    };
    const day = sunAt(un(up[0] + 0.5 * f[0], up[1] + 0.5 * f[1], up[2] + 0.5 * f[2]));
    const night = sunAt([-up[0], -up[1], -up[2]]);
    const AIR = 0.04;
    const camAt = (D) => ({ px: up[0] * D, py: up[1] * D, pz: up[2] * D, rx: r[0], ry: r[1], rz: r[2], dx: d[0], dy: d[1], dz: d[2], fx: f[0], fy: f[1], fz: f[2] });
    const at = (D, sun) => view({ cx: W / 2, cy: H / 2, r: R, spin, tilt, airHeight: AIR, fovHalf: FOV, camera: camAt(D), ...sun });
    // Each cell's ray: its height over level (sine) where it is open sky, else NaN.
    const openOf = (D) => {
      const out = new Float32Array(W * H).fill(NaN);
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const u = (x + 0.5 - W / 2) / R;
          const w = (y + 0.5 - H / 2) / R;
          const [rx, ry, rz] = un(f[0] + (u * r[0] + w * d[0]) * k, f[1] + (u * r[1] + w * d[1]) * k, f[2] + (u * r[2] + w * d[2]) * k);
          const lift = rx * up[0] + ry * up[1] + rz * up[2];
          if (lift > 0.02) out[y * W + x] = lift;
        }
      }
      return out;
    };
    const lit = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
    const STAR = 0xff0a0b0c;
    // A frame drawn over a sky of stars once its tiles are baked (settle first, then the stars, then one more draw).
    const starred = (ts, D, sun) => {
      const v = at(D, sun);
      const pix = new Uint32Array(W * H);
      settle(ts, pix, W, H, v);
      pix.fill(STAR);
      T.terrainDraw(ts, temperate, pix, W, H, { ...v, clock: 400 });
      return pix;
    };
    const ts = T.makeTerrainState();
    const lowOpen = openOf(1.01);
    const dayPix = starred(ts, 1.01, day);
    const nightPix = starred(ts, 1.01, night);
    // T4b: with nothing drawn beneath (no stars), at night from 1.01 radii every open-sky cell is drawn: none left bare
    // for the page to show through (STARFIELD's OMEGA frame at 1.008 radii had brown corners).
    const barePix = new Uint32Array(W * H);
    T.terrainDraw(ts, temperate, barePix, W, H, { ...at(1.01, night), clock: 401 });
    let bare = 0;
    for (let i = 0; i < lowOpen.length; i += 1) if (!Number.isNaN(lowOpen[i]) && barePix[i] === 0) bare += 1;
    claim('SKY', bare === 0, `at night from 1.01 radii ${bare} open-sky cells were left bare (wanted none: the page would show through)`);
    // ...and higher up, where the sky is still fading in (1.07 radii), the black comes in dithered with it, not all at once.
    const midPix = new Uint32Array(W * H);
    T.terrainDraw(ts, temperate, midPix, W, H, { ...at(1.07, night), clock: 402 });
    let midOpen = 0;
    let midBare = 0;
    for (let i = 0; i < lowOpen.length; i += 1) {
      if (Number.isNaN(lowOpen[i])) continue;
      midOpen += 1;
      if (midPix[i] === 0) midBare += 1;
    }
    claim('SKY', midOpen > 3000 && midBare >= midOpen * 0.5 && midBare < midOpen, `at night from 1.07 radii ${midBare} of ${midOpen} open-sky cells bare (wanted most but not all: the backdrop's black dithered in as the sky fades in)`);
    let open = 0;
    let covered = 0;
    let kept = 0;
    let openHigh = 0;
    let keptHigh = 0;
    let nightLit = 0;
    const lifts = [];
    for (let i = 0; i < lowOpen.length; i += 1) {
      if (Number.isNaN(lowOpen[i])) continue;
      open += 1;
      if (dayPix[i] !== STAR && dayPix[i] !== 0) covered += 1;
      if (lowOpen[i] > 0.35) (openHigh += 1), nightPix[i] === STAR && (keptHigh += 1);
      if (nightPix[i] === STAR) kept += 1;
      else nightLit = Math.max(nightLit, lit(nightPix[i]));
      if (dayPix[i] !== STAR && dayPix[i] !== 0) lifts.push([lowOpen[i], lit(dayPix[i])]);
    }
    lifts.sort((a, b) => a[0] - b[0]);
    const third = Math.floor(lifts.length / 3);
    const mean = (xs) => xs.reduce((s, x) => s + x[1], 0) / Math.max(1, xs.length);
    const nearHorizon = mean(lifts.slice(0, third));
    const overhead = mean(lifts.slice(lifts.length - third));
    // Above SKY (1.2 radii), by day: every star clear of the air stays.
    const highOpen = openOf(1.2);
    const highPix = starred(ts, 1.2, day);
    let highOpenN = 0;
    let highCovered = 0;
    for (let i = 0; i < highOpen.length; i += 1) if (!Number.isNaN(highOpen[i])) (highOpenN += 1), highPix[i] !== STAR && (highCovered += 1);
    // Coming down: the open sky's mean lightness (empty counted as 0) at heights 0.0025 apart, from 1.12 to 1.0025.
    const rise = [];
    for (let D = 1.12; D > 1.002; D -= 0.0025) {
      const o = openOf(D);
      const v = at(D, day);
      const pix = new Uint32Array(W * H);
      settle(ts, pix, W, H, v);
      let s = 0;
      let n = 0;
      for (let i = 0; i < o.length; i += 1) if (!Number.isNaN(o[i])) (s += lit(pix[i])), (n += 1);
      rise.push(n > 0 ? s / n : 0);
    }
    const whole = Math.max(...rise) - Math.min(...rise);
    let worst = 0;
    for (let n = 1; n < rise.length; n += 1) worst = Math.max(worst, Math.abs(rise[n] - rise[n - 1]));
    if (skySeen.length === 0) skySeen.push({ open, covered: covered / Math.max(1, open), haze: nearHorizon / Math.max(1e-9, overhead), kept: kept / Math.max(1, open), nightLit, highOpenN, highCovered, step: worst / Math.max(1e-9, whole) });
    if (process.env.TERM_DEBUG) console.log('SKY', skySeen[0], 'horizon', nearHorizon.toFixed(1), 'overhead', overhead.toFixed(1), 'rise', rise.map((x) => x.toFixed(0)).join(' '));
    claim('SKY', open > 3000 && covered >= open * SKY_COVER, `at 1.01 radii by day the sky covered ${covered} of ${open} open-sky cells (wanted ${SKY_COVER * 100}%, the stars beneath it included)`);
    claim('SKY', nearHorizon >= overhead * SKY_HAZE, `the sky at the horizon is ${nearHorizon.toFixed(1)} light, overhead ${overhead.toFixed(1)} (wanted the horizon ${SKY_HAZE} times lighter)`);
    // (SURFACE SKY: the field's stars are faint, light 0.04: from the ground under air they show high up, not low, where the
    // air dims them below its own glow; so the share kept is of the sky over 0.35 up.)
    claim('SKY', keptHigh >= openHigh * SKY_KEPT && openHigh > 1000 && nightLit < 40, `at night ${keptHigh} of ${openHigh} stars high up kept (wanted ${SKY_KEPT * 100}%), the brightest sky cell ${nightLit.toFixed(1)} light (wanted under 40)`);
    claim('SKY', highOpenN > 3000 && highCovered === 0, `at 1.2 radii (above SKY) ${highCovered} of ${highOpenN} stars clear of the air were covered`);
    claim('SKY', whole > 40 && worst <= whole * SKY_STEP, `coming down the sky rose by ${whole.toFixed(1)} with a worst step of ${worst.toFixed(1)} (wanted at most ${SKY_STEP * 100}% of the rise)`);

    // SURFACE SKY (skycover.ts; Luke, 2026-12-12: "when looking up from the surface you shouldnt see all of space on some
    // planets that have clouds, i can understand how on some, or on the night side of some planets, like how you might in the
    // arctic"): from the ground what is behind the sky shows where it is brighter than the sky in front of it. Over a field of
    // stars of mixed light and a moon (a disc, a body), at a level camera 1.01 radii out, each air depth forced through
    // SKYCOVER.depth, the sun overhead (day), at -4 degrees (dusk) or under the feet (night):
    //   COVER  by day under deep air (0.75) no star shows and the moon shows dithered (pale), more of it under thin air;
    //          at dusk under deep air the faint stars are gone (the sky's dusk glow) and some are back by full night
    //   NIGHT  at night the stars show overhead (over 90% of those as bright as the middle of the field), fewer near the
    //          horizon than overhead under deep air, and thin air keeps more near the horizon than deep air
    //   AURORA curtains at night near a pole, none by day there, none at night near the equator
    //   AIRLESS a world with no air draws the same with SKYCOVER on and off
    if (T.SKYCOVER) {
      const SC = T.SKYCOVER;
      const rig = (upP) => {
        const u = un(...upP);
        const fw = un(...cross(u, [0, 0, 1]));
        const dn = [-u[0], -u[1], -u[2]];
        const rt = cross(dn, fw);
        const cam = (D) => ({ px: u[0] * D, py: u[1] * D, pz: u[2] * D, rx: rt[0], ry: rt[1], rz: rt[2], dx: dn[0], dy: dn[1], dz: dn[2], fx: fw[0], fy: fw[1], fz: fw[2] });
        const lifts = new Float32Array(W * H).fill(NaN);
        for (let y = 0; y < H; y += 1) {
          for (let x = 0; x < W; x += 1) {
            const uu = (x + 0.5 - W / 2) / R;
            const ww = (y + 0.5 - H / 2) / R;
            const [rx, ry, rz] = un(fw[0] + (uu * rt[0] + ww * dn[0]) * k, fw[1] + (uu * rt[1] + ww * dn[1]) * k, fw[2] + (uu * rt[2] + ww * dn[2]) * k);
            const lift = rx * u[0] + ry * u[1] + rz * u[2];
            if (lift > 0.02) lifts[y * W + x] = lift;
          }
        }
        // (`el` the sun's height; a negative `back` puts it behind the camera.)
        const sunOf = (el, back = 1) => sunAt(un(u[0] * Math.sin(el) + back * fw[0] * Math.cos(el), u[1] * Math.sin(el) + back * fw[1] * Math.cos(el), u[2] * Math.sin(el) + back * fw[2] * Math.cos(el)));
        return { cam, lifts, sunOf };
      };
      // The field behind: a star every few cells, its light from 0.05 to 0.6 by a hash; the moon a disc of light 0.85.
      const MOON = { x: W / 2, y: 14, r: 8 };
      const field = new Uint32Array(W * H);
      const starLight = new Float32Array(W * H);
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const i = y * W + x;
          if ((x - MOON.x) ** 2 + (y - MOON.y) ** 2 < MOON.r * MOON.r) {
            field[i] = 0xffd8d8d8;
            continue;
          }
          if ((x * 7 + y * 13) % 11 !== 0) continue;
          const h = (Math.imul(i + 1, 0x9e3779b1) >>> 8) / 16777216;
          const l = 0.05 + 0.55 * h;
          const c = Math.round(l * 255);
          field[i] = 0xff000000 | (c << 16) | (c << 8) | c;
          starLight[i] = l;
        }
      }
      const drawOver = (world, upP, D, el, depth, aurora = true, back = 1) => {
        const g = rig(upP);
        const was = { depth: SC.depth, aurora: SC.aurora };
        SC.depth = depth;
        SC.aurora = aurora;
        const sun = g.sunOf(el, back);
        const v = view({ cx: W / 2, cy: H / 2, r: R, spin, tilt, airHeight: AIR, fovHalf: FOV, camera: g.cam(D), ...sun });
        const s = T.makeTerrainState();
        const pix = new Uint32Array(W * H);
        for (let n = 0; n < 60; n += 1) {
          pix.fill(0);
          const st = T.terrainDraw(s, world, pix, W, H, { ...v, clock: 100 + n });
          if (st.wanted === 0 && st.baked === 0) break;
        }
        pix.set(field);
        T.terrainDraw(s, world, pix, W, H, { ...v, clock: 400 });
        SC.depth = was.depth;
        SC.aurora = was.aurora;
        return { pix, lifts: g.lifts };
      };
      const EQ = [0.3, 0.5, 0.81];
      // What of the field shows: stars by height and light, the moon's cells.
      const tally = ({ pix, lifts }) => {
        const out = { day: 0, mid: 0, midShown: 0, highMid: 0, highShown: 0, lowMid: 0, lowShown: 0, moon: 0, moonShown: 0, brightShown: 0 };
        for (let i = 0; i < pix.length; i += 1) {
          if (Number.isNaN(lifts[i]) || field[i] === 0) continue;
          const shown = pix[i] === field[i];
          if (starLight[i] === 0) {
            out.moon += 1;
            if (shown) out.moonShown += 1;
            continue;
          }
          if (shown && starLight[i] > 0.45) out.brightShown += 1;
          if (shown) out.day += 1;
          if (starLight[i] < 0.25 || starLight[i] > 0.45) continue;
          out.mid += 1;
          if (shown) out.midShown += 1;
          if (lifts[i] > 0.35) (out.highMid += 1), shown && (out.highShown += 1);
          if (lifts[i] < 0.12) (out.lowMid += 1), shown && (out.lowShown += 1);
        }
        return out;
      };
      const deepDay = tally(drawOver(temperate, EQ, 1.01, 1.2, 0.75));
      const thinDay = tally(drawOver(temperate, EQ, 1.01, 1.2, 0.3));
      // (Dusk with the sun behind the camera: the sky away from the sunset, not its arch.)
      const deepDusk = tally(drawOver(temperate, EQ, 1.01, -0.07, 1, true, -1));
      const deepNight = tally(drawOver(temperate, EQ, 1.01, -1.2, 1));
      const thinNight = tally(drawOver(temperate, EQ, 1.01, -1.2, 0.3));
      if (process.env.TERM_DEBUG) console.log('SKYCOVER', JSON.stringify({ deepDay, thinDay, deepDusk, deepNight, thinNight }));
      const share = (a, b) => a / Math.max(1, b);
      claim('COVER', deepDay.day === 0 && deepDay.moon > 100 && share(deepDay.moonShown, deepDay.moon) > 0.15 && share(deepDay.moonShown, deepDay.moon) < 0.85, `by day under deep air ${deepDay.day} stars showed (wanted none) and ${deepDay.moonShown} of the moon's ${deepDay.moon} cells (wanted a dithered share, 15% to 85%)`);
      claim('COVER', thinDay.moonShown > deepDay.moonShown, `by day the moon showed ${thinDay.moonShown} cells under thin air, ${deepDay.moonShown} under deep (wanted more under thin)`);
      claim('COVER', share(deepDusk.midShown, deepDusk.mid) < 0.5 * share(deepNight.midShown, deepNight.mid), `at dusk under deep air ${(share(deepDusk.midShown, deepDusk.mid) * 100).toFixed(1)}% of the middling stars showed, by full night ${(share(deepNight.midShown, deepNight.mid) * 100).toFixed(1)}% (wanted dusk under half of night's)`);
      claim('NIGHT', deepNight.highMid > 100 && share(deepNight.highShown, deepNight.highMid) >= 0.9, `at night under deep air ${deepNight.highShown} of ${deepNight.highMid} middling stars high up showed (wanted 90%)`);
      claim('NIGHT', deepNight.lowMid > 30 && share(deepNight.lowShown, deepNight.lowMid) < 0.85 * share(deepNight.highShown, deepNight.highMid), `at night under deep air ${(share(deepNight.lowShown, deepNight.lowMid) * 100).toFixed(1)}% of the middling stars near the horizon showed, ${(share(deepNight.highShown, deepNight.highMid) * 100).toFixed(1)}% high up (wanted fewer low)`);
      claim('NIGHT', share(thinNight.lowShown, thinNight.lowMid) > share(deepNight.lowShown, deepNight.lowMid), `near the horizon at night thin air kept ${(share(thinNight.lowShown, thinNight.lowMid) * 100).toFixed(1)}%, deep ${(share(deepNight.lowShown, deepNight.lowMid) * 100).toFixed(1)}% (wanted thin more)`);
      // SUNSET: the sun goes down over one place, a third of a degree at a time: the sky dims with no flash. (Until 2026-12-23 it had dimmed to 18 of 255 just before
      // the sun touched the horizon, and jumped to 54 the moment it was under.)
      // THE NEW EVENING SKY (`EVENING.on`): the old limits are held with it off. On, from 25 degrees down, where the evening begins:
      //   SUNSET, toward the sun: it may grow lighter, for a low sun stands in that part of the sky and the haze throws its light forward (the whole dome together may not: check-terrain-evening-dome); brightest while the sun is up, and no flash.
      //   AWAY, the half turned from the sun: it has no glow of its own, so it only grows darker, but for the small unevenness the old sky has too (the old limits; measured 3.0 at most in all, 1.9 in the old sky).
      {
        const g = rig(EQ);
        const wasDepth = SC.depth;
        const wasEvening = T.EVENING_SKY.on;
        for (const evening of wasEvening ? [false, true] : [false]) for (const depth of evening ? [0.4, 0.7, 1] : [0.4, 1]) {
          T.EVENING_SKY.on = evening;
          SC.depth = depth;
          const s = T.makeTerrainState();
          const pix = new Uint32Array(W * H);
          const skyAt = (el, clock, back = 1) => {
            pix.fill(0);
            const st = T.terrainDraw(s, temperate, pix, W, H, { ...view({ cx: W / 2, cy: H / 2, r: R, spin, tilt, airHeight: AIR, fovHalf: FOV, camera: g.cam(1.01), ...g.sunOf(el, back) }), clock });
            let [sum, n, low, lows] = [0, 0, 0, 0];
            for (let i = 0; i < pix.length; i += 1) if (g.lifts[i] > 0.02) {
              const l = 0.3 * (pix[i] & 255) + 0.59 * ((pix[i] >>> 8) & 255) + 0.11 * ((pix[i] >>> 16) & 255);
              if (g.lifts[i] > 0.1) (sum += l), (n += 1);
              else (low += l), (lows += 1);
            }
            return { light: sum / n, whole: (sum + low) / (n + lows), strip: low / lows, still: st.wanted === 0 && st.baked === 0 };
          };
          for (let n = 0; n < 60 && !skyAt(0.35, 100 + n).still; n += 1);
          if (evening) {
            const FROM = (25 * Math.PI) / 180;
            for (const back of [1, -1]) {
              const first = skyAt(FROM, 400, back).light;
              if (process.env.TERM_DEBUG) for (let up = 25; up >= -5; up -= 2) { const s1 = skyAt((up * Math.PI) / 180, 400, back); console.log(`PIECES ${back === 1 ? 'toward' : 'away'} air ${depth} ${String(up).padStart(3)} up: the claim's ${s1.light.toFixed(1)}, whole ${s1.whole.toFixed(1)}, strip ${s1.strip.toFixed(1)}`); }
              let [least, rise, step, was, most, at, mostAt] = [first, 0, 0, first, first, FROM, FROM];
              // (Once the sun is under level the sky only loses light: from up here it goes behind the edge of the world eight degrees lower.)
              let [leastSet, late] = [Infinity, 0];
              for (let k = 1; k <= 100; k += 1) {
                const el = FROM - k * 0.006;
                const { light } = skyAt(el, 400, back);
                // (Its brightest since it was darkest: the evening's own.)
                if (light - least > rise) [rise, at] = [light - least, el];
                if (light > most) mostAt = el;
                if (el < 0) [late, leastSet] = [Math.max(late, light - leastSet), Math.min(leastSet, light)];
                [least, most, step, was] = [Math.min(least, light), Math.max(most, light), Math.max(step, light - was), light];
              }
              const high = (at * 180) / Math.PI;
              if (process.env.TERM_DEBUG) console.log('SUNSET on', back, depth, 'first', first.toFixed(1), 'most', most.toFixed(1), 'late', late.toFixed(2), 'rise', rise.toFixed(1), 'at', high.toFixed(1), 'step', step.toFixed(2));
              if (back === 1) claim('SUNSET', step < 3 && late < 1 && (rise < 1 || high >= 0), `the new evening on, toward one sun setting under air ${depth} deep: the sky's light is ${first.toFixed(1)} of 255 with the sun 25 degrees up and ${most.toFixed(1)} at most after that, at ${((mostAt * 180) / Math.PI).toFixed(1)} degrees: ${(most / first).toFixed(2)} of it, brightest again at ${high.toFixed(1)} degrees (never after it has set), lighter by ${late.toFixed(2)} once it is under level (1), ${step.toFixed(1)} at most in a third of a degree (under 3: no flash)`);
              else claim('AWAY', step < 3 && rise < 5, `the new evening on, one's back to the sun setting under air ${depth} deep: the sky rises by ${rise.toFixed(1)} of 255 at most above its darkest so far (under 5: there is no glow there), ${step.toFixed(1)} in a third of a degree (under 3)`);
            }
            continue;
          }
          let [least, rise, at, step, was] = [Infinity, 0, 0, 0, Infinity];
          for (let k = 0; k <= 100; k += 1) {
            const el = 0.35 - k * 0.006;
            const { light } = skyAt(el, 400);
            if (light - least > rise) [rise, at] = [light - least, el];
            least = Math.min(least, light);
            step = Math.max(step, light - was);
            was = light;
          }
          if (process.env.TERM_DEBUG) console.log('SUNSET', depth, rise.toFixed(1), at.toFixed(3), least.toFixed(1), 'step', step.toFixed(2));
          claim('SUNSET', step < 3 && rise < 5, `the new evening off, one sun setting under air ${depth} deep: the sky brightens by ${step.toFixed(1)} of 255 at most in a third of a degree (wanted under 3: no flash) and by ${rise.toFixed(1)} in all (under 5: its glow as it nears the horizon), the sun ${((at * 180) / Math.PI).toFixed(1)} degrees up`);
        }
        SC.depth = wasDepth;
        T.EVENING_SKY.on = wasEvening;
      }
      // AURORA: the frames with the aurora on and off, cell by cell.
      const auroraCells = (upP, el) => {
        const a = drawOver(temperate, upP, 1.01, el, 1, true).pix;
        const b = drawOver(temperate, upP, 1.01, el, 1, false).pix;
        let n = 0;
        for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
        return n;
      };
      const POLE = [0.34, 0.94, 0];
      const poleNight = auroraCells(POLE, -1.2);
      const poleDay = auroraCells(POLE, 1.2);
      const equatorNight = auroraCells([1, 0, 0.2], -1.2);
      if (process.env.TERM_DEBUG) console.log('AURORA', poleNight, poleDay, equatorNight);
      claim('AURORA', poleNight > 200 && poleDay === 0 && equatorNight === 0, `aurora cells: ${poleNight} at night near the pole (wanted over 200), ${poleDay} there by day, ${equatorNight} at night near the equator (wanted none)`);
      // AIRLESS: no sky, so nothing of SKYCOVER's.
      const airless = worldsOf(['airless'], 1)[0];
      const offOn = [false, true].map((on) => {
        SC.on = on;
        const { pix } = drawOver(airless, EQ, 1.01, -1.2, 1);
        SC.on = true;
        return pix;
      });
      let differ = 0;
      for (let i = 0; i < offOn[0].length; i += 1) if (offOn[0][i] !== offOn[1][i]) differ += 1;
      claim('AIRLESS', airless !== undefined && differ === 0, `an airless world drew ${differ} cells differently with SKYCOVER on and off`);
    } else claim('COVER', false, 'terrain/index exports no SKYCOVER');
  }
  {
    // T4b DUNES (SPEC T4; coordinator-1206: "Dunes: build them yourself"): sand seas where the climate is dry and hot, as
    // transverse ridges (the crests north to south, a gentle windward slope and a steep slip face) that fade in with the
    // footprint, their slope the exact derivative of their height. Read straight from dunes.ts's functions, at the same
    // points and in the same order as a tile bakes them (sample at BIOME_FOOTPRINT for the biome's slope, then the height,
    // then biomeAt, then sandOf).
    const DRY = new Set([T.BIOME.HOT_DESERT, T.BIOME.COLD_DESERT, T.BIOME.DUNES, T.BIOME.SALT, T.BIOME.SAND, T.BIOME.SAVANNA]);
    const sandAt = (w, x, y, z) => {
      T.sample(w, x, y, z, T.BIOME_FOOTPRINT, true);
      const bs = T.slopeOfOut();
      const h = T.sample(w, x, y, z, 0.01, true);
      const biome = T.biomeAt(w, x, y, z, h, bs, 0.5);
      return { h, biome, wet: T.CLIMATE[1], sand: T.sandOf(w, h, bs) };
    };
    const deserts = worldsOf(['desert'], 3);
    let land = 0;
    let sandy = 0;
    let dry = 0;
    let wetSand = 0;
    const strong = [];
    for (const w of deserts) {
      for (let n = 0; n < 3000; n += 2) {
        const [x, y, z] = P(n);
        const s = sandAt(w, x, y, z);
        if (w.hasSea && s.h < 0) continue;
        land += 1;
        if (s.sand > 0.5) {
          sandy += 1;
          if (DRY.has(s.biome)) dry += 1;
          if (s.wet > 0.42) wetSand += 1;
          if (s.sand > 0.8 && strong.length < 36 && Math.abs(y) < 0.85) strong.push({ w, x, y, z, sand: s.sand });
        }
      }
    }
    // No sand on worlds of dust-less kinds, nor under the sea, nor in wet ground anywhere.
    let elsewhere = 0;
    for (const w of [...worldsOf(['airless'], 2), ...worldsOf(['volcanic'], 2)]) {
      for (let n = 0; n < 3000; n += 6) {
        const [x, y, z] = P(n);
        if (sandAt(w, x, y, z).sand > 0) elsewhere += 1;
      }
    }
    for (const w of worldsOf(['temperate', 'ocean'], 3)) {
      for (let n = 0; n < 3000; n += 3) {
        const [x, y, z] = P(n);
        const s = sandAt(w, x, y, z);
        if ((w.hasSea && s.h < 0 && s.sand > 0) || (s.wet > 0.2 && s.sand > 0)) elsewhere += 1;
      }
    }
    claim('DUNES', land > 1000 && sandy >= land * DUNE_SHARE, `${sandy} of ${land} desert-world land points are sand seas (sand over 0.5; wanted ${DUNE_SHARE * 100}%)`);
    claim('DUNES', sandy > 0 && dry >= sandy * 0.95 && wetSand === 0, `of ${sandy} sand-sea points ${dry} lie in dry biomes (wanted 95%), ${wetSand} in wet ground (wanted 0)`);
    claim('DUNES', elsewhere === 0, `${elsewhere} points had sand where none belongs (airless or volcanic worlds, under the sea, wet ground)`);
    // Near a pole (past 76 degrees) no dunes, whatever the sand: there the waves crowd into spikes.
    let polarDunes = 0;
    for (let n = 0; n < 64; n += 1) {
      const a = (n / 64) * Math.PI * 2;
      const y = n % 2 === 0 ? 0.975 : -0.975;
      const c = Math.sqrt(1 - y * y);
      T.dunesAt(deserts[0], c * Math.cos(a), y, c * Math.sin(a), 1e-6, 1);
      if (T.DUNE[0] !== 0) polarDunes += 1;
    }
    claim('DUNES', polarDunes === 0, `${polarDunes} of 64 points past 76 degrees of latitude had dunes (wanted none: the crests crowd into spikes there)`);
    // Along each strong point's east (across the crests): the dunes close in, their slope against a finite difference, east
    // against north, and the slip face.
    const un3 = (a, b, c) => {
      const n = Math.hypot(a, b, c);
      return [a / n, b / n, c / n];
    };
    let tallest = 0;
    let orbitMost = 0;
    let fdTried = 0;
    let fdGood = 0;
    let along = 0;
    let across = 0;
    const slip = [];
    let worstStep = 0;
    for (const p of strong) {
      const cosLat = Math.hypot(p.x, p.z);
      const e = [-p.z / cosLat, 0, p.x / cosLat];
      const nn = un3(...[p.y * -p.x, cosLat * cosLat, p.y * -p.z]);
      // Close in (every layer shown): a transect four draa waves long.
      const span = (4 * 2 * Math.PI * cosLat) / T.DRAA_F;
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 200; i += 1) {
        const ang = (i / 200 - 0.5) * span;
        const q = un3(p.x + e[0] * ang, p.y + e[1] * ang, p.z + e[2] * ang);
        T.dunesAt(p.w, q[0], q[1], q[2], 1e-6, p.sand);
        lo = Math.min(lo, T.DUNE[0]);
        hi = Math.max(hi, T.DUNE[0]);
        // East against north from the heights themselves (a step a 200th of a draa wave), not the reported slope.
        const dh = (dir) => {
          const st = span / 800;
          const b1 = un3(q[0] + dir[0] * st, q[1] + dir[1] * st, q[2] + dir[2] * st);
          const b0 = un3(q[0] - dir[0] * st, q[1] - dir[1] * st, q[2] - dir[2] * st);
          T.dunesAt(p.w, b1[0], b1[1], b1[2], 1e-6, p.sand);
          const h1 = T.DUNE[0];
          T.dunesAt(p.w, b0[0], b0[1], b0[2], 1e-6, p.sand);
          return Math.abs(h1 - T.DUNE[0]);
        };
        along += dh(e);
        across += dh(nn);
        T.dunesAt(p.w, q[0], q[1], q[2], 1e-6, p.sand);
        if (i % 10 === 0) {
          // The slope against the height's own finite difference, east and north, the sand held.
          const g = [T.DUNE[1], T.DUNE[2], T.DUNE[3]];
          const mag = Math.hypot(...g);
          for (const dir of [e, nn]) {
            const eps = 2e-8;
            const a1 = un3(q[0] + dir[0] * eps, q[1] + dir[1] * eps, q[2] + dir[2] * eps);
            const a0 = un3(q[0] - dir[0] * eps, q[1] - dir[1] * eps, q[2] - dir[2] * eps);
            T.dunesAt(p.w, a1[0], a1[1], a1[2], 1e-6, p.sand);
            const h1 = T.DUNE[0];
            T.dunesAt(p.w, a0[0], a0[1], a0[2], 1e-6, p.sand);
            const fd = (h1 - T.DUNE[0]) / (2 * eps);
            const an = g[0] * dir[0] + g[1] * dir[1] + g[2] * dir[2];
            fdTried += 1;
            if (Math.abs(fd - an) <= 0.03 * mag + 1e-3) fdGood += 1;
          }
        }
      }
      tallest = Math.max(tallest, hi - lo);
      // The draa alone (the dunes on them not yet shown): the steepest slope each way along the transect.
      let up = 0;
      let down = 0;
      for (let i = 0; i <= 400; i += 1) {
        const ang = (i / 400 - 0.5) * span;
        const q = un3(p.x + e[0] * ang, p.y + e[1] * ang, p.z + e[2] * ang);
        T.dunesAt(p.w, q[0], q[1], q[2], 2e-4 * cosLat, p.sand);
        const ge = T.DUNE[1] * e[0] + T.DUNE[2] * e[1] + T.DUNE[3] * e[2];
        up = Math.max(up, ge);
        down = Math.max(down, -ge);
      }
      if (Math.min(up, down) > 0) slip.push(Math.max(up, down) / Math.min(up, down));
      // From orbit nothing; coming down, no step.
      T.dunesAt(p.w, p.x, p.y, p.z, 0.01, p.sand);
      orbitMost = Math.max(orbitMost, Math.abs(T.DUNE[0]));
      let last = 0;
      for (let fp = 2e-3; fp > 1e-6; fp *= 0.95) {
        T.dunesAt(p.w, p.x, p.y, p.z, fp, p.sand);
        worstStep = Math.max(worstStep, Math.abs(T.DUNE[0] - last));
        last = T.DUNE[0];
      }
    }
    slip.sort((a, b) => a - b);
    const slipMid = slip.length > 0 ? slip[Math.floor(slip.length / 2)] : 0;
    if (dunesSeen.length === 0) dunesSeen.push({ share: sandy / Math.max(1, land), tallest, ratio: along / Math.max(1e-9, across), slip: slipMid, step: worstStep, fd: fdGood / Math.max(1, fdTried) });
    if (process.env.TERM_DEBUG) console.log('DUNES', dunesSeen[0], 'strong', strong.length, 'orbit', orbitMost, 'elsewhere', elsewhere);
    claim('DUNES', strong.length >= 12 && tallest >= T.DRAA_TALL * 0.5 && orbitMost === 0, `close in the dunes rose ${tallest.toFixed(3)} (wanted half of DRAA_TALL ${T.DRAA_TALL}) over ${strong.length} strong sand points (wanted 12); from orbit ${orbitMost.toFixed(4)} (wanted 0)`);
    claim('DUNES', worstStep <= (T.DRAA_TALL + T.DUNE_TALL) * DUNE_STEP, `coming down from a footprint of 0.002 to 0.000001 the dunes' worst step was ${worstStep.toFixed(4)} (wanted at most ${DUNE_STEP * 100}% of their height)`);
    claim('SLOPE', fdTried > 100 && fdGood >= fdTried * 0.97, `the dunes' slope matched its finite difference at ${fdGood} of ${fdTried} points (wanted 97%)`);
    claim('TRANSVERSE', along >= across * DUNE_ACROSS, `the dunes' slope east ${along.toFixed(0)} against north ${across.toFixed(0)} (wanted east ${DUNE_ACROSS} times north: crests north to south, across the zonal winds)`);
    claim('TRANSVERSE', slip.length >= 12 && slipMid >= DUNE_SLIP, `the slip face is ${slipMid.toFixed(2)} times the windward slope (median of ${slip.length} transects; wanted ${DUNE_SLIP})`);
  }
  {
    // T4b KINDAIR (coordinator-1206: "Different worlds must read different from below"): each kind's air its own, in the air
    // table and in what terrainDraw draws (globe.ts passing the world's kind on).
    const AIR_TOP = T.AIR_BINS - 1;
    const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
    const dayOf = (kind) => rgb(T.makeAir(palette, inks.world, inks.sun, 0.8, 0.04, kind).sky[AIR_TOP]);
    const gap = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    const lightOf = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const tem = dayOf('temperate');
    const des = dayOf('desert');
    const vol = dayOf('volcanic');
    const ice = dayOf('ice');
    claim('KINDAIR', des[0] > des[2] + 20 && tem[2] > tem[0] + 20, `the desert's day air is (${des}) (wanted warm: red over blue), the temperate world's (${tem}) (wanted blue)`);
    claim('KINDAIR', gap(des, tem) >= KIND_GAP && gap(vol, tem) >= KIND_GAP && gap(vol, des) >= KIND_GAP && lightOf(ice) > lightOf(tem), `the day airs apart: desert ${gap(des, tem)}, volcanic ${gap(vol, tem)} from the temperate, volcanic ${gap(vol, des)} from the desert (wanted ${KIND_GAP} each); ice ${lightOf(ice).toFixed(0)} light against the temperate's ${lightOf(tem).toFixed(0)}`);
    // Drawn: the sky from 1.01 radii by day over a desert world and over the temperate one.
    const W = 160;
    const H = 90;
    const FOV = 0.5;
    const un = (x, y, z) => {
      const n = Math.hypot(x, y, z);
      return [x / n, y / n, z / n];
    };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const spin = 0.9;
    const tilt = 0.2;
    const ex = toPlanet(spin, tilt, 1, 0, 0);
    const ey = toPlanet(spin, tilt, 0, 1, 0);
    const ez = toPlanet(spin, tilt, 0, 0, 1);
    const facing = (p) => ({ lx: p[0] * ex[0] + p[1] * ex[1] + p[2] * ex[2], ly: p[0] * ey[0] + p[1] * ey[1] + p[2] * ey[2], lz: p[0] * ez[0] + p[1] * ez[1] + p[2] * ez[2] });
    /** A level camera at D radii over `up`, the sun `sunUp` up from level toward the camera's right. */
    const levelView = (up, D, sunUp, over = {}) => {
      const f = un(...cross(up, [0, 0, 1]));
      const d = [-up[0], -up[1], -up[2]];
      const r = cross(d, f);
      const s = un(up[0] * sunUp + r[0], up[1] * sunUp + r[1], up[2] * sunUp + r[2]);
      return view({ cx: W / 2, cy: H / 2, r: H / 2, spin, tilt, airHeight: 0.04, fovHalf: FOV, camera: { px: up[0] * D, py: up[1] * D, pz: up[2] * D, rx: r[0], ry: r[1], rz: r[2], dx: d[0], dy: d[1], dz: d[2], fx: f[0], fy: f[1], fz: f[2] }, ...facing(s), ...over });
    };
    const drawn = (w, v, ts = T.makeTerrainState()) => {
      const pix = new Uint32Array(W * H);
      for (let n = 0; n < 60; n += 1) {
        pix.fill(0);
        const s = T.terrainDraw(ts, w, pix, W, H, { ...v, clock: 100 + n });
        if (s.wanted === 0 && s.baked === 0) break;
      }
      pix.fill(0);
      T.terrainDraw(ts, w, pix, W, H, { ...v, clock: 400 });
      return pix;
    };
    const desert = worldsOf(['desert'], 1)[0];
    const skyUp = un(0.3, 0.5, 0.81);
    const warmShare = (w) => {
      const pix = drawn(w, levelView(skyUp, 1.01, 3));
      let n = 0;
      let warm = 0;
      // The top third of the frame: sky.
      for (let i = 0; i < W * Math.floor(H / 3); i += 1) {
        if (pix[i] === 0) continue;
        n += 1;
        const c = rgb(pix[i]);
        if (c[0] > c[2]) warm += 1;
      }
      return { n, share: warm / Math.max(1, n) };
    };
    const dSky = warmShare(desert);
    const tSky = warmShare(temperate);
    claim('KINDAIR', dSky.n > W * 20 && dSky.share >= 0.9 && tSky.n > W * 20 && tSky.share <= 0.1, `from 1.01 radii by day ${(dSky.share * 100).toFixed(1)}% of the desert's ${dSky.n} sky cells are warm (wanted 90%), ${(tSky.share * 100).toFixed(1)}% of the temperate world's ${tSky.n} (wanted 10% at most)`);

    // T4b FOG (SPEC T4 "valley fog"): fogOf's shape, then frames drawn with and without it (the view's fog switch).
    let fogBad = 0;
    let fogStep = 0;
    let fogMost = 0;
    for (const mu of [-0.2, 0, 0.1, 0.3, 0.49]) {
      for (const light of [0, 0.1, 0.5]) {
        if (T.fogOf(-0.001, 1e-5, mu, light) !== 0 || T.fogOf(0.05, 2 * T.FOG_FP, mu, light) !== 0) fogBad += 1;
        let prev = -1;
        for (let deep = 0; deep <= 0.05; deep += 0.001) {
          const f = T.fogOf(deep, 1e-5, mu, light);
          if (f < prev - 1e-12) fogBad += 1;
          prev = f;
          fogMost = Math.max(fogMost, f);
        }
        let last = T.fogOf(0.03, 3 * T.FOG_FP, mu, light);
        for (let fp = 3 * T.FOG_FP; fp > T.FOG_FP / 4; fp *= 0.99) {
          const f = T.fogOf(0.03, fp, mu, light);
          fogStep = Math.max(fogStep, Math.abs(f - last));
          last = f;
        }
      }
    }
    if (T.fogOf(0.05, 1e-5, T.FOG_NOON, 1) !== 0 || T.fogOf(0.05, 1e-5, 0.6, 1) !== 0 || T.fogOf(0.05, 1e-5, 0.1, 0) !== 0 || !(T.fogOf(0.05, 1e-5, 0.1, 0.5) > 0)) fogBad += 1;
    claim('FOG', fogBad === 0 && fogMost <= T.FOG_MOST + 1e-9 && fogMost > 0, `fogOf: ${fogBad} cases wrong (none in raised ground, none from far out, none at noon or in the dark, more in deeper ground), its most ${fogMost.toFixed(3)} (wanted at most FOG_MOST ${T.FOG_MOST})`);
    claim('FOG', fogStep <= FOG_STEP, `fogOf coming down through the footprints changed by at most ${fogStep.toFixed(4)} a step of 1% (wanted ${FOG_STEP}: no pop)`);
    // Frames: low over the temperate world at morning (the sun ~11 degrees up), at noon and at night, over a desert world, and
    // from 1.4 radii (a disc, no camera); each with the fog on and off.
    const differ = (a, b) => {
      let n = 0;
      for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
      return n;
    };
    let morning = 0;
    let ground = 0;
    let noon = 0;
    let night = 0;
    let dry2 = 0;
    for (const up of FOG_SPOTS.map((u) => un(...u))) {
      const on = drawn(temperate, levelView(up, 1.01, 0.2));
      const off = drawn(temperate, levelView(up, 1.01, 0.2, { fog: false }));
      morning += differ(on, off);
      for (let i = Math.floor(H / 2) * W; i < on.length; i += 1) if (off[i] !== 0) ground += 1;
      noon += differ(drawn(temperate, levelView(up, 1.01, 40)), drawn(temperate, levelView(up, 1.01, 40, { fog: false })));
      night += differ(drawn(temperate, levelView(up, 1.01, -3)), drawn(temperate, levelView(up, 1.01, -3, { fog: false })));
      dry2 += differ(drawn(desert, levelView(up, 1.01, 0.2)), drawn(desert, levelView(up, 1.01, 0.2, { fog: false })));
    }
    const discAt = (over) => view({ cx: W / 2, cy: H / 2 + H * 0.3, r: W * 0.6, away: 1.4, airHeight: 0.04, lx: 0.88, ly: -0.38, lz: -0.27, ...over });
    const orbit = differ(drawn(temperate, discAt({})), drawn(temperate, discAt({ fog: false })));
    if (fogSeen.length === 0) fogSeen.push({ morning, ground, noon, night, dry: dry2, orbit });
    if (process.env.TERM_DEBUG) console.log('FOG', fogSeen[0], 'KINDAIR', { des, tem, vol, ice, dSky, tSky });
    claim('FOG', ground > 0 && morning >= ground * FOG_SHARE, `at morning low over the temperate world the fog changed ${morning} of ${ground} ground cells (wanted ${FOG_SHARE * 100}%)`);
    claim('FOG', noon === 0 && night === 0, `the fog changed ${noon} cells at noon and ${night} at night (wanted none: gone by midday, unseen in the dark)`);
    claim('FOG', dry2 === 0 && orbit === 0, `the fog changed ${dry2} cells over a desert world (wanted none: wet worlds only) and ${orbit} from 1.4 radii (wanted none: close in only)`);
  }
  {
    // COASTS (coordinator-1211: sand and water with "straight, square edges and right-angled corners", a cloud with "a square
    // left end"). A shore is found on many lines, from land to sea; a ring round it (a dozen cells across) crosses a smooth shore
    // twice and a ragged one more often; one a twentieth of that, as it is seen from low down, not much more than twice. A lake's shore crossed in
    // tiny steps is soft, never from none to all in one; and no more is a cloud where the climate grid's cover runs out.
    let s = 4242;
    const rnd = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const unit = () => {
      const p = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
      const l = Math.hypot(...p);
      return p.map((c) => c / l);
    };
    const mixed = (p, q, t) => {
      const m = p.map((c, i) => c + (q[i] - c) * t);
      const l = Math.hypot(...m);
      return m.map((c) => c / l);
    };
    for (const kind of ['temperate', 'ocean']) {
      const w = worldsOf([kind], 1)[0];
      const flat = { ...w, hillAmp: 0 };
      const seen = [];
      let slopes = 0;
      let good = 0;
      for (const [ring, fp] of [[0.012, 0.002], [0.0006, 0.0001]]) {
        let crossings = 0;
        let shores = 0;
        for (let k = 0; k < 4000 && shores < 60; k += 1) {
          let land = unit();
          const along = unit();
          let sea = mixed(land, land.map((c, i) => c + along[i] * 0.3), 1);
          if (T.sample(w, ...land, fp, false) < 0 || T.sample(w, ...sea, fp, false) >= 0) continue;
          for (let n = 0; n < 24; n += 1) {
            const mid = mixed(land, sea, 0.5);
            if (T.sample(w, ...mid, fp, false) >= 0) land = mid;
            else sea = mid;
          }
          const a = unit();
          const ax = [a[1] * land[2] - a[2] * land[1], a[2] * land[0] - a[0] * land[2], a[0] * land[1] - a[1] * land[0]];
          const al = Math.hypot(...ax);
          const e = ax.map((c) => c / al);
          const g = [land[1] * e[2] - land[2] * e[1], land[2] * e[0] - land[0] * e[2], land[0] * e[1] - land[1] * e[0]];
          let last = null;
          for (let n = 0; n <= 96; n += 1) {
            const t = (n / 96) * Math.PI * 2;
            const at = mixed(land, land.map((c, i) => c + ring * (Math.cos(t) * e[i] + Math.sin(t) * g[i])), 1);
            const wet = T.sample(w, ...at, fp, false) < 0;
            if (last !== null && wet !== last) crossings += 1;
            last = wet;
          }
          shores += 1;
          // Its slope, a little inland and out to sea, against the real one (a centred difference; the hills off, as SLOPE).
          for (const to of [-0.004, 0.004]) {
            const at = mixed(land, land.map((c, i) => c + to * e[i]), 1);
            T.sample(flat, ...at, fp, true);
            const said = [T.OUT[1], T.OUT[2], T.OUT[3]];
            const size = Math.hypot(...said);
            if (size < 1e-3) continue;
            const d = 2e-6;
            const beside = (m) => T.sample(flat, ...mixed(at, at.map((c, i) => c + (m * d * said[i]) / size), 1), fp, false);
            slopes += 1;
            if (Math.abs((beside(1) - beside(-1)) / (2 * d) / size - 1) <= 0.1) good += 1;
          }
        }
        seen.push(crossings / Math.max(1, shores));
        const times = crossings / Math.max(1, shores);
        const far = ring > 0.005;
        claim('COASTS', shores >= 40 && (far ? times >= COAST_CROSSINGS : times <= COAST_CLEAN), `${kind}: a ring ${ring} across crosses the shore ${times.toFixed(2)} times, over ${shores} shores (wanted ${far ? `${COAST_CROSSINGS} at least: 2 is a smooth one` : `${COAST_CLEAN} at most: a beach, not confetti`})`);
      }
      claim('COASTS', slopes >= 160 && good >= slopes * 0.6, `${kind}: the shore's slope is the real one at ${good} of ${slopes} points (wanted 60%)`);
      if (process.env.TERM_DEBUG) console.log('COASTS', kind, seen, good, slopes);
      // The lakes.
      const net = T.makeRivers(w);
      T.bakeRiversSome(net, Infinity);
      const lakes = [];
      for (let c = 0; c < net.cells; c += 1) if (net.lake[c] === 1) lakes.push(c);
      const out = T.makeRiverOut();
      let soft = 0;
      let cut = 0;
      for (let k = 0; k < 400 && lakes.length > 0; k += 1) {
        const c = lakes[Math.floor(rnd() * lakes.length)];
        const p = [net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]];
        const to = unit();
        let last = -1;
        for (let i = 0; i < 2000; i += 1) {
          const q = mixed(p, p.map((v, j) => v + to[j] * i * 2e-5), 1);
          T.riverAt(net, q[0], q[1], q[2], 2e-3, out);
          if (last >= 0 && (last > 0.5) !== (out.lake > 0.5)) {
            if (Math.abs(out.lake - last) > 0.2) cut += 1;
            else soft += 1;
          }
          last = out.lake;
        }
      }
      claim('COASTS', soft >= 10 && cut === 0, `${kind}: ${cut} of ${soft + cut} lake shores cut off in one step (wanted none)`);
    }
    // The clouds: one column in eight of a climate grid with any cloud in it, and between them bare sky.
    const rows = 24;
    const cols = 48;
    const g = { cloud: new Float32Array(rows * cols), storm: new Float32Array(rows * cols), rows, cols, sunAt: 0 };
    for (let k = 0; k < rows * cols; k += 1) g.cloud[k] = (k % cols) % 8 === 0 ? 0.9 : 0;
    const detail = T.detailOf(temperate);
    let sides = 0;
    let cutOff = 0;
    for (let k = 0; k < 400; k += 1) {
      const p = unit();
      const to = unit();
      let last = null;
      for (let i = 0; i < 1500; i += 1) {
        const q = mixed(p, p.map((v, j) => v + to[j] * i * 2e-4), 1);
        if (Math.abs(q[1]) > 0.9) break; // (by the poles a step is a long way round)
        const d = T.cloudAt(g, detail, q[0], q[1], q[2], 0, 0);
        if (last !== null && d > 0 !== last > 0) {
          sides += 1;
          if (Math.abs(d - last) > 0.5) cutOff += 1;
        }
        last = d;
      }
    }
    claim('COASTS', sides >= 60 && cutOff === 0, `${cutOff} of ${sides} sides of a cloud cut off in one step (wanted none)`);
    if (process.env.TERM_DEBUG) console.log('COASTS clouds', sides, cutOff);
  }
  {
    // RIVERS (T5, SPEC "Rivers": rivers.ts drawn through the tiles): a temperate world's tiles near its greatest river,
    // baked with its rivers and without (riversOff): water (shallow sea's biome) comes onto land only with them, lakes
    // lie flat at their one level, valleys are carved (never raised), the rivers freeze on an ice world, an airless world
    // has none; and coming in by slices (the live way) ends with every tile the same as rivers baked at once.
    const tileAt = (ts, w, x, y, z, level) => {
      const v = view({ cx: 40, cy: 40, r: 30, spin: 0, tilt: 0, lx: 0, ly: 0, lz: 1 });
      const pix = new Uint32Array(80 * 80);
      T.terrainDraw(ts, w, pix, 80, 80, v); // makes the world's tiles in this state
      const wt = ts.seen.get(w.key).tiles;
      T.faceOf(x, y, z);
      const face = T.FA[0];
      const a = T.FA[1];
      const b = T.FA[2];
      let t = null;
      for (let n = 0; n < 200; n += 1) {
        t = T.finest(wt, face, a, b, level, 1);
        if (t.level >= level) break;
        T.bakeSome(wt, 0, 1e9, () => 0, 1);
      }
      return t;
    };
    const w = temperate;
    const net = T.makeRivers(w);
    T.bakeRiversSome(net, Infinity);
    // The land cell with the most flow, and the land cells on lakes.
    let best = -1;
    for (let c = 0; c < net.cells; c += 1) if (net.height[c] >= 0 && (best < 0 || net.flow[c] > net.flow[best])) best = c;
    const spots = [[net.P[best * 3], net.P[best * 3 + 1], net.P[best * 3 + 2]]];
    for (let c = 0; c < net.cells && spots.length < 9; c += 37) if (net.lake[c] === 1) spots.push([net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]]);
    const LEVEL = 9;
    const wetTs = T.makeTerrainState();
    const dryTs = Object.assign(T.makeTerrainState(), { riversOff: true });
    let waterOnLand = 0;
    let waterDry = 0;
    let raised = 0;
    let carved = 0;
    let lakeSamples = 0;
    let lakeOff = 0;
    // Green banks (river nearness): dry biomes greened only in a valley (lower than without the rivers).
    const BANKS_T = new Set([T.BIOME.HOT_DESERT, T.BIOME.COLD_DESERT, T.BIOME.DUNES, T.BIOME.SALT, T.BIOME.SAVANNA]);
    let greened = 0;
    let greenOff = 0;
    const banks = (wet, dry) => {
      for (let k = 0; k < wet.biome.length; k += 1) {
        if (!BANKS_T.has(dry.biome[k]) || (wet.biome[k] !== T.BIOME.GRASS && wet.biome[k] !== T.BIOME.FOREST)) continue;
        greened += 1;
        if (!(wet.height[k] < dry.height[k])) greenOff += 1;
      }
    };
    for (const [x, y, z] of spots) {
      const wet = tileAt(wetTs, w, x, y, z, LEVEL);
      const dry = tileAt(dryTs, w, x, y, z, LEVEL);
      banks(wet, dry);
      for (let k = 0; k < wet.height.length; k += 1) {
        const land = !T.isSea(dry.biome[k]);
        if (land && T.isSea(wet.biome[k])) waterOnLand += 1;
        if (land && T.isSea(dry.biome[k])) waterDry += 1;
        if (land && !T.isSea(wet.biome[k])) {
          if (wet.height[k] > dry.height[k] + 1e-6) raised += 1;
          if (wet.height[k] < dry.height[k] - 1e-6) carved += 1;
        }
      }
      // A lake's samples: all at one level (the flood's), the same as riverAt says.
      const o = T.makeRiverOut();
      for (let sj = 0; sj < T.TILE; sj += 1) {
        for (let si = 0; si < T.TILE; si += 1) {
          const k = sj * T.TILE + si;
          if (!T.isSea(wet.biome[k]) || T.isSea(dry.biome[k])) continue;
          const P = new Float64Array(3);
          const pa0 = wet.a0 + (si / (T.TILE - 1)) * wet.side;
          const pb0 = wet.b0 + (sj / (T.TILE - 1)) * wet.side;
          T.facePoint(wet.face, pa0, pb0, P);
          T.riverAt(wetTs.seen.get(w.key).tiles.rivers, P[0], P[1], P[2], T.footprintAt(LEVEL, pa0, pb0), o);
          if (o.lake > 0.5 && dry.height[k] - o.carve < o.level) {
            lakeSamples += 1;
            if (Math.abs(wet.height[k] - o.level) > 1e-6) lakeOff += 1;
          }
        }
      }
    }
    // Frozen on an ice world; none on an airless one.
    const iceW = worldsOf(['ice'], 1)[0];
    const airW = worldsOf(['airless'], 1)[0];
    const desW = worldsOf(['desert'], 1)[0];
    let iceOpen = 0;
    let iceFrozen = 0;
    let airWater = 0;
    for (const [ww, out] of [[iceW, 'ice'], [airW, 'air'], [desW, 'desert']]) {
      const n2 = T.makeRivers(ww);
      T.bakeRiversSome(n2, Infinity);
      // The land cell with the most flow where a river is drawn (the greatest often ends at the coast, already sea); an
      // airless world has no rivers, so its greatest-flow land cell.
      let c2 = -1;
      let c3 = -1;
      const o2 = T.makeRiverOut();
      for (let c = 0; c < n2.cells; c += 1) {
        if (n2.height[c] < 0) continue;
        if (c3 < 0 || n2.flow[c] > n2.flow[c3]) c3 = c;
        if (c2 >= 0 && n2.flow[c] <= n2.flow[c2]) continue;
        T.riverAt(n2, n2.P[c * 3], n2.P[c * 3 + 1], n2.P[c * 3 + 2], T.footprintAt(LEVEL, 0, 0), o2);
        if (o2.river > 0.5) c2 = c;
      }
      if (c2 < 0) c2 = c3;
      if (c2 < 0) continue;
      const ts2 = T.makeTerrainState();
      const ts3 = Object.assign(T.makeTerrainState(), { riversOff: true });
      const t2 = tileAt(ts2, ww, n2.P[c2 * 3], n2.P[c2 * 3 + 1], n2.P[c2 * 3 + 2], LEVEL);
      const t3 = tileAt(ts3, ww, n2.P[c2 * 3], n2.P[c2 * 3 + 1], n2.P[c2 * 3 + 2], LEVEL);
      if (out === 'desert') {
        banks(t2, t3);
        continue;
      }
      for (let k = 0; k < t2.biome.length; k += 1) {
        if (T.isSea(t3.biome[k]) || !T.isSea(t2.biome[k])) continue;
        if (out === 'air') airWater += 1;
        else if (t2.biome[k] === T.BIOME.SEA_ICE) iceFrozen += 1;
        else iceOpen += 1;
      }
    }
    // Sliced (the live way: the rivers in slices of the frame's budget, then every tile baked dry baked again) against at once.
    const sv = view({ cx: 48, cy: 27, r: 40, spin: 0.7, tilt: 0.2, lx: 0.5, ly: -0.3, lz: 0.8 });
    const atOnceTs = T.makeTerrainState();
    const slicedTs = T.slicedState();
    const pa = new Uint32Array(96 * 54);
    const pb = new Uint32Array(96 * 54);
    let frames = 0;
    let settledA = false;
    let settledB = false;
    let sawDry = false;
    for (let n = 0; n < 3000 && !(settledA && settledB); n += 1) {
      pa.fill(0);
      pb.fill(0);
      const sa = T.terrainDraw(atOnceTs, w, pa, 96, 54, { ...sv, clock: 50, bakeMs: 1.5 });
      const sb = T.terrainDraw(slicedTs, w, pb, 96, 54, { ...sv, clock: 50, bakeMs: 1.5 });
      if (!slicedTs.seen.get(w.key).tiles.rivers.baked) sawDry = true;
      settledA = sa.wanted === 0 && sa.baked === 0;
      settledB = sb.wanted === 0 && sb.baked === 0;
      frames = n;
    }
    let differ = 0;
    for (let i = 0; i < pa.length; i += 1) if (pa[i] !== pb[i]) differ += 1;
    if (riversSeen.length === 0) riversSeen.push({ waterOnLand, carved, lakeSamples, iceFrozen, frames, greened, maxFlow: net.maxFlow });
    if (process.env.TERM_DEBUG) console.log('RIVERS', riversSeen[0], { greenOff, waterDry, raised, lakeOff, iceOpen, airWater, differ, sawDry, settledB });
    claim('RIVERS', waterOnLand >= RIVER_WATER && waterDry === 0, `near the greatest river and on lakes ${waterOnLand} land samples are water with the rivers, ${waterDry} without (wanted at least ${RIVER_WATER}, and 0)`);
    claim('RIVERS', carved > 0 && raised === 0, `the valleys: ${carved} land samples carved, ${raised} raised (wanted some, and none)`);
    claim('RIVERS', lakeSamples > 0 && lakeOff === 0, `${lakeOff} of ${lakeSamples} lake samples off the lake's one level (wanted none: a lake lies flat)`);
    claim('RIVERS', iceFrozen > 0 && iceOpen === 0 && airWater === 0, `an ice world's rivers ${iceFrozen} frozen, ${iceOpen} open; an airless world's ${airWater} (wanted all frozen, none)`);
    claim('RIVERS', greened > 0 && greenOff === 0, `green banks: ${greened} dry samples greened by a river, ${greenOff} of them outside a valley (wanted some, and none)`);
    claim('RIVERS', sawDry && settledB && differ === 0, `coming in by slices the frame ${settledB ? 'settled' : 'never settled'} after ${frames} frames with ${differ} cells unlike rivers baked at once (wanted the same, and dry first: ${sawDry})`);
  }
  {
    // STREAMS (T7, subrivers.ts drawn through tiles.ts): close in, a temperate world's small streams. A tile gathers its
    // streams once; every sample of it must come out as the stream's own reading at that one point says: water where it is in
    // one (frozen in the cold), the ground lowered by the deeper of its valley and the river's (never both, never raised),
    // and nothing on a face too steep to hold one. And tiles that share an edge agree along it.
    const LEVEL = 12;
    const wetTs = T.makeTerrainState();
    const dryTs = Object.assign(T.makeTerrainState(), { riversOff: true });
    const tileAt = (ts, w, x, y, z) => {
      T.terrainDraw(ts, w, new Uint32Array(80 * 80), 80, 80, view({ cx: 40, cy: 40, r: 30, spin: 0, tilt: 0, lx: 0, ly: 0, lz: 1 }));
      const wt = ts.seen.get(w.key).tiles;
      T.faceOf(x, y, z);
      const [face, a, b] = T.FA;
      let t = null;
      for (let n = 0; n < 200; n += 1) {
        t = T.finest(wt, face, a, b, LEVEL, 1);
        if (t.level >= LEVEL) break;
        T.bakeSome(wt, 0, 1e9, () => 0, 1);
      }
      return t;
    };
    const pts = T.fibonacci(40000);
    const so = T.makeSubOut();
    const ro = T.makeRiverOut();
    const P = new Float64Array(3);
    const got = { water: 0, missing: 0, stray: 0, lowered: 0, off: 0, both: 0, steep: 0, steepWet: 0, open: 0, frozen: 0, edges: 0, edgeOff: 0 };
    for (const w of [temperate, worldsOf(['ice'], 1)[0]]) {
      const net = T.makeRivers(w);
      T.bakeRiversSome(net, Infinity);
      let spots = 0;
      for (let n = 0; n < 40000 && spots < STREAM_TILES; n += 1) {
        const [x, y, z] = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
        T.subriverAt(net, x, y, z, 3e-5, so);
        if (so.river < 0.9) continue;
        spots += 1;
        const wet = tileAt(wetTs, w, x, y, z);
        const dry = tileAt(dryTs, w, x, y, z);
        for (let k = 0; k < T.TILE * T.TILE; k += 1) {
          if (T.isSea(dry.biome[k])) continue;
          const a = wet.a0 + ((k % T.TILE) / (T.TILE - 1)) * wet.side;
          const b = wet.b0 + (Math.floor(k / T.TILE) / (T.TILE - 1)) * wet.side;
          T.facePoint(wet.face, a, b, P);
          const fp = T.footprintAt(LEVEL, a, b);
          T.riverAt(net, P[0], P[1], P[2], fp, ro);
          if (ro.river > 0 || ro.lake > 0) continue;
          T.subriverAt(net, P[0], P[1], P[2], fp, so);
          const slope = Math.hypot(dry.slope[k * 3], dry.slope[k * 3 + 1], dry.slope[k * 3 + 2]);
          const water = T.isSea(wet.biome[k]);
          if (slope > 80) {
            if (so.river > 0.97) got.steep += 1;
            if (water) got.steepWet += 1;
            continue;
          }
          if (so.river > 0.97) {
            got.water += 1;
            if (!water) got.missing += 1;
            else if (w !== temperate && wet.biome[k] === T.BIOME.SEA_ICE) got.frozen += 1;
            else if (w !== temperate) got.open += 1;
          } else if (so.river === 0 && water) got.stray += 1;
          const deep = Math.max(so.carve, ro.carve);
          if (so.carve > ro.carve + 1e-6) got.lowered += 1;
          if (so.carve > 1e-5 && ro.carve > 1e-5) got.both += 1;
          if (Math.abs(dry.height[k] - deep - wet.height[k]) > 2e-6) got.off += 1;
        }
        // Its neighbour to the right, along the edge the two share.
        T.facePoint(wet.face, wet.a0 + wet.side * 1.5, wet.b0 + wet.side / 2, P);
        const next = tileAt(wetTs, w, P[0], P[1], P[2]);
        if (next.face !== wet.face || next.level !== wet.level) continue;
        for (let sj = 0; sj < T.TILE; sj += 1) {
          got.edges += 1;
          if (wet.height[sj * T.TILE + T.TILE - 1] !== next.height[sj * T.TILE] || wet.biome[sj * T.TILE + T.TILE - 1] !== next.biome[sj * T.TILE]) got.edgeOff += 1;
        }
      }
    }
    if (streamsSeen.length === 0) streamsSeen.push(got);
    if (process.env.TERM_DEBUG) console.log('STREAMS', got);
    claim('STREAMS', got.water >= STREAM_WATER && got.missing === 0, `${got.missing} of ${got.water} samples in a small stream are dry (wanted at least ${STREAM_WATER}, and none dry)`);
    claim('STREAMS', got.stray === 0, `${got.stray} samples off every stream are water`);
    claim('STREAMS', got.lowered > 0 && got.both > 0 && got.off === 0, `${got.lowered} samples lowered by a stream's valley, ${got.both} in a river's too, ${got.off} not by the deeper of the two (wanted some, some and none)`);
    claim('STREAMS', got.steep > 0 && got.steepWet === 0, `${got.steepWet} samples on too steep a face are water, of ${got.steep} a stream crosses (wanted none, of some)`);
    claim('STREAMS', got.frozen > 0 && got.open === 0, `an ice world's streams: ${got.frozen} frozen, ${got.open} open (wanted all frozen)`);
    claim('STREAMS', got.edges > 0 && got.edgeOff === 0, `${got.edgeOff} of ${got.edges} samples two tiles share differ`);
  }
  {
    // COASTMATCH (T5, SPEC T5: "a coast in TERRAIN matches the same coast seen from orbit"): a terrain camera at 1.01 and
    // 1.003 over a coast of the temperate world, the ground standing up (raycast.ts through globe.ts). A coast lies at the
    // sea's level, where the ground has no height: so the sea must lie flat where planet.ts has it (every sample whose
    // ground point planet.ts calls clearly sea has no height), and ground with no height must be met where the smooth
    // sphere's ray meets it (within COAST_FP footprints), as from orbit. Hills hiding the sea behind them are counted.
    const W = 360;
    const H = 203;
    const FOV = 0.5;
    const spin = 0.9;
    const tilt = 0.2;
    const pixels = new Uint32Array(W * H);
    const pts = T.fibonacci(3000);
    let coast = -1;
    for (let n = 0; n < 3000 && coast < 0; n += 1) {
      const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      const h = T.sample(temperate, ...p, 0.005, false);
      // A coast with high ground near: land a little north (ahead of the camera), sea at the camera.
      if (h >= 0) continue;
      for (const d of [0.005, 0.01, 0.02, 0.03]) {
        const q = [p[0], p[1] + d, p[2]];
        const ql = Math.hypot(...q);
        if (T.sample(temperate, q[0] / ql, q[1] / ql, q[2] / ql, 0.005, false) > 0.15) coast = n;
      }
    }
    let flat = 0;
    let sea = 0;
    let same = 0;
    let level = 0;
    let hidden = 0;
    let raised = 0;
    let hits = 0;
    for (const away of [1.01, 1.003]) {
      const ts = T.makeTerrainState();
      const cam = T.makeCamera(pts[coast * 3], pts[coast * 3 + 1], pts[coast * 3 + 2], 0, 1, 0, away, 0.00005);
      for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
      const b = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
      const v = view({ cx: W / 2, cy: H / 2, r: H / 2, spin, tilt, airHeight: 0.04, fovHalf: FOV, camera: b, lx: -0.3, ly: -0.6, lz: -0.74 });
      for (let n = 0; n < 60; n += 1) {
        pixels.fill(0);
        const s = T.terrainDraw(ts, temperate, pixels, W, H, { ...v, clock: 100 + n });
        if (s.wanted === 0 && s.baked === 0) break;
      }
      const L = T.rayLast();
      if (L === null) continue;
      const { grid, cam: C, k, us, vs } = L;
      const pitch = Math.abs(us[1] - us[0]);
      for (let r = 0; r < grid.rows; r += 1) {
        for (let c = 0; c < grid.cols; c += 1) {
          const i = r * grid.cols + c;
          if (grid.hit[i] !== 1) continue;
          hits += 1;
          if (grid.lift[i] > 0) raised += 1;
          const g = toPlanet(spin, tilt, grid.gx[i], grid.gy[i], grid.gz[i]);
          if (T.sample(temperate, ...g, 0.002, false) < -0.02) {
            sea += 1;
            if (grid.lift[i] <= 1e-9) flat += 1;
          }
          // The smooth sphere's ray for this sample (camRay's arithmetic).
          let dx = C[9] + (us[c] * C[3] + vs[r] * C[6]) * k;
          let dy = C[10] + (us[c] * C[4] + vs[r] * C[7]) * k;
          let dz = C[11] + (us[c] * C[5] + vs[r] * C[8]) * k;
          const dn = Math.hypot(dx, dy, dz);
          dx /= dn;
          dy /= dn;
          dz /= dn;
          const bb = C[0] * dx + C[1] * dy + C[2] * dz;
          const disc = bb * bb - (C[0] * C[0] + C[1] * C[1] + C[2] * C[2] - 1);
          const t = disc >= 0 ? -bb - Math.sqrt(disc) : -1;
          if (t <= 0) continue;
          const sx = C[0] + t * dx;
          const sy = C[1] + t * dy;
          const sz = C[2] + t * dz;
          const sg = toPlanet(spin, tilt, sx, sy, sz);
          if (grid.lift[i] <= 1e-9) {
            level += 1;
            const apart = Math.acos(Math.min(1, sx * grid.gx[i] + sy * grid.gy[i] + sz * grid.gz[i]));
            if (apart <= COAST_FP * k * pitch * t) same += 1;
          } else if (T.sample(temperate, ...sg, 0.002, false) < -0.02) hidden += 1;
        }
      }
    }
    coastSeen.push({ flat: flat / Math.max(1, sea), sea, same: same / Math.max(1, level), level, hidden, raised: raised / Math.max(1, hits) });
    if (process.env.TERM_DEBUG) console.log('COASTMATCH', JSON.stringify(coastSeen.at(-1)), 'coast point', coast);
    claim(
      'COASTMATCH',
      coast >= 0 && sea >= 200 && level >= 200 && flat / sea >= COAST_SHARE && same / level >= COAST_SHARE && raised / hits >= 0.05,
      `coast ${coast}: sea flat ${flat}/${sea}, level ground where the sphere meets it ${same}/${level}, raised ${(raised / Math.max(1, hits) * 100).toFixed(1)}%`,
    );
  }
  {
    // CLIFF and STARLIT (T7 LOOK): close in under the world's highest range (its ground is snow from above), the steep
    // faces are bare rock (here its ink made pure red, so it can be counted), and by night the slopes open to the stars
    // are lighter than the ground that is not, where from higher up (no raycast) the night ground is one flat tone.
    const W = 240;
    const H = 135;
    const FOV = 0.5;
    const pts = T.fibonacci(20000);
    let top = -1;
    let at = 0;
    for (let n = 0; n < 20000; n += 1) {
      const h = T.sample(temperate, pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2], 0.005, false);
      if (h > top) {
        top = h;
        at = n;
      }
    }
    const g = [pts[at * 3], pts[at * 3 + 1], pts[at * 3 + 2]];
    const drawn = (away, sun, cloud = null, over = g, manmade = false) => {
      const g = over;
      const back = 2 * (away - 1);
      const n = [-g[0] * g[1], 1 - g[1] * g[1], -g[2] * g[1]];
      const weather = cloud === null ? null : { cloud: new Float32Array(16 * 32).fill(cloud), storm: new Float32Array(16 * 32), rows: 16, cols: 32, sunAt: 0 };
      const nl = Math.hypot(...n);
      const q = g.map((v, i) => v - (n[i] / nl) * back);
      const ql = Math.hypot(...q);
      const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, 0, 1, 0, away, 0.00005);
      for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
      const b = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
      // The sun straight over the camera (1) or straight under its feet (-1): a planet-frame direction in the facing frame.
      const M = T.globeFrame(0.9, 0.2);
      const l = [0, 1, 2].map((c) => (M[c] * q[0] + M[3 + c] * q[1] + M[6 + c] * q[2]) * (sun / ql));
      const v = view({ cx: W / 2, cy: H / 2, r: H / 2, spin: 0.9, tilt: 0.2, airHeight: 0.04, fovHalf: FOV, camera: b, lx: l[0], ly: l[1], lz: l[2], manmade, weather });
      const ts = T.makeTerrainState();
      const pixels = new Uint32Array(W * H);
      for (let k = 0; k < 60; k += 1) {
        pixels.fill(0);
        const s = T.terrainDraw(ts, temperate, pixels, W, H, { ...v, palette: { ...v.palette, 'sepia-ink': 0xff0000ff }, clock: 100 + k });
        if (s.wanted === 0 && s.baked === 0) break;
      }
      return pixels;
    };
    const day = drawn(1.005, 1);
    let red = 0;
    for (const c of day) if ((c & 255) > ((c >>> 8) & 255) + 50 && (c & 255) > ((c >>> 16) & 255) + 50) red += 1;
    const rock = red / day.length;
    // The lower half of the night's picture (all ground): how much of it is a clear step lighter or darker than the cell
    // beside it (the starlight's dither; one flat tone, hazed a block at a time, has next to none).
    const starlit = (away) => {
      const px = drawn(away, -1);
      const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
      let steps = 0;
      for (let i = W * (H >> 1); i < W * H - 1; i += 1) if (Math.abs(light(px[i]) - light(px[i + 1])) > 20) steps += 1;
      return steps / (W * H * 0.5);
    };
    const near = starlit(1.005);
    cliffSeen.push({ rock, near });
    if (process.env.TERM_DEBUG) console.log('CLIFF', JSON.stringify(cliffSeen.at(-1)));
    claim('CLIFF', rock >= CLIFF_LEAST, `${(rock * 100).toFixed(1)}% of the view at 1.005 is bare rock (wanted ${CLIFF_LEAST * 100}%)`);
    // DECK (T7 CLOUDS): under the cloud deck a cloudy weather covers part of the sky overhead, and only the sky: the ground
    // is the same to the cell as under a clear one. Above the deck no cloud hangs in the sky, and coming down it grows in.
    const overhead = (away) => {
      const clear = drawn(away, 1, 0);
      const under = drawn(away, 1, 0.75);
      let sky = 0;
      let land = 0;
      for (let i = 0; i < W * 30; i += 1) if (clear[i] !== under[i]) sky += 1;
      for (let i = W * (H - 40); i < W * H; i += 1) if (clear[i] !== under[i]) land += 1;
      return { sky: sky / (W * 30), land };
    };
    const decks = [1.024, 1.0185, 1.016].map(overhead);
    if (process.env.TERM_DEBUG) console.log('DECK', JSON.stringify(decks));
    claim('DECK', decks[0].sky === 0 && decks[1].sky > 0 && decks[1].sky < decks[2].sky * 0.8 && decks[2].sky >= DECK_LEAST && decks[2].land === 0, `of the sky 1.024 ${(decks[0].sky * 100).toFixed(1)}%, 1.0185 ${(decks[1].sky * 100).toFixed(1)}%, 1.016 ${(decks[2].sky * 100).toFixed(1)}% is cloud (wanted none, some, ${DECK_LEAST * 100}%); ${decks[2].land} cells of ground changed`);
    // WISPS (T7): far off the clouds overhead are broken into wisps and gaps, never one smooth line hung over the horizon:
    // how much edge the cloud has for its size, in squares four cells across (so the dither of an edge does not count).
    const wisps = { cloud: 0, edge: 0 };
    for (const o of [[1, 0.2, 0.3], [-0.4, 0.5, 0.8], [-0.7, -0.3, -0.6], [0.3, -0.4, 0.9]]) {
      const l = Math.hypot(...o);
      const over = o.map((c) => c / l);
      const clear = drawn(1.015, 1, 0, over);
      const under = drawn(1.015, 1, 0.5, over);
      const thick = (bx, by) => {
        let n = 0;
        for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) if (clear[(by * 4 + y) * W + bx * 4 + x] !== under[(by * 4 + y) * W + bx * 4 + x]) n += 1;
        return n > 8;
      };
      for (let by = 1; by < 16; by += 1) {
        for (let bx = 1; bx < W / 4; bx += 1) {
          const c = thick(bx, by);
          if (c) wisps.cloud += 1;
          if (c !== thick(bx - 1, by)) wisps.edge += 1;
          if (c !== thick(bx, by - 1)) wisps.edge += 1;
        }
      }
    }
    if (process.env.TERM_DEBUG) console.log('WISPS', JSON.stringify(wisps));
    claim('WISPS', wisps.cloud > 300 && wisps.edge >= wisps.cloud * WISPS_LEAST, `${wisps.edge} squares of edge to ${wisps.cloud} of far cloud (wanted ${WISPS_LEAST} of it)`);
    // CRISP (T7): rock and snow under about 1.0075 radii are drawn a cell at a time. Dithered ground is a checkerboard (a cell
    // unlike the one each side of it, and like the next): close in there is next to none, higher up there is as there was. And
    // loose stones lie about: single cells of rock (its ink red here) redder than all four beside them.
    const grid = (away) => {
      const px = drawn(away, 1);
      const redder = (c, o) => (c & 255) - ((c >>> 16) & 255) > (o & 255) - ((o >>> 16) & 255) + 20;
      let checks = 0;
      let stones = 0;
      let cells = 0;
      for (let y = H >> 2; y < H - 1; y += 1) {
        for (let x = 2; x < W - 2; x += 1) {
          const i = y * W + x;
          const c = px[i];
          cells += 1;
          if (px[i - 1] !== c && px[i + 1] === px[i - 1] && px[i - 2] === c && px[i + 2] === c) checks += 1;
          if (redder(c, px[i - 1]) && redder(c, px[i + 1]) && redder(c, px[i - W]) && redder(c, px[i + W])) stones += 1;
        }
      }
      return { checks: checks / cells, stones };
    };
    const crisp = [1.012, 1.005, 1.003].map(grid);
    if (process.env.TERM_DEBUG) console.log('CRISP', JSON.stringify(crisp));
    claim('CRISP', crisp[0].checks >= 0.08 && crisp[1].checks <= 0.04 && crisp[2].checks <= 0.04, `a checkerboard over ${crisp.map((c) => (c.checks * 100).toFixed(1)).join('%, ')}% of the view at 1.012, 1.005, 1.003 (wanted 8% or more, then 4% or less)`);
    claim('CRISP', crisp[1].stones + crisp[2].stones >= STONES_LEAST, `${crisp[1].stones + crisp[2].stones} loose stones at 1.005 and 1.003 (wanted ${STONES_LEAST})`);
    // TOWNS (T6): MAN-MADE's lights. From far a town is one square of ground, TOWN of the squares; close in it opens into
    // small lights, and a square that is lit keeps a light in it at the next size down (a light never goes out coming down).
    const town = { far: 0, towns: 0, squares: 0, lost: 0, lit: 0, asked: 0, cells: 0, run: 0 };
    for (let n = 0; n < 20000; n += 1) {
      const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      if (T.townLight(...p, 1e-3) === 0) continue;
      town.far += 1;
      if (town.towns >= 24 || Math.abs(p[1]) > 0.9) continue;
      town.towns += 1;
      const el = Math.hypot(p[0], p[1]);
      const t1 = [-p[1] / el, p[0] / el, 0];
      const t2 = [p[1] * t1[2] - p[2] * t1[1], p[2] * t1[0] - p[0] * t1[2], p[0] * t1[1] - p[1] * t1[0]];
      for (let k = 1; k <= 4; k += 1) {
        const size = 1 / (900 * (1 << k));
        const squares = new Map();
        for (let y = -48; y < 48; y += 1) {
          for (let x = -48; x < 48; x += 1) {
            const q = p.map((v, c) => v + ((t1[c] * x + t2[c] * y) * size) / 16);
            const ql = Math.hypot(...q);
            const z = q.map((v) => v / ql);
            const now = T.townLight(...z, (size * 0.99) / 1.5);
            const next = T.townLight(...z, (size * 0.99) / 3);
            T.faceOf(...z);
            const key = `${T.FA[0]}:${Math.floor(((T.FA[1] + 1) * 900) * (1 << k))}:${Math.floor(((T.FA[2] + 1) * 900) * (1 << k))}`;
            const s = squares.get(key) ?? { n: 0, now: 0, next: 0 };
            s.n += 1;
            s.now += now > 0 ? 1 : 0;
            s.next += next > 0 ? 1 : 0;
            squares.set(key, s);
            town.asked += 1;
            town.lit += next > 0 ? 1 : 0;
          }
        }
        for (const s of squares.values()) {
          if (s.n < 150 || s.now < s.n) continue;
          town.squares += 1;
          if (s.next === 0) town.lost += 1;
        }
      }
    }
    // And drawn, by night over low land near the sea, with MAN-MADE on and off: lights, and none a wide slab.
    for (let n = 0, seen = 0; n < 20000 && seen < 6; n += 97) {
      const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      const h = T.sample(temperate, ...p, 0.005, false);
      if (h < 0.01 || h > 0.04 || Math.abs(p[1]) > 0.5) continue;
      seen += 1;
      const dark = drawn(1.006, -1, null, p);
      const lit = drawn(1.006, -1, null, p, true);
      for (let y = 0; y + 3 < H; y += 1) {
        let run = 0;
        for (let x = 0; x < W; x += 1) {
          let tall = 0;
          while (tall < 3 && dark[(y + tall) * W + x] !== lit[(y + tall) * W + x]) tall += 1;
          if (tall > 0) town.cells += 1;
          run = tall === 3 ? run + 1 : 0;
          town.run = Math.max(town.run, run);
        }
      }
    }
    if (process.env.TERM_DEBUG) console.log('TOWNS', JSON.stringify(town));
    claim('TOWNS', town.far > 20000 * 0.05 && town.far < 20000 * 0.09, `${((town.far / 20000) * 100).toFixed(1)}% of the ground is a town from far (wanted 5 to 9%)`);
    claim('TOWNS', town.squares >= 100 && town.lost === 0, `${town.lost} of ${town.squares} lit squares go dark at the next size down`);
    claim('TOWNS', town.lit > town.asked * 0.03 && town.lit < town.asked * 0.3, `${((town.lit / town.asked) * 100).toFixed(1)}% of a town's ground is lit close in (wanted 3 to 30%)`);
    claim('TOWNS', town.cells >= TOWN_CELLS && town.run <= TOWN_RUN, `${town.cells} cells of light by night at 1.006 (wanted ${TOWN_CELLS}), the widest slab three rows tall ${town.run} cells (at most ${TOWN_RUN})`);
    claim('STARLIT', near >= STARLIT_LEAST, `${(near * 100).toFixed(1)}% of the night ground at 1.005 stands out by starlight (wanted ${STARLIT_LEAST * 100}%)`);
  }
  {
    // LODSEAM (T5, heights.ts): coming down, the height raycast.ts stands on slides from one tile level to the next with no
    // step. Land points, the footprint from 0.01 down to 1e-6 a 3% step at a time, every tile baked: the worst step at each
    // point against the biggest difference between two neighbouring levels there (what a level would jump by unmorphed).
    const wt = T.makeWorldTiles(temperate, true);
    const bake = () => {
      for (let n = 0; n < 40 && wt.wanted.length > 0; n += 1) T.bakeSome(wt, 0, 1e9, () => 0, 1);
    };
    const read = (x, y, z, fp) => {
      let h = T.heightAt(wt, x, y, z, fp, 1, 1e6);
      for (let n = 0; n < 20 && wt.wanted.length > 0; n += 1) {
        bake();
        h = T.heightAt(wt, x, y, z, fp, 1, 1e6);
      }
      return h;
    };
    const levelHeight = (x, y, z, level) => {
      T.faceOf(x, y, z);
      const face = T.FA[0];
      const a = T.FA[1];
      const b = T.FA[2];
      let t = T.finest(wt, face, a, b, level, 1);
      for (let n = 0; n <= level && t.level < level; n += 1) {
        bake();
        t = T.finest(wt, face, a, b, level, 1);
      }
      return Math.max(0, T.readTile(t, t.height, a, b));
    };
    let ratio = 0;
    let worstStep = 0;
    let tried = 0;
    for (let n = 0; n < 3000 && tried < LODSEAM_POINTS; n += 11) {
      const [x, y, z] = P(n);
      if (T.sample(temperate, x, y, z, 0.01, false) < 0.05) continue;
      let jump = 0;
      let prev = levelHeight(x, y, z, 0);
      for (let l = 1; l <= T.MOST_LEVEL; l += 1) {
        const h = levelHeight(x, y, z, l);
        jump = Math.max(jump, Math.abs(h - prev));
        prev = h;
      }
      if (jump < 1e-3) continue;
      tried += 1;
      let worst = 0;
      let last = read(x, y, z, 0.01);
      for (let fp = 0.01 * 0.97; fp > 1e-6; fp *= 0.97) {
        const h = read(x, y, z, fp);
        worst = Math.max(worst, Math.abs(h - last));
        last = h;
      }
      worstStep = Math.max(worstStep, worst);
      ratio = Math.max(ratio, worst / jump);
    }
    lodseamSeen.push({ ratio, worstStep, tried });
    if (process.env.TERM_DEBUG) console.log('LODSEAM', ratio.toFixed(3), worstStep.toExponential(2), tried);
    claim('LODSEAM', tried >= LODSEAM_POINTS && ratio <= LODSEAM_SHARE, `coming down the height steps ${(ratio * 100).toFixed(0)}% of a level's difference at once (${tried} points)`);
  }
  {
    // REST (T7 SPEED): a view held still is drawn from samples taken a share a frame: the picture is the one a whole frame
    // would draw, every frame of it; the first frame that moves, or under another sun, is drawn whole; a fast move on a big
    // screen is sharp again as soon as it stops.
    const ts = T.makeTerrainState();
    const rows = 16;
    const cols = 32;
    const cloud = new Float32Array(rows * cols);
    for (let n = 0; n < cloud.length; n += 1) cloud[n] = 0.45 + 0.35 * Math.sin(((n / cols) | 0) * 1.7 + (n % cols) * 0.9);
    const weather = { cloud, storm: new Float32Array(rows * cols), rows, cols, sunAt: 0 };
    const camAt = (away, turn) => {
      const cam = T.makeCamera(0.3, 0.5, 0.81, Math.sin(turn), Math.cos(turn), 0, away, 0.00005);
      for (let k = 0; k < 120; k += 1) T.cameraStep(cam, 1 / 60, 0.5);
      return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
    };
    const screen = (W, H, over) => view({ cx: W / 2, cy: H / 2, r: H / 2, spin: 0.9, tilt: 0.2, airHeight: 0.04, fovHalf: 0.5, weather, ...over });
    const unlike = (W, H, v, pix) => {
      const whole = new Uint32Array(W * H);
      T.terrainDraw({ ...ts, rest: undefined }, temperate, whole, W, H, v);
      let n = 0;
      for (let i = 0; i < whole.length; i += 1) for (let k = 0; k < 24; k += 8) n += Math.abs(((whole[i] >>> k) & 255) - ((pix[i] >>> k) & 255));
      return n / 3 / whole.length;
    };
    for (const away of [1.1, 1.01, 1.003]) {
      const W = 160;
      const H = 90;
      const pix = new Uint32Array(W * H);
      const camera = camAt(away, 0);
      for (let n = 0; n < 80; n += 1) {
        const s = T.terrainDraw(ts, temperate, pix, W, H, screen(W, H, { camera, clock: 100 + n }));
        if (s.wanted === 0 && s.baked === 0) break;
      }
      let worst = 0;
      let rested = 0;
      let v = null;
      const frame = (n, over) => {
        v = screen(W, H, { camera, clock: 300 + n / 60, spin: 0.9 + (0.08 * n) / 60, ...over });
        pix.fill(0);
        T.terrainDraw(ts, temperate, pix, W, H, v);
      };
      let base = 0;
      for (const long of [3, 4, 5, 6, 9, 14, 20]) {
        base += 1000;
        rested = 0;
        for (let n = 0; n < long; n += 1) {
          frame(base + n, {});
          if (ts.rest.phase >= 0) rested += 1;
        }
        // (The whole draw beside it takes the samples in hand, so each look is at a rest of its own.)
        worst = Math.max(worst, unlike(W, H, v, Uint32Array.from(pix)));
      }
      if (process.env.TERM_DEBUG) console.log('REST', away, worst.toFixed(3), rested);
      claim('REST', rested >= 12, 'at ' + away + ' a still view was drawn from kept samples in only ' + rested + ' of 20 frames');
      claim('REST', worst < 8, 'at ' + away + ' a still view is ' + worst.toFixed(1) + ' of 255 off the whole picture, a cell');
      for (let n = 0; n < 12; n += 1) frame(2e5 + n, {});
      frame(2e5 + 12, { camera: camAt(away, 0.03) });
      claim('REST', unlike(W, H, v, Uint32Array.from(pix)) === 0, 'at ' + away + ' the first frame that moves is not drawn whole');
      for (let n = 0; n < 12; n += 1) frame(3e5 + n, {});
      frame(3e5 + 12, { lx: 0.6, ly: 0.2, lz: 0.75 });
      claim('REST', unlike(W, H, v, Uint32Array.from(pix)) === 0, 'at ' + away + ' another sun over a still view is not drawn whole');
    }
    {
      const W = 480;
      const H = 270;
      const pix = new Uint32Array(W * H);
      let v = null;
      const frame = (n, turn) => {
        v = screen(W, H, { camera: camAt(1.1, turn), clock: 900 + n / 60 });
        pix.fill(0);
        T.terrainDraw(ts, temperate, pix, W, H, v);
      };
      // (Past the warm-up, which takes the samples in hand every other frame.)
      for (let n = -120; n < 0; n += 1) frame(n, 0);
      for (let n = 0; n < 6; n += 1) frame(n, n * 0.05);
      claim('REST', ts.rest.fast > 0, 'a fast move on a big screen is not drawn with fewer samples');
      for (let n = 6; n < 8; n += 1) frame(n, 0.25);
      claim('REST', unlike(W, H, v, Uint32Array.from(pix)) === 0, 'a fast move on a big screen is not sharp again when it stops');
    }
  }
  {
    // GLINT: the sun on the sea, through a camera over the widest sea of a living world (no air, so its colours are exact).
    const W = 480;
    const H = 270;
    let w = null;
    for (const e of all) for (const b of e.bodies) if (w === null && b.kind !== 'gas' && b.kind !== 'anomaly' && T.makeWorld(b, e.suns[0]).kind === 'temperate') w = T.makeWorld(b, e.suns[0]);
    const spots = T.fibonacci(1200);
    const spot = (n) => [spots[n * 3], spots[n * 3 + 1], spots[n * 3 + 2]];
    const land = [];
    for (let n = 0; n < 1200; n += 1) if (T.sample(w, ...spot(n), 0.01, false) > 0) land.push(n);
    const isLand = new Set(land);
    /** The spot farthest from the spots of `from`. */
    const widest = (from, of) => {
      let best = 0;
      let far = -1;
      for (const n of of) {
        const p = spot(n);
        if (Math.abs(p[1]) > 0.6) continue;
        let near = 9;
        for (const m of from) near = Math.min(near, -(p[0] * spots[m * 3] + p[1] * spots[m * 3 + 1] + p[2] * spots[m * 3 + 2]));
        if (near > far) {
          far = near;
          best = n;
        }
      }
      return spot(best);
    };
    const wet = [...Array(1200).keys()].filter((n) => !isLand.has(n));
    const open = widest(land, wet);
    const inland = widest(wet, land);
    const full = { cloud: new Float32Array(64).fill(3), storm: new Float32Array(64), rows: 8, cols: 8, sunAt: 0 };
    /** The picture at `g` from `away`, the sun `deg` up ahead, at each of these moments. */
    const seen = (g, away, deg, weather, ...clocks) => {
      const cam = T.makeCamera(...g, 0, 1, 0, away, 0.00005);
      for (let n = 0; n < 4; n += 1) T.cameraStep(cam, 1 / 60, 0.5);
      const camera = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
      const s = [0, 1, 2].map((c) => g[c] * Math.sin(deg * DEG) + cam.t[c] * Math.cos(deg * DEG));
      const M = T.globeFrame(0.9, 0.2);
      const ts = T.makeTerrainState();
      const v = view({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: M[0] * s[0] + M[3] * s[1] + M[6] * s[2], ly: M[1] * s[0] + M[4] * s[1] + M[7] * s[2], lz: M[2] * s[0] + M[5] * s[1] + M[8] * s[2], spin: 0.9, tilt: 0.2, sun: palette.flavine, airHeight: 0, manmade: false, weather, bakeMs: 1e9, fovHalf: 0.5, camera });
      const p = new Uint32Array(W * H);
      for (let n = 0; n < 60; n += 1) {
        const st = T.terrainDraw(ts, w, p, W, H, { ...v, clock: 1 + n });
        if (st.wanted === 0 && st.baked === 0) break;
      }
      return clocks.map((clock) => {
        p.fill(0);
        T.terrainDraw(ts, w, p, W, H, { ...v, clock });
        return Uint32Array.from(p);
      });
    };
    const red = (c) => c & 255;
    const [a, b, c] = seen(open, 1.003, 17, null, 100, 100 + 1 / 60, 106);
    const lit = (p) => Array.from(p, (q) => (red(q) > 105 ? 1 : 0));
    const A = lit(a);
    const inks = new Set(Array.from(a).filter((q) => red(q) > 105));
    let cells = 0;
    let run = 0;
    let slabs = 0;
    let mx = 0;
    let my = 0;
    for (let y = 0; y < H; y += 1) {
      for (let x = 0, r = 0; x < W; x += 1) {
        const i = y * W + x;
        r = A[i] ? r + 1 : 0;
        run = Math.max(run, r);
        if (!A[i]) continue;
        cells += 1;
        mx += x;
        my += y;
        if (x + 3 < W && y + 2 < H) {
          let all12 = true;
          for (let dy = 0; dy < 3 && all12; dy += 1) for (let dx = 0; dx < 4; dx += 1) if (!A[i + dy * W + dx]) all12 = false;
          if (all12) slabs += 1;
        }
      }
    }
    mx /= cells;
    my /= cells;
    let vx = 0;
    let vy = 0;
    for (let i = 0; i < A.length; i += 1) {
      if (!A[i]) continue;
      vx += ((i % W) - mx) ** 2;
      vy += (Math.floor(i / W) - my) ** 2;
    }
    const sx = Math.sqrt(vx / cells);
    const sy = Math.sqrt(vy / cells);
    const ring = [0, 0, 0].map(() => [0, 0]);
    for (let i = 0; i < A.length; i += 1) {
      const far = Math.hypot(((i % W) - mx) / sx, (Math.floor(i / W) - my) / sy);
      const k = far < 0.8 ? 0 : far < 1.6 ? 1 : far < 2.4 ? 2 : -1;
      if (k < 0) continue;
      ring[k][0] += A[i];
      ring[k][1] += 1;
    }
    const share = ring.map(([n, of]) => n / of);
    const changed = (p) => {
      const B = lit(p);
      return B.reduce((n, v, i) => n + (v !== A[i] ? 1 : 0), 0) / cells;
    };
    const inkOf = (p) => p.reduce((n, q) => n + (inks.has(q) ? 1 : 0), 0);
    const over = { cloud: inkOf(seen(open, 1.2, 40, full, 100)[0]), clear: inkOf(seen(open, 1.2, 40, null, 100)[0]), land: inkOf(seen(inland, 1.003, 17, null, 100)[0]) };
    if (process.env.TERM_DEBUG) console.log('GLINT', JSON.stringify({ cells, run, slabs, sx, sy, share, next: changed(b), later: changed(c), inks: inks.size, over }));
    claim('GLINT', cells > 250, `${cells} cells of the sea glint at 1.003 (wanted over 250)`);
    claim('GLINT', run <= GLINT_RUN && slabs <= cells * 0.02, `the glint is a slab: a run of ${run} cells (at most ${GLINT_RUN}), ${slabs} blocks of 4 by 3 all lit`);
    claim('GLINT', share[0] < 0.75 && share[0] > share[1] * 1.3 && share[1] > share[2] * 1.5 && share[2] < 0.15, `the glint does not thin out: ${share.map((s) => s.toFixed(2))} of it lit, from its middle out`);
    claim('GLINT', sy > sx * 1.5, `low down the glint is no longer than it is wide (${sy.toFixed(1)} by ${sx.toFixed(1)})`);
    claim('GLINT', changed(b) < 0.03 && changed(c) > 0.15, `the glint flickers or stands still: ${changed(b).toFixed(3)} of it changed in a frame, ${changed(c).toFixed(3)} in 6 seconds`);
    claim('GLINT', over.clear > 100 && over.cloud === 0 && over.land < over.clear * 0.01, `glints over cloud or land: ${over.cloud} and ${over.land} (${over.clear} with the sky clear)`);
  }
  {
    // MEET (T7 SPEED): in a browser a world met for the first time is made a slice a frame, not all in the frame it is first
    // drawn: null till it is whole, then the very world and tiles the checks get at once. (A made-up clock: each reading of
    // it a millisecond later, so nothing here hangs on the machine's speed.)
    const real = performance.now;
    let ticks = 0;
    performance.now = () => (ticks += 1);
    try {
      const at = all.findIndex((e) => e.bodies.some((b) => b.moon < 0 && b.kind !== 'gas' && b.kind !== 'anomaly'));
      const rock = all[at].bodies.find((b) => b.moon < 0 && b.kind !== 'gas' && b.kind !== 'anomaly');
      const meet = (asks) => {
        const ts = Object.assign(T.slicedState(), { sliced: true });
        let frames = 0;
        let w = null;
        for (; frames < 500 && w === null; frames += 1) {
          ticks += 16;
          for (let n = 0; n < asks && w === null; n += 1) w = T.terrainWorld(ts, systems, at, rock.planet);
        }
        return { ts, w, frames };
      };
      const one = meet(1);
      claim('MEET', one.w !== null && one.frames > 8, 'a new world is made whole in ' + one.frames + ' frames');
      claim('MEET', meet(2).frames === one.frames, 'a new world asked for twice a frame is made twice as fast (' + meet(2).frames + ' frames for ' + one.frames + ')');
      const whole = T.makeWorld(rock, all[at].suns[0]);
      const levels = (w) => [w.key, w.seaPre, w.sea, w.landScale, w.seaScale].join();
      claim('MEET', one.w !== null && levels(one.w) === levels(whole), 'a world made a slice a frame is another world: ' + (one.w && levels(one.w)) + ' for ' + levels(whole));
      const tiles = one.w === null ? undefined : one.ts.made?.get(one.w.key);
      const same = (a, b) => a.length === b.length && a.every((v, n) => v === b[n]);
      const roots = T.makeWorldTiles(whole).roots;
      claim('MEET', tiles !== undefined && tiles.roots.length === 6 && tiles.roots.every((r, n) => same(r.height, roots[n].height) && same(r.biome, roots[n].biome)), "a world made a slice a frame has not its six tiles ready, or they are another's");
      if (one.w !== null) {
        const pix = new Uint32Array(80 * 80);
        T.terrainDraw(one.ts, one.w, pix, 80, 80, view({ cx: 40, cy: 40, r: 30, away: 4, bakeMs: 0 }));
        claim('MEET', one.ts.seen.get(one.w.key)?.tiles === tiles && one.ts.made.size === 0, "a new world's first frame makes its tiles over again");
      }
      const gasAt = all.findIndex((e) => e.bodies.some((b) => b.moon < 0 && b.kind === 'gas'));
      const ts = Object.assign(T.slicedState(), { sliced: true });
      for (let n = 0; n < 4; n += 1) {
        ticks += 16;
        T.terrainWorld(ts, systems, gasAt, all[gasAt].bodies.find((b) => b.moon < 0 && b.kind === 'gas').planet);
      }
      claim('MEET', ts.making === undefined && ts.worlds.size === 1, 'a gas giant is waited for as if a world were coming');
      claim('MEET', T.terrainWorld(T.slicedState(), systems, at, rock.planet) !== null, 'a check is not given its world at once');
    } finally {
      performance.now = real;
    }
  }
  {
    // BUDGET: a settled frame filling most of a 1366 screen (456 x 256 cells), timed. The SPEC's share is ~5 ms on SERVER
    // alone; a check machine may be busy, so this only catches a frame many times over (the alone figure is in the push).
    const W = 456;
    const H = 256;
    const pixels = new Uint32Array(W * H);
    const ts = T.makeTerrainState();
    const v = view({ cx: W / 2, cy: H * 0.42 + 0.42 * H, r: (W * 0.95) / Math.sqrt(2.6 * 2.6 - 1), away: 2.6, airHeight: 0.04, lx: -0.5, ly: -0.45, lz: -0.75 });
    for (let n = 0; n < 40; n += 1) {
      pixels.fill(0);
      const s = T.terrainDraw(ts, temperate, pixels, W, H, { ...v, clock: 100 + n });
      if (s.wanted === 0 && s.baked === 0) break;
    }
    const took = [];
    for (let n = 0; n < 15; n += 1) {
      pixels.fill(0);
      const t0 = performance.now();
      T.terrainDraw(ts, temperate, pixels, W, H, { ...v, clock: 140 });
      took.push(performance.now() - t0);
    }
    took.sort((a, b) => a - b);
    if (Number.isNaN(budgetMs)) budgetMs = took[7];
    claim('BUDGET', inTime(budgetMs < 30), `a settled ORBIT LOW frame at 1366 took ${budgetMs.toFixed(1)} ms (median of 15)`);
  }
  } catch (e) {
    const at = String(e?.stack ?? '').split('\n').find((line) => line.includes('check-starfield-terrain')) ?? '';
    failed.CRASHED = `${e?.message ?? e} ${at.trim()}`;
  }
  return { failed, passed };
}
let budgetMs = NaN;
/** GLOBE's two measures, for the final line. */
const globeSeen = [];
/** TERMINATOR's measure, for the final line (the first run's). */
const terminatorSeen = [];
/** CONTRAST's measures (the first run's). */
const contrastSeen = [];
/** RELIEF's measure (the first run's). */
const reliefSeen = [];
/** TIME's worst step (the first run's). */
const timeSeen = [];
/** CAMERA's measures (the first run's). */
const cameraSeen = [];
/** CAMVIEW's measures (the first run's). */
const camviewSeen = [];
/** SKY's measures (the first run's). */
const skySeen = [];
/** DUNES's and FOG's measures (the first run's). */
const dunesSeen = [];
const fogSeen = [];
/** RIVERS's measures (the first run's). */
const riversSeen = [];
/** STREAMS's measures (the first run's). */
const streamsSeen = [];
/** LODSEAM's measures. */
const lodseamSeen = [];
/** CLIFF's and STARLIT's measures. */
const cliffSeen = [];
/** COASTS: how often a ring round a point of the shore must cross it (a smooth shore: twice). */
const COAST_CROSSINGS = 3;
/** And close in, at the most (a beach is clean there, not confetti). */
const COAST_CLEAN = 3;
/** COASTMATCH's measures. */
const coastSeen = [];

/* ------------------------------------------------------------------ the planted faults (red first) */
const MUTATIONS = [
  { name: 'a seed ignored', file: 'planet.js', from: /const seed = \(0, noise_1\.hash32\)\(galaxySeed, idHash, 0x7e44a1\);/, to: 'const seed = 12345;', red: ['DISTINCT', 'GALAXY'] },
  {
    name: 'the biome table flipped (desert where it is wet, jungle where it is dry)',
    file: 'biome.js',
    from: /if \(wet < 0\.16\)\s*return exports\.BIOME\.HOT_DESERT;\s*if \(wet < 0\.42\)\s*return exports\.BIOME\.SAVANNA;/,
    to: 'if (wet > 0.42) return exports.BIOME.HOT_DESERT; if (wet > 0.16) return exports.BIOME.SAVANNA;',
    red: ['BELTS'],
  },
  { name: 'no lapse rate', file: 'biome.js', from: /- exports\.LAPSE \* Math\.max\(0, h\)/, to: '- 0 * Math.max(0, h)', red: ['LAPSE'] },
  { name: 'no rain shadow (no rain from rising ground)', file: 'biome.js', from: /const LIFT = 2\.4;/, to: 'const LIFT = 0;', red: ['SHADOW'] },
  { name: 'octaves step in (no fade)', file: 'planet.js', from: /return k <= 1 \? 1 : k >= 2 \? 0 : 2 - k;/, to: 'return k < 1.5 ? 1 : 0;', red: ['LOD'] },
  { name: 'no craters', file: 'planet.js', from: /craterDensity: kind === 'airless' \? 0\.85 :/, to: "craterDensity: kind === 'airless' ? 0 :", red: ['CRATERS'] },
  { name: "the slope's chain rule broken", file: 'planet.js', from: /const gx = \(S\[0\] \* scale \+ cx\) \* bend;/, to: 'const gx = S[0] * scale + cx;', red: ['SLOPE'] },
  { name: "the noise's 0.6 kernel (steps across simplex faces)", file: 'noise.js', from: /const KERNEL = 0\.5;/, to: 'const KERNEL = 0.6;', red: ['SEAMLESS'] },
  { name: 'the warp left out of the slope', file: 'planet.js', from: /const k = w\.warpAmp \* WARP_FREQ;/, to: 'const k = 0;', red: ['SLOPE'] },
  // T2: the globe.
  {
    name: 'a face rotated (its tiles baked turned a quarter, read straight)',
    file: 'tiles.js',
    from: /function facePoint\(face, a, b, P\) \{\s*const f = FACES\[face\];/,
    to: 'function facePoint(face, a, b, P) { const f = face === 4 ? [0, 0, 1, 0, 1, 0, 1, 0, 0] : FACES[face];',
    red: ['FACES'],
  },
  {
    name: "a stale tile (the last tile read reused past its edges)",
    file: 'globe.js',
    from: /if \(last !== null && lastWant === want && last\.face === face && a >= last\.a0 && a <= last\.a0 \+ last\.side && b >= last\.b0 && b <= last\.b0 \+ last\.side\)/,
    to: 'if (last !== null && lastWant === want && last.face === face)',
    red: ['GLOBE'],
  },
  { name: 'a missing parent (a tile drawn before it is baked)', file: 'tiles.js', from: /if \(child\.asked\)\s*return t;/, to: 'if (false) return t;', red: ['FIRST'] },
  { name: 'no dissolve (a finer tile pops in whole)', file: 'globe.js', from: /if \(age < DS && t\.parent !== null\)/, to: 'if (false && t.parent !== null)', red: ['RIPPLE'] },
  // T3: the line into night (T2's widths back).
  { name: "T2's wide warm band (DUSK_HALF 0.07)", file: 'globe.js', from: /const DUSK_HALF = 0\.02;/, to: 'const DUSK_HALF = 0.07;', red: ['TERMINATOR'] },
  { name: "T2's long night dither (to mu -0.16)", file: 'globe.js', from: /exports\.NIGHT_TO = -0\.045;/, to: 'exports.NIGHT_TO = -0.16;', red: ['TERMINATOR'] },
  { name: "T2's early warm haze (warm once 12% of the blue is gone)", file: 'atmosphere.js', from: /through \/ 0\.004/, to: 'through / 0.12', red: ['TERMINATOR'] },
  // T3b: biome contrast under the tint (T2's values back).
  { name: "T2's world tint (0.24, a wash)", file: 'palette.js', from: /const WORLD_TINT = 0\.15;/, to: 'const WORLD_TINT = 0.24;', red: ['CONTRAST'] },
  { name: "T2's muted hues (no vivid push)", file: 'palette.js', from: /const VIVID_LAND = 1\.4;/, to: 'const VIVID_LAND = 1;', red: ['CONTRAST'] },
  {
    name: "T2's grey highlands (REGOLITH and MARE both nigrosine and moon-ink)",
    file: 'palette.js',
    from: /\['nigrosine', 'moon-ink', 0\.55, 'sepia-paper', 0\.15\]/,
    to: "['nigrosine', 'moon-ink', 0.42]",
    red: ['CONTRAST'],
  },
  // T3b2: the airless highlands' relief (T3b's near-white back; the highlands' longer lit steps off).
  {
    name: "T3b's near-white highlands, no longer lit steps (f24387dc)",
    file: 'palette.js',
    from: /\['nigrosine', 'moon-ink', 0\.55, 'sepia-paper', 0\.15\]([\s\S]*)const STEP_LIT = new Set\(\[biome_1\.BIOME\.REGOLITH\]\);/,
    to: "['moon-ink', 'sepia-paper', 0.3, 'nigrosine', 0.12]$1const STEP_LIT = new Set([]);",
    red: ['RELIEF'],
  },
  { name: "the highlands' longer lit steps off", file: 'palette.js', from: /const STEP_LIT = new Set\(\[biome_1\.BIOME\.REGOLITH\]\);/, to: 'const STEP_LIT = new Set([]);', red: ['RELIEF'] },
  // T3: time's ease (a stepped curve, a bottom ten times too fast).
  { name: 'time eased in eight steps', file: 'time.js', from: /const s = t \* t \* t \* \(t \* \(t \* 6 - 15\) \+ 10\);/, to: 'const s = Math.round(t * 8) / 8;', red: ['TIME'] },
  { name: 'a day in a minute at the floor (1/60)', file: 'time.js', from: /exports\.EASE_BOTTOM = 1 \/ 600;/, to: 'exports.EASE_BOTTOM = 1 / 60;', red: ['TIME'] },
  { name: 'terrainEase passing the height on as the distance (a radius too low)', file: 'time.js', from: /timeEase\(1 \+ heightInRadii\)/, to: 'timeEase(heightInRadii)', red: ['TIME'] },
  // T3: the camera (the SPEC's red-first list: springs off, the Euler-style lock back, co-rotation off; and the hold let go).
  { name: 'springs off (every aim reached at once)', file: 'camera.js', from: /return aim \+ \(change \+ temp\) \* e;/, to: 'return aim;', red: ['CAMERA'] },
  { name: 'the heading locked to north (the pole lock, B3)', file: 'camera.js', from: /const k = dot\(t, g\);/, to: 't[0] = 0; t[1] = 0; t[2] = 1; const k = dot(t, g);', red: ['CAMERA'] },
  { name: 'co-rotation off (the camera keeps still while the planet turns)', file: 'camera.js', from: /function worldBasis\(b, m, out\) \{/, to: 'function worldBasis(b, m, out) { m = [1, 0, 0, 0, 1, 0, 0, 0, 1];', red: ['CAMERA'] },
  { name: 'the hold never pinned (every drag cut short)', file: 'camera.js', from: /if \(angle <= most\) \{/, to: 'if (false) {', red: ['CAMERA'] },
  // T3c, from the credit review of 1aeb63ce: a still pointer's stale speed flung on let-go; the drift starting at once after a long hold.
  { name: "a held pan's speed never fades (a stale fling after a pause)", file: 'camera.js', from: /const fade = Math\.exp\(-dt \/ exports\.HOLD_FADE\);/, to: 'const fade = 1;', red: ['CAMERA'] },
  { name: 'letting go is not input (the drift may start at once)', file: 'camera.js', from: /c\.idle = 0;(\s*)const speed = /, to: '$1const speed = ', red: ['CAMERA'] },
  // T3d: the camera's view (the basis turned the wrong way; blocks at the horizon blended whole; ground met behind the camera).
  {
    name: "the camera's basis turned by M, not its transpose",
    file: 'globe.js',
    from: /out\[o\] = M\[0\] \* x \+ M\[3\] \* y \+ M\[6\] \* z;\s*out\[o \+ 1\] = M\[1\] \* x \+ M\[4\] \* y \+ M\[7\] \* z;\s*out\[o \+ 2\] = M\[2\] \* x \+ M\[5\] \* y \+ M\[8\] \* z;/,
    to: 'out[o] = M[0] * x + M[1] * y + M[2] * z; out[o + 1] = M[3] * x + M[4] * y + M[5] * z; out[o + 2] = M[6] * x + M[7] * y + M[8] * z;',
    red: ['CAMVIEW'],
  },
  { name: 'every block taken as wholly on the ground (no per-cell rays at the horizon)', file: 'globe.js', from: /\(viaCam \? sHit\[s00\] \+ sHit\[s10\] \+ sHit\[s01\] \+ sHit\[s11\] === 4/, to: '(viaCam ? true', red: ['CAMVIEW'] },
  { name: 'ground met behind the camera', file: 'globe.js', from: /if \(disc >= 0 && -b - Math\.sqrt\(disc\) > 0\) \{/, to: 'if (disc >= 0) {', red: ['CAMVIEW'] },
  // T4: the sky from below (begun far above SKY; never over the stars; the gradient flipped; the sun overhead always; a step).
  { name: 'the sky begun a radius up (far above SKY)', file: 'globe.js', from: /exports\.SKY_FROM = 0\.1;/, to: 'exports.SKY_FROM = 1;', red: ['SKY'] },
  // (SURFACE SKY: from the ground what shows through is skycover.js's rule; SKY_OVER is the sky's only with SKYCOVER off.)
  { name: 'the sky never drawn over the stars', file: 'skycover.js', from: /if \(l > need\)/, to: 'if (l >= 0)', red: ['SKY'] },
  { name: 'the gradient flipped (lightest overhead)', file: 'globe.js', from: /const low = \(1 - a\) \* \(1 - a\) \* \(1 - a\);/g, to: 'const low = a * a * a;', red: ['SKY'] },
  { name: "the sky lit as by day whatever the sun's height", file: 'globe.js', from: /const mu1 = upX \* Lx \+ upY \* Ly \+ upZ \* Lz;/, to: 'const mu1 = 1;', red: ['SKY'] },
  { name: 'the sky switched on in one step (no smootherstep)', file: 'globe.js', from: /const skyS = skyT <= 0 \? 0 : skyT >= 1 \? 1 : skyT \* skyT \* skyT \* \(skyT \* \(skyT \* 6 - 15\) \+ 10\);/, to: 'const skyS = skyT >= 0.5 ? 1 : 0;', red: ['SKY'] },
  { name: 'the night sky from below leaves bare cells (the page shows through)', file: 'globe.js', from: /\(pixels\[i\] === 0 \|\| covered\) && bayer < skyS\)/g, to: 'false)', red: ['SKY'] },
  // T5: rivers and lakes (never baked in again after the rivers; no valleys; lakes not flat; never frozen).
  { name: 'the tiles never baked again once the rivers are done (they stay dry)', file: 'tiles.js', from: /wt\.stale = all;/, to: '', red: ['RIVERS'] },
  { name: 'no valleys (the carve ignored)', file: 'tiles.js', from: /if \(RO\.carve > 0\)\s*t\.height\[k\] -= RO\.carve;/, to: '', red: ['RIVERS'] },
  { name: "a lake not lying at its level", file: 'tiles.js', from: /if \(RO\.lake > 0\.5 && ground < RO\.level\)\s*t\.height\[k\] = RO\.level;/, to: '', red: ['RIVERS'] },
  { name: 'rivers never frozen', file: 'tiles.js', from: /\(0, biome_1\.frozenAt\)\(w, t\.biome\[k\], P\[0\], P\[1\], P\[2\], h\) \|\| \(0, by_cause_1\.isFrozen\)\(w\) \? biome_1\.BIOME\.SEA_ICE : biome_1\.BIOME\.SHELF/, to: 'biome_1.BIOME.SHELF', red: ['RIVERS'] },
  { name: 'no green banks (river nearness ignored)', file: 'tiles.js', from: /if \(depth > 0 && RO\.carve \/ depth > jitter\)\s*t\.biome\[k\] = [^;]*;/, to: '', red: ['RIVERS'] },
  { name: 'green banks outside the valleys (dry ground greened anywhere)', file: 'tiles.js', from: /else if \(RO\.carve > 0 && banked\(w, t\.biome\[k\]\)\) \{([\s\S]*?)RO\.carve \/ depth > jitter/, to: 'else if (BANKS.has(t.biome[k])) {$1 1 > jitter', red: ['RIVERS'] },
  { name: "the raycast's heights read in the wrong frame (M, not its transpose)", file: 'globe.js', from: /M\[0\] \* x \+ M\[1\] \* y \+ M\[2\] \* z, M\[3\] \* x \+ M\[4\] \* y \+ M\[5\] \* z, M\[6\] \* x \+ M\[7\] \* y \+ M\[8\] \* z/, to: 'M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z', red: ['COASTMATCH'] },
  { name: 'no morph between tile levels (heights.ts)', file: 'heights.js', from: /const m = smooth\(1 - exports\.MORPH, 1, level - l0\);/, to: 'const m = 0;', red: ['LODSEAM'] },
  // T4b: the dunes (no fade; along the wind; sand everywhere; no slip face; the bend left out of the slope).
  { name: 'the dunes step in (no fade)', file: 'dunes.js', from: /return k <= 1 \? 1 : k >= 2 \? 0 : 2 - k;/, to: 'return k < 1.5 ? 1 : 0;', red: ['DUNES'] },
  { name: 'the crests along the wind (latitude for longitude)', file: 'dunes.js', from: /const phase = F \* \(lon \+ oblique \* lat\)/, to: 'const phase = F * (lat + oblique * lon)', red: ['TRANSVERSE'] },
  { name: 'dunes up to the poles (no polar fade)', file: 'dunes.js', from: /const polar = smooth\(0\.25, 0\.5, cosLat\);/, to: 'const polar = 1;', red: ['DUNES'] },
  { name: 'the night backdrop black all at once (not dithered in with the sky)', file: 'globe.js', from: /\(pixels\[i\] === 0 \|\| covered\) && bayer < skyS\)/g, to: '(pixels[i] === 0 || covered) && skyS > 0)', red: ['SKY'] },
  { name: 'sand everywhere', file: 'dunes.js', from: /return dry \* hot \* low \* flat \* shore;/, to: 'return 1;', red: ['DUNES'] },
  { name: 'symmetric dunes (no slip face)', file: 'dunes.js', from: /exports\.DUNE_STOSS = 0\.75;/, to: 'exports.DUNE_STOSS = 0.5;', red: ['TRANSVERSE'] },
  { name: "the bend left out of the dunes' slope", file: 'dunes.js', from: /const px = F \* \(-z \/ rr\) \+ TAU \* exports\.DUNE_WARP \* bx;/, to: 'const px = F * (-z / rr);', red: ['SLOPE'] },
  // T4b: each kind's air (the table ignored; globe.ts not passing the kind on).
  { name: "each kind's air ignored (all Earth-like)", file: 'atmosphere.js', from: /const own = kind === undefined \? undefined : exports\.KIND_AIR\[kind\];/, to: 'const own = undefined;', red: ['KINDAIR'] },
  { name: "the globe's air made without the world's kind", file: 'globe.js', from: /v\.airHeight, w\.first === undefined \? w\.kind : \(0, by_cause_1\.airOfWorld\)\(w\)\);/, to: 'v.airHeight);', red: ['KINDAIR'] },
  // T4b: valley fog (no surroundings; all day; glowing in the dark; from orbit; a step).
  { name: 'the fog read from its own tile (no surroundings: no valleys)', file: 'globe.js', from: /for \(let n = 0; n < exports\.FOG_UP && c\.parent !== null; n \+= 1\)\s*c = c\.parent;/, to: '', red: ['FOG'] },
  { name: 'fog all day (FOG_NOON past the zenith)', file: 'globe.js', from: /exports\.FOG_NOON = 0\.5;/, to: 'exports.FOG_NOON = 2;', red: ['FOG'] },
  { name: 'the fog unlit (glowing in the dark)', file: 'globe.js', from: /const lit = exports\.FOG_LIT \* light;/, to: 'const lit = 1;', red: ['FOG'] },
  { name: 'fog seen from orbit (FOG_FP a radian)', file: 'globe.js', from: /exports\.FOG_FP = 0\.0012;/, to: 'exports.FOG_FP = 1;', red: ['FOG'] },
  { name: 'the fog steps in (no fade with the footprint)', file: 'globe.js', from: /const near = fp <= exports\.FOG_FP \? 1 : 2 - fp \/ exports\.FOG_FP;/, to: 'const near = fp <= exports.FOG_FP ? 1 : 0;', red: ['FOG'] },
  // T7 LOOK: the ground close in.
  // (The steepness itself: close in the crisp pass draws the rock from it too, so dropping only `biome = cliff` hid nothing there.)
  { name: 'steep faces never bare rock (near or from above)', file: 'globe.js', from: /let steep = \(ROCK_FROM - up\) \/ ROCK_SPAN/, to: 'let steep = -9', red: ['CLIFF'] },
  { name: 'no starlight on the slopes (the night one flat tone)', file: 'globe.js', from: /: n === 0\s*\? nightPal\[b\]/, to: ': true ? nightPal[b]', red: ['STARLIT'] },
  // T7 CLOUDS: the deck overhead.
  { name: 'no clouds overhead', file: 'globe.js', from: /const deck = deckIn > 0 . v.weather : null;/, to: 'const deck = null;', red: ['DECK'] },
  { name: 'clouds overhead from above the deck', file: 'globe.js', from: /const DECK = 0.022;/, to: 'const DECK = 0.06;', red: ['DECK'] },
  { name: 'the clouds overhead all at once', file: 'globe.js', from: /const DECK_FADE = 0.005;/, to: 'const DECK_FADE = 1e-6;', red: ['DECK'] },
  // T7 SPEED: a world met for the first time.
  { name: 'a new world made all in one frame', file: 'globe.js', from: /while [(]now0[(][)] - from < MAKE_MS[)];/, to: 'while (true);', red: ['MEET'] },
  { name: 'a new world made a slice every time it is asked for', file: 'globe.js', from: /const MAKE_GAP = 10;/, to: 'const MAKE_GAP = 0;', red: ['MEET'] },
  { name: "a new world's tiles made again in its first frame", file: 'globe.js', from: /tiles: ready [?][?] /, to: 'tiles: ', red: ['MEET'] },
  // T7 SPEED: a view at rest.
  { name: 'a moving view drawn as if at rest', file: 'rest.js', from: /return disc [+] [(]gone [+] turned[)] [*] focal;/, to: 'return 0;', red: ['REST'] },
  { name: 'a still view drawn from samples half taken', file: 'globe.js', from: /if \(!ends\)\s*takeBank\(front\);/, to: '', red: ['REST'] },
  { name: "another sun over a still view left for later", file: 'rest.js', from: /if \(sun > 0\.06 \|\|/, to: 'if (sun > 1e9 ||', red: ['REST'] },
  { name: 'a still view never at rest', file: 'rest.js', from: /r\.still < 3/, to: 'r.still < 3e9', red: ['REST'] },
  { name: 'a view left coarse after a fast move', file: 'rest.js', from: /r\.fast = 0;/, to: '', red: ['REST'] },
  // The sea's ice.
  { name: "the sea's ice a field of dots at its edge", file: 'biome.js', from: /warm < FLOES [*] floesAt[(]w, x, y, z[)]/, to: 't < -15', red: ['FLOES'] },
  { name: "the sea's ice ending in a smooth line", file: 'biome.js', from: /FLOES [*] floesAt[(]w, x, y, z[)]/, to: 'FLOES * 0', red: ['FLOES'] },
  // The sun on the sea.
  { name: 'the sun on the sea a solid disc again', file: 'globe.js', from: /const turned = [(]now < was/, to: 'const turned = true ? 0 : (now < was', red: ['GLINT'] },
  { name: 'the glint all of one thickness', file: 'globe.js', from: /\) - 1\) \* GLINT_THIN\)/, to: ') - 1) * GLINT_THIN) > 0.1 ? 0.3 : 0', red: ['GLINT'] },
  { name: 'the glint drawn over clouds', file: 'globe.js', from: /if \(cl && \(cvL/, to: 'if (false && (cvL', red: ['GLINT'] },
  { name: 'the glint flickering', file: 'globe.js', from: /\(now\.airClock \?\? now\.clock\) \* RIPPLE_SLOW/, to: '(now.airClock ?? now.clock) * 8', red: ['GLINT'] },
  { name: 'the glint never moving', file: 'globe.js', from: /\(now\.airClock \?\? now\.clock\) \* RIPPLE_SLOW/, to: '(now.airClock ?? now.clock) * 0', red: ['GLINT'] },
  { name: "the whole sea alight", file: 'globe.js', from: /let gl = 0;/, to: 'let gl = 0.5;', red: ['GLINT'] },
  // T6 TOWNS: the lights of life close in.
  { name: 'a town close in still one great slab of light', file: 'globe.js', from: /if \(!\(halvings > 0\)\)/, to: 'if (true)', red: ['TOWNS'] },
  { name: 'a town close in thinned out to one light', file: 'globe.js', from: /if \(lit === 0\) \{\s*const own/, to: 'if (lit === 0 && false) { const own', red: ['TOWNS'] },
  { name: "a town's lights jumping about as the camera comes down", file: 'globe.js', from: /& 3\) !== \(\(cu & 1\)/, to: '& 7) !== ((cu & 1)', red: ['TOWNS'] },
  // T7 STREAMS: the small rivers close in.
  { name: 'no small streams', file: 'tiles.js', from: /if \(fine\)\s*streams\(t, wet\);/, to: '', red: ['STREAMS'] },
  { name: "a stream's valley cut as well as the river's", file: 'tiles.js', from: /SO\.carve - MOVES\[o \+ 4\]/, to: 'SO.carve', red: ['STREAMS'] },
  { name: 'a tile gathering its streams from too near', file: 'tiles.js', from: /Math\.sqrt\(far\)/, to: 'Math.sqrt(far) * 0.3', red: ['STREAMS'] },
  { name: 'streams down faces too steep to hold one', file: 'tiles.js', from: /if \(sx \* sx \+ sy \* sy \+ sz \* sz > FROZEN_STEEP \* FROZEN_STEEP\)\s*continue;/, to: '', red: ['STREAMS'] },
  { name: 'streams never frozen', file: 'tiles.js', from: /iced\(t, a, b, k, net\.world\) \|\| \(0, by_cause_1\.isFrozen\)\(net\.world\) \? biome_1\.BIOME\.SEA_ICE/, to: 'false ? biome_1.BIOME.SEA_ICE', red: ['STREAMS'] },
  { name: "only a cell's own streams looked for (a seam where its tree reaches past it)", file: 'subrivers.js', from: /for \(let d = 0; d < 8; d \+= 1\) \{\s*const to = /, to: 'for (let d = 0; d < 0; d += 1) { const to = ', red: ['STREAMS'] },
  // T7 CRISP and WISPS: rock and snow a cell at a time; the far clouds broken up.
  { name: 'rock and snow close in shaded smoothly again', file: 'globe.js', from: /if \(crisp > 0 && clear && day &&/, to: 'if (false && clear && day &&', red: ['CRISP'] },
  { name: 'crisp rock and snow still dithered', file: 'globe.js', from: /const dith = eight \? 0 : \(1 - crisp\) \* 0.9;/, to: 'const dith = 0.9;', red: ['CRISP'] },
  { name: 'crisp rock and snow from higher up', file: 'globe.js', from: /const CRISP_FROM = 0.0095;\s*const CRISP_FULL = 0.0075;/, to: 'const CRISP_FROM = 0.02; const CRISP_FULL = 0.015;', red: ['CRISP'] },
  { name: 'no loose stones', file: 'globe.js', from: /if \(loose > 0 && \(stoneMap\[at\] < loose \* \(1 - rise\) \|\| stoneMap\[at2\] < loose \* rise\)\)/, to: 'if (false)', red: ['CRISP'] },
  { name: 'the far clouds one smooth line again', file: 'globe.js', from: /const DECK_WORN = 0.45;/, to: 'const DECK_WORN = 0;', red: ['WISPS'] },
  // SQUARE EDGES: the coasts' bays, a lake's shore and a cloud's side cut off along a grid's lines.
  { name: 'coasts smooth again (drawn as straight sides and square corners)', file: 'planet.js', from: /const COAST_WANDER = 0.035;/, to: 'const COAST_WANDER = 0;', red: ['COASTS'] },
  { name: 'a beach seen from low down all confetti', file: 'planet.js', from: /const COAST_FINE = 0.35;/, to: 'const COAST_FINE = 0.7;', red: ['COASTS'] },
  { name: "the coasts' slope left out", file: 'planet.js', from: /const g = amp \* fade \* f \* q \* q;/, to: 'const g = 0;', red: ['COASTS'] },
  { name: "a lake's shore cut off along the river grid's lines", file: 'rivers.js', from: /mask \+ wobble \* 4 \* mask \* \(1 - mask\)/, to: 'mask + wobble', red: ['COASTS'] },
  { name: "a cloud cut off along the climate grid's lines", file: 'globe.js', from: / - out \* out \* 1.4;/, to: ';', red: ['COASTS'] },
  { name: 'small craters left on worlds with air', file: 'planet.js', from: /const CRATER_WORN = 40;/, to: 'const CRATER_WORN = 1e9;', red: ['SAME'] },
  // SURFACE SKY: what shows through the sky from the ground.
  { name: 'all of space through the sky by day (nothing outshone)', file: 'skycover.js', from: /const need = bright \* \(0\.6 \+ 0\.8 \* bayer\);/, to: 'const need = -1;', red: ['COVER'] },
  { name: 'no dimming toward the horizon', file: 'skycover.js', from: /EXT_OF\[k\] = Math\.exp\(/, to: 'EXT_OF[k] = 1 || Math.exp(', red: ['NIGHT'] },
  { name: 'no dusk glow (the stars out at once after sunset)', file: 'globe.js', from: /Math\.max\(lightAt\(air, mu\), duskAt\(mu\)\)/, to: 'lightAt(air, mu)', red: ['COVER'] },
  { name: 'the sky flashes as its one sun sets', file: 'globe.js', from: /mu >= 0 \? 0\.5 :/, to: 'mu >= 0 ? 0 :', red: ['SUNSET'] },
  { name: 'the new evening is brightest when the sun has set', evening: true, file: 'sunair.js', from: /const lit = f\.within \* s\.lit \* \(over >= 0 \? 1 :/, to: 'const lit = f.within * s.lit * (over >= 0 ? 0.5 :', red: ['SUNSET'] },
  { name: "the new evening's glow added everywhere, the sky at one's back too", evening: true, file: 'sunair.js', from: /const lit = g\.lit \* thrown\(c\);/, to: 'const lit = g.lit;', red: ['AWAY'] },
  { name: 'the moon weighed as a star (never by day)', file: 'skycover.js', from: /const BIG = 4;/, to: 'const BIG = 1;', red: ['COVER'] },
  { name: 'thin air as strong as deep', file: 'skycover.js', from: /const depthStrength = \(depth\) => 0\.25 \+ 0\.75 \* depth;/, to: 'const depthStrength = (depth) => 1;', red: ['COVER'] },
  { name: 'the aurora by day too', file: 'globe.js', from: /const aurNight = muCam >= -0\.08 \? 0/, to: 'const aurNight = false ? 0', red: ['AURORA'] },
  { name: 'the aurora at every latitude', file: 'globe.js', from: /const aurLat = camLat <= 0\.6 \? 0/, to: 'const aurLat = false ? 0', red: ['AURORA'] },
  // TRUE COLOUR: grey ground (airless and volcanic) tinted by its sun's colour again.
  { name: "grey ground takes its sun's hue", file: 'palette.js', from: /const SUN_AS_VALUE = new Set\(\[[^\]]*\]\);/, to: 'const SUN_AS_VALUE = new Set([]);', red: ['PALETTE'] },
];

function copyDir(from, to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
}

const green = claims(load(ROOT_OUT));
// AIMED: every planted fault still finds its line, once, in today's code (a plant whose line was rewritten under it tests
// nothing, and only a --mutants run, which the daily runs never make, would say so; GRAND part 6 left plant 63 so).
const unaimed = MUTATIONS.map((m, n) => {
  const text = fs.readFileSync(path.join(ROOT_OUT, 'backdrops', 'starfieldplus', 'terrain', m.file), 'utf8');
  const hits = text.match(new RegExp(m.from.source, 'g'))?.length ?? 0;
  return (m.from.global ? hits >= 1 : hits === 1) ? null : `plant ${n + 1} "${m.name}" (${m.file}, found ${hits} times)`;
}).filter((x) => x !== null);
if (unaimed.length > 0) green.failed.AIMED = `${unaimed.length} planted fault(s) no longer find their line, so test nothing: ${unaimed.join('; ')}`;
else green.passed += 1;
for (const [name, detail] of Object.entries(green.failed)) console.log(`  RED ${name}: ${detail}`);
// (The runner shows the first line that names an error: the red claim itself, not Node's own words.)
for (const [name, detail] of Object.entries(green.failed)) console.error(`AssertionError: ${name}: ${detail}`);
assert.equal(Object.keys(green.failed).length, 0, `check-starfield-terrain: ${Object.keys(green.failed).join(', ')} failed`);
console.log(`check-starfield-terrain: ${green.passed} claims passed (SAME GALAXY DISTINCT WATER BELTS POLES SHADOW LAPSE CRATERS LOD ORBIT SLOPE SEAMLESS PALETTE; T2 GLOBE (${globeSeen.map((g) => `${(g.share * 100).toFixed(1)}%, ${g.inland} inland`).join(" and ")}) FIRST FACES RIPPLE BUDGET (a settled ORBIT LOW frame at 1366: ${budgetMs.toFixed(1)} ms here); T3 TERMINATOR (warmth from mu ${terminatorSeen[0]?.warmLow.toFixed(3)} to ${terminatorSeen[0]?.warmTop.toFixed(3)}, ${terminatorSeen[0]?.band} band cells) CONTRAST (highlands ${contrastSeen[0]?.maria.toFixed(2)} times maria, colour spread ${contrastSeen[0]?.vividLeast.toFixed(1)}) RELIEF (sunlit highlands ${reliefSeen[0]?.toFixed(2)}) TIME (worst step ${((Math.exp(timeSeen[0]?.worst ?? 0) - 1) * 100).toFixed(2)}%) CAMERA (${cameraSeen[0]?.heldTried} holds exact, ${cameraSeen[0]?.dragCut} of ${cameraSeen[0]?.dragMoves} drag moves cut, ${cameraSeen[0]?.horizonSeen} frames below SKY with the horizon on screen, worst turn ${cameraSeen[0]?.worstTurn.toFixed(3)} rad, move ${cameraSeen[0]?.worstMove.toFixed(1)} heights, height ${cameraSeen[0]?.worstHeight.toFixed(3)}, ${cameraSeen[0]?.crossed} pole crossings); T3d CAMVIEW (the disc's view drawn ${camviewSeen[0]?.same.map((s) => (s * 100).toFixed(2) + '%').join(' and ')} the same through a camera; low, ground ${((camviewSeen[0]?.ground ?? 0) * 100).toFixed(1)}% of the screen, ${camviewSeen[0]?.holes} holes, ${camviewSeen[0]?.drawnClear} of ${camviewSeen[0]?.clear} clear cells drawn); T4 SKY (by day ${((skySeen[0]?.covered ?? 0) * 100).toFixed(1)}% of ${skySeen[0]?.open} open cells, the horizon ${skySeen[0]?.haze.toFixed(2)} times lighter, at night ${((skySeen[0]?.kept ?? 0) * 100).toFixed(1)}% of the stars kept, above SKY ${skySeen[0]?.highCovered} covered, worst step ${((skySeen[0]?.step ?? 0) * 100).toFixed(1)}% of the rise); T4b DUNES (${((dunesSeen[0]?.share ?? 0) * 100).toFixed(1)}% of desert land, ${dunesSeen[0]?.tallest.toFixed(3)} tall close in, worst step ${dunesSeen[0]?.step.toFixed(4)}, slope ${((dunesSeen[0]?.fd ?? 0) * 100).toFixed(1)}% exact) TRANSVERSE (east ${dunesSeen[0]?.ratio.toFixed(1)} times north, slip face ${dunesSeen[0]?.slip.toFixed(2)} times) KINDAIR; T5 RIVERS (${riversSeen[0]?.waterOnLand} land samples water, ${riversSeen[0]?.carved} carved, ${riversSeen[0]?.lakeSamples} on lakes all flat, ${riversSeen[0]?.iceFrozen} frozen on ice, ${riversSeen[0]?.greened} banks greened, sliced settled in ${riversSeen[0]?.frames} frames) COASTMATCH (sea flat ${((coastSeen[0]?.flat ?? 0) * 100).toFixed(1)}% of ${coastSeen[0]?.sea}, level ground where the sphere meets it ${((coastSeen[0]?.same ?? 0) * 100).toFixed(1)}% of ${coastSeen[0]?.level}, ${coastSeen[0]?.hidden} sea samples hidden by hills, ${((coastSeen[0]?.raised ?? 0) * 100).toFixed(1)}% raised) LODSEAM (worst step ${((lodseamSeen[0]?.ratio ?? 0) * 100).toFixed(0)}% of a level's difference, ${lodseamSeen[0]?.tried} points) FOG (${fogSeen[0]?.morning} of ${fogSeen[0]?.ground} ground cells at morning; ${fogSeen[0]?.noon} at noon, ${fogSeen[0]?.night} at night, ${fogSeen[0]?.dry} over a desert, ${fogSeen[0]?.orbit} from 1.4))`);

if (MUTANTS) {
  let survived = 0;
  let ran = 0;
  // TERM_ONLY="a|b": only the planted faults whose names hold one of these (a re-run of the few just changed).
  const onlyArg = argv.find((a) => a.startsWith('--only='));
  const onlyText = onlyArg ? onlyArg.slice(7) : process.env.TERM_ONLY;
  const only = onlyText ? onlyText.split('|') : null;
  // --plants=32-61: those numbers only (the whole list is more than one heavy step's time).
  const plants = argv.find((a) => a.startsWith('--plants='))?.slice(9).split('-').map(Number) ?? [1, MUTATIONS.length];
  MUTATIONS.forEach((m, n) => {
    if (only && !only.some((s) => m.name.includes(s))) return;
    if (n + 1 < plants[0] || n + 1 > plants[1]) return;
    if (m.evening && !require(path.join(ROOT_OUT, 'backdrops', 'starfieldplus', 'terrain', 'sunair.js')).EVENING.on) return void console.log(`  mutant ${n + 1} "${m.name}": not asked, the evening ships off`);
    ran += 1;
    const copy = path.join(__dirname, 'starfield-terrain-mutants', String(n));
    copyDir(ROOT_OUT, copy);
    const file = path.join(copy, 'backdrops', 'starfieldplus', 'terrain', m.file);
    const text = fs.readFileSync(file, 'utf8');
    const hits = text.match(new RegExp(m.from.source, 'g'))?.length ?? 0;
    if (m.from.global ? hits < 1 : hits !== 1) {
      // (Its line was changed under it: the plant tests nothing until it is aimed again. Counted, not a stop.)
      console.log(`  mutant ${n + 1} "${m.name}": LINE GONE (found ${hits} times in ${m.file}, want once)`);
      survived += 1;
      return;
    }
    fs.writeFileSync(file, text.replace(m.from, m.to));
    const { failed } = claims(load(copy));
    const caught = m.red.every((name) => name in failed);
    console.log(`  mutant ${n + 1} "${m.name}": ${caught ? 'CAUGHT' : 'SURVIVED'} (red: ${Object.keys(failed).join(', ') || 'none'}; wanted ${m.red.join(', ')})`);
    if (!caught) survived += 1;
  });
  fs.rmSync(path.join(__dirname, 'starfield-terrain-mutants'), { recursive: true, force: true });
  assert.equal(survived, 0, `${survived} planted fault(s) survived`);
  console.log(`check-starfield-terrain: ${ran === MUTATIONS.length ? `all ${ran}` : `${ran} of ${MUTATIONS.length}`} planted faults run, all caught`);
}
