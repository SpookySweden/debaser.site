// CYCLICAL: which commit on main (since b6b02ee7, when check-cyclical-moon-weight was re-pointed at QUO-55 and held) made QUO-55
// a tight system (moons cleared, variety.ts)? Binary search over main's first-parent commits that touch app/lib/backdrops: each
// step exports app/lib at that commit (git archive, read-only), compiles the check's files, and runs the probe on it.
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const sh = (c) => execSync(c, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const list = sh('git log --first-parent --reverse --format=%h b6b02ee7..origin/main -- app/lib/backdrops').trim().split('\n');
const commits = process.argv[2] ? process.argv[2].split(',') : ['b6b02ee7', ...list];
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const seen = new Map();
const probe = (sha) => {
  if (seen.has(sha)) return seen.get(sha);
  const dir = path.join(ROOT, 'Temp', 'moonbisect', sha);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  execSync(`git archive ${sha} app/lib | tar -x -C "${dir.replace(/\\/g, '/')}"`, { cwd: ROOT, shell: 'bash' });
  const lib = path.join(dir, 'app', 'lib');
  const out = path.join(dir, 'out');
  const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'starfieldplus/def.ts', 'backdrop.worker.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f));
  spawnSync(process.execPath, [TSC, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { cwd: ROOT, encoding: 'utf8' });
  const r = spawnSync(process.execPath, ['Temp/cyclical/gl2/quo55-probe.cjs'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, MOON_WEIGHT_OUT: out }, maxBuffer: 1 << 26 });
  const text = (r.stdout || '') + (r.stderr || '');
  const tight = /QUO-55 tight true/.test(text);
  const moons = (text.match(/moons per planet ([\d,]*)/) || [])[1] ?? '?';
  const line = `${sha}: tight ${tight} moons ${moons}${/Error/.test(text) && moons === '?' ? ` (${(text.match(/\w*Error[^\n]*/) || [''])[0].slice(0, 160)})` : ''}`;
  console.log(line);
  fs.rmSync(dir, { recursive: true, force: true });
  const good = moons !== '?' && !tight && moons.split(',').some((n) => Number(n) >= 2);
  seen.set(sha, { good, known: moons !== '?' });
  return seen.get(sha);
};
let lo = 0;
let hi = commits.length - 1;
const first = probe(commits[lo]);
const last = probe(commits[hi]);
if (!first.good || last.good) {
  console.log(`no clean edge: first good ${first.good}, last good ${last.good}`);
  process.exit(0);
}
while (hi - lo > 1) {
  const mid = Math.floor((lo + hi) / 2);
  const r = probe(commits[mid]);
  if (!r.known) { console.log(`unknown at ${commits[mid]}; stopping`); break; }
  if (r.good) lo = mid; else hi = mid;
}
console.log(`FIRST WITHOUT QUO-55's MOONS: ${commits[hi]} (last with them ${commits[lo]})`);
console.log(sh(`git log -1 --format="%h %ad %an %s" --date=iso ${commits[hi]}`).trim());
