/* eslint-disable */
// OMEGA's own steps without a page: the site's files read as they stand (or as they stood: `was`, a commit; or with a line spoiled: `spoil`), a universe at an hour, its galaxy, a flight to one of its worlds, and where the ball is in the picture.
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript'), { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..'), LIB = path.join(ROOT, 'app/lib');
// (A commit a shallow clone doesn't have is fetched first.)
const here = (rev) => { try { execFileSync('git', ['cat-file', '-e', `${rev}^{commit}`], { cwd: ROOT, stdio: 'ignore' }); } catch { execFileSync('git', ['fetch', '-q', '--depth', '1', 'origin', rev], { cwd: ROOT }); } };
const git = (rev, file) => here(rev) ?? execFileSync('git', ['show', `${rev}:${path.relative(ROOT, file).replace(/\\/g, '/')}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
/** The files that hold the hand-over: with `was` these are taken from that commit, everything else as it stands. */
const MINE = ['step-visit.ts', 'step-ground.ts'].map((n) => path.join(LIB, 'backdrops/starfieldplus', n));
const text = (file, o) => { let s = o.was && MINE.includes(file) ? git(o.was, file) : fs.readFileSync(file, 'utf8'); for (const [f, a, b] of o.spoil ?? []) if (file.endsWith(f)) { if (!s.includes(a)) throw new Error(`nothing to spoil in ${f}: ${a}`); s = s.replace(a, b); } return s; };
const made = new Map();
/** The site's `app/lib` for Node: each call gives modules of its own, so two trees never share a state. */
function tree(o = {}) {
  const cache = new Map(), load = (file) => {
    if (cache.has(file)) return cache.get(file).exports; const m = { exports: {} }; cache.set(file, m); const src = text(file, o); if (!made.has(src)) made.set(src, ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText.replaceAll('import.meta.url', '"file:///none.js"'));
    const need = (n) => { if (!n.startsWith('.')) return require(n); const b = path.resolve(path.dirname(file), n); for (const e of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(b + e)) return load(b + e); throw new Error(`${n} from ${file}`); };
    Function('exports', 'require', 'module', '__filename', '__dirname', made.get(src))(m.exports, need, m, file, path.dirname(file)); return m.exports; };
  return (n) => load(path.join(LIB, `${n}.ts`));
}
// (The page's own clock is the check's: a fixed step on at each reading, so a busy machine rolls the same road.)
let read = 0; performance.now = () => (read += 0.01);
/** `solids`: what stands on the page. The film's page had a bar along its foot, so its orbit had the ball's middle at row 121 of 270. */
const BAR = (w, h) => [{ x0: 0, y0: h - Math.round(h * 0.104), x1: w, y1: h }];
function open({ n = 523, f = 0.45, minutes = 60, w = 480, h = 270, solids = BAR(w, h), wheel = false, seed = 1, ...o } = {}) {
  const at = tree(o), O = at('backdrops/cyclical/dive'), S = at('backdrops/cyclical/sim'), C = at('backdrops/cyclical/cycle'), G = at('backdrops/cyclical/galaxies'), K = at('backdrops/knobs'), F = at('backdrops/starfieldplus/flights'), W = at('backdrops/starfieldplus/whereabouts'), FR = at('backdrops/starfieldplus/framing'), EW = at('backdrops/even-wheel'), { CYCLICAL_DEF } = at('backdrops/cyclical/def'), engine = O.omegaEngine;
  S.AUTO.on = false; EW.EVEN_WHEEL.on = wheel; let t = C.CYCLE_EPOCH + (n + f) * minutes * 60000; S.CYCLICAL_CLOCK.now = () => t; let r = seed; const random = () => { r = (Math.imul(r, 1664525) + 1013904223) | 0; return (r >>> 0) / 4294967296; };
  const v = K.parseValues(CYCLICAL_DEF, { minutes, detail: 'high', cell: 2 }), env = { w, h, pointer: null, solids, random, ground: 0 }, X = { at, v, env, engine, state: engine.init(env, v), w, h };
  X.step = (k = 1) => { for (; k > 0; k -= 1) { t += 1000 / 60; engine.step(X.state, v, env); } return X.state; };
  X.act = (a) => engine.action(X.state, a, v, env);
  const { DYES, pixelFromHex } = at('backdrops/engine'), themes = at('ui/themes'), palette = {}; for (const [k, hex] of Object.entries(themes.DYES)) { const name = k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (DYES.includes(name)) palette[name] = pixelFromHex(hex); }
  X.draw = () => { const px = new Uint32Array(w * h); engine.render(X.state, v, px, palette, env); return px; };
  X.galaxy = (seedOf) => { X.step(4); const c = X.state.cosmos, m = c.cycle.matter; let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (c.rails.matterIn[i] !== 1 && (seedOf === null || G.galaxySeed(c.u, c.n, m, i) === seedOf)) dot = i; if (dot < 0) throw new Error('its galaxy is not on the map'); S.centreOnDot(c, dot, 1e9); for (let k = 0; k < 400; k += 1) { if (k % 4 === 0 && X.state.rung === 'cosmos') X.act('wheel-in'); X.step(2); if (X.state.rung === 'galaxy') return X.state.seed; } throw new Error('never in it'); };
  X.values = () => O.galaxyValues(X.state, v);
  X.go = (system, planet) => { F.goTo(X.state.galaxy, system, X.values(), planet); };
  X.arrive = () => { for (let k = 0; k < 3000 && !(X.state.galaxy.visit?.arrive >= 1); k += 1) X.step(); return X.state.galaxy.visit; };
  /** The ball as the camera has it: its middle (cells), its radius (cells: its rim, by its true angle), how far off it is in its own radii, whether the ground's camera has it; the look, the upright and the place over the world. */
  X.ball = () => { const g = X.state.galaxy, vi = g.visit, c = g.camera; if (!vi || vi.planet < 0) return null; const gv = X.values(), T = { x: 0, y: 0, z: 0 }, to = W.visitTarget(g, vi, T), radius = FR.radiusOf(g, vi, gv), d = [to.x - c.x, to.y - c.y, to.z - c.z], q = Math.hypot(...d), z = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz, x = d[0] * c.rx + d[1] * c.ry + d[2] * c.rz, y = d[0] * c.ux + d[1] * c.uy + d[2] * c.uz, away = q / radius;
    return { x: w / 2 + (c.focal * x) / z, y: h / 2 - (c.focal * y) / z, r: away > 1 ? c.focal / Math.sqrt(away * away - 1) : Infinity, away, ground: !!vi.terrain, carrying: vi.carrying === true, look: [c.fx, c.fy, c.fz], tall: [c.ux, c.uy, c.uz], out: d.map((k) => -k / q), zoom: vi.zoom, shown: vi.shown, focal: c.focal }; };
  return X;
}
const angle = (a, b) => (2 * Math.asin(Math.min(1, Math.hypot(...a.map((x, k) => x - b[k])) / 2)) * 180) / Math.PI;
module.exports = { open, tree, ROOT, BAR, angle };
