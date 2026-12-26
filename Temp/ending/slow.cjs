/*
 * WHAT IS DEAR IN THE ENDING'S SLOW PICTURES: both helpers on real threads, a picture every 60th of a second, as `split.cjs --threads`; the running function four thousand times a second. The slow ones (one in ten by the
 * thread's own work, so that a machine that was busy elsewhere doesn't count) against the middle half: which functions, with all they call, take more in them, and whether the helpers' dots and rings were there.
 *   ... --all     instead: everything the middle half does on the page's own thread, the dearest first
 *   node Temp/ending/slow.cjs [--size 600x323] [--pictures 240] [--minutes 43,44,47,47.8,49]
 */
'use strict';
const { Session } = require('node:inspector/promises'), { side, clock, cpu, w, h } = require('./split.cjs'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const N = Number(opt('pictures', 240)), minutes = opt('minutes', '43,44,47,47.8,49').split(',').map(Number), wait = (ms) => new Promise((r) => setTimeout(r, ms)), us = () => Number(process.hrtime.bigint() / 1000n), own = () => { const u = process.threadCpuUsage(); return (u.user + u.system) / 1000; };
const mean = (l, f) => (l.length === 0 ? 0 : l.reduce((s, q) => s + f(q), 0) / l.length), at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];
(async () => {
  for (const m of minutes) {
    const s = side('both', m, true), pics = []; for (let k = 0; k < 60; k += 1) { s.go(); await wait(20); } for (let q = 0; q < 200 && s.beside2.length < 3; q += 1) { s.go(); await wait(50); }
    const spy = new Session(); spy.connect(); await spy.post('Profiler.enable'); await spy.post('Profiler.setSamplingInterval', { interval: 250 }); await spy.post('Profiler.start');
    let next = performance.now(); for (let k = 0; k < N; k += 1) { const had = { ...s.used }, c = own(), from = us(); s.go(); const to = us(); pics.push({ k, from, to, ms: (to - from) / 1000, own: own() - c, dust: s.used.dust - had.dust, rings: s.used.rings - had.rings, of: new Map(), self: new Map(), n: 0 }); next += 1000 / 60; const left = next - performance.now(); if (left > 1) await wait(left); else { next = Math.max(next, performance.now()); await wait(0); } }
    const { profile: p } = await spy.post('Profiler.stop'); spy.disconnect(); await s.end();
    const by = new Map(p.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    const name = (id) => { const { functionName: f, url, lineNumber } = by.get(id).callFrame; return `${f || `- line ${lineNumber}`} ${url.startsWith('wasm') ? 'KERNEL' : url.split(/[\\/]/).pop()}`; }, ways = new Map(), way = (id) => { if (!ways.has(id)) ways.set(id, [...(up.has(id) ? way(up.get(id)) : []), name(id)]); return ways.get(id); };
    let t = p.startTime, i = 0; p.samples.forEach((id, k) => { t += p.timeDeltas[k]; while (i < pics.length && pics[i].to < t) i += 1; const q = pics[i]; if (q === undefined || t < q.from) return; q.n += 1; const l = way(id); for (const one of new Set(l)) q.of.set(one, (q.of.get(one) ?? 0) + 1); q.self.set(l.at(-1), (q.self.get(l.at(-1)) ?? 0) + 1); });
    const good = pics.filter((q) => q.n > 3), line = at(good.map((q) => q.own), 0.9), slow = good.filter((q) => q.own >= line), sorted = [...good].sort((a, b) => a.own - b.own), mid = sorted.slice(Math.floor(good.length * 0.25), Math.floor(good.length * 0.75)), per = (q, one) => ((q.of.get(one) ?? 0) / q.n) * q.own, self = (q, one) => ((q.self.get(one) ?? 0) / q.n) * q.own;
    const tag = `SLOW ${clock(m)}`; console.log(`${tag} ${cpu}, ${w} x ${h}: ${good.length} pictures; by the clock ${at(good.map((q) => q.ms), 0.5).toFixed(1)} / ${at(good.map((q) => q.ms), 0.95).toFixed(1)}, own work ${at(good.map((q) => q.own), 0.5).toFixed(1)} / ${at(good.map((q) => q.own), 0.95).toFixed(1)}, the longest ${at(good.map((q) => q.own), 1).toFixed(1)}`);
    console.log(`${tag}   the slow ones ${mean(slow, (q) => q.own).toFixed(1)} ms, the middle ${mean(mid, (q) => q.own).toFixed(1)}; without the helper's dust ${slow.filter((q) => q.dust === 0).length} of ${slow.length} (middle ${mid.filter((q) => q.dust === 0).length} of ${mid.length}), without its rings ${slow.filter((q) => q.rings === 0).length} (${mid.filter((q) => q.rings === 0).length}); which: ${slow.map((q) => q.k).join(' ')}`);
    const names = new Set(slow.flatMap((q) => [...q.of.keys()])), more = [...names].map((one) => [one, mean(slow, (q) => per(q, one)), mean(mid, (q) => per(q, one))]).sort((a, b) => b[1] - b[2] - (a[1] - a[2])), selves = [...new Set(slow.flatMap((q) => [...q.self.keys()]))].map((one) => [one, mean(slow, (q) => self(q, one)), mean(mid, (q) => self(q, one))]).sort((a, b) => b[1] - b[2] - (a[1] - a[2]));
    if (process.argv.includes('--all')) { const list = (map) => [...new Set(mid.flatMap((q) => [...q[map].keys()]))].map((one) => [one, mean(mid, (q) => ((q[map].get(one) ?? 0) / q.n) * q.own)]).sort((a, b) => b[1] - a[1]); for (const [one, a] of list('of').filter(([q]) => !process.argv.includes('--native') || !/\.ts|\.cjs/.test(q)).slice(0, 46)) console.log(`${tag} ALL ${a.toFixed(2).padStart(6)} with all, ${mean(mid, (q) => ((q.self.get(one) ?? 0) / q.n) * q.own).toFixed(2).padStart(5)} itself  ${one}`); continue; }
    for (const [one, a, b] of more.filter(([q]) => /\.ts|KERNEL|garbage/.test(q)).slice(0, 14)) console.log(`${tag}   with all it calls  ${a.toFixed(2).padStart(6)} against ${b.toFixed(2).padStart(6)}  ${one}`);
    for (const [one, a, b] of selves.slice(0, 10)) console.log(`${tag}   itself             ${a.toFixed(2).padStart(6)} against ${b.toFixed(2).padStart(6)}  ${one}`);
  }
  process.exit(0);
})().catch((e) => { console.log(`SLOW failed: ${e.stack}`); process.exit(1); });
