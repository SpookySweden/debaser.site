/*
 * A GALAXY'S INSIDE AS THE PAGE HAS IT, timed: the clouds made by their own thread, and HEARTH's gas by its own (without a thread the engine falls back on the OLD clouds, which the page no longer has).
 * What is LIVE (`Temp/live-tree`) and the build with HEARTH on, picture by picture in turn, no quicker than sixty pictures a second, so that the threads have the time they have on the page. Rolled out of a galaxy till it is whole, and in again.
 *   node Temp/hearth/live-bench.cjs [--screens 384x216,480x258,600x323] [--kinds spiral,dwarf,giant] [--rounds 2] [--runs 3]
 * ms a picture, its step and its drawing: middle / one in twenty / longest; and how many clouds were on the screen.
 */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads');
const { side, dotOf, into, ROOT } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
if (opt('one') === undefined) {
  for (let run = 1; run <= Number(opt('runs', 3)); run += 1) for (const screen of opt('screens', '384x216,480x258,600x323').split(',')) for (const kind of opt('kinds', 'spiral,dwarf,giant').split(',')) {
    const r = spawnSync(process.execPath, [__filename, '--one', kind, '--screen', screen, '--rounds', opt('rounds', '2')], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 400000 });
    for (const l of `${r.stdout}\n${r.status === 0 ? '' : `FAILED ${kind} ${screen} ${r.status} ${r.stderr.slice(-700)}`}`.split(/\r?\n/)) if (l.trim() !== '') console.log(`RUN${run} ${l}`);
  }
} else (async () => {
  const kind = opt('one'), [w, h] = opt('screen').split('x').map(Number), LEGS = ['rolling out', 'whole, at rest', 'rolling in'];
  const LIVE = path.join(ROOT, 'Temp', 'live-tree'), threads = [], thread = (root, file) => () => {
    const t = new Worker(path.join(__dirname, 'live-thread.cjs'), { workerData: { root, file } }), it = { onmessage: null, onerror: null, postMessage: (m, q) => t.postMessage(m, q), terminate: () => void t.terminate() };
    t.on('message', (data) => it.onmessage?.({ data })); t.on('error', (e) => { console.log(`THREAD ${file}: ${e.message}`); it.onerror?.(e); }); threads.push(t); return it;
  };
  const sides = [false, true].map((hearth) => {
    const root = hearth ? ROOT : LIVE, me = side(root, { hearth: hearth || null, real: true, w, h, over: w === 600 ? { cell: 4 } : {}, before: (L) => { L('starfieldplus/nebula/helper.ts').nebulaThread.start = thread(root, 'starfieldplus/nebula/nebula.worker.ts'); if (hearth) L('starfieldplus/hearth-helper.ts').hearthThread.start = thread(root, 'starfieldplus/hearth.worker.ts'); } });
    me.by = 0;
    if (hearth) { const H = me.L('starfieldplus/hearth-live.ts'), was = H.hearthNow; H.hearthNow = (...a) => { const r = was(...a); me.by = r.by; return r; }; }
    if (!me.L('starfieldplus/nebula/live.ts').NEBULAE.on) throw new Error('the clouds are switched off in this tree');
    return { me, g: null, seen: me.L('starfieldplus/nebula/live.ts').NEBULAE_SEEN };
  });
  const breath = (ms) => new Promise((r) => setTimeout(r, ms)), turn = () => new Promise((r) => setImmediate(r));
  const rows = [];
  let n = 0;
  /** One picture of each; the one that goes first changes. */
  const pic = async (leg, count) => {
    const from = performance.now(), row = { leg, ms: [0, 0], by: 0, clouds: [0, 0], less: [1, 1] };
    for (const k of n % 2 ? [1, 0] : [0, 1]) { const { me, seen } = sides[k], t = performance.now(); me.by = 0; me.step(); me.draw(); row.ms[k] = performance.now() - t; row.clouds[k] = seen.drawn; row.less[k] = seen.less; }
    row.by = sides[1].me.by; n += 1; if (count) rows.push(row);
    const left = 1000 / 60 - (performance.now() - from);
    if (left > 2) await breath(left - 1); else await turn();
  };
  // (Ten seconds of the map: what is practised ahead is practised there.)
  for (let f = 0; f < 600; f += 1) await pic(0, false);
  for (const q of sides) q.g = into(q.me, dotOf(q.me, kind, kind === 'spiral' ? 6 : 0));
  if (sides[0].g.portrait.field.seed !== sides[1].g.portrait.field.seed) throw new Error('not the same galaxy');
  const p = (k) => sides[k].g.outer.p;
  const roll = async (leg, act, until, count) => { for (let f = 0; f < 260 && !until(); f += 1) { if (f % 9 === 0) for (const s of sides) s.me.act(act); await pic(leg, count); } };
  // To its star, and there till the clouds have come; then once out and in, to be warm.
  await roll(0, 'wheel-in', () => p(0) <= 0 && p(1) <= 0, false);
  for (let f = 0; f < 500; f += 1) await pic(0, false);
  await roll(0, 'wheel-out', () => p(1) >= 0.75, false); for (let f = 0; f < 120; f += 1) await pic(1, false); await roll(2, 'wheel-in', () => p(1) <= 0.05, false);
  for (let r = 0; r < Number(opt('rounds')); r += 1) { for (let f = 0; f < 60; f += 1) await pic(0, false); await roll(0, 'wheel-out', () => p(1) >= 0.75, true); for (let f = 0; f < 90; f += 1) await pic(1, true); await roll(2, 'wheel-in', () => p(1) <= 0.05, true); }
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return `${s[s.length >> 1].toFixed(2)} / ${s[Math.floor(s.length * 0.95)].toFixed(2)} / ${s[s.length - 1].toFixed(1)}`; }, mean = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  const parts = [...LEGS.map((name, k) => [name, rows.filter((q) => q.leg === k)]), ['in the hand-over', rows.filter((q) => q.leg !== 1 && q.by > 0.1 && q.by < 0.9)]];
  if (parts[3][1].length === 0) throw new Error('no picture of the hand-over');
  if (!parts[1][1].some((q) => q.by > 0.99)) throw new Error('never whole');
  for (const [name, some] of parts) console.log(`LIVE ${w}x${h} ${kind}, ${name} | live ${say(some.map((q) => q.ms[0]))} | build ${say(some.map((q) => q.ms[1]))} | ${some.length} pictures, clouds ${mean(some.map((q) => q.clouds[0]))} and ${mean(some.map((q) => q.clouds[1]))}, less ${mean(some.map((q) => q.less[0]))} and ${mean(some.map((q) => q.less[1]))}`);
  for (const t of threads) void t.terminate();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
