/*
 * Red first for Temp/check-leaguebot-restyle-6c.cjs without touching the working files: compile the components as the
 * last commit has them (the old look) into the check's own output folder, run the check there, and expect it to fail.
 *   node Temp/red-leaguebot-restyle-6c.cjs [ref]   (ref defaults to the "6c, proof first" commit, found by its message:
 *   it added the check and touched no component, so it still has the old look; HEAD has the new look since 6c landed)
 * Only the Team table's export is added to the old LeagueLive.tsx, so the check can reach it.
 * Afterwards run the check normally (npm run checks -- --only check-leaguebot-restyle-6c) to compile the new look again.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execSync, spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const ref =
  process.argv[2] ||
  execSync('git log --format=%H -1 --fixed-strings --grep="LEAGUEBOT RESTYLE 6c, proof first"', { cwd: root, encoding: 'utf8' }).trim();
if (!ref) {
  console.error('red-leaguebot-restyle-6c: no "6c, proof first" commit found; give the old-look commit as the argument');
  process.exit(2);
}
console.log(`old look from ${ref}`);
const copy = path.join(__dirname, 'red6c');
const out = path.join(__dirname, 'leaguebot-restyle-6c-out');
fs.rmSync(copy, { recursive: true, force: true });
fs.rmSync(out, { recursive: true, force: true });
// The working app (everything they import), then the three components as the commit has them. No tar: Git Bash's tar
// reads "C:" in a path as a remote host.
fs.cpSync(path.join(root, 'app'), path.join(copy, 'app'), { recursive: true });
for (const f of ['LeagueLive.tsx', 'LeagueChampion.tsx', 'LeagueItemCard.tsx']) {
  const old = execSync(`git show ${ref}:app/components/${f}`, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  fs.writeFileSync(path.join(copy, 'app/components', f), old);
}

const live = path.join(copy, 'app/components/LeagueLive.tsx');
const before = fs.readFileSync(live, 'utf8');
const after = before.replace(/^function Team\(/m, 'export function Team(');
if (after === before && !/^export function Team\(/m.test(before)) {
  console.error('could not find the Team table in the old LeagueLive.tsx');
  process.exit(2);
}
fs.writeFileSync(live, after);

const files = ['LeagueLive.tsx', 'LeagueChampion.tsx', 'LeagueItemCard.tsx'].map((f) => path.join(copy, 'app/components', f));
const tsc = spawnSync(
  'npx',
  ['tsc', ...files, '--rootDir', path.join(copy, 'app'), '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--jsx', 'react-jsx', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule', '--strictNullChecks'],
  { cwd: root, stdio: 'inherit', shell: true },
);
if (tsc.status !== 0) {
  fs.rmSync(copy, { recursive: true, force: true });
  console.error(`tsc failed on the old look (${tsc.status})`);
  process.exit(2);
}
const run = spawnSync(process.execPath, [path.join(__dirname, 'check-leaguebot-restyle-6c.cjs')], { cwd: root, encoding: 'utf8' });
process.stdout.write(run.stdout);
process.stderr.write(run.stderr);
fs.rmSync(copy, { recursive: true, force: true });
if (run.status === 0) {
  console.log('\nNOT RED: the check passes on the old look, so it proves nothing');
  process.exit(1);
}
console.log(`\nRED as it should be (check exit ${run.status} on ${ref})`);
