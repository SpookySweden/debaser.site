// one heavy step that runs everything for the report; output to stdout
process.env.TIDE_SKIP_RATES = process.env.TIDE_SKIP_RATES || '';
const { spawnSync } = require('node:child_process');
const step = (name, cmd, args, extra = {}) => {
  console.log(`\n===== ${name}: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { encoding: 'utf8', shell: true, maxBuffer: 1 << 26, ...extra });
  console.log((r.stdout || '').trimEnd());
  if (r.stderr) console.log(('STDERR: ' + r.stderr).split('\n').slice(0, 25).join('\n'));
  console.log(`===== ${name}: exit ${r.status}`);
};
if (process.argv.includes('--skip-rates')) process.env.TIDE_SKIP_RATES = '1';
step('CHECK', 'node', ['Temp/check-cyclical-tide.cjs']);
step('CHECK --time', 'node', ['Temp/check-cyclical-tide.cjs', '--time']);
step('PLANTS', 'node', ['Temp/cyclical/mutate-tide.cjs']);
step('SHEET', 'node', ['scripts/omega-tide-sheet.cjs']);
step('STRUCTURE', 'node', ['Temp/check-structure.cjs']);
step('TSC', 'npx', ['tsc', '--noEmit', '-p', '.']);
step('ESLINT', 'npx', ['eslint', 'app/lib/backdrops/cyclical/tide.ts']);
