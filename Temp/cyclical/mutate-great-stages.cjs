// CYCLICAL GL2b's check, shown red: each plant breaks one promise in a copy of great-stages.ts (the real file is never touched)
// and Temp/check-cyclical-great-stages.cjs, pointed at the copy (GREATSTAGES_SRC), must fail on it. Unplanted it must be green.
//   node Temp/cyclical/mutate-great-stages.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'great-stages.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-great-stages.cjs');
const SRC = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');

const PLANTS = [
  { name: 'the 8-minute form used after 0.6', from: ['return m.start >= WIDTH.turn;'], to: ['return false;'] },
  { name: 'a jump at a stage edge (each stage starts from 0)', from: ['closedFrom = st.closed;'], to: ['closedFrom = 0;'] },
  { name: 'offsets not zero at the start', from: ['let closedFrom = 0;'], to: ['let closedFrom = 0.1;'] },
  { name: 'two points at the end', from: ["{ name: 'ONE GALAXY', length: 210, closed: 1 }"], to: ["{ name: 'ONE GALAXY', length: 210, closed: 0.9 }"] },
  { name: 'stages out of order (TAILS and SECOND PASS swapped)', from: ["name: 'TAILS'", "name: 'SECOND PASS'"], to: ["name: 'SECOND PASS'", "name: 'TAILS'"] },
  { name: 'the larger heart dragged in a minor merger', from: ['minor: 0.1 }'], to: ['minor: 0.5 }'] },
  { name: 'lengths not summing to the form', from: ['(k.length / total) * form'], to: ['(k.length / (total + 10)) * form'] },
  { name: 'own: `larger` ignored (heart j never the larger)', from: ["meeting.larger === 1;"], to: ['false;'] },
  { name: 'own: a NaN gap goes through', from: ['Number.isFinite(sep.x) ? sep.x : 0', 'Number.isFinite(sep.y) ? sep.y : 0'], to: ['sep.x', 'sep.y'] },
  { name: 'own: the 4-minute form keeps TAILS', from: ["{ name: 'FIRST PASS', length: 30, closed: 1.03 },"], to: ["{ name: 'FIRST PASS', length: 30, closed: 1.03 },\n  { name: 'TAILS', length: 10, closed: 1.03 },"] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stages-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = (r) => (/AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '').slice(0, 170);
let bad = 0;
let planted = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    let src = SRC;
    let missing = false;
    p.from.forEach((f, i) => {
      if (!src.includes(f)) missing = true;
      else src = src.split(f).join(p.to[i]);
    });
    if (missing) { console.log(`MISSING ${p.name}: text not in the source`); bad += 1; continue; }
    planted += 1;
    const file = path.join(dir, 'great-stages.ts');
    fs.writeFileSync(file, src);
    const r = run({ GREATSTAGES_SRC: file });
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${first(r)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-great-stages: unplanted green, all ${planted} plants turned the check red` : `mutate-great-stages: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
