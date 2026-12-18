// GALAXY MEANING M4's hook-up (2026-12-18): each plant breaks one thing in a copy of the hook-up check's own compile
// (Temp/chart-hookup-out: run Temp/check-omega-chart-hookup.cjs's compile line first), and the check must fail on it; with
// nothing broken it must pass.
//   node Temp/cyclical/mutate-chart-hookup.cjs ["<name>|<name>"]      (only the plants whose name holds one of these)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const FROM = path.join(__dirname, '..', 'chart-hookup-out');
const TO = path.join(__dirname, 'chart-hookup-plant-out');
const CHECK = path.join(__dirname, '..', 'check-omega-chart-hookup.cjs');

const ST = 'cyclical/structure.js';
const CH = 'cyclical/chart.js';
const PLANTS = [
  { name: 'nothing broken' },
  { name: 'the chart not carried on the structure', file: ST, from: 'cast: spec.cast ?? null, chart }', to: 'cast: spec.cast ?? null }' },
  { name: 'every sun counted charted', file: ST, from: 'charted: lay.charted,', to: 'charted: new Uint8Array(lay.systems.length).fill(1),' },
  { name: 'no sun on any seat', file: ST, from: 'seats: lay.seats,', to: 'seats: new Int16Array(lay.seats.length).fill(-1),' },
  { name: 'the uncharted part never read', file: ST, from: 'roughAt: skeleton.roughAt }', to: 'roughAt: () => 0 }' },
  { name: 'no trunks handed in', file: ST, from: 'trunks: skeleton.edges.map(([a, b]) => [a, b])', to: 'trunks: []' },
  { name: 'the runs handed in place of the edges', file: ST, from: 'skeleton.edges.map(([a, b]) => [a, b])', to: 'skeleton.trunks.flatMap((t) => t.runs)' },
  { name: 'the first edge only', file: ST, from: 'skeleton.edges.map(([a, b]) => [a, b])', to: 'skeleton.edges.slice(0, 1).map(([a, b]) => [a, b])' },
  { name: 'the lanes clause put back for HUB', file: CH, from: /isSeat\[k\] > 0\s*\?\s*exports\.TIER\.hub/, to: 'isSeat[k] > 0 || joined[k].length >= 4 ? exports.TIER.hub' },
  { name: 'tiers judged before the traces', file: CH, from: /reached\.fill\(0\);\s*spread\(targets\);/, to: '' },
  { name: 'a trace-only sun a PLACE', file: CH, from: 'reached[k] === 1 && placed(k)', to: 'reached[k] === 1' },
  { name: 'a giant on a spiral\'s reach', file: CH, from: /layout\.kind === 'giant' \? exports\.LANES\.reachGiant : exports\.LANES\.reach/, to: 'exports.LANES.reach' },
  { name: 'the ball test off', file: CH, from: 'if (!empty || !clearOfHoles(holes, u, v)', to: 'if (!clearOfHoles(holes, u, v)' },
  { name: 'lanes half the reach', file: CH, from: /reach: 520/, to: 'reach: 260' },
  { name: 'no anchor', file: ST, from: 'seats: skeleton.seats,', to: 'seats: skeleton.seats.map(() => ({ anchor: false })),' },
  { name: 'lanes without a reach', file: CH, from: /reach: 520/, to: 'reach: 5200' },
  // M4c THE TWIGS (each is one of R10's proofs; the compile is tsc's, so `let` and `??` stay as written)
  { name: 'the ball test reading the extras (stage one on every laid sun)', file: CH, from: /const n = Math\.min\(all, [^;]*;/, to: 'const n = all;' },
  { name: 'a twig to a later sun', file: CH, from: /for \(let c = 0; c < k; c \+= 1\) \{\s*if \(!ok\(c\) \|\| solid\[c\] === 0\)\s*continue;/, to: 'for (let c = 0; c < all; c += 1) { if (c === k || !ok(c)) continue;' },
  { name: 'a twig to a sun with no trunk or lane', file: CH, from: /if \(!ok\(c\) \|\| solid\[c\] === 0\)\s*continue;/, to: 'if (!ok(c)) continue;' },
  { name: 'the uncharted test skipped in the extras tiers', file: CH, from: /chart\.tier\[k\] = !ok\(k\)/, to: 'chart.tier[k] = !ok(k) && k < n' },
  { name: 'two lines to an extra sun', file: CH, from: /solid\[k\] = 1;\s*if \(blocked\)/, to: 'solid[k] = 1; { const x = near.find((q) => q.c !== c && q.gap <= R * R); if (x) { lines.push({ a: x.c, b: k, kind: exports.LINE.lane }); joined[x.c].push(k); joined[k].push(x.c); } } if (blocked)' },
  { name: 'the crossing test off', file: CH, from: /\|\| \(flat && crossesAny\(systems\[k\], systems\[c\], c\)\)/, to: '' },
  { name: 'the six-line limit off', file: CH, from: /joined\[c\]\.length >= 6/, to: 'false' },
  { name: 'an extra a HUB', file: CH, from: /: reached\[k\] === 1 && placed\(k\)/, to: ': k >= n && joined[k].length > 0 ? exports.TIER.hub : reached[k] === 1 && placed(k)' },
  { name: 'core not carried', file: ST, from: ', core: lay.core }', to: ' }' },
  // M4d (R12)
  { name: 'equal routes by whoever got there first (the old rule): proof 4 by stops', file: CH, from: /else if \(t <= best\[c\] \+ TIE\)/, to: 'else if (false)' },
  { name: 'equal routes by the list place alone, the fewer-stops rule dropped (an equivalent mutant: the result is as canonical)', equivalent: true, file: CH, from: 'hops[s] + 1 < hops[c] || (hops[s] + 1 === hops[c] && s < through)', to: 's < through' },
  { name: 'the start of a galaxy with no anchor or seat left out', file: CH, from: 'if (targets.length === 0) {', to: 'if (false) {' },
  { name: 'a pause that leaves work behind (the extras\' marks kept between walks)', file: CH, from: /const solid = new Uint8Array\(all\);/, to: 'const solid = (exports.__solid ??= new Uint8Array(all));' },
  { name: 'a pause that reorders the work (one extra sun passed over at every pause)', file: CH, from: /if \(k > n && \(k - n\) % exports\.EXTRAS_PER_PIECE === 0\)\s*yield;/, to: 'if (k > n && (k - n) % exports.EXTRAS_PER_PIECE === 0) { yield; k += 1; if (k >= all) break; }' },
  { name: 'the extras charted to the nearest of any kind (a trace twig over 900)', file: CH, from: /if \(gap <= exports\.LANES\.trace \* exports\.LANES\.trace\)\s*near\.push\(\{ c, gap \}\);\s*\}\s*near\.sort/, to: 'near.push({ c, gap });\n}\nnear.sort' },
];

const only = process.argv[2] ? process.argv[2].split('|') : null;
const wanted = PLANTS.filter((p) => only === null || only.some((o) => p.name.includes(o)));
let right = 0;
for (const p of wanted) {
  fs.rmSync(TO, { recursive: true, force: true });
  fs.cpSync(FROM, TO, { recursive: true });
  if (p.from) {
    const file = path.join(TO, p.file);
    const text = fs.readFileSync(file, 'utf8');
    let next = text.replace(p.from, typeof p.to === 'function' ? p.to : () => p.to);
    for (const [x, y] of p.also ?? []) next = next.replace(x, () => y);
    if (next === text) throw new Error(`mutate-chart-hookup: nothing to break for "${p.name}"`);
    fs.writeFileSync(file, next);
  }
  const r = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, CHART_HOOKUP_OUT: TO } });
  const failed = r.status !== 0;
  const should = p.from !== undefined && p.equivalent !== true;
  const as = failed === should;
  if (as) right += 1;
  const said = `${r.stdout}\n${r.stderr}`.split('\n').find((l) => l.startsWith('  - ') || /Error/.test(l)) || (r.stdout.trim().split('\n').pop() || '');
  console.log(`${as ? 'ok  ' : 'BAD '} ${p.name}: ${should ? (failed ? said.trim().slice(0, 160) : 'the check still passed') : failed ? `it failed: ${said.trim().slice(0, 160)}` : 'passed'}`);
}
fs.rmSync(TO, { recursive: true, force: true });
console.log(`mutate-chart-hookup: ${right} of ${wanted.length} as they should be`);
process.exit(right === wanted.length ? 0 : 1);
