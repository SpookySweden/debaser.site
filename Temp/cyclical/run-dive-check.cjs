// The dive check on this folder's own fresh compile (Temp/cyclical/dive-plant-out), compiled first: one heavy step.
//   node Temp/cyclical/run-dive-check.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (spawnSync(process.execPath, [path.join(__dirname, 'compile-dive.cjs')], { stdio: 'inherit' }).status !== 0) process.exit(2);
const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical-dive.cjs')], { stdio: 'inherit', env: { ...process.env, CYCLICAL_DIVE_OUT: path.join(__dirname, 'dive-plant-out') } });
process.exit(run.status ?? 1);
