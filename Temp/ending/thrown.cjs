/*
 * QUICK CODE THROWN AWAY IN THE ENDING (the COORDINATOR asked, 2026-12-26; measures only). claude/gas-air found a picture of 88 to 148 ms that was no work: the first buffer taken from under two arrays or more (given to a thread, or a
 * WebAssembly memory that grows) makes V8 throw all its quick code over arrays away. And a thing handed on in a new shape throws away the quick code that knew the old ones ("wrong map").
 *   node Temp/ending/thrown.cjs [rounds=2] [practise=3]     (practise: only the way into 36:00, plain by turns with so many pictures of the ending drawn beforehand on a sky of its own, at 36:20 and 43:00)
 * For the ending, cold at 43:00 and 46:00 and come to at 36:00, one hole without helpers and with both: how many pieces of quick code were thrown away in each picture and why (V8's own log, by its own clock), whether a protector fell, and
 * the same with `give`: that brought about before the engine is there.
 */
'use strict';
// (The word --opening, or OPENING=1: the view the page opens with. Without it these skies show WHOLE, the entire universe at once.)
if (process.argv.includes('--opening')) process.env.OPENING = '1';
const { spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const arg = (n, d) => process.argv.find((a) => a.startsWith(`${n}=`))?.slice(n.length + 1) ?? d;
if (arg('case', '') === '') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thrown-')); console.log(`THROWN ${os.cpus()[0].model.trim()}, 600 x 323`);
  for (let round = 0; round < Number(arg('rounds', 2)); round += 1) for (const m of arg('practise') ? ['into'] : ['43', '46', 'into']) for (const kind of ['one', 'both']) for (const give of arg('practise') ? (round % 2 ? [`p${arg('practise')}`, 'no'] : ['no', `p${arg('practise')}`]) : round % 2 ? ['yes', 'no'] : ['no', 'yes']) {
    const own = fs.mkdtempSync(path.join(dir, 'run-')), r = spawnSync(process.execPath, ['--log-deopt', `--logfile=${path.join(own, 'v8.log')}`, '--trace-protector-invalidation', __filename, `case=${kind}`, `m=${m}`, `give=${give}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
    const told = r.stdout.split('\n').find((l) => l.startsWith('PICS ')); if (r.status !== 0 || told === undefined) { console.log(`THROWN ${kind} ${m} FAILED ${(r.stderr + r.stdout).slice(-600)}`); continue; }
    const { pics, mark } = JSON.parse(told.slice(5)), fell = [...new Set(r.stdout.split('\n').filter((l) => /protector/i.test(l)).map((l) => l.trim().slice(0, 90)))];
    // (The page's own log is the one that has the mark in it; its clock is put to ours by that.)
    const logs = fs.readdirSync(own).map((f) => fs.readFileSync(path.join(own, f), 'utf8').split('\n').filter((l) => l.startsWith('code-deopt,')).map((l) => { const c = l.split(','); return { t: Number(c[1]) / 1000, why: c[c.length - 1].replace(/"/g, ''), kind: c.find((x) => /^(deopt|soft|eager|lazy|dependency|bailout)/.test(x)) ?? '', at: (/<([^<>]*)>/.exec(l)?.[1] ?? '').split(/[\\/]/).pop(), marked: /markOfOurs/.test(l) || /thrown\.cjs/.test(l) }; }));
    const mine = logs.map((l) => ({ l, first: l.find((d) => d.marked) })).filter((x) => x.first !== undefined).sort((a, b) => b.l.length - a.l.length)[0];
    if (mine === undefined) { console.log(`THROWN ${kind} ${m}: no mark in ${logs.map((l) => l.length).join('+')} lines`); continue; }
    const off = mark - mine.first.t, list = mine.l.map((d) => ({ ...d, t: d.t + off })), inside = (p) => list.filter((d) => d.t >= p.from && d.t <= p.to), top = (l, key) => { const by = new Map(); for (const d of l) by.set(key(d), (by.get(key(d)) ?? 0) + 1); return [...by].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${n} ${k}`).join('; '); };
    const ms = pics.slice(1).map((p) => p.to - p.from), long = pics.slice(1).map((p, k) => ({ ...p, k: k + 1, ms: p.to - p.from })).filter((p) => p.ms > 35), all = pics.slice(1).flatMap(inside), most = pics.slice(1).map((p, k) => ({ k: k + 1, n: inside(p).length, ms: p.to - p.from })).sort((a, b) => b.n - a.n)[0], s = [...ms].sort((a, b) => a - b);
    console.log(`THROWN ${kind} ${m} give=${give}: ${s[30].toFixed(1)} / ${s[57].toFixed(1)}, over 35: ${long.length}, worst ${s.at(-1).toFixed(0)} | in the 60 pictures ${all.length} thrown away, the most ${most.n} in picture ${most.k} (${most.ms.toFixed(0)} ms); in the first picture ${inside(pics[0]).length} | long: ${long.map((p) => `${p.k}:${p.ms.toFixed(0)}ms/${inside(p).length}`).join(' ') || '-'} | fell: ${fell.join('; ') || 'none'}`);
    console.log(`THROWN ${kind} ${m} give=${give}   why: ${top(all, (d) => d.why || d.kind)} || where: ${top(all, (d) => `${d.at} (${d.why || d.kind})`)}`);
  }
  process.exit(0);
}
const now = () => Number(process.hrtime.bigint()) / 1e6, wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  function markOfOurs(o) { return o.a; } for (let k = 0; k < 200000; k += 1) markOfOurs({ a: k }); await wait(30); for (let k = 0; k < 200000; k += 1) markOfOurs({ a: k }); const mark = now(); markOfOurs({ b: 1, a: 'x' });
  if (arg('give') === 'yes') { const room = new ArrayBuffer(64), one = new Uint8Array(room), two = new Uint32Array(room, 32, 4); one[0] = two.length; structuredClone(room, { transfer: [room] }); }
  const kind = arg('case'), into = arg('m') === 'into', standing = new Map(), { engine, random } = require('../THE-VIEW/load.cjs'); if (kind === 'both') await Promise.all(['mass-dust-hand', 'mass-rings-hand'].map((name) => new Promise((ok, no) => { const it = new Worker(path.join(__dirname, 'thread.cjs'), { workerData: name }); it.once('message', () => { standing.set(name, it); ok(); }); it.once('error', no); })));
  const e = engine((file, text) => `${text}\n;/* */\n//# sourceURL=${path.basename(file)}`), law = e.lib('cyclical/drawing-in.ts'); law.DRAWN.from = 0; law.MASS.on = true; e.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  if (kind === 'both') { const D = e.lib('cyclical/mass-dust-helper.ts'), R = e.lib('cyclical/mass-rings-helper.ts'), on = (name) => () => { const w2 = standing.get(name), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (said, list) => w2.postMessage(said, list) }; w2.removeAllListeners('message'); w2.on('message', (q) => { if (q !== 'ready') it.onmessage?.({ data: q.data }); }); w2.unref(); return it; }; D.dustThread.start = on('mass-dust-hand'); R.ringsThread.start = on('mass-rings-hand'); }
  const env = { w: 600, h: 323, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) }, values = e.values({ minutes: 10 }), px = new Uint32Array(600 * 323), turn = e.lib('cyclical/cosmology.ts').WIDTH.turn * 60; e.clock.now = e.moment(456, (into ? turn - 2 : Number(arg('m'))) / 60, 10);
  const at = e.clock.now; if (/^p/.test(arg('give'))) for (const m of [36.35, 43]) { const own = { ...env, random: random(9) }; e.clock.now = e.moment(456, m / 60, 10); const s = e.V.surveyEngine.init(own, values); if (process.env.OPENING !== '1') e.V.surveyEngine.action(s, 'survey', values, { ...own, still: true }); for (let k = 0; k < Number(arg('give').slice(1)); k += 1) { e.clock.now += 1000 / 60; e.V.surveyEngine.step(s, values, own); px.fill(0); e.V.surveyEngine.render(s, values, px, e.palette, own); await wait(1); } } e.clock.now = at;
  const state = e.V.surveyEngine.init(env, values); if (process.env.OPENING !== '1') e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true }); const go = () => { e.clock.now += 1000 / 60; e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); };
  if (into) for (let k = 0; k < 1190; k += 1) { go(); if (k % 30 === 0) await wait(1); }
  const pics = []; let next = performance.now(); for (let k = 0; k < 61; k += 1) { const from = now(); go(); pics.push({ from, to: now() }); next += 1000 / 60; const left = next - performance.now(); if (left > 1) await wait(left); else { next = Math.max(next, performance.now()); await wait(0); } }
  fs.writeSync(1, `\nPICS ${JSON.stringify({ pics, mark })}\n`); process.exit(0);
})().catch((x) => { console.log(x.stack); process.exit(1); });
