/** Every shot of the film in parts, side by side, as many at once as asked. node Temp/SUNS-LIVES/film-all.cjs <folder> [at once] [shots,] */
const { spawn } = require('node:child_process'), path = require('node:path'), os = require('node:os');
const [folder, once = String(Math.max(2, os.cpus().length - 2)), only = 'far,among,ring,world,bare,dark,old'] = process.argv.slice(2);
const PARTS = { life: 8, home: 4, heart: 2, far: 3, among: 2, ring: 4, world: 2, bare: 4, dark: 2, old: 1, blast: 4 };
const jobs = only.split(',').flatMap((s) => Array.from({ length: PARTS[s] }, (_, n) => [s, n]));
let bad = 0; const began = Date.now();
const lane = async () => { for (let j = jobs.shift(); j !== undefined; j = jobs.shift()) { const at = Date.now(); const code = await new Promise((r) => spawn(process.execPath, [path.join(__dirname, 'film.cjs'), folder, j[0], 'film', String(j[1]), String(PARTS[j[0]])], { stdio: 'inherit' }).on('close', r)); if (code !== 0) bad += 1; console.log(j.join(' '), code, ((Date.now() - at) / 1000).toFixed(0), 's'); } };
Promise.all(Array.from({ length: Number(once) }, lane)).then(() => { console.log(`all in ${((Date.now() - began) / 1000).toFixed(0)} s, ${bad} failed`); process.exitCode = bad ? 1 : 0; });
