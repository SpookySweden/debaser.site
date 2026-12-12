// check-omega-light-void (Luke, 2026-12-12: "getting a bug where the void goes light with these settings when zooming in"):
// inside an UNLIT galaxy, at a system, with his settings (THEME off, DETAIL HIGH, DOT SIZE 6, ONE LIFETIME 10 MIN, FIRST HOLES
// FEW, COLOURS MIX, the rest CLASSIC), the floor stays the floor.
// The bug: the web's galaxies are the sky inside a galaxy (`cyclical/websky.ts` skyOf), each sized as the web camera saw it at
// the dive. One the web camera was level with (a neighbour passed on the way in, its depth 0.00001) got an oval 14,769 cells
// long, and its white core filled the screen: #c0c0c0 on Luke's, the white at 0.75.
// Dot 3362 (unlit) is dived into as the dive film does (pointer held on it from the whole web), which meets it: dot 4126.
// Claims:
//   1. no galaxy of the sky is drawn longer than half the screen's width at the galaxy's own focal: the dive's own sky, and
//      again with the web camera at the dive put level with each of five neighbours higher than the galaxy entered (made on
//      purpose, so the check holds whatever galaxy a dive happens to pass);
//   2. with the dive's own sky, rolling in at the sun with THEME off and on (a tinted ground): under a quarter of the screen is
//      ever lifted off the ground.
/*
 * Shares check-cyclical-dive's compiled folder; built with:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/cyclical/looks.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-dive-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const OUT = process.cwd() + '/Temp/cyclical-dive-out/backdrops';
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const L = require(OUT + '/cyclical/lift.js');
const WS = require(OUT + '/cyclical/websky.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { OMEGA_DEFAULT: CLASSIC } = require(OUT + '/cyclical/looks.js'); // the one default now (ONE LOOK); LUKE below overrides every setting that differed from the old CLASSIC
S.AUTO.on = false;

const [W, H] = [240, 135];
// Stand-ins for the site's dyes, one each, and white as white (the core Luke saw was white at 0.75).
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
palette.white = E.pixel(255, 255, 255);
const LUKE = { ...CLASSIC, theme: false, detail: 'high', cell: 6, minutes: 10, pbh: 'narrow', colours: 'mix', nebulae: 0, dust: 0 };
const DOT = Number(process.argv[2] ?? 3362);
const LIFTED = 40;
const MOST = 0.25;
const LONGEST = W / 2;
const T0 = C.CYCLE_EPOCH + 24 * 3600000 + 0.3 * 3600000;

/** Into dot DOT's galaxy from the web, as the reader rolls in over it; the omega state, its engine, values and screen. */
function dive(theme, ground) {
  let t = T0;
  S.CYCLICAL_CLOCK.now = () => t;
  const v = K.parseValues(CYCLICAL_DEF, { ...LUKE, theme });
  // (As the dive film rolls in, the way that met the bug: from the whole web, the pointer held where the dot was at the start.)
  let seed = 7919 + DOT + 'light'.length;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground };
  const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
  const frame = () => {
    t += 1000 / 60;
    e.step(s, v, env);
    px.fill(0);
    e.render(s, v, px, palette, env);
    // (The page's paint: the empty cells in the theme's ground.)
    if (ground !== 0) for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = ground;
  };
  const at = S.dotAt(s.cosmos, DOT, env);
  env.pointer.x = Math.min(W - 1, Math.max(0, at.x));
  env.pointer.y = Math.min(H - 1, Math.max(0, at.y));
  for (let j = 0; j < 6; j += 1) frame();
  for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
    e.action(s, 'wheel-in', v, env);
    for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) frame();
  }
  assert.equal(s.rung, 'galaxy', `rolled into dot ${DOT}'s galaxy`);
  assert.equal(s.dot, DOT, `the dive went into dot ${DOT} (it went into ${s.dot})`);
  assert.equal(s.phase?.place?.stage, 'unlit', `dot ${DOT}'s galaxy is UNLIT (it is ${s.phase?.place?.stage})`);
  return { s, e, v, env, px, frame, groundTop: Math.max(ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255) };
}

