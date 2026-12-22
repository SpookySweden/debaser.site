/*
 * What the clay adds to a frame: node Temp/dark-web/cost.cjs <old commit> [w x h ...]. Whole frames of the old engine, the same old one once more (the control) and this folder's,
 * frame about, in a turning order, on one computer. Never on SERVER: through heavy-step with --alone (the laptop, his floor) or --old-new.
 * As it ships (the clay off); CLAY=on: with it switched on in this folder's.
 * Middling / slow twentieth, ms; in brackets the middling of the difference frame by frame against the old.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');
if (os.hostname().toUpperCase() === 'SERVER' && !process.env.TRY) { console.log('speed is never measured on SERVER'); process.exit(2); }
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'cost-out');
const [old, ...sizes] = process.argv.slice(2);
const N = Number(process.env.FRAMES || 240);
const got = new Map();
const git = (name) => { if (!got.has(name)) got.set(name, execFileSync('git', ['show', `${old}:${name}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })); return got.get(name); };
function make(name, read) {
  const done = new Set();
  (function go(rel) {
    if (done.has(rel)) return;
    done.add(rel);
    const js = ts.transpileModule(read(rel), { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
    const to = path.join(OUT, name, rel.replace(/\.ts$/, '.js'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, js);
    for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(`${path.posix.join(path.posix.dirname(rel), m[1])}.ts`);
  })('app/lib/backdrops/cyclical/sim.ts');
  const load = (f) => require(path.join(OUT, name, 'app/lib/backdrops', f));
  const [S, C, E, D, K] = ['cyclical/sim.js', 'cyclical/cycle.js', 'engine.js', 'cyclical/darkmatter.js', 'cyclical/cosmology.js'].map(load);
  if (process.env.CLAY === 'on' && name === 'new') load('cyclical/darkweb-draw.js').showClay(true);
  S.AUTO.on = false;
  D.OPENING.late = Infinity;
  const palette = {};
  for (const m of read('app/theme/tokens.css').matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  return { name, S, C, K, palette };
}
fs.rmSync(OUT, { recursive: true, force: true });
const makes = [make('live', git), make('new', (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')), make('live again', git)];
const values = { minutes: 10, detail: 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
// Its name, the moment, the zoom (0: all the way out), and 0 at rest, 1 dragged, 2 rolled in and out.
const JOBS = [
  ['as it comes up, rest', 0.092, 0, 0], ['as it comes up, drag', 0.092, 0, 1],
  ['dark ages, rest', 0.15, 0, 0], ['dark ages, drag', 0.15, 0, 1],
  ['late dark ages, rest', 0.24, 0, 0], ['late dark ages, drag', 0.24, 0, 1],
  ['nearer, rest', 0.15, 3, 0, 0.33, 0.27], ['nearer, drag', 0.15, 3, 1, 0.33, 0.27], ['rolled in and out', 0.2, 1, 2],
  ['first suns, rest', 0.272, 0, 0], ['first suns, drag', 0.272, 0, 1],
  ['long after, rest', 0.45, 0, 0], ['long after, drag', 0.45, 0, 1],
];
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
for (const size of sizes.length ? sizes : ['456x256']) {
  const [w, h] = size.split('x').map(Number);
  console.log(`${os.hostname()} (${os.cpus()[0].model.trim()}), ${size} cells, ${N} frames each, DETAIL HIGH, CYCLE 10, live = ${old.slice(0, 8)}`);
  for (const [name, f, z, kind, ax = 0.5, ay = 0.25] of JOBS) {
    const skies = makes.map((m) => {
      const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: m.palette['signal-ground'], still: false };
      const s = { m, env, now: m.C.CYCLE_EPOCH + (2522 + f) * 600_000, px: new Uint32Array(w * h), t: [] };
      m.S.CYCLICAL_CLOCK.now = () => s.now;
      s.state = m.S.cyclicalEngine.init(env, values);
      return s;
    });
    for (let i = -30; i < N; i += 1) {
      for (let j = 0; j < skies.length; j += 1) {
        const s = skies[(i + 30 + j) % skies.length];
        s.now += 17;
        s.m.S.CYCLICAL_CLOCK.now = () => s.now;
        const deep = z || 1 / s.m.K.spreadAt(f);
        const cam = { x: ax + (kind === 1 ? i / 900 / deep : 0), y: ay, z: kind === 2 ? deep * 2 ** Math.sin(i / 15) : deep };
        Object.assign(s.state.root.cam, cam);
        Object.assign(s.state.root.camTo, cam);
        const a = process.hrtime.bigint();
        s.m.S.cyclicalEngine.step(s.state, values, s.env);
        s.px.fill(0);
        s.m.S.cyclicalEngine.render(s.state, values, s.px, s.m.palette, s.env);
        if (i >= 0) s.t.push(Number(process.hrtime.bigint() - a) / 1e6);
      }
    }
    const [base] = skies;
    console.log(`${name.padEnd(21)} ${skies.map((s) => `${s.m.name} ${q(s.t, 0.5).toFixed(2)} / ${q(s.t, 0.95).toFixed(2)}${s === base ? '' : ` (${q(s.t.map((v, i) => v - base.t[i]), 0.5).toFixed(2)})`}`).join('   ')}`);
  }
}
fs.rmSync(OUT, { recursive: true, force: true });
