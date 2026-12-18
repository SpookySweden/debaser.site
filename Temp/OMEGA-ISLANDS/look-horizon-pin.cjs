/**
 * The horizon pin's frame (check-cyclical f 0.7, 228x128) with the UV3b bubbles off and on, and a third panel marking what differs.
 * Run: node Temp/OMEGA-ISLANDS/look-horizon-pin.cjs <compiled-out-dir (Temp/cyclical-out)> <out.png> [scale]
 */
const fs = require('node:fs'); const path = require('node:path'); const os = require('node:os');
const { writeStrip } = require('./png.cjs');
const SRC = path.resolve(process.argv[2]); const FILE = process.argv[3]; const SCALE = Number(process.argv[4] || 4);
const copy = (tag, on) => {
  const dir = path.join(os.tmpdir(), `horizon-pin-${process.pid}-${tag}`);
  fs.cpSync(SRC, dir, { recursive: true });
  const f = path.join(dir, 'cyclical', 'sim.js');
  // the compiled sim may have been built with the bubbles off ('false && bubble'): force each variant
  let t = fs.readFileSync(f, 'utf8').replace('if (false && bubble !== null)', 'if (bubble !== null)').replace(/if \(bubble !== null\)(\s+\(0, hole_look_1\.drawBubbles\))/, on ? 'if (bubble !== null)$1' : 'if (false && bubble !== null)$1');
  fs.writeFileSync(f, t);
  return dir;
};
const render = (dir) => {
  const C = require(path.join(dir, 'cyclical/cycle.js')); const S = require(path.join(dir, 'cyclical/sim.js')); const E = require(path.join(dir, 'engine.js'));
  const D = require(path.join(dir, 'cyclical/def.js')); const K = require(path.join(dir, 'knobs.js'));
  require(path.join(dir, 'cyclical/darkmatter.js')).DARK.look = 'goo'; S.AUTO.on = false;
  const P = (hex) => E.pixelFromHex(hex);
  const palette = { 'light-blue': P('#8ecae6'), white: P('#ffffff'), daffodil: P('#ffe135'), tangerine: P('#f28500'), salmon: P('#fa8072'), 'deep-red': P('#8b0000'), ash: P('#9a9a9a'), 'moon-ink': P('#c8d0e0') };
  const [w, h] = [228, 128];
  const values = K.parseValues(D.CYCLICAL_DEF, {});
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
  const start = C.CYCLE_EPOCH + 24 * 60 * 60_000 + 0.7 * 60 * 60_000;
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  S.cyclicalEngine.render(state, values, pixels, palette, env);
  return pixels;
};
const off = render(copy('off', false));
const on = render(copy('on', true));
const diff = new Uint32Array(off.length);
let n = 0;
for (let i = 0; i < off.length; i += 1) if (off[i] !== on[i]) { diff[i] = 0xffff00ff; n += 1; } else diff[i] = (off[i] & 0xff000000) | ((off[i] >> 1) & 0x007f7f7f);
console.log('cells that differ with the bubbles on:', n, 'of', off.length);
writeStrip(FILE, [off, on, diff], 228, 128, SCALE);
console.log('wrote', FILE, '= BUBBLES OFF | ON | what changed');
