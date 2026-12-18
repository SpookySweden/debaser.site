// M4d scratch: compile the two chart checks the way their headers say, run them, print their FAIL lines.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const tsc = (files, out, more = []) => spawnSync('npx', ['tsc', ...files, '--outDir', out, ...more, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, shell: process.platform === 'win32', stdio: 'ignore' });
const src = 'app/lib/backdrops';
tsc([`${src}/cyclical/structure.ts`, `${src}/cyclical/chart.ts`, `${src}/cyclical/skeleton.ts`], 'Temp/chart-hookup-out');
tsc([`${src}/cyclical/chart.ts`, `${src}/cyclical/layout.ts`, `${src}/starfieldplus/universe.ts`], 'Temp/omega-chart-out', ['--rootDir', 'app/lib', '--strict']);
for (const f of ['check-omega-chart-hookup.cjs', 'check-omega-chart.cjs']) {
  const r = spawnSync(process.execPath, [`Temp/${f}`], { cwd: ROOT, encoding: 'utf8' });
  const lines = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /^(FAIL|OK)|^  - |Error|^  (M4d|extras|chartOf|the whole)/.test(l));
  console.log(`== ${f} exit ${r.status}`);
  console.log(lines.slice(0, 30).map((l) => l.slice(0, 300)).join('\n'));
}
