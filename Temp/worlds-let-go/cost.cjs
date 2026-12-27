// @serial: a stopwatch. What it costs: main and this branch by turns, six pairs, each a page of its own (a process), on the machine's own clock, at a screen's pace, the ground's helper threads as real threads.
//   node Temp/worlds-let-go/cost.cjs [--pairs 6] [--was git:<commit>] [--size 600x323]     Nothing beside it.
// Six worlds, then back to the first two (whose ground is gone by then here, and kept there): ms a picture, step and drawing: middle / one in twenty / worst, and how many over 35.
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
if (process.argv[2] === '--one') (async () => {
  const K = require('./kit.cjs'), which = process.argv[3], [W, H] = process.argv[4].split('x').map(Number);
  class Shim { constructor() { this.w = new Worker(path.join(__dirname, '..', 'soft-landing', 'helper.cjs'), { workerData: { which, plants: [] } }); this.w.on('message', (data) => this.onmessage?.({ data })); this.w.on('error', (e) => this.onerror?.({ message: String(e), preventDefault() {} })); this.w.unref(); } postMessage(m, t) { this.w.postMessage(m, t); } terminate() { this.w.terminate(); } }
  const p = await K.open({ which, W, H, real: true }), pool = p.L('starfieldplus/terrain/bake-thread.ts').createBakePool(() => new Shim(), { idleMs: 60_000 });
  p.L('starfieldplus/terrain/tiles.ts').bakeHand.start = () => pool;
  const list = K.worldsOf(p, 6), said = { 'new, flight': [], 'new, orbit': [], 'new, down': [], 'back, flight': [], 'back, orbit': [], 'back, down': [] };
  let next = performance.now();
  const picture = async (into) => {
    // (The next sixtieth of a second, the helpers heard meanwhile.)
    do await new Promise((r) => setTimeout(r, Math.max(0, next - performance.now()))); while (performance.now() < next);
    const from = performance.now(); p.step(); p.draw(); const to = performance.now(); into.push(to - from); next = Math.max(next + K.FRAME, to);
  };
  for (const [n, [k, q]] of [...list, list[0], list[1]].entries()) {
    const what = n < 6 ? 'new' : 'back';
    p.SIM.goTo(p.g, k, p.values(), q); p.g.visit.seconds = Math.min(p.g.visit.seconds, 3);
    while (p.g.visit.arrive < 1) await picture(said[`${what}, flight`]);
    for (let i = 0; i < 60; i += 1) await picture(said[`${what}, orbit`]);
    for (let i = 0; i < 70; i += 1) { const t = p.g.visit?.terrain; if (t) t.c.lhAim = Math.log(Math.max(0.05, 0.5 * 0.92 ** i)); else p.g.visit.zoom = Math.max(0.05, p.g.visit.zoom * 0.92); await picture(said[`${what}, down`]); }
  }
  process.stdout.write(JSON.stringify(said), () => process.exit(0));
})().catch((e) => { console.error(e); process.exit(1); });
else {
  const pairs = +arg('--pairs', 6), was = arg('--was', 'git:origin/main'), size = arg('--size', '600x323'), got = { was: [], now: [] };
  for (let n = 0; n < pairs; n += 1) for (const side of n % 2 === 0 ? ['was', 'now'] : ['now', 'was']) {
    const c = spawnSync(process.execPath, [__filename, '--one', side === 'was' ? was : 'new', size], { encoding: 'utf8', maxBuffer: 1e8 });
    if (c.status !== 0) { console.error(c.stderr); process.exit(1); }
    got[side].push(JSON.parse(c.stdout));
  }
  const of = (runs, part) => { const l = runs.flatMap((r) => r[part]).sort((a, b) => a - b), at = (f) => l[Math.min(l.length - 1, Math.floor(l.length * f))].toFixed(1); return `${at(0.5)} / ${at(0.95)} / ${at(1)}, ${l.filter((x) => x > 35).length} over 35 of ${l.length}`; };
  console.log(`${size}, ${pairs} pairs; ms a picture, middle / one in twenty / worst`);
  for (const part of Object.keys(got.was[0])) console.log(`${part.padEnd(13)} main ${of(got.was, part)}   |   this ${of(got.now, part)}`);
}
