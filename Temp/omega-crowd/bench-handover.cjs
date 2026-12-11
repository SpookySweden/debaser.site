// Measures (asserts nothing): the hand-over from the cosmos into a galaxy, one copy of app/lib against another, turn about in one
// process at raised priority. Run alone, on SERVER, through heavy-step:
//   node Temp/omega-crowd/bench-handover.cjs <folder with the old app/lib> <folder with the new app/lib>
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
setTimeout(() => process.exit(3), 8 * 60_000).unref();
os.setPriority(0, os.constants.priority.PRIORITY_HIGH);

function tree(root) {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const near = Module.createRequire(file);
    const req = (spec) => {
      if (!spec.startsWith('.')) return near(spec);
      const base = path.resolve(path.dirname(file), spec);
      for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
      throw new Error(`cannot resolve ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  };
  const of = (...p) => load(path.join(root, 'app', 'lib', 'backdrops', ...p));
  const [E, K, O, S, C, G, D] = [of('engine.ts'), of('knobs.ts'), of('cyclical', 'dive.ts'), of('cyclical', 'sim.ts'), of('cyclical', 'cycle.ts'), of('cyclical', 'galaxies.ts'), of('cyclical', 'def.ts')];
  // As Temp/check-cyclical-dive.cjs sets it up.
  S.AUTO.on = false;
  const real = C.CYCLE_EPOCH + 24 * 3600e3 + Math.round(0.3 * 3600e3);
  S.CYCLICAL_CLOCK.now = () => real;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  return { O, S, G, palette, values: K.parseValues(D.CYCLICAL_DEF, { twinkle: 0 }) };
}

const W = 455;
const H = 256;
function dive(t, kind, skip) {
  const { O, S, G, palette, values } = t;
  const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
  const state = O.omegaEngine.init(env, values);
  const { u, n: cycleN, cycle } = state.cosmos;
  let dot = -1;
  for (let i = 0, left = skip; i < cycle.matter.n && dot < 0; i += 1) {
    const seed = G.galaxySeed(u, cycleN, cycle.matter, i);
    if (seed !== G.HOME_SEED && G.specOfDot(cycle, cycle.matter, i, seed).kind === kind && left-- === 0) dot = i;
  }
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  const px = new Uint32Array(W * H);
  for (let n = 0; n < 6; n += 1) {
    O.omegaEngine.step(state, values, env);
    O.omegaEngine.render(state, values, px, palette, env);
  }
  let t0 = performance.now();
  O.omegaEngine.action(state, 'wheel-in', values, env);
  const press = performance.now() - t0;
  const times = [];
  while (state.rung === 'in' && times.length < 200) {
    t0 = performance.now();
    O.omegaEngine.step(state, values, env);
    px.fill(0);
    O.omegaEngine.render(state, values, px, palette, env);
    times.push(performance.now() - t0);
  }
  return { press, times };
}
const of = (t, q) => [...t].sort((a, b) => a - b)[Math.min(t.length - 1, Math.floor(t.length * q))].toFixed(2);
const sides = process.argv.slice(2, 4).map((root) => ({ t: tree(path.resolve(root)), root }));
console.log(`${os.hostname()} ${os.cpus()[0].model}`);
for (const s of sides) dive(s.t, 'spiral', 9); // (warmed up.)
for (const kind of ['spiral', 'giant', 'dwarf']) {
  const got = sides.map(() => ({ press: [], times: [] }));
  for (let run = 0; run < 8; run += 1) {
    for (const k of run % 2 === 0 ? [0, 1] : [1, 0]) {
      const d = dive(sides[k].t, kind, run);
      got[k].press.push(d.press);
      got[k].times.push(...d.times);
    }
  }
  got.forEach((g, k) => console.log(`${kind.padEnd(6)} ${k === 0 ? 'old' : 'new'}: ${g.times.length} frames, median ${of(g.times, 0.5)} ms, 95th ${of(g.times, 0.95)}, worst ${of(g.times, 1)}; the press itself (the galaxy made) median ${of(g.press, 0.5)}, worst ${of(g.press, 1)}`));
}
