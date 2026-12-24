/* The three films of its life, side by side: node Temp/GALAXY/films.cjs <out> */
'use strict';
const { spawn } = require('node:child_process'), out = process.argv[2], run = (a, env = {}) => new Promise((ok) => spawn(process.execPath, a, { stdio: 'inherit', env: { ...process.env, ...env } }).on('close', ok)), L = 'Temp/GALAXY/lives.cjs';
Promise.all([run([L, `${out}/settling`, 'settling', '--steps', '430', '--skip', '10']), run([L, `${out}/grown`, 'grown', '--steps', '520', '--skip', '200']), run([L, `${out}/meeting`, 'meeting', '--steps', '640', '--skip', '180'], { BOX: '4.4' })]).then(() => process.exit(0));
