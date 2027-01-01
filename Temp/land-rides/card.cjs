/* eslint-disable */
// @serial: a stopwatch on a REAL graphics card. The new land (?land=1), main beside this tree, by the page's own camera over the prepared landing: one fall from orbit to the ground, each picture timed, and stills at ten heights side by side.
//   node Temp/land-rides/card.cjs --player Temp/fly-the-land/on.js [--was origin/main] [--pictures 900] --shots Temp/land-rides/card-out      Nothing beside it.
//   ... --cost 3 [--legs fall,15000,3000,700,160,1.7] [--each 240] [--any-card] [--control]     (--control: the old against itself)     WHAT IT COSTS: both trees by turns, so many pairs, a browser of its own for each ride; a fall from 40 km to 40 m and a whole turn at each height. Each picture timed twice: the page's
//   --parts: where the page's own time goes, by the land's own methods (ms a picture, inclusive); --deopts <folder>: what fast code the browser threw away, one log a ride (software card only).
//   --trials was,line,now,ring,rush,held: more than two trees by turns, each against `was` (TRIALS says what each is).
//   --calls: which calls to the card the page waits in.
//   --undrawn: nothing is drawn while it rides, so that a computer without a card goes at a real one's pace: for counting what is asked for and grown, not for timing.
//   own thread, and till the card has done it (one cell read back). --any-card: a software card too, for old against new alone.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const http = require('node:http'), zlib = require('node:zlib'), ts = require('typescript');
const { findChrome } = require('../../scripts/browser.cjs'), chrome = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })().chromium, ROOT = path.join(__dirname, '..', '..');
// (The page server, the view opener and the picture writer are this bench's own copies of those in check-fly-the-land.cjs, fly-the-land/see.cjs and the ladder's png: the job lane follows every local file and one far down starts `tar`.)
const compiled = new Map(), code = (root, name, edits = []) => { const file = path.join(root, 'app/lib', name.replace(/\.js$/, '.ts')); if (!name || !fs.existsSync(file)) return null; const key = file + JSON.stringify(edits); if (!compiled.has(key)) compiled.set(key, ts.transpileModule(edits.reduce((t, [, from, to]) => { if (t.split(from).length !== 2) throw new Error(`not once in ${name}: ${from}`); return t.replace(from, () => to); }, fs.readFileSync(file, 'utf8')), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/((?:from|import)\s*\(?\s*)(['"])(\.[^'"]*)\2/g, (_, a, q, to) => `${a}${q}${to}${fs.existsSync(path.join(path.dirname(file), `${to}.ts`)) ? '' : '/index'}.js${q}`).replace(/(new URL\((['"])[^'"]*)\.ts\2/g, '$1.js$2').replace(/new Worker\((new URL\([^)]*\))\)/g, "new Worker($1, { type: 'module' })")); return compiled.get(key); };
async function serve(trees) {
  const asked = {}; const server = http.createServer((q, a) => {
    const [, tree, ...rest] = q.url.split('?')[0].split('/'), name = rest.join('/'); let body = null, type = 'text/javascript';
    if (tree === '') { body = '<!doctype html><title>fly</title>'; type = 'text/html'; } else if (tree === 'land') { const f = path.join(ROOT, 'public/land', name); body = fs.existsSync(f) ? fs.readFileSync(f) : null; type = 'application/octet-stream'; (asked.land ??= []).push(name); }
    else if (name === 'on.js') body = fs.readFileSync(path.resolve(arg('--player'))); else { (asked[tree] ??= []).push(name); body = code(trees[tree] ?? ROOT, name, TRIALS[tree]?.edits?.filter((e) => e[0] === name.replace(/\.js$/, '.ts'))); }
    a.writeHead(body === null ? 404 : 200, { 'content-type': type }); a.end(body ?? ''); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); return { url: `http://127.0.0.1:${server.address().port}/`, asked, close: () => server.close() };
}
async function open({ w = 640, h = 360, land = 'soft', tree = 'mine', trees = {}, S = null, B = null, uses = false, late = 5, bare = false, hour } = {}) {
  const server = S, browser = B, page = await browser.newPage(), wrong = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') wrong.push(m.text()); }); await page.goto(server.url);
  await page.evaluate(async ([t, w2, h2, l, more]) => { const k = new Worker(`/${t}/on.js`, { type: 'module' }), c = document.createElement('canvas').transferControlToOffscreen(); let id = 0; const want = new Map(); await new Promise((ok, no) => { k.onerror = (e) => no(new Error(e.message)); k.onmessage = (e) => { if (e.data.id === 0) ok(); else { want.get(e.data.id)(e.data); want.delete(e.data.id); } }; k.postMessage({ canvas: c, w: w2, h: h2, land: l, ...more }, [c]); }); window.ask = (m) => new Promise((ok) => { id += 1; want.set(id, ok); k.postMessage({ ...m, id }); }); window.cells = async (what) => { const r = await window.ask({ do: what }); let s = ''; for (let n = 0; n < r.got.px.length; n += 32768) s += String.fromCharCode(...r.got.px.subarray(n, n + 32768)); return btoa(s); }; }, [tree, w, h, land, { uses, late, bare, hour }]);
  const ask = async (what, more = {}) => { const r = await page.evaluate((m) => window.ask(m), { do: what, ...more }); if (r.wrong) throw new Error(r.wrong); return r.got; };
  const raw = async (what) => Buffer.from(await page.evaluate((x) => window.cells(x), what), 'base64'), cells = async (what = 'cells') => { const b = await raw(what), o = Buffer.alloc(w * h * 3); for (let k = 0; k < w * h; k += 1) { o[k * 3] = b[k * 4]; o[k * 3 + 1] = b[k * 4 + 1]; o[k * 3 + 2] = b[k * 4 + 2]; } return o; };
  return { ask, cells, raw, wrong, w, h, server, browser, async close() { await page.close(); if (!B) await browser.close(); if (!S) server.close(); } };
}
function png(file, px, w, h) { const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); const crc = (b) => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; const part = (type, data) => { const len = Buffer.alloc(4), sum = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); }; const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; const rows = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y += 1) Buffer.from(px.buffer, px.byteOffset + y * w * 3, w * 3).copy(rows, y * (w * 3 + 1) + 1); fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', ihdr), part('IDAT', zlib.deflateSync(rows)), part('IEND', Buffer.alloc(0))])); }
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const was = arg('--was', 'origin/main'), pictures = +arg('--pictures', 900), out = path.resolve(arg('--shots', 'Temp/land-rides/card-out')), W = 600, H = 323;
const VIEWS = [['ball', 8.9e6], ['map', 1.8e6], ['coast', 1.6e5], ['country', 15000], ['three', 3000], ['mountains', 700], ['valley', 160], ['seventeen', 17], ['bank', 1.7], ['forty', 40]];
const FALL = `const took = [], waited = []; S.dt = 1 / 60;
for (let i = 0; i < more.n; i += 1) { await DO.at({ up: more.from * Math.pow(more.to / more.from, i / (more.n - 1)) }); S.dt = 1 / 60; const t = performance.now(); step(); took.push(performance.now() - t); await rest(1); waited.push(S.round ? S.round.told.waiting : 0); }
return { took, waiting: waited.filter((x) => x > 0).length };`;
// One change each. `line`: the old one a second time, so that one sees how far the same differs from itself.
const ROUND = 'backdrops/starfieldplus/terrain/round/', TRIALS = {
  was: { old: true }, line: { old: true }, now: {},
  /** The far ring without the rush. */ ring: { edits: [[ROUND + 'choose.ts', 'wider: 0.96 / 0.85', 'wider: 1']] },
  /** The rush without the far ring. */ rush: { edits: [[ROUND + 'squares.ts', 'FAR_TO = 8', 'FAR_TO = 3']] },
  /** Rushing from the start, so that nothing changes over on the way. */ held: { edits: [[ROUND + 'choose.ts', '(RUSH.wider - 1) * this.rush)', '(RUSH.wider - 1))']] },
  /** The mend as it is, but one stands 2 seconds before the turn: is it something left over from standing still? */ rested: { settle: 120 },
  /** The same 2 seconds, and the step is wide before the turn begins: is it the changing over on the way? */ early: { settle: 120, wide: true, edits: [[ROUND + 'choose.ts', '(RUSH.wider - 1) * this.rush)', '(RUSH.wider - 1) * ((globalThis as unknown as { WIDE?: number }).WIDE ?? this.rush))']] },
  /** The mend, widened at once and not bit by bit. */ jump: { edits: [[ROUND + 'choose.ts', 'on: 1.02', 'on: 2']] },
};
const PARTS = { round: ['prepare', 'draw', 'land', 'bake', 'sendCorners'], choice: ['moved', 'choose', 'sight', 'fetch', 'lay', 'find', 'calmed', 'sunGone', 'seen', 'rise'], near: ['prepare', 'draw', 'water'], far: ['prepare'], helpers: ['begin', 'send'] };
const LEG = `if (more.parts && !S.parts) { S.parts = {}; const of = { round: S.round, choice: S.round.choice, near: S.round.near, far: S.round.far, helpers: S.round.helpers }; for (const [o, names] of Object.entries(more.parts)) for (const n of names) { const x = of[o], own = x?.[n]; if (typeof own !== 'function') continue; const p = S.parts[o + '.' + n] = { ms: 0, n: 0, each: [] }; x[n] = function (...a) { const t = performance.now(); try { return own.apply(this, a); } finally { p.ms += performance.now() - t; p.n += 1; } }; } }
for (const p of Object.values(S.parts ?? {})) { p.ms = p.n = 0; p.each = []; }
const count = S.files?.deep?.told ?? {}, many = () => Array.isArray(count.grown) ? count.grown[0] : count.grown ?? 0, ask = S.files?.ask, asked = new Set(), grown = [], fresh = []; if (ask) S.files.ask = function (names) { for (const n of names) asked.add(n); return ask.call(this, names); }; if (more.undrawn) { const P = WebGL2RenderingContext.prototype; for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer']) P[n] = () => {}; } if (more.settle) { if (more.wide) globalThis.WIDE = 1; for (let k = 0; k < more.settle; k += 1) { S.dt = 1 / 60; step(); await rest(10); } delete globalThis.WIDE; }
const H = S.round.helpers, start = { step: +S.round.step.toFixed(2), skins: S.round.skins.size, free: S.round.free.length, drawn: S.round.drawn.length, out: H?.told.out, waiting: H?.squares.size, want: S.files?.deep?.want?.length };
if (more.calls && !S.calls) { S.calls = {}; const P = WebGL2RenderingContext.prototype; for (const n of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value !== 'function' || n === 'constructor') continue; const c = S.calls[n] = { ms: 0, n: 0, each: [] }, own = d.value; P[n] = function (...a) { const t = performance.now(); try { return own.apply(this, a); } finally { c.ms += performance.now() - t; c.n += 1; } }; } }
for (const c of Object.values(S.calls ?? {})) { c.ms = c.n = 0; c.each = []; }
const began = many(); 
const gl = S.round.card.gl, one = new Uint8Array(4), own = [], all = []; let waited = 0, faces = 0, made = 0, corners = 0, steps = 0, things = 0; const c = S.camera, R = 6371000;
for (let i = 0; i < more.n; i += 1) {
  if (more.leg === 'fall') { c.lh = c.lhAim = Math.log((40000 * Math.pow(0.001, i / (more.n - 1))) / R); c.lhVel = 0; } else { const a = 2 * Math.PI / more.n, [g, t] = [c.g, c.t], x = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; for (let k = 0; k < 3; k += 1) c.t[k] = c.tAim[k] = t[k] * Math.cos(a) + x[k] * Math.sin(a); }
  c.gVel.fill(0); c.tVel.fill(0); S.dt = 1 / 60; for (const c of Object.values(S.calls ?? {})) c.ms = 0; const t0 = performance.now(); step(); const t1 = performance.now(); for (const c of Object.values(S.calls ?? {})) c.each.push(c.ms); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const t2 = performance.now(); own.push(t1 - t0); grown.push(many() - began); fresh.push(asked.size); for (const p of Object.values(S.parts ?? {})) { p.each.push(p.ms); p.ms = 0; } all.push(t2 - t0); if (S.round.told.waiting > 0) waited += 1; faces += S.round.told.faces; made += S.round.told.made; corners += S.round.told.corners; steps += S.round.told.step; things += S.round.near ? S.round.near.told.faces ?? 0 : 0; await rest(Math.max(0, 16 - (t2 - t0)));
}
if (ask) S.files.ask = ask;
return { own, all, grown, fresh, start, calls: Object.fromEntries(Object.entries(S.calls ?? {}).filter(([, c]) => c.n > 0).map(([k, c]) => [k, c.each])), deep: [...asked].reduce((o, n) => { const l = Number.parseInt(n, 10); o[l] = (o[l] ?? 0) + 1; return o; }, {}), waited, faces: faces / more.n, made, corners, step: steps / more.n, things: things / more.n, parts: Object.fromEntries(Object.entries(S.parts ?? {}).map(([k, p]) => [k, { each: p.each, n: p.n / more.n }])) };`;
/** The pictures of a ride: its slowest twentieth, by the page's own time. */
const slowest = (v) => v.own.map((ms, i) => [ms, i]).sort((a, b) => b[0] - a[0]).slice(0, Math.ceil(v.own.length / 20)).map((x) => x[1]), mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), trees = () => arg('--trials', 'was,now').split(',');
async function cost(S, pairs) {
  const names = trees(); const legs = arg('--legs', 'fall,15000,3000,700,160,1.7').split(','), each = +arg('--each', 240), any = process.argv.includes('--any-card'), got = {}, sorted = (a) => [...a].sort((x, y) => x - y), at = (a, q) => { const s = sorted(a); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
  for (let p = 0; p < pairs; p += 1) for (const tree of ((t) => (p % 2 ? t.reverse() : t))(names.map((_, i) => names[(i + (p >> 1) * 2) % names.length]))) {
    const logs = arg('--deopts', ''), B = await chrome.launch({ executablePath: findChrome(), args: any ? [...(logs ? [(fs.mkdirSync(path.resolve(logs), { recursive: true }), '--no-sandbox'), `--js-flags=--log-deopt --logfile=${path.join(path.resolve(logs), `${tree}-${p + 1}-%p.log`)}`] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
    try {
      const page = await B.newPage(); await page.goto('about:blank'); const card = await page.evaluate(() => { const g = new OffscreenCanvas(4, 4).getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; }); await page.close();
      if (p === 0 && tree === names[0]) console.log(`the card: ${card}`); if (!any && /swiftshader|basic render|none/i.test(card)) throw new Error('this is no real card: nothing here is worth timing');
      const T = await open({ w: W, h: H, tree, S, B, hour: 20000, land: any ? 'soft' : 'card' }), q = await T.ask('ready', { things: true, most: 200000 }); if (!q.land) throw new Error(`${tree}: no land: ${q.words.at(-1)}`);
      for (const leg of legs) { await T.ask('at', { up: leg === 'fall' ? 40000 : +leg }); await T.ask('whole', { most: 200 }); const v = await T.ask('run', { code: LEG, with: { n: each, leg, parts: process.argv.includes('--parts') ? PARTS : null, undrawn: process.argv.includes('--undrawn'), calls: process.argv.includes('--calls'), settle: TRIALS[tree]?.settle, wide: TRIALS[tree]?.wide } }); ((got[leg] ??= {})[tree] ??= []).push(v); console.log(`pair ${p + 1} ${tree} ${leg}: till the card has done it ${at(v.all, 0.5).toFixed(1)} / one in twenty ${at(v.all, 0.95).toFixed(1)} ms; the page alone ${at(v.own, 0.5).toFixed(1)} / ${at(v.own, 0.95).toFixed(1)}; faces ${Math.round(v.faces / 1000)}k; pictures that wait for land ${v.waited}; made ${v.made} skins, ${v.corners} corners; step ${v.step.toFixed(2)}; things ${Math.round(v.things / 1000)}k; asked of the land's store ${v.fresh.at(-1)} squares (by level ${JSON.stringify(v.deep)}), by quarters ${[1, 2, 3, 4].map((q) => v.fresh[Math.floor((each * q) / 4) - 1]).join(' ')}; at the start ${JSON.stringify(v.start)}`); }
      await T.close();
    } finally { await B.close(); }
  }
  for (const [leg, g] of Object.entries(got)) for (const tree of names.filter((n) => n !== names[0])) { const old = names[0], say = (k, q) => { const d = g[tree].map((v, i) => at(v[k], q) - at(g[old][i][k], q)), m = (s) => at(g[s].map((v) => at(v[k], q)), 0.5); return `${m(old).toFixed(1)} -> ${m(tree).toFixed(1)} (pairs ${d.map((x) => `${x < 0 ? '' : '+'}${x.toFixed(1)}`).join(', ')})`; }; console.log(`COST ${leg}${names.length > 2 ? ` ${tree}` : ''}: middle ${say('all', 0.5)}; one in twenty ${say('all', 0.95)}; the page alone ${say('own', 0.5)}, ${say('own', 0.95)}`); }
  // By quarters of the ride: is it slow all the way, or only at first?
  for (const [leg, g] of Object.entries(got)) for (const tree of names) console.log(`QUARTERS ${leg} ${tree.padEnd(5)} the page alone, middle: ${[0, 1, 2, 3].map((q) => at(g[tree].map((v) => at(v.own.slice(Math.floor((v.own.length * q) / 4), Math.floor((v.own.length * (q + 1)) / 4)), 0.5)), 0.5).toFixed(1)).join('  ')}`);
  if (process.argv.includes('--calls')) for (const [leg, g] of Object.entries(got)) { const sum = (n, k) => mean(g[n].map((v) => mean(v.calls[k] ?? [0]))), keys = [...new Set(names.flatMap((n) => Object.keys(g[n][0].calls)))].sort((a, b) => Math.max(...names.map((n) => sum(n, b))) - Math.max(...names.map((n) => sum(n, a)))).slice(0, 12); console.log(`CALLS ${leg}, ms a picture waited in them: ${names.join(', ')}`); for (const k of keys) console.log(`CALL ${k.padEnd(26)} ${names.map((n) => sum(n, k).toFixed(2).padStart(6)).join(' ')}`); }
  if (process.argv.includes('--parts')) for (const [leg, g] of Object.entries(got)) { console.log(`PARTS ${leg}, ms a picture (inclusive), all pictures | the slowest twentieth: ${names.join(', ')}`); const keys = Object.keys(g[names[0]][0].parts), row = (name, of) => { const a = names.map((n) => mean(g[n].map((v) => mean(of(v))))), b = names.map((n) => mean(g[n].map((v) => mean(slowest(v).map((i) => of(v)[i]))))); if (Math.max(...a, ...b) > 0.05) console.log(`PART ${name.padEnd(18)} ${a.map((x) => x.toFixed(2).padStart(6)).join(' ')} | ${b.map((x) => x.toFixed(2).padStart(6)).join(' ')}`); }; row('the whole page', (v) => v.own); for (const k of keys) row(k, (v) => v.parts[k]?.each ?? [0]); row('outside the land', (v) => v.own.map((ms, i) => ms - (v.parts['round.prepare']?.each[i] ?? 0) - (v.parts['round.draw']?.each[i] ?? 0))); }
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  // (The other tree's own files, by git alone.)
  const old = fs.mkdtempSync(path.join(os.tmpdir(), 'land-card-was-')), git = (a, input) => execFileSync('git', ['-C', ROOT, ...a], { input, maxBuffer: 1 << 30 });
  const names = git(['ls-tree', '-r', '--name-only', was, '--', 'app', 'public/land']).toString().split('\n').filter(Boolean), all = git(['cat-file', '--batch'], names.map((n) => `${was}:${n}\n`).join(''));
  for (let o = 0, i = 0; i < names.length; i += 1) { const end = all.indexOf(10, o), bytes = Number(all.subarray(o, end).toString().split(' ')[2]), to = path.join(old, names[i]); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, all.subarray(end + 1, end + 1 + bytes)); o = end + 2 + bytes; }
  for (const n of trees()) if (!TRIALS[n]) throw new Error(`no such trial: ${n}`); const S = await serve(Object.fromEntries(trees().map((n) => [n, n === 'now' && process.argv.includes('--control') ? old : TRIALS[n].old ? old : ROOT]))), got = {};
  if (+arg('--cost', 0) > 0) { try { await cost(S, +arg('--cost', 0)); } finally { S.close(); fs.rmSync(old, { recursive: true, force: true }); } process.exit(0); }
  try {
    for (const tree of ['was', 'now']) {
      const B = await chrome.launch({ executablePath: findChrome(), args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
      const page = await B.newPage(); await page.goto('about:blank');
      const card = await page.evaluate(() => { const g = new OffscreenCanvas(4, 4).getContext('webgl2'); if (!g) return 'none'; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unnamed'; });
      await page.close();
      console.log(`${tree}: the card is ${card}`);
      if (/swiftshader|basic render|none/i.test(card)) throw new Error('this is no real card: nothing here is worth timing');
      const T = await open({ w: W, h: H, tree, S, B, hour: 20000, land: 'card' }), r = await T.ask('ready', { things: true, most: 200000 });
      if (!r.land) throw new Error(`${tree}: no land: ${r.words.at(-1)}`);
      await T.ask('at', { up: 8.9e6 }); await T.ask('whole', { most: 300 });
      const fall = await T.ask('run', { code: FALL, with: { n: pictures, from: 8.9e6, to: 40 } });
      const t = [...fall.took].sort((a, b) => a - b), at = (q) => t[Math.min(t.length - 1, Math.floor(t.length * q))];
      console.log(`${tree}: FALL ${pictures} pictures: middle ${at(0.5).toFixed(1)} ms, one in twenty ${at(0.95).toFixed(1)}, the most ${at(1).toFixed(0)}, over 35 ms ${t.filter((x) => x > 35).length}, over 100 ms ${t.filter((x) => x > 100).length}; pictures with land still waited for ${fall.waiting}`);
      for (const [name, up] of VIEWS) { await T.ask('at', { up }); const w = await T.ask('whole', { most: 300 }); await T.ask('steps', { n: up < 400 ? 90 : 12, hold: 0.1 }); const s = await T.ask('say'); if (!s.land) throw new Error(`${tree} ${name}: the land is gone`); (got[name] ??= {})[tree] = await T.cells(); console.log(`${tree}: ${name}, faces ${s.faces}, waiting ${s.waiting}${w.failed ? `, FAILED ${w.failed}` : ''}`); }
      if (T.wrong.length) console.log(`${tree}: the page said: ${T.wrong.slice(0, 3).join(' | ').slice(0, 600)}`);
      await T.close(); await B.close();
    }
    // Side by side: main left, this tree right.
    for (const [name, both] of Object.entries(got)) { const gap = 6, wide = W * 2 + gap, px = Buffer.alloc(wide * H * 3, 255); for (let y = 0; y < H; y += 1) { both.was.copy(px, y * wide * 3, y * W * 3, (y + 1) * W * 3); both.now.copy(px, (y * wide + W + gap) * 3, y * W * 3, (y + 1) * W * 3); } png(path.join(out, `${name}.png`), px, wide, H); }
    console.log(`stills: ${out} (left main, right this tree)`);
  } finally { S.close(); fs.rmSync(old, { recursive: true, force: true }); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
