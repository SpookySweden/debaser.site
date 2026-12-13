/**
 * Memory soak at a FEEDING and a BLAZING hole, on the compiled sim (UV3a): frames drawn at 30 a second for FRAMES frames, the heap
 * (after a forced collection) and the array buffers read every 600 frames; a flat line is no leak.
 * Run: node --expose-gc Temp/OMEGA-ISLANDS/soak-hole.cjs <compiled-out-dir> [frames]
 * Compile: npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/places.ts --outDir <dir> --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const path = require('node:path');
const OUT = process.argv[2];
const FRAMES = Number(process.argv[3] || 9000);
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const HL = require(path.join(OUT, 'cyclical', 'hole-look.js'));
const E = require(path.join(OUT, 'engine.js'));
require(path.join(OUT, 'cyclical/darkmatter.js')).DARK.look = 'goo';
const [w, h] = [456, 256];
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 4, parallel: 'off', spread: 'spread' };
const start = C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round(0.5 * 3_600_000);
S.CYCLICAL_CLOCK.now = () => start;
const state = S.cyclicalEngine.init(env, values);
const cycle = state.cycle;
const n = state.n;
const pixels = new Uint32Array(w * h);

let best = null;
for (let k = 0; k < cycle.holes.length; k += 1) {
  if (cycle.takes[k].length < 40) continue;
  let blaze = null;
  let feed = null;
  for (let step = 0; step <= 400; step += 1) {
    const f = 0.26 + (step / 400) * 0.58;
    const look = HL.holeLookOf(cycle, k, C.universeTime(f), f);
    if (look.state === 2 && blaze === null) blaze = f;
    if (look.state === 1 && look.level >= 2 && feed === null) feed = f;
  }
  if (blaze !== null && feed !== null && (best === null || cycle.takes[k].length > best.score)) best = { k, blaze, feed, score: cycle.takes[k].length };
}
if (best === null) throw new Error('no hole with both states');
const mb = (b) => (b / 1048576).toFixed(1);
let tick = 0;
for (const [name, f0] of [['FEEDING', best.feed], ['BLAZING', best.blaze]]) {
  const at = C.CYCLE_EPOCH + Math.round((n + f0) * 3_600_000);
  const rows = [];
  for (let i = 0; i <= FRAMES; i += 1) {
    S.CYCLICAL_CLOCK.now = () => at + ((tick += 1) % 90) * 33;
    S.cyclicalEngine.step(state, values, env);
    const hx = state.rails.holeX[best.k];
    const hy = state.rails.holeY[best.k];
    state.root.cam = { x: hx, y: hy, z: 40, lift: 0 };
    state.root.camTo = { x: hx, y: hy, z: 40, lift: 0 };
    S.cyclicalEngine.render(state, values, pixels, palette, env);
    if (i % 600 === 0) {
      global.gc();
      const m = process.memoryUsage();
      rows.push({ frame: i, heap: m.heapUsed, buffers: m.arrayBuffers });
    }
  }
  const first = rows[1] ?? rows[0];
  const last = rows[rows.length - 1];
  const look = HL.holeLookOf(cycle, best.k, state.rails.t, state.rails.f);
  console.log(`${name} hole ${best.k} (state at the end: ${look.state}): ${FRAMES} frames; heap after GC ${rows.map((r) => mb(r.heap)).join(' ')} MB; array buffers ${rows.map((r) => mb(r.buffers)).join(' ')} MB; growth from the second reading ${mb(last.heap - first.heap)} MB heap, ${mb(last.buffers - first.buffers)} MB buffers`);
}
