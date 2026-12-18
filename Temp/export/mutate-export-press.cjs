/** Red first for Temp/check-export-press.cjs: unplanted green, then each planted bug must turn it red. Run: node Temp/export/mutate-export-press.cjs */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'plants');
fs.mkdirSync(OUT, { recursive: true });
const FILES = { EXPORTPRESS_SRC: 'app/lib/export/export-press.ts', DOWNLOADLOG_SRC: 'app/lib/downloads/download-log.ts', DOWNLOADPRESS_SRC: 'app/lib/downloads/download-press.ts' };
const PLANTS = [
  ['another storage key sent', 'EXPORTPRESS_SRC', "key.startsWith(PACE_KEY_PREFIX)", "key.startsWith('debaser-')"],
  ["the refusal's words lost", 'EXPORTPRESS_SRC', "words: typeof answer?.error === 'string' ? answer.error : COULD_NOT", 'words: COULD_NOT'],
  ['the line kind dropped on read', 'DOWNLOADLOG_SRC', "typeof (line as DownloadLine).again === 'object' &&", "typeof (line as DownloadLine).again === 'object' && (line as DownloadLine).again.thing === undefined &&"],
  ['an export line settled turns back into MEDIA', 'DOWNLOADLOG_SRC', 'const next = lineFor(line.again, outcome', 'const next = lineFor({ ...line.again, thing: undefined }, outcome'],
  ['a guest offered the key', 'EXPORTPRESS_SRC', "return user !== null && user.email !== '';", 'return user !== null;'],
  ['the job not followed', 'EXPORTPRESS_SRC', 'return watchJob({ ...line, stopOnLeave: true }, userId, onStep);', "return { state: 'sent', name: '' };"],
  ['an export line watched at /api/web/download/jobs', 'DOWNLOADPRESS_SRC', 'const mine = isExportJob(job);', 'const mine = false;'],
  ['FETCH AGAIN on an export line asks /api/web/download', 'DOWNLOADLOG_SRC', "return line.again.thing === 'export' ?", "return false ?"],
  ['a DOWNLOADS list over 200,000 bytes sent whole', 'EXPORTPRESS_SRC', 'while (bytes({ browser: copy }) > max && copy[downloadsKey].length > 0)', 'while (false && copy[downloadsKey].length > 0)'],
  ['an export stop sent to the zip route', 'DOWNLOADPRESS_SRC', 'fetch(isExportJob(job) ?', 'fetch(false ?'],
];
const run = (env) => spawnSync('node', [path.join(ROOT, 'Temp', 'check-export-press.cjs')], { env: { ...process.env, ...env }, encoding: 'utf8' });
let bad = 0;
const base = run({});
console.log(`unplanted: ${base.status === 0 ? 'green (as it must be)' : 'RED?!\n' + base.stdout + base.stderr}`);
if (base.status !== 0) process.exit(1);
for (const [name, env, from, to] of PLANTS) {
  const text = fs.readFileSync(path.join(ROOT, FILES[env]), 'utf8').replace(/\r\n/g, '\n');
  if (!text.includes(from)) { console.log(`PLANT NOT APPLIED: ${name}`); bad += 1; continue; }
  const file = path.join(OUT, `${env}-${PLANTS.findIndex((p) => p[0] === name)}.ts`);
  fs.writeFileSync(file, text.replace(from, to));
  const r = run({ [env]: file });
  const first = (r.stderr || r.stdout).split('\n').find((l) => /Error|assert/i.test(l)) || '';
  console.log(`${r.status === 0 ? 'STILL GREEN (bad)' : 'red'}: ${name} ${first.slice(0, 110)}`);
  if (r.status === 0) bad += 1;
}
fs.rmSync(OUT, { recursive: true, force: true });
process.exit(bad === 0 ? 0 : 1);
