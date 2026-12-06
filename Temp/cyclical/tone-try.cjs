// Tries goo tone curves without rebuilding (R1205-12 push 3, look item (c)): copies the compiled sim.js with GOO_TONES and
// GOO_FULL swapped, then measures how the goo's squares spread over the four tones through the cycle.
//   node Temp/cyclical/tone-try.cjs "<tones, comma separated>" <full>
const fs = require('node:fs');
const path = require('node:path');
setTimeout(() => process.exit(3), 2 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const [tones, full] = process.argv.slice(2);
let src = fs.readFileSync(path.join(OUT, 'cyclical', 'sim.js'), 'utf8');
src = src.replace(/const GOO_TONES = \[[^\]]*\];/, `const GOO_TONES = [${tones}];`).replace(/const GOO_FULL = [0-9.]+;/, `const GOO_FULL = ${full};`);
const file = path.join(OUT, 'cyclical', 'sim-try.js');
fs.writeFileSync(file, src);
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(file);
const E = require(path.join(OUT, 'engine.js'));
const w = 456;
const h = 256;
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#7ea6ff'), white: hex('#ffffff'), daffodil: hex('#fff000'), tangerine: hex('#ff9368'), salmon: hex('#ff9da2'), 'deep-red': hex('#8c0027'), ash: hex('#3d3c44'), 'moon-ink': hex('#e6e1ee') };
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 3 };
const base = C.CYCLE_EPOCH + 31 * 60 * 60_000;
for (const f of [0.15, 0.33, 0.5, 0.62, 0.7, 0.8]) {
  S.CYCLICAL_CLOCK.now = () => base + f * 60 * 60_000;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  S.cyclicalEngine.render(state, values, pixels, palette, env);
  const count = state.gooLut.map(() => 0);
  for (const p of state.gooLayer) {
    const k = state.gooLut.indexOf(p);
    if (k >= 0) count[k] += 1;
  }
  const all = count.reduce((a, b) => a + b, 0);
  console.log(`${f.toFixed(2)} ${C.phaseAt(f).word.padEnd(24)} goo squares ${String(all).padStart(6)}: ${Array.from(count, (t) => `${((t / Math.max(1, all)) * 100).toFixed(0)}%`).join(' ')}`);
}
