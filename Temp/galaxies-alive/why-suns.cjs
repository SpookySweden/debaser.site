/*
 * WHY ARE ARM SUNS "NOT WHERE THEY WERE"? The camera of the suns' bench, pictures 200 to 209 of the young ride: how far it goes and turns in each. node Temp/galaxies-alive/why-suns.cjs
 */
'use strict';
const { rideOf } = require('../posts2/rides.cjs');
const r = rideOf('young', 0);
for (const n of [200, 201, 202, 205, 209]) {
  const c = r.cam(n), d = r.cam(n + 1);
  console.log(`picture ${n}: eye ${Math.hypot(c.x, c.y, c.z).toFixed(4)} radii out, ${c.y.toFixed(4)} high, goes ${Math.hypot(d.x - c.x, d.y - c.y, d.z - c.z).toExponential(2)} and turns ${Math.max(Math.abs(d.fx - c.fx), Math.abs(d.fy - c.fy), Math.abs(d.fz - c.fz)).toExponential(2)} to the next`);
}
console.log(`unit ${r.unit}, radius ${r.R}, seed ${r.seed}, maps ${r.how}, left ${JSON.stringify(r.left)}`);
