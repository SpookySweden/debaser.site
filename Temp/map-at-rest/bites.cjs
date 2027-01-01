/*
 * THE WARM-UP (`cyclical/dive.ts` `warming`), bite by bite: how long each is, which two pauses it lies between and what it did. The whole map at 600 x 323, paced as on a page, nobody near it: from the first picture till the warm-up is over.
 *   node Temp/map-at-rest/bites.cjs <universe> <minute> [--over 4] [--list]
 * A bite goes from one `yield` to the next: each is named by the file and line it stops at.
 */
'use strict';
process.env.WATCH ??= 'real';
const inspector = require('node:inspector');
const os = require('node:os');
const path = require('node:path');
const L = require('../THE-VIEW/load.cjs');
const args = process.argv.slice(2);
const opt = (n, or) => (args.includes(`--${n}`) ? Number(args[args.indexOf(`--${n}`) + 1]) : or);
const [N, M] = args.slice(0, 2).map(Number), OVER = opt('over', 4);
const [w, h] = [600, 323];
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))] ?? 0;
globalThis.BITES = [];
globalThis.SITE = 'start';
const us = () => Number(process.hrtime.bigint() / 1000n);
globalThis.BITE = (next) => { const [from, a, was] = [us(), performance.now(), globalThis.SITE]; const out = next(); globalThis.BITES.push({ ms: performance.now() - a, from, to: us(), was, is: out.done ? 'end' : globalThis.SITE }); return out; };
const own = L.engine((file, text) => {
  const name = path.basename(file);
  if (name === 'dive.ts' && file.includes('cyclical')) {
    const line = /\(warm \?\?= warming\(values, env, cosmos\)\)\.next\(\)/;
    if (!line.test(text)) throw new Error('the warm-up is no longer asked for where it was');
    text = text.replace(line, '(globalThis as any).BITE(() => (warm ??= warming(values, env, cosmos)).next())');
  }
  return text.split('\n').map((l, i) => l.replace(/\byield;/g, `yield void ((globalThis as any).SITE = '${name}:${i + 1}');`)).join('\n');
});
const session = new inspector.Session();
session.connect();
const post = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
(async () => {
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
  const values = own.values({ minutes: 10 }), px = new Uint32Array(w * h), { V, clock, moment, palette } = own, D = own.lib('cyclical/dive.ts');
  clock.now = moment(N, (M - 0.2) / 60, 10);
  const state = V.surveyEngine.init(env, values);
  require('./thread.cjs').start(own.lib);
  await post('Profiler.enable');
  await post('Profiler.setSamplingInterval', { interval: 250 });
  await post('Profiler.start');
  const shots = [];
  let next = performance.now(), over = -1;
  for (let q = 0; q < 2400 && (over < 0 || q < over + 100); q += 1) {
    next = Math.max(next + 1000 / 60, performance.now());
    while (performance.now() < next) { if (next - performance.now() > 3) await new Promise((go) => setTimeout(go, 1)); else await new Promise((go) => setImmediate(go)); }
    clock.now = moment(N, (M + q / 600) / 60, 10);
    const [a, had] = [performance.now(), globalThis.BITES.length];
    V.surveyEngine.step(state, values, env);
    px.fill(0);
    V.surveyEngine.render(state, values, px, palette, env);
    shots.push({ q, ms: performance.now() - a, bites: globalThis.BITES.slice(had).reduce((t, b) => t + b.ms, 0) });
    for (let k = had; k < globalThis.BITES.length; k += 1) globalThis.BITES[k].q = q;
    if (over < 0 && D.WARM.drawn >= D.WARM.most) over = q;
  }
  const { profile } = await post('Profiler.stop');
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const bites = globalThis.BITES;
  let t = profile.startTime, b = 0;
  for (const one of bites) one.did = new Map();
  profile.samples.forEach((id, k) => {
    const d = profile.timeDeltas[k];
    t += d;
    while (b < bites.length && bites[b].to < t) b += 1;
    if (b >= bites.length || t < bites[b].from) return;
    const names = new Set();
    for (let n = id; n !== undefined; n = up.get(n)) { const f = nodes.get(n).callFrame.functionName; if (f) names.add(f); }
    for (const f of names) bites[b].did.set(f, (bites[b].did.get(f) ?? 0) + d / 1000);
  });
  const tag = `BITES ${N}:${M}`, warm = shots.filter((s) => s.bites > 0), plain = shots.filter((s) => s.q > 20 && s.bites === 0);
  console.log(`${tag} on ${os.cpus()[0].model}, node ${process.version}: ${bites.length} bites, ${bites.reduce((a, c) => a + c.ms, 0).toFixed(0)} ms in all, over at picture ${over}; a bite: middle ${at(bites.map((c) => c.ms), 0.5).toFixed(2)}, 19 in 20 under ${at(bites.map((c) => c.ms), 0.95).toFixed(1)}, longest ${Math.max(...bites.map((c) => c.ms)).toFixed(1)}; over ${OVER} ms: ${bites.filter((c) => c.ms > OVER).length}`);
  console.log(`${tag} a picture with a bite: middle ${at(warm.map((s) => s.ms), 0.5).toFixed(1)}, 19 in 20 under ${at(warm.map((s) => s.ms), 0.95).toFixed(1)}, over 18.5 ${warm.filter((s) => s.ms > 18.5).length} of ${warm.length}; without: middle ${at(plain.map((s) => s.ms), 0.5).toFixed(1)}, 19 in 20 under ${at(plain.map((s) => s.ms), 0.95).toFixed(1)}, over 18.5 ${plain.filter((s) => s.ms > 18.5).length} of ${plain.length}`);
  const dull = new Set(['(root)', '(program)', 'step', 'stepOmega', 'lookAhead', 'aheadNow', 'warmUp', 'warming', 'BITE', '(anonymous)']);
  const ways = new Map();
  for (const c of bites) { const key = `${c.was} > ${c.is}`; if (!ways.has(key)) ways.set(key, []); ways.get(key).push(c); }
  console.log(`${tag} by the two pauses it lies between, the longest first: times, ms each, and in the longest the functions that took it`);
  for (const [key, list] of [...ways].sort((x, y) => Math.max(...y[1].map((c) => c.ms)) - Math.max(...x[1].map((c) => c.ms)))) {
    const top = list.reduce((x, y) => (y.ms > x.ms ? y : x));
    if (top.ms <= OVER) continue;
    console.log(`  ${key}: ${list.slice(0, 9).map((c) => c.ms.toFixed(1)).join(' ')}${list.length > 9 ? ` (${list.length} times)` : ''} | ${[...top.did].filter(([f]) => !dull.has(f)).sort((x, y) => y[1] - x[1]).slice(0, 9).map(([f, d]) => `${f} ${d.toFixed(1)}`).join(', ')}`);
  }
  if (args.includes('--list')) for (const [k, c] of bites.entries()) console.log(`  bite ${k} q ${c.q} ${c.ms.toFixed(1)} ${c.was} > ${c.is}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
