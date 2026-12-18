/** Plants a bug at a time in copies of scripts/checks-pool.cjs and run-checks.cjs: the check must go red on every one. */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const PICK = process.argv[2];
const PLANTS = [
  ['two a job becomes five', 'checks-pool.cjs', 'const BASE = 2;', 'const BASE = 5;'],
  ['the 5 GB line goes', 'checks-pool.cjs', 'const START_GB = 5;', 'const START_GB = 0;'],
  ['a job goes over eight', 'checks-pool.cjs', 'const MACHINE_MAX = 8;', 'const MACHINE_MAX = 30;'],
  ['nothing is ended when memory is short', 'run-checks.cjs', 'if (newest && pool.short())', 'if (false)'],
  ['an ended check counts as failed', 'run-checks.cjs', 'if (mine.ended) { queue.unshift(chain); continue; }', ''],
  ['an ended check is lost', 'run-checks.cjs', 'if (mine.ended) { queue.unshift(chain); continue; }', 'if (mine.ended) { continue; }'],
  ['the first two leave early', 'run-checks.cjs', 'while (queue.length > 0 || (!extra && extras.length > 0)) {', 'while (queue.length > 0) {'],
  ['a gone process still counts', 'checks-pool.cjs', 'if (alive(Number(m[1])) && now()', 'if (now()'],
];
let missed = 0;
for (const [name, file, a, b] of PLANTS.filter((p) => !PICK || p[0].includes(PICK))) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbm-plant-'));
  for (const f of ['run-checks.cjs', 'checks-pool.cjs', 'checks-changed.cjs', 'known-red-checks.cjs']) fs.copyFileSync(path.join(ROOT, 'scripts', f), path.join(dir, f));
  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  if (text.split(a).length !== 2) { console.log(`NOT PLANTED  ${name}`); missed += 1; continue; }
  fs.writeFileSync(path.join(dir, file), text.replace(a, () => b));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-checks-by-memory.cjs'), dir], { encoding: 'utf8', timeout: 240_000 });
  const why = `${r.stderr || ''}${r.stdout || ''}`.split('\n').find((l) => /AssertionError/.test(l)) || (r.error ? 'it never ended' : '');
  if (r.status === 0) missed += 1;
  console.log(`${r.status === 0 ? 'MISSED' : 'red   '}  ${name}: ${why.slice(0, 140)}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
const r = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-checks-by-memory.cjs')], { encoding: 'utf8', timeout: 240_000 });
console.log(r.status === 0 ? 'green on the real files' : `RED on the real files: ${r.stderr.slice(-400)}`);
process.exit(missed || r.status ? 1 : 0);
