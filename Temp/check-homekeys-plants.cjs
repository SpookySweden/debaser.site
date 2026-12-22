// Scratch: check-cyclical-home-show's planted faults, as a check of its own so the lane can send them to the PC.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const run = spawnSync(process.execPath, [path.join(__dirname, 'check-cyclical-home-show.cjs'), '--plants'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
process.stdout.write(run.stdout);
process.stderr.write(run.stderr);
require('node:fs').writeFileSync(path.join(__dirname, 'homekeys-plants.txt'), run.stdout + run.stderr);
process.exit(run.status ?? 1);
