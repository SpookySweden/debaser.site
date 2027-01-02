/* Universe 674 made, then its stills on this computer's own card: both drawers with as many points as a small card takes, and the card alone with more. heavy-step WHOLECARD --on gaming-pc -- node Temp/WHOLE-CARD/pc.cjs */
'use strict';
const { spawnSync } = require('node:child_process'), path = require('node:path'), root = path.join(__dirname, '../..'), file = path.join(root, 'Temp/WHOLE-UNIVERSE/out/674.whole'), out = path.join(__dirname, 'out');
const run = (...args) => spawnSync(process.execPath, ['--max-old-space-size=6000', ...args], { cwd: root, stdio: 'inherit' }).status ?? 1;
if (!require('node:fs').existsSync(file) && run('Temp/WHOLE-UNIVERSE/all.cjs', '--n', '674', '--look', '0') !== 0) process.exit(1);
let bad = 0;
for (const rest of [['--views', '3,2,1,1/2,1/4,1/8,1/16'], ['--by', 'card', '--fine', '2.5', '--tag', '-more'], ['--by', 'card', '--fine', '7', '--tag', '-most'], ['--by', 'card', '--dots', '0', '--tag', '-no-dots', '--views', '1/2,1/4,1/8']]) bad += run('Temp/WHOLE-CARD/stills.cjs', '--file', file, '--out', out, '--real', '1', ...rest) === 0 ? 0 : 1;
process.exit(bad ? 1 : 0);
