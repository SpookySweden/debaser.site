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
    far: () => { const g = state.galaxy; const px = g === null ? undefined : HAND.get(g)?.drawn; if (g === null || px === undefined) return []; const all: { x: number; y: number; words: string; light: number }[] = []; for (let y = 1; y < env.h; y += 1) for (let x = 1; x < env.w; x += 1) { const c = px[y * env.w + x]; const light = Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255); if (light < 30 || light > 100 || [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, 5], [5, -5], [-5, -5]].some(([u, v]) => bodyUnder(g, x + u, y + v) !== null)) continue; const off = farUnder(g, px, x + 0.5, y + 0.5, env); if (off === null) continue; const f = shareNow(state.cosmos, values), then = thenOf(f, off), words = then === null ? null : seenAsWords(f, then); if (words !== null) all.push({ x, y, words, light }); } return all; } };
  // (For the still alone: the sky held, so that the hand, the galaxy and its words are of one moment.)
  if ((globalThis as unknown as { __hold?: boolean }).__hold === true) return;`));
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
  await sky.evaluate(() => globalThis.__look.act('left'));
  const good = async () => (await sky.evaluate(() => globalThis.__look.far())).filter((g) => g.x > 376 && g.x < 432 && g.y > 62 && g.y < 250 && years(g.words) >= 8).sort((a, b) => b.light - a.light);
  for (let n = 0; n < 14; n += 1) {
    const list = await good();
    console.log(`turn ${n}: ${list.length} good`);
    if (list.length > 0 && list[0].light >= 50) { best = list[0]; break; }
    await sky.evaluate(() => { for (let k = 0; k < 4; k += 1) globalThis.__look.act('left'); globalThis.__look.act('up'); });
    await sleep(1500);
  }
  say(best !== null, `one to point at: ${JSON.stringify(best)}`);
  const label = async () => { for (let n = 0; n < 12; n += 1) { const l = await page.evaluate(() => { const e = document.querySelector('[data-cyclical-label]'); if (e === null) return null; const r = e.getBoundingClientRect(); return { text: e.textContent, px: getComputedStyle(e).fontSize, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }); if (l !== null) return l; await sleep(200); } return null; };
  // (The sky turns slowly by itself: seen twice, and the hand laid a little ahead of it, as a hand does; it passes under in the first half second, and is the one that is meant.)
  const where = async (from) => { const all = await sky.evaluate(() => globalThis.__look.far()); return all.filter((g) => Math.abs(years(g.words) - years(best.words)) < 0.25 && Math.hypot(g.x - from.x, g.y - from.y) < 40).sort((q, r) => Math.hypot(q.x - from.x, q.y - from.y) - Math.hypot(r.x - from.x, r.y - from.y))[0] ?? null; };
  const point = async () => {
    for (let n = 0; n < 25; n += 1) {
      const t0 = Date.now(), one = await where(best); if (one === null) { const other = (await good())[0]; if (other === undefined) { await sky.evaluate(() => globalThis.__look.act('left')); await sleep(400); } else best = other; continue; }
      await sleep(250);
      const t1 = Date.now(), two = await where(one); if (two === null) continue;
      best = two;
      const t2 = Date.now(), s = (t1 - t0) / 1000, [vx, vy] = [(two.x - one.x) / s, (two.y - one.y) / s], ahead = (t2 - t1) / 1000 + 0.2;
      await page.mouse.move((two.x + 0.5 + vx * ahead) * CELL, (two.y + 0.5 + vy * ahead) * CELL);
      const l = await label();
      console.log(`turn hand ${n}: the sky goes ${Math.hypot(vx, vy).toFixed(1)} cells a second; it says ${JSON.stringify(l?.text ?? null)}`);
      if (/^SEEN/.test(l?.text ?? '')) return l;
      await page.mouse.move(20, 20); await sleep(200);
    }
    return null;
  };
  const plain = await point();
  // (And a second and a half on it still says the same galaxy's.)
  await sleep(1500);
  const later = await label();
  say(plain !== null && Math.abs(years(later?.text ?? '') - years(plain.text)) < 0.25, `the hand at rest, it goes on saying it: ${JSON.stringify(later?.text ?? null)}`);
  say(/^SEEN AS IT WAS [\d.]+ BILLION YEARS AGO\nTHE UNIVERSE WAS [\d.]+ (BILLION|MILLION) YEARS OLD$/.test(plain?.text ?? ''), `pointed at, it says ${JSON.stringify(plain)}`);
  say(/^THE OLDEST LIGHT HERE SET OFF/.test((await corner()) ?? ''), `the corner: ${await corner()}`);
  await page.screenshot({ path: path.join(out, 'pointed.png') });
  await page.keyboard.press('s'); await sleep(1500);
  await page.mouse.move(20, 20);
  const large = await point();
  say(/^SEEN AS IT WAS/.test(large?.text ?? '') && parseFloat(large.px) > parseFloat(plain?.px ?? 99), `in SHOW it says it larger: ${JSON.stringify(large)}`);
  // The still: the sky held, the hand laid on that galaxy, its words; and beside it the very spot, nine times larger, without the words over it.
  await page.mouse.move(20, 20);
  let there = null;
  for (let n = 0; n < 30 && there === null; n += 1) {
    await sky.evaluate(() => { globalThis.__hold = true; }); await sleep(400);
    there = (await good()).sort((q, r) => r.light - q.light)[0] ?? null;
    if (there === null || there.light < 50) { there = null; await sky.evaluate(() => { globalThis.__hold = false; globalThis.__look.act('left'); }); await sleep(900); }
  }
  say(there !== null, `the still's galaxy: ${JSON.stringify(there)}`);
  const [cx, cy] = [(there.x + 0.5) * CELL, (there.y + 0.5) * CELL];
  await page.mouse.move(cx, cy);
  const held = await label();
  say(Math.abs(years(held?.text ?? '') - years(there.words)) < 0.25, `the still says that galaxy's own words: ${JSON.stringify(held?.text ?? null)}`);
  const sharp = require('sharp'), half = 40, big = 9, w = half * 2 * big;
  const shot = await page.screenshot({ path: path.join(out, 'pointed-show.png') });
  await page.addStyleTag({ content: '[data-cyclical-label] { visibility: hidden !important }' });
  const cut = await sharp(await page.screenshot()).extract({ left: cx - half, top: cy - half, width: half * 2, height: half * 2 }).resize(w, w, { kernel: 'nearest' }).png().toBuffer();
  const mid = await sharp(cut).removeAlpha().raw().toBuffer(), i = (w * (w >> 1) + (w >> 1)) * 3;
  // (The page lays its fine dark lines over the sky: a little less than the sky's own.)
  const top = Math.max(mid[i], mid[i + 1], mid[i + 2]); say(top > there.light * 0.7 && top < there.light * 1.06, `its light is in the middle of the enlarged spot: ${mid[i]},${mid[i + 1]},${mid[i + 2]} (${there.light})`);
  const words = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="54"><rect width="100%" height="100%" fill="#15171a"/><text x="14" y="37" font-family="DejaVu Sans" font-weight="bold" font-size="27" fill="#f0f0e6">THE GALAXY POINTED AT, IN THE MIDDLE</text></svg>`);
  await sharp({ create: { width: 600 * CELL + w, height: 323 * CELL, channels: 3, background: '#000' } }).composite([{ input: shot, left: 0, top: 0 }, { input: words, left: 600 * CELL, top: 0 }, { input: cut, left: 600 * CELL, top: 54 }]).png().toFile(path.join(out, 'still.png'));
  fs.writeFileSync(path.join(out, 'pointed.json'), JSON.stringify({ best, plain, large }));
  await page.close();
  const without = await open('');
  say(without.on === false && (await without.sky.evaluate(() => globalThis.__look.far().length)) === 0 && (await without.page.evaluate(() => document.querySelector('[data-cyclical-oldest]'))) === null, 'without the key: off, no far galaxy answers, no line in the corner');
  say(errors.length === 0, `errors on the page: ${errors.slice(0, 3).join(' | ') || 'none'}`);
  await browser.close(); site.kill(); process.exit(red.length ? 1 : 0);
})().catch((e) => { site.kill(); console.log('RED ' + e.stack); process.exit(1); });
