/** Builds the film from a frozen history and watches it to its end: node Temp/PEOPLES/film-and-watch.cjs Temp/PEOPLES/out/history.json */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const run = (file, ...args) => spawnSync(process.execPath, [path.join(__dirname, file), ...args], { stdio: 'inherit' }).status ?? 1;
const out = path.join(__dirname, 'out');
process.exit(run('film.cjs', path.join(out, 'film.html'), '--frozen', path.resolve(process.argv[2])) || run('watch.cjs', path.join(out, 'film.html'), path.join(out, 'sheet.png')));
