/*
 * THE MAP AT REST: what the FIRST 100 pictures consist of (44 to 53 ms, one in twenty, on the laptop, with the page's practising of near views or without it). `why.cjs`'s ride from the very first picture, the sampler on: pictures 0 to 100 beside 900 to 1,100, each function's
 * ms a picture in both. Two lists: with what it calls, and by itself.
 *   node Temp/map-at-rest/first.cjs <universe> <minute>
 */
'use strict';
process.env.WATCH ??= 'real';
const inspector = require('node:inspector');
const os = require('node:os');
const path = require('node:path');
const kit = require('../black-holes/kit.cjs');
const args = process.argv.slice(2);
const opt = (n, or) => (args.includes(`--${n}`) ? Number(args[args.indexOf(`--${n}`) + 1]) : or);
const [N, M] = args.slice(0, 2).map(Number);
const [OVER, PICTURES, WARM] = [opt('over', 18.5), opt('pictures', 1100), 0];
const now = () => performance.now(), us = () => Number(process.hrtime.bigint() / 1000n);
const mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))];
// (The great clearings of memory: kind 4.)
const cleared = [];
new (require('node:perf_hooks').PerformanceObserver)((list) => { for (const e of list.getEntries()) if (e.detail?.kind === 4) cleared.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
const session = new inspector.Session();
session.connect();
const post = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
(async () => {
  const p = kit.page(false, N, M - 0.2), help = require('./thread.cjs').start(p.own.lib);
  p.go(M, { x: 0.5, y: 0.25, z: 1 / p.own.spreadAt(M / 60) });
  const { V, clock, moment, palette } = p.own, { state, values, env, px } = p, shots = [];
  let next = now(), mark = 0;
  for (let q = 0; q < WARM + PICTURES; q += 1) {
    if (q === WARM) {
      // (For `deopt.cjs`: a piece of code made at a moment we know sets the engine's own log beside our pictures.)
      if (process.env.RIDE_OUT) { mark = now(); require('node:vm').runInThisContext('(function markOfTheRide() { return 1; })()', { filename: 'mark-of-the-ride.js' }); }
      await post('Profiler.enable');
      await post('Profiler.setSamplingInterval', { interval: 400 });
      await post('Profiler.start');
      next = now();
    }
    next = Math.max(next + 1000 / 60, now());
    while (now() < next) { if (next - now() > 3) await new Promise((go) => setTimeout(go, 1)); else await new Promise((go) => setImmediate(go)); }
    clock.now = moment(N, (M + q / 600) / 60, 10);
    const a = now(), from = us();
    V.surveyEngine.step(state, values, env);
    px.fill(0);
    V.surveyEngine.render(state, values, px, palette, env);
    if (q >= WARM) shots.push({ q, a, ms: now() - a, from, to: us(), all: new Map(), own: new Map() });
  }
  const { profile } = await post('Profiler.stop');
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = (n) => `${n.callFrame.functionName || '(nameless)'}${n.callFrame.url ? ` ${path.basename(n.callFrame.url)}:${n.callFrame.lineNumber + 1}` : ''}`;
  // (A function that calls itself is counted once.)
  const roads = new Map();
  const road = (id) => {
    if (!roads.has(id)) { const names = new Set(); for (let k = id; k !== undefined; k = up.get(k)) names.add(name(nodes.get(k))); roads.set(id, [...names]); }
    return roads.get(id);
  };
  let t = profile.startTime, shot = 0;
  profile.samples.forEach((id, k) => {
    const d = profile.timeDeltas[k];
    t += d;
    while (shot < shots.length && shots[shot].to < t) shot += 1;
    const s = shots[shot];
    if (s === undefined || t < s.from) return;
    for (const f of road(id)) s.all.set(f, (s.all.get(f) ?? 0) + d / 1000);
    const f = name(nodes.get(id));
    s.own.set(f, (s.own.get(f) ?? 0) + d / 1000);
  });
  if (process.env.RIDE_OUT) {
    const of = (s, n) => [...s.all].reduce((t, [f, d]) => t + (f === n || f.startsWith(`${n} `) ? d : 0), 0);
    require('node:fs').writeFileSync(process.env.RIDE_OUT, JSON.stringify({ mark, cleared, shots: shots.map((s) => ({ q: s.q, a: s.a, ms: s.ms, by: Object.fromEntries(['place', 'inkOf', 'drawMatter', 'drawWeb', 'renderOmega', 'warming', '(garbage collector)'].map((n) => [n, of(s, n)])) })) }));
  }
  const work = help.seen.map((one) => [one.from, one.from + one.over]);
  for (const s of shots) s.beside = work.some(([c, d]) => c < s.a + s.ms && d > s.a);
  const tag = `FIRST ${N}:${M}`, sets = [[0, 1], [1, 25], [25, 50], [50, 100], [100, 200], [900, 1100]].map(([c, d]) => ({ name: `${c} to ${d}`, list: shots.filter((s) => s.q >= c && s.q < d) }));
  console.log(`${tag} on ${os.cpus()[0].model}, node ${process.version} (the sampler on)`);
  for (const { name, list } of sets) console.log(`${tag} pictures ${name}: mean ${mean(list.map((s) => s.ms)).toFixed(1)}, middle ${at(list.map((s) => s.ms), 0.5).toFixed(1)}, 19 in 20 under ${at(list.map((s) => s.ms), 0.95).toFixed(1)}; memory cleared ${mean(list.map((s) => s.own.get('(garbage collector)') ?? 0)).toFixed(1)} a picture`);
  const early = shots.filter((s) => s.q >= 1 && s.q < 100), late = shots.filter((s) => s.q >= 900);
  for (const [kind, title, n] of [['all', 'with what it calls', 40], ['own', 'by itself', 26]]) {
    const names = new Set(early.flatMap((s) => [...s[kind].keys()])), rows = [...names].map((f) => [f, mean(early.map((s) => s[kind].get(f) ?? 0)), mean(late.map((s) => s[kind].get(f) ?? 0))]).sort((x, y) => y[1] - y[2] - x[1] + x[2]).slice(0, n);
    console.log(`${tag} ${title}: ms more a picture / in pictures 1 to 100 / in 900 to 1,100`);
    for (const [f, d, u] of rows) console.log(`    ${(d - u).toFixed(2).padStart(6)} ${d.toFixed(2).padStart(6)} ${u.toFixed(2).padStart(6)}  ${f}`);
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
