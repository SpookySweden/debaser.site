/** `check-cyclical-dive` told to go on past a failed claim and list them all (to set one tree's beside another's): node Temp/red-glow/every-claim.cjs */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const file = path.join(__dirname, '..', 'check-cyclical-dive.cjs');
const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
for (const line of text.split('\n').filter((l) => /^\s*\*\s+npx tsc /.test(l))) spawnSync(line.replace(/^\s*\*\s+/, ''), { shell: true, stdio: 'inherit', cwd: path.join(__dirname, '..', '..') });
const head = "const assert = require('node:assert/strict');";
if (!text.includes(head)) throw new Error('the check begins otherwise now');
const soft = `const strict = require('node:assert/strict');\nconst failed = [];\nconst assert = new Proxy(strict, { get: (from, key) => typeof from[key] !== 'function' ? from[key] : (...a) => { try { return from[key](...a); } catch (e) { failed.push(String(e.message).split('\\n')[0].slice(0, 260)); return undefined; } } });\nprocess.on('exit', () => { console.log('CLAIMS FAILED ' + failed.length); for (const f of [...new Set(failed)]) console.log('FAILED: ' + f); });`;
const to = path.join(__dirname, '..', 'check-cyclical-dive-every.tmp.cjs');
fs.writeFileSync(to, text.replace(head, () => soft));
const run = spawnSync(process.execPath, [to], { stdio: 'inherit' });
fs.rmSync(to);
process.exit(run.status === null ? 1 : 0);
