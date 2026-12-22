/*
 * The two home speed checks, main's code against this branch's, in turns on one computer (never SERVER): what each says of its frames.
 *   node Temp/NIGHT-SKY/race.cjs [rounds, 2]
 */
const { execSync, spawnSync } = require('node:child_process'); const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..'); const MAIN = path.join(os.tmpdir(), 'race-main');
execSync('git fetch -q origin main && git worktree add -f --detach "' + MAIN + '" FETCH_HEAD', { cwd: ROOT, stdio: 'inherit' });
fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(MAIN, 'node_modules'), 'junction');
const CHECKS = ['check-cyclical-dive.cjs', 'check-starfieldplus-grand.cjs'];
for (const dir of [MAIN, ROOT]) { // compiled once by the runner, then asked alone; the one speed line of the second always said
  spawnSync(process.execPath, ['scripts/run-checks.cjs', '--names', CHECKS.join(',')], { cwd: dir, encoding: 'utf8' });
  const f = path.join(dir, 'Temp', CHECKS[1]); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("  ok(process.env.GRAND_TIMING === '0'", "  console.log('SPEED said', times.map((t) => t.toFixed(1)).join(' '));\n  ok(process.env.GRAND_TIMING === '0'"));
}
console.log('race on', os.cpus()[0].model.trim());
const rounds = Number(process.argv[2] ?? 2);
for (let n = 0; n < rounds; n += 1) for (const [who, dir] of n % 2 ? [['mine', ROOT], ['main', MAIN]] : [['main', MAIN], ['mine', ROOT]]) for (const c of CHECKS) {
  const r = spawnSync(process.execPath, [path.join('Temp', c)], { cwd: dir, encoding: 'utf8' });
  const said = (r.stdout + r.stderr).split('\n').filter((l) => /median .*ms|SPEED|failed:|inside \d/.test(l)).map((l) => l.trim().slice(0, 170));
  console.log(who, c.slice(6, 20), 'exit', r.status); for (const l of said) console.log('   ', l);
}
