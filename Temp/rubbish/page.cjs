/*
 * WHAT THE LONG PICTURES ARE MADE OF: the built page in a real browser (600 x 323 cells, CYCLE 10, DETAIL HIGH, mock data), six stages: the opening view, into a galaxy, a cloud (rolled out of and into), a system
 * (rolled), falling to a world, standing on it.
 *   node Temp/rubbish/page.cjs trace [rounds=2]     the browser's own trace: of the pictures over 35 ms how many hold a clearing of the engine's memory (GC), on the thread that draws, and how much of them it is
 *   node Temp/rubbish/page.cjs heap                 the engine's own sampler, with names kept in the build: MB a second by function, each thread by itself, what was thrown away counted as well
 *   node Temp/rubbish/page.cjs why [rounds=3]       what holds the pictures over 35 ms: the running function a thousand times a second, names kept: what they have more of than the stage's other pictures, whose work
 *                                                  it is, and how long the thread waited for a processor (by its own clock)
 *   node Temp/rubbish/page.cjs thrown [rounds=3]    quick code thrown away, by V8's own log: one visit from the opening of the page into a galaxy, to a sun and down to a world; in which pictures, how many pieces, why;
 *                                                  by turns as it is and with a buffer under two arrays given away before the sky's thread has done anything (claude/gas-air's giveOnce)
 *   node Temp/rubbish/page.cjs helpers [rounds=3]   the ground's two helpers as a visitor has them: from when ground is wanted (they are started) to both ready and to the first piece back; at first, on a second way down after they
 *                                                  were ended for want of asking, and on a page loaded again with their file in the browser's store; and the memory of helpers that stand and do nothing (Linux)
 * At GitHub, or on a worker of the lane in the copy it is given there (heavy-step --alone), never on SERVER: it changes the files it stands in (a handle into the sky's thread, one mark a picture) and puts them back at the end.
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1' && require('node:os').hostname().toUpperCase() === 'SERVER') { console.log('never on SERVER: it changes the files it stands in, and nothing is timed there'); process.exit(1); }
const [mode = 'trace', ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const PORT = 4583, DEBUG = 9355, LONG = 35, CYCLE = 420, LENGTH = 600_000, SHARE = Number(opt.at ?? 0.45);
const who = JSON.parse(fs.readFileSync('Temp/NEAR-WAYS/cast/middle.json', 'utf8'));
const WAS = new Map(), putBack = () => { for (const [file, text] of WAS) fs.writeFileSync(file, text); };
process.on('exit', putBack);
const patch = (file, pairs) => { WAS.set(file, fs.readFileSync(file)); let t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of pairs) { if (t.split(a).length !== 2) throw new Error(`${file} has moved: ${a.slice(0, 80)} (${t.split(a).length - 1} times)`); t = t.replace(a, () => b); } fs.writeFileSync(file, t); };
const head = 'export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {';
patch('app/lib/backdrops/cyclical/dive.ts', [[head, `${head}\n  if ((globalThis as unknown as { __h?: unknown }).__h === undefined) (globalThis as unknown as { __h?: unknown }).__h = { state, dive: (dot: number) => dive(state, dot, values, env), go: (k: number, p: number) => goTo(state.galaxy as StarState, k, galaxyValues(state, values), p), away: () => (state.galaxy === null || state.galaxy === undefined ? null : terrainAway(state.galaxy)) };`]]);
patch('app/lib/backdrops/starfieldplus/nebula/live.ts', [['  NEBULAE_SEEN.less = now.less.dots;\n', '  NEBULAE_SEEN.less = now.less.dots;\n  (globalThis as unknown as { __clouds?: unknown }).__clouds = clouds;\n']]);
patch('app/lib/backdrops/backdrop.worker.ts', [["      draw();\n      say({ type: 'drawn'", "      const began = performance.now();\n      draw();\n      performance.mark('PICTURE');\n      ((globalThis as unknown as { __pics?: number[][] }).__pics ??= []).push([began, performance.now()]);\n      say({ type: 'drawn'"]]);
if (mode !== 'trace') {
  WAS.set('next.config.ts', fs.readFileSync('next.config.ts'));
  const t = fs.readFileSync('next.config.ts', 'utf8');
  fs.writeFileSync('next.config.ts', /\n  experimental: \{/.test(t) ? t.replace(/\n  experimental: \{/, '\n  experimental: {\n    turbopackMinify: false,\n    turbopackScopeHoisting: false,') : t.replace('const nextConfig: NextConfig = {', 'const nextConfig: NextConfig = {\n  experimental: { turbopackMinify: false, turbopackScopeHoisting: false },'));
}
const env = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.resolve('Temp/google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-3500)); console.log('RED it does not build'); process.exit(1); }
console.log(`built; ${require('node:os').cpus()[0].model.trim()}, ${require('node:os').cpus().length} processors, ${process.platform}`);
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
const mid = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * at))] ?? NaN;

/* ---- the page, and the way to each stage ---- */
async function open(browser, first = () => {}, hold = true) {
  const context = await browser.newContext({ viewport: { width: 2400, height: 1292 } });
  const by = Date.UTC(2026, 11, 5) + (CYCLE + SHARE) * LENGTH - Date.now();
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); });
        const kept = [];
        this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  });
  if (hold) await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(shift, by).then(() => w.evaluate(first)).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  let sky = null;
  for (let n = 0; n < 80 && sky === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => globalThis.__h !== undefined).catch(() => false)) sky = w; await sleep(400); }
  if (sky === null) throw new Error('the sky never showed itself');
  const see = () => sky.evaluate(() => { const h = globalThis.__h, g = h.state.galaxy, v = g?.visit ?? null; return { rung: h.state.rung, sun: v?.system ?? null, on: v?.planet ?? null, zoom: v?.zoom ?? null, arrive: v?.arrive ?? null, away: h.away() }; });
  const until = async (good, tries = 60) => { let s = null; for (let n = 0; n < tries; n += 1) { s = await see(); if (good(s)) return s; await sleep(400); } throw new Error(`never there: ${JSON.stringify(s)}`); };
  const dive = () => sky.evaluate((dot) => globalThis.__h.dive(dot), who.dot), go = (k, p) => sky.evaluate(([a, b]) => globalThis.__h.go(a, b), [k, p]);
  const roll = async (notches, by_, every) => { for (let n = 0; n < notches; n += 1) { await page.mouse.wheel(0, by_); await sleep(every); } };
  await page.mouse.move(1200, 646);
  return { context, page, sky, see, until, dive, go, roll, errors };
}
/** A sun that stands in a cloud now: the nearest to a cloud's middle, by the cloud's size. */
const inCloud = (p) => p.sky.evaluate(() => { const g = globalThis.__h.state.galaxy, all = [...(globalThis.__clouds?.values() ?? [])].map((c) => c.stood); let best = null; g.systems.forEach((s, k) => { for (const c of all) { const off = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.size; if (c.making.kind !== 'dark' && (best === null || off < best.off)) best = { k, off, cloud: c.name, clouds: all.length }; } }); return best; });
const inside = async (p) => { await p.dive(); await p.until((s) => s.rung === 'galaxy'); await sleep(2500); };
/** Each stage: the way there (not counted), then what is counted. */
const STAGES = {
  'opening view': [async () => { await sleep(6000); }, async () => { await sleep(14_000); }],
  'into a galaxy': [async () => { await sleep(5000); }, async (p) => { await p.dive(); await sleep(14_000); }],
  'a cloud, out and in': [async (p) => { await inside(p); await sleep(4000); const c = await inCloud(p); console.log(`  (the cloud: ${JSON.stringify(c)})`); if (c === null) throw new Error('no cloud stands'); await p.go(c.k, -1); await p.until((s) => s.sun === c.k && s.arrive >= 1); await sleep(6000); },
    async (p) => { await p.roll(14, 100, 260); await sleep(1500); await p.roll(14, -100, 260); await sleep(3000); }],
  'a system, rolled': [async (p) => { await inside(p); await p.go(who.sun, -1); await p.until((s) => s.sun === who.sun && s.arrive >= 1); await sleep(3000); }, async (p) => { await p.roll(14, -100, 260); await sleep(2000); await p.roll(14, 100, 260); await sleep(3000); }],
  'falling to a world': [async (p) => { await inside(p); await p.go(who.sun, who.planet); await p.until((s) => s.on === who.planet && s.arrive >= 1); await sleep(2500); }, async (p) => { await p.roll(50, -100, 260); await sleep(1500); }],
  'standing there': [async (p) => { await inside(p); await p.go(who.sun, who.planet); await p.until((s) => s.on === who.planet && s.arrive >= 1); await sleep(1500); await p.roll(60, -100, 220); await sleep(6000); }, async () => { await sleep(14_000); }],
};
// (In software everywhere, never with a graphics card: the gaming PC's has a dead fan, and nothing of ours draws with it. So what laying the picture on the page costs is not a visitor's; the sky's own work is.)
const launch = (args = []) => require('playwright-core').chromium.launch({ executablePath: require('../../scripts/browser.cjs').findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', ...args] });

/* ---- the trace ---- */
const union = (list) => { let [end, sum] = [-Infinity, 0]; for (const [a, b] of [...list].sort((x, y) => x[0] - y[0])) { if (b <= end) continue; sum += b - Math.max(a, end); end = b; } return sum; };
/** The clearings on one thread, one inside another counted once; those its own helpers do in the background are not its time. */
function clearingsOf(events) {
  const all = events.filter((e) => e.ph === 'X' && /^(MinorGC|MajorGC|V8\.GC)/.test(e.name) && !/background|concurrent/i.test(e.name)).map((e) => ({ from: e.ts, to: e.ts + (e.dur ?? 0), name: e.name, args: e.args }));
  return all;
}
function read(buffer) {
  const events = JSON.parse(buffer.toString()).traceEvents, by = new Map();
  for (const e of events) { const k = `${e.pid}/${e.tid}`; if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
  const threads = [];
  for (const [k, list] of by) {
    list.sort((a, b) => a.ts - b.ts);
    const name = events.find((e) => e.name === 'thread_name' && `${e.pid}/${e.tid}` === k)?.args?.name ?? '?', marks = list.filter((e) => e.name === 'PICTURE').map((e) => e.ts), clears = clearingsOf(list);
    if (marks.length === 0 && clears.length === 0) continue;
    // What it made: between two clearings the heap grew by so much.
    const steps = list.filter((e) => /^M(in|aj)orGC$/.test(e.name) && e.args?.usedHeapSizeBefore !== undefined); let made = 0;
    for (let n = 1; n < steps.length; n += 1) made += Math.max(0, steps[n].args.usedHeapSizeBefore - steps[n - 1].args.usedHeapSizeAfter);
    const span = steps.length > 1 ? (steps.at(-1).ts - steps[0].ts) / 1e6 : 0;
    threads.push({ k, name, marks, clears, tasks: list.filter((e) => e.ph === 'X' && /RunTask$/.test(e.name)), rate: span > 1 ? made / 1e6 / span : null, minor: steps.filter((e) => e.name === 'MinorGC').map((e) => e.dur / 1000), major: steps.filter((e) => e.name === 'MajorGC').map((e) => e.dur / 1000) });
  }
  return threads;
}
async function trace() {
  const total = { n: 0, long: 0, holds: 0, much: 0, ms: 0, saved: 0, gaps: 0, gapLong: 0, gapHolds: 0 }, rows = [];
  for (let round = 0; round < Number(opt.rounds ?? 2); round += 1) for (const [name, [way, act]] of Object.entries(STAGES)) {
    if (opt.only && !opt.only.split(',').some((one) => name.includes(one))) continue;
    const browser = await launch();
    try {
      const p = await open(browser);
      await way(p);
      const was = await p.see();
      await browser.startTracing(p.page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'disabled-by-default-v8.gc', 'blink.user_timing', 'toplevel'] });
      await act(p);
      const buffer = await browser.stopTracing(), is = await p.see(), threads = read(buffer), sky = threads.reduce((a, t) => (t.marks.length > (a?.marks.length ?? 0) ? t : a), null);
      console.log(`\n== ${name}, round ${round + 1}: ${JSON.stringify(was)} -> ${JSON.stringify(is)}${p.errors.length ? ` ERRORS ${p.errors.slice(0, 2)}` : ''} (${(buffer.length / 1e6).toFixed(0)} MB of trace)`);
      if (sky === null) { console.log('  no picture in the trace'); continue; }
      const ranges = sky.clears.map((c) => [c.from, c.to]), held = (a, b) => union(ranges.filter(([x, y]) => y > a && x < b).map(([x, y]) => [Math.max(x, a), Math.min(y, b)])) / 1000;
      // A picture: the thread's one piece of work that ends in its mark.
      const pics = sky.marks.map((at) => { const t = sky.tasks.filter((e) => e.ts <= at && e.ts + e.dur >= at).sort((a, b) => b.dur - a.dur)[0]; return t === undefined ? null : { ms: t.dur / 1000, gc: held(t.ts, t.ts + t.dur) }; }).filter(Boolean);
      const long = pics.filter((q) => q.ms > LONG), holds = long.filter((q) => q.gc > 0.5), much = long.filter((q) => q.gc >= q.ms / 3), saved = long.filter((q) => q.ms - q.gc <= LONG);
      const gaps = sky.marks.slice(1).map((at, n) => ({ ms: (at - sky.marks[n]) / 1000, gc: held(sky.marks[n], at) })), gl = gaps.filter((q) => q.ms > LONG);
      const row = { name, round, n: pics.length, mid: mid(pics.map((q) => q.ms)), slow: mid(pics.map((q) => q.ms), 0.95), worst: Math.max(...pics.map((q) => q.ms)), long: long.length, holds: holds.length, much: much.length, saved: saved.length, share: long.reduce((s, q) => s + q.gc, 0) / Math.max(1e-9, long.reduce((s, q) => s + q.ms, 0)) };
      rows.push(row);
      Object.assign(total, { n: total.n + pics.length, long: total.long + long.length, holds: total.holds + holds.length, much: total.much + much.length, saved: total.saved + saved.length, ms: total.ms + long.reduce((s, q) => s + q.ms, 0), gc: (total.gc ?? 0) + long.reduce((s, q) => s + q.gc, 0), gapLong: total.gapLong + gl.length, gapHolds: total.gapHolds + gl.filter((q) => q.gc > 0.5).length });
      console.log(`  ${pics.length} pictures (of ${sky.marks.length} marks): middle ${row.mid.toFixed(1)} ms, 1 in 20 over ${row.slow.toFixed(1)}, worst ${row.worst.toFixed(1)}`);
      console.log(`  over ${LONG} ms: ${long.length}; with a clearing in them ${holds.length}, a third or more of it clearing ${much.length}, under ${LONG} without it ${saved.length}; clearing is ${(100 * row.share).toFixed(0)}% of their time`);
      console.log(`  from picture to picture over ${LONG} ms: ${gl.length}, with a clearing on the sky's thread ${gl.filter((q) => q.gc > 0.5).length}`);
      console.log(`  the ten longest (ms, of it clearing): ${[...pics].sort((a, b) => b.ms - a.ms).slice(0, 10).map((q) => `${q.ms.toFixed(0)}/${q.gc.toFixed(1)}`).join('  ')}`);
      const names = {}; for (const c of sky.clears) { const q = (names[c.name] ??= [0, 0, 0]); q[0] += 1; q[1] += (c.to - c.from) / 1000; q[2] = Math.max(q[2], (c.to - c.from) / 1000); }
      console.log(`  its clearings by kind (times, ms, longest): ${Object.entries(names).sort((a, b) => b[1][1] - a[1][1]).slice(0, 7).map(([k, [n, ms, most]]) => `${k} ${n}/${ms.toFixed(0)}/${most.toFixed(1)}`).join('  ')}`);
      for (const t of threads.filter((q) => q.minor.length + q.major.length > 0)) console.log(`  thread ${t.k} ${t.name}${t === sky ? ' = THE SKY' : ''}: ${t.rate === null ? '?' : t.rate.toFixed(1)} MB a second; small clearings ${t.minor.length} (${t.minor.reduce((a, b) => a + b, 0).toFixed(0)} ms, longest ${Math.max(0, ...t.minor).toFixed(1)}), large ${t.major.length} (${t.major.reduce((a, b) => a + b, 0).toFixed(0)} ms, longest ${Math.max(0, ...t.major).toFixed(1)})`);
      const failed = await p.page.evaluate(() => window.__failed ?? null); if (failed !== null) throw new Error(failed);
    } catch (e) { console.log(`\n== ${name}, round ${round + 1}: RED ${String(e.stack).slice(0, 400)}`); process.exitCode = 1; } finally { await browser.close(); }
  }
  console.log(`\nALL: ${total.n} pictures, over ${LONG} ms ${total.long}: a clearing in ${total.holds} (${Math.round((100 * total.holds) / Math.max(1, total.long))}%), a third or more of it clearing in ${total.much}, ${total.saved} would be under ${LONG} without it; clearing is ${((100 * (total.gc ?? 0)) / Math.max(1, total.ms)).toFixed(1)}% of their time. Picture to picture over ${LONG} ms: ${total.gapLong}, with a clearing ${total.gapHolds}`);
  fs.mkdirSync('Temp/shots', { recursive: true }); fs.writeFileSync('Temp/shots/rubbish-trace.json', JSON.stringify({ total, rows }, null, 1));
}

/* ---- quick code thrown away ---- */
async function thrown() {
  const give = () => { const room = new ArrayBuffer(64), one = new Uint8Array(room), two = new Uint32Array(room, 32, 4); one[0] = two.length; structuredClone(room, { transfer: [room] }); globalThis.__given = true; };
  // (Its clock and the log's are laid on each other by one piece thrown away on purpose.)
  const mark = () => { const f = new Function('o', `${'\n'.repeat(99990)}return o.a + 1;`); let z = 0; for (let k = 0; k < 400000; k += 1) z += f({ a: k }); const t0 = performance.now(); while (performance.now() - t0 < 60); for (let k = 0; k < 400000; k += 1) z += f({ a: k }); const at = performance.now(); f({ b: 1, a: 'x' }); globalThis.__z = z; return at; };
  const flush = () => { let z = 0; for (let k = 0; k < 500; k += 1) { const f = new Function('o', `return o.a + ${k};\n//# sourceURL=fillofours.js`); for (let n = 0; n < 30000; n += 1) z += f({ a: n }); f({ b: 1, a: 'x' }); } globalThis.__z = z; };
  for (let round = 0; round < Number(opt.rounds ?? 3); round += 1) for (const how of round % 2 ? ['given', 'as it is'] : ['as it is', 'given']) {
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'v8-')), browser = await launch(['--no-sandbox', `--js-flags=--log-deopt --logfile=${dir}/v8.log`]);
    try {
      const p = await open(browser, how === 'given' ? give : () => {}), legs = [], leg = async (name, act) => { const from = await p.sky.evaluate(() => performance.now()); await act(); legs.push([name, from]); };
      legs.push(['the page opens', 0]); await sleep(12_000);
      await leg('into a galaxy', async () => { await p.dive(); await p.until((s) => s.rung === 'galaxy'); await sleep(12_000); });
      await leg('to a sun', async () => { await p.go(who.sun, -1); await p.until((s) => s.sun === who.sun && s.arrive >= 1); await sleep(6000); });
      await leg('down to a world', async () => { await p.go(who.sun, who.planet); await p.until((s) => s.on === who.planet && s.arrive >= 1); await sleep(1500); await p.roll(50, -100, 220); await sleep(6000); });
      const pics = await p.sky.evaluate(() => globalThis.__pics), given = await p.sky.evaluate(() => globalThis.__given === true), at = await p.sky.evaluate(mark); await p.sky.evaluate(flush); await sleep(500); await browser.close();
      const logs = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter((l) => l.startsWith('code-deopt,')).map((l) => ({ t: Number(l.split(',')[1]) / 1000, why: l.split(',').pop().replace(/"/g, ''), ours: /<[^>]*:9999\d:/.test(l) }))), marked = logs.find((l) => l.some((d) => d.ours)), mine = marked ?? [...logs].sort((a, b) => b.length - a.length)[0];
      const end = marked?.find((d) => d.ours).t ?? at; if (marked === undefined) console.log(`THROWN ${how}: NO MARK, so the longest log is taken and its clock for the thread's own (${logs.map((l) => l.length).join('+')} lines)`);
      const off = at - end, list = mine.filter((d) => !d.ours && d.t < end - 1).map((d) => ({ ...d, t: d.t + off })), rows = pics.map(([a, b], k) => { const own = list.filter((d) => d.t >= a - 0.3 && d.t <= b + 0.3); return { k, a, ms: b - a, n: own.length, cell: own.filter((d) => /property cell/.test(d.why)).length, map: own.filter((d) => /wrong map/.test(d.why)).length, own, leg: legs.filter(([, from]) => from <= a).at(-1)[0] }; });
      console.log(`\nTHROWN ${how}${given ? ' (given)' : ''}, round ${round + 1}: ${pics.length} pictures, ${list.length} pieces thrown away (before the first picture ${list.filter((d) => d.t < pics[0][0]).length})`);
      for (const [name] of legs) { const own = rows.filter((r) => r.leg === name), s = own.map((r) => r.ms); console.log(`THROWN ${how} | ${name}: ${own.length} pictures, over ${LONG}: ${s.filter((v) => v > LONG).length}, worst ${Math.max(0, ...s).toFixed(0)}; thrown away ${own.reduce((a, r) => a + r.n, 0)}`); }
      const said = (r) => { const by = new Map(); for (const d of r.own) by.set(d.why, (by.get(d.why) ?? 0) + 1); return `picture ${r.k} at ${(r.a / 1000).toFixed(1)} s (${r.leg}) ${r.ms.toFixed(0)} ms: ${r.n}${r.n ? ` = ${[...by].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w, n]) => `${n} ${w}`).join(', ')}` : ''}`; };
      for (const r of [...rows].sort((a, b) => b.cell - a.cell).slice(0, 2).filter((r) => r.cell > 4)) console.log(`THROWN ${how} |   THE FIRST KIND: ${said(r)}`);
      for (const r of [...rows].sort((a, b) => b.n - a.n).slice(0, 6)) console.log(`THROWN ${how} |   most thrown away: ${said(r)}`);
      for (const r of [...rows].sort((a, b) => b.ms - a.ms).slice(0, 8)) console.log(`THROWN ${how} |   longest: ${said(r)}`);
    } catch (e) { console.log(`THROWN ${how}, round ${round + 1}: RED ${String(e.stack).slice(0, 500)}`); process.exitCode = 1; } finally { await browser.close().catch(() => {}); }
  }
}

