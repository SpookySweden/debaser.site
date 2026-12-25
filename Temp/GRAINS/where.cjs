/* WHERE A THICK KNOT SPENDS ITS TIME: `cost.cjs` under the profiler, against an older tree in turns, the functions by their own share.   node Temp/GRAINS/where.cjs <size> <folder of the older tree> */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process'), [size, was] = process.argv.slice(2), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'where-'));
spawnSync(process.execPath, ['--cpu-prof', `--cpu-prof-dir=${dir}`, path.join(__dirname, 'cost.cjs'), size, '--was', was], { encoding: 'utf8', maxBuffer: 1e9 });
const p = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir)[0]), 'utf8')), by = new Map(p.nodes.map((n) => [n.id, n])), own = new Map(); let all = 0; p.samples.forEach((id, k) => { const c = by.get(id).callFrame, key = `${c.functionName || '(no name)'} ${c.url.split('/').slice(-3).join('/')}:${c.lineNumber + 1}`; own.set(key, (own.get(key) ?? 0) + p.timeDeltas[k]); all += p.timeDeltas[k]; });
for (const [key, t] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 36)) console.log(`OWN ${((100 * t) / all).toFixed(1).padStart(5)}  ${key}`); process.exit(0);
