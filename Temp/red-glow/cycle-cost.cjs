/**
 * How long making a cycle takes, an older commit against this copy, in turns on one machine (never on SERVER):
 *   node Temp/red-glow/cycle-cost.cjs <old commit>
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { load, ROOT } = require('./kit.cjs');
const old = process.argv[2];
if (!old || os.hostname().toUpperCase() === 'SERVER') { console.log('say which old commit; and not on SERVER'); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cycle-old-'));
for (const file of execFileSync('git', ['ls-tree', '-r', '--name-only', old, '--', 'app/lib', 'app/theme'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)) {
  fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true });
  fs.writeFileSync(path.join(tmp, file), execFileSync('git', ['show', `${old}:${file}`], { cwd: ROOT, maxBuffer: 64 << 20 }));
}
const trees = { old: load(tmp, 'cycle-old'), new: load(undefined, 'cycle-new') };
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
for (const detail of ['high', 'medium', 'low']) {
  // `made`: the cycle alone. `ready`: with what the web asks at once, before its first picture (places, traits) and just after (the galaxies' lives).
  const got = { old: { made: [], ready: [] }, new: { made: [], ready: [] } };
  for (let k = 0; k < 24; k += 1) for (const which of k % 2 ? ['new', 'old'] : ['old', 'new']) {
    const { R, P, S } = trees[which];
    const from = performance.now();
    const cycle = R.makeCycle(0, 3000 + k, { detail });
    const made = performance.now();
    P.placesOf(cycle); S.traitsOf(cycle); R.patchRailsOf(cycle);
    if (k >= 4) { got[which].made.push(made - from); got[which].ready.push(performance.now() - from); }
  }
  console.log(`${detail.toUpperCase()}: a cycle made ${med(got.old.made).toFixed(1)} -> ${med(got.new.made).toFixed(1)} ms; with its places and lives ${med(got.old.ready).toFixed(1)} -> ${med(got.new.ready).toFixed(1)} ms (middle of 20, ${os.hostname()}, ${os.cpus()[0].model.trim()})`);
}
fs.rmSync(tmp, { recursive: true, force: true });
