/*
 * THE GENTLE MAP, dragged (THINK FAST): the whole universe at 36:00 pulled round by the hand, picture by picture in turn: main's map in the code of that commit (`before`), the gentle one as it was at a commit (`was`) and as it is (`now`).
 *   node Temp/gentle-swift/drag.cjs [--was e7a5dde12] [--screen 384x216] [--hour 0.6] [--pictures 480] [--cell 5] [--minutes 60] [--view W|map] [--wheel 0: so many rolls in first]     ms a picture; and `was` against `now` cell for cell, at rest and dragged
 *   ... --still out.png     the three beside each other, at rest
 *   ... --profile was|now     where the time of its dragged pictures goes, by function, all of them and the slowest twentieth
 */
'use strict';
const { execFileSync } = require('node:child_process'), path = require('node:path'), L = require('../THE-VIEW/load.cjs');
const opt = (n, or) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : or), WAS = opt('was', 'e7a5dde12'), [w, h] = opt('screen', '384x216').split('x').map(Number), N = Number(opt('pictures', 480)), MINUTES = Number(opt('minutes', 60)), F = Number(opt('hour', 0.6)), VIEW = opt('view', 'W'), PROFILE = opt('profile', null);
const FILES = ['cyclical/darkmatter.ts', 'cyclical/rails.ts', 'cyclical/sim.ts', 'cyclical/survey.ts'], at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))], mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
function sky(name) {
  const now = new Map(FILES.map((f) => [f, require('node:fs').readFileSync(path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', f), 'utf8')]));
  for (const f of FILES) L.borrow(f, name !== 'now' && PROFILE === null || name === 'was' ? execFileSync('git', ['show', `${WAS}:app/lib/backdrops/${f}`], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 28 }) : now.get(f));
  const e = L.engine(); Object.assign(e.lib('cyclical/rails.ts').GENTLE, { on: name !== 'before', from: 0 });
  const D = e.lib('cyclical/darkmatter.ts'), { V, clock, palette } = e, values = e.values({ detail: 'high', minutes: MINUTES, cell: Number(opt('cell', 5)), pointer: 'ignore' }), env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 };
  let t = e.moment(505, F, MINUTES); clock.now = t; const state = V.surveyEngine.init(env, values), px = new Uint32Array(w * h), spans = [];
  const one = () => { t += 1000 / 60; clock.now = t; px.fill(0); const a = process.hrtime.bigint(); V.surveyEngine.step(state, values, env); V.surveyEngine.render(state, values, px, palette, env); const b = process.hrtime.bigint(); spans.push([Number(a) / 1e3, Number(b) / 1e3]); return Number(b - a) / 1e6; };
  return { name, env, px, one, spans, specks: () => D.DREW?.specks ?? 0, slid: () => D.DREW?.slid ?? 0, act: (a) => { clock.now = t; V.surveyEngine.action(state, a, values, env); }, press: () => { clock.now = t; V.surveyEngine.action(state, 'survey', values, env); } };
}
const hand = (v, i) => { const r = h / 5; v.env.pointer = { x: w / 2 + r * Math.cos(i / 20), y: h / 2 + r * Math.sin(i / 20), down: true }; };
(async () => {
  const names = PROFILE ? [PROFILE] : ['before', 'was', 'now'], all = names.map(sky), got = all.map(() => ({ rest: [], drag: [], specks: [] })); let apart = 0, worst = 0, seen = 0;
  const go = (n, each, into) => { for (let i = 0; i < n; i += 1) { for (let k = 0; k < all.length; k += 1) { const j = (i + k) % all.length; each(all[j], i); const ms = all[j].one(); if (into) got[j][into].push(ms); if (into === 'drag') got[j].specks.push(all[j].specks()); } if (all.length === 3) { let d = 0; const [, a, b] = all; for (let q = 0; q < a.px.length; q += 1) if (a.px[q] !== b.px[q]) d += 1; seen += 1; if (d) { apart += 1; worst = Math.max(worst, d); } } } };
  go(20, () => {}); if (VIEW === 'W') for (const v of all) v.press(); for (let k = 0; k < Number(opt('wheel', 0)); k += 1) { for (const v of all) v.act('wheel-in'); go(6, () => {}); } go(100, () => {}); if (!PROFILE) go(N / 2, () => {}, 'rest');
  if (opt('still', null)) { const gap = 6, W = all.length * (w + gap) - gap, px = new Uint32Array(W * h).fill(0xff404040); all.forEach((v, k) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) px[y * W + k * (w + gap) + x] = v.px[y * w + x] || 0xff050703; }); L.png(path.resolve(opt('still')), px, W, h, 2); console.log(`DRAG still: ${names.join(' | ')}; ${all.map((v) => `${v.specks()} specks seen of ${v.slid()}`).join(' | ')}`); return; }
  let session = null, post; if (PROFILE) { const { Session } = require('node:inspector/promises'); session = new Session(); session.connect(); post = (m, p) => session.post(m, p); await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 100 }); go(120, hand); await post('Profiler.start'); all[0].spans.length = 0; }
  go(N, hand, 'drag');
  if (PROFILE) {
    const { profile: p } = await post('Profiler.stop'), spans = all[0].spans, cut = at(spans.map(([a, b]) => b - a), 0.95), by = new Map(p.nodes.map((n) => [n.id, `${n.callFrame.functionName || '(nameless)'}:${n.callFrame.lineNumber + 1}`])), sums = [new Map(), new Map()]; let t = p.startTime, k = 0;
    p.samples.forEach((id, i) => { t += p.timeDeltas[i]; while (k < spans.length - 1 && t > spans[k][1]) k += 1; const [a, b] = spans[k]; if (t < a || t > b) return; for (const q of b - a >= cut ? [0, 1] : [0]) sums[q].set(by.get(id), (sums[q].get(by.get(id)) ?? 0) + p.timeDeltas[i] / 1e3); });
    [['all', spans.length], ['the slowest twentieth', spans.filter(([a, b]) => b - a >= cut).length]].forEach(([title, n], q) => { console.log(`PROFILE ${PROFILE}, ${title} (${n} pictures, ${(mean(spans.map(([a, b]) => b - a).filter((d) => q === 0 || d >= cut)) / 1e3).toFixed(1)} ms each), ms a picture:`); for (const [name, ms] of [...sums[q]].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(`PROFILE   ${name.padEnd(34)} ${(ms / n).toFixed(2)}`); }); return;
  }
  console.log(`DRAG ${require('node:os').cpus()[0].model.trim()}, ${VIEW} ${w}x${h}, ${F * 60}:00: ms a picture, middle / one in twenty / worst`);
  for (const leg of ['rest', 'drag']) all.forEach((v, j) => { if (leg === 'drag' && v.name !== 'was') console.log(`DRAG of ${v.slid()} specks slid (${v.name})`); const g = got[j][leg], o = got[0][leg]; console.log(`DRAG ${leg} ${v.name.padEnd(7)} ${[0.5, 0.95, 1].map((q) => at(g, q).toFixed(1)).join(' / ')}   times before ${[0.5, 0.95].map((q) => (at(g, q) / at(o, q)).toFixed(2)).join(' / ')}${leg === 'drag' ? `   ${Math.round(mean(got[j].specks))} specks` : ''}`); });
  console.log(`DRAG was against now: ${apart} of ${seen} pictures differ${apart ? `, at most ${worst} cells of ${w * h}` : ', cell for cell the same'}`);
  process.exit(apart ? 1 : 0);
})();
