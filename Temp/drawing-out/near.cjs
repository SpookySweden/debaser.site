/* THE DRAWING OUT: one hole at the edge, near by, in BAND.png's five moments (the middle of its going in, in minutes). node Temp/drawing-out/near.cjs folder [--hole 24] [--n 456] */
'use strict';
const path = require('node:path');
const { execFile } = require('node:child_process');
const { engine } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [N, K, W] = [Number(opt('n', 456)), Number(opt('hole', 24)), 194];
const e = engine();
const [D, O, R] = ['drawing-in', 'drawing-out', 'rails'].map((f) => e.lib(`cyclical/${f}.ts`));
D.MASS.on = true;
const cycle = R.makeCycle(0, N, { detail: 'low' });
const st = R.stateAt(cycle, 47.5 / 60);
const when = 0.6 + D.massDate(D.massFar(D.massSide(cycle), st.holeX[K]));
const { y } = O.massPlace(cycle, st.holeX[K], st.holeY[K], when - 1e-6);
console.log(`hole ${K}: at the edge at ${(when * 60).toFixed(2)}, it weighs ${st.holeMass[K].toFixed(1)}`);
// (1000 cells a map, as BAND.png: the places' zoom on this window, against the size zoom's three times less. The window goes with the edge.)
const z = 1000 / Math.max(W, 220 * 2) / 3;
const side = D.massSide(cycle);
[-0.078, -0.035, 0.06, 0.3, 0.42].forEach((d, k) => {
  const t = when + d / 60 - 0.6;
  const x = 0.5 + side * (D.massEdge(t) - O.massMiddle(t) + (W / 2 - 50) / 1000);
  execFile(process.execPath, [path.join(__dirname, 'shot.cjs'), path.join(process.argv[2], String(k)), String(z), '--n', N, '--at', ((t + 0.6) * 60).toFixed(4), '--x', x, '--y', y, '--w', W, '--h', 220, '--by', 2, '--frames', 1], (error, out, err) => error && console.log(out, err));
});
