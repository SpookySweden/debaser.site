// M4d scratch: compile like chk.cjs does, then run both plant runners; print their lines.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const tsc = (files, out, more = []) => spawnSync('npx', ['tsc', ...files, '--outDir', out, ...more, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, shell: process.platform === 'win32', stdio: 'ignore' });
const src = 'app/lib/backdrops';
tsc([`${src}/cyclical/structure.ts`, `${src}/cyclical/chart.ts`, `${src}/cyclical/skeleton.ts`], 'Temp/chart-hookup-out');
tsc([`${src}/cyclical/chart.ts`, `${src}/cyclical/layout.ts`, `${src}/starfieldplus/universe.ts`], 'Temp/omega-chart-out', ['--rootDir', 'app/lib', '--strict']);
for (const f of ['mutate-chart.cjs', 'mutate-chart-hookup.cjs']) {
  const r = spawnSync(process.execPath, [`Temp/cyclical/${f}`], { cwd: ROOT, encoding: 'utf8' });
  console.log(`== ${f} exit ${r.status}`);
  console.log(`${r.stdout}${r.stderr}`.split('\n').filter((l) => /^(ok|BAD|mutate)|Error/.test(l)).map((l) => l.slice(0, 230)).join('\n'));
}
