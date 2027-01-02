/*
 * THE ONE CENTRE's law by itself (`cyclical/ending.ts`): how far the dark reaches minute by minute, when it meets the first and the last place, who takes what, and what it costs to place everything.
 *   node Temp/ending/centre-law.cjs [--n 4093,4094]
 */
'use strict';
const { engine } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const e = engine(null, { watch: 'real' });
const [E, S, D, R] = ['ending.ts', 'ending-switch.ts', 'drawing-in.ts', 'rails.ts'].map((name) => e.lib(`cyclical/${name}`));
let t = performance.now();
const took = () => { const ms = performance.now() - t; t = performance.now(); return ms; };
E.reachAt(0.7);
console.log(`the law made in ${took().toFixed(0)} ms`);
console.log([37, 38, 40, 42, 44, 46, 47, 47.5, 48, 49, 50, 50.5, 50.7].map((m) => `${m}: ${E.reachAt(m / 60).toFixed(3)}`).join('  '));
console.log(`the last place goes in at ${(E.centreDate(0.5, 0.25) * 60).toFixed(2)}, all has to be by ${(R.LAST_SWALLOW * 60).toFixed(2)}`);
for (const n of opt('n', '4093,4094,4095').split(',').map(Number)) for (const on of [false, true]) {
  S.ONE_CENTRE.on = on;
  took();
  const cycle = R.makeCycle(0, n, { detail: 'high' });
  const made = took();
  const drawn = D.drawnIn(cycle);
  const m = D.momentsOf(cycle);
  const edge = drawn.by.reduce((a, b) => a + b, 0) / drawn.by.length;
  const state = R.newState(cycle);
  R.stateAt(cycle, 0.7, state);
  took();
  for (let k = 1; k <= 120; k += 1) R.advance(cycle, state, 0.7 + k * 3e-5, { part: k % 16, parts: 16 });
  const each = took() / 120;
  const h = drawn.heaviest;
  console.log(`${n} ${on ? 'ONE CENTRE' : 'today     '}: made in ${made.toFixed(0)} ms, placed in ${each.toFixed(2)} ms; ${cycle.holes.length} holes, the heaviest at ${drawn.coast.x[h].toFixed(2)}, ${drawn.coast.y[h].toFixed(2)}; the edge takes ${(edge * 100).toFixed(0)} in 100; first hole joins ${(m.firstJoin * 60).toFixed(2)}, half in ${(m.half * 60).toFixed(2)}, 97 in 100 ${(m.most * 60).toFixed(2)}, the last ${(Math.max(...drawn.date.filter(Number.isFinite)) * 60).toFixed(2)}`);
}
