/*
 * HEARTH's hand-over, line by line: where the time of its pictures goes (HEARTH between a tenth and nine tenths), by function and by line of the plain JavaScript each file becomes.
 *   node Temp/hearth/lines.cjs [--rounds 4] [--nth 6] [--screen 384x216 --cell 5] [--least 0.1 --most 0.9] [--files hearth.ts,hearth-live.ts,body.ts]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { Session } = require('node:inspector/promises'), { side, dotOf, into, ROOT } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const [w, h] = opt('screen', '384x216').split('x').map(Number), [LEAST, MOST] = [Number(opt('least', 0.1)), Number(opt('most', 0.9))], FILES = opt('files', 'hearth.ts,hearth-live.ts,hearth-coming.ts,body.ts,draw-gas.ts').split(',');
(async () => {
  const me = side(ROOT, { hearth: true, real: true, w, h, over: { cell: Number(opt('cell', 5)) } }), H = me.L('starfieldplus/hearth-live.ts'), was = H.hearthNow; me.by = 0; H.hearthNow = (...a) => { const r = was(...a); me.by = r.by; return r; };
  const g = into(me, dotOf(me, 'spiral', Number(opt('nth', 6)))), spans = [], pic = () => { me.by = 0; const a = Number(process.hrtime.bigint()) / 1e3; me.step(); me.draw(); spans.push([a, Number(process.hrtime.bigint()) / 1e3, me.by]); };
  const roll = (way, until) => { for (let f = 0; f < 220 && !until(); f += 1) { if (f % 9 === 0) me.act(way); pic(); } };
  roll('wheel-in', () => g.outer.p <= 0); for (let k = 0; k < 150; k += 1) pic(); roll('wheel-out', () => g.outer.p > 0.75); roll('wheel-in', () => g.outer.p < 0.05);
  const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 100 }); spans.length = 0; await s.post('Profiler.start');
  for (let r = 0; r < Number(opt('rounds', 4)); r += 1) { roll('wheel-out', () => g.outer.p > 0.75); roll('wheel-in', () => g.outer.p < 0.05); }
  const { profile: p } = await s.post('Profiler.stop'), byId = new Map(p.nodes.map((n) => [n.id, n])), mine = spans.filter(([, , by]) => by > LEAST && by < MOST), funcs = new Map(), lines = new Map(); let t = p.startTime, k = 0; const inside = new Map();
  p.samples.forEach((id, i) => { t += p.timeDeltas[i]; while (k < spans.length - 1 && t > spans[k][1]) k += 1; const [a, b, by] = spans[k]; if (t < a || t > b || by <= LEAST || by >= MOST) return; const n = byId.get(id), f = `${n.callFrame.functionName || '-'} ${n.callFrame.url}`; funcs.set(f, (funcs.get(f) ?? 0) + p.timeDeltas[i] / 1e3); inside.set(id, (inside.get(id) ?? 0) + p.timeDeltas[i] / 1e3); });
  // (A line's share of its function's ticks, over the whole profile, times what the function took in these pictures.)
  for (const [id, ms] of inside) { const n = byId.get(id); if (!FILES.some((f) => n.callFrame.url.endsWith(`starfieldplus/${f}`)) || !n.positionTicks) continue; const all = n.positionTicks.reduce((q, x) => q + x.ticks, 0); for (const { line, ticks } of n.positionTicks) { const key = `${n.callFrame.url}:${line}`; lines.set(key, (lines.get(key) ?? 0) + (ms * ticks) / all); } }
  const js = new Map(), text = (key) => { const at = key.lastIndexOf(':'), [url, line] = [key.slice(0, at), Number(key.slice(at + 1))]; if (!js.has(url)) js.set(url, ts.transpileModule(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops', url), 'utf8').replace(/\r\n/g, '\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText.split('\n')); return (js.get(url)[line - 3] ?? '?').trim(); };
  const N = mine.length; console.log(`LINES ${require('node:os').cpus()[0].model.trim()}, ${w} x ${h}, HEARTH ${LEAST} to ${MOST}: ${N} pictures, ${(mine.reduce((q, [a, b]) => q + b - a, 0) / N / 1e3).toFixed(2)} ms each`);
  for (const [f, ms] of [...funcs].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`LINES  ${(ms / N).toFixed(2)}  ${f}`);
  console.log('LINES by line'); for (const [key, ms] of [...lines].sort((a, b) => b[1] - a[1]).slice(0, 36)) console.log(`LINES  ${(ms / N).toFixed(3)}  ${key.replace('starfieldplus/', '')}  ${text(key).slice(0, 130)}`);
})();
