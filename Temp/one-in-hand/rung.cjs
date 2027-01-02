/* The web's common grid going from one rung to the next in a real browser: the beats and the pictures before it, as it begins, while it goes over and after. (The drive's own --pulse reads any moment so.)
 *   node Temp/run-mock-drive.cjs Temp/one-in-hand/rung.cjs --built [--sky 3950:28.12] */
'use strict';
const { spawnSync } = require('node:child_process'), opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or), [N, M] = opt('--sky', '3950:28.122').split(':').map(Number);
let red = 0;
console.log(`RUNG of ${N} at minute ${M}: what the drive calls the pulse is the change of the grid`);
for (const detail of ['high']) { const run = spawnSync(process.execPath, ['scripts/drive-omega-in-hand.cjs', '--base', opt('--base'), '--gpu', '--ways', 'off', '--rounds', '3', '--at', `${N}:${M - 4}`, '--window', '2560x1440', '--detail', detail, '--as-opened', '--warm', '8', '--pulse', '--pulse-at', String(Math.round(40000 + 1000))], { stdio: 'inherit' }); red = red || run.status; }
process.exit(red ?? 1);
