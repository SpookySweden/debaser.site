/*
 * THE LAST CLOTH IS HELD (docs/lanes/the-web/FEEDBACK.md, 26 December, 05:24Z; app/lib/backdrops/cyclical/under-pane.ts): with the web on, past 36:00 no patch of it is made any more, and the last ones stay till the cycle ends, for the ending is drawn with them.
 *   1. from 35:54 to 36:06 the web is the same web: no more of its cells change than in the twelve seconds before;
 *   2. from 36:00 on not a patch is asked for, whether one stands or rolls, and at 38:00, 44:00 and 50:00 it is there;
 *   3. with the next cycle it is gone, helper and all;
 *   4. whoever comes only at 40:00 has none, and nothing is asked for.
 * The page's own door in plain node (Temp/ONE-CLOTH/page.cjs), two notches in, helpers' times set.
 * Seen red: `--plants`: all let go at 36:00, as it was; the hour's next patches asked for as ever; kept into the next cycle.
 * Run: node Temp/check-omega-last-cloth.cjs [--plants]      (some three minutes; the first run in a fresh copy makes the web first)
 */
'use strict';
const { spawnSync } = require('node:child_process'), at = process.argv.indexOf('--plant');
const PLANTS = {
  'let go at 36:00': ['  const last1 = minute >= HOUR.to;', '  const last1 = minute >= HOUR.to;\n  if (last1) endUnder();'],
  'goes on asking': ['  if (!last1) ask(', '  ask('],
  'kept into the next cycle': ['if (pane !== null && (pane.key !== key || minute < HOUR.from)) endUnder();', ''],
};
if (process.argv.includes('--plants')) { let missed = 0; for (const name of Object.keys(PLANTS)) { const run = spawnSync(process.execPath, ['--max-old-space-size=6000', __filename, '--plant', name], { encoding: 'utf8' }), red = /^RED[^\n]*/m.exec(run.stdout)?.[0]; if (run.status !== 1 || !red) missed += 1; console.log(run.status === 1 && red ? `caught: ${name} (${red.slice(0, 170)})` : `MISSED: ${name}\n${(run.stdout + run.stderr).slice(-500)}`); } process.exit(missed === 0 ? 0 : 1); }
const planted = at < 0 ? null : (file, source) => { if (!file.replace(/\\/g, '/').endsWith('/under-pane.ts')) return source; const [a, b] = PLANTS[process.argv[at + 1]]; if (source.split(a).length !== 2) throw new Error(`the plant has lost its line: ${a}`); return source.replace(a, () => b); };
const { page } = require('./ONE-CLOTH/page.cjs'); let red = 0; const claim = (n, right, what) => { if (!right) red += 1; console.log(`${right ? 'ok ' : 'RED'} ${n}: ${what}`); };
const asked = () => page.asked.filter(({ kind }) => kind === 'patch').length, web = (p) => { p.draw(); const its = p.pane().underWeb(); return its === null ? null : Uint32Array.from(its); }, lit = (px) => { if (px === null) return 0; let n = 0; for (const v of px) if ((v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255) > 60) n += 1; return (100 * n) / px.length; };
const other = (a, b) => { if (a === null || b === null) return 100; let n = 0; for (let i = 0; i < a.length; i += 1) if (Math.abs((a[i] & 255) - (b[i] & 255)) + Math.abs(((a[i] >> 8) & 255) - ((b[i] >> 8) & 255)) > 60) n += 1; return (100 * n) / a.length; };
const to = (p, m) => { p.e.clock.now += (m - (p.state.cosmos.n - p.first) * 60 - p.minute()) * 60000; for (let i = 0; i < 40; i += 1) p.tick(6, 6); };
(async () => {
  const p = await page({ w: 384, h: 216, minute: 35.3, n: 456, cycle: 60, planted }); p.first = p.state.cosmos.n; p.tick(60, 30); p.point(9765); for (let i = 0; i < 2; i += 1) { p.act('wheel-in'); p.tick(30, 6); }
  let k = 0; while (k < 1400 && (p.pane().underWaits() || p.pane().underMakes())) { p.tick(1, k % 6 === 0 ? 1 : 0); k += 1; }
  to(p, 35.6); const a = web(p); to(p, 35.8); const b = web(p); to(p, 36.0); const had = asked(), c = web(p); const [before, over] = [other(a, b), other(b, c)];
  claim(1, lit(b) > 20 && over <= Math.max(3, 2 * before), `over 36:00 the web is the same (${over.toFixed(1)} in 100 of its cells another, ${before.toFixed(1)} in the twelve seconds before; ${lit(b).toFixed(0)} in 100 lit)`);
  const there = []; for (const m of [38, 44, 50]) { to(p, m); there.push(lit(web(p))); } p.act('wheel-in'); p.tick(120, 6); p.act('wheel-out'); p.tick(120, 6);
  claim(2, asked() === had, `past 36:00 ${asked() - had} patches are asked for`); claim(2, Math.min(...there) > 20, `and it stands at 38:00, 44:00 and 50:00 (${there.map((v) => v.toFixed(0)).join(', ')} in 100 lit)`);
  const helpers = () => p.helpers.filter((h) => !h.dead).length, were = helpers(); to(p, 62); claim(3, p.state.cosmos.n === p.first + 1 && p.pane().underWeb() === null && helpers() < were, `in the next cycle it is gone (cycle ${p.state.cosmos.n}, ${helpers()} helpers of ${were} left)`);
  const q = await page({ w: 384, h: 216, minute: 40, n: 456, cycle: 60, planted }), then = asked(); q.tick(120, 30); q.act('wheel-in'); q.tick(200, 20); claim(4, q.pane().underWeb() === null && asked() === then, `whoever comes at 40:00 has none, and ${asked() - then} patches are asked for`);
  process.exit(red === 0 ? 0 : 1);
})();
