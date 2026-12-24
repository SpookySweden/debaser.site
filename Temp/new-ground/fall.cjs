// THE NEW GROUND, D3: the way down, picture by picture, with the helper threads working: what each costs, how many pieces and cuts, what is late, how many nets are on their way from one cut to another. (laptop.cjs gives the times against an older ground.)
//   node Temp/new-ground/fall.cjs [every=6] [kind:nth] [--prof]      (--prof: which functions the page's thread spends the fall in)
const { performance } = require('node:perf_hooks');
const { open, flight } = require('./laptop.cjs');
const every = Number(process.argv[2] ?? 6), [kind, nth] = ((process.argv[3] ?? '--').startsWith('--') ? 'temperate:0' : process.argv[3]).split(':');
const PROF = process.argv.includes('--prof'), session = PROF ? new (require('node:inspector').Session)() : null, ask = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
(async () => {
  const L = open('net'), rows = [];
  let profiling = false;
  let last = process.threadCpuUsage?.();
  await flight(L, ['', kind, Number(nth), 1.006, true], (n, took, high) => { const now = process.threadCpuUsage?.(), C = L.NET.COUNT; rows.push([n, high, took, last ? (now.user + now.system - last.user - last.system) / 1000 : 0, C.ms, C.bakeMs, C.pieces, C.flat, C.snipped, C.cut, C.late, C.gliding ?? 0, C.tiles, C.laid ?? 0, C.old ?? 0]); }, () => { if (PROF && rows.length === 0 && !profiling) { profiling = true; session.connect(); session.post('Profiler.enable'); session.post('Profiler.setSamplingInterval', { interval: 200 }); session.post('Profiler.start'); } last = process.threadCpuUsage?.(); });
  if (PROF) { const { profile } = await ask('Profiler.stop'), id = new Map(profile.nodes.map((n) => [n.id, n])), by = {}; let all = 0; profile.samples.forEach((q, i) => { const f = id.get(q).callFrame, k = `${f.functionName || '(no name)'}:${f.lineNumber}`; if (/\((program|idle)\)/.test(k)) return; all += profile.timeDeltas[i]; by[k] = (by[k] ?? 0) + profile.timeDeltas[i]; }); console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 42).map(([k, v]) => `${((100 * v) / all).toFixed(1)}% ${k}`).join('  ')); }
  console.log('   n    high   all   cpu  down  cutg  pieces  flat  snip   cut  late  glid tiles  laid   old');
  for (let n = 0; n < rows.length; n += every) console.log(rows[n].map((v, k) => (k === 1 ? v.toFixed(4) : k > 1 && k < 6 ? v.toFixed(1) : String(v)).padStart(6)).join(''));
  console.log('the slowest:');
  for (const r of rows.slice(20).sort((a, b) => b[3] - a[3]).slice(0, 14)) console.log(r.map((v, k) => (k === 1 ? v.toFixed(4) : k > 1 && k < 6 ? v.toFixed(1) : String(v)).padStart(6)).join(''));
  const at = (k, p) => rows.slice(20).map((r) => r[k]).sort((a, b) => a - b)[Math.floor((rows.length - 20) * p)];
  console.log('middle / one in twenty / the most:', [[2, 'all'], [3, 'cpu'], [4, 'down'], [9, 'cuts']].map(([k, n]) => `${n} ${at(k, 0.5).toFixed(1)} / ${at(k, 0.95).toFixed(1)} / ${at(k, 0.9999).toFixed(1)}`).join('; '));
  process.exit(0);
})();
