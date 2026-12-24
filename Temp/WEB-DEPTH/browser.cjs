/*
 * THE HELPER IN A REAL BROWSER: how long, how much memory, whether the page's pictures wait meanwhile, and a fingerprint of every number it hands (the same for everybody?).
 *   --in webkitgtk: Safari's engine as Ubuntu has it (apt install webkit2gtk-driver xvfb), driven by its own WebKitWebDriver;  --in spidermonkey: Firefox's engine without its browser (apt install gjs): the numbers and the painted picture alone.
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
  const T = window.get('cyclical/web-thread.ts'), gaps = []; T.registerWebThread(() => new Worker('/worker.js')); let heard = null; const helper = T.startWebHelper((reply) => heard(reply)); let last = performance.now(), on = true; const tick = () => { const now = performance.now(); gaps.push(now - last); last = now; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const ask = (minute) => new Promise((ok, no) => { heard = (reply) => (reply.type === 'failed' ? no(new Error(reply.message)) : ok(reply.moment)); helper.ask({ u: 0, n, spread: 0.5, minute }); });
  await new Promise((ok) => setTimeout(ok, 500)); on = false; await new Promise((ok) => setTimeout(ok, 50)); const idle = gaps.splice(0).slice(2), out = [];
  for (const m of minutes) { on = true; last = performance.now(); requestAnimationFrame(tick); const got = await ask(m, 1), marks = []; await new Promise((ok) => setTimeout(ok, 60)); on = false; for (const g of got.grains) for (const k of ['at', 'much', 'warm', 'fold', 'box', 'first', 'dense', 'seen', 'held']) { const a = new Uint8Array(g[k].buffer); let h = 2166136261; for (let i = 0; i < a.length; i += 1) h = Math.imul(h ^ a[i], 16777619); marks.push(h >>> 0); } out.push({ minute: m, ms: got.ms.map(Math.round), mark: marks.reduce((a, b) => Math.imul(a ^ b, 16777619) >>> 0, 7).toString(16), centre: got.centre.place.join(' '), got }); }
  on = false; const own = gaps.sort((a, b) => b - a).slice(0, 3).map((v) => +v.toFixed(1));
  // And pictures, on this page's own thread, at the three places.
  const { got } = out[0], P = window.get('cyclical/web-paint.ts'), E = window.get('cyclical/web-eye.ts'), C = window.get('cyclical/web-cast.ts').newCaster(), shown = got.grains.map((grains, level) => ({ grains, level, falling: P.fallingOf(grains, got.centre.place, 1.3), late: false })); C.hold(shown);
  const px = new Uint32Array(384 * 216), times = {}, palette = { 'royal-blue': 0xffe16941 | 0, orchid: 0xffd670da | 0, daffodil: 0xff31ffff | 0 }; const block = [0.5, 0.25, 0].map((v, q) => v + 2 * Math.round((got.centre.place[q] - v) / 2)); let hash = 0;
  for (const [name, size, to] of [['shape', E.SIZES.far, got.centre.place], ['fill', 1.15, block], ['room', 0.6, block]]) { const t = []; for (let i = 0; i < 150; i += 1) { const s0 = { at: [0, 0, 0], turn: 0.3 + i * 0.01, tip: 0.2, size }, a = E.eyeOf(s0).ahead, s = { ...s0, at: to.map((v, q) => v - a[q] * size) }, from = performance.now(); C.paint(px, 384, 216, 0, E.eyeOf(s), E.lookOf(s), got.scale, palette, 0xff050703, 27); t.push(performance.now() - from); } for (const v of px) hash = Math.imul(hash ^ v, 16777619); t.splice(0, 30); t.sort((a, b) => a - b); times[name] = `${t[60].toFixed(1)} / ${t[114].toFixed(1)}`; }
  for (const o of out) delete o.got; return { kernel: C.kernel, out, pictures: { idle: Math.max(...idle).toFixed(1), whileMade: own, seen: gaps.length }, times, painted: (hash >>> 0).toString(16) };
};
/** Safari's engine by its own driver: just what is asked of a browser below. */
async function gtk() {
  const { spawn } = require('node:child_process'), show = spawn('Xvfb', [':97', '-screen', '0', '1280x800x24'], { stdio: 'ignore' }), drive = spawn('WebKitWebDriver', ['--port=4597'], { stdio: 'ignore', env: { ...process.env, DISPLAY: ':97' } }), ask = async (method, at, body) => { const r = await fetch(`http://127.0.0.1:4597${at}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }), v = (await r.json()).value; if (v?.error) throw new Error(v.message || v.error); return v; }; await new Promise((ok) => setTimeout(ok, 1500));
  const its = await ask('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } }), s = `/session/${its.sessionId}`; await ask('POST', `${s}/timeouts`, { script: 600000 });
  return { version: () => its.capabilities.browserVersion, newPage: async () => ({ on() {}, goto: (url) => ask('POST', `${s}/url`, { url }), evaluate: async (f, arg) => { const got = await ask('POST', `${s}/execute/async`, { script: `const done = arguments[1]; (${f})(arguments[0]).then((v) => done(JSON.stringify(v)), (e) => done(JSON.stringify({ error: String(e) })));`, args: [arg] }), v = JSON.parse(got); if (v.error) throw new Error(v.error); return v; } }), close: async () => { await ask('DELETE', s).catch(() => {}); drive.kill(); show.kill(); } };
}
/** Firefox's engine alone, in gjs. */
function monkey() {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'web-monkey-')), f = path.join(dir, 'all.js'), minutes = opt('minutes', '27,27.25').split(',').map(Number);
  fs.writeFileSync(f, `globalThis.performance = { now: () => imports.gi.GLib.get_monotonic_time() / 1000 }; globalThis.self = globalThis; globalThis.window = globalThis; globalThis.atob = (s) => { const b = imports.gi.GLib.base64_decode(s); let o = ''; for (let i = 0; i < b.length; i += 1) o += String.fromCharCode(b[i]); return o; };
${page}
const handle = __get('cyclical/web-thread.ts').makeWebHelper(true), minutes = ${JSON.stringify(minutes)};
  const answers = minutes.map((minute, id) => { const { reply } = handle({ id, u: 0, n: ${Number(opt('n', 456))}, spread: 0.5, minute }); if (reply.type === 'failed') throw new Error(reply.message); return reply.moment; });
  globalThis.Worker = class { terminate() {} postMessage(m) { Promise.resolve().then(() => this.onmessage?.({ data: m.once ? { type: 'made', id: m.id, made: { ripples: { at: [] }, centre: null, ms: 0 } } : { type: 'moment', id: m.id, moment: answers[minutes.indexOf(m.minute)] } })); } }; globalThis.requestAnimationFrame = () => 0; globalThis.setTimeout = (f2) => void Promise.resolve().then(f2);
  (${run})({ minutes, n: ${Number(opt('n', 456))} }).then((v) => print('GOT' + JSON.stringify(v)), (e) => print('FAILED ' + e + e.stack)); imports.mainloop.idle_add(() => { imports.mainloop.quit(); return false; }); imports.mainloop.run();`);
  const said = require('node:child_process').spawnSync('gjs', [f], { encoding: 'utf8', maxBuffer: 1e8 }), at = said.stdout.indexOf('GOT'); fs.rmSync(dir, { recursive: true }); if (at < 0) throw new Error((said.stdout + said.stderr).slice(0, 1500)); return JSON.parse(said.stdout.slice(at + 3));
}
setTimeout(() => { console.log('OUT OF TIME'); process.exit(2); }, Number(opt('limit', 110)) * 1000).unref();
(async () => {
  const server = http.createServer((q, r) => { const js = q.url === '/worker.js' ? worker : q.url === '/page.js' ? page : null; r.setHeader('content-type', js === null ? 'text/html' : 'text/javascript'); r.end(js ?? '<!doctype html><body><script src="/page.js"></script>'); }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const marks = new Set(); let bad = false;
  for (const name of opt('in', 'chromium').split(',')) {
    if (name === 'spidermonkey') { const got = monkey(); console.log(`spidermonkey (gjs) on ${process.platform}`); for (const o of got.out) console.log(`  ${o.minute}: once a cycle ${o.ms[0]} ms, gathering ${o.ms[1]} ms, grains ${o.ms[2]} ms, MARK ${o.mark}, centre ${o.centre}`); console.log(`  kernel ${got.kernel}, ${JSON.stringify(got.times)} ms; PAINTED ${got.painted}`); marks.add(got.out.map((o) => o.mark).join() + got.painted); continue; }
    const browser = name === 'webkitgtk' ? await gtk() : await PLAY[name].launch(name === 'chromium' ? { args: ['--enable-precise-memory-info'] } : {}), tab = await browser.newPage(); tab.on('pageerror', (e) => console.log('  page:', e.message)); await tab.goto(`http://localhost:${server.address().port}/`);
    // The whole browser's memory, from the machine (Linux): the most it came to over what it had.
    let most = 0; const line = [], begun = Date.now(); const sum = () => { try { const all = execSync('ps -eo pid,ppid,rss,args --no-headers', { encoding: 'utf8' }).split('\n').map((l) => l.trim().split(/\s+/)); return all.filter((l) => /renderer|firefox|WebKitWebProcess|MiniBrowser|content/i.test(l.slice(3).join(' '))).reduce((s, l) => s + Number(l[2]), 0) / 1024; } catch { return 0; } }, before = sum(), timer = setInterval(() => { const now = sum(); line.push([Date.now() - begun, now]); most = Math.max(most, now); }, 250);
    const got = await tab.evaluate(run, { minutes: opt('minutes', '27,27.25').split(',').map(Number), n: Number(opt('n', 456)) }); clearInterval(timer);
    console.log(`${name} ${browser.version()} on ${process.platform}: memory ${before.toFixed(0)} MB before, at most ${most.toFixed(0)} MB, ${sum().toFixed(0)} MB after`);
    { const [a, b, c] = got.out[0].ms, from = 550, at = (p, q) => { const v = line.filter(([t]) => t >= from + p && t < from + q).map(([, m]) => m - before); return v.length ? `${Math.max(...v).toFixed(0)}` : '?'; }; console.log(`  over what it had before, at most: ripples and centre ${at(0, a)} MB, the first cloth ${at(a, a + b)}, its grains ${at(a + b, a + b + c)}, after that ${at(a + b + c, 1e9)}`); }
    for (const o of got.out) { console.log(`  ${o.minute}: once a cycle ${o.ms[0]} ms, gathering ${o.ms[1]} ms, grains ${o.ms[2]} ms, MARK ${o.mark}, centre ${o.centre}`); }
    console.log(`  the page's pictures meanwhile (${got.pictures.seen}): longest gaps ${got.pictures.whileMade.join(', ')} ms (idle ${got.pictures.idle}); a picture (kernel ${got.kernel}) ${JSON.stringify(got.times)} ms, middle / one in twenty; PAINTED ${got.painted}`); marks.add(got.out.map((o) => o.mark).join() + got.painted); await browser.close();
  }
  server.close(); if (marks.size > 1) { console.log('NOT THE SAME in all'); process.exitCode = 1; } else console.log('the same in all of them'); void bad;
})();
