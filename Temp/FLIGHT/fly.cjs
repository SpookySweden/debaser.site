/*
 * FLIGHT SPEED: the flights themselves, one list for the clock (`time.cjs`), the pictures (`same.cjs`) and the counts (`count.cjs`).
 * A tree's TypeScript is loaded with a clock and a dice of our own (as `SPLIT-OMEGA/same-sky.cjs`), so a flight is the same flight every time.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');

/** `change(file, code)`: a plant, or a counter put into a copy of the text as it is read. */
function loader(root, change = (_, code) => code) {
  // (Whole, or a file asked for by hand and by another file is two files.)
  const lib = path.resolve(root, 'app', 'lib');
  let t = 1000;
  const performance = { now: () => (t += 0.001), mark() {}, measure() {} };
  const RealDate = Date;
  const NOW = RealDate.UTC(2026, 11, 22, 8);
  class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW + t); } static now() { return NOW + t; } }
  let seed = 7;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const code = change(path.relative(path.join(lib, 'backdrops'), file).replace(/\\/g, '/'), fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f); throw new Error(`cannot resolve ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'performance', 'Date', `${js}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, performance, FakeDate);
    return mod.exports;
  };
  return { of: (rel) => load(path.join(lib, 'backdrops', ...rel.split('/'))), tick: (ms) => { t += ms; } };
}

/** The laptop's page is 1536 x 864: so many dots at DOT SIZE 4 and 5. */
const SIZES = { 4: [384, 216], 5: [308, 173] };

/** name: [the galaxy's kind, how far, from where, DOT SIZE, DETAIL, the minute of the hour, which galaxy of that kind]. */
const FLIGHTS = {
  'spiral short': ['spiral', 'short', 'mid', 4, 'high'],
  'spiral long': ['spiral', 'long', 'mid', 4, 'high'],
  'spiral heart': ['spiral', 'through', 'mid', 4, 'high'],
  'spiral rim': ['spiral', 'short', 'rim', 4, 'high'],
  'spiral long 5': ['spiral', 'long', 'mid', 5, 'high'],
  'spiral long auto': ['spiral', 'long', 'mid', 4, 'auto'],
  'spiral old': ['spiral', 'long', 'mid', 4, 'high', 36],
  'spiral other': ['spiral', 'long', 'rim', 4, 'high', 24, 1],
  'round short': ['round', 'short', 'mid', 4, 'high'],
  'round long': ['round', 'long', 'mid', 4, 'high'],
  'round heart': ['round', 'through', 'mid', 4, 'high'],
  'round rim': ['round', 'short', 'rim', 4, 'high'],
  'round long 5': ['round', 'long', 'mid', 5, 'high'],
  'round short auto': ['round', 'short', 'mid', 5, 'auto'],
};
/**
 * For the proof alone (`same.cjs`), not timed: the same flights with the camera thrown to another way at every picture, a jump each time at full speed;
 * `wide`: through a lens so many times as wide.
 */
const THROWN = { 'spiral heart thrown': ['spiral heart', 1], 'round heart thrown': ['round heart', 1], 'spiral heart wide': ['spiral heart', 0.3], 'round long wide': ['round long', 0.3] };

