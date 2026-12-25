/*
 * NEBULA BODY: OMEGA's own code, wheel to last dot, with no browser, and any line of it swapped on the way in (so one cause can be
 * taken out or left alone and the same journey flown again). Nothing in the site's code is changed.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');

/**
 * `NEBULAE/loader.cjs`, with swaps: [file ending, text, text instead]. A text that is not there is an error, never a silent pass.
 * `watch`: A TRUE STOPWATCH, for times (a film keeps the told clock, which is the same every time). Within a picture the page's clock runs as the real one does, so the page sees how long its own work takes and stops where a browser's would; from one picture to the next it goes on by the told time (`tick`), so the
 * way does not hang on how quick the computer is. `aside(work)`: what the page does not do itself (its helper's work, in this same process here) stands outside it.
 */
function loader(root, swaps = [], { watch = false } = {}) {
  const lib = path.join(root, 'app', 'lib');
  // (`watch`: this lane's own; else the loaders' one stopwatch, where a bench that TIMES sets globalThis.__timing first: see there.)
  const clock = require('../NEBULAE/stopwatch.cjs').stopwatch();
  let t = 1000;
  const real = () => Number(process.hrtime.bigint()) / 1e6;
  let from = real();
  const performance = { now: watch ? () => t + (real() - from) : clock.now, mark() {}, measure() {} };
  const RealDate = Date;
  const NOW = RealDate.UTC(2026, 11, 22, 8);
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(FakeDate.now()); }
    static now() { return NOW + (watch ? performance.now() : clock.told()); }
  }
  let seed = 7;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const [end, was, is] of swaps) {
      if (!file.replace(/\\/g, '/').endsWith(end)) continue;
      if (!code.includes(was)) throw new Error(`swap: "${was.slice(0, 60)}" is not in ${end}`);
      code = code.replace(was, () => is);
    }
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(path.dirname(file), spec);
      for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f);
      throw new Error(`cannot resolve ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', 'performance', 'Date', `${js}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, performance, FakeDate);
    return mod.exports;
  };
  return { of: (rel) => load(path.join(lib, 'backdrops', ...rel.split('/'))), tick: watch ? (ms) => { t += ms; from = real(); } : clock.tick, now: () => performance.now(), aside: (work) => { const at = real(); work(); from += real() - at; } };
}

const N = 'starfieldplus/nebulae.ts';
/** The live clouds' causes, one swap each: with it in, that cause is gone. */
const CURES = {
  // 1. The clouds drawn away from you (and so shrunk) as you near any star.
  drawnoff: [[N, 'const CLOUD_OFF = 0.42;', 'const CLOUD_OFF = 0;'], [N, "const left = c.kind === 'dark' ? Math.max(0, 1 - 3 * along) : 1 - along * (1 - smooth(c.r, c.r * 1.3, off));", 'const left = 1;']],
  // 2. The hollow round the sun you follow, held to a share of the SCREEN's width.
  hollow: [[N, '      hollow = Math.min(w * (beside ? HOLLOW.most : HOLLOW.least), Math.max(system, great)) / step;', '      hollow = 0;']],
  // 3. The gas opening round the camera: clear air, thicker far walls, thinner within.
  opening: [[N, 'const inside = 1 - smooth(0.35, 1.15, p.away / cloud.r);', 'const inside = 0;'], [N, 'const about = 1 - smooth(0.9, 1.5, p.away / cloud.r);', 'const about = 0;'], [N, 'const wall = 1 + 0.5 * about + 1.2 * (1 - smooth(0.1, 0.45, p.away / cloud.r));', 'const wall = 1;']],
  // 4. The old picture slid about while the new one is made over four pictures, then swapped.
  shared: [[N, 'export const SHARE = { on: true,', 'export const SHARE = { on: false,'], [N, 'const KEEP = { times: 3, cells: 0.6 };', 'const KEEP = { times: 0, cells: 0 };']],
  // 5. How fine its noise is, by how near you are and by which grid it fell on.
  fineness: [[N, 'const small = Math.max(0.35, clamp01((texel * 2.4) / step));', 'const small = 1;'], [N, 'const COARSE_FROM = 150;', 'const COARSE_FROM = 1e9;'], [N, 'export const MOST_SAMPLES = 14_000;', 'export const MOST_SAMPLES = 1e9;']],
  // 6. Its noise streaming, in whichever cloud is nearest, and the slow stirring of all.
  streaming: [[N, 'const stir = look.clock * 0.004;', 'const stir = 0;'], [N, 'const flow = look.flow !== undefined && look.flow !== null && cloud === flowing && look.flow.moving ? look.flow : null;', 'const flow = null as { wake: Wake } | null;']],
  // 7. The colour and the thinning laid round the followed sun, a share of the SCREEN wide.
  bloom: [[N, "if (look.sun !== undefined && look.sun !== null && looking() === null) layBloom(w, h, camera, look.sun);", '']],
};
/**
 * THE CURE PROPOSED for today's clouds (not one cause taken out, but what stands in its place):
 * `stay`: night dims a cloud where it is, and only once you are really at a star; nothing is moved or shrunk. At rest by a star: as today.
 * `ownhollow`: a cloud's hollow is its own: round its own brightest sun, so big in the cloud, whoever looks and wherever they are going.
 */
