// Runs only push 4's plants of mutate-dive.cjs (section 11), in one compile.
//   node Temp/cyclical/mutate-push4.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WORDS = ["STARFIELDPLUS's cap", "STARFIELDPLUS's own step", 'planets pull nothing', 'never ticked', 'only once touched', '[ < ] ignored', 'one second, not', 'kept from the last dive', 'counts nothing'];
const run = spawnSync(process.execPath, [path.join(__dirname, 'mutate-dive.cjs')], { stdio: 'inherit', env: { ...process.env, MUTATE_ONLY: WORDS.join('|') } });
process.exit(run.status ?? 1);
