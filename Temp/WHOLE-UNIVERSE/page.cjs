/* A file made, put on a shelf of its own, and the page driven with it (for a machine that has neither). node Temp/WHOLE-UNIVERSE/page.cjs [drive] [what the drive takes] */
'use strict';
const { spawnSync } = require('node:child_process'), path = require('node:path'), root = path.join(__dirname, '../..'), [drive = 'scripts/drive-omega-whole.cjs', ...rest] = process.argv.slice(2);
const run = (...args) => { const r = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', env: { ...process.env, OMEGA_WHOLE_DIR: path.join(__dirname, 'shelf') } }); if (r.status !== 0) process.exit(r.status ?? 1); };
// (A file that lies there already goes along to another computer, and is not made again: the making wants 8 GB.)
if (!require('node:fs').existsSync(path.join(__dirname, 'shelf/4/674.whole'))) run('Temp/WHOLE-UNIVERSE/all.cjs', '--n', '674', '--look', '0', '--public', '1'); run('Temp/run-mock-drive.cjs', drive, '--built', ...rest);