const MENDS = {
  stay: [
    [N, 'const { along } = farNow;\n  if (along <= 0) return clouds;', 'const along = smooth(0.5, 1, farNow.along);\n  if (along <= 0) return clouds;'],
    [N, 'const by = awayBy(along, off) ** CLOUD_OFF;', 'const by = 1;'],
    [N, "c.kind === 'dark' ? Math.max(0, 1 - 3 * along)", "c.kind === 'dark' ? 1 - along"],
  ],
  ownhollow: [
    [N, 'const blown = mine ?? (within >= 0 ? look.suns?.[within] : null) ?? null;', 'const blown = within >= 0 ? look.suns?.[within] ?? null : null;'],
    [N, 'if (blown !== null && (mine !== null || p.bend === 0)) {', 'if (blown !== null && p.bend === 0) {'],
    [N, 'hollow = Math.min(w * (beside ? HOLLOW.most : HOLLOW.least), Math.max(system, great)) / step;', 'hollow = Math.max(0 * system, great) / step;'],
  ],
  /** The heart's bending comes in from nothing, not at a line. */
  softbend: [[N, 'if (bend < 0.03) bend = 0;', 'bend = Math.max(0, (bend - 0.03) / 0.97);']],
  // (Two suspects, tried apart: `nobend` was the cause of the one jump left with all the others gone; `onesun` was not. `ownhollow` was tried and is worse than no hollow.)
  nobend: [[N, 'if (bend < 0.03) bend = 0;', 'bend = 0;']],
  onesun: [[N, 'const within = dark ? -1 : sunWithin(cloud, look);', 'const within = -1;']],
};
/** NEBULAE 3's. */
const CURES3 = {
  drawnoff: [['starfieldplus/draw-gas.ts', 'awayBy(farNow.along, off) ** 0.42;', '1;']],
};

/** A spiral of OMEGA's, reached as a visitor reaches it (as `NEBULAE/fly.cjs` `home`, from the web of galaxies in; `watch` sees each picture of the way). */
function home(L, { ground = [3, 7, 5], w, h, minute = 24, cycle = 60, which = 0, changes = {}, watch = null, first = false, n = 24, dot: asked = -1 }) {
  const E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts');
  const def = L.of('cyclical/def.ts').CYCLICAL_DEF, engine = O.omegaEngine, clock = { ms: 0 };
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((minute / 60) * cycle * 60_000) + clock.ms;
  // (`n`, `dot`: a cycle by its number and a galaxy by its own, as a ride on the page says them.)
  if (n !== 24) S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (n + minute / 60) * cycle * 60_000 + clock.ms;
  S.AUTO.on = false;
  const v = K.parseValues(def, { detail: 'high', minutes: cycle, ...changes });
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: E.pixel(...ground) };
  const D = require('../NEBULAE/png.cjs').dyes();
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
  const px = new Uint32Array(w * h), state = engine.init(env, v);
  const p = {
    L, P, O, S, state, v, env, px, clock, act: (a) => engine.action(state, a, v, env), sky: () => state.galaxy ?? state, gv: () => O.galaxyValues(state, v),
    step: (ms = 16) => { L.tick(ms); clock.ms += ms; engine.step(state, v, env); }, draw: () => engine.render(state, v, px, palette, env), keep: () => Uint32Array.from(px, (c) => ((c & 0xffffff) === 0 ? env.ground : c)),
  };
  p.draw();
  p.step();
  const G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts'), m = state.cosmos.cycle.matter;
  let dot = asked, left = which;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (state.cosmos.rails.matterIn[i] === 1) continue;
    // (`first`: SHIPPER's own galaxy, the first with matter past the first fifth, whatever it is.)
    if (first) { if (i >= Math.floor(m.n / 5)) dot = i; continue; }
    const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, m, i);
    if (seed === G.HOME_SEED || G.specOfDot(state.cosmos.cycle, m, i, seed).kind !== 'spiral') continue;
    const life = F.stageOf(F.fateOf(F.fateAt(state.cosmos.cycle, i, F.newFate())), minute / 60);
    if (life.stage !== 'burning' || life.age > 0.45) continue;
    if (left-- === 0) dot = i;
  }
  if (dot < 0) throw new Error('no such spiral at this minute');
  p.dot = dot;
  S.centreOnDot(state.cosmos, dot, watch === null ? S.ZOOM.most : S.ZOOM.most / 6);
  if (watch !== null) for (let k = 0; k < 40; k += 1) { p.step(1000 / 60); watch(p); }
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) {
    if (k === 0 || (watch !== null && k % 10 === 0)) p.act('wheel-in');
    p.step(1000 / 60);
    if (watch !== null) watch(p);
  }
  if (state.rung !== 'galaxy') throw new Error('never reached the galaxy: ' + state.rung);
  for (let k = 0; k < 60; k += 1) { p.step(1000 / 60); if (watch !== null) watch(p); }
  return p;
}
/** Turns the visit to look at a place. */
function lookAt(p, to, turn = 0, rise = 0) {
  const g = p.sky(), s = g.systems[g.visit.system];
  const [x, y, z] = [to.x - s.x, to.y - s.y, to.z - s.z];
  Object.assign(g.visit, { yaw: Math.atan2(x, z) + turn, pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(y, Math.hypot(x, z)) + rise)) });
  delete g.visit.aside;
}
module.exports = { ROOT, CURES: { ...CURES, ...MENDS }, CAUSES: Object.keys(CURES), CURES3, home, loader, lookAt };
