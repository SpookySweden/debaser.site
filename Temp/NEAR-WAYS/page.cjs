/**
 * THE NEAR WAYS IN THE PAGE AS IT IS SERVED: a real build, mock data, a real mouse's wheel, one still for each roll (2400 x 1292: 600 x 323 dots). Proof that `ride.cjs` shows what a visitor sees.
 * PAGE=build: patch the files and build, no more. PAGE=ride: a ride on what is built already (several may share one build: PORT=<its own>). ASIDE=<cells>: the pointer rests so far beside the middle. TRACE: nothing but the numbers.
 *   node Temp/NEAR-WAYS/page.cjs <out folder> <case: young | middle | old> [rolls between two stills, 1]          only on GitHub: before it builds, the sky's thread is told to leave its state where this can read it
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub: it changes the files it stands in'); process.exit(1); }
const [out, which, every = '1'] = process.argv.slice(2);
const who = JSON.parse(fs.readFileSync(path.join(__dirname, 'cast', `${which}.json`), 'utf8'));
const MINUTE = { young: 21, middle: 28, old: 42 }[which], CYCLE = 420, LENGTH = 3_600_000, PORT = Number(process.env.PORT || 4571), MODE = process.env.PAGE || 'all', ASIDE = Number(process.env.ASIDE || 0) * 4;
if (MODE !== 'ride') {
const file = 'app/lib/backdrops/cyclical/dive.ts', was = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const head = 'export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {';
if (was.split(head).length !== 2) throw new Error('stepOmega has moved');
fs.writeFileSync(file, was.replace(head, `${head}\n  (globalThis as unknown as { __near?: unknown }).__near = { state, dive: (dot: number) => dive(state, dot, values, env), go: (k: number, p: number) => goTo(state.galaxy as StarState, k, galaxyValues(state, values), p) };`));
// (NEAR=1: the bench's switch on, in this copy alone.)
if (process.env.NEAR) { const near = 'app/lib/backdrops/starfieldplus/near-ways.ts', now = fs.readFileSync(near, 'utf8'), on = now.replace(/(NEAR_WAYS = \{\s*on: )false/, '$1true'); if (on === now) throw new Error('no switch'); fs.writeFileSync(near, on); }
}
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const built = MODE === 'ride' ? { status: 0 } : spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-3000)); console.log('RED it does not build'); process.exit(1); }
if (MODE === 'build') { console.log('built'); process.exit(0); }
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 2400, height: 1292 } });
  const by = Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 60) * LENGTH - Date.now();
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (e.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; });
        const kept = [];
        this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal, .cyclical-readout-label { visibility: hidden !important }' })));
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  let sky = null;
  for (let n = 0; n < 80 && sky === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => globalThis.__near !== undefined).catch(() => false)) sky = w; await sleep(400); }
  if (sky === null) throw new Error('the sky never showed itself');
  const see = () => sky.evaluate((p) => { const s = globalThis.__near.state, g = s.galaxy, v = g?.visit ?? null; return { rung: s.rung, sys: v?.system ?? null, off: (() => { const c = g?.camera, b = v !== null && v.planet >= 0 ? g.bodies?.[v.planet] : null; return c && b ? Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) : null; })(), road: s.road?.k ?? s.road?.at ?? g?.road?.k ?? null, on: v === null ? null : v.planet, zoom: v?.zoom ?? null, shown: v?.shown ?? null, arrive: v?.arrive ?? null, ...((x0, y0) => { if (v === null) return { x: null, y: null }; const here = v.system === p[1] ? [p[0]] : g.systems[v.system].planets.map((_, i) => i); const i = here.find((q) => Number.isFinite(g.pickX[q]) && g.pickX[q] > 4 && g.pickX[q] < 596 && g.pickY[q] > 4 && g.pickY[q] < 319 && Math.hypot(g.pickX[q] - x0, g.pickY[q] - y0) > 14); return i === undefined ? { x: null, y: null } : { x: g.pickX[i], y: g.pickY[i] }; })(g?.lastX?.[v?.system] ?? -99, g?.lastY?.[v?.system] ?? -99) }; }, [who.planet, who.sun]);
  await sky.evaluate((dot) => globalThis.__near.dive(dot), who.dot);
  for (let n = 0; n < 60 && (await see()).rung !== 'galaxy'; n += 1) await sleep(500);
  await sky.evaluate((k) => globalThis.__near.go(k, -1), who.sun);
  for (let n = 0; n < 60 && !((await see()).arrive >= 1); n += 1) await sleep(500);
  fs.mkdirSync(out, { recursive: true });
  // Out by the wheel to among the suns, then in: every still a real roll of a real mouse.
  await page.mouse.move(1200 + ASIDE, 646);
  // (By where it is, not by a count: a roll out carries as far as the way it is on lets it.)
  for (let n = 0; n < 60 && ((await see()).zoom ?? 0) < 9000; n += 1) { await page.mouse.wheel(0, 100); await sleep(n < 3 ? 600 : 260); }
  await sleep(1500);
  const list = [];
  let last = null, same = 0, count = 0;
  const still = async (name) => { const s = await see(); const f = `${which}-page-${String(count).padStart(3, '0')}.png`; await page.locator('.backdrop-canvas').first().screenshot({ path: path.join(out, f) }); list.push({ f, name, ...s }); console.log(f, name, JSON.stringify(s)); count += 1; };
  await still('among the suns');
  for (let n = 0; n < 130; n += 1) {
    const s = await see();
    console.log(`IN ${n} ${JSON.stringify({ sys: s.sys, on: s.on, zoom: s.zoom, shown: s.shown, arrive: s.arrive, rung: s.rung })}`);
    if (process.env.WHY) for (const w of await sky.evaluate(() => (globalThis.__why ?? []).splice(0))) console.log('WHY ' + JSON.stringify(w));
    if (s.rung !== 'galaxy') break;
    if (s.on < 0 && s.zoom <= 1.3 && s.x !== null && s.x > 4 && s.x < 596 && s.y > 4 && s.y < 319) await page.mouse.move(s.x * 4, s.y * 4);
    else if (s.on >= 0 || s.zoom > 1.05) await page.mouse.move(1200 + (s.on >= 0 ? 0 : ASIDE), 646);
    await page.mouse.wheel(0, -100);
    await sleep(Number(process.env.WAIT || 700));
    if ((n + 1) % Number(every) === 0) await still(`roll ${n + 1} in`);
    if (s.zoom === last) { if ((same += 1) > 4) break; } else same = 0;
    last = s.zoom;
  }
  // (BACK=1: and out again by the same wheel, the pointer resting where it is.)
  if (process.env.BACK) {
    last = null; same = 0;
    for (let n = 0; n < 130; n += 1) {
      const s = await see();
      console.log(`OUT ${n} ${JSON.stringify(s)}`);
      if (s.rung !== 'galaxy' || (s.on !== null && s.on < 0 && (s.zoom ?? 0) > 3000)) break;
      await page.mouse.wheel(0, 100);
      await sleep(Number(process.env.WAIT || 700));
      if ((n + 1) % Number(every) === 0) await still(`roll ${n + 1} out`);
      if (s.zoom === last) { if ((same += 1) > 60) break; } else same = 0;
      last = s.zoom;
    }
  }
  fs.writeFileSync(path.join(out, `${which}-page.json`), JSON.stringify(list, null, 1));
  const failed = await page.evaluate(() => window.__failed ?? null);
  await browser.close(); site.kill();
  if (failed !== null) errors.push(failed);
  console.log(errors.length ? `RED ${errors.slice(0, 4).join(' | ')}` : `ok ${count} stills from the built page`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { site.kill(); console.log('RED ' + e.stack); process.exit(1); });
