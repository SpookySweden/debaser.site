/** Stills of several shots, side by side, and the types (a machine of its own: never SERVER). node Temp/SUNS-LIVES/stills.cjs <folder> <shot> <shot> ... */
const { spawn } = require('node:child_process'), path = require('node:path');
const [folder, ...shots] = process.argv.slice(2);
let bad = 0;
const run = (args) => new Promise((r) => spawn(process.execPath, args, { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) { bad += 1; console.log('FAILED', args.slice(-3).join(' ')); } r(); }));
Promise.all([run([path.join(__dirname, '..', '..', 'node_modules', 'typescript', 'bin', 'tsc'), '-p', __dirname]).then(() => console.log('types looked at')), ...shots.map((s) => run([path.join(__dirname, 'film.cjs'), folder, s, 'stills']))]).then(() => { process.exitCode = bad ? 1 : 0; });
