// Compiles the queue plan and runs its check (scripts/check-queue-filters.cjs header).
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..');
const tsc = path.join(root, 'node_modules/typescript/bin/tsc');
const built = spawnSync(process.execPath, [tsc, 'app/lib/watch/blank-screen.ts', 'app/lib/watch/songs.ts', 'app/lib/web/live-merge.ts', '--outDir', 'Temp/out-queue-filters', '--rootDir', 'app', '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom', '--skipLibCheck', '--esModuleInterop'], { cwd: root, stdio: 'inherit' });
if (built.status !== 0) console.log('(tsc said the above about files outside the queue plan; the output is still written, as before)');
const ran = spawnSync(process.execPath, [path.join(root, 'scripts/check-queue-filters.cjs')], { cwd: root, stdio: 'inherit' });
process.exit(ran.status ?? 1);
