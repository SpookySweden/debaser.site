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
const main = /^\[(\d+:[^\]]+)\]/.exec(run.stdout.split('\n').find((l) => l.startsWith('[')) ?? '')?.[1];
const lines = run.stdout.split('\n').filter((l) => l.startsWith(`[${main}]`)).map((l) => ({ ms: Number(/\]\s+(\d+) ms/.exec(l)?.[1] ?? NaN), said: l }));
const starts = lines.filter((l) => /IncrementalMarking\] (Start|\(.*\) Start)|Start marking|\[IncrementalMarking\] Start/i.test(l.said)), ends = lines.filter((l) => /Mark-Compact/.test(l.said) && /\d+\.\d+ \(\d/.test(l.said));
console.log(`MARKING ${N}:${M} on ${os.cpus()[0].model}, node ${process.version}: ${starts.length} markings begun, ${ends.length} great clearings said, ${cleared.length} seen`);
if (!starts.length || !ends.length || !cleared.length) { console.log(lines.slice(-30).map((l) => l.said).join('\n')); process.exit(1); }
// (V8 counts from its own start: the last clearing, seen by both, sets the two beside each other.)
const zero = ends[ends.length - 1].ms - (cleared[cleared.length - 1][0] + cleared[cleared.length - 1][1]);
const spans = starts.map((s) => [s.ms - zero, (ends.find((e) => e.ms >= s.ms)?.ms ?? 1e9) - zero]);
// (A picture the warm-up fell into, or the clearing itself, tells nothing of this.)
const plain = shots.filter((s) => s.by.warming < 0.2 && s.by['(garbage collector)'] < 0.5);
const marked = (s) => spans.some(([a, b]) => s.a < b && s.a + s.ms > a);
const on = plain.filter(marked), off = plain.filter((s) => !marked(s));
console.log(`  spans, in pictures: ${spans.map(([a, b]) => { const v = shots.filter((s) => s.a < b && s.a + s.ms > a); return v.length ? `${v[0].q} to ${v[v.length - 1].q}` : null; }).filter(Boolean).join(', ')}`);
console.log(`  a whole picture: marking ${mean(on.map((s) => s.ms)).toFixed(2)} (${on.length}), not ${mean(off.map((s) => s.ms)).toFixed(2)} (${off.length})`);
for (const f of ['place', 'inkOf', 'drawMatter', 'drawWeb', 'renderOmega']) console.log(`  ${f.padEnd(12)} marking ${mean(on.map((s) => s.by[f])).toFixed(2)}, not ${mean(off.map((s) => s.by[f])).toFixed(2)}`);
