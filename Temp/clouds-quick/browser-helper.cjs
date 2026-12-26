/* eslint-disable */
/*
 * THE HELPER IN A REAL BROWSER (Chromium), from one tree: its own code on a worker, as the page has it. How long its first looks take from a cold start, whether the page's own pictures wait meanwhile, and what page and helper hold in memory at rest, after one cloud and after ten (Chrome's own count, every thread).
 *   node Temp/clouds-quick/browser-helper.cjs one=<main|new> tree=<folder> [today=1] [clouds=10]
 */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), tree = path.resolve(opt.tree ?? path.join(__dirname, '..', '..')), ts = require('typescript'), { chromium } = require('playwright');
const LIB = path.join(tree, 'app', 'lib', 'backdrops'), files = new Map();
const add = (file) => { if (files.has(file)) return; files.set(file, ''); const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/require\("(\.[^"]+)"\)/g, (_, spec) => { const base = path.resolve(path.dirname(file), spec), to = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f)); if (to === undefined) throw new Error(`${spec} from ${file}`); add(to); return `__need(${JSON.stringify(path.relative(LIB, to))})`; }); files.set(file, js); };
const helper = path.join(LIB, 'starfieldplus/nebula/helper.ts'); add(helper); add(path.join(LIB, 'seeing/layers.ts')); add(path.join(LIB, 'engine.ts')); add(path.join(LIB, 'starfieldplus/nebula/kept.ts'));
const bundle = `const __all = {}, __made = {}; const __need = (n) => { if (__made[n]) return __made[n].exports; const m = (__made[n] = { exports: {} }); __all[n](m, m.exports, __need); return m.exports; };\n${[...files].map(([f, js]) => `__all[${JSON.stringify(path.relative(LIB, f))}] = function (module, exports, __need) {${js}\n};`).join('\n')}`;
const worker = `${bundle}
const __s = performance.now(); ${opt.today === '1' ? "__need('starfieldplus/nebula/looking.ts').LOOKS.today = true;" : ''}
const H = __need('starfieldplus/nebula/helper.ts').makeHelper((m, t) => postMessage({ ...m, sent: performance.timeOrigin + performance.now() }, t), () => performance.now()); let going = false;
const goOn = () => { going = H.more(); if (!going) return; H.goOn(); setTimeout(goOn, 8); };
onmessage = (e) => { if (e.data.own) { postMessage({ type: 'ready', own: ${opt.today === '1' ? "__need('starfieldplus/nebula/looking.ts').held() / 1e6" : '0'} }); return; } if (e.data.ready) { const a = performance.now(), M = __need('starfieldplus/nebula/march.ts'); for (const _ of M.grainBySlices()); const b = performance.now(); ${opt.today === '1' ? "const ok = __need('starfieldplus/nebula/looking.ts').readyLooking();" : 'const ok = null;'} postMessage({ type: 'ready', folds: b - a, kernel: performance.now() - b, ok }); return; } H.take(e.data); if (!going) goOn(); };`;
const page = `${bundle}\nwindow.__need = __need;`;
const dyes = require(path.join(tree, 'Temp/NEBULAE/png.cjs')).dyes();
(async () => {
  const server = http.createServer((q, r) => { r.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); r.setHeader('Cross-Origin-Embedder-Policy', 'require-corp'); r.setHeader('Content-Type', q.url.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(q.url === '/w.js' ? worker : q.url === '/p.js' ? page : '<!doctype html><canvas id=c width=600 height=323></canvas><script src=/p.js></script>'); }).listen(0), port = server.address().port;
  const browser = await chromium.launch({ channel: 'chromium', args: ['--site-per-process', '--enable-blink-features=ForceEagerMeasureMemory'] }), tab = await browser.newPage(); tab.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300)));
  await tab.goto(`http://localhost:${port}/`);
  const D = require(path.join(tree, 'Temp/NEBULAE/png.cjs')).dyes(), names = await tab.evaluate(() => __need('engine.ts').DYES), rgb = Object.fromEntries(names.map((n) => [n, D(n).map((q) => Math.round(q * 255))]));
  const told = await tab.evaluate(async ({ rgb, many }) => {
    const E = __need('engine.ts'), K = __need('starfieldplus/nebula/kept.ts'), palette = Object.fromEntries(Object.entries(rgb).map(([n, c]) => [n, E.pixel(...c)])), inks = { eye: __need('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 }, out = { looks: [], memory: {} };
    // The page draws all the while: a picture whenever the browser asks for one, and how long each waited.
    const waits = []; let last = performance.now(), runs = true; const tick = (t) => { waits.push([t, t - last]); last = t; if (runs) requestAnimationFrame(tick); }; requestAnimationFrame(tick); await new Promise((r) => setTimeout(r, 700)); waits.length = 0;
    // (What the kernel holds is asked for first: Chrome's count clears up as it counts.)
    const count = async (when) => { const own = await new Promise((r) => { hear.set('ready', (d) => r(d.own)); w.postMessage({ own: true }); }); const m = await performance.measureUserAgentSpecificMemory(); const of = (f) => m.breakdown.filter(f).reduce((s, b) => s + b.bytes, 0) / 1e6; out.memory[when] = { own, all: m.bytes / 1e6 + own, helper: of((b) => b.attribution.some((a) => a.scope.includes('Worker'))), page: of((b) => b.attribution.some((a) => a.scope === 'Window')) }; };
    const w = new Worker('/w.js'), hear = new Map(); let id = 0; w.onmessage = ({ data }) => { hear.get(data.type === 'ready' ? 'ready' : data.id)?.(data); }; w.onerror = (e) => { throw new Error(e.message); };
    const ask = (m) => new Promise((r) => { const n = (id += 1), from = performance.now(); hear.set(n, (d) => { if (d.type === 'busy') return; r({ took: performance.now() - from, tiles: d.tiles?.length }); }); w.postMessage({ ...m, id: n }); });
    const from = performance.now(); out.ready = await new Promise((r) => { hear.set('ready', r); w.postMessage({ ready: true }); }); out.ready.all = performance.now() - from;
    await count('ready, no cloud yet');
    const making = (n) => ({ kind: n % 3 === 2 ? 'dark' : 'birth', seed: 2360775729 + n * 7919, along: 0, long: 2.8, thick: 0.754, dusty: 0.375, lamps: [{ x: 0.185, y: 0.0383, z: -0.0497, heat: 1, power: 1.94 }], sky: [-0.0263, 0.0147, 0.2339, 8322, 0.92] });
    const part = (n, off, side = 96) => ({ block: { name: `c${n}`, side, making: making(n) }, age: n % 3 === 2 ? 0 : 0.4, on: [true], x: 0.79 * off, y: 0.21 * off, z: 0.58 * off });
    const looks = async (n) => { await ask({ type: 'make', block: part(n, 1).block }); const row = [n]; for (const [name, off, frames, long] of [['outside, 77 dots', 2.2, () => [K.outside(0.79 * 2.2, 0.21 * 2.2, 0.58 * 2.2, 77)], 1], ['outside, 240 dots', 1.7, () => [K.outside(0.79 * 1.7, 0.21 * 1.7, 0.58 * 1.7, 240)], 1], ['the sky, 54 tiles of 60', 0.3, () => K.within(() => 60), 1]]) row.push([name, (await ask({ type: 'look', parts: [part(n, off)], frames: frames(), inks, long })).took]); out.looks.push(row); };
    await looks(0); await count('after one cloud'); await new Promise((r) => setTimeout(r, 3000)); await count('after one, at rest');
    for (let n = 1; n < many; n += 1) await looks(n);
    await count('after ten clouds'); await new Promise((r) => setTimeout(r, 3000)); await count('after ten, at rest');
    runs = false; const l = waits.map((q) => q[1]).sort((a, b) => a - b); out.waits = { pictures: l.length, middle: l[l.length >> 1], over25: l.filter((q) => q > 25).length, over40: l.filter((q) => q > 40).length, most: l[l.length - 1] };
    return out;
  }, { rgb, many: Number(opt.clouds ?? 10) });
  console.log(`${opt.one}: made ready: the folds ${told.ready.folds.toFixed(0)} ms, the kernel ${told.ready.kernel.toFixed(1)} ms (${told.ready.ok}), from the first word ${told.ready.all.toFixed(0)} ms`);
  for (const k of [0, 1, 2]) console.log(`${opt.one}: ${told.looks[0][k + 1][0]}: the first ever ${told.looks[0][k + 1][1].toFixed(0)} ms, the later ones ${told.looks.slice(1).map((l) => l[k + 1][1].toFixed(0)).join(' ')}`);
  console.log(`${opt.one}: the page meanwhile: ${JSON.stringify(told.waits)}`);
  for (const [when, m] of Object.entries(told.memory)) console.log(`${opt.one}: MB ${when.padEnd(20)} all ${m.all.toFixed(1)}, the helper ${m.helper.toFixed(1)}, the page ${m.page.toFixed(1)}, the kernel's own ${m.own.toFixed(1)} (Chrome's count leaves it out: added to all)`);
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
