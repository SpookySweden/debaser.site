/* eslint-disable */
// Does a page opened a minute later show the same map as one that stood there, with nothing shared at all? The web from today's code, 240 x 135; and again with the pace's clock on.   node Temp/shared/late.cjs
'use strict';
process.env.ONE_TIME_PART ??= 'late'; const P1 = require('../check-omega-one-time.cjs'), path = require('node:path'), fs = require('node:fs'), { clock, pass, differ } = P1, out = path.join(__dirname, 'late-out'); P1.build(out);
const dice = (...pages) => { for (const p of pages) { let seed = 77; p.env.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); } }, drawn = (pages, n = 100) => { for (let i = 0; i < n; i += 1) { pass(pages, 1 / 30, 30); for (const p of pages) p.draw(); } };
for (const on of [false, true]) for (const wide of [false, true]) {
  clock.real = require(path.join(out, 'backdrops/cyclical/cycle.js')).CYCLE_EPOCH + 24 * 3600000 + 1300000; const a = P1.open(out, on); pass([a], 5, 30); drawn([a], 5); pass([a], 60, 30); const c = P1.open(out, on); pass([a, c], 1, 30); if (wide) for (const p of [a, c]) p.act('wide'); const row = [];
  for (const s of [5, 15, 50, 60, 120]) { pass([a, c], s, 30); dice(a, c); drawn([a, c]); const [x, y] = [a.draw(), c.draw()]; const cells = []; x.forEach((v, i) => { if (v !== y[i]) cells.push(i); }); const e = cells.slice(0, 4).map((i) => `${i % P1.W},${Math.floor(i / P1.W)} ${x[i].toString(16)}/${y[i].toString(16)}`); row.push(`+${s} s: ${cells.length} (${e.join(' ')})`); }
  console.log(`one clock ${on ? 'on' : 'off'}, ${wide ? 'both asked for the whole map' : 'as each opened'}: ${row.join(' · ')}; cameras ${JSON.stringify([a, c].map((p) => p.state.cosmos.root.cam.z))}; states ${Object.keys(a.state.cosmos).filter((k) => { try { return typeof a.state.cosmos[k] !== 'object' && a.state.cosmos[k] !== c.state.cosmos[k]; } catch { return false; } }).map((k) => `${k} ${a.state.cosmos[k]}/${c.state.cosmos[k]}`).join(', ')}`);
}
fs.rmSync(out, { recursive: true, force: true });
