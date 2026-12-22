/** RED GLOW 2: old against new in turns on one computer, old against old beside it (laptop.cjs plays each): `node turns.cjs <old commit> <place/size/moment,...> [rounds]`. SAME=1: the same galaxy at the same age in both. Never on SERVER. */
const { spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const [old, cases, rounds = '5'] = process.argv.slice(2);
if (os.hostname().toUpperCase() === 'SERVER') { console.log('speed is never measured on SERVER'); process.exit(2); }
const ROOT = path.join(__dirname, '..', '..');
const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'old-'));
execFileSync('git', ['archive', '-o', path.join(tree, 'o.tar'), old, 'app/lib'], { cwd: ROOT });
execFileSync('tar', ['-xf', 'o.tar'], { cwd: tree });
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
for (const [place, size, at] of cases.split(',').map((c) => c.split('/'))) {
  const got = { old: [], now: [], again: [] };
  const turns = [['old', 'now', 'again'], ['again', 'old', 'now'], ['now', 'again', 'old']];
  for (let n = 0; n < Number(rounds); n += 1) for (const which of turns[n % 3]) {
    const r = spawnSync(process.execPath, [path.join(__dirname, 'laptop.cjs'), '--one', `${place}:${size}`, '--screen', '1920x1080', '--frames', '240', '--detail', 'high', which === 'now' ? ROOT : tree], { encoding: 'utf8', env: { ...process.env, AT: at } });
    try { got[which].push(JSON.parse(r.stdout.trim().split('\n').pop()).mid); } catch { console.log(`NOT MEASURED ${which}: ${r.stderr.slice(0, 300)}`); }
  }
  console.log(`${process.env.SAME ? 'SAME ' : ''}${place} size ${size} minute ${(at * 60).toFixed(0)}: old ${med(got.old)?.toFixed(2)} new ${med(got.now)?.toFixed(2)} old again ${med(got.again)?.toFixed(2)} ms  [${got.old.map((x) => x.toFixed(2)).join(' ')} | ${got.now.map((x) => x.toFixed(2)).join(' ')} | ${got.again.map((x) => x.toFixed(2)).join(' ')}]`);
}
