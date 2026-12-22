/*
 * SPLIT OMEGA, the frame time: two trees, the same frames of the same skies, in turns on one machine (A, B, B, A, ...).
 *   node Temp/SPLIT-OMEGA/time.cjs [COMMIT before] [rounds, 6] [--control]     no commit: today's code against a copy split.cjs has cut
 * The verdict is for home, alone: heavy-step --alone. The sky's own clock ticks the same in both (same-sky.cjs), so both do the
 * same work and only the machine's clock differs. Says the median frame of each and what B costs; red past 5% AND 0.15 ms.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const X = require('./same-sky.cjs');
const ROOT = path.join(__dirname, '..', '..');
const PLACES = {
  galaxy: (L) => { const p = X.omega(L, {}, { wide: true }); p.skip(60); return p; },
  system: (L) => { const p = X.omega(L, {}, { wide: true }); const g = p.sky(); X.SIM(L).goTo(g, X.pick(g, (s) => X.rocky(s) >= 0), p.gv()); p.skip(330); return p; },
  ground: (L) => { const p = X.omega(L, {}, { wide: true }); const g = p.sky(); const k = X.pick(g, (s) => X.rocky(s) >= 0); X.SIM(L).goTo(g, k, p.gv(), X.rocky(g.systems[k])); p.skip(330); X.down(p, 54); return p; },
  rush: (L) => { const p = X.plus(L, { mode: 'rush', speed: 90 }, true); p.skip(60); return p; },
};
if (process.argv[2] === '--one') {
  const [, , , root, place] = process.argv;
  const p = PLACES[place](X.loader(root));
  p.run(60, 1e9);
  const took = [];
  for (let k = 0; k < 240; k += 1) { const t = process.hrtime.bigint(); p.run(1, 1e9); took.push(Number(process.hrtime.bigint() - t) / 1e6); }
  took.sort((a, b) => a - b);
  process.stdout.write(JSON.stringify([took[120], took[216]]));
} else {
  const commit = process.argv[2] && !/^\d+$/.test(process.argv[2]) ? process.argv[2] : null;
  const rounds = Number(process.argv.slice(2).find((a) => /^\d{1,2}$/.test(a)) ?? 6);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'split-time-'));
  const trees = { before: ROOT, after: ROOT };
  if (commit) {
    execFileSync('git', ['archive', '-o', path.join(tmp, 'a.tar'), commit, 'app/lib'], { cwd: ROOT });
    execFileSync('tar', ['-xf', 'a.tar'], { cwd: tmp });
    trees.before = tmp;
  } else {
    fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
    execFileSync(process.execPath, [path.join(__dirname, 'split.cjs'), '--write', '--to', path.join(tmp, 'app', 'lib', 'backdrops', 'starfieldplus')], { cwd: ROOT });
    trees.after = tmp;
  }
  // --control: before against before, how far two runs of the same code stand apart on this machine.
  if (process.argv.includes('--control')) trees.after = trees.before;
  const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
  let bad = 0;
  console.log(`SPLIT OMEGA frame time on ${os.cpus()[0].model.trim()}, ${rounds} rounds, 240 frames of 455 x 256 cells each`);
  for (const place of Object.keys(PLACES)) {
    const got = { before: [], after: [] };
    for (let n = 0; n < rounds; n += 1) for (const which of n % 2 ? ['after', 'before'] : ['before', 'after']) {
      const r = spawnSync(process.execPath, [__filename, '--one', trees[which], place], { encoding: 'utf8', env: process.env });
      if (r.status !== 0) throw new Error(r.stderr.slice(0, 800));
      got[which].push(JSON.parse(r.stdout));
    }
    const [a, b, a9, b9] = [med(got.before.map((x) => x[0])), med(got.after.map((x) => x[0])), med(got.before.map((x) => x[1])), med(got.after.map((x) => x[1]))];
    const red = b - a > 0.15 && b > a * 1.05;
    if (red) bad += 1;
    console.log(`${red ? 'RED ' : 'ok  '} ${place.padEnd(7)} median ${a.toFixed(2)} -> ${b.toFixed(2)} ms (${((b / a - 1) * 100).toFixed(1)}%), 90th ${a9.toFixed(2)} -> ${b9.toFixed(2)}; each round ${got.before.map((x) => x[0].toFixed(2)).join(' ')} | ${got.after.map((x) => x[0].toFixed(2)).join(' ')}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
