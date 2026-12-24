/* Single pictures of the film with the map in them, ready to look at: node Temp/WHOLE/film-keys.cjs <folder> 168,246,289 */
'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const dir = process.argv[2], keys = process.argv[3].split(','), run = (file, ...args) => new Promise((done, fail) => { const p = spawn(process.execPath, ['--max-old-space-size=5000', path.join(__dirname, file), dir, ...args], { stdio: 'inherit' }); p.on('close', (c) => (c === 0 ? done() : fail(new Error(file)))); });
(async () => {
  await Promise.all([0, 1, 2].map((i) => keys.filter((k) => Number(k) >= 372).filter((_, q) => q % 3 === i)).filter((k) => k.length).map((k) => run('film.cjs', '--only', k.join(','))));
  const outer = keys.filter((k) => Number(k) < 336).join(','), near = keys.filter((k) => Number(k) >= 300).join(','); if (outer) await run('film-out.cjs', '--only', outer); if (near) await Promise.all([run('film-map.cjs', '--only', near), run('film-map.cjs', '--only', near, '--today')]);
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
