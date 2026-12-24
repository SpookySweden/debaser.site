/* One cut alone, timed at 5 dots on 1920 by 1080 and at his own window's 4 dots, one after the other: about a minute and a half.
 *   node "<lane>\\heavy-step.cjs" BLOCK-2 --alone --worker-only -- node Temp/BLOCK/speed-plain.cjs */
'use strict';
const { spawnSync } = require('node:child_process');
const path = require('node:path');
let bad = 0;
for (const size of ['384x216', '600x323']) bad += spawnSync(process.execPath, [path.join(__dirname, '..', 'omega-block-speed.cjs'), '--plain', '--size', size], { stdio: 'inherit' }).status === 0 ? 0 : 1;
process.exit(bad === 0 ? 0 : 1);
