// One star's sky at one hour of the universe (0 to 60), or four of them put together.
//   node Temp/NIGHT-SKY/ages.cjs <out folder> <hour>      one, kept as cells
//   node Temp/NIGHT-SKY/ages.cjs <out folder> all         the four, side by side, from what was kept
const fs = require('node:fs');
const path = require('node:path');
const P = require('./pictures.cjs');
const [out, what] = process.argv.slice(2);
const HOURS = [10, 18, 24, 44];
// One galaxy: unlit at the first, newly lit at the second, past its prime at the third, spent at the last (most are spent by minute 28).
const LIVES = [[10, 'unlit'], [18, 'young'], [24, 'fading'], [44, 'spent']];
const file = (h) => path.join(process.env.TEMP, 'ns', `age-${h}.bin`);
if (what === 'all') P.png(path.join(out, 'ages.png'), HOURS.map((h) => new Uint32Array(new Uint8Array(fs.readFileSync(file(h))).buffer)), 2);
else {
  const hour = Number(what);
  const p = P.into({ kind: 'spiral', hour, lives: LIVES });
  const g = p.sky;
  // The same star each time: by its place in the galaxy, not by what is lit.
  let [k, best] = [0, Infinity];
  g.systems.forEach((s, n) => { const off = Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - 0.5) + Math.abs(s.y) / 2000; if (off < best) [k, best] = [n, off]; });
  P.stand(p, k, { zoom: 0.05, turn: 0.35 });
  fs.writeFileSync(file(hour), Buffer.from(P.shot(p, true, 24).buffer));
  console.log('hour', hour, 'system', k, 'age', g.age, 'starless', p.gv().starless, 'gas', p.gv().gasShare);
}