/* ---- the ground's helpers ---- */
async function helpers() {
  const watch = () => { const Real = self.Worker; if (typeof Real !== 'function' || self.__help !== undefined) return; self.__help = []; self.__Real = Real; self.Worker = class extends Real { constructor(url, ...r) { const born = performance.now(); super(url, ...r); const me = (this.me = { url: String(url), born }); self.__help.push(me); this.addEventListener('message', (e) => { const at = performance.now(), k = e.data?.type; me.word ??= at; if (k === 'ready') me.ready ??= at; if (k === 'net') me.net ??= at; if (k === 'done') me.done ??= at; if (k === 'failed') me.failed = at; }); this.addEventListener('error', () => { me.failed = performance.now(); }); } postMessage(m, ...r) { const at = performance.now(), k = m?.type; if (k === 'init' && m.world !== undefined && m.net !== undefined) { me_(this).ground = true; me_(this).init ??= at; self.__init = m; } if (k === 'rivers') me_(this).rivers ??= at; if (k === 'job') { me_(this).job ??= at; me_(this).jobs = (me_(this).jobs ?? 0) + 1; } return super.postMessage(m, ...r); } terminate() { me_(this).ended = performance.now(); return super.terminate(); } }; function me_(w) { return w.me; } };
  const private_ = () => { let sum = 0; for (const pid of fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d))) { try { if (!/--type=renderer/.test(fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'))) continue; const s = fs.readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8'); for (const [, kb] of s.matchAll(/^Private_\w+:\s+(\d+) kB/gm)) sum += Number(kb) / 1024; } catch { /* gone */ } } return sum; };
  const rows = [], say = (what, l) => { const pairs = []; for (const h of l) { const p = pairs.find((q) => Math.abs(q[0].born - h.born) < 60 && q.length < 2); if (p) p.push(h); else pairs.push([h]); } for (const p of pairs) { const from = Math.min(...p.map((h) => h.born)), of = (k, pick) => { const v = p.map((h) => h[k]).filter((x) => x !== undefined); return v.length ? pick(...v) - from : null; }, r = { what, word: of('word', Math.min), both: p.every((h) => h.ready !== undefined) ? of('ready', Math.max) : null, rivers: of('net', Math.min), first: of('done', Math.min), sent: of('job', Math.min), jobs: p.reduce((a, h) => a + (h.jobs ?? 0), 0), stood: of('ended', Math.max), failed: p.some((h) => h.failed !== undefined) }; rows.push(r); console.log(`HELPERS ${what}: first word ${show(r.word)}, both ready ${show(r.both)}, the river net back ${show(r.rivers)}, first piece sent ${show(r.sent)}, first piece back ${show(r.first)}; ${r.jobs} pieces${r.stood === null ? '' : `, ended after ${(r.stood / 1000).toFixed(1)} s`}${r.failed ? ', FAILED' : ''}`); } }, show = (v) => (v === null ? '-' : `${v.toFixed(0)} ms`);
  for (let round = 0; round < Number(opt.rounds ?? 3); round += 1) {
    const browser = await launch();
    try {
      const p = await open(browser, watch, false); let sky = p.sky;
      for (const load of ['the page opened for the first time', 'the page loaded again']) {
        if (load !== 'the page opened for the first time') { await p.page.reload({ waitUntil: 'load', timeout: 120_000 }); await p.page.waitForSelector('.backdrop-canvas', { timeout: 40_000 }); sky = null; for (let n = 0; n < 100 && sky === null; n += 1) { for (const w of p.page.workers()) if (await w.evaluate(() => globalThis.__h !== undefined).catch(() => false)) sky = w; await sleep(400); } if (sky === null) throw new Error('no sky after the reload'); }
        const see = () => sky.evaluate(() => { const h = globalThis.__h, v = h.state.galaxy?.visit ?? null; return { rung: h.state.rung, on: v?.planet ?? null, arrive: v?.arrive ?? null }; }), until = async (good, tries = 80) => { for (let n = 0; n < tries; n += 1) { if (good(await see())) return true; await sleep(300); } return false; }, log = () => sky.evaluate(() => self.__help.filter((h) => h.ground));
        await sleep(5000); await sky.evaluate((dot) => globalThis.__h.dive(dot), who.dot); if (!(await until((s) => s.rung === 'galaxy'))) throw new Error('no galaxy'); await sleep(2500);
        let had = 0, turn = 0; for (const planet of [who.planet, 0, 1, 2, 3, 4, 5, who.planet]) { if (turn >= 3) break; if (turn > 0 && planet === who.planet && had === 0) continue; await sky.evaluate(([a, b]) => globalThis.__h.go(a, b), [who.sun, planet]).catch(() => {}); if (!(await until((s) => s.on === planet && s.arrive >= 1, 40))) continue; await sleep(800); for (let n = 0; n < 24; n += 1) { await p.page.mouse.wheel(0, -100); await sleep(160); } await sleep(2500);
          await sky.evaluate(([a]) => globalThis.__h.go(a, -1), [who.sun]); await until((s) => s.on !== planet && s.arrive >= 1, 40); await sleep(6000); const all = await log(); if (all.length > had) { turn += 1; say(`round ${round + 1}, ${load}, start ${turn}`, all.slice(had)); had = all.length; } }
        if (load === 'the page loaded again' && round === 0) { const n = 8, was = private_(), ok = await sky.evaluate(async (many) => { const url = self.__help.find((h) => h.ground)?.url, init = self.__init; if (url === undefined || init === undefined) return null; self.__idle = []; const t0 = performance.now(); for (let k = 0; k < many; k += 1) { const w = new self.__Real(url); self.__idle.push(w); await new Promise((go, no) => { w.onmessage = (e) => { if (e.data?.type === 'ready') go(); }; w.onerror = () => no(new Error('it broke')); w.postMessage(init); setTimeout(go, 20_000); }); } return { each: (performance.now() - t0) / many, url }; }, n); await sleep(4000); const is = private_(); await sky.evaluate(() => { for (const w of self.__idle ?? []) w.terminate(); }); await sleep(4000); const after = private_(); if (ok !== null) console.log(`HELPERS standing idle: ${n} more of them, each holding a world and its net, one after the other ready in ${ok.each.toFixed(0)} ms each: ${((is - was) / n).toFixed(1)} MB each (the page's own memory ${was.toFixed(0)} -> ${is.toFixed(0)}, and ${after.toFixed(0)} once they are ended); so two take ${((2 * (is - was)) / n).toFixed(0)} MB`); }
      }
    } catch (e) { console.log(`HELPERS round ${round + 1}: RED ${String(e.stack).slice(0, 400)}`); process.exitCode = 1; } finally { await browser.close(); }
  }
  for (const [word, pick] of [['the very first start', (r) => /first time, start 1/.test(r.what)], ['later starts on the same page', (r) => /start [23]/.test(r.what)], ['the first start on a page loaded again', (r) => /again, start 1/.test(r.what)]]) { const l = rows.filter(pick), v = (k) => l.map((r) => r[k]).filter((x) => x !== null); if (l.length) console.log(`HELPERS TOGETHER, ${word} (${l.length}): both ready ${mid(v('both')).toFixed(0)} ms in the middle, ${Math.max(...v('both')).toFixed(0)} at the most; first piece back ${mid(v('first')).toFixed(0)}, ${Math.max(...v('first')).toFixed(0)} at the most`); }
}