/** OMEGA, into a galaxy of that kind, come to rest at the first star; `p.leave()` sets off for the second. */
function home(L, name) {
  const [kind, how, where, cell, detail, minute = 24, which = 0] = FLIGHTS[THROWN[name]?.[0] ?? name];
  const [w, h] = SIZES[cell];
  const E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts');
  const engine = O.omegaEngine;
  let ms = 0;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + minute * 60_000 + ms;
  S.AUTO.on = false;
  const v = K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail, cell });
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: E.pixel(3, 7, 5) };
  const palette = Object.fromEntries(E.DYES.map((dye, n) => [dye, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const pixels = new Uint32Array(w * h);
  const state = engine.init(env, v);
  const p = { v, env, pixels, state, sky: () => state.galaxy ?? state, step: () => { L.tick(16); ms += 16; engine.step(state, v, env); }, draw: () => engine.render(state, v, pixels, palette, env) };
  p.draw();
  p.step();
  const m = state.cosmos.cycle.matter;
  let dot = -1, left = which;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (state.cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, m, i);
    if (seed === G.HOME_SEED) continue;
    const is = G.specOfDot(state.cosmos.cycle, m, i, seed).kind;
    if (is !== (kind === 'spiral' ? 'spiral' : 'giant')) continue;
    const life = F.stageOf(F.fateOf(F.fateAt(state.cosmos.cycle, i, F.newFate())), minute / 60);
    if (life.stage !== (minute > 30 || kind === 'round' ? 'fading' : 'burning') || (kind === 'spiral' && minute <= 30 && life.age > 0.45)) continue;
    if (left-- === 0) dot = i;
  }
  if (dot < 0) throw new Error(`no ${kind} galaxy at minute ${minute}`);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) p.step();
  if (state.rung !== 'galaxy') throw new Error('never reached the galaxy');
  const g = p.sky(), gv = () => O.galaxyValues(state, v);
  // DETAIL AUTO as a slow machine has it: every step let go (`auto-near.ts` STEPS, its last).
  if (detail === 'auto') Object.assign(g.gov, { level: 4, night: 0.25 });
  // The two stars: by how far out the first is (of all of them, in order), and how far off, or whether the line passes the middle.
  const out = g.systems.map((s, k) => [Math.hypot(s.x, s.y, s.z), k]).sort((a, b) => a[0] - b[0]);
  const from = out[Math.floor(out.length * (where === 'rim' ? 0.97 : 0.55))][1], a = g.systems[from];
  const off = (s) => Math.hypot(s.x - a.x, s.y - a.y, s.z - a.z);
  const others = g.systems.map((s, k) => [off(s), k]).filter(([, k]) => k !== from).sort((x, y) => x[0] - y[0]);
  const passes = ([d, k]) => { const s = g.systems[k]; const t = -((s.x - a.x) * a.x + (s.y - a.y) * a.y + (s.z - a.z) * a.z) / (d * d); return t < 0.3 || t > 0.7 ? Infinity : Math.hypot(a.x + (s.x - a.x) * t, a.y + (s.y - a.y) * t, a.z + (s.z - a.z) * t); };
  const to = how === 'short' ? others[4][1] : how === 'long' ? others[Math.floor(others.length * 0.8)][1] : [...others].sort((x, y) => passes(x) - passes(y))[0][1];
  P.goTo(g, from, gv());
  for (let k = 0; k < 900 && !(g.visit?.arrive >= 1); k += 1) p.step();
  // (Close to the first star, as somebody who looks at it is, and looking to where the way goes.)
  g.visit.zoom = g.visit.shown = 0.05;
  for (let k = 0; k < 30; k += 1) p.step();
  p.far = off(g.systems[to]);
  p.kind = kind;
  p.leave = () => { P.goTo(g, to, gv()); p.frames = Math.round(g.visit.seconds * 60); };
  const thrown = THROWN[name];
  if (thrown !== undefined) {
    const { galaxyCameraOf, setGalaxyCamera } = L.of('starfieldplus/whereabouts.ts'), { newCamera, aimCamera } = L.of('starfieldplus/universe.ts');
    const step = p.step;
    let k = 0;
    p.step = () => {
      step();
      const c = galaxyCameraOf(g, newCamera());
      k += 1;
      c.yaw += k * 2.399963;
      c.pitch = 1.45 * Math.sin(k * 1.7);
      c.focal *= thrown[1];
      aimCamera(c);
      setGalaxyCamera(g, c);
    };
  }
  return p;
}
module.exports = { loader, home, FLIGHTS, THROWN, ROOT };
