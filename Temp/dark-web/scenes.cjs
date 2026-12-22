// node scenes.cjs: Luke's crunch and expansion ("i want it kept as the end and start", 2026-12-22), this branch against main, cell for cell.
// Needs main's own files in Temp/dark-web/main: git archive origin/main app/lib/backdrops app/theme/tokens.css | tar -x -C Temp/dark-web/main
const path = require('node:path');
const fs = require('node:fs');
const ts = require('typescript');
const kit = require('./kit.cjs');
const base = path.join(__dirname, 'main', 'app', 'lib', 'backdrops');
const out = path.join(__dirname, 'out-main');
const done = new Set();
(function go(file) {
  if (done.has(file)) return;
  done.add(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
  const to = path.join(out, path.relative(base, file)).replace(/\.ts$/, '.js');
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, js);
  for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(`${path.resolve(path.dirname(file), m[1])}.ts`);
})(path.join(base, 'cyclical', 'sim.ts'));
const M = { S: require(path.join(out, 'cyclical/sim.js')), D: require(path.join(out, 'cyclical/darkmatter.js')) };
M.S.AUTO.on = false;
M.D.OPENING.late = Infinity;
const B = { S: kit.S, D: kit.D };
B.D.DARK.look = process.env.PLANT === 'old' ? 'unseen' : 'layer';
const { W, H, values, palette, ground, timeOf } = kit;
function frame(X, f, cam) {
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground, still: false };
  const now = timeOf(f);
  X.S.CYCLICAL_CLOCK.now = () => now;
  const state = X.S.cyclicalEngine.init(env, values);
  if (cam) { Object.assign(state.root.cam, cam); Object.assign(state.root.camTo, cam); }
  const px = new Uint32Array(W * H);
  for (let i = 0; i < 2; i += 1) { X.S.cyclicalEngine.step(state, values, env); px.fill(0); X.S.cyclicalEngine.render(state, values, px, palette, env); }
  return px;
}
let bad = 0;
const whole = [];
for (const f of [0.0005, 0.002, 0.0039, 0.01, 0.02, 0.03, 0.04, 0.0499, 0.925, 0.95, 0.977, 0.979, 0.985, 0.991, 0.996, 0.998, 0.9995]) {
  const [a, b] = [frame(M, f), frame(B, f)];
  let off = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) off += 1;
  whole.push(`${f}:${off}`);
  bad += off;
}
console.log('the whole frame, cells that differ from main:', whole.join('  '));
const comes = M.D.OPENING.comes;
M.D.OPENING.comes = 1e9; // main's opening alone, without the far light that came in under it
const under = [];
for (const f of [0.0505, 0.055, 0.06, 0.065, 0.07, 0.075, 0.079]) {
  const [a, b] = [frame(M, f), frame(B, f)];
  M.D.OPENING.comes = comes;
  const live = frame(M, f);
  M.D.OPENING.comes = 1e9;
  // Its bare floor (the commonest cell) is not its picture; and what main itself lays over a cell is main's.
  const uses = new Map();
  for (const c of a) uses.set(c, (uses.get(c) ?? 0) + 1);
  const floor = [...uses].sort((x, y) => y[1] - x[1])[0][0];
  let off = 0;
  let lit = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== ground && a[i] !== 0 && a[i] !== floor && live[i] === a[i]) { lit += 1; if (a[i] !== b[i]) off += 1; }
  under.push(`${f}:${off} of ${lit}`);
  bad += off;
}
M.D.OPENING.comes = comes;
console.log("while its colours thin, the opening's own cells that differ:", under.join('  '));
console.log(bad === 0 ? 'SAME' : `DIFFERENT (${bad})`);
process.exit(bad === 0 ? 0 : 1);
