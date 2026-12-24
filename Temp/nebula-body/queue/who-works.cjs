// Who else works on this machine while nothing of ours runs: each program's share of the processor over 20 s. Reads only; prints names and shares, nothing else.   node Temp/who-works/look.cjs
const { spawnSync } = require('node:child_process');
const os = require('node:os');
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('for the gaming PC');
const read = () => {
  const r = spawnSync('powershell', ['-NoProfile', '-Command', 'Get-Process | ForEach-Object { "$($_.Id)|$($_.ProcessName)|$($_.CPU)|$([math]::Round($_.WorkingSet64 / 1MB))" }'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr.slice(0, 400));
  return new Map(r.stdout.trim().split(/\r?\n/).map((l) => l.split('|')).map(([id, name, cpu, mb]) => [`${id} ${name}`, { name, cpu: Number(String(cpu).replace(',', '.')) || 0, mb: Number(mb) }]));
};
const all = () => os.cpus().reduce((n, q) => { const t = q.times; return { idle: n.idle + t.idle, all: n.all + t.idle + t.user + t.sys + t.irq + t.nice }; }, { idle: 0, all: 0 });
const [a, ca, ta] = [read(), all(), Date.now()];
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20_000);
const [b, cb, tb] = [read(), all(), Date.now()];
const cores = os.cpus().length, s = (tb - ta) / 1000;
console.log(`WHO ${os.cpus()[0].model.trim()}, ${cores} threads, ${s.toFixed(0)} s: busy ${(100 * (1 - (cb.idle - ca.idle) / (cb.all - ca.all))).toFixed(0)}% in all, ${(os.freemem() / 2 ** 30).toFixed(1)} GB free`);
const by = new Map();
for (const [k, p] of b) { const was = a.get(k); if (was === undefined) continue; const q = by.get(p.name) ?? { cpu: 0, n: 0, mb: 0 }; q.cpu += p.cpu - was.cpu; q.n += 1; q.mb += p.mb; by.set(p.name, q); }
let told = 0;
for (const [name, q] of [...by].sort((x, y) => y[1].cpu - x[1].cpu).slice(0, 12)) { const share = (100 * q.cpu) / s / cores; told += share; console.log(`WHO   ${name.padEnd(28)} ${share.toFixed(1).padStart(5)}%   ${q.n} of them, ${q.mb} MB`); }
console.log(`WHO   (these together ${told.toFixed(0)}%; what is missing to the whole belongs to programs this account may not read)`);
