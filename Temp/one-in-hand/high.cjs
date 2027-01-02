/* DETAIL HIGH on a computer that keeps up: do its fine dots stay? Both large windows, without the new holes and with them, each long enough to be judged (20 s to get ready, 15 s of judging).
 *   node Temp/run-mock-drive.cjs Temp/one-in-hand/high.cjs --built */
'use strict';
const { spawnSync } = require('node:child_process'), opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
let red = 0;
for (const size of ['2400x1292', '2560x1440']) for (const search of ['', '?holes=1']) {
  console.log(`HIGH in a window of ${size}, ${search === '' ? "today's holes" : 'the new holes'}`);
  const run = spawnSync(process.execPath, ['scripts/drive-omega-in-hand.cjs', '--base', opt('--base'), '--gpu', '--ways', 'off', '--rounds', '1', '--at', '3950:31', '--window', size, '--detail', 'high', '--as-opened', '--warm', '45', '--seconds', '20', ...(search === '' ? [] : ['--search', search])], { stdio: 'inherit' }); red = red || run.status;
}
process.exit(red ?? 1);
