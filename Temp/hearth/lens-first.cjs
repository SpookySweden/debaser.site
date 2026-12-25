/*
 * THE FIRST PRESS OF EACH WAY OF SEEING: how long its longest picture is, and what it does. The flight of `lens-bench.cjs` (the map for ten seconds, into a galaxy, out till it is whole), then each way once.
 *   node Temp/hearth/lens-first.cjs [--root .] [--screen 600x323] [--kinds spiral,dwarf,giant] [--runs 3] [--flags no-flush-bytecode: node's own] [--why: with the processor's sampler, naming the longest picture's functions; its times are not to be used]
 */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads');
const { side, dotOf, into } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const root = path.resolve(opt('root', '.')), ROUND = ['gases', 'heat', 'weight', 'natural', 'left', 'happening', 'goo', 'sealed', 'hot', 'natural'];
if (opt('one') === undefined) {
  const cpu = require('node:os').cpus()[0].model.trim(), all = new Map();
  for (let run = 1; run <= Number(opt('runs', 3)); run += 1) for (const kind of opt('kinds', 'spiral,dwarf,giant').split(',')) {
    const r = spawnSync(process.execPath, [...opt('flags', '').split(',').filter(Boolean).map((x) => `--${x}`), __filename, '--one', kind, '--screen', opt('screen', '600x323'), '--root', root, ...(process.argv.includes('--why') ? ['--why'] : [])], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 600000 });
    if (r.status !== 0) console.log(`FAILED ${kind} ${r.status} ${r.stderr.slice(-500)}`);
    for (const l of r.stdout.split(/\r?\n/)) { const m = /^FIRST (.+) \| ([\d.]+) \| ([\d.]+)$/.exec(l); if (m) { const at = all.get(m[1]) ?? [[], []]; at[0].push(Number(m[2])); at[1].push(Number(m[3])); all.set(m[1], at); } else if (l.trim() !== '') console.log(l); }
  }
  for (const [what, [first, later]] of all) console.log(`${path.basename(root).padEnd(12)} ${opt('screen', '600x323')} ${what.padEnd(28)} first ${first.map((t) => t.toFixed(1).padStart(5)).join(' ')}   again ${later.map((t) => t.toFixed(1).padStart(5)).join(' ')}   ${cpu}`);
} else (async () => {
  const kind = opt('one'), [w, h] = opt('screen').split('x').map(Number), WHY = process.argv.includes('--why');
  const thread = (file) => () => {
    const t = new Worker(path.join(__dirname, 'live-thread.cjs'), { workerData: { root, file } }), it = { onmessage: null, onerror: null, postMessage: (m, q) => t.postMessage(m, q), terminate: () => void t.terminate() };
    t.on('message', (data) => it.onmessage?.({ data })); t.on('error', (e) => { console.log(`THREAD ${file}: ${e.message}`); it.onerror?.(e); }); return it;
  };
  const me = side(root, { hearth: true, real: true, w, h, over: w === 600 ? { cell: 4 } : {}, before: (L) => { L('starfieldplus/nebula/helper.ts').nebulaThread.start = thread('starfieldplus/nebula/nebula.worker.ts'); L('starfieldplus/hearth-helper.ts').hearthThread.start = thread('starfieldplus/hearth.worker.ts'); } });
  const see = (way) => { me.v = Object.freeze({ ...me.v, layer: way }); }, us = () => Number(process.hrtime.bigint()) / 1e3;
  const breath = (ms) => new Promise((r) => setTimeout(r, ms)), turn = () => new Promise((r) => setImmediate(r));
  let last = null; const pic = async () => { const a = us(); me.step(); me.draw(); const b = us(), ms = (b - a) / 1e3, left = 1000 / 60 - ms; last = { a, b, ms }; if (left > 2) await breath(left - 1); else await turn(); return last; };
  see('natural');
  const map = []; for (let k = 0; k < 600; k += 1) map.push((await pic()).ms);
  const slow = [...map].sort((x, y) => x - y); console.log(`THE MAP ${kind}: ${slow[300].toFixed(1)} / ${slow[570].toFixed(1)} / ${slow[599].toFixed(1)} ms; over 20: ${map.map((ms, k) => [ms, k]).filter(([ms]) => ms > 20).map(([ms, k]) => `${ms.toFixed(0)} (${k})`).join(' ')}`);
  console.log(`PRACTISED ON THE MAP: ${me.O.WARM.drawn} of ${me.O.WARM.most}`);
  const g = into(me, dotOf(me, kind, kind === 'spiral' ? 6 : 0));
  for (let f = 0; f < 1500 && g.outer.p > 0; f += 1) { if (f % 9 === 0) me.act('wheel-in'); await pic(); }
  if (g.outer.p > 0) console.log(`(${kind}: not at its star, ${g.outer.p.toFixed(2)}; out from here)`);
  for (let k = 0; k < 500; k += 1) await pic();
  for (let f = 0; f < 700 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); await pic(); }
  for (let k = 0; k < 150; k += 1) await pic();
  if (g.outer.p < 0.75 || me.state.rung !== 'galaxy') throw new Error(`not whole: ${g.outer.p}`);
  let ahead = null; try { ahead = me.L('starfieldplus/ways-ahead.ts').WAYS_AHEAD; } catch { /* a tree without it */ } if (ahead) console.log(`PRACTISED IN THE GALAXY: ${ahead.done} time(s), ${ahead.pieces} pieces`);
  const { Session } = require('node:inspector/promises'), s = new Session(); s.connect(); if (WHY) { await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 100 }); await s.post('Profiler.start'); }
  const clouds = () => me.L('starfieldplus/nebula/live.ts').NEBULAE_SEEN.drawn, had = clouds();
  const first = [], again = new Map(); let was = 'natural';
  for (let round = 0; round < 2; round += 1) for (const way of ROUND) {
    see(way); let most = null; for (let k = 0; k < 70; k += 1) { const p = { ...(await pic()), k }; if (most === null || p.ms > most.ms) most = p; }
    if (round === 0) first.push({ key: `${kind} ${was} to ${way}`, ...most }); else again.set(`${kind} ${was} to ${way}`, most.ms); if (way === 'natural') console.log(`CLOUDS ${kind}, 70 pictures after ${was}: ${clouds()} (${had} before)`); was = way;
  }
  for (const f of first) console.log(`FIRST ${f.key} | ${f.ms.toFixed(1)} | ${again.get(f.key).toFixed(1)}`);
  if (WHY) {
    const { profile: p } = await s.post('Profiler.stop'), nodes = new Map(p.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    const name = (n) => `${n.callFrame.functionName || '-'} ${n.callFrame.url.replace(/^.*backdrops\//, '')}:${n.callFrame.lineNumber + 1}`; let t = p.startTime; const at = p.timeDeltas.map((d) => (t += d));
    // (Which lines of a function: over the whole of the presses.)
    for (const of of ['drawStages', 'weighGalaxy']) { const lines = new Map(); let file = ''; for (const n of p.nodes) if (n.callFrame.functionName === of) { file = n.callFrame.url; for (const q of n.positionTicks ?? []) lines.set(q.line, (lines.get(q.line) ?? 0) + q.ticks); } const src = me.L.source?.(file) ?? null; console.log(`LINES ${of} (${file}): ${[...lines].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([l, k]) => `${k} at ${l}${src ? ` "${src.split('\n')[l - 1]?.trim().slice(0, 90)}"` : ''}`).join('; ')}`); }
    for (const f of [...first].sort((x, y) => y.ms - x.ms).slice(0, 6)) {
      const own = new Map(), all = new Map(); for (let i = 0; i < at.length; i += 1) { if (at[i] < f.a || at[i] > f.b) continue; const d = p.timeDeltas[i] / 1e3, seen = new Set(); for (let id = p.samples[i], top = true; id !== undefined; id = up.get(id), top = false) { const n = name(nodes.get(id)); if (top) own.set(n, (own.get(n) ?? 0) + d); if (!seen.has(n)) { seen.add(n); all.set(n, (all.get(n) ?? 0) + d); } } }
      const best = (m, k) => [...m].sort((x, y) => y[1] - x[1]).slice(0, k).map(([n, ms]) => `${ms.toFixed(1)} ${n}`).join('; ');
      console.log(`WHY ${f.key} picture ${f.k}, ${f.ms.toFixed(1)} ms\n    itself: ${best(own, 10)}\n    with what it calls: ${best(new Map([...all].filter(([n]) => !/^\(|cyclical\/dive|starfieldplus\/sim|omega-engine|^- /.test(n))), 14)}`);
    }
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
