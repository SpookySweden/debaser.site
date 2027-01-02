/*
 * THE MAP AT REST: what the dear pictures are, by stages. This tree's engine with its helper thread, paced as a page paces it (`ride.cjs`'s ride, one side), the processor's own sampler on all the while.
 *   node Temp/map-at-rest/why.cjs <universe> <minute> [--over 18.5: or the dearest one in twelve, --top] [--pictures 776] [--holes] [--size 480x259]
 * The pictures are parted in three: dear with the helper at rest, dear with the helper beside, and the usual ones (the middle fifth, the helper at rest). For each function: its ms in a dear picture less its ms in a usual one.
 * One cause: a few functions hold the whole difference. The machine itself (another program, a slower clock): all of them are dearer by the same share.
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
const [OVER, PICTURES, WARM] = [opt('over', 18.5), opt('pictures', 776), 600];
const now = () => performance.now(), us = () => Number(process.hrtime.bigint() / 1000n);
const mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))];
// (The great clearings of memory: kind 4.)
const cleared = [];
new (require('node:perf_hooks').PerformanceObserver)((list) => { for (const e of list.getEntries()) if (e.detail?.kind === 4) cleared.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
const session = new inspector.Session();
session.connect();
const post = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
/** As the kit's page, at a size of its own. */
function pageOf(on, [w, h]) {
  const own = kit.engine(); own.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
  const env = { w, h, pointer: null, solids: [], random: kit.random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, (M - 0.2) / 60, 10);
  const state = own.V.surveyEngine.init(env, values);
  const go = (at, cam) => { const { root } = state.cosmos; root.cam = { ...cam, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; own.clock.now = own.moment(N, at / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); };
  return { own, state, px, env, values, go };
}
(async () => {
  const p = pageOf(args.includes('--holes'), args.includes('--size') ? args[args.indexOf('--size') + 1].split('x').map(Number) : [600, 323]), help = require('./thread.cjs').start(p.own.lib);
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
  const rest = shots.filter((s) => !s.beside), [lo, hi] = [at(rest.map((s) => s.ms), 0.4), at(rest.map((s) => s.ms), 0.6)];
  const DEAR = args.includes('--top') ? at(shots.map((s) => s.ms), 11 / 12) : OVER;
  const usual = rest.filter((s) => s.ms >= lo && s.ms <= hi), tag = `WHY ${N}:${M} holes ${args.includes('--holes') ? 'on' : 'off'} ${p.env.w}x${p.env.h}`;
  console.log(`${tag} on ${os.cpus()[0].model}, node ${process.version}: ${shots.length} pictures, middle ${at(shots.map((s) => s.ms), 0.5).toFixed(2)}, 19 in 20 under ${at(shots.map((s) => s.ms), 0.95).toFixed(2)} (the sampler on); ${profile.samples.length} samples`);
  console.log(`${tag} ${help.said()}`);
  for (const [what, dear] of [['dear, the helper at rest', rest.filter((s) => s.ms > DEAR)], ['dear, the helper beside', shots.filter((s) => s.beside && s.ms > DEAR)]]) {
    const more = mean(dear.map((s) => s.ms)) - mean(usual.map((s) => s.ms));
    console.log(`\n${tag} ${what}: ${dear.length}, mean ${mean(dear.map((s) => s.ms)).toFixed(1)} against ${mean(usual.map((s) => s.ms)).toFixed(1)} of ${usual.length} usual ones: ${more.toFixed(1)} ms more`);
    if (dear.length === 0) continue;
    for (const [kind, title, n] of [['all', 'with what it calls', 22], ['own', 'by itself', 14]]) {
      const names = new Set(dear.flatMap((s) => [...s[kind].keys()]));
      const rows = [...names].map((f) => [f, mean(dear.map((s) => s[kind].get(f) ?? 0)), mean(usual.map((s) => s[kind].get(f) ?? 0))]).sort((a, b) => b[1] - b[2] - a[1] + a[2]).slice(0, n);
      console.log(`  ${title}: more / in a dear one / in a usual one, ms`);
      for (const [f, d, u] of rows) console.log(`    ${(d - u).toFixed(2).padStart(6)} ${d.toFixed(2).padStart(6)} ${u.toFixed(2).padStart(6)}  ${f}`);
    }
    console.log('  each: ms, its place in the rhythm of 97, and what it did more of by itself than a usual one');
    const base = new Map();
    for (const s of usual) for (const [f, d] of s.own) base.set(f, (base.get(f) ?? 0) + d / usual.length);
    for (const s of dear.slice(0, 60)) {
      const top = [...s.own].map(([f, d]) => [f, d - (base.get(f) ?? 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      console.log(`    ${s.ms.toFixed(1).padStart(6)}  ${String(s.q).padStart(4)} (${String(s.q % 97).padStart(2)})  ${top.map(([f, d]) => `${d.toFixed(1)} ${f}`).join(', ')}`);
    }
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
