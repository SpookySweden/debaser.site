// Compiles check-owed-renders' components (its header's tsc line) and prints which cases failed, so a red there can be told apart: mine (WatchLaterDoneKeeper) or main's.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const line = fs.readFileSync(path.join(root, 'Temp/check-owed-renders.cjs'), 'utf8').split(/\r?\n/).find((text) => /^\s*\*\s*npx tsc /.test(text));
const args = line.replace(/^\s*\*\s*npx tsc /, '').trim().split(/\s+/);
spawnSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), ...args], { cwd: root, stdio: 'ignore' });
const ran = spawnSync(process.execPath, [path.join(root, 'Temp/check-owed-renders.cjs')], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const out = (ran.stdout ?? '').split(/\r?\n/);
console.log(out.filter((text) => /FAIL|owed render|WatchLaterDoneKeeper/.test(text)).join('\n'));
console.log(`cases failed: ${out.filter((text) => /^\s+FAIL /.test(text)).length}; exit ${ran.status}`);
process.exit(0);
