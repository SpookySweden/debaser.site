// Push 3's check, shown red (R1205-12): each mutation breaks one thing push 3 promises in a copy of the compile, and the check
// must fail on it. Light: Node only, about a minute a mutation. node Temp/cyclical/mutate3.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const MUT = path.join(__dirname, '..', 'cyclical-mut');
const MUTATIONS = [
  { name: 'no dissolve: the next cycle jumps in at the turn', file: 'cyclical/cycle.js', from: 'exports.DISSOLVE_FROM = 0.985;', to: 'exports.DISSOLVE_FROM = 2;' },
  { name: 'no zoom: POINT B held to the turn', file: 'cyclical/sim.js', from: 'if (sigma < 1) {', to: 'if (false) {' },
  { name: 'the small count never kept up (stale goo in the spread)', file: 'cyclical/sim.js', from: 'if (small.rails !== rails || small.tw !== tw', to: 'if (true || small.tw !== tw' },
  { name: 'the clock never stops', file: 'cyclical/readout.js', from: "clock: still ? 'TIME —'", to: "clock: false ? 'TIME —'" },
  { name: 'the phase named by its id, not his words', file: 'cyclical/readout.js', from: '${phase.word}', to: '${phase.id}' },
  { name: 'strips a cell short', file: 'cyclical/readout.js', from: 'exports.STRIP_CELLS = 10;', to: 'exports.STRIP_CELLS = 9;' },
];
let bad = 0;
for (const m of MUTATIONS) {
  fs.rmSync(MUT, { recursive: true, force: true });
  fs.cpSync(OUT, MUT, { recursive: true });
  const file = path.join(MUT, m.file);
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes(m.from)) {
    console.log(`MISSING ${m.name}: "${m.from}" not in ${m.file}`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(file, src.replace(m.from, m.to));
  const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical.cjs')], { env: { ...process.env, CYCLICAL_OUT: MUT }, encoding: 'utf8' });
  const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
  if (run.status === 0) bad += 1;
  console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${m.name}: ${why.slice(0, 160)}`);
}
fs.rmSync(MUT, { recursive: true, force: true });
console.log(bad === 0 ? 'mutate3: every mutation turned the check red' : `mutate3: ${bad} mutation(s) not caught`);
process.exit(bad === 0 ? 0 : 1);
