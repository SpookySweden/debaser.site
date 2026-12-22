// check-cyclical-dive's claims with its speed said, not held (its own CYCLICAL_SPEED=off), through the check runner so its header's
// compile steps run: its timing is SERVER's, measured alone, and this runs beside other work.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const run = spawnSync(process.execPath, [path.join(root, 'scripts', 'run-checks.cjs'), '--jobs', '1', '--names', 'check-cyclical-dive.cjs'], { cwd: root, stdio: 'inherit', env: { ...process.env, CYCLICAL_SPEED: 'off' } });
process.exit(run.status ?? 1);