/* ---- what holds them ---- */
/** Where a function of ours stands: by its name, in the sky's own files. */
const WHERE = new Map();
(function walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const file = path.join(dir, e.name); if (e.isDirectory()) walk(file); else if (/\.ts$/.test(e.name)) for (const [, a, b] of fs.readFileSync(file, 'utf8').matchAll(/(?:function\*?\s+(\w+)\s*[(<]|(?:const|let)\s+(\w+)\s*(?::[^=\n]+)?=\s*(?:function|\([^\n]*=>|\w+\s*=>))/g)) { const k = a ?? b, at = file.replace(/\\/g, '/').replace('app/lib/backdrops/', ''); if (!WHERE.has(k)) WHERE.set(k, new Set()); WHERE.get(k).add(at); } } })('app/lib/backdrops');
const placed = (name) => { const at = WHERE.get(name) ?? WHERE.get(name.replace(/\d+$/, '')); return at === undefined ? name : `${name} (${[...at].slice(0, 2).join(' | ')}${at.size > 2 ? ' ...' : ''})`; };
/** The samples of one thread: [time in us, the way down to the running function]. */
function samplesOf(events, pid, tid) {
  const begun = events.filter((e) => e.name === 'Profile' && e.pid === pid && e.tid === tid);
  const out = [];
  for (const p of begun) {
    const nodes = new Map(); let at = p.args.data.startTime;
    for (const c of events.filter((e) => e.name === 'ProfileChunk' && e.pid === pid && e.id === p.id).sort((a, b) => a.ts - b.ts)) {
      const { cpuProfile = {}, timeDeltas = [] } = c.args.data;
      for (const n of cpuProfile.nodes ?? []) nodes.set(n.id, { name: n.callFrame.functionName || '(no name)', up: n.parent ?? null });
      (cpuProfile.samples ?? []).forEach((id, k) => { at += timeDeltas[k] ?? 0; out.push([at, id]); });
    }
    const ways = new Map(), way = (id) => { if (ways.has(id)) return ways.get(id); const n = nodes.get(id); const w = n === undefined ? [] : [...(n.up === null ? [] : way(n.up)), n.name]; ways.set(id, w); return w; };
    for (const s of out) if (typeof s[1] === 'number') s[1] = way(s[1]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
/** Who works while the sky's thread wants to: ms of its own clock each other thread spent in these stretches, by its name (a thread's outermost pieces of work only). */
function others(events, sky, stretches) {
  const names = new Map(events.filter((e) => e.name === 'thread_name').map((e) => [`${e.pid}/${e.tid}`, e.args.name])), procs = new Map(events.filter((e) => e.name === 'process_name').map((e) => [e.pid, e.args.name])), by = new Map(), ends = new Map();
  for (const e of events.filter((q) => q.ph === 'X' && q.dur > 0).sort((a, b) => a.ts - b.ts || b.dur - a.dur)) {
    const k = `${e.pid}/${e.tid}`; if (k === sky || e.ts < (ends.get(k) ?? 0)) continue; ends.set(k, e.ts + e.dur);
    const share = (e.tdur ?? e.dur) / e.dur; let much = 0; for (const [a, b] of stretches) { if (b <= e.ts) continue; if (a >= e.ts + e.dur) break; much += Math.min(b, e.ts + e.dur) - Math.max(a, e.ts); }
    if (much > 0) { const n = `${procs.get(e.pid) ?? '?'}: ${(names.get(k) ?? '?').replace(/\d+$/, '')}`; by.set(n, (by.get(n) ?? 0) + (much * share) / 1000); }
  }
  return [...by].sort((a, b) => b[1] - a[1]);
}
/** The system's own account (Linux): processor seconds of every thread of every program, by name. It sees the threads the browser's trace doesn't name: those that draw in software where there is no graphics card. */
function account() {
  const by = new Map();
  if (process.platform !== 'linux') return by;
  for (const pid of fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d))) { try { const args = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'), kind = /chrome/.test(args) ? `chrome ${args.match(/--type=([\w-]+)/)?.[1] ?? 'browser'}` : args.split('\0')[0].split('/').pop() || '(system)'; for (const tid of fs.readdirSync(`/proc/${pid}/task`)) { const s = fs.readFileSync(`/proc/${pid}/task/${tid}/stat`, 'utf8'), end = s.lastIndexOf(')'), v = s.slice(end + 2).split(' '), k = `${kind}: ${s.slice(s.indexOf('(') + 1, end).replace(/[\d/]+$/, '')}`; by.set(k, (by.get(k) ?? 0) + (Number(v[11]) + Number(v[12])) / 100); } } catch { /* gone meanwhile */ } }
  return by;
}
async function why() {
  const causes = new Map(), hard = new Map(), all = { n: 0, long: 0, gc: 0, wait: 0, ms: 0 };
  for (let round = 0; round < Number(opt.rounds ?? 3); round += 1) for (const [name, [way, act]] of Object.entries(STAGES)) {
    if (opt.only && !opt.only.split(',').some((one) => name.includes(one))) continue;
    const browser = await launch();
    try {
      const p = await open(browser);
      await way(p);
      await browser.startTracing(p.page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'disabled-by-default-v8.cpu_profiler', 'disabled-by-default-v8.compile', 'blink.user_timing', 'toplevel'] });
      const had = account(), begun = Date.now();
      await act(p);
      const has = account(), took = (Date.now() - begun) / 1000, users = [...has].map(([k, v]) => [k, (v - (had.get(k) ?? 0)) / took]).sort((a, b) => b[1] - a[1]);
      const buffer = await browser.stopTracing(), events = JSON.parse(buffer.toString()).traceEvents, sky = read(buffer).reduce((a, t) => (t.marks.length > (a?.marks.length ?? 0) ? t : a), null);
      console.log(`\n== ${name}, round ${round + 1} -> ${JSON.stringify(await p.see())}${p.errors.length ? ` ERRORS ${p.errors.slice(0, 2)}` : ''}`);
      if (users.length) console.log(`  the ${require('node:os').cpus().length} processors by the system's own account: ${users.reduce((s, [, v]) => s + v, 0).toFixed(2)} busy: ${users.slice(0, 9).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`);
      if (sky === null) { console.log('  no picture in the trace'); process.exitCode = 1; continue; }
      const [pid, tid] = sky.k.split('/').map(Number), samples = samplesOf(events, pid, tid), builds = events.filter((e) => e.pid === pid && e.tid === tid && e.ph === 'X' && /^V8\.(?!GC)|^v8\.compile/.test(e.name) && !/background|concurrent/i.test(e.name)).map((e) => [e.ts, e.ts + (e.dur ?? 0), e.name]);
      const ranges = sky.clears.map((c) => [c.from, c.to]), held = (list, a, b) => union(list.filter(([x, y]) => y > a && x < b).map(([x, y]) => [Math.max(x, a), Math.min(y, b)])) / 1000;
      const pics = sky.marks.map((at) => sky.tasks.filter((e) => e.ts <= at && e.ts + e.dur >= at).sort((a, b) => b.dur - a.dur)[0]).filter(Boolean).map((t) => ({ from: t.ts, to: t.ts + t.dur, ms: t.dur / 1000, own: t.tdur === undefined ? null : t.tdur / 1000, gc: held(ranges, t.ts, t.ts + t.dur), jit: held(builds, t.ts, t.ts + t.dur), of: new Map(), self: new Map(), n: 0, ways: [] }));
      let k = 0;
      for (const [at, w] of samples) { while (k < pics.length && pics[k].to < at) k += 1; const q = pics[k]; if (q === undefined || at < q.from) continue; q.n += 1; q.ways.push(w); for (const one of new Set(w)) q.of.set(one, (q.of.get(one) ?? 0) + 1); const last = w.at(-1); q.self.set(last, (q.self.get(last) ?? 0) + 1); }
      const long = pics.filter((q) => q.ms > LONG && q.n > 5), short = pics.filter((q) => q.ms <= LONG && q.n > 0), mean = (list, f) => (list.length === 0 ? 0 : list.reduce((s, q) => s + f(q), 0) / list.length);
      const waits = long.filter((q) => q.own !== null).map((q) => q.ms - q.own);
      Object.assign(all, { n: all.n + pics.length, long: all.long + long.length, gc: all.gc + long.reduce((s, q) => s + q.gc, 0), wait: all.wait + waits.reduce((a, b) => a + b, 0), ms: all.ms + long.reduce((s, q) => s + q.ms, 0), jit: (all.jit ?? 0) + long.reduce((s, q) => s + q.jit, 0) });
      console.log(`  ${pics.length} pictures, middle ${mid(pics.map((q) => q.ms)).toFixed(1)} ms; over ${LONG}: ${long.length}, ${mean(long, (q) => q.ms).toFixed(1)} ms each, of it waiting for a processor ${waits.length ? (waits.reduce((a, b) => a + b, 0) / waits.length).toFixed(1) : '?'}, clearing ${mean(long, (q) => q.gc).toFixed(1)}, getting code ready ${mean(long, (q) => q.jit).toFixed(1)}; samples ${samples.length}`);
      const worked = pics.filter((q) => q.own !== null && q.own > LONG), restless = short.filter((q) => q.own !== null);
      Object.assign(all, { worked: (all.worked ?? 0) + worked.length, shortMs: (all.shortMs ?? 0) + restless.reduce((s, q) => s + q.ms, 0), shortWait: (all.shortWait ?? 0) + restless.reduce((s, q) => s + q.ms - q.own, 0) });
      console.log(`  by their own work over ${LONG} ms: ${worked.length}; the others wait ${((100 * restless.reduce((s, q) => s + q.ms - q.own, 0)) / Math.max(1, restless.reduce((s, q) => s + q.ms, 0))).toFixed(0)}% of their time`);
      if (long.length === 0) continue;
      for (const q of [...worked].sort((a, b) => b.own - a.own).slice(0, 3)) { const c = new Map(); for (const [a, b, n] of builds) if (b > q.from && a < q.to) { const v = c.get(n) ?? [0, 0]; v[0] += 1; v[1] += (Math.min(b, q.to) - Math.max(a, q.from)) / 1000; c.set(n, v); } console.log(`  the engine's own work in one of ${q.own.toFixed(0)} ms: ${[...c].sort((a, b) => b[1][1] - a[1][1]).slice(0, 8).map(([n, [k2, ms]]) => `${n} ${k2} times ${ms.toFixed(0)} ms`).join(', ')}`); }
      const span = long.reduce((s, q) => s + q.ms, 0); console.log(`  who else works in the long ones (processors, on average): the sky itself ${(long.reduce((s, q) => s + (q.own ?? q.ms), 0) / span).toFixed(2)}, ${others(events, sky.k, long.map((q) => [q.from, q.to])).slice(0, 8).map(([n, ms]) => `${n} ${(ms / span).toFixed(2)}`).join(', ')}`);
      // What the long ones have more of, by the time a function and all it calls take (ms a picture).
      const per = (q, one) => ((q.of.get(one) ?? 0) / q.n) * q.ms, names = new Set(long.flatMap((q) => [...q.of.keys()]));
      const more = [...names].map((one) => [one, mean(long, (q) => per(q, one)), mean(short, (q) => per(q, one))]).sort((a, b) => b[1] - b[2] - (a[1] - a[2]));
      console.log(`  more in the long ones (ms a picture, long / others): ${more.filter(([one]) => !/^\((root|program)\)$/.test(one)).slice(0, 14).map(([one, a, b]) => `${placed(one)} ${a.toFixed(1)}/${b.toFixed(1)}`).join(';  ')}`);
      const selves = new Set(long.flatMap((q) => [...q.self.keys()])), own = (q, one) => ((q.self.get(one) ?? 0) / q.n) * q.ms;
      console.log(`  itself running (long / others): ${[...selves].map((one) => [one, mean(long, (q) => own(q, one)), mean(short, (q) => own(q, one))]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([one, a, b]) => `${placed(one)} ${a.toFixed(1)}/${b.toFixed(1)}`).join(';  ')}`);
      // Each long one's cause: down the way that holds half of it or more, to the last function that does.
      for (const q of long) {
        let ways = q.ways, depth = 0, cause = '(spread)', trail = [];
        for (;;) { const c = new Map(); for (const w of ways) if (w[depth] !== undefined) c.set(w[depth], (c.get(w[depth]) ?? 0) + 1); const [one, much] = [...c].sort((a, b) => b[1] - a[1])[0] ?? [null, 0]; if (one === null || much < q.n / 2) break; cause = one; trail.push(one); ways = ways.filter((w) => w[depth] === one); depth += 1; }
        const next = new Map(); for (const w of ways) next.set(w[depth] ?? '(itself)', (next.get(w[depth] ?? '(itself)') ?? 0) + 1);
        q.cause = cause; q.trail = trail.slice(-3).join(' > '); q.next = [...next].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([one, n]) => `${one} ${Math.round((100 * n) / q.n)}%`).join(', ');
        const key = `${name} | ${cause}`, c = causes.get(key) ?? { n: 0, ms: 0, most: 0, gc: 0, wait: 0, next: q.next }; c.n += 1; c.ms += q.ms; if (q.ms > c.most) { c.most = q.ms; c.next = q.next; } c.gc += q.gc; c.wait += q.own === null ? 0 : q.ms - q.own; causes.set(key, c);
        if (q.own !== null && q.own > LONG) { const h = hard.get(key) ?? { n: 0, own: 0, most: 0, jit: 0, next: q.next }; h.n += 1; h.own += q.own; h.jit += q.jit; if (q.own > h.most) { h.most = q.own; h.next = `${q.trail} [${q.next}]`; } hard.set(key, h); }
      }
      for (const q of [...long].sort((a, b) => b.ms - a.ms).slice(0, 5)) console.log(`  ${q.ms.toFixed(0)} ms (waiting ${q.own === null ? '?' : (q.ms - q.own).toFixed(0)}, clearing ${q.gc.toFixed(1)}, code ${q.jit.toFixed(1)}): ${q.trail} [${q.next}]`);
    } catch (e) { console.log(`\n== ${name}, round ${round + 1}: RED ${String(e.stack).slice(0, 500)}`); process.exitCode = 1; } finally { await browser.close(); }
  }
  console.log(`\nALL: ${all.n} pictures, over ${LONG} ms ${all.long}; of their time clearing ${((100 * all.gc) / Math.max(1, all.ms)).toFixed(1)}%, waiting for a processor ${((100 * all.wait) / Math.max(1, all.ms)).toFixed(1)}%, getting code ready ${((100 * (all.jit ?? 0)) / Math.max(1, all.ms)).toFixed(1)}%; the other pictures wait ${((100 * all.shortWait) / Math.max(1, all.shortMs)).toFixed(1)}% of theirs; over ${LONG} ms by their own work ${all.worked}\nBY THEIR OWN WORK (how often, ms of its own clock in the middle, the longest, of it getting code ready)\n${[...hard].sort((a, b) => b[1].own - a[1].own).slice(0, 25).map(([key, h]) => `${String(h.n).padStart(4)} x ${(h.own / h.n).toFixed(0).padStart(4)} ms, longest ${h.most.toFixed(0).padStart(4)}, code ${(h.jit / h.n).toFixed(0).padStart(3)}  ${key.split(' | ')[0].padEnd(20)} ${placed(key.split(' | ')[1])}  ${h.next}`).join('\n')}\nCAUSES (the last function that holds half the picture; how often, ms in the middle, the longest, waiting, clearing; what it does then)`);
  for (const [key, c] of [...causes].sort((a, b) => b[1].ms - a[1].ms).slice(0, 40)) console.log(`${String(c.n).padStart(4)} x ${(c.ms / c.n).toFixed(0).padStart(4)} ms, longest ${c.most.toFixed(0).padStart(4)}, waiting ${(c.wait / c.n).toFixed(0).padStart(3)}, clearing ${(c.gc / c.n).toFixed(1).padStart(4)}  ${key.split(' | ')[0].padEnd(20)} ${placed(key.split(' | ')[1])}  [${c.next}]`);
}

