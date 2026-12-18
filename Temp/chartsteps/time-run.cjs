// M4d: compile the hook-up check's tree, then time the pieces (Temp/chartsteps/time.cjs). One heavy step: node Temp/chartsteps/time-run.cjs
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const src = 'app/lib/backdrops/cyclical';
spawnSync('npx', ['tsc', `${src}/structure.ts`, `${src}/chart.ts`, `${src}/skeleton.ts`, '--outDir', 'Temp/chart-hookup-out', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, shell: process.platform === 'win32', stdio: 'ignore' });
const r = spawnSync(process.execPath, [path.join(__dirname, 'time.cjs')], { cwd: ROOT, encoding: 'utf8' });
process.stdout.write(`${r.stdout}${r.stderr}`);
console.log(`machine: ${require('node:os').hostname()}, ${require('node:os').cpus()[0].model}`);
process.exit(r.status ?? 1);
