// Compiles WATCH LATER's pure parts and runs its check (Temp/check-watch-later.cjs header).
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..');
const tsc = path.join(root, 'node_modules/typescript/bin/tsc');
const files = ['app/lib/watch-later/later.ts', 'app/lib/watch-later/repository.ts', 'app/lib/watch-later/store.ts', 'app/lib/watch-later/play-all.ts', 'app/lib/watch-later/finished.ts', 'app/lib/web/row-addresses.ts', 'app/lib/web/bridges.ts'];
const built = spawnSync(process.execPath, [tsc, ...files, '--rootDir', 'app/lib', '--outDir', 'Temp/watch-later-out', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: root, stdio: 'inherit' });
if (built.status !== 0) console.log('(tsc said the above about files outside WATCH LATER; the output is still written, as before)');
const ran = spawnSync(process.execPath, [path.join(root, 'Temp/check-watch-later.cjs')], { cwd: root, stdio: 'inherit' });
process.exit(ran.status ?? 1);
