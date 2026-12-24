// THE HITCH: every picture while he pours, taken apart: what the slowest were busy with (looks taken in, tiles made again, the drawing itself).
//   node Temp/hand/hitch.cjs [--w 384 --h 216] [--n 480] [--prof]      --as-it-was: whole pictures while he pours, as the first session had it
const { open, overCell } = require('./scene.cjs');
const { PerformanceObserver } = require('node:perf_hooks');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : +args[i + 1]; };
const gcs = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) gcs.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
(async () => {
  const W = opt('w', 384), H = opt('h', 216), N = opt('n', 480);
  const S = open({ nth: 10, W, H, plants: args.includes('--as-it-was') ? [['globe.ts', 'if (!warming && handOn.before !== null && !(ts.rest !== undefined && ts.rest.phase >= 0 && ts.rest.phase + 1 < ts.rest.of)) handOn.before(wt, frame, now.clock);', 'if (!warming && handOn.before !== null && handOn.before(wt, frame, now.clock)) ts.rest = undefined;'], ['tiles.ts', 'if (HAND.on) for', 'if (false) for']] : [] }); overCell(S, 5212, 1.0045); S.whole(); const a = S.under(W * 0.3, H * 0.6), b = S.under(W * 0.6, H * 0.6);
  const { shown: M } = S.H; let part = {};
  const was = S.L.TL.handOn.before;
  S.L.TL.handOn.before = (wt, frame, clock) => { const dirty = S.shown.dirty.size, told = S.shown.told, f = performance.now(); const r = was(wt, frame, clock); part = { hand: performance.now() - f, dirty, told: S.shown.told - told }; return r; };
  for (let k = 0; k < 420; k += 1) { S.clock += 1 / 60; S.draw(); }
  const { Session } = require('node:inspector'); const prof = args.includes('--prof') ? new Session() : null; let t0 = 0;
  if (prof !== null) { prof.connect(); prof.post('Profiler.enable'); prof.post('Profiler.setSamplingInterval', { interval: 250 }); prof.post('Profiler.start'); t0 = performance.now(); }
  const rows = [];
  for (let k = 0; k < N; k += 1) {
    const what = k % 240 < 120 ? 'rain' : 'raise', p = k % 240 < 120 ? a : b;
    for (let n = 0; n < (k & 1 ? 1 : 2); n += 1) S.run(1, () => S.hand(what, p, 12)); if (k % 2 === 1) S.tell();
    S.clock += 1 / 60; const f = performance.now(); S.draw(); const t = performance.now(); rows.push({ k, f, all: t - f, ...part, rest: S.ts.rest === undefined ? '-' : 'r' });
    if (k % 20 === 0) await new Promise((r) => setImmediate(r));
  }
  await new Promise((r) => setTimeout(r, 50));
  for (const r of rows) r.gc = gcs.filter(([s, d]) => s >= r.f && s < r.f + r.all).reduce((x, [, d]) => x + d, 0);
  const v = rows.map((r) => r.all).sort((x, y) => x - y); console.log(`${args.includes('--as-it-was') ? 'as it was, ' : ''}${W} x ${H}: the middle ${v[N >> 1].toFixed(1)}, one in twenty ${v[Math.floor(N * 0.95)].toFixed(1)}, worst ${v[N - 1].toFixed(1)}`);
  for (const r of rows.sort((x, y) => y.all - x.all).slice(0, opt('top', 8))) console.log(`picture ${r.k}: ${r.all.toFixed(1)} ms; the hand's ${r.hand.toFixed(1)} (${r.told} looks, ${r.dirty} left over), waste collected ${r.gc.toFixed(1)}`);
  // What the slowest did that a middling one does not: each function's own time a picture, in the slow ones and in the rest.
  if (prof !== null) prof.post('Profiler.stop', (e, { profile }) => {
    const slow = rows.filter((r) => r.all > v[N >> 1] * 1.7), rest = rows.filter((r) => r.all < v[N >> 1] * 1.2), nodes = new Map(profile.nodes.map((x) => [x.id, x]));
    const by = (list) => { const m = new Map(); let t = profile.startTime; const spans = [...list].sort((x, y) => x.f - y.f); profile.samples.forEach((id, i) => { t += profile.timeDeltas[i]; const at = t0 + (t - profile.startTime) / 1000; const r = spans.find((q) => at >= q.f && at < q.f + q.all); if (r === undefined) return; const c = nodes.get(id).callFrame, n = `${c.functionName || '(top)'} ${require('node:path').basename(c.url)}:${c.lineNumber + 1}`; m.set(n, (m.get(n) ?? 0) + profile.timeDeltas[i] / 1000 / list.length); }); return m; };
    const [A, B] = [by(slow), by(rest)]; console.log(`${slow.length} slow pictures beside ${rest.length} middling ones, ms a picture`);
    for (const [n, x] of [...A].sort((p, q) => (q[1] - (B.get(q[0]) ?? 0)) - (p[1] - (B.get(p[0]) ?? 0))).slice(0, 14)) console.log(`  ${x.toFixed(2)} beside ${(B.get(n) ?? 0).toFixed(2)}  ${n}`);
  });
})();
