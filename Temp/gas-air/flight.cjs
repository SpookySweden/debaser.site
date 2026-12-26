// @serial: measures speed. TO A GAS WORLD AS A VISITOR FLIES: a page just opened, a click, the flight, and rolling in and out from the moment one is there, not waiting for its air. Real threads, a screen's own beat.
//   node Temp/gas-air/flight.cjs [k p] [--pairs 1] [--on: that side alone] [--root <another copy or a commit>] [--size 600x323] [--after 14: seconds after arriving] [--near: from its own sun, a short flight] [--rest: hangs still there instead of rolling] [--names: by the browser's profiler, what each long picture did] [--over 35]
// Off beside on by turns, each on a fresh page; ms a picture: its step and drawing, and what came in from the threads since the last. Half a minute a side.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('playwright');
const args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; }, flag = (name) => { const at = args.indexOf(name); if (at >= 0) args.splice(at, 1); return at >= 0; };
const pairs = +take('--pairs', '1'), root = take('--root', ROOT), size = take('--size', '600x323'), after = +take('--after', '14'), over = +take('--over', '35'), names = flag('--names'), trace = flag('--trace'), alone = flag('--on'), rest = flag('--rest'), near = flag('--near'), json = take('--json', null), [k = '7', p = '3'] = args;
setTimeout(() => process.exit(3), (pairs * 2 * (after + 25) + 40) * 1000).unref();
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
/** In the page: the engine as the page runs it, its three threads ready to be started, what each says timed as it comes. */
async function inPage({ dyes, size, k, p, on, after, rest, near }) {
  const [w, h] = size.split('x').map(Number), L = window.__new, E = L('engine.ts'), S = L('starfieldplus/sim.ts'), K = L('knobs.ts'), SEE = L('seeing/looking.ts'), HELP = L('starfieldplus/gas/helper.ts'), V = L('starfieldplus/gas/live.ts'), R = L('starfieldplus/gas/rings.ts');
  L('starfieldplus/hearth.ts').HEARTH.on = false; L('starfieldplus/gas/way.ts').GAS_WAY.on = on;
  let handed = 0; const said = [], t00 = performance.now();
  const started = (url, what) => () => { const t = performance.now(), it = new Worker(url), post = it.postMessage.bind(it); said.push([t - t00, `${what}: a thread started`, performance.now() - t]); let hears = null;
    it.postMessage = (m, tr) => { const a = performance.now(); post(m, tr ?? []); const ms = performance.now() - a; if (ms > 1) said.push([a - t00, `${what}: told ${Object.keys(m).join(' ')}`, ms]); };
    Object.defineProperty(it, 'onmessage', { set(f) { hears = f; it.addEventListener('message', (e) => { if (hears === null) return; const a = performance.now(); void e.data; const b = performance.now(); hears(e); const c = performance.now(); handed += c - a; if (c - a > 1) said.push([a - t00, `${what}: came ${Object.keys(e.data).join(' ')} (read ${(b - a).toFixed(1)})`, c - a]); }); } }); return it; };
  HELP.gasThread.start = started(window.URLS.gas, 'air'); R.ringThread.start = started(window.URLS.ring, 'near');
  const palette = Object.fromEntries(E.DYES.filter((n) => dyes[n]).map((n) => [n, E.pixelFromHex(dyes[n])])), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(18, 8, 14) };
  const values = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { music: 0, moments: 0, detail: 'high', twinkle: 0, colours: 'true' }), px = new Uint32Array(w * h), en = S.starfieldplusEngine, state = L('cyclical/dive.ts').galaxyOf(L('cyclical/galaxies.ts').HOME_SEED, env);
  const pic = (steps) => { const t = performance.now(); for (let n = 0; n < steps; n += 1) en.step(state, values, env); SEE.seeThrough(values); px.fill(0); en.render(state, values, px, palette, env); SEE.seeThrough(null); return performance.now() - t; };
  let last = performance.now(), owed = 0; const list = [], next = async (what) => { for (;;) { const now = await new Promise((r) => requestAnimationFrame(() => r(performance.now()))); owed += Math.min(0.25, (now - last) / 1000) * 60; last = now; if (owed < 0.95) continue; const n = Math.max(1, Math.min(3, Math.floor(owed + 0.05))); owed = Math.max(0, Math.min(1, owed - n)); const from = performance.now(), ms = pic(n); if (ms > 60) performance.mark('LONG'); list.push({ at: from - t00, to: performance.now() - t00, ms, handed, steps: n, zoom: state.visit?.shown ?? 0, what }); handed = 0; return; } };
  for (let n = 0; n < 90; n += 1) await next('before');
  // (`near`: from its own sun, a short flight.)
  if (near) { S.goTo(state, k, values, -1); while (state.visit.arrive < 1) await next('before'); for (let n = 0; n < 60; n += 1) await next('before'); }
  const set = performance.now() - t00; S.goTo(state, k, values, p); while (state.visit.arrive < 1) await next('flight');
  const there = performance.now() - t00; let air = null; const one = V.gasKnown(state.systems, k, p);
  const seen = () => { if (on && air === null && (HELP.airHere?.(one.key) ?? HELP.skinOf(one) !== null)) air = performance.now() - t00; }; seen();
  let way = 'zoom-in';
  for (let n = 0; performance.now() - t00 < there + after * 1000; n += 1) {
    if (!rest && n % 12 === 0) { const z = state.visit.zoom; if (way === 'zoom-in' && z <= 0.02) way = 'zoom-out'; else if (way === 'zoom-out' && z >= 0.6) way = 'zoom-in'; en.action(state, way, values, env); }
    await next(rest ? 'rest' : way === 'zoom-in' ? 'in' : 'out'); seen();
  }
  return { list, said, set, there, air, t00 };
}
/** What each long picture did: its samples by function, whole. */
function named(profile, t0, list) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let at = profile.startTime; const times = profile.timeDeltas.map((d) => (at += d));
  return list.map((pic) => {
    const by = new Map(), from = t0 + (pic.at - pic.handed) * 1000, to = t0 + pic.to * 1000;
    for (let i = 0; i < times.length - 1; i += 1) { if (times[i] < from || times[i] >= to) continue; const ms = (times[i + 1] - times[i]) / 1000, met = new Set(); for (let id = profile.samples[i]; id !== undefined; id = up.get(id)) { const f = nodes.get(id).callFrame.functionName || '-'; if (!met.has(f)) by.set(f, (by.get(f) ?? 0) + ms); met.add(f); } }
    return [...by].sort((a, b) => b[1] - a[1]).filter(([f, ms]) => ms > 1.5 && !/^(\((root|program|idle)\)|-|pic|inPage|next|render|renderSteps|drawStars|drawStages|evaluate|started)$/.test(f)).slice(0, 14).map(([f, ms]) => `${f} ${ms.toFixed(0)}`).join(', ');
  });
}
/** A thread's own files alone, as the site bundles them: a thread that must first read the whole page's code holds up the machine as no real one does. */
function packed(entry) {
  const ts = require('typescript'), git = (file) => require('node:child_process').execFileSync('git', ['show', `${root}:${file}`], { cwd: ROOT, encoding: 'utf8' }), here = fs.existsSync(path.join(root, 'app')), done = new Map(), queue = [entry];
  while (queue.length > 0) { const name = queue.pop(); if (done.has(name)) continue; const text = here ? fs.readFileSync(path.join(root, 'app/lib/backdrops', name), 'utf8') : git(`app/lib/backdrops/${name}`); done.set(name, ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/require\("(\.[^"]*)"\)/g, (_, spec) => { const at = `${path.posix.join(path.posix.dirname(name), spec)}.ts`; queue.push(at); return `require("${at}")`; })); }
  return `self.__new=(()=>{const F={${[...done].map(([n, js]) => `${JSON.stringify(n)}:function(module,exports,require){${js}\n}`).join(',\n')}},C={};const req=(n)=>{if(C[n])return C[n].exports;const m=C[n]={exports:{}};F[n](m,m.exports,req);return m.exports;};return req;})()`;
}
(async () => {
  const code = pack(root, '__new'), browser = await chromium.launch(), sum = [[], []], all = [];
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => (v ?? 0).toFixed(1).padStart(5)).join(' /'); };
  // (As that copy's own `gas.worker.ts` does it: a piece at a time, or some for forty milliseconds.)
  const worker = 'app/lib/backdrops/starfieldplus/gas/gas.worker.ts', stretches = /STRETCH/.test(fs.existsSync(path.join(root, worker)) ? fs.readFileSync(path.join(root, worker), 'utf8') : require('node:child_process').execFileSync('git', ['show', `${root}:${worker}`], { cwd: ROOT, encoding: 'utf8' }));
  const gas = `${packed('starfieldplus/gas/hand.ts')};{const H=self.__new('starfieldplus/gas/hand.ts'),h=H.gasHand((m)=>self.postMessage(m,H.movesOf?H.movesOf(m):m.air===null||m.whole===null?[]:[m.air.cells.buffer,m.whole.buffer]));let going=false;const on=()=>{${stretches ? 'const till=performance.now()+40;do going=h.goOn();while(going&&performance.now()<till);' : 'going=h.goOn();'}if(going)setTimeout(on,0)};self.onmessage=(e)=>{h.take(e.data);if(!going){going=true;setTimeout(on,0)}}}`;
  const ring = `${packed('starfieldplus/gas/ring-hand.ts')};{const take=self.__new('starfieldplus/gas/ring-hand.ts').ringHand((m)=>self.postMessage(m,m.room===null?[]:[m.room]));self.onmessage=(e)=>take(e.data);}`;
  for (let n = 0; n < pairs; n += 1) for (const on of alone ? [true] : n % 2 ? [true, false] : [false, true]) {
    const page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e)));
    await page.route('**/*', (r) => { const u = r.request().url(); return u.endsWith('gas.js') ? r.fulfill({ contentType: 'text/javascript', body: gas }) : u.endsWith('ring.js') ? r.fulfill({ contentType: 'text/javascript', body: ring }) : r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }); });
    await page.goto('http://localhost/'); await page.addScriptTag({ content: code }); await page.evaluate(() => void (window.URLS = { gas: 'http://localhost/gas.js', ring: 'http://localhost/ring.js' }));
    let cdp = null, t0 = 0;
    if (names) { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); await page.evaluate(() => { const f = function theMark() { const t = performance.now(); while (performance.now() - t < 12) { /* told apart by its name */ } return performance.now(); }; window.MARK = f(); }); }
    if (trace) await browser.startTracing(page, { screenshots: false, categories: ['v8', 'devtools.timeline', 'blink.user_timing', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.compile', 'v8.wasm', 'disabled-by-default-v8.wasm.detailed'] });
    const o = await page.evaluate(inPage, { dyes, size, k: +k, p: +p, on, after, rest, near }), mark = await page.evaluate(() => window.MARK ?? 0);
    if (trace) {
      // (What the browser itself did in the hundred milliseconds before each picture over 60 was done.)
      const { traceEvents: all } = JSON.parse((await browser.stopTracing()).toString()), ends = all.filter((e) => e.name === 'LONG');
      for (const end of ends) { console.log(`   a picture that ended ${(end.ts / 1e3).toFixed(0)}:`); const sum = new Map(); for (const e of all) { if (e.pid !== end.pid || e.ts < end.ts - 110_000 || e.ts > end.ts || !(e.dur > 300)) continue; const key = `${e.tid === end.tid ? 'page  ' : 'aside '} ${e.name}`; const was = sum.get(key) ?? [0, 0]; sum.set(key, [was[0] + e.dur / 1e3, was[1] + 1]); } for (const [key, [ms, many]] of [...sum].sort((a, b) => b[1][0] - a[1][0]).slice(0, 18)) console.log(`      ${ms.toFixed(1).padStart(6)} ms in ${many}: ${key}`); }
    }
    const cost = (q) => q.ms + q.handed, legs = ['flight', 'in', 'out', 'rest'], part = (what) => o.list.filter((q) => q.what === what).map(cost), there = o.list.filter((q) => q.what !== 'before'), long = there.filter((q) => cost(q) > over);
    sum[on ? 1 : 0].push(...there.map((q) => ({ what: q.what, ms: cost(q) }))); all.push({ on, ...o });
    console.log(`${on ? 'the way' : 'today  '} HOME ${k} ${p}: flight ${((o.there - o.set) / 1000).toFixed(1)} s${on ? `, its air ${o.air === null ? 'NOT AT ALL' : `${((o.air - o.there) / 1000).toFixed(2)} s after arriving`}` : ''}; ${legs.filter((l) => part(l).length > 0).map((l) => `${l} ${say(part(l))}`).join('   ')}; over ${over}: ${long.length} of ${there.length}`);
    if (names) {
      const { profile } = await cdp.send('Profiler.stop'); let at = profile.startTime, end = 0; const id = new Set(profile.nodes.filter((q) => q.callFrame.functionName === 'theMark').map((q) => q.id)); profile.timeDeltas.forEach((d, i) => { at += d; if (id.has(profile.samples[i])) end = at; });
      t0 = end + (o.t00 - mark) * 1000; const did = named(profile, t0, long); long.forEach((q, i) => console.log(`   ${((q.at - o.there) / 1000).toFixed(2).padStart(6)} s ${q.what} zoom ${q.zoom.toFixed(3)} steps ${q.steps}: ${cost(q).toFixed(0)} ms (threads' ${q.handed.toFixed(0)}): ${did[i]}`));
    } else long.forEach((q) => console.log(`   ${((q.at - o.there) / 1000).toFixed(2).padStart(6)} s ${q.what} zoom ${q.zoom.toFixed(3)}: ${cost(q).toFixed(0)} ms (threads' ${q.handed.toFixed(0)})`));
    for (const [t, what, ms] of o.said) if (names || ms > 4) console.log(`      ${((t - o.there) / 1000).toFixed(2).padStart(6)} s ${what}: ${ms.toFixed(1)} ms`);
    await page.close();
  }
  if (pairs > 1) for (const n of alone ? [1] : [0, 1]) { console.log(`${n ? 'THE WAY' : 'TODAY  '} ${['flight', 'in', 'out', 'rest'].map((l) => [l, sum[n].filter((q) => q.what === l).map((q) => q.ms)]).filter(([, a]) => a.length > 0).map(([l, a]) => `${l} ${say(a)}`).join('   ')}; over ${over} ms: ${sum[n].filter((q) => q.ms > over).length} of ${sum[n].length}`); }
  if (json !== null) fs.writeFileSync(json, JSON.stringify(all));
  await browser.close();
})();
