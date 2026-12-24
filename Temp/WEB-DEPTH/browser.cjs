/*
 * THE HELPER IN A REAL BROWSER: how long, how much memory, whether the page's pictures wait meanwhile, and a fingerprint of every number it hands (the same for everybody?).
 *   node Temp/WEB-DEPTH/browser.cjs [--in chromium,firefox,webkit] [--minutes 27,27.25] [--n 456] [--own 0: the browser's own sines]
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), http = require('node:http'), { execSync } = require('node:child_process');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const ts = require('typescript'), ROOT = path.join(__dirname, '../../app/lib/backdrops');
/** The files a file needs, as one script: each compiled as the site's builder leaves it (`**` untouched). */
function bundle(entry, tail) {
  const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/'), got = new Map(), take = (file) => { if (got.has(file)) return; got.set(file, ''); let js = ts.transpileModule(/block-fields\.ts$/.test(file) && opt('power', '') === '' ? require('../../scripts/web-kernel/same-power.cjs')(fs.readFileSync(file, 'utf8')) : fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText; js = js.replace(/require\("(\.[^"]+)"\)/g, (_, s) => { const f = [`${path.resolve(path.dirname(file), s)}.ts`, path.resolve(path.dirname(file), s, 'index.ts')].find((q) => fs.existsSync(q)); take(f); return `__get(${JSON.stringify(rel(f))})`; }); got.set(file, js); };
  take(entry); return `globalThis.process??={env:{}};const __had={},__files={${[...got].map(([f, js]) => `${JSON.stringify(rel(f))}:function(exports,module){${js}\n}`).join(',\n')}};function __get(k){if(!__had[k]){const m={exports:{}};__had[k]=m;__files[k](m.exports,m);}return __had[k].exports;}\n${tail(rel(entry))}`;
}
let PLAY; try { PLAY = require('playwright'); } catch { PLAY = require('playwright-core'); }
const own = opt('own', '1') === '1';
const worker = bundle(path.join(ROOT, 'cyclical/web-thread.ts'), (k) => `const T=__get(${JSON.stringify(k)}),handle=T.makeWebHelper(${own});self.onmessage=(e)=>{const {reply,transfer}=handle(e.data);self.postMessage(reply,transfer);};`);
const page = bundle(path.join(ROOT, 'cyclical/web-journey.ts'), () => `window.get=__get;`);
const run = async ({ minutes, n }) => {
  const w = new Worker('/worker.js'), gaps = []; let last = performance.now(), on = true; const tick = () => { const now = performance.now(); gaps.push(now - last); last = now; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const ask = (minute, id) => new Promise((ok, no) => { w.onerror = (e) => no(new Error(e.message)); w.onmessage = (e) => (e.data.type === 'failed' ? no(new Error(e.data.message)) : ok(e.data.moment)); w.postMessage({ id, u: 0, n, spread: 0.5, minute }); });
  await new Promise((ok) => setTimeout(ok, 500)); on = false; await new Promise((ok) => setTimeout(ok, 50)); const idle = gaps.splice(0).slice(2), out = [];
  for (const m of minutes) { on = true; last = performance.now(); requestAnimationFrame(tick); const got = await ask(m, 1), marks = []; await new Promise((ok) => setTimeout(ok, 60)); on = false; for (const g of got.grains) for (const k of ['at', 'much', 'warm', 'box', 'first', 'dense', 'held']) { const a = new Uint8Array(g[k].buffer); let h = 2166136261; for (let i = 0; i < a.length; i += 1) h = Math.imul(h ^ a[i], 16777619); marks.push(h >>> 0); } out.push({ minute: m, ms: got.ms.map(Math.round), mark: marks.reduce((a, b) => Math.imul(a ^ b, 16777619) >>> 0, 7).toString(16), centre: got.centre.place.join(' '), got }); }
  on = false; const own = gaps.sort((a, b) => b - a).slice(0, 3).map((v) => +v.toFixed(1));
  // And pictures, on this page's own thread, at the three places.
  const { got } = out[0], P = window.get('cyclical/web-paint.ts'), E = window.get('cyclical/web-eye.ts'), C = window.get('cyclical/web-cast.ts').newCaster(), shown = got.grains.map((grains, level) => ({ grains, level, falling: P.fallingOf(grains, got.centre.place, 1.3), late: false })); C.hold(shown);
  const px = new Uint32Array(384 * 216), times = {}, palette = { 'royal-blue': 0xffe16941 | 0, orchid: 0xffd670da | 0, daffodil: 0xff31ffff | 0 }; const block = [0.5, 0.25, 0].map((v, q) => v + 4 * Math.round((got.centre.place[q] - v) / 4)); let hash = 0;
  for (const [name, size, to] of [['shape', 7, got.centre.place], ['fill', 2.2, block], ['room', 0.62, block]]) { const t = []; for (let i = 0; i < 150; i += 1) { const s0 = { at: [0, 0, 0], turn: 0.3 + i * 0.01, tip: 0.2, size }, a = E.eyeOf(s0).ahead, s = { ...s0, at: to.map((v, q) => v - a[q] * size) }, from = performance.now(); C.paint(px, 384, 216, 0, E.eyeOf(s), E.lookOf(s), got.scale, palette, 0xff050703, 27); t.push(performance.now() - from); } for (const v of px) hash = Math.imul(hash ^ v, 16777619); t.splice(0, 30); t.sort((a, b) => a - b); times[name] = `${t[60].toFixed(1)} / ${t[114].toFixed(1)}`; }
  for (const o of out) delete o.got; return { kernel: C.kernel, out, pictures: { idle: Math.max(...idle).toFixed(1), whileMade: own, seen: gaps.length }, times, painted: (hash >>> 0).toString(16) };
};
setTimeout(() => { console.log('OUT OF TIME'); process.exit(2); }, Number(opt('limit', 110)) * 1000).unref();
(async () => {
  const server = http.createServer((q, r) => { const js = q.url === '/worker.js' ? worker : q.url === '/page.js' ? page : null; r.setHeader('content-type', js === null ? 'text/html' : 'text/javascript'); r.end(js ?? '<!doctype html><body><script src="/page.js"></script>'); }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const marks = new Set(); let bad = false;
  for (const name of opt('in', 'chromium').split(',')) {
    const browser = await PLAY[name].launch(name === 'chromium' ? { args: ['--enable-precise-memory-info'] } : {}), tab = await browser.newPage(); tab.on('pageerror', (e) => console.log('  page:', e.message)); await tab.goto(`http://localhost:${server.address().port}/`);
    // The whole browser's memory, from the machine (Linux): the most it came to over what it had.
    let most = 0; const sum = () => { try { const all = execSync('ps -eo pid,ppid,rss,args --no-headers', { encoding: 'utf8' }).split('\n').map((l) => l.trim().split(/\s+/)); return all.filter((l) => /renderer|firefox|WebKitWebProcess|MiniBrowser|content/i.test(l.slice(3).join(' '))).reduce((s, l) => s + Number(l[2]), 0) / 1024; } catch { return 0; } }, before = sum(), timer = setInterval(() => { most = Math.max(most, sum()); }, 250);
    const got = await tab.evaluate(run, { minutes: opt('minutes', '27,27.25').split(',').map(Number), n: Number(opt('n', 456)) }); clearInterval(timer);
    console.log(`${name} ${browser.version()} on ${process.platform}: memory ${before.toFixed(0)} MB before, at most ${most.toFixed(0)} MB, ${sum().toFixed(0)} MB after`);
    for (const o of got.out) { console.log(`  ${o.minute}: once a cycle ${o.ms[0]} ms, gathering ${o.ms[1]} ms, grains ${o.ms[2]} ms, MARK ${o.mark}, centre ${o.centre}`); }
    console.log(`  the page's pictures meanwhile (${got.pictures.seen}): longest gaps ${got.pictures.whileMade.join(', ')} ms (idle ${got.pictures.idle}); a picture (kernel ${got.kernel}) ${JSON.stringify(got.times)} ms, middle / one in twenty; PAINTED ${got.painted}`); marks.add(got.out.map((o) => o.mark).join() + got.painted); await browser.close();
  }
  server.close(); if (marks.size > 1) { console.log('NOT THE SAME in all'); process.exitCode = 1; } else console.log('the same in all of them'); void bad;
})();
