// What Windows' own trace looks like when tracerpt has read it (a look, once, for held.cjs).
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-')), etl = path.join(dir, 'k.etl'), run = (c, a) => { const r = spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1e9 }); console.log(`$ ${c} ${a.join(' ')} -> ${r.status}\n${(r.stdout + r.stderr).trim().slice(0, 1500)}`); return r; };
run('logman', ['query', 'providers', 'Windows Kernel Trace']);
run('logman', ['start', 'NT Kernel Logger', '-p', 'Windows Kernel Trace', '0x2913', '-o', etl, '-ets', '-bs', '1024', '-nb', '64', '256']);
const t = performance.timeOrigin + performance.now(); while (performance.timeOrigin + performance.now() < t + 700) { /* work */ } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 120);
run('logman', ['stop', 'NT Kernel Logger', '-ets']);
console.log('etl MB', fs.existsSync(etl) ? fs.statSync(etl).size / 1e6 : null, 'pid', process.pid, 'from', t);
const csv = path.join(dir, 'd.csv'), a = Date.now(); run('tracerpt', [etl, '-o', csv, '-of', 'CSV', '-summary', path.join(dir, 's.txt'), '-y']);
console.log('read in', Date.now() - a, 'ms;', fs.existsSync(csv) ? fs.statSync(csv).size / 1e6 : null, 'MB');
const lines = fs.readFileSync(csv, 'utf8').split('\n'), seen = new Map(); console.log(lines[0]); for (const l of lines.slice(1)) { const k = l.split(',').slice(0, 2).join(',').replace(/\s+/g, ' '); const n = (seen.get(k) ?? 0) + 1; seen.set(k, n); if (n <= 2) console.log(l.slice(0, 420)); }
console.log([...seen].map(([k, n]) => `${k} ${n}`).join(' | '));
