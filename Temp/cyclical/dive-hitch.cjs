// Every frame from the web at home, rolling in to a dot, resting on it, the dive and a second and a half inside: HOME first,
// then an unlit and a lit galaxy (coordinator-1211, 2026-12-11: no frame over 33 ms on the laptop from resting on
// a dot to settled inside). In Node, no browser; three fresh processes, and each stretch's worst frame in each.
//   node Temp/cyclical/dive-hitch.cjs          the table
//   node Temp/cyclical/dive-hitch.cjs why      and what every frame over 25 ms was doing (a little slower: the profiler is on)
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'dive-hitch-out');
const MOST = 33;
const WHY = process.argv.includes('why');

if (!process.argv.includes('--one')) {
  const tsc = spawnSync(
    'npx',
    [
      'tsc',
      'app/lib/backdrops/cyclical/dive.ts',
      'app/lib/backdrops/cyclical/def.ts',
      'app/lib/backdrops/starfieldplus/def.ts',
      'app/lib/backdrops/backdrop.worker.ts',
      'app/lib/backdrops/knobs.ts',
      'app/lib/backdrops/engine.ts',
      '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict',
    ],
    { cwd: ROOT, encoding: 'utf8', shell: true },
  );
  if (tsc.status !== 0) {
    console.log(tsc.stdout + tsc.stderr);
    process.exit(2);
  }
  const runs = [];
  for (let n = 0; n < (WHY ? 1 : 4); n += 1) {
    const run = spawnSync(process.execPath, [__filename, '--one', String(n), ...(WHY ? ['why'] : [])], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (run.status !== 0) {
      console.log(run.stdout + run.stderr);
      process.exit(1);
    }
    const lines = run.stdout.trim().split('\n');
    if (WHY || process.argv.includes('list')) for (const line of lines.slice(0, -1)) console.log(line);
    runs.push(JSON.parse(lines[lines.length - 1]));
  }
  console.log('the worst frame of each stretch, ms (frames over 33 in brackets), in each of ' + runs.length + ' fresh processes (the first starts with HOME, the next with unlit, lit):');
  for (const key of Object.keys(runs[0])) console.log('  ' + key.padEnd(34) + runs.map((r) => r[key] && `${r[key].worst.toFixed(0)} (${r[key].over})`).map((t) => (t ?? "-").padStart(10)).join(''));
  return;
}

const O = require(path.join(OUT, 'backdrops/cyclical/dive.js'));
const S = require(path.join(OUT, 'backdrops/cyclical/sim.js'));
const G = require(path.join(OUT, 'backdrops/cyclical/galaxies.js'));
const C = require(path.join(OUT, 'backdrops/cyclical/cycle.js'));
const K = require(path.join(OUT, 'backdrops/knobs.js'));
const E = require(path.join(OUT, 'backdrops/engine.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'backdrops/cyclical/def.js'));
S.AUTO.on = false;
const t0 = C.CYCLE_EPOCH + 24 * 3600e3 + Math.round(0.45 * 3600e3);
let frames = 0;
S.CYCLICAL_CLOCK.now = () => t0 + (frames * 1000) / 60;
const v = K.parseValues(CYCLICAL_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const W = 640;
const H = 360;
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random: Math.random, ground: 0 };
const px = new Uint32Array(W * H);
const engine = O.omegaEngine;

let session = null;
if (WHY) {
  const inspector = require('node:inspector');
  session = new inspector.Session();
  session.connect();
  session.post('Profiler.enable');
  session.post('Profiler.setSamplingInterval', { interval: 250 });
  session.post('Profiler.start');
}
const state = engine.init(env, v);
const table = {};
const slow = [];
const all = [];
let stretch = '';
/** One frame; run inside a function named by its number when the profiler is on, so its samples can be told apart. */
const work = (act) => {
  if (act !== undefined) engine.action(state, act, v, env);
  engine.step(state, v, env);
  engine.render(state, v, px, palette, env);
};
const frame = (act) => {
  const named = WHY ? new Function('work', 'act', `return function F_${frames}() { work(act); }`)(work, act) : () => work(act);
  const at = performance.now();
  named();
  const took = performance.now() - at;
  const row = (table[stretch] ??= { worst: 0, over: 0 });
  row.worst = Math.max(row.worst, took);
  if (took > MOST) row.over += 1;
  if (took > 25) slow.push({ frames, took, stretch, rung: state.rung, fade: state.fade });
  all.push(took);
  frames += 1;
};
const many = (n) => {
  for (let k = 0; k < n; k += 1) frame();
};
stretch = 'the web, first 2 s';
env.pointer = null;
many(5);
env.pointer = { x: W / 2, y: H / 2, down: false };
many(115);
const { matter } = state.cosmos.cycle;
// (No swallowed one: the wheel skips a galaxy its hole has taken, scripts/drive-omega-swallowed.cjs.)
const want = { HOME: null, unlit: null, lit: null };
for (let i = 0; i < matter.n; i += 1) {
  if (G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) {
    want.HOME ??= i;
    continue;
  }
  const { stage } = O.dotPlace(state.cosmos, i, v);
  const key = stage === 'unlit' || stage === 'swallowed' ? stage : 'lit';
  // (Not the first of them, which sits by the edge of the count: a dot in the middle of the list.)
  if (want[key] === null && i > matter.n / 3) want[key] = i;
}
// Each process dives into a different one first: the first dive is the cold one.
const kinds = Object.entries(want);
const first = Number(process.argv[process.argv.indexOf('--one') + 1]) || 0;
for (const [name, dot] of [...kinds.slice(first), ...kinds.slice(0, first)]) {
  if (dot === null) continue;
  stretch = `${name}: rolling in`;
  for (let z = 1; z < S.ZOOM.most; z *= 1.06) {
    S.centreOnDot(state.cosmos, dot, z);
    frame();
  }
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  many(5);
  stretch = `${name}: resting on it`;
  many(90);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  stretch = `${name}: the dive, then inside`;
  frame('wheel-in');
  many(100);
  if (state.rung !== 'galaxy') slow.push({ frames, took: 0, stretch: `${name}: NOT INSIDE`, rung: state.rung, fade: 0 });
  stretch = `${name}: back out`;
  for (let n = 0; n < 200 && state.rung !== 'cosmos'; n += 1) frame(state.rung === 'galaxy' ? 'wide' : undefined);
}
stretch = '';
const finish = (by) => {
  for (const s of slow) console.log(`  ${s.stretch.padEnd(28)} frame ${String(s.frames).padStart(4)} ${s.rung} ${s.fade}: ${s.took.toFixed(0)} ms${by === null ? '' : `  ${by(s.frames)}`}`);
  console.log(JSON.stringify(table));
};
if (session === null) finish(null);
else
  session.post('Profiler.stop', (error, { profile }) => {
    const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const of = new Map();
    let last = -1;
    profile.samples.forEach((id, k) => {
      const chain = [];
      for (let n = id; n !== undefined; n = parent.get(n)) chain.push(nodes.get(n).callFrame);
      const mark = chain.find((c) => c.functionName.startsWith('F_'));
      // The collector's own samples belong to the frame they fall in.
      const key = mark !== undefined ? Number(mark.functionName.slice(2)) : /garbage/.test(chain[0].functionName) ? last : -1;
      last = key;
      if (key < 0) return;
      const sums = of.get(key) ?? of.set(key, { self: {}, total: {} }).get(key);
      const ms = profile.timeDeltas[k] / 1000;
      const name = (c) => `${c.functionName || 'anonymous'}:${c.lineNumber + 1}`;
      sums.self[name(chain[0])] = (sums.self[name(chain[0])] ?? 0) + ms;
      for (const t of new Set(chain.map(name))) sums.total[t] = (sums.total[t] ?? 0) + ms;
    });
    const top = (o, n) =>
      Object.entries(o)
        .filter(([key]) => !/^(F_|work|frame|many|anonymous|\(root\))/.test(key))
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([key, ms]) => `${key} ${ms.toFixed(1)}`)
        .join(', ');
    finish((n) => (of.has(n) ? `\n      in all: ${top(of.get(n).total, 12)}\n      itself: ${top(of.get(n).self, 8)}` : ''));
  });
