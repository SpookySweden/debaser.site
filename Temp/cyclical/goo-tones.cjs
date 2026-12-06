// How the goo's squares spread over its four tones at moments through the cycle (R1205-12 push 2, the look): a top tone
// holding most of the goo is a flat wash with no web left in it. Reads the compile in Temp/cyclical-out (run the check first).
// Light: Node only, a few seconds. node Temp/cyclical/goo-tones.cjs
const path = require('node:path');
setTimeout(() => process.exit(3), 2 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const E = require(path.join(OUT, 'engine.js'));
const w = 456;
const h = 256;
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 3 };
const base = C.CYCLE_EPOCH + Number(process.argv[2] || 31) * 60 * 60_000;
for (const f of [0.05, 0.15, 0.33, 0.5, 0.58, 0.62, 0.7, 0.8]) {
  S.CYCLICAL_CLOCK.now = () => base + f * 60 * 60_000;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  S.cyclicalEngine.render(state, values, pixels, palette, env);
  const tones = [0, 0, 0, 0];
  for (const p of state.gooLayer) {
    const k = state.gooLut.indexOf(p);
    if (k >= 0) tones[k] += 1;
  }
  const all = tones.reduce((a, b) => a + b, 0);
  console.log(`${f.toFixed(2)} ${C.phaseAt(f).word.padEnd(24)} goo squares ${String(all).padStart(6)}: ${tones.map((t) => `${((t / Math.max(1, all)) * 100).toFixed(0)}%`).join(' ')}`);
}
