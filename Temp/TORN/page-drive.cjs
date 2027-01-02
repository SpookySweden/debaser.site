// THE BUILT PAGE, with ?torn=1 and without: a real browser, the real helper thread, CYCLE 10. One galaxy's fall waited for and looked at, from before it is stretched to its ring; then the same page without the address, and with the new black holes.
//   node Temp/gas-way/built.cjs /tmp/torn HEAD && node Temp/TORN/page-drive.cjs /tmp/torn <out folder>
'use strict';
setTimeout(() => process.exit(3), 300_000).unref();
const fs = require('node:fs'), path = require('node:path'), { open, nap } = require('../gas-way/page-open.cjs'), [folder, out] = process.argv.slice(2), UNIT = 0.3, said = [], tell = (ok, what) => { said.push(ok); console.log(`${ok ? 'ok ' : 'RED'} ${what}`); };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const it = await open(folder, { address: '/forum?torn=1', minute: 4, cycle: 10 }), { page, sky } = it;
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  let falls = []; for (let n = 0; n < 200 && falls.length === 0; n += 1) { await nap(300); falls = await sky(() => globalThis.__torn.falls()); }
  const now = () => sky(() => ({ f: globalThis.__gas.state.cosmos.rails.f, n: globalThis.__gas.state.cosmos.cycle.n })), at = await now(); tell(falls.length > 10, `with ?torn=1 ${falls.length} falls in cycle ${at.n}`);
  // (Its making begins 54 units of its time before its date: one that is still to come, and not long.)
  const fall = falls.find(({ date }) => (date - at.f) * 600 > 30), on = () => sky(({ hole }) => { const { rails, root } = globalThis.__gas.state.cosmos, cam = { x: rails.holeX[hole], y: rails.holeY[hole], z: 20, lift: 0 }; Object.assign(root, { cam: { ...cam }, camTo: { ...cam }, roamed: true }); }, fall);
  console.log(`hole ${fall.hole}, its date ${(fall.date * 10).toFixed(2)} of 10 minutes`);
  for (const t of [10, 24, 33, 45, 84, 130]) { const due = () => now().then(({ f }) => (fall.date + ((t - 31.5) * UNIT) / 600 - f) * 600); let left = await due(); while (left > 0) { await on(); await nap(Math.min(400, left * 1000)); left = await due(); } await on(); await nap(120); await page.screenshot({ path: path.join(out, `torn-cycle-${at.n}-minute-${((fall.date * 600 + (t - 31.5) * UNIT) / 60).toFixed(2)}-of-10-zoom-20.png`) }); if (t === 33) tell(await sky((n) => globalThis.__torn.made(n), fall.n), 'the helper thread has handed it over as it falls'); }
  const errors = await it.end(); tell(errors.length === 0, `${errors.length} errors${errors.length ? `: ${errors.slice(0, 4).join(' || ')}` : ''}`);
  for (const address of ['/forum', '/forum?torn=1&holes=1']) { const other = await open(folder, { address, minute: 4, cycle: 10 }); await nap(8000); const n = (await other.sky(() => globalThis.__torn.falls())).length, bad = await other.end(); tell(n === 0 && bad.length === 0, `at ${address} none is torn (${n} falls), ${bad.length} errors`); }
  console.log(said.every(Boolean) ? 'ok: all of it' : `RED ${said.filter((v) => !v).length}`); process.exit(said.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
