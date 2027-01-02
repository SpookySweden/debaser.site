/* Today's map in larger windows, DETAIL on AUTO and on HIGH, one ride each: does AUTO leave galaxies out where HIGH keeps up? It serves what it times (`--built`).
 *   node Temp/one-in-hand/sizes.cjs [WxH,WxH] [auto,high] [--rest as the drive takes it] */
'use strict';
const { spawnSync } = require('node:child_process');
let red = 0;
for (const window of (process.argv[2] ?? '2560x1440,3000x1616').split(',')) for (const detail of (process.argv[3] ?? 'auto,high').split(',')) {
  const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-omega-in-hand.cjs', '--built', '--gpu', '--ways', 'off', '--rounds', '1', '--seconds', '12', '--warm', '30', '--detail', detail, '--window', window, ...process.argv.slice(4)], { stdio: 'inherit' });
  red = red || run.status;
}
process.exit(red ?? 1);
