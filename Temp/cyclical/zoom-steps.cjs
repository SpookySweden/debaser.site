// CYCLICAL OMEGA's zoom, frame to frame (R1205-12 push 3): at points through the zoom, the turn and the spread, how many
// squares change from one frame to the next (30 a second), and what the frame cost; and the zoom's last frame against the
// next cycle's first. Reads the compile in Temp/cyclical-out. Light: Node only, under a minute.
//   node Temp/cyclical/zoom-steps.cjs [minutes]
const path = require('node:path');
setTimeout(() => process.exit(3), 3 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const E = require(path.join(OUT, 'engine.js'));
const minutes = Number(process.argv[2] || 60);
const w = 456;
const h = 256;
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#7ea6ff'), white: hex('#ffffff'), daffodil: hex('#fff000'), tangerine: hex('#ff9368'), salmon: hex('#ff9da2'), 'deep-red': hex('#8c0027'), ash: hex('#3d3c44'), 'moon-ink': hex('#e6e1ee') };
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const values = { minutes, detail: 'high', cell: 3 };
const base = C.CYCLE_EPOCH + 24 * 60 * 60_000;
const length = minutes * 60_000;
const differ = (a, b) => a.reduce((n, p, i) => n + (p === b[i] ? 0 : 1), 0);
let worst = 0;
for (const f of [0.86, 0.921, 0.93, 0.94, 0.95, 0.96, 0.97, 0.98, 0.986, 0.99, 0.995, 0.9995, 1.0005, 1.01, 1.03, 1.05, 1.07, 1.079, 1.081]) {
  const start = base + f * length - 2000;
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const a = new Uint32Array(w * h);
  const b = new Uint32Array(w * h);
  const times = [];
  let most = 0;
  const changes = [];
  // Two seconds of frames in, then 30 frames measured: each against the one before.
  for (let k = 1; k <= 90; k += 1) {
    S.CYCLICAL_CLOCK.now = () => start + k * 33.4;
    const t0 = performance.now();
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, k & 1 ? a : b, palette, env);
    if (k > 60) {
      times.push(performance.now() - t0);
      const d = differ(a, b);
      most = Math.max(most, d);
      changes.push(d);
    }
  }
  times.sort((x, y) => x - y);
  changes.sort((x, y) => x - y);
  if (f > 0.92 && f < 1.08) worst = Math.max(worst, most);
  console.log(`${f.toFixed(4)} ${C.phaseAt(f % 1).word.padEnd(30)} scale ${C.scaleAt(f % 1).toFixed(3)}  most changed in a frame ${String(most).padStart(6)} (${((most / (w * h)) * 100).toFixed(1)}%, median ${((changes[15] / (w * h)) * 100).toFixed(1)}%)  frame median ${times[15].toFixed(2)} ms, slowest ${times[29].toFixed(2)}`);
}
// The turn: the zoom's last frame against the next cycle's first.
const end = base + 25 * length;
S.CYCLICAL_CLOCK.now = () => end - length * 0.0002;
const state = S.cyclicalEngine.init(env, values);
const last = new Uint32Array(w * h);
for (let k = 0; k <= 6; k += 1) {
  S.CYCLICAL_CLOCK.now = () => end - 1 - (6 - k) * 33.4;
  S.cyclicalEngine.step(state, values, env);
  S.cyclicalEngine.render(state, values, last, palette, env);
}
const first = new Uint32Array(w * h);
S.CYCLICAL_CLOCK.now = () => end + 1;
S.cyclicalEngine.step(state, values, env);
S.cyclicalEngine.render(state, values, first, palette, env);
console.log(`the turn: last frame against the first: ${differ(last, first)} squares differ; cycle ${state.n}; worst frame in the zoom ${worst}`);
