/** Stills of several shots, side by side (a machine of its own: never SERVER). node Temp/SUNS-LIVES/stills.cjs <folder> <shot> <shot> ... */
const { spawn } = require('node:child_process'), path = require('node:path');
const [folder, ...shots] = process.argv.slice(2);
let bad = 0;
Promise.all(shots.map((s) => new Promise((r) => spawn(process.execPath, [path.join(__dirname, 'film.cjs'), folder, s, 'stills'], { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) bad += 1; r(); })))).then(() => { process.exitCode = bad ? 1 : 0; });
