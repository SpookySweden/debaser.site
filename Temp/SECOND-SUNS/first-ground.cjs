/* THE FIRST PICTURES ON THE GROUND UNDER AN EVENING, with the sky overhead and without it (NEBULA BODY's question, 2026-12-25): each start a fresh process, the two sides turn about, so neither is always first.
     node Temp/SECOND-SUNS/first-ground.cjs [starts=9] [without=81ab99397]      (GitHub; numbers only) */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), { build, open, stand, PLACES, TMP } = require('./laptop.cjs'), OUT = { with: path.join(TMP, 'first-ground-with'), without: path.join(TMP, 'first-ground-without') };
if (process.argv[2] === 'one') {
  const [, , , side, place, w, h] = process.argv, M = open(OUT[side]), own = M.D.omegaEngine.render, took = []; M.AIR.EVENING.on = true;
  M.D.omegaEngine.render = (...a) => { const t = process.hrtime.bigint(); const r = own(...a); took.push(Number(process.hrtime.bigint() - t) / 1e6); return r; };
  stand(M, PLACES[Number(place)], Number(w), Number(h), false); console.log(`TOOK ${JSON.stringify(took.slice(0, 8))}`); process.exit(0);
}
(async () => {
  const [starts, base] = [Number(process.argv[2] || 9), process.argv[3] || '81ab99397']; if (spawnSync('git', ['cat-file', '-e', `${base}^{commit}`]).status !== 0) spawnSync('git', ['fetch', '-q', '--depth', '1', 'origin', spawnSync('git', ['ls-remote', 'origin', 'main'], { encoding: 'utf8' }).stdout.split('\t')[0]]);
  const rev = spawnSync('git', ['cat-file', '-e', `${base}^{commit}`]).status === 0 ? base : 'FETCH_HEAD'; console.log(`FIRST against ${rev}`); await build(rev, OUT.without); await build(null, OUT.with); const mid = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  for (const [w, h] of [[384, 216], [600, 323]]) for (const place of [0, 1, 2]) { const got = { with: [], without: [] };
    for (let n = 0; n < starts; n += 1) for (const side of n % 2 === 0 ? ['with', 'without'] : ['without', 'with']) { const r = spawnSync(process.execPath, [__filename, 'one', side, String(place), String(w), String(h)], { encoding: 'utf8' }), line = r.stdout.split('\n').find((l) => l.startsWith('TOOK ')); if (line === undefined) throw new Error((r.stderr || r.stdout).slice(-800)); got[side].push(JSON.parse(line.slice(5))); }
    for (const side of ['without', 'with']) console.log(`FIRST ${w}x${h} ${PLACES[place].name}, ${side.padEnd(7)}: ${[0, 1, 2, 3, 4, 5].map((k) => { const v = got[side].map((q) => q[k]); return `${mid(v).toFixed(0)} (${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)})`; }).join(', ')} ms`); }
  process.exit(0);
})();
