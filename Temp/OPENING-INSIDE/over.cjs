/* What the opening adds at 3:07, where it still lies under the soup: the same pictures with it and without. */
'use strict';
const { bench } = require('./bench.cjs');
const b = bench({});
const s = b.stay();
b.go(s, b.N + 1, 0.0001);
b.makeSoup(s);
const { yaw } = s.galaxy.visit;
const all = {};
for (let r = 0; r < 8; r += 1) for (const on of [true, false]) for (const turning of [false, true]) {
  b.I.OPENING_INSIDE.on = on;
  for (let k = 0; k < 15; k += 1) {
    b.clock.now = b.moment(b.N + 1, 0.052) + (k * 1000) / 60;
    s.galaxy.visit.yaw = yaw + (turning ? k * 0.02 : 0);
    const t = performance.now();
    b.E.step(s, b.values, b.env);
    b.draw(s);
    if (r > 1 && k > 1) (all[`3:07 ${turning ? 'turning' : 'at rest'}, ${on ? 'with' : 'without'} the opening`] ??= []).push(performance.now() - t);
  }
}
for (const [key, list] of Object.entries(all)) console.log(key.padEnd(40), list.sort((x, y) => x - y)[list.length >> 1].toFixed(1), 'ms');
