// Where a picture jumps: `node Temp/storm-inside/jump.cjs <place> <name> <wait> <ride steps> [pictures]`: each picture over 12% changed, with what the storms were before and after.
const path = require('node:path');
const B = require('./bench.cjs');
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops');
const I = require(path.join(OUT, 'starfieldplus/inside.js'));
I.INSIDE.on = true; I.INSIDE.falls = I.INSIDE.flashes = false;
const [place, name, wait, ride, many] = process.argv.slice(2);
const k = B.open(OUT, place.split(',').map(Number));
k.run(Number(wait)); k.act(`storm:${name}`); k.run(Number(ride) - 60);
for (let n = 0; n < 30; n += 1) { k.run(2); k.draw(); }
let was = null; let said = '';
const say = () => `${k.s.galaxy.eye.dip.toFixed(2)} ` + I.clouds.map((c) => `w${c.worst.toFixed(3)} @${c.off.toFixed(3)} s${c.size.toFixed(3)} e${c.eye.toFixed(2)}`).join(' | ');
for (let n = 0; n < Number(many ?? 240); n += 1) {
  k.run(1); k.draw();
  if (was) {
    let [c, d] = [0, 0];
    for (let i = 0; i < was.length; i += 1) { const e = Math.max(Math.abs((was[i] & 255) - (k.pixels[i] & 255)), Math.abs(((was[i] >> 8) & 255) - ((k.pixels[i] >> 8) & 255)), Math.abs(((was[i] >> 16) & 255) - ((k.pixels[i] >> 16) & 255))); d += e; if (e > 12) c += 1; }
    if (c / was.length > 0.12) console.log(n, `${((c / was.length) * 100).toFixed(0)}% mean ${(d / was.length).toFixed(1)}\n  ${said}\n  ${say()}`);
  }
  was = k.pixels.slice(); said = say();
}
