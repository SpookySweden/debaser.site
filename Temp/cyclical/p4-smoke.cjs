// Push 4 smoke: the panes build, step and draw at PARALLEL 2-4 without throwing; a few frames only (not a timing).
// Run after the check's compile (Temp/cyclical-out). node Temp/cyclical/p4-smoke.cjs
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'cyclical-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const E = require(path.join(OUT, 'engine.js'));
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const w = 456;
const h = 256;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const pixels = new Uint32Array(w * h);
const base = C.CYCLE_EPOCH + 24 * 60 * 60_000 + 0.33 * 60 * 60_000;
for (const parallel of ['off', '2', '3', '4']) {
  for (const spread of ['spread', 'step']) {
    const values = { minutes: 60, detail: 'high', cell: 3, parallel, spread, pbh: 'middle' };
    S.CYCLICAL_CLOCK.now = () => base;
    const t0 = performance.now();
    const state = S.cyclicalEngine.init(env, values);
    const made = performance.now() - t0;
    for (let k = 1; k <= 5; k += 1) {
      S.CYCLICAL_CLOCK.now = () => base + k * 33;
      S.cyclicalEngine.step(state, values, env);
      S.cyclicalEngine.render(state, values, pixels, palette, env);
    }
    const panes = [state, ...state.panes];
    const lit = pixels.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);
    console.log(`${parallel} ${spread}: made in ${made.toFixed(0)} ms; panes ${panes.map((p) => `u${p.u} n${p.n} f${p.rails.f.toFixed(3)} dots${p.cycle.goo.n + p.cycle.matter.n} lenses${p.lenses}`).join(' | ')}; lit ${lit} of ${w * h}`);
  }
}
