/*
 * Stills of a ride: `node Temp/storm-inside/look.cjs <out dir | tree> <seed,system,planet> <storm name | -> <png prefix> <steps,steps,...> [on|off]`
 * (`-`: the strongest). Prints the storm's strength, the view's height and the picture's mean light at each.
 */
const path = require('node:path');
const fs = require('node:fs');
const B = require('./bench.cjs');
const [out, where, name, prefix, steps, on] = process.argv.slice(2);
const OUT = out === 'tree' ? path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops') : out;
if (fs.existsSync(path.join(OUT, 'starfieldplus/inside.js'))) require(path.join(OUT, 'starfieldplus/inside.js')).INSIDE.on = on !== 'off';
const k = B.open(OUT, where.split(',').map(Number));
k.run(600);
const storms = () => k.s.galaxy.storms;
const pick = name === '-' ? storms().list.filter((o) => !o.over).sort((a, b) => b.top - a.top)[0].name : name;
k.act(`storm:${pick}`);
let at = 0;
for (const n of steps.split(',').map(Number)) {
  k.run(n - at - 3);
  for (let j = 0; j < 3; j += 1) { k.run(1); k.draw(); }
  at = n;
  const v = k.s.galaxy.visit;
  const ride = storms().ride;
  let sum = 0;
  for (const c of k.pixels) sum += Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255);
  console.log(n, pick, ride && `top ${ride.storm.top.toFixed(2)} size ${ride.storm.size.toFixed(2)} over ${ride.over.toFixed(2)}`, v.terrain ? `ground ${Math.exp(v.terrain.c.lhAim).toFixed(4)}` : `away ${(v.deck ?? 0).toFixed(3)}`, 'light', (sum / k.pixels.length).toFixed(0), JSON.stringify(k.s.galaxy.inside ?? null)?.slice(0, 200));
  B.png(`${prefix}-${n}.png`, k.pixels, k.env.w, k.env.h, 2);
}
