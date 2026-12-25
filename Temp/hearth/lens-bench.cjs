/*
 * THE NINE WAYS OF SEEING, timed as the page has them (the clouds and HEARTH's gas by their own threads; sixty pictures a second at the most): a galaxy seen whole.
 * First the map for ten seconds (what is practised ahead is practised there), then in, out till it is whole; then each way is asked for in the keys' own order, FOR THE FIRST TIME: the longest single picture
 * of the sixty after it, and which one it was. Round again twice; and standing in each.
 *   node Temp/hearth/lens-bench.cjs [--screens 384x216,480x258,600x323] [--kinds spiral,dwarf,giant] [--runs 3]
 */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads');
const { side, dotOf, into, ROOT } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
if (opt('one') === undefined) {
  for (let run = 1; run <= Number(opt('runs', 3)); run += 1) for (const screen of opt('screens', '384x216,480x258,600x323').split(',')) for (const kind of opt('kinds', 'spiral,dwarf,giant').split(',')) {
    const r = spawnSync(process.execPath, [__filename, '--one', kind, '--screen', screen], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 400000 });
    for (const l of `${r.stdout}\n${r.status === 0 ? '' : `FAILED ${kind} ${screen} ${r.status} ${r.stderr.slice(-700)}`}`.split(/\r?\n/)) if (l.trim() !== '') console.log(`RUN${run} ${l}`);
  }
} else (async () => {
  const kind = opt('one'), [w, h] = opt('screen').split('x').map(Number);
  // (The key V goes round the first four, the key I round the five; V goes home.)
  const ROUND = ['gases', 'heat', 'weight', 'natural', 'left', 'happening', 'goo', 'sealed', 'hot', 'natural'];
  const thread = (file) => () => {
    const t = new Worker(path.join(__dirname, 'live-thread.cjs'), { workerData: { root: ROOT, file } }), it = { onmessage: null, onerror: null, postMessage: (m, q) => t.postMessage(m, q), terminate: () => void t.terminate() };
    t.on('message', (data) => it.onmessage?.({ data })); t.on('error', (e) => { console.log(`THREAD ${file}: ${e.message}`); it.onerror?.(e); }); return it;
  };
  const me = side(ROOT, { hearth: true, real: true, w, h, over: w === 600 ? { cell: 4 } : {}, before: (L) => { L('starfieldplus/nebula/helper.ts').nebulaThread.start = thread('starfieldplus/nebula/nebula.worker.ts'); L('starfieldplus/hearth-helper.ts').hearthThread.start = thread('starfieldplus/hearth.worker.ts'); } });
  const see = (way) => { me.v = Object.freeze({ ...me.v, layer: way }); }, seen = me.L('starfieldplus/nebula/live.ts').NEBULAE_SEEN;
  const breath = (ms) => new Promise((r) => setTimeout(r, ms)), turn = () => new Promise((r) => setImmediate(r));
  const pic = async () => { const t = performance.now(); me.step(); me.draw(); const ms = performance.now() - t, left = 1000 / 60 - ms; if (left > 2) await breath(left - 1); else await turn(); return ms; };
  see('natural');
  for (let k = 0; k < 600; k += 1) await pic();
  const g = into(me, dotOf(me, kind, kind === 'spiral' ? 6 : 0));
  // (To its star first, and out from there: so it is as large on the screen as in `live-bench.cjs`.)
  for (let f = 0; f < 260 && g.outer.p > 0; f += 1) { if (f % 9 === 0) me.act('wheel-in'); await pic(); }
  if (g.outer.p > 0) throw new Error(`never at its star: ${g.outer.p}`);
  for (let k = 0; k < 500; k += 1) await pic();
  for (let f = 0; f < 260 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); await pic(); }
  for (let k = 0; k < 150; k += 1) await pic();
  if (g.outer.p < 0.75 || me.state.rung !== 'galaxy') throw new Error(`not whole: ${g.outer.p}`);
  const start = `${seen.drawn} clouds, whole ${g.outer.p.toFixed(2)}`;
  const stood = new Map(), first = new Map(), later = new Map();
  let was = 'natural';
  for (let round = 0; round < 3; round += 1) for (const way of ROUND) {
    see(way);
    const took = [];
    for (let k = 0; k < 60; k += 1) took.push(await pic());
    const most = Math.max(...took), key = `${was} to ${way}`;
    if (round === 0) first.set(key, [most, took.indexOf(most)]); else later.set(key, Math.max(later.get(key) ?? 0, most));
    const still = stood.get(way) ?? [];
    for (let k = 0; k < 40; k += 1) still.push(await pic());
    stood.set(way, still); was = way;
  }
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return `${s[s.length >> 1].toFixed(2)} / ${s[Math.floor(s.length * 0.95)].toFixed(2)} / ${s[s.length - 1].toFixed(1)}`; };
  for (const [way, took] of stood) console.log(`STAND ${w}x${h} ${kind}, ${way} | ${say(took)}`);
  for (const [key, [most, at]] of first) console.log(`CHANGE ${w}x${h} ${kind}, ${key} | the first time ${most.toFixed(1)} (picture ${at}) | later ${later.get(key).toFixed(1)}`);
  console.log(`HERE ${w}x${h} ${kind}: ${seen.drawn} clouds drawn, less ${seen.less}, whole ${g.outer.p.toFixed(2)}; at the start ${start}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
