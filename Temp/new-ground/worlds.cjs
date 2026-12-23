// THE NEW GROUND: every kind of world from the same places, paper as it was beside the net, to be looked at one by one. Four at once, under a minute.
//   node Temp/new-ground/worlds.cjs outdir [--clouds] [--only ice,volcanic]     outdir/<n>.rgba: old then new, 480 x 270; and list.txt
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path');
const out = process.argv[2], opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const VIEWS = [
  ['ice 1.006', { kind: 'ice', nth: 0, away: 1.006 }], ['ice 1.05', { kind: 'ice', nth: 0, away: 1.05 }], ['ice 1.7', { kind: 'ice', nth: 0, away: 1.7 }],
  ['volcanic 1.01', { kind: 'volcanic', nth: 0, away: 1.01 }], ['volcanic 1.6', { kind: 'volcanic', nth: 0, away: 1.6 }],
  ['airless 1.01', { kind: 'airless', nth: 0, away: 1.01 }], ['airless 1.4', { kind: 'airless', nth: 0, away: 1.4 }],
  ['green standing 1.002', { kind: 'temperate', nth: 0, away: 1.002 }], ['green 2 1.02', { kind: 'temperate', nth: 1, away: 1.02 }], ['green 3 1.3', { kind: 'temperate', nth: 2, away: 1.3 }],
  ['green dusk 1.01', { kind: 'temperate', nth: 0, away: 1.01, sunHigh: 0.03 }], ['green night, lights 1.02', { kind: 'temperate', nth: 0, away: 1.02, sunHigh: -0.3, lights: true }], ['green clouds 1.6', { kind: 'temperate', nth: 0, away: 1.6, clouds: true }], ['green clouds 1.015', { kind: 'temperate', nth: 0, away: 1.015, clouds: true }],
  ['eye 1.8', { kind: 'eye', nth: 0, away: 1.8 }], ['ocean 1.05', { kind: 'ocean', nth: 0, away: 1.05 }], ['sand standing 1.002', { kind: 'desert', nth: 4, away: 1.002 }],
];
if (isMainThread) {
  fs.mkdirSync(out, { recursive: true });
  const only = opt('only', '').split(',').filter(Boolean), list = VIEWS.map((v, n) => n).filter((n) => only.length === 0 || only.some((o) => VIEWS[n][0].includes(o)));
  fs.writeFileSync(path.join(out, 'list.txt'), VIEWS.map((v, n) => `${n} ${v[0]}`).join('\n') + '\n');
  const lots = [0, 1, 2, 3].map((k) => list.filter((_, i) => i % 4 === k));
  for (const lot of lots) if (lot.length) new Worker(__filename, { argv: process.argv.slice(2), workerData: lot }).on('error', (e) => { console.error(e); process.exitCode = 1; });
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const libs = [load(), load()];
  for (const L of libs) { L.FIN.READ.on = true; L.PAPER.on = true; }
  libs[1].GROUND.on = true;
  for (const n of workerData) {
    const both = [];
    try { for (const L of libs) fly(L, { path: 'drag', frames: 1, skip: 40, W: 480, H: 270, clouds: false, ...VIEWS[n][1] }, (f) => both.push(Buffer.from(f.px.buffer.slice(0)))); fs.writeFileSync(path.join(out, `${n}.rgba`), Buffer.concat(both)); } catch (e) { console.log(VIEWS[n][0], String(e).slice(0, 200)); }
  }
}
