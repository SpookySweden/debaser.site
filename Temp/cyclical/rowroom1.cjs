// The backdrops check (which compiles Temp/backdrops-out), then the row's size with every knob moved, in one heavy step.
//   node Temp/cyclical/rowroom1.cjs
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const steps = [
  ['npm', ['run', 'checks', '--', '--only', 'check-backdrops']],
  ['node', ['Temp/cyclical/row-room.cjs']],
];
let failed = 0;
for (const [cmd, args] of steps) {
  console.log(`\n=== ${cmd} ${args.join(' ')}`);
  const run = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: true });
  if (run.status !== 0) failed += 1;
}
console.log(failed === 0 ? '\nrowroom1: all green' : `\nrowroom1: ${failed} step(s) failed`);
process.exit(failed === 0 ? 0 : 1);
