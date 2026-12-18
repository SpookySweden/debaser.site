// GALAXY MEANING M4, THE CHART (2026-12-12): each plant breaks one rule in a copy of the check's own compile
// (Temp/omega-chart-out: run Temp/check-omega-chart.cjs's compile line first), and the check must fail on it; with nothing
// broken it must pass.
//   node Temp/cyclical/mutate-chart.cjs ["<name>|<name>"]      (only the plants whose name holds one of these)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const FROM = path.join(__dirname, '..', 'omega-chart-out');
const TO = path.join(__dirname, 'chart-plant-out');
const CHECK = path.join(__dirname, '..', 'check-omega-chart.cjs');

const CH = 'backdrops/cyclical/chart.js';
const PLANTS = [
  { name: 'nothing broken' },
  { name: 'the ball not read', from: 'if (!empty || !clearOfHoles(holes, u, v)', to: 'if (!clearOfHoles(holes, u, v)' },
  { name: 'the ball read in space in a spiral', from: "const flat = layout.kind !== 'giant';", to: 'const flat = false;' },
  { name: 'a lane past a small hole', from: '|| !clearOfHoles(holes, u, v) || !clearOfEdge(skeleton, u, v))', to: '|| !clearOfEdge(skeleton, u, v))' },
  { name: 'a lane through the uncharted part', from: '|| !clearOfHoles(holes, u, v) || !clearOfEdge(skeleton, u, v))', to: '|| !clearOfHoles(holes, u, v))' },
  { name: 'the uncharted part read only where it is read (and the second reading skipped)', from: 'const rise = length / steps / 2 / exports.LANES.ease;', to: 'const rise = -1;', also: [['function clearOfEdge(skeleton, u, v) {', 'function clearOfEdge(skeleton, u, v) {\n    return clearOfRough(skeleton, u, v);']] },
  { name: 'a trunk through the uncharted part', from: /if \(!clearOfEdge\(skeleton, systems\[a\], systems\[b\]\)\)\s*continue;/, to: '' },
  { name: 'trunks through the suns beside the seats', from: 'const [a, b] = [seats[run[i]] ?? -1, seats[run[i + 1]] ?? -1];', to: 'const [a, b] = [((seats[run[i]] ?? -2) + 1) % n, ((seats[run[i + 1]] ?? -2) + 1) % n];' },
  { name: 'no most a sun', from: /if \(lanesAt\[a\] <= exports\.LANES\.most && lanesAt\[b\] <= exports\.LANES\.most\)/, to: 'if (true)' },
  { name: 'no traces', from: 'for (const t of traces)', to: 'for (const t of [])' },
  { name: 'no lead from an island', from: /if \(bridge !== null\)\s*traces\.push/, to: 'if (false) traces.push' },
  { name: 'the lanes clause put back for HUB', from: /isSeat\[k\] > 0\s*\?\s*exports\.TIER\.hub/, to: 'isSeat[k] > 0 || joined[k].length >= 4 ? exports.TIER.hub' },
  { name: 'tiers judged before the traces', from: /reached\.fill\(0\);\s*spread\(targets\);/, to: '' },
  { name: 'a trace-only sun a PLACE', from: 'reached[k] === 1 && placed(k)', to: 'reached[k] === 1' },
  { name: 'a trunk ridden as slowly as a lane', from: 'return 0.6 + (0.2 * length) / 250;', to: 'return Math.min(3.2, 1.4 + (0.5 * length) / 250);' },
  { name: 'hops counted twice', from: 'hops[c] = hops[s] + 1;', to: 'hops[c] = hops[s] + 2;' },
  { name: 'the route the first found, not the quickest', from: 'if (t < best[c] - TIE) {', to: 'if (best[c] === Infinity) {' },
  // M4d (R12)
  { name: 'the second reading skipped (the coarse reading only)', from: 'function clearOfEdge(skeleton, u, v) {', to: 'function clearOfEdge(skeleton, u, v) {\n    return clearOfRough(skeleton, u, v);' },
  { name: 'the second reading made only for twigs', from: /!clearOfEdge\(skeleton, (?:systems\[a\]|u,)|clearOfEdge\(skeleton, systems\[k\], systems\[lead\.c\]\)/g, to: (m) => m.replace('clearOfEdge', 'clearOfRough') },
  { name: 'the trigger read only at the coarse readings (the midpoint not judged)', from: /if \(mid >= exports\.LANES\.rough\)\s*return false;/, to: '' },
  { name: 'the start of a galaxy with no anchor or seat left out', from: 'if (targets.length === 0) {', to: 'if (false) {' },
  { name: 'equal routes by whoever got there first', from: /else if \(t <= best\[c\] \+ TIE\)/, to: 'else if (false)' },
];

const only = process.argv[2] ? process.argv[2].split('|') : null;
const wanted = PLANTS.filter((p) => only === null || only.some((o) => p.name.includes(o)));
let right = 0;
for (const p of wanted) {
  fs.rmSync(TO, { recursive: true, force: true });
  fs.cpSync(FROM, TO, { recursive: true });
  if (p.from) {
    const file = path.join(TO, CH);
    const text = fs.readFileSync(file, 'utf8');
    let next = text.replace(p.from, typeof p.to === 'function' ? p.to : () => p.to);
    for (const [x, y] of p.also ?? []) next = next.replace(x, () => y);
    if (next === text) throw new Error(`mutate-chart: nothing to break for "${p.name}"`);
    fs.writeFileSync(file, next);
  }
  const r = spawnSync(process.execPath, [CHECK, TO], { encoding: 'utf8' });
  const failed = r.status !== 0;
  const should = p.from !== undefined;
  const as = failed === should;
  if (as) right += 1;
  const said = `${r.stdout}\n${r.stderr}`.split('\n').find((l) => l.startsWith('  - ') || /Error/.test(l)) || (r.stdout.trim().split('\n').pop() || '');
  console.log(`${as ? 'ok  ' : 'BAD '} ${p.name}: ${should ? (failed ? said.trim().slice(0, 160) : 'the check still passed') : failed ? `it failed: ${said.trim().slice(0, 160)}` : 'passed'}`);
}
fs.rmSync(TO, { recursive: true, force: true });
console.log(`mutate-chart: ${right} of ${wanted.length} as they should be`);
process.exit(right === wanted.length ? 0 : 1);
