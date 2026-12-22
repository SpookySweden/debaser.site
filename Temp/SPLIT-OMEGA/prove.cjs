/*
 * SPLIT OMEGA, one command for the proof: node Temp/SPLIT-OMEGA/prove.cjs [part of parts, "1/4"] [--plant] [--before COMMIT]
 * Before the split: today's code against a copy of it that split.cjs has cut. After it: COMMIT (the last one not split) against what is here.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const names = fs.readFileSync(path.join(__dirname, 'same-sky.cjs'), 'utf8').split('const SCENES = {')[1].split('\n};')[0].match(/^  '?[a-z-]+'?: \(L\)/gm).map((s) => s.replace(/[' ]|: \(L\)/g, '').replace(':(L)', ''));
const [part, parts] = (process.argv[2]?.match(/^\d+\/\d+$/) ? process.argv[2] : '1/1').split('/').map(Number);
const only = names.filter((_, i) => i % parts === part - 1);
const at = process.argv.indexOf('--before');
const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' }); if (r.status !== 0) process.exit(r.status ?? 1); };
let [a, b] = [at > 0 ? process.argv[at + 1] : '.', '.'];
let tmp = null;
if (at < 0) {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'split-omega-'));
  fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
  run([path.join(__dirname, 'split.cjs'), '--write', '--to', path.join(tmp, 'app', 'lib', 'backdrops', 'starfieldplus')]);
  b = tmp;
}
const extra = process.argv.includes('--plant') ? ['--plant'] : [];
run([path.join(__dirname, 'same-sky.cjs'), a, b, '--only', only.join(','), '--jobs', String(Math.min(4, os.cpus().length)), ...extra]);
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
