/*
 * THE ONE SLOW RUN IN THREE (the laptop, 2026-12-24): the same short flight into a cloud and out, many times over, each in a process of its own, with everything written down that could make the parts nobody touched slower too.
 *   node Temp/NEBULA-LOOK/slow-run.cjs pc=1 runs=6 [first=1] [burn=4] [tight=1] [every=4] [size=384x216] [cell=5] [galaxy=3] [cloud=3329552733]     on the GAMING PC, alone
 * tight=1: little memory (young things 1 MB, all of it 300). burn=N: so many made-up programs beside it, each walking 16 MB, for a processor and a memory held back. every=N: each Nth run is with today's old clouds.
 * A row a part: the untouched parts (middle / one in twenty), the clouds, tidying memory (ms a second), fast code thrown away (page and helper together), the helper's work, what others took.
 * At the end: the slowest third of the runs beside the quickest third, by the untouched parts, and which functions were thrown away oftener in the slow ones.
 */
const os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
if (opt.burner !== undefined) { const v = new Float32Array(1 << 22).fill(0.5); let q = 1, s = 0; for (;;) { q = (Math.imul(q, 1664525) + 1013904223) | 0; const at = (q >>> 8) & (v.length - 1); s += v[at]; v[at] = s * 1e-9; } }
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
const N = Number(opt.runs ?? 6), first = Number(opt.first ?? 1), every = Number(opt.every ?? 4), PARTS = ['rolling in', 'resting in it', 'rolling out'];
const flags = ['--trace-deopt', ...(opt.tight === '1' ? ['--max-semi-space-size=1', '--max-old-space-size=300'] : ['--max-old-space-size=2500'])];
const burners = Array.from({ length: Number(opt.burn ?? 0) }, () => spawn(process.execPath, [__filename, 'burner=1'], { stdio: 'ignore' }));
process.on('exit', () => burners.forEach((b) => b.kill()));
console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, node ${process.version}; ${N} runs, ${burners.length} beside it, ${opt.tight === '1' ? 'little memory' : 'memory as it is'}`);
const rows = [];
for (let r = first; r < first + N; r += 1) {
  const which = r % every === 0 ? 'today' : 'new', t0 = Date.now();
  const p = spawnSync(process.execPath, [...flags, path.join(__dirname, '..', 'nebula-body', 'roll.cjs'), `one=${which}`, `pc=1`, `size=${opt.size ?? '384x216'}`, `cell=${opt.cell ?? 5}`, `galaxy=${opt.galaxy ?? 3}`, `cloud=${opt.cloud ?? 3329552733}`, `bar=${opt.bar ?? 12}`, 'marks=1', `stand=${opt.stand ?? 1.5}`, `rest=${opt.rest ?? 1.5}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const lines = String(p.stdout).split('\n'), away = {}, names = {}; let part = 'before';
  for (const l of lines) {
    if (l.startsWith('MARK ')) { part = l.slice(5).trim(); continue; }
    const q = /bailout \(kind: ([\w-]+), reason: ([^)]*)\).*?<JSFunction ([^ >(]*)/.exec(l); if (q === null) continue;
    away[part] = (away[part] ?? 0) + 1; if (part !== 'before') { const k = `${q[3] || 'nameless'} (${q[2]})`; names[k] = (names[k] ?? 0) + 1; }
  }
  let said = null; for (const l of [...lines].reverse()) if (l.startsWith('{')) { said = JSON.parse(l); break; }
  if (said === null) { console.log(`RUN ${r} ${which}: no answer: ${String(p.stderr).trim().split('\n').slice(-3).join(' / ').slice(0, 400)}`); continue; }
  for (const name of PARTS) { const q = said[name]; if (q === undefined) continue; const row = { r, which, part: name, away: away[name] ?? 0, names, ...q, tidy: q.garbage * 1000, helper: (q.works[0] + q.works[2]) * 100, others: q.others * 100 }; rows.push(row);
    console.log(`RUN ${String(r).padStart(2)} ${which.padEnd(5)} ${name.padEnd(13)} untouched ${q.rest.toFixed(2)} / ${q.restSlow.toFixed(2)}   clouds ${q.ours.toFixed(2)} / ${q.oursSlow.toFixed(2)}   whole ${q.mid.toFixed(2)} / ${q.slow.toFixed(2)}   tidying ${row.tidy.toFixed(1)}   thrown away ${row.away}   helper ${row.helper.toFixed(0)}%   others ${row.others.toFixed(0)}%   free ${(q.free ?? 0).toFixed(1)} GB`); }
  console.log(`RUN ${r} took ${((Date.now() - t0) / 1000).toFixed(0)} s; thrown away before the flight: ${away.before ?? 0}`);
}
const mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
for (const part of PARTS) {
  const v = rows.filter((q) => q.which === 'new' && q.part === part).sort((a, b) => a.rest - b.rest), third = Math.max(1, Math.floor(v.length / 3)); if (v.length < 3) continue;
  const [quick, slow] = [v.slice(0, third), v.slice(-third)], say = (k, digits = 2) => `${mean(quick.map((q) => q[k] ?? 0)).toFixed(digits)} -> ${mean(slow.map((q) => q[k] ?? 0)).toFixed(digits)}`;
  console.log(`QUICK AND SLOW ${part}: untouched ${say('rest')} (all: ${v.map((q) => q.rest.toFixed(1)).join(' ')})   clouds ${say('ours')}   tidying ${say('tidy', 1)}   thrown away ${say('away', 1)}   helper ${say('helper', 0)}%   others ${say('others', 0)}%   free ${say('free', 1)}   slow runs: ${slow.map((q) => q.r).join(' ')}`);
  if (part === 'rolling in') { const all = new Set([...quick, ...slow].flatMap((q) => Object.keys(q.names))), by = [...all].map((k) => [k, mean(quick.map((q) => q.names[k] ?? 0)), mean(slow.map((q) => q.names[k] ?? 0))]).sort((a, b) => Math.abs(b[2] - b[1]) - Math.abs(a[2] - a[1])).slice(0, 10); for (const [k, a, b] of by) console.log(`   thrown away ${k}: ${a.toFixed(1)} -> ${b.toFixed(1)}`); }
}
process.exit(0);
