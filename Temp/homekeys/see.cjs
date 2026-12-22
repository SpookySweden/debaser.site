// HOME's LIFE and ENTROPY keys drawn at Luke's setup (600 x 323 cells, CYCLE 10, DETAIL HIGH, the real dyes), in process: into
// HOME by the wheel, then a picture of each moment, and what the keys add to a frame. Pictures: beside its compiled code, out/homekeys-*.png.
//   node Temp/homekeys/see.cjs [--no-build]
const fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT_DIR = path.join(__dirname, 'out');
if (!process.argv.includes('--no-build')) {
  const lib = path.join(ROOT, 'app', 'lib');
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
    ...['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/looks.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
    '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
}
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const G = require(OUT + '/cyclical/galaxies.js'), E = require(OUT + '/engine.js'), CO = require(OUT + '/cyclical/cosmology.js'), B = require(OUT + '/cyclical/sandbox.js');
const SH = require(OUT + '/cyclical/home-show.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { OMEGA_DEFAULT } = require(OUT + '/cyclical/looks.js');
const SF = require(OUT + '/starfieldplus/sim.js'), U = require(OUT + '/starfieldplus/universe.js');
const sharp = require('sharp');
S.AUTO.on = false;
const [W, H] = [600, 323];
let t = 0;
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;
const v = K.parseValues(CYCLICAL_DEF, { ...OMEGA_DEFAULT, minutes: 10, detail: 'high' });
let seed = 4242;
const random = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const tokens = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8');
const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(new RegExp(`--dye-${name}: (#[0-9a-f]{6})`, 'i').exec(tokens)?.[1] ?? '#ffffff')]));
function homeDot(ms) {
  t = ms;
  const env = { w: W, h: H, pointer: null, solids: [], random, ground: 0 };
  const st = O.omegaEngine.init(env, v);
  O.omegaEngine.step(st, v, env);
  const { matter } = st.cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (st.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(st.cosmos.u, st.cosmos.n, matter, i) === G.HOME_SEED) return i;
  return -1;
}
let T0 = -1, DOT = -1;
for (let n = 1086; n < 1130 && T0 < 0; n += 1) for (const share of [0.4, 0.5]) if (T0 < 0) {
  const ms = C.CYCLE_EPOCH + (n + share) * 600000, d = homeDot(ms);
  if (d >= 0) [T0, DOT] = [ms, d];
}
t = T0;
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
require(OUT + '/cyclical/darkmatter.js').pourOf(s.cosmos.cycle, 1e9);
const raw = () => { t += 1000 / 60; e.step(s, v, env); e.render(s, v, px, palette, env); };
const there = S.dotAt(s.cosmos, DOT, env);
[env.pointer.x, env.pointer.y] = [there.x, there.y];
for (let j = 0; j < 6; j += 1) raw();
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) { e.action(s, 'wheel-in', v, env); for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) raw(); }
[env.pointer.x, env.pointer.y] = [W / 2, H / 2];
const g = s.galaxy;
raw();
for (let j = 0; j < 1200 && (g.visit === null || g.visit.arrive < 1 || g.visit.behind === true); j += 1) raw();
console.log('rung', s.rung, 'HOME', s.seed === G.HOME_SEED, 'scale', O.scaleOf(s), 'zoom', g.visit?.zoom.toFixed(1));
const save = async (name) => {
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < px.length; i += 1) { buf[i * 3] = px[i] & 255; buf[i * 3 + 1] = (px[i] >>> 8) & 255; buf[i * 3 + 2] = (px[i] >>> 16) & 255; }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).resize(W * 3, H * 3, { kernel: 'nearest' }).png().toFile(path.join(OUT_DIR, `homekeys-${name}.png`));
};
// The clock put at a share of this cycle, as the dragged scale puts it.
const scrub = (f) => { const c = s.cosmos.root.sandbox.clock; s.cosmos.root.sandbox.clock = B.setPace(B.scrubTo(c, t, B.momentAt(c, t, 10, f)), t, B.HOUR_S, 10); };
const counts = () => JSON.stringify(SH.shownCount(e.meters(s, v, env)));
module.exports = { O, S, SH, CO, e, s, v, env, px, palette, raw, save, scrub, counts, g, W, H };
if (require.main === module) (async () => {
  await save('off');
  for (const [show, at] of [['life', [55e6, 80e6, 125e6, 200e6, 1e9]], ['entropy', [20e6, 60e6, 2e10, 5e10]]]) {
    e.action(s, SH.showAction(show), v, env);
    for (const years of at) { scrub(CO.fOfYears(years)); raw(); console.log(show, years / 1e6, 'Myr', counts()); await save(`${show}-${years / 1e6}`); }
  }
  // A sun followed (its worlds drawn at their true distances): at GALAXY scale, then from SYSTEM in, where the worlds are ringed.
  const three = async (view) => {
    scrub(CO.fOfYears(1e9));
    for (let j = 0; j < 30; j += 1) raw();
    for (const show of ['off', 'life', 'entropy']) { e.action(s, SH.showAction(show), v, env); e.render(s, v, px, palette, env); await save(`${view}-${show}`); }
    const k = g.visit?.system ?? -1;
    const c = SF.galaxyCameraOf(g);
    const at = k < 0 ? null : U.project(c, g.systems[k].x + g.sb.off[k * 3], g.systems[k].y + g.sb.off[k * 3 + 1], g.systems[k].z + g.sb.off[k * 3 + 2], W, H, { sx: 0, sy: 0, depth: 0 });
    console.log(view, 'scale', O.scaleOf(s), 'sun', k, at === null ? 'none' : `at ${at.sx.toFixed(0)},${at.sy.toFixed(0)} of ${W}x${H}`, counts());
  };
  e.action(s, SH.showAction('off'), v, env);
  e.action(s, 'next', v, env);
  for (let j = 0; j < 1500 && (g.visit === null || g.visit.heart !== undefined || g.visit.spot !== undefined || g.visit.arrive < 1); j += 1) raw();
  for (let k = 0; k < 40 && O.scaleOf(s) !== 1; k += 1) { e.action(s, 'wheel-out', v, env); for (let j = 0; j < 20; j += 1) raw(); }
  await three('followed');
  for (let k = 0; k < 120 && O.scaleOf(s) < 2; k += 1) { e.action(s, 'wheel-in', v, env); for (let j = 0; j < 12; j += 1) raw(); }
  for (let j = 0; j < 120; j += 1) raw();
  await three('system');
})();
