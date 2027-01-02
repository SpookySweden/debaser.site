/*
 * WHICH LINES the way into a cloud and out again spends its time on, by a processor's profile of the ride (`nebula-near/ride.cjs`, its true clock): self time by function and by line, the clouds' files alone; and what the clearing of memory takes.
 *   node Temp/nebulae-live/where-own.cjs [size=600x323] [leg=out|in] [from=0 to=3 (only so many of its sizes off)] [top=22]
 */
globalThis.__timing = true;
const inspector = require('node:inspector'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), { ride } = require('../nebula-near/ride.cjs'), session = new inspector.Session(), ask = (m, p = {}) => new Promise((done, no) => session.post(m, p, (e, r) => (e ? no(e) : done(r))));
session.connect();
(async () => {
  await ask('Profiler.enable'); await ask('Profiler.setSamplingInterval', { interval: 200 });
  const want = opt.leg ?? 'out'; let on = false, pictures = 0, back = false, zoom = Infinity, got = null;
  ride({ told: '0', thin: 4, every: 20, stop: 0.2, out: 30, size: opt.size ?? '600x323', met: 'near,inside', dark: '1', watch_: true }, () => {}, (p) => {
    if (p.it === undefined) return;
    const off = p.cell(p.it).off / p.it.size, v = p.sky().visit; if (v !== null) { if (off < 1 && v.zoom > zoom * 1.05) back = true; zoom = v.zoom; }
    const now = off < Number(opt.to ?? 3) && off >= Number(opt.from ?? 0) && back === (want === 'out');
    if (now && !on) { session.post('Profiler.start'); on = true; }
    if (!now && on && got === null && off >= Number(opt.to ?? 3)) { session.post('Profiler.stop', (e, r) => { got = r.profile; }); on = false; }
    if (on) pictures += 1;
  });
  if (got === null) got = (await ask('Profiler.stop')).profile;
  const of = new Map(got.nodes.map((n) => [n.id, n])), self = new Map(), lines = new Map(); let all = 0;
  got.samples.forEach((id, k) => { const ms = (got.timeDeltas[k] ?? 0) / 1000, n = of.get(id), f = n.callFrame, name = `${f.functionName || '(nameless)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`; all += ms; self.set(name, (self.get(name) ?? 0) + ms); });
  for (const n of got.nodes) { const sum = (n.positionTicks ?? []).reduce((s, t) => s + t.ticks, 0); for (const t of n.positionTicks ?? []) if (/nebula\/(live|kept|air|laying)\.ts$/.test(n.callFrame.url)) { const key = `${n.callFrame.url.split('/').pop()}:${t.line}`; lines.set(key, (lines.get(key) ?? 0) + (sum > 0 ? t.ticks : 0) * 0.2); } }
  const list = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, Number(opt.top ?? 22));
  console.log(`the way ${want}, ${opt.size ?? '600x323'}: ${pictures} pictures, ${(all / pictures).toFixed(2)} ms a picture in all`);
  for (const [name, ms] of list(self)) console.log(`FUNCTION ${(ms / pictures).toFixed(2).padStart(6)} ms  ${name}`);
  for (const [name, ms] of list(lines)) console.log(`LINE     ${(ms / pictures).toFixed(2).padStart(6)} ms  ${name}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
