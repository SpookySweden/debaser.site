/* The deep field hook-up's cost per picture, part by part, and the whole picture with and without it. Argument: the worktree. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const ts = require('typescript');
const { apply } = require('./hook.cjs');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const CY = path.join(BD, 'cyclical');
const SIM = path.join(CY, 'sim.ts');
const BEFORE = path.join(__dirname, 'bench-before.ts.txt');
function loader(hooked, before) {
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file);
    let source = fs.readFileSync(before && file.endsWith('deepfield.ts') ? BEFORE : file, 'utf8');
    if (before && file.endsWith('deepfield.ts') && !source.includes('function placeStand')) source += "\nimport { placeDots as placeAll } from './lift';\nexport function placeStand(out: any, cycle: any, rails: any, view: any) { placeAll(out, cycle, rails, view, COMPANIONS.margin); }\n";
    if (file === SIM && hooked) source = apply(source);
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod.exports);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const at = path.resolve(path.dirname(file), spec);
      return load(fs.existsSync(at + '.ts') ? at + '.ts' : path.join(at, 'index.ts'));
    };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    cache.set(file, mod.exports);
    return mod.exports;
  }
  return load;
}
const [w, h] = [480, 270];
function world(hooked, before) {
  const load = loader(hooked, before);
  const S = load(SIM);
  const E = load(path.join(BD, 'engine.ts'));
  const C = load(path.join(CY, 'cycle.ts'));
  const D = load(path.join(CY, 'deepfield.ts'));
  const L = load(path.join(CY, 'lift.ts'));
  const hex = (v) => E.pixelFromHex(v);
  const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), black: hex('#000000') };
  for (const name of ['pink', 'lime', 'violet', 'cyan', 'navy', 'brown', 'teal', 'mauve', 'rose', 'mint', 'gold', 'indigo']) palette[name] = palette.ash;
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' };
  const start = C.CYCLE_EPOCH + 24 * 3_600_000;
  const clock = { tick: 0, at: start + 1_800_000 };
  S.CYCLICAL_CLOCK.now = () => clock.at + (clock.tick += 1) * 33;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  const frame = () => {
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  };
  frame();
  frame();
  return { S, D, L, E, state, pixels, frame, palette };
}
const ms = (fn, n) => {
  for (let k = 0; k < n; k += 1) fn(k);
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < n; k += 1) fn(k);
  return Number(process.hrtime.bigint() - t0) / 1e6 / n;
};
const hooked = world(true);
const old = world(true, true);
const plain = world(false);
const ZOOMS = [4, 8, 16, 24, 32, 48];
const { D, L, S, state, palette } = hooked;
const web = D.newWeb();
const read = (key) => D.readWeb(web, key, { n: state.cycle.matter.n, x: state.rails.matterX, y: state.rails.matterY, gone: state.rails.matterIn, colour: () => palette.white });
read('a');
// The reading is a slice a call now: the mean of a call, and the worst of them.
let worst = 0;
for (let k = 0; k < 600; k += 1) {
  const t0 = process.hrtime.bigint();
  read('w' + Math.floor(k / 20));
  if (k > 300) worst = Math.max(worst, Number(process.hrtime.bigint() - t0) / 1e6);
}
console.log('dots', state.cycle.matter.n, 'readWeb, a call: mean', ms((k) => read('k' + Math.floor(k / 20)), 240).toFixed(3), 'worst', worst.toFixed(3), 'ms');
const oldWeb = old.D.newWeb();
old.D.readWeb(oldWeb, 'a', { n: state.cycle.matter.n, x: state.rails.matterX, y: state.rails.matterY, gone: state.rails.matterIn, colour: () => palette.white });
const view = (z, cx, cy) => ({ s: Math.max(w, h / 0.5) * z, z, cx, cy });
const px = new Uint32Array(w * h);
const farPlaced = L.newLifted();
const traits = S.traitsOf(state.cycle);
for (const z of ZOOMS) {
  // Standing still, dragging, and the wheel turning (a new zoom every picture).
  const still = ms(() => D.drawDeepField(px, w, h, view(z, 0.31, 0.22), web, 0), 300);
  const drag = ms((k) => D.drawDeepField(px, w, h, view(z, 0.31 + (k % 300) * 0.002, 0.22), web, 0), 300);
  const wheel = ms((k) => D.drawDeepField(px, w, h, view(z * (1 + (k % 50) * 0.004), 0.31, 0.22), web, 0), 300);
  const was = ms(() => old.D.drawDeepField(px, w, h, view(z, 0.31, 0.22), oldWeb, 0), 300);
  const wasCells = old.D.DEEP_DREW.cells;
  D.drawDeepField(px, w, h, view(z, 0.31, 0.22), web, 0);
  console.log(`zoom ${z}: field BEFORE ${was.toFixed(3)} ms (${wasCells} cells) AFTER ${still.toFixed(3)} ms (${D.DEEP_DREW.cells} cells)`);
  const cam = { x: 0.31, y: 0.22, z, lift: 0 };
  const lv = { w, h, x: cam.x, y: cam.y, height: L.heightOf(cam.z, 0), seen: cam.z };
  const place = ms(() => D.placeStand(farPlaced, state.cycle, state.rails, lv), 300);
  const comp = ms(() => D.drawAllCompanions(px, w, h, farPlaced, (i, zoom) => S.smudgeRadius(zoom, traits[i]) * S.longOf(zoom), () => palette.white, 0), 100);
  console.log(`zoom ${z}: field still ${still.toFixed(3)} drag ${drag.toFixed(3)} wheel ${wheel.toFixed(3)} | placeDots ${place.toFixed(3)} (${farPlaced.n}) companions ${z > 24 ? comp.toFixed(3) : 'off'} ms, ${D.DEEP_DREW.cells} cells`);
}
/* The whole picture, with the hook-up and without, turn about. */
for (const z of ZOOMS) {
  for (const W of [hooked, old, plain]) {
    W.state.root.cam = { x: 0.31, y: 0.22, z, lift: 0 };
    W.state.root.camTo = { ...W.state.root.cam };
    for (let k = 0; k < 20; k += 1) W.frame();
  }
  const sums = [[], [], []];
  for (let round = 0; round < 8; round += 1) {
    [hooked, old, plain].forEach((W, i) => {
      const t0 = process.hrtime.bigint();
      for (let k = 0; k < 25; k += 1) W.S.cyclicalEngine.render(W.state, { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' }, W.pixels, W.palette, { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 });
      sums[i].push(Number(process.hrtime.bigint() - t0) / 1e6 / 25);
    });
  }
  const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const [with_, wasWith, without] = sums.map(median);
  console.log(`zoom ${z}: whole picture without ${without.toFixed(2)}, with BEFORE ${wasWith.toFixed(2)} (+${(wasWith - without).toFixed(2)}), with AFTER ${with_.toFixed(2)} (+${(with_ - without).toFixed(2)}) ms`);
}
