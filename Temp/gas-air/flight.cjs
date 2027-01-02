// @serial: measures speed. TO A GAS WORLD AS A VISITOR FLIES: a page just opened, a click, the flight, and rolling in and out from the moment one is there, not waiting for its air. Real threads, a screen's own beat.
//   node Temp/gas-air/flight.cjs [k p] [--pairs 1] [--on: that side alone] [--root <another copy or a commit>] [--size 600x323] [--after 14: seconds after arriving] [--near: from its own sun, a short flight] [--to 0.02: how far in it rolls] [--dear: with --names, what the dearest pictures among the clouds do] [--among: the pictures among the clouds, by what they had to do] [--wheel: from its own sun, as the wheel goes there, in a second] [--rest: hangs still there instead of rolling] [--names: by the browser's profiler, what each long picture did] [--over 35] [--beside <a commit or a copy>: that one's way in place of today's] [--held: of the flight's pictures over --over, how much was the drawing thread's own work, how much clearing up, and the rest it was held up] [--deopts: which quick code this browser throws away, in which picture (with --on)]
// Off beside on by turns, each on a fresh page; ms a picture: its step and drawing, and what came in from the threads since the last. Half a minute a side.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('../gas-way/chrome.cjs');
const args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; }, flag = (name) => { const at = args.indexOf(name); if (at >= 0) args.splice(at, 1); return at >= 0; };
const pairs = +take('--pairs', '1'), root = take('--root', ROOT), size = take('--size', '600x323'), after = +take('--after', '14'), over = +take('--over', '35'), names = flag('--names'), trace = flag('--trace'), held = flag('--held'), deopts = flag('--deopts'), beside = take('--beside', null), alone = flag('--on'), rest = flag('--rest'), wheel = flag('--wheel'), near = flag('--near') || wheel, json = take('--json', null), to = +take('--to', '0.02'), dear = flag('--dear'), among = flag('--among'), [k = '7', p = '3'] = args;
setTimeout(() => process.exit(3), (pairs * 2 * (after + 25) + 60) * 1000).unref();
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
/** In the page: the engine as the page runs it, its three threads ready to be started, what each says timed as it comes. */
async function inPage({ dyes, size, k, p, on, after, rest, near, to, wheel }) {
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
  let since = null, last = performance.now(), owed = 0; const list = [], next = async (what) => { for (;;) { const now = await new Promise((r) => requestAnimationFrame(() => r(performance.now()))); owed += Math.min(0.25, (now - last) / 1000) * 60; last = now; if (owed < 0.95) continue; const n = Math.max(1, Math.min(3, Math.floor(owed + 0.05))); owed = Math.max(0, Math.min(1, owed - n)); window.SAY?.(since === null ? -9 : (performance.now() - since) / 1000, state.visit?.shown ?? 0, 0); const from = performance.now(), ms = pic(n); performance.measure('PIC', { start: from, end: performance.now(), detail: null }); list.push({ arrive: state.visit?.arrive ?? 1, at: from - t00, to: performance.now() - t00, ms, handed, steps: n, zoom: state.visit?.shown ?? 0, what, late: R.RING.late, turned: R.RING.turns, fine: R.RING.fine }); handed = 0; return; } };
  for (let n = 0; n < 90; n += 1) await next('before');
  // (`near`: from its own sun, a short flight.)
  if (near) { S.goTo(state, k, values, -1); while (state.visit.arrive < 1) await next('before'); for (let n = 0; n < 60; n += 1) await next('before'); }
  const set = performance.now() - t00; S.goTo(state, k, values, p, wheel); while (state.visit.arrive < 1) await next('flight');
  since = performance.now(); const there = performance.now() - t00; let air = null, left = null; try { left = on ? L('starfieldplus/gas/ahead.ts').PRACTICE.left : null; } catch { /* (an older copy) */ } const one = V.gasKnown(state.systems, k, p);
  const seen = () => { if (on && air === null && (HELP.airHere?.(one.key) ?? HELP.skinOf(one) !== null)) air = performance.now() - t00; }; seen();
  let way = 'zoom-in';
  for (let n = 0; performance.now() - t00 < there + after * 1000; n += 1) {
    if (!rest && n % 12 === 0) { const z = state.visit.zoom; if (way === 'zoom-in' && z <= to) way = 'zoom-out'; else if (way === 'zoom-out' && z >= (to < 0.02 ? 0.03 : 0.6)) way = 'zoom-in'; en.action(state, way, values, env); }
    await next(rest ? 'rest' : way === 'zoom-in' ? 'in' : 'out'); seen();
  }
  return { list, said, set, there, air, t00, left };
}
/** What each long picture did: its samples by function, whole. */
function named(profile, t0, list, most = 14, least = 1.5) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let at = profile.startTime; const times = profile.timeDeltas.map((d) => (at += d));
  return list.map((pic) => {
    const by = new Map(), from = t0 + (pic.at - pic.handed) * 1000, to = t0 + pic.to * 1000;
    for (let i = 0; i < times.length - 1; i += 1) { if (times[i] < from || times[i] >= to) continue; const ms = (times[i + 1] - times[i]) / 1000, met = new Set(); for (let id = profile.samples[i]; id !== undefined; id = up.get(id)) { const f = nodes.get(id).callFrame.functionName || '-'; if (!met.has(f)) by.set(f, (by.get(f) ?? 0) + ms); met.add(f); } }
    return [...by].sort((a, b) => b[1] - a[1]).filter(([f, ms]) => ms > least && !/^(\((root|program|idle)\)|-|pic|inPage|next|render|renderSteps|drawStars|drawStages|evaluate|started)$/.test(f)).slice(0, most).map(([f, ms]) => `${f} ${ms.toFixed(least > 0 ? 0 : 2)}`).join(', ');
  });
}
/** A thread's own files alone, as the site bundles them: a thread that must first read the whole page's code holds up the machine as no real one does. */
function packed(entry, root) {
  const ts = require('typescript'), git = (file) => require('node:child_process').execFileSync('git', ['show', `${root}:${file}`], { cwd: ROOT, encoding: 'utf8' }), here = fs.existsSync(path.join(root, 'app')), done = new Map(), queue = [entry];
  while (queue.length > 0) { const name = queue.pop(); if (done.has(name)) continue; const text = here ? fs.readFileSync(path.join(root, 'app/lib/backdrops', name), 'utf8') : git(`app/lib/backdrops/${name}`); done.set(name, ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/require\("(\.[^"]*)"\)/g, (_, spec) => { const at = `${path.posix.join(path.posix.dirname(name), spec)}.ts`; queue.push(at); return `require("${at}")`; })); }
  return `self.__new=(()=>{const F={${[...done].map(([n, js]) => `${JSON.stringify(n)}:function(module,exports,require){${js}\n}`).join(',\n')}},C={};const req=(n)=>{if(C[n])return C[n].exports;const m=C[n]={exports:{}};F[n](m,m.exports,req);return m.exports;};return req;})()`;
}
(async () => {
  const cost = (q) => q.ms + q.handed;
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => (v ?? 0).toFixed(1).padStart(5)).join(' /'); };
  // (Each side its own code and its own threads'.)
  const made = (root) => {
  const code = pack(root, '__new');
  // (As that copy's own `gas.worker.ts` does it: a piece at a time, or some for forty milliseconds.)
  const worker = 'app/lib/backdrops/starfieldplus/gas/gas.worker.ts', stretches = /STRETCH/.test(fs.existsSync(path.join(root, worker)) ? fs.readFileSync(path.join(root, worker), 'utf8') : require('node:child_process').execFileSync('git', ['show', `${root}:${worker}`], { cwd: ROOT, encoding: 'utf8' }));
  const gas = `${packed('starfieldplus/gas/hand.ts', root)};{const H=self.__new('starfieldplus/gas/hand.ts'),say=(m)=>self.postMessage(m,H.movesOf?H.movesOf(m):m.air===null||m.whole===null?[]:[m.air.cells.buffer,m.whole.buffer]),h=H.gasHand(say,say);let going=false;const on=()=>{${stretches ? 'const till=performance.now()+40;do going=h.goOn();while(going&&performance.now()<till);' : 'going=h.goOn();'}if(going)setTimeout(on,0)};self.onmessage=(e)=>{h.take(e.data);if(!going){going=true;setTimeout(on,0)}}}`;
  const ring = `${packed('starfieldplus/gas/ring-hand.ts', root)};{const take=self.__new('starfieldplus/gas/ring-hand.ts').ringHand((m)=>self.postMessage(m,m.room===null?[]:[m.room]));self.onmessage=(e)=>take(e.data);}`;
  return { code, gas, ring };
  };
  if (deopts) {
    // (Its own words go to its output, and with them the pictures' numbers, by the engine's own print: so they stand in order.)
    const { spawn } = require('node:child_process'), one = spawn(process.execPath, [__filename, k, p, '--on', '--root', root, '--after', String(after), '--to', String(to), ...(wheel ? ['--wheel'] : [])], { env: { ...process.env, DEBUG: 'pw:browser', SAYS: '1' } }); let said = '', at = null; one.stderr.on('data', (d) => (said += d)); one.stdout.on('data', () => {});
    await new Promise((done) => one.on('close', done)); for (const l of said.split('\n')) { const p = /#PIC (\S+) (\S+) (\S+)/.exec(l); if (p) at = p; const m = /bailout \(kind: ([^,]+), reason: ([^)]*)\).*?<JSFunction ([^ >(]*)/.exec(l); if (m && at && +at[1] > 0) console.log(`   ${(+at[1]).toFixed(2).padStart(6)} s zoom ${(+at[2]).toFixed(4)}: ${m[3]}: ${m[2]}`); }
    return;
  }
  const says = process.env.SAYS === '1', browser = await chromium.launch(says ? { args: ['--js-flags=--trace-deopt --allow-natives-syntax'] } : {}), sum = [[], []], all = [], mine = made(root), its = beside === null ? mine : made(beside);
  for (let n = 0; n < pairs; n += 1) for (const here of alone ? [true] : n % 2 ? [true, false] : [false, true]) {
    const on = here || beside !== null, { code, gas, ring } = here ? mine : its;
    const page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e)));
    await page.route('**/*', (r) => { const u = r.request().url(); return u.endsWith('gas.js') ? r.fulfill({ contentType: 'text/javascript', body: gas }) : u.endsWith('ring.js') ? r.fulfill({ contentType: 'text/javascript', body: ring }) : r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }); });
    await page.goto('http://localhost/'); await page.addScriptTag({ content: code }); await page.evaluate(() => void (window.URLS = { gas: 'http://localhost/gas.js', ring: 'http://localhost/ring.js' })); if (says) await page.evaluate(() => { const f = new Function('s', '%GlobalPrint(s)'); window.SAY = (t, z, a) => f(`#PIC ${t} ${z} ${a}\n`); });
    let cdp = null, t0 = 0;
    if (names) { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); await page.evaluate(() => { const f = function theMark() { const t = performance.now(); while (performance.now() - t < 12) { /* told apart by its name */ } return performance.now(); }; window.MARK = f(); }); }
    if (trace || held) await browser.startTracing(page, { screenshots: false, categories: ['v8', 'devtools.timeline', 'blink.user_timing', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.compile', 'v8.wasm', 'disabled-by-default-v8.wasm.detailed'] });
    const o = await page.evaluate(inPage, { dyes, size, k: +k, p: +p, on, after, rest, near, to, wheel }), mark = await page.evaluate(() => window.MARK ?? 0);
    if (held) {
      // (The drawing thread's own clock stands still while it is held up: what the clock on the wall says more is waiting.)
      const { traceEvents: ev } = JSON.parse((await browser.stopTracing()).toString()), marks = ev.filter((e) => e.name === 'PIC' && (e.ph === 'b' || e.ph === 'e')), begun = new Map(), pics = [];
      for (const e of marks) { const id = e.id2?.local ?? e.id; if (e.ph === 'b') begun.set(id, e); else { const b = begun.get(id); if (b) pics.push([b.ts, e.ts, b.pid, b.tid]); } }
      pics.sort((a, b) => a[0] - b[0]); const frames = ev.filter((e) => e.ph === 'X' && e.name === 'FireAnimationFrame' && e.tdur !== undefined), clears = ev.filter((e) => e.ph === 'X' && /^(MajorGC|MinorGC|V8\.GC_MARK_COMPACTOR|V8\.GC_SCAVENGER)$/.test(e.name));
      let [many, own, clear, wait, late] = [0, 0, 0, 0, 0]; const lines = [];
      o.list.forEach((q, i) => { if (q.what !== 'flight' || pics[i] === undefined) return; const [a, b, pid, tid] = pics[i], fr = frames.find((e) => e.tid === tid && e.pid === pid && e.ts < b && e.ts + e.dur > a); if (fr === undefined) return; const gc = clears.filter((e) => e.tid === tid && e.ts >= fr.ts && e.ts < fr.ts + fr.dur).reduce((t, e) => t + e.dur, 0) / 1e3, ms = fr.dur / 1e3, w = (fr.dur - fr.tdur) / 1e3; many += 1; own += fr.tdur / 1e3; clear += gc; wait += w; if (ms > over) { if (fr.tdur / 1e3 <= over) late += 1; lines.push(`      ${((q.at - o.set) / 1000).toFixed(2)} s after setting off: ${ms.toFixed(0)} ms, its own ${(fr.tdur / 1e3).toFixed(0)}, clearing up ${gc.toFixed(0)}, held up ${w.toFixed(0)}`); } });
      console.log(`${here ? 'the way' : beside === null ? 'today  ' : 'beside '} the flight, ${many} pictures, ms a picture: own ${(own / many).toFixed(1)}, clearing up ${(clear / many).toFixed(2)}, held up ${(wait / many).toFixed(2)}; over ${over}: ${lines.length}, ${late} of them only by being held up`); for (const l of lines) console.log(l);
    }
    if (trace) {
      // (Among the clouds: what the browser itself did in the dearest tenth of the pictures and in the middle ones, on the page's own thread and beside it.)
      const { traceEvents: all } = JSON.parse((await browser.stopTracing()).toString()), open = new Map(), pics = [];
      for (const e of all) if (e.name === 'PIC') { if (e.ph === 'b') open.set(e.id2?.local ?? e.id, e); else if (e.ph === 'e') { const b = open.get(e.id2?.local ?? e.id); if (b) pics.push({ from: b.ts, to: e.ts, tid: b.tid, pid: b.pid }); } }
      const seen = pics.map((q, i) => ({ ...o.list[i], ...q })).filter((q) => q.zoom < 0.03 && q.what !== 'flight' && q.at > o.there + 5000).sort((a, b) => b.ms - a.ms), part = (list) => { const by = {}; for (const q of list) for (const e of all) { if (!(e.dur > 0) || e.pid !== q.pid || e.ts > q.to || e.ts + e.dur < q.from) continue; const mine = e.tid === q.tid, key = `${mine ? 'page ' : 'aside'} ${e.name}`; by[key] = (by[key] ?? 0) + (Math.min(q.to, e.ts + e.dur) - Math.max(q.from, e.ts)) / 1e3 / list.length; } return by; };
      const n = Math.ceil(seen.length / 10), dearest = seen.slice(0, n), middle = seen.slice(Math.floor(seen.length / 2 - n / 2), Math.floor(seen.length / 2 + n / 2)), [d, m] = [part(dearest), part(middle)];
      console.log(`   among the clouds, ms a picture: the dearest tenth (${(dearest.reduce((t, q) => t + q.ms, 0) / n).toFixed(1)}) / the middle ones (${(middle.reduce((t, q) => t + q.ms, 0) / middle.length).toFixed(1)})`);
      for (const key of Object.keys(d).sort((a, b) => d[b] - d[a]).slice(0, 26)) console.log(`   ${d[key].toFixed(2).padStart(6)} ${(m[key] ?? 0).toFixed(2).padStart(6)}  ${key}`);
    }
    const legs = ['flight', 'in', 'out', 'rest'], part = (what) => o.list.filter((q) => q.what === what).map(cost), there = o.list.filter((q) => q.what !== 'before'), long = there.filter((q) => cost(q) > over);
    if (among) {
      const near = o.list.filter((q) => q.zoom < 0.03 && (q.what === 'in' || q.what === 'out') && q.at > o.there + 10_000), group = (name, of) => { const by = new Map(); for (const q of near) { const key = of(q); if (!by.has(key)) by.set(key, []); by.get(key).push(cost(q)); } console.log(`   ${name}: ${[...by].sort((a, b) => a[0] - b[0]).map(([key, a]) => `${key}: ${say(a)} (${a.length})`).join('   ')}`); };
      console.log(`   ${near.length} pictures among the clouds: ${say(near.map(cost))}`); group('steps in it', (q) => q.steps); group('its ring from another moment by (steps)', (q) => Math.min(6, Math.abs(q.late))); group('how fine its ring', (q) => q.fine); group('zoom, thousandths', (q) => Math.floor(q.zoom * 250) * 4);
    }
    sum[here ? 1 : 0].push(...there.map((q) => ({ what: q.what, ms: cost(q) }))); all.push({ on, here, ...o });
    console.log(`${here ? 'the way' : beside === null ? 'today  ' : 'beside '} HOME ${k} ${p}: flight ${((o.there - o.set) / 1000).toFixed(1)} s${on ? `, its air ${o.air === null ? 'NOT AT ALL' : `${((o.air - o.there) / 1000).toFixed(2)} s after arriving`}${o.left > 0 ? `, ${o.left} pictures unpractised` : ''}` : ''}; ${legs.filter((l) => part(l).length > 0).map((l) => `${l} ${say(part(l))}`).join('   ')}; over ${over}: ${long.length} of ${there.length}`);
    if (names) {
      const { profile } = await cdp.send('Profiler.stop'); let at = profile.startTime, end = 0; const id = new Set(profile.nodes.filter((q) => q.callFrame.functionName === 'theMark').map((q) => q.id)); profile.timeDeltas.forEach((d, i) => { at += d; if (id.has(profile.samples[i])) end = at; });
      t0 = end + (o.t00 - mark) * 1000; if (dear) {
        // (Among the clouds: what the dearest tenth of the pictures do, beside what all do.)
        const among = there.filter((q) => q.zoom < 0.03 && q.what !== 'flight' && q.at > o.there + 5000).sort((a, b) => cost(b) - cost(a)), tenth = among.slice(0, Math.ceil(among.length / 10)), sums = [tenth, among].map((list) => { const by = {}; for (const line of named(profile, t0, list, 200, 0)) for (const one of line.split(', ')) { const [f, ms] = one.split(' '); if (f) by[f] = (by[f] ?? 0) + +ms / list.length; } return by; });
        console.log(`   ${among.length} pictures among the clouds, ${say(among.map(cost))}; the dearest tenth: ${say(tenth.map(cost))}, at zoom ${tenth.map((q) => q.zoom.toFixed(4)).sort().join(' ')}\n   ms a picture: of the dearest tenth / of all`);
        for (const [f, ms] of Object.entries(sums[0]).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`   ${ms.toFixed(1).padStart(6)} ${(sums[1][f] ?? 0).toFixed(1).padStart(6)}  ${f}`);
      }
      const did = named(profile, t0, long); long.forEach((q, i) => console.log(`   ${((q.at - o.there) / 1000).toFixed(2).padStart(6)} s ${q.what} zoom ${q.zoom.toFixed(3)} steps ${q.steps}: ${cost(q).toFixed(0)} ms (threads' ${q.handed.toFixed(0)}): ${did[i]}`));
    } else long.forEach((q) => console.log(`   ${((q.at - o.there) / 1000).toFixed(2).padStart(6)} s ${q.what} zoom ${q.zoom.toFixed(3)}: ${cost(q).toFixed(0)} ms (threads' ${q.handed.toFixed(0)})`));
    for (const [t, what, ms] of o.said) if (names || ms > 4) console.log(`      ${((t - o.there) / 1000).toFixed(2).padStart(6)} s ${what}: ${ms.toFixed(1)} ms`);
    await page.close();
  }
  // (By stretches, as the owner's window counts them.)
  for (const here of alone ? [true] : [false, true]) { const mine = all.filter((o) => o.here === here), legs = { "the flight's first second": (q, o) => q.what === 'flight' && q.at < o.set + 1000, 'the flight after it': (q, o) => q.what === 'flight' && q.at >= o.set + 1000, 'the first second there': (q, o) => q.what !== 'flight' && q.what !== 'before' && q.at < o.there + 1000, 'after that, zoom over 0.03': (q, o) => q.what !== 'flight' && q.at >= o.there + 1000 && q.zoom >= 0.03, 'among its clouds': (q, o) => q.what !== 'flight' && q.what !== 'before' && q.at >= o.there + 1000 && q.zoom < 0.03 };
    for (const [name, is] of Object.entries(legs)) { const ms = mine.flatMap((o) => o.list.filter((q) => is(q, o)).map(cost)); if (ms.length > 0) console.log(`${here ? 'the way' : beside === null ? 'today  ' : 'beside '} ${name.padEnd(28)} ${say(ms)}   over 35: ${ms.filter((v) => v > 35).length} of ${ms.length}`); } }
  if (pairs > 1) for (const n of alone ? [1] : [0, 1]) { console.log(`${n ? 'THE WAY' : beside === null ? 'TODAY  ' : 'BESIDE '} ${['flight', 'in', 'out', 'rest'].map((l) => [l, sum[n].filter((q) => q.what === l).map((q) => q.ms)]).filter(([, a]) => a.length > 0).map(([l, a]) => `${l} ${say(a)}`).join('   ')}; over ${over} ms: ${sum[n].filter((q) => q.ms > over).length} of ${sum[n].length}`); }
  if (json !== null) fs.writeFileSync(json, JSON.stringify(all));
  await browser.close();
})();
