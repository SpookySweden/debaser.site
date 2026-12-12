/*
 * T7 SPEED (R1206-09): the whole frame of the engine (a step and a picture, as the background thread runs it) with the
 * ground under TERRAIN's camera (features.terrain), at 456 x 256 cells (1366 x 768), over a rocky world with air, at 1.03,
 * 1.01, 1.005 and 1.002 radii: the measure behind DESCENT's ceilings (SPEC-starfield-descent.md: 9.39 ms median, 95% under
 * 12 ms, alone on SERVER). Settled first (rivers baked, nothing wanted or stale), then 3 rounds of 600 frames with the land
 * turning under the camera.
 *
 *   node Temp/terrain/frame-one.cjs [compiled folder (none: compiles app/lib as it stands)] [--quick] [--noglow] heights...
 */
const path = require('node:path');
const args = process.argv.slice(2);
const quick = args.includes('--quick');
const named = args.find((a) => !a.startsWith('--') && Number.isNaN(Number(a)));
const given = named === undefined ? path.join(__dirname, '..', 'terrain-frame-out') : path.resolve(named);
if (named === undefined) {
  const L = path.join(__dirname, '..', '..', 'app', 'lib');
  const P = ['bodies', 'layers', 'air', 'sim', 'def', 'universe'].map((n) => path.join(L, 'backdrops', 'starfieldplus', n + '.ts'));
  const tsc = path.join(__dirname, '..', '..', 'node_modules', 'typescript', 'bin', 'tsc');
  // (Its type errors are tsc's own business elsewhere; the files are written all the same.)
  require('node:child_process').spawnSync(process.execPath, [tsc, ...P, path.join(L, 'backdrops', 'engine.ts'), path.join(L, 'backdrops', 'knobs.ts'), path.join(L, 'ui', 'themes.ts'), '--outDir', given, '--rootDir', L, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
}
const OUT = require('node:fs').existsSync(path.join(given, 'backdrops')) ? path.join(given, 'backdrops') : given;
const heights = args.map(Number).filter((n) => n > 1);
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const T = require(path.join(OUT, 'starfieldplus/terrain/index.js'));
// SURFACE SKY's cost: --nocover draws the sky from below as it was before it.
if (args.includes('--nocover') && T.SKYCOVER) T.SKYCOVER.on = false;
const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const DEF = require(path.join(OUT, 'starfieldplus/def.js')).STARFIELD_PLUS_DEF;
// terrainDraw's own share, timed where sim.ts reads it.
const GLOBE = require(path.join(OUT, 'starfieldplus/terrain/globe.js'));
let landMs = 0;
const landDraw = GLOBE.terrainDraw;
GLOBE.terrainDraw = (...a) => {
  const t = performance.now();
  const out = landDraw(...a);
  landMs += performance.now() - t;
  return out;
};
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const [W, H] = [456, 256];
const env = { w: W, h: H, pointer: null, solids: [], random: Math.random };
const values = K.parseValues(DEF, { ...DEF.defaults, ...(args.includes('--noglow') || args.includes('--skip') ? { afterglow: 0 } : {}), ...(args.includes('--skip') ? { orbits: 0 } : {}) });
// --high: this run ahead of the machine's other work (it shares the machine's memory all the same).
if (args.includes('--high')) require('node:os').setPriority(-14);
const engine = ST.starfieldplusEngine;
const s = engine.init(env, values);
s.features.terrain = true;
const px = new Uint32Array(W * H);
// The land's own time (terrainDraw) and the rest, split for the report.
const step = () => engine.step(s, values, env);
const picture = () => ST.renderStars(s, values, px, palette, env);
for (let n = 0; n < 30; n += 1) step();
const rocky = (k, i, planet) => planet.radius <= 0.36 && C.airOf(planet.radius, planet.tone) > 0 && T.terrainWorld(T.makeTerrainState(), s.systems, k, i) !== null;
let found = false;
for (let n = 0; n < 250 && !found; n += 1) {
  engine.action(s, n === 0 ? 'nearest' : 'next', values, env);
  const k = s.visit.system;
  const p = s.systems[k].planets.findIndex((planet, i) => i < Math.round(values.planets) && rocky(k, i, planet));
  if (p < 0) continue;
  for (let m = 0; m < 300; m += 1) step();
  for (let m = 0; m <= p; m += 1) engine.action(s, 'follow', values, env);
  for (let m = 0; m < 300; m += 1) step();
  found = s.visit.planet === p;
}
for (let n = 0; n < 400 && ST.terrainAway(s) === null; n += 1) {
  engine.action(s, 'wheel-in', values, env);
  for (let m = 0; m < 12; m += 1) step();
}
if (ST.terrainAway(s) === null) throw new Error('never came under the terrain camera');
const at = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))];
let bad = 0;
for (const away of heights.length > 0 ? heights : [1.03, 1.01, 1.005, 1.002]) {
  const c = s.visit.terrain.c;
  const hold = () => {
    // The height held there (the camera's own springs left nothing to do): its log height, where it is and where it goes.
    for (const key of Object.keys(c)) if (/^lh/.test(key)) c[key] = /V$|Vel$/.test(key) ? 0 : Math.log(away - 1);
  };
  hold();
  const baking = () => [...s.terrain.seen.values()].some((seen) => !seen.tiles.rivers.baked || seen.tiles.wanted.length > 0 || seen.tiles.stale.length > 0);
  for (let n = 0; n < 300; n += 1) {
    hold();
    step();
    picture();
    for (const seen of s.terrain.seen.values()) T.bakeSome(seen.tiles, s.clock, Infinity, () => 0, s.terrain.frame);
    if (n > 60 && !baking()) break;
  }
  const took = [];
  const steps = [];
  const lands = [];
  const cpu0 = process.cpuUsage();
  for (let n = 0; n < (quick ? 200 : 1800); n += 1) {
    hold();
    landMs = 0;
    const t0 = performance.now();
    step();
    const t1 = performance.now();
    picture();
    const t2 = performance.now();
    took.push(t2 - t0);
    steps.push(t1 - t0);
    lands.push(landMs);
  }
  const cpu = process.cpuUsage(cpu0);
  const cpuEach = (cpu.user + cpu.system) / 1000 / took.length;
  if (args.includes('--tail')) {
    const order = took.map((t, n) => n).sort((a, b) => took[b] - took[a]).slice(0, Math.floor(took.length * 0.06));
    const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
    console.log(`  the slowest 6%: land ${mean(order.map((n) => lands[n])).toFixed(2)} of ${mean(order.map((n) => took[n])).toFixed(2)}; all: land ${mean(lands).toFixed(2)} of ${mean(took).toFixed(2)}; frames ${order.slice(0, 40).sort((a, b) => a - b).join(' ')}`);
  }
  lands.sort((a, b) => a - b);
  took.sort((a, b) => a - b);
  steps.sort((a, b) => a - b);
  const [mid, p95] = [at(took, 0.5), at(took, 0.95)];
  const pass = mid <= 9.39 && p95 <= 12;
  if (!pass) bad += 1;
  console.log(`${away} (really ${ST.terrainAway(s).toFixed(4)}): whole frame ${mid.toFixed(2)} ms, 95% within ${p95.toFixed(2)} (the land ${at(lands, 0.5).toFixed(2)}, the step ${at(steps, 0.5).toFixed(2)}, quickest tenth ${at(took, 0.1).toFixed(2)}; processor time ${cpuEach.toFixed(2)} a frame) ${pass ? 'inside' : 'OVER'} 9.39 / 12`);
}
process.exitCode = bad > 0 ? 1 : 0;
