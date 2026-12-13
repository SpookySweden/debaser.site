/**
 * The UV3a strip: one hole quiet, feeding and blazing on the real view (the compiled sim, drawn through its own render).
 * Run: node Temp/OMEGA-ISLANDS/make-hole-strip.cjs <compiled-out-dir> <out.png>
 * The compiled dir comes from: npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/places.ts --outDir <dir> --module commonjs
 * --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const OUT = process.argv[2];
const FILE = process.argv[3];
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const R = require(path.join(OUT, 'cyclical', 'rails.js'));
const HL = require(path.join(OUT, 'cyclical', 'hole-look.js'));
const E = require(path.join(OUT, 'engine.js'));
require(path.join(OUT, 'cyclical/darkmatter.js')).DARK.look = 'goo';

const [w, h] = [300, 200];
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 4, parallel: 'off', spread: 'spread' };
const start = C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round(0.5 * 3_600_000);
S.CYCLICAL_CLOCK.now = () => start;
const state = S.cyclicalEngine.init(env, values);
const cyc = state.cycle ?? state.pane?.cycle ?? state.root?.cycle;
const n = state.n;
const pixels = new Uint32Array(w * h);

// Find the biggest hole with a blazing moment and a quiet one after dawn, near each other.
const cycle = cyc;
let best = null;
for (let k = 0; k < cycle.holes.length; k += 1) {
  const list = cycle.takes[k];
  if (list.length < 40) continue;
  let blaze = null;
  let feed = null;
  let quiet = null;
  let faded = !HL.bubbleOf;
  for (let step = 0; step <= 400; step += 1) {
    const f = 0.26 + (step / 400) * (0.84 - 0.26);
    const look = HL.holeLookOf(cycle, k, C.universeTime(f), f);
    if (look.state === 2 && blaze === null) blaze = { f, look };
    if (look.state === 1 && look.level >= 2 && feed === null) feed = { f, look };
    if (look.state === 0 && quiet === null && f > 0.3) quiet = { f, look };
    if (HL.bubbleOf && look.state === 0) { const b = HL.bubbleOf(cycle, k, C.universeTime(f), f); if (b !== null && b.strength > 0.4 && b.strength < 0.7) faded = true; }
  }
  if (blaze && feed && quiet && faded) {
    const score = list.length;
    if (best === null || score > best.score) best = { k, blaze, feed, quiet, score };
  }
}
if (best === null) throw new Error('no hole with all three states');
const late = { f: 0.8, look: HL.holeLookOf(cycle, best.k, C.universeTime(0.8), 0.8) };
// A recently quiet hole: no take in the window but a blaze within the fade (UV3b); on main (no bubbleOf) the late one again.
let recent = late;
if (HL.bubbleOf) {
  recent = null;
  for (let step = 0; step <= 600 && recent === null; step += 1) {
    const f = 0.26 + (step / 600) * 0.58;
    const b = HL.bubbleOf(cycle, best.k, C.universeTime(f), f);
    const look = HL.holeLookOf(cycle, best.k, C.universeTime(f), f);
    if (b !== null && look.state === 0 && b.strength > 0.4 && b.strength < 0.7) recent = { f, look, b };
  }
  if (recent === null) throw new Error('hole ' + best.k + ' has no recently quiet moment');
  console.log('RECENT f', recent.f.toFixed(3), 'strength', recent.b.strength.toFixed(2));
}
const holes = [best.blaze, best.blaze, late, recent];
const zooms = [14, 9, 14, 14];
const names = ['BLAZING Z14', 'BLAZING Z9', 'LATE Z14 (STATE ' + late.look.state + ')', 'RECENTLY QUIET Z14'];
const k = best.k;
console.log('hole', k, holes.map((x, i) => `${names[i]} f ${x.f.toFixed(3)} taken ${x.look.taken} level ${x.look.level}`).join(' | '));

const frames = [];
let tick = 0;
for (let i = 0; i < 4; i += 1) {
  const f = holes[i].f;
  const at = C.CYCLE_EPOCH + Math.round((n + f) * 3_600_000);
  S.CYCLICAL_CLOCK.now = () => at;
  state.offset = 0;
  const zoom = zooms[i];
  for (let j = 0; j < 4; j += 1) {
    S.CYCLICAL_CLOCK.now = () => at + (tick += 1) * 33;
    S.cyclicalEngine.step(state, values, env);
    const hx = state.rails.holeX[k];
    const hy = state.rails.holeY[k];
    state.root.cam = { x: hx, y: hy, z: zoom, lift: 0 };
    state.root.camTo = { x: hx, y: hy, z: zoom, lift: 0 };
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
  frames.push(pixels.slice());
  console.log('HOVER', names[i], '=>', S.probeCyclical(state, w / 2, h / 2, env));
  console.log(names[i], 'rails f', state.rails.f.toFixed(3));
}

// A PNG of the three side by side
const gap = 6;
const W = w * 4 + gap * 3;
const raw = Buffer.alloc((W * 4 + 1) * h);
for (let y = 0; y < h; y += 1) {
  raw[y * (W * 4 + 1)] = 0;
  for (let x = 0; x < W; x += 1) {
    const col = Math.floor(x / (w + gap));
    const lx = x - col * (w + gap);
    let p = 0xff202020;
    if (col < 4 && lx < w) p = frames[col][y * w + lx] >>> 0;
    const o = y * (W * 4 + 1) + 1 + x * 4;
    raw[o] = p & 255;
    raw[o + 1] = (p >>> 8) & 255;
    raw[o + 2] = (p >>> 16) & 255;
    raw[o + 3] = 255;
  }
}
const crc = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = t[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
})();
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(h, 4);
ihdr[8] = 8;
ihdr[9] = 6;
fs.writeFileSync(FILE, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', FILE);
