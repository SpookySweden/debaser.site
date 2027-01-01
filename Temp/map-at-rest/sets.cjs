/*
 * WHAT ONE SET OF THE WEB'S THREADS COSTS, on the real map: laying it, and finding its twins one by one and by the kernel, by turns on one computer; the same twins, the same count of pictures.
 *   node Temp/map-at-rest/sets.cjs <universe> <minute> [--times 9]
 */
'use strict';
process.env.WATCH ??= 'real';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const kit = require('../black-holes/kit.cjs');
const L = require('../THE-VIEW/load.cjs');
const args = process.argv.slice(2);
const [N, M] = args.slice(0, 2).map(Number);
const TIMES = args.includes('--times') ? Number(args[args.indexOf('--times') + 1]) : 9;
const mid = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
const DARK = 'cyclical/darkmatter.ts', HAND = 'cyclical/threads-hand.ts';
const read = (f) => fs.readFileSync(path.join(L.REPO, 'app/lib/backdrops', f), 'utf8').replace(/\r\n/g, '\n');
const line = 'own.making = threadsBeside(';
L.borrow(DARK, read(DARK).replace(line, `(globalThis as any).ASKED = [own.shown, own.snap, wide, tall, finer];\n      ${line}`));
L.borrow(HAND, `${read(HAND)}\n(globalThis as any).PARTS = { layThreads, pairLaid, newLaid };\n`);
const p = kit.page(false, N, M - 0.2);
p.go(M, { x: 0.5, y: 0.25, z: 1 / p.own.spreadAt(M / 60) });
// (The first set of a sky has none before it: the second.)
for (let q = 0; !(globalThis.ASKED?.[0].bucket >= 0) && q < 400; q += 1) p.go(M + q / 600);
const [shown, snap, wide, tall, finer] = globalThis.ASKED;
const { layThreads, pairLaid, newLaid } = globalThis.PARTS;
const { TWINNING } = p.own.lib('cyclical/twins.ts');
const run = (g) => { let n = 1, longest = 0; for (;;) { const t = performance.now(), r = g.next(); longest = Math.max(longest, performance.now() - t); if (r.done) return [n, longest]; n += 1; } };
const was = { ...shown, x: shown.x.slice(0, shown.n), y: shown.y.slice(0, shown.n), ink: shown.ink.slice(0, shown.n), luck: shown.luck.slice(0, shown.n) };
const took = { lay: [], plain: [], kernel: [] }, cost = { plain: [], kernel: [] };
let first = null;
for (let k = 0; k < TIMES; k += 1) {
  const out = newLaid();
  let t = performance.now();
  run(layThreads(out, snap, wide, tall, finer));
  took.lay.push(performance.now() - t);
  for (const way of k % 2 ? ['plain', 'kernel'] : ['kernel', 'plain']) {
    TWINNING.kernel = way === 'kernel';
    t = performance.now();
    const [pictures, longest] = run(pairLaid(out, was, wide, tall, finer));
    took[way].push(performance.now() - t);
    cost[way].push(longest);
    assert.equal(TWINNING.last, way);
    first ??= { pair: out.pair, taken: out.taken, pictures };
    assert.ok(Buffer.from(first.pair.buffer).equals(Buffer.from(out.pair.buffer)) && Buffer.from(first.taken.buffer).equals(Buffer.from(out.taken.buffer)), 'another twin');
    assert.equal(pictures, first.pictures, 'another count of pictures');
  }
}
const without = first.pair.reduce((n, j) => n + Number(j < 0), 0);
console.log(`SETS ${N}:${M} on ${os.cpus()[0].model}: ${first.pair.length} specks on ${wide} x ${tall}, ${without} with no twin, over ${first.pictures} pictures, the same twins; ms, the middle of ${TIMES}: laying ${mid(took.lay).toFixed(1)}; twins one by one ${mid(took.plain).toFixed(1)} (a picture's longest ${mid(cost.plain).toFixed(2)}), by the kernel ${mid(took.kernel).toFixed(1)} (${mid(cost.kernel).toFixed(2)}): ${(mid(took.plain) / mid(took.kernel)).toFixed(2)} times quicker`);
