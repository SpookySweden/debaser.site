/**
 * check-cyclical's six pinned pictures (228 by 128, its own palette, the goo's look) with the dwarfs off and on: their pins, how many cells
 * differ, and the dark, friction and horizon ones drawn side by side (off, on, what changed). For re-pinning: look, then pin.
 * Run: node Temp/cyclical/dwarf-pins.cjs <out prefix>
 */
const path = require('node:path');
const { loadLib } = require('../check-dwarfs.cjs');
const { writeStrip } = require('../OMEGA-ISLANDS/png.cjs');

const prefix = process.argv[2];
const lib = loadLib();
const { S, D, C, DEF, E, K, DM } = lib;
DM.DARK.look = 'goo';
S.AUTO.on = false;
const P = (hex) => E.pixelFromHex(hex);
const palette = { 'light-blue': P('#8ecae6'), white: P('#ffffff'), daffodil: P('#ffe135'), tangerine: P('#f28500'), salmon: P('#fa8072'), 'deep-red': P('#8b0000'), ash: P('#9a9a9a'), 'moon-ink': P('#c8d0e0') };
const [w, h] = [228, 128];
const values = K.parseValues(DEF.CYCLICAL_DEF, {});
const picture = (f, on) => {
  D.DWARFS.on = on;
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
  const start = C.CYCLE_EPOCH + 24 * 60 * 60_000 + f * 60 * 60_000;
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  S.cyclicalEngine.render(state, values, pixels, palette, env);
  return pixels;
};
const fnv = (pixels) => {
  let x = 0x811c9dc5;
  for (const p of pixels) x = Math.imul(x ^ p, 0x01000193) >>> 0;
  return x.toString(16);
};
for (const [id, f] of Object.entries({ open: 0.01, pbh: 0.05, dark: 0.15, friction: 0.33, horizon: 0.7, pointb: 0.88 })) {
  const off = picture(f, false);
  const on = picture(f, true);
  const changed = on.map((p, i) => (p === off[i] ? (p >>> 1) & 0x7f7f7f : 0xffff00ff));
  console.log(`${id}: off ${fnv(off)}, on ${fnv(on)}, ${on.reduce((n, p, i) => n + (p !== off[i]), 0)} cells differ`);
  if (['dark', 'friction', 'horizon'].includes(id)) writeStrip(`${prefix}-${id}.png`, [off, on, changed], w, h, 3);
}
