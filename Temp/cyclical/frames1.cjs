// Push 1's frame timing in one ALONE step: the cosmos at home, then at KNOT zoom (16), at HIGH.
//   node Temp/cyclical/frames1.cjs
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
let failed = 0;
for (const zoom of ['1', '16']) {
  const run = spawnSync(process.execPath, ['scripts/cyclical-frame.cjs', '--zoom', zoom], { cwd: ROOT, stdio: 'inherit' });
  if (run.status !== 0) failed += 1;
}
process.exit(failed === 0 ? 0 : 1);
