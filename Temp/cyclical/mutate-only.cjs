// mutate-dive for the plants whose name holds the words given (MUTATE_ONLY), with no env prefix on the command line:
//   node Temp/cyclical/mutate-only.cjs "zoom gate"
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const run = spawnSync(process.execPath, [path.join(__dirname, 'mutate-dive.cjs')], { stdio: 'inherit', env: { ...process.env, MUTATE_ONLY: process.argv[2] ?? '' } });
process.exit(run.status ?? 1);
