/* Universe 674 made (once: the computer keeps it), then a bench on it. heavy-step WHOLECARD --on gaming-pc -- node Temp/WHOLE-CARD/pc.cjs stills.cjs|weave.cjs [what the bench takes] */
'use strict';
const { spawnSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs'), root = path.join(__dirname, '../..'), file = path.join(root, 'Temp/WHOLE-UNIVERSE/out/674.whole'), [bench, ...rest] = process.argv.slice(2);
const run = (...args) => spawnSync(process.execPath, ['--max-old-space-size=6000', ...args], { cwd: root, stdio: 'inherit' }).status ?? 1;
if (!fs.existsSync(file) && run('Temp/WHOLE-UNIVERSE/all.cjs', '--n', '674', '--look', '0') !== 0) process.exit(1);
process.exit(run(path.join('Temp/WHOLE-CARD', bench), '--file', file, '--out', path.join(__dirname, 'out'), ...rest));
