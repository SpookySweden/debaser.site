// THE SEAS THAT SHRINK, switched off: every picture as before it was there, cell for cell. Visitors' ground and the readable one, from orbit, low by day and low at evening, one world of each kind.
//   node Temp/seas-that-shrink/same.cjs <commit before>            node Temp/seas-that-shrink/same.cjs <commit before> --plant   (switched on: it must come out unlike)
const { execFileSync, spawnSync } = require('node:child_process');
const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
const rev = process.argv[2];
if (spawnSync('git', ['cat-file', '-e', `${rev}^{commit}`]).status !== 0) execFileSync('git', ['fetch', '-q', '--depth=1', 'origin', rev]);
const [was, now] = [load({ rev }), load()];
if (process.argv.includes('--plant')) now.get('grown/seas-switch.ts').GROWN.seas = true;
let [bad, pictures] = [0, 0];
for (const read of [false, true]) {
  was.FIN.READ.on = now.FIN.READ.on = read;
  for (const kind of ['temperate', 'ocean', 'desert', 'ice', 'volcanic', 'eye', 'airless']) {
    try { worldOf(now, kind, 1); } catch { console.log(`no second ${kind} world`); continue; }
    for (const conf of read ? [{ away: 1.05 }] : [{ away: 2.1 }, { away: 1.012 }, { away: 1.012, sunHigh: 0.09 }]) {
      const [a, b] = [was, now].map((L) => { let px = null; fly(L, { kind, nth: 1, path: 'still', frames: 1, W: 240, H: 135, ...conf }, (f) => { px = f.px.slice(); }); return px; });
      const off = a.reduce((n, v, i) => n + (v === b[i] ? 0 : 1), 0);
      pictures += 1;
      if (off > 0) bad += 1;
      console.log(`${off === 0 ? 'same  ' : 'UNLIKE'} ${read ? 'readable' : "visitors'"} ${kind} ${JSON.stringify(conf)}: ${off} cells`);
    }
  }
}
console.log(bad === 0 ? `ALL THE SAME: ${pictures} pictures` : `${bad} of ${pictures} pictures unlike`);
process.exit(bad === 0 ? 0 : 1);
