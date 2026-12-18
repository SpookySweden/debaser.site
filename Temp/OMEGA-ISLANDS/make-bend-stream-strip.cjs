/**
 * The UV3b bend + GL10 stream strip, on the real view (the compiled sim with the hook, drawn through its own render).
 * Run: node Temp/OMEGA-ISLANDS/make-bend-stream-strip.cjs <compiled-out-dir> <out.png> [scale]
 * Compile first: node node_modules/typescript/bin/tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/places.ts --outDir <dir> --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Frames: the same hole and moment with the bend off, on (blazing, then a feeding one), then the stream off and on at two zooms.
 */
const path = require('node:path');
const { writeStrip } = require('./png.cjs');
const OUT = process.argv[2];
const FILE = process.argv[3];
const SCALE = Number(process.argv[4] || 2);
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const HL = require(path.join(OUT, 'cyclical', 'hole-look.js'));
const WB = require(path.join(OUT, 'cyclical', 'web-bend.js'));
const SL = require(path.join(OUT, 'cyclical', 'stream-look.js'));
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
const cycle = state.cycle ?? state.pane?.cycle ?? state.root?.cycle;
const n = state.n;
const pixels = new Uint32Array(w * h);

// The hole with the most takes, and its strongest feeding moment; and a moment when most galaxies are in their last three minutes there.
let best = null;
for (let k = 0; k < cycle.holes.length; k += 1) {
  const list = cycle.takes[k];
  if (list.length < 40) continue;
  let blaze = null;
  let feed = null;
  for (let step = 0; step <= 400; step += 1) {
    const f = 0.26 + (step / 400) * (0.84 - 0.26);
    const look = HL.holeLookOf(cycle, k, C.universeTime(f), f);
    if (look.state === 2 && blaze === null) blaze = { f, look };
    if (look.state === 1 && look.level >= 2 && feed === null) feed = { f, look };
  }
  if (blaze && feed && (best === null || list.length > best.score)) best = { k, blaze, feed, score: list.length };
}
if (best === null) throw new Error('no hole with a blaze and a feed');
const k = best.k;
// the moment, near f 0.6 to 0.8, with the most galaxies of hole k inside their last 3 minutes
let rush = null;
for (let step = 0; step <= 300; step += 1) {
  const f = 0.5 + (step / 300) * 0.34;
  const t = C.universeTime(f);
  let c = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.owner[i] === k) { const left = cycle.swallow[i] - t; if (left > 0 && left < SL.LEAD * (130 / 180)) c += 1; }
  if (rush === null || c > rush.c) rush = { f, c };
}
console.log('hole', k, 'blaze f', best.blaze.f.toFixed(3), 'taken', best.blaze.look.taken, '| feed f', best.feed.f.toFixed(3), 'level', best.feed.look.level, '| rush f', rush.f.toFixed(3), 'galaxies in last 3 min', rush.c);

const shots = [
  { name: 'BLAZING Z9 BEND OFF', f: best.blaze.f, zoom: 9, bend: false, streams: false },
  { name: 'BLAZING Z9 BEND ON', f: best.blaze.f, zoom: 9, bend: true, streams: false },
  { name: 'BLAZING Z16 BEND ON', f: best.blaze.f, zoom: 16, bend: true, streams: false },
  { name: 'FEEDING Z9 BEND ON', f: best.feed.f, zoom: 9, bend: true, streams: false },
  { name: 'RUSH Z4 STREAMS OFF', f: rush.f, zoom: 4, bend: false, streams: false },
  { name: 'RUSH Z4 STREAMS ON', f: rush.f, zoom: 4, bend: false, streams: true },
  { name: 'RUSH Z8 STREAMS ON', f: rush.f, zoom: 8, bend: false, streams: true },
  { name: 'RUSH Z8 BOTH ON', f: rush.f, zoom: 8, bend: true, streams: true },
];
const frames = [];
let grains = 0;
const realDraw = SL.drawStreams;
SL.drawStreams = (...a) => { const r = realDraw(...a); grains += r; return r; };
let tick = 0;
for (const sh of shots) {
  WB.BEND.on = sh.bend;
  SL.STREAMS.on = sh.streams;
  const at = C.CYCLE_EPOCH + Math.round((n + sh.f) * 3_600_000);
  S.CYCLICAL_CLOCK.now = () => at;
  state.offset = 0;
  tick = 0; // the same clock for every shot, so an off and an on of one moment differ only by the effect
  for (let j = 0; j < 4; j += 1) {
    S.CYCLICAL_CLOCK.now = () => at + (tick += 1) * 33;
    S.cyclicalEngine.step(state, values, env);
    const hx = state.rails.holeX[k];
    const hy = state.rails.holeY[k];
    state.root.cam = { x: hx, y: hy, z: sh.zoom, lift: 0 };
    state.root.camTo = { x: hx, y: hy, z: sh.zoom, lift: 0 };
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
  frames.push(pixels.slice());
  console.log(sh.name, 'rails f', state.rails.f.toFixed(3), 'stream grains in the last 4 renders', grains);
  grains = 0;
}
WB.BEND.on = true;
SL.STREAMS.on = true;
// time a render with and without, same moment
{
  const at = C.CYCLE_EPOCH + Math.round((n + rush.f) * 3_600_000);
  const time = (bend, streams) => {
    WB.BEND.on = bend; SL.STREAMS.on = streams;
    const t = [];
    for (let i = 0; i < 25; i += 1) {
      S.CYCLICAL_CLOCK.now = () => at + (tick += 1) * 33;
      S.cyclicalEngine.step(state, values, env);
      const t0 = process.hrtime.bigint();
      S.cyclicalEngine.render(state, values, pixels, palette, env);
      t.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    t.sort((a, b) => a - b);
    return t[12];
  };
  state.root.cam = { x: state.rails.holeX[k], y: state.rails.holeY[k], z: 8, lift: 0 };
  state.root.camTo = state.root.cam;
  const off = time(false, false);
  const on = time(true, true);
  console.log(`render at the rush, zoom 8: off ${off.toFixed(2)} ms, both on ${on.toFixed(2)} ms (+${(on - off).toFixed(2)})`);
}
writeStrip(FILE, frames.slice(0, 4), w, h, SCALE);
writeStrip(FILE.replace(/\.png$/, '-2.png'), frames.slice(4), w, h, SCALE);
console.log('wrote', FILE, 'and the -2 strip:', shots.map((s) => s.name).join(' | '));
