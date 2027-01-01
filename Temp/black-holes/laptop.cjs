// The ride of `cost.cjs` on ONE computer, one universe after another, and the sum: node Temp/black-holes/laptop.cjs 1|2|3 [--control] --watch
// Two rides of six universes each, the twelve that `time.sh` sends to GitHub.
'use strict';
const { spawnSync } = require('node:child_process');
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const RIDES = { 1: [[3901, 30], [3915, 33], [3927, 31], [3939, 29], [3950, 34], [3963, 32]], 2: [[3908, 36], [3921, 38], [3933, 35], [3944, 41], [3956, 37], [3970, 39]],
  // (The third, where the two disagree: the first, third and fifth of each, chosen before it was ridden.)
  3: [[3901, 30], [3908, 36], [3927, 31], [3933, 35], [3950, 34], [3956, 37]] };
const [which, ...more] = process.argv.slice(2);
const COST = path.join(__dirname, 'cost.cjs');
const folder = mkdtempSync(path.join(os.tmpdir(), 'bh-ride-'));
try {
  const logs = RIDES[which].map(([n, m]) => {
    const { stdout, stderr, status } = spawnSync(process.execPath, [COST, String(n), String(m), ...more], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (status !== 0) throw new Error(`${n}: ${stderr.slice(0, 400)}`);
    const file = path.join(folder, `${n}.log`);
    writeFileSync(file, stdout);
    for (const line of stdout.split('\n').filter((l) => l.startsWith('COST'))) console.log(line);
    return file;
  });
  console.log(`RIDE ${which} ${more.join(' ')} on ${os.cpus()[0].model}`);
  console.log(spawnSync(process.execPath, [COST, '--sum', ...logs], { encoding: 'utf8' }).stdout);
} finally {
  rmSync(folder, { recursive: true, force: true });
}
