/* THREADS DRAW TOGETHER, counted: what it costs, how far the map's galaxies step, that they land on the fabric, and that it is the same whatever made it: node Temp/WHOLE/steps.cjs */
'use strict';
const B = require('./fabric.cjs');
const draw = B.DRAW, mid = (a, p = 0.5) => a.sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(2);
for (const n of [456, 457, 470, 500]) {
  const cycle = B.R.makeCycle(0, n), g = 0.2 * (0.4 + 0.6 * B.C.growthAt(27 / 60));
  const place = (s) => { const N = s.n, d = { NX: N, NY: 1, x: Float32Array.from(s.qx), y: Float32Array.from(s.qy) }; return B.onTheMap(cycle, d, g); };
  B.KNOT.on = false;
  // The steps are made from the map's own dark matter (102,152 dots), whatever else is drawn; the galaxies take them, and the fine cloth takes them.
  const goo = place(cycle.goo); goo.hot = null; const t0 = performance.now(), field = B.drawTogether(goo, draw), ms = performance.now() - t0;
  const take = (d) => { const way = []; for (let i = 0; i < d.x.length; i += 1) { const x0 = d.x[i], y0 = d.y[i]; for (const [sx, sy] of field.fields) { const u = d.x[i] * field.w - 0.5, v = (d.y[i] / 0.5) * field.h - 0.5, p = B.at4(sx, field.w, field.h, u, v), q = B.at4(sy, field.w, field.h, u, v); d.x[i] = B.fold(d.x[i] + p, 1); d.y[i] = B.fold(d.y[i] + q, 0.5); }
    d.x[i] = B.fold(d.x[i] + draw.keep * B.near(x0 - d.x[i], 1), 1); d.y[i] = B.fold(d.y[i] + draw.keep * B.near(y0 - d.y[i], 0.5), 0.5); way.push(100 * Math.hypot(B.near(d.x[i] - x0, 1), B.near(d.y[i] - y0, 0.5))); } return way; };
  const stars = place(cycle.matter), way = take(stars), t1 = performance.now(), again = place(cycle.matter); take(again); const ms2 = performance.now() - t1;
  // How thick the cloth is where the galaxies stand, against where chance would put them.
  const S = 432, thick = new Float32Array(S * S / 2); for (let i = 0; i < goo.x.length; i += 1) thick[Math.min(S / 2 - 1, Math.floor(goo.y[i] * S)) * S + Math.min(S - 1, Math.floor(goo.x[i] * S))] += (S * S / 2) / goo.x.length;
  const cells = new Map(); for (let i = 0; i < stars.x.length; i += 1) { const k = Math.floor(stars.y[i] * S) * S + Math.floor(stars.x[i] * S); cells.set(k, (cells.get(k) ?? 0) + 1); }
  const piled = [...cells.values()].filter((v) => v > 8).reduce((a, v) => a + v, 0) / stars.x.length;
  const on = Array.from(stars.x, (x, i) => thick[Math.min(S / 2 - 1, Math.floor(stars.y[i] * S)) * S + Math.min(S - 1, Math.floor(x * S))]);
  console.log(`cycle ${n}: steps made in ${ms.toFixed(0)} ms, taken by all galaxies in ${ms2.toFixed(0)} ms (their places by formula with it); a galaxy steps ${mid([...way])} hundredths of the width (nine in ten ${mid([...way], 0.9)}); in dots that hold over eight: ${(100 * piled).toFixed(0)} in 100; thickness where a galaxy stands: middle ${mid([...on])}, one in ten over ${mid([...on], 0.9)}`);
}
