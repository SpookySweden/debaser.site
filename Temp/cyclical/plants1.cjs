// Push 1's red-first run in one heavy step: the readout check compiled and its plants, then the sandbox plants.
//   node Temp/cyclical/plants1.cjs
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const steps = [
  ['npm', ['run', 'checks', '--', '--only', 'check-cyclical']],
  ['node', ['Temp/cyclical/mutate-readout.cjs']],
  ['node', ['Temp/cyclical/mutate-sandbox.cjs']],
];
let failed = 0;
for (const [cmd, args] of steps) {
  console.log(`\n=== ${cmd} ${args.join(' ')}`);
  const run = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: true });
  if (run.status !== 0) failed += 1;
}
console.log(failed === 0 ? '\nplants1: all green' : `\nplants1: ${failed} step(s) failed`);
process.exit(failed === 0 ? 0 : 1);
