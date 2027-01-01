/*
 * THE MAP AT REST: is a picture dearer while the engine (V8) marks what memory is still in use, before it clears the rest, and which function is? `why.cjs`'s ride with V8's own word on its marking.
 *   node Temp/map-at-rest/marking.cjs <universe> <minute>
 * Both kinds of picture are of one ride on one computer, so the share (marking against not) can be read on any.
 */
'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const [N, M] = process.argv.slice(2, 4);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marking-')), out = path.join(dir, 'ride.json');
const run = spawnSync(process.execPath, ['--trace-gc', '--trace-incremental-marking', path.join(__dirname, 'why.cjs'), N, M], { encoding: 'utf8', env: { ...process.env, RIDE_OUT: out }, maxBuffer: 1 << 28 });
if (run.status !== 0) { console.error(run.stderr, run.stdout.slice(-2000)); process.exit(1); }
const { cleared, shots } = JSON.parse(fs.readFileSync(out, 'utf8'));
fs.rmSync(dir, { recursive: true, force: true });
const mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
// (V8 says with each great clearing how long it had been marking, how much of that it did on our own thread, in how many steps, and why it cleared.)
const ends = run.stdout.split('\n').map((said) => ({ said, got: /\]\s+(\d+) ms: Mark-Compact .*? MB.*?, ([\d.]+) \/ .*?(?:\+ ([\d.]+) ms in (\d+) steps.*?walltime since start of marking (\d+) ms)/.exec(said) })).filter((l) => l.got !== null).map(({ said, got }) => ({ ms: Number(got[1]), pause: Number(got[2]), steps: Number(got[3]), n: Number(got[4]), wall: Number(got[5]), why: said.split(') ').pop() }));
console.log(`MARKING ${N}:${M} on ${os.cpus()[0].model}, node ${process.version}: ${ends.length} great clearings said with their marking, ${cleared.length} seen`);
if (!ends.length || !cleared.length) { console.log(run.stdout.split('\n').filter((l) => /Mark-Compact/.test(l)).slice(-5).join('\n')); process.exit(1); }
// (V8 counts from its own start: the difference that sets most of its clearings on ones we saw.)
const stops = cleared.map(([at, long]) => at + long), off1 = ends.flatMap((e) => stops.map((c) => e.ms - c));
const near = (z) => ends.filter((e) => stops.some((c) => Math.abs(e.ms - z - c) < 3)).length;
const zero = off1.reduce((best, z) => (near(z) > near(best) ? z : best), off1[0]);
const spans = ends.map((e) => [e.ms - zero - e.pause - e.wall, e.ms - zero]);
console.log(`  set beside each other: ${near(zero)} of ${ends.length}`);
for (const [k, e] of ends.entries()) {
  const v = shots.filter((s) => s.a < spans[k][1] && s.a + s.ms > spans[k][0]);
  if (v.length) console.log(`  pictures ${v[0].q} to ${v[v.length - 1].q} (${v.map((s) => s.ms.toFixed(0)).join(', ')} ms): marking for ${e.wall} ms, ${e.steps} of it on our thread in ${e.n} steps, then a stop of ${e.pause}; ${e.why}`);
}
// (A picture the warm-up fell into, or the clearing itself, tells nothing of this.)
const plain = shots.filter((s) => s.by.warming < 0.2 && s.by['(garbage collector)'] < 0.5);
const marked = (s) => spans.some(([a, b]) => s.a < b && s.a + s.ms > a);
const on = plain.filter(marked), off = plain.filter((s) => !marked(s));
console.log(`  a whole picture: marking ${mean(on.map((s) => s.ms)).toFixed(2)} (${on.length}), not ${mean(off.map((s) => s.ms)).toFixed(2)} (${off.length})`);
for (const f of ['place', 'inkOf', 'drawMatter', 'drawWeb', 'renderOmega']) console.log(`  ${f.padEnd(12)} marking ${mean(on.map((s) => s.by[f])).toFixed(2)}, not ${mean(off.map((s) => s.by[f])).toFixed(2)}`);
