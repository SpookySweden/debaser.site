// Runs Temp/check-cyclical-dive.cjs on compile-dive's fresh compile (Temp/cyclical/dive-plant-out), not the stale default.
//   node Temp/cyclical/compile-dive.cjs, then node Temp/cyclical/run-dive-fresh.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical-dive.cjs')], {
  stdio: 'inherit',
  env: { ...process.env, CYCLICAL_DIVE_OUT: path.join(__dirname, 'dive-plant-out'), ...(process.argv[2] === 'claims' ? { CYCLICAL_SPEED: 'off' } : {}) },
});
process.exit(run.status ?? 1);
