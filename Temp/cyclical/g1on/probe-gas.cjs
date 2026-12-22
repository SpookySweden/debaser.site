// Is the gas colour worth its cost (2026-12-19)? How many web galaxies it touches, how far their gas differs, what a first look
// at one costs, and how far apart two dots would look. Reads only; run through heavy-step.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..', '..');
const B = path.join(ROOT, 'app', 'lib', 'backdrops');
const loaded = new Map();
const load = (file) => {
  if (loaded.has(file)) return loaded.get(file).exports;
  const mod = { exports: {} };
  loaded.set(file, mod);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (s) => { if (!s.startsWith('.')) return require(s); const b = path.resolve(path.dirname(file), s); return load(fs.existsSync(b + '.ts') ? b + '.ts' : path.join(b, 'index.ts')); });
  return mod.exports;
};
const S = load(path.join(B, 'cyclical', 'sim.ts'));
const P = load(path.join(B, 'cyclical', 'places.ts'));
const G = load(path.join(B, 'cyclical', 'gasdraw.ts'));
const X = load(path.join(B, 'cyclical', 'galaxies.ts'));
const F = load(path.join(B, 'cyclical', 'fate.ts'));
const { CYCLICAL_DEF } = load(path.join(B, 'cyclical', 'def.ts'));
const K = load(path.join(B, 'knobs.ts'));
const v = K.parseValues(CYCLICAL_DEF, { minutes: 60, detail: 'high' });
const env = { w: 342, h: 192, pointer: null, solids: [], random: Math.random, ground: 0 };
const START = Date.UTC(2026, 11, 19, 10, 0, 0);
S.CYCLICAL_CLOCK.now = () => START;
const st = S.cyclicalEngine.init(env, v);
S.cyclicalEngine.step(st, v, env);
const { cycle } = st;
const places = P.placesOf(cycle);
const by = { dwarf: [], spiral: [], giant: [] };
for (let i = 0; i < cycle.matter.n; i += 1) by[P.KIND_IDS[places.kind[P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])]]].push(i);
console.log(`dots ${cycle.matter.n}: ${Object.entries(by).map(([k, l]) => `${k} ${l.length}`).join(', ')}`);
const q = (l, p) => l[Math.min(l.length - 1, Math.floor(l.length * p))];
for (const kind of ['spiral', 'giant']) {
  const some = by[kind].filter((_, n) => n % Math.max(1, Math.floor(by[kind].length / 300)) === 0);
  const seeds = some.map((i) => X.galaxySeed(st.u, st.n, cycle.matter, i));
  const t0 = performance.now();
  const base = seeds.map((s) => G.gassinessOf(kind, s, 0));
  const first = (performance.now() - t0) / some.length;
  const sorted = [...base].sort((a, b) => a - b);
  console.log(`${kind}: gas when young, least ${sorted[0].toFixed(3)}, 10% ${q(sorted, 0.1).toFixed(3)}, middle ${q(sorted, 0.5).toFixed(3)}, 90% ${q(sorted, 0.9).toFixed(3)}, most ${sorted[sorted.length - 1].toFixed(3)}; a first look ${first.toFixed(2)} ms each, ${(first * by[kind].length / 1000).toFixed(1)} s for them all`);
}
// Along the hour: what share of the spirals still has gas to show while its colour is already past blue.
for (const at of [0.15, 0.3, 0.45, 0.6, 0.75]) {
  S.CYCLICAL_CLOCK.now = () => Math.floor(START / 3_600_000) * 3_600_000 + at * 3_600_000;
  const s = S.cyclicalEngine.init(env, v);
  S.cyclicalEngine.step(s, v, env);
  const pl = P.placesOf(s.cycle);
  let n = 0, gas = 0, left = 0, show = 0;
  for (let i = 0; i < s.cycle.matter.n; i += 7) {
    if (s.rails.matterIn[i] === 1) continue;
    const kind = P.KIND_IDS[pl.kind[P.patchIndexOf(s.cycle.matter.qx[i], s.cycle.matter.qy[i])]];
    if (kind !== 'spiral') continue;
    const p = F.stageIntoBuf(F.newPlace(), F.fateAt(s.cycle, i, F.newFate()), s.rails.f);
    const g = G.gassinessOf(kind, 1, p.age ?? 0);
    n += 1; gas += g; left += s.rails.potential[i]; if (g > 0.2 && s.rails.potential[i] < 0.8) show += 1;
  }
  console.log(`f ${s.rails.f.toFixed(2)}: spirals looked at ${n}, gas ${(gas / Math.max(1, n)).toFixed(2)}, what they have left ${(left / Math.max(1, n)).toFixed(2)} (1 is drawn blue, 0.8 white), gassy yet no longer blue ${((100 * show) / Math.max(1, n)).toFixed(0)}%`);
}
console.log('GAS DONE');
