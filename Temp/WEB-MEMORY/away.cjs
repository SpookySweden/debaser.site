/* ON GITHUB'S COMPUTERS: the page built, and then what is asked, one after the other, each into Temp/WEB-MEMORY/out (the fleet's --keep).
   node Temp/WEB-MEMORY/away.cjs "opening none --off" "opening map --key journey=cloth --map 80" "meter hour --key journey=cloth --cycle 30"     (which tool, the file's name, its own words) */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process'), HERE = __dirname, ROOT = path.join(HERE, '../..'), COPY = path.join(ROOT, '..', 'web-memory-page'), OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const run = (list) => { const t = Date.now(), r = spawnSync(process.execPath, list, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 }); console.log(`${path.basename(list[0])} ${list.slice(2).join(' ')}: ${((Date.now() - t) / 1000).toFixed(0)} s, ${r.status}`); return r; };
const built = run([path.join(HERE, 'build.cjs'), ROOT, COPY]); if (built.status !== 0) { console.log(built.stdout.slice(-3000), built.stderr.slice(-3000)); process.exit(1); }
let bad = 0; for (const one of process.argv.slice(2)) { const [tool, name, ...words] = one.split(' '), r = run([path.join(HERE, `${tool}.cjs`), COPY, '--out', path.join(OUT, `${name}.json`), ...words]); fs.writeFileSync(path.join(OUT, `${name}.log`), r.stdout + r.stderr); console.log(r.stdout.split('\n').map((l) => l.slice(0, 260)).join('\n').slice(0, 14000)); if (r.status !== 0) { bad += 1; console.log(r.stderr.slice(-1500)); } } process.exit(bad ? 1 : 0);
