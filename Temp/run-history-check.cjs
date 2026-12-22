// Compiles the sources named in Temp/check-history-visits.cjs's header, then runs it (one node command for heavy-step).
const { readFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const header = readFileSync(require('node:path').join(__dirname, 'check-history-visits.cjs'), 'utf8').split('\n').find((l) => l.includes('npx tsc'));
const args = header.slice(header.indexOf('npx tsc') + 8).trim().split(/\s+/);
const tsc = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...args], { stdio: 'inherit' });
if (tsc.status !== 0) console.log('(tsc reported errors, running the check anyway)');
const run = spawnSync(process.execPath, ['Temp/check-history-visits.cjs'], { stdio: 'inherit' });
process.exit(run.status ?? 1);
