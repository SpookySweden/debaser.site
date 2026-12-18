/**
 * check-cyclical's pinned frames (228x128) with the UV3b web bend and the GL10 streams off, on, and what changed (the on-switches in web-bend.ts and stream-look.ts).
 * Run: node Temp/OMEGA-ISLANDS/look-pins.cjs <compiled-out-dir (Temp/cyclical-out)> <out-prefix> [scale] [f f ...]
 */
const path = require('node:path');
const { writeStrip } = require('./png.cjs');
const OUT = path.resolve(process.argv[2]); const PREFIX = process.argv[3]; const SCALE = Number(process.argv[4] || 4);
const MOMENTS = process.argv.length > 5 ? process.argv.slice(5).map(Number) : [0.33, 0.7];
const C = require(path.join(OUT, 'cyclical/cycle.js')); const S = require(path.join(OUT, 'cyclical/sim.js')); const E = require(path.join(OUT, 'engine.js'));
const D = require(path.join(OUT, 'cyclical/def.js')); const K = require(path.join(OUT, 'knobs.js'));
const WB = require(path.join(OUT, 'cyclical/web-bend.js')); const SL = require(path.join(OUT, 'cyclical/stream-look.js'));
require(path.join(OUT, 'cyclical/darkmatter.js')).DARK.look = 'goo'; S.AUTO.on = false;
const P = (hex) => E.pixelFromHex(hex);
const palette = { 'light-blue': P('#8ecae6'), white: P('#ffffff'), daffodil: P('#ffe135'), tangerine: P('#f28500'), salmon: P('#fa8072'), 'deep-red': P('#8b0000'), ash: P('#9a9a9a'), 'moon-ink': P('#c8d0e0') };
const [w, h] = [228, 128];
const values = K.parseValues(D.CYCLICAL_DEF, {});
const picture = (f, bend, streams) => {
  WB.BEND.on = bend; SL.STREAMS.on = streams;
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
  const start = C.CYCLE_EPOCH + 24 * 60 * 60_000 + f * 60 * 60_000;
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  S.cyclicalEngine.render(state, values, pixels, palette, env);
  return pixels;
};
for (const f of MOMENTS) {
  const off = picture(f, false, false); const on = picture(f, true, true);
  const bendOnly = picture(f, true, false); const streamOnly = picture(f, false, true);
  const mark = (a, b) => { const d = new Uint32Array(a.length); let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) { d[i] = 0xffff00ff; n += 1; } else d[i] = (a[i] & 0xff000000) | ((a[i] >> 1) & 0x007f7f7f); return [d, n]; };
  const [dBend, nBend] = mark(off, bendOnly); const [dStream, nStream] = mark(off, streamOnly);
  console.log(`f ${f}: bend changes ${nBend} cells, stream changes ${nStream} cells`);
  writeStrip(`${PREFIX}-${f}.png`, [off, on, dBend, dStream], w, h, SCALE);
}
console.log('panels: OFF | BOTH ON | what the bend changed | what the streams changed');
