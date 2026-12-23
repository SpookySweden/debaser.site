// THE NEW GROUND, piece 0: does the night side light up in one picture? Film 4's evening world, down past the height where starlight begins (0.16 to 0.08 radii), by STEADY's meter: how much of the land
// changes its ink from one picture to the next, the worst picture of all, and how much of the night's own cells.
//   node Temp/new-ground/night.cjs [outdir]     new, old and the planted fault side by side; RED when the new one jumps or the plant does not
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path');
const WAYS = {
  new: { ground: true, night: true },
  'plant: the night by a switch': { ground: true, night: false },
  'paper as it was': { ground: false },
  'the live ground': { live: true },
};
const MOST = 2; // (% of the land in one picture.)
if (isMainThread) {
  const out = process.argv[2], rows = [], names = Object.keys(WAYS);
  let left = names.length;
  names.forEach((name, n) => new Worker(__filename, { workerData: { name, out } }).on('message', (m) => (rows[n] = m)).on('error', (e) => { console.error(e); process.exit(1); }).on('exit', () => {
    if (--left > 0) return;
    console.table(rows);
    const bad = [];
    if (rows[0]['worst picture, % of the land'] > MOST) bad.push('the new night jumps');
    if (rows[1]['worst picture, % of the land'] <= MOST) bad.push('the planted fault was not seen');
    console.log(bad.length ? 'RED ' + bad.join('; ') : `ok: no jump into night (at most ${MOST}% of the land in a picture), and the switch planted back is seen`);
    process.exit(bad.length ? 1 : 0);
  }));
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const { keep, compare } = require('./meter.cjs');
  const { name, out } = workerData, way = WAYS[name], L = load();
  L.FIN.READ.on = true;
  L.PAPER.on = !way.live;
  if (way.ground) Object.assign(L.GROUND, { on: true, night: way.night, net: false });
  let was = null, worst = { pop: 0, high: 0 }, stills = [], sum = 0, count = 0;
  fly(L, { kind: 'temperate', nth: 0, path: 'down', away: 1.06, frames: 150, W: 480, H: 270, sunHigh: 0.2, clouds: false }, (f) => {
    const high = Math.hypot(f.probe.CE[0], f.probe.CE[1], f.probe.CE[2]) - 1;
    if (high > 0.2) return;
    const k = keep(f);
    if (was !== null) { const r = compare(was, k, null, null), pop = (100 * r.pop) / Math.max(1, r.ground); sum += pop; count += 1; if (pop > worst.pop) { worst = { pop, high }; stills = [was, k]; } }
    was = k;
  });
  if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name.replace(/\W+/g, '-') + '.rgba'), Buffer.concat(stills.map((s) => Buffer.from(s.px.buffer)))); }
  parentPort.postMessage({ way: name, 'worst picture, % of the land': +worst.pop.toFixed(2), 'at (radii up)': +worst.high.toFixed(4), 'middling picture, %': +(sum / count).toFixed(2), pictures: count });
}
