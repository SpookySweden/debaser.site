// Push 3b: compile the dive, then re-render the stages sheet into the push3b pictures folder (one heavy step).
//   node Temp/cyclical/sheet-3b.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const run = (file, args) => spawnSync(process.execPath, [path.join(__dirname, file), ...args], { stdio: 'inherit' }).status;
if (run('compile-dive.cjs', []) !== 0) process.exit(2);
process.exit(run('stage-pictures.cjs', ['I:/DEBASER/sessions/handovers/starfield-2-pictures/push3b']) ?? 1);
