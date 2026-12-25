/*
 * THE WHEEL'S AIM AT A CLOUD (`cyclical/road.ts` CLOUD_ROAD, switched on here): what is pointed at in a cloud stays under the pointer, roll by roll, down to half its size from its middle; a star-birth cloud then gives one of its own suns, a dark one is gone through and left on the other side. Ten clouds of four galaxies, rolled by the page's own engine (`nebula-near/ride.cjs`).
 *   node Temp/check-omega-cloud-road.cjs [--plant lands|off|stuck]     each plant must turn it red
 */
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null, R = 'cyclical/road.ts';
const PLANTS = {
  // The landing on a sun from 900 units on, as it was.
  lands: [R, ' && !intoCloud(galaxy, visit, values, at)) {', ') {'],
  // No cloud is anything the road knows.
  off: [R, 'if (!CLOUD_ROAD.on) return null;', 'if (CLOUD_ROAD.on) return null;'],
  // A dark one is followed to its middle, and that is all.
  stuck: [R, "if (cloud.making.kind !== 'dark') return left > CLOUD_ROAD.lands;", 'return true;'],
};
if (plant !== null && !(plant in PLANTS)) throw new Error(`no plant ${plant}`);
const CLOUDS = [[0, 'dark', 0], [0, 'dark', 5], [1, 'dark', 2], [1, 'dark', 7], [2, 'dark', 1], [3, 'dark', 3], [0, 'birth', 0], [1, 'birth', 0], [2, 'birth', 2], [3, 'birth', 0]];
if (isMainThread) {
  const todo = CLOUDS.map((_, k) => k), got = [];
  const done = () => {
    got.sort((a, b) => a.k - b.k);
    const off = got.filter((q) => q.most > 3 || q.near > 0.62), dark = got.filter((q) => q.kind === 'dark'), birth = got.filter((q) => q.kind === 'birth'), out = dark.filter((q) => !q.out), none = birth.filter((q) => !q.sun);
    const list = got.map((q) => `${q.kind} ${q.high > 0.05 ? 'above the disc' : q.high < -0.05 ? 'below it' : 'in it'} ${q.most.toFixed(1)}`).join(', ');
    const lines = [[off.length === 0, `what is pointed at in a cloud stays there: ${got.length - off.length} of ${got.length} clouds within 3 cells of the pointer down to half their size (${list})`], [out.length === 0, `a dark cloud is gone through: ${dark.length - out.length} of ${dark.length} were left on the other side`], [none.length === 0, `in a star-birth cloud the wheel comes to a sun of its own: ${birth.length - none.length} of ${birth.length}`]];
    for (const [ok, say] of lines) console.log(`${ok ? 'ok  ' : 'FAIL'} ${say}`);
    console.log(lines.every((q) => q[0]) ? "the wheel's aim at a cloud: all held" : "the wheel's aim at a cloud: NOT held");
    process.exit(lines.every((q) => q[0]) ? 0 : 1);
  };
  const go = () => { const k = todo.shift(); if (k === undefined) return; const w = new Worker(__filename, { argv: process.argv.slice(2), workerData: { k } }); w.on('error', (e) => { console.error(e); process.exit(1); }); w.on('message', (m) => { got.push(m); w.terminate(); go(); if (got.length === CLOUDS.length) done(); }); };
  for (let n = 0; n < 4; n += 1) go();
} else {
  const { ride } = require('./nebula-near/ride.cjs'), { k } = workerData, [galaxy, kind, cloud] = CLOUDS[k];
  let [most, near, out, sun, high, ups] = [0, Infinity, false, false, 0, 0];
  const p = ride({ told: '0', galaxy, kind, cloud, road: '1', aim: 'cloud', hold: '1', blind: '1', rest: 0, stop: 0, past: 5, rolls: 44, size: '600x323', swaps: plant === null ? [] : [PLANTS[plant]] }, (q, i) => {
    high = q.it.y / q.it.size;
    if (i.meant === undefined) return;
    const { x, y } = q.env.pointer, off = Math.hypot(i.meant[0] - x, i.meant[1] - y);
    // (Till its middle is half its size off.)
    if (i.off >= 0.5 && ups === 0) { most = Math.max(most, i.meant[2] > 0 ? off : 999); near = Math.min(near, i.off); } else ups = 1;
    if (i.meant[2] < -1) out = true;
    if (i.follows >= 0) { const s = q.sky().systems[i.follows]; if (Math.hypot(s.x - q.it.x, s.y - q.it.y, s.z - q.it.z) < q.it.size * 1.05) sun = true; }
  });
  void p;
  parentPort.postMessage({ k, kind, most, near, out, sun, high });
}