/* ---- who makes it ---- */
async function debuggerOf() {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(), ws = new WebSocket(webSocketDebuggerUrl), waits = new Map(), attached = [];
  let id = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { id += 1; waits.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const more = (s) => send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, s).catch(() => {});
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id !== undefined) { const [ok, no] = waits.get(m.id) ?? []; waits.delete(m.id); if (m.error) no?.(new Error(m.error.message)); else ok?.(m.result); return; } if (m.method === 'Target.attachedToTarget') { attached.push({ session: m.params.sessionId, type: m.params.targetInfo.type, url: m.params.targetInfo.url }); void more(m.params.sessionId); } if (m.method === 'Target.detachedFromTarget') { const at = attached.findIndex((a) => a.session === m.params.sessionId); if (at >= 0) attached.splice(at, 1); } };
  const { targetInfos } = await send('Target.getTargets');
  for (const t of targetInfos.filter((q) => q.type === 'page' && q.url.includes(String(PORT)))) await send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
  await sleep(1500);
  return { send, attached, close: () => ws.close() };
}
const chunks = new Map();
/** Which file of ours a place in a built chunk is of: the last module begun before it. */
async function fileOf(url, line) {
  if (!/^http/.test(url)) return url === '' ? '(the engine)' : url.slice(-60);
  if (!chunks.has(url)) { const text = await (await fetch(url)).text(), at = []; text.split('\n').forEach((l, n) => { const m = l.match(/"\[project\]\/([^"\s]+)[^"]*"/); if (m && !/^\s*(var|const|let|__turbopack_context__\.[a-z])/.test(l.slice(0, 40)) ) at.push([n, m[1]]); }); chunks.set(url, at); }
  let name = url.split('/').pop(); for (const [n, f] of chunks.get(url)) { if (n > line) break; name = f; }
  return name.replace(/^app\/lib\/backdrops\//, '');
}
async function heap() {
  const all = new Map(), said = [];
  for (const [name, [way, act]] of Object.entries(STAGES)) {
    if (opt.only && !opt.only.split(',').some((one) => name.includes(one))) continue;
    const browser = await launch([`--remote-debugging-port=${DEBUG}`]);
    try {
      const p = await open(browser);
      await way(p);
      const d = await debuggerOf(), on = [];
      for (const t of [...d.attached]) { try { await d.send('HeapProfiler.enable', {}, t.session); await d.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }, t.session); on.push(t); } catch (e) { console.log(`  (${t.type}: ${e.message})`); } }
      const from = Date.now();
      await act(p);
      const s = (Date.now() - from) / 1000;
      console.log(`\n== ${name}: ${JSON.stringify(await p.see())}, ${s.toFixed(0)} s, ${on.length} threads`);
      for (const t of on) {
        const { profile } = await d.send('HeapProfiler.stopSampling', {}, t.session).catch(() => ({ profile: null }));
        if (profile === null) continue;
        const sums = new Map(), walk = async (node) => { const { functionName, url, lineNumber } = node.callFrame; if (node.selfSize > 0) { const k = `${functionName || '(no name)'} @ ${await fileOf(url, lineNumber)}`; sums.set(k, (sums.get(k) ?? 0) + node.selfSize); } for (const c of node.children) await walk(c); };
        await walk(profile.head);
        const whole = [...sums.values()].reduce((a, b) => a + b, 0) / 1e6 / s, isSky = [...sums.keys()].some((k) => /^(layThreads|drawSystems|stepOmega) @/.test(k)), title = t.type === 'page' ? 'the page' : isSky ? 'THE SKY' : `a helper (${[...sums.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-'})`;
        console.log(`  ${title}: ${whole.toFixed(2)} MB a second`);
        for (const [k, v] of [...sums].sort((a, b) => b[1] - a[1]).slice(0, isSky ? 16 : 5)) console.log(`     ${(v / 1e6 / s).toFixed(2).padStart(7)}  ${k}`);
        if (isSky) for (const [k, v] of sums) { const q = all.get(k) ?? {}; q[name] = v / 1e6 / s; all.set(k, q); }
        said.push({ name, title, whole, top: [...sums].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, v / 1e6 / s]) });
      }
      d.close();
    } catch (e) { console.log(`\n== ${name}: RED ${String(e.stack).slice(0, 500)}`); process.exitCode = 1; } finally { await browser.close(); }
  }
  const names = Object.keys(STAGES), sum = (q) => Object.values(q).reduce((a, b) => a + b, 0) / names.length;
  console.log(`\nTHE SKY'S THREAD, MB a second in the middle of all six stages, the thirty greatest\n   mean  ${names.map((n) => n.slice(0, 9).padStart(9)).join(' ')}`);
  for (const [k, q] of [...all].sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, 30)) console.log(`${sum(q).toFixed(2).padStart(7)}  ${names.map((n) => (q[n] ?? 0).toFixed(2).padStart(9)).join(' ')}  ${k}`);
  fs.mkdirSync('Temp/shots', { recursive: true }); fs.writeFileSync('Temp/shots/rubbish-heap.json', JSON.stringify(said, null, 1));
}

(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  await (mode === 'heap' ? heap() : mode === 'why' ? why() : mode === 'thrown' ? thrown() : mode === 'helpers' ? helpers() : trace());
  site.kill();
  process.exit(process.exitCode ?? 0);
})().catch((e) => { site.kill(); console.log('RED ' + e.stack); process.exit(1); });
