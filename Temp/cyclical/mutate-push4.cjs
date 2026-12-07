// Runs only push 4's plants of mutate-dive.cjs (section 11), in one compile. A word as the argument runs only that plant.
//   node Temp/cyclical/mutate-push4.cjs ["<word>"]
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WORDS = ["STARFIELDPLUS's cap", "STARFIELDPLUS's own step", 'planets pull nothing', 'never ticked', 'only once touched', '[ < ] ignored', 'one second, not', 'kept from the last dive', 'counts nothing'];
const only = process.argv[2] ? [process.argv[2]] : WORDS;
const run = spawnSync(process.execPath, [path.join(__dirname, 'mutate-dive.cjs')], { stdio: 'inherit', env: { ...process.env, MUTATE_ONLY: only.join('|') } });
process.exit(run.status ?? 1);
