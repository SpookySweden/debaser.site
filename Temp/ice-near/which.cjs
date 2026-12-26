/**
 * WHICH OF THE CLIMATE'S SWITCHES COSTS WHAT, standing close over the ground: the site's own ground code, one process a set of switches, in turns, at the same places.
 *   node Temp/ice-near/which.cjs [world s42p3] [away 1.004] [rounds 3]         the table
 *   node Temp/ice-near/which.cjs one <world> <away> <switches> [prof]          one of them
 */
const { spawnSync } = require('node:child_process'); const path = require('node:path');
const PLACES = [[0.62, 0.34, 0.71], [-0.55, -0.2, 0.81], [0.3, 0.6, -0.74]];
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], at = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
if (process.argv[2] === 'one') {
  const [, , , id, away, asked, prof] = process.argv; const { open } = require('../world-pasts/lib.cjs'), { fly } = require('../terrain-readable/lib.cjs'); const L0 = open(); const F = L0.get('climate-first.ts').CLIMATE_FIRST;
  L0.P.PASTS.on = L0.P.PASTS.wet = L0.P.PASTS.dry = false; for (const k of asked.split(',')) if (k === 'pale') L0.G.PALE.ice = true; else if (k !== 'none') { if (!(k in F)) throw new Error(k); F[k] = true; }
  let took = 0; const T = { ...L0.T }, was = L0.T.terrainDraw; T.terrainDraw = (...a) => { const t = performance.now(), r = was(...a); took = performance.now() - t; return r; }; const L = { ...L0, T };
  const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const out = []; let S = null; if (prof) { S = new (require('node:inspector').Session)(); S.connect(); S.post('Profiler.enable'); }
  for (const [k, p] of PLACES.entries()) { const g = unit(p), t = unit([g[2], 0, -g[0]]), ms = []; let made = 0, last = null; fly(L, { id, path: 'still', away: +away, frames: 190, W: 600, H: 323, over: { g, t } }, (f) => { if (f.n === 70 && S) S.post('Profiler.start'); if (f.n >= 70) { ms.push(took); made += f.stats.baked ?? 0; } last = f; });
    if (S) S.post('Profiler.stop', (e, { profile }) => { const self = new Map(), by = new Map(profile.nodes.map((n) => [n.id, n])); let all = 0; profile.samples.forEach((s, i) => { const n = by.get(s), d = profile.timeDeltas[i]; const name = `${n.callFrame.functionName || '?'} ${path.basename(n.callFrame.url)}:${n.callFrame.lineNumber + 1}`; self.set(name, (self.get(name) ?? 0) + d); all += d; }); console.log(`place ${k}:`, [...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n, d]) => `${n} ${(d / 1000 / 120).toFixed(2)}`).join(' | ')); });
    out.push([mid(ms), at(ms, 0.95), made, last.w.kind, last.w.water, require('node:crypto').createHash('sha1').update(Buffer.from(last.px.buffer)).digest('hex').slice(0, 6), Object.entries(last.stats).filter(([, v]) => typeof v === 'number').map(([a, v]) => `${a}=${+v.toFixed(2)}`).join(' ')]); }
  console.log('RESULT ' + JSON.stringify(out));
} else {
  const [, , id = 's42p3', away = '1.004', rounds = '3'] = process.argv; const all = 'seas,on,winds,storm,ice,pale'; const sets = ['none', 'pale', 'seas,on', 'seas,on,winds', 'seas,on,storm', 'seas,on,ice,pale', 'seas,on,winds,storm', all]; const T = sets.map(() => PLACES.map(() => [[], []])); const say = sets.map(() => null);
  for (let r = 0; r < +rounds; r += 1) for (let n = 0; n < sets.length; n += 1) { const s = r % 2 ? sets.length - 1 - n : n; const q = spawnSync('node', [__filename, 'one', id, away, sets[s]], { encoding: 'utf8', maxBuffer: 1e8 }); const line = q.stdout.split('\n').find((l) => l.startsWith('RESULT ')); if (!line) { console.log(sets[s], 'FAILED', (q.stderr.match(/^.*Error.*$/m) ?? [q.stderr.slice(0, 500)])[0]); continue; } const v = JSON.parse(line.slice(7)); v.forEach((p, k) => { T[s][k][0].push(p[0]); T[s][k][1].push(p[1]); }); say[s] = v; }
  console.log(id, 'at', away, '| middle / one in twenty, ms, at three places'); sets.forEach((s, n) => console.log(s.padEnd(30), T[n].map(([a, b]) => `${mid(a).toFixed(2)} / ${mid(b).toFixed(2)}`).join('   '), say[n] ? `${say[n][0][3]} sea ${(+say[n][0][4]).toFixed(2)} ${say[n].map((p) => p[5]).join(' ')}` : ''));
  sets.forEach((s, n) => { if (say[n]) console.log(s, '|', say[n].map((p) => p[6]).join('  ||  ').slice(0, 700)); });
  for (const s of ['none', all]) console.log('PROFILE', s, '\n' + spawnSync('node', [__filename, 'one', id, away, s, 'prof'], { encoding: 'utf8', maxBuffer: 1e8 }).stdout.split('\n').filter((l) => l.startsWith('place')).join('\n'));
}
