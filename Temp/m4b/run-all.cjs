// One heavy step for M4b: both plant runners (the compiled checks are left by `npm run checks -- --only check-omega-chart`),
// then the sheet to Temp/m4b/after.png. Every stage runs whatever the one before said. Run: node Temp/m4b/run-all.cjs
const { spawnSync } = require('node:child_process');
const stages = [
  [process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'checks', '--', '--only', 'check-omega-chart']],
  [process.execPath, ['Temp/cyclical/mutate-chart.cjs']],
  [process.execPath, ['Temp/cyclical/mutate-chart-hookup.cjs']],
  [process.execPath, ['scripts/omega-chart-sheet.cjs', 'Temp/m4b/after.png']],
  ['npx', ['tsc', '--noEmit', '-p', '.']],
  ['npx', ['eslint', 'app/lib/backdrops/cyclical/chart.ts', 'app/lib/backdrops/cyclical/structure.ts']],
];
for (const [cmd, args] of stages) {
  console.log(`\n=== node ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: cmd.startsWith('np') });
  console.log(`=== exit ${r.status}`);
}
