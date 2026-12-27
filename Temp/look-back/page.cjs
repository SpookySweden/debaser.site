/*
 * LOOK BACK in the page as it is served: a real build, mock data, a real mouse. `/forum?lookback=1`, a world's sky at 23:12, the mouse laid on one far galaxy: what it says, read off the page; then SHOW, the same large. And the page without the key: nothing of it.
 *   node Temp/look-back/page.cjs <out folder>          only on GitHub: before it builds, the sky's thread is told to leave its state where this can read it (after `Temp/near-ways/page.cjs`)
 */
const { spawn, spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub: it changes the files it stands in'); process.exit(1); }
const out = process.argv[2], who = { dot: 3167, sun: 11, planet: 1 } /* (a temperate world with a moon, of NEAR WAYS' cast) */, MINUTE = 23.2, CYCLE = 420, LENGTH = 3_600_000, PORT = 4573, CELL = 4;
const file = 'app/lib/backdrops/cyclical/dive.ts', was = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), head = 'export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {';
if (was.split(head).length !== 2) throw new Error('stepOmega has moved');
fs.writeFileSync(file, was.replace(head, `${head}
  (globalThis as unknown as { __look?: unknown }).__look = { on: LOOK_BACK.on, state, dive: (dot: number) => dive(state, dot, values, env), go: (k: number, p: number) => goTo(state.galaxy as StarState, k, galaxyValues(state, values), p), act: (a: string) => actOmega(state, a, values, env),
    // Every far galaxy that answers: its cell, its words, and how bright its cell is.
    far: () => { const g = state.galaxy; const px = g === null ? undefined : DRAWN_ON.get(g); if (g === null || px === undefined) return []; const all: { x: number; y: number; words: string; light: number }[] = []; for (let y = 1; y < env.h; y += 1) for (let x = 1; x < env.w; x += 1) { const c = px[y * env.w + x]; const light = Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255); if (light < 30 || light > 100 || [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, 5], [5, -5], [-5, -5]].some(([u, v]) => bodyUnder(g, x + u, y + v) !== null)) continue; const words = lightWords(state, g, x + 0.5, y + 0.5, values, env); if (words !== null) all.push({ x, y, words, light }); } return all; } };`));
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-3000)); console.log('RED it does not build'); process.exit(1); }
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' }), red = [];
const say = (ok, what) => { console.log(`${ok ? 'ok ' : 'RED'} ${what}`); if (!ok) red.push(what); };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const by = Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 60) * LENGTH - Date.now(), errors = [];
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  async function open(query) {
    const context = await browser.newContext({ viewport: { width: 600 * CELL, height: 323 * CELL } });
    await context.addInitScript(shift, by);
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.tour.v2', 'skipped'); sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          const kept = [];
          this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
          const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
          setTimeout(() => (window.__clockSet = true), 15_000);
        }
      };
    });
    await context.route((u) => u.hostname !== 'localhost', (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
    await page.goto(`http://localhost:${PORT}/forum${query}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    let sky = null;
    for (let n = 0; n < 80 && sky === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => globalThis.__look !== undefined).catch(() => false)) sky = w; await sleep(400); }
    if (sky === null) throw new Error('the sky never showed itself');
    const see = () => sky.evaluate(() => { const s = globalThis.__look.state, v = s.galaxy?.visit ?? null; return { rung: s.rung, arrive: v?.arrive ?? null }; });
    await sky.evaluate((dot) => globalThis.__look.dive(dot), who.dot);
    for (let n = 0; n < 60 && (await see()).rung !== 'galaxy'; n += 1) await sleep(500);
    await sky.evaluate(([k, p]) => globalThis.__look.go(k, p), [who.sun, who.planet]);
    for (let n = 0; n < 60 && !((await see()).arrive >= 1); n += 1) await sleep(500);
    await sleep(3000);
    return { page, sky, on: await sky.evaluate(() => globalThis.__look.on) };
  }
  const { page, sky, on } = await open('?lookback=1');
  say(on === true, 'the key in the address opens it on the sky\'s own thread');
  const corner = () => page.evaluate(() => document.querySelector('[data-cyclical-oldest]')?.textContent ?? null);
  const years = (w) => Number((/WAS ([\d.]+) BILLION YEARS AGO/.exec(w) ?? [])[1] ?? 0);
  // Turned till a good one stands clear, left of the middle so that its words have room: the older and the brighter the better.
  let best = null;
  for (let n = 0; n < 14; n += 1) {
    const all = await sky.evaluate(() => globalThis.__look.far());
    const good = all.filter((g) => g.x > 60 && g.x < 330 && g.y > 60 && g.y < 230 && Math.hypot(g.x - 300, g.y - 161) > 100 && years(g.words) >= 9).sort((a, b) => b.light - a.light);
    console.log(`turn ${n}: ${all.length} answer, ${good.length} good`);
    if (good.length > 0 && good[0].light >= 50) { best = good[0]; break; }
    await sky.evaluate(() => { for (let k = 0; k < 4; k += 1) globalThis.__look.act('left'); globalThis.__look.act('up'); });
    await sleep(1500);
  }
  say(best !== null, `one to point at: ${JSON.stringify(best)}`);
  const label = async () => { for (let n = 0; n < 12; n += 1) { const l = await page.evaluate(() => { const e = document.querySelector('[data-cyclical-label]'); if (e === null) return null; const r = e.getBoundingClientRect(); return { text: e.textContent, px: getComputedStyle(e).fontSize, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }); if (l !== null) return l; await sleep(200); } return null; };
  // (Its sky turns a little all the time: where it is now, asked again as the hand goes there.)
  const now = async () => { const all = await sky.evaluate(() => globalThis.__look.far()); return all.filter((g) => Math.hypot(g.x - best.x, g.y - best.y) < 12).sort((a, b) => Math.hypot(a.x - best.x, a.y - best.y) - Math.hypot(b.x - best.x, b.y - best.y))[0] ?? best; };
  const point = async () => { for (let n = 0; n < 6; n += 1) { best = await now(); await page.mouse.move((best.x + 0.5) * CELL, (best.y + 0.5) * CELL); const l = await label(); if (/^SEEN/.test(l?.text ?? '')) return l; await page.mouse.move(20, 20); } return label(); };
  const plain = await point();
  say(/^SEEN AS IT WAS [\d.]+ BILLION YEARS AGO\nTHE UNIVERSE WAS [\d.]+ (BILLION|MILLION) YEARS OLD$/.test(plain?.text ?? ''), `pointed at, it says ${JSON.stringify(plain)}`);
  say(/^THE OLDEST LIGHT HERE SET OFF/.test((await corner()) ?? ''), `the corner: ${await corner()}`);
  await page.screenshot({ path: path.join(out, 'pointed.png') });
  await page.keyboard.press('s'); await sleep(1500);
  await page.mouse.move(20, 20);
  const large = await point();
  say(/^SEEN AS IT WAS/.test(large?.text ?? '') && parseFloat(large.px) > parseFloat(plain?.px ?? 99), `in SHOW it says it larger: ${JSON.stringify(large)}`);
  await page.screenshot({ path: path.join(out, 'pointed-show.png') });
  fs.writeFileSync(path.join(out, 'pointed.json'), JSON.stringify({ best, plain, large }));
  await page.close();
  const without = await open('');
  say(without.on === false && (await without.sky.evaluate(() => globalThis.__look.far().length)) === 0 && (await without.page.evaluate(() => document.querySelector('[data-cyclical-oldest]'))) === null, 'without the key: off, no far galaxy answers, no line in the corner');
  say(errors.length === 0, `errors on the page: ${errors.slice(0, 3).join(' | ') || 'none'}`);
  await browser.close(); site.kill(); process.exit(red.length ? 1 : 0);
})().catch((e) => { site.kill(); console.log('RED ' + e.stack); process.exit(1); });