/** The sky skyOf makes for the dive, with the web camera's height as given (`height`), as dive.ts's skyNow makes it. */
function skyAt(s, env, height) {
  const cam = s.cosmos.root.cam;
  const web = { w: env.w, h: env.h, x: cam.x, y: cam.y, height };
  return WS.skyOf(s.cosmos.cycle, s.cosmos.rails, s.dot, web, s.galaxy.camera, (i) => S.webInkOf(s.cosmos, i), (i, zoom) => S.webOvalOf(s.cosmos, i, zoom));
}

// 1. The skies: the dive's own, and levelled with each of the five nearest neighbours that stand higher than the galaxy entered.
const skies = [];
const fails = [];
{
  const { s, env } = dive(false, 0);
  const cam = s.cosmos.root.cam;
  const lift = L.liftsOf(s.cosmos.cycle).lift;
  const height = L.heightOf(cam.z, cam.lift ?? lift[s.dot] ?? 0);
  skies.push({ name: 'the dive', sky: s.sky ?? [] });
  const higher = (s.sky ?? []).filter((g) => lift[g.dot] > lift[s.dot]).slice(0, 5);
  assert.ok(higher.length >= 3, `the galaxy entered has neighbours higher than it in its sky (${higher.length})`);
  for (const g of higher) {
    const level = lift[g.dot] + 1e-5;
    assert.equal(L.openAt(level), 1, 'the web is open at that height (the depth is height - lift)');
    skies.push({ name: `level with dot ${g.dot}`, sky: skyAt(s, env, level) });
  }
  void height;
  const focal = s.galaxy.camera.focal;
  for (const { name, sky } of skies) {
    const longest = Math.max(0, ...sky.map((g) => g.size * focal));
    const biggest = sky.reduce((a, g) => (g.size > a.size ? g : a), { size: 0, dot: -1 });
    console.log(`  1. ${name}: ${sky.length} galaxies in the sky, the longest ${longest.toFixed(1)} cells at focal ${focal.toFixed(0)} (dot ${biggest.dot})`);
    if (!(longest <= LONGEST)) fails.push(`1. ${name}: no galaxy of the sky drawn longer than ${LONGEST} cells (dot ${biggest.dot}: ${longest.toFixed(1)})`);
  }
}

// 2. The floor at the sun, THEME off and on.
// (The dive's own sky, as the reader meets it.)
for (const [theme, ground] of [[false, 0], [true, E.pixel(16, 12, 22)]]) {
  const run = dive(theme, ground);
  const { s, e, v, env, px, frame, groundTop } = run;
  const lifted = () => {
    let n = 0, all = 0;
    for (let y = 2; y < H; y += 4) for (let x = 2; x < W; x += 4) {
      const p = px[y * W + x];
      if (Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255) >= groundTop + LIFTED) n += 1;
      all += 1;
    }
    return n / all;
  };
  const seen = [];
  for (let k = 0; k < 30; k += 1) {
    const visit = s.galaxy?.visit;
    if (!visit || visit.planet >= 0) break;
    e.action(s, 'wheel-in', v, env);
    for (let j = 0; j < 7; j += 1) frame();
    if (s.galaxy?.visit && s.galaxy.visit.planet < 0) seen.push(lifted());
  }
  assert.ok(seen.length >= 10, `2. rolled in at a sun at least 10 times (${seen.length})`);
  const worst = Math.max(...seen);
  console.log(`  2. THEME ${theme ? 'ON ' : 'OFF'}, the dive's own sky: ${seen.length} rolls at a sun; the most of the screen lifted off the ground ${(worst * 100).toFixed(1)}% (each: ${seen.map((x) => Math.round(x * 100)).join(' ')})`);
  if (!(worst < MOST)) fails.push(`2. THEME ${theme ? 'on' : 'off'}: the floor stays the floor, under ${MOST * 100}% of the screen lifted at every roll (worst ${(worst * 100).toFixed(1)}%)`);
}
assert.equal(fails.length, 0, fails.join(' | '));
console.log('check-omega-light-void: no galaxy of the sky fills the screen; the void stays dark at a sun in an unlit galaxy, THEME off and on');
