// NEBULAE, SWITCHED ON, IN THE PAGE AS IT IS SERVED: one build and one ride by a real mouse into a galaxy and on to a star. The clouds are made by a helper thread that the sky's own thread
// starts, so it is counted there: that it is started (the packer gave it its file), that it answers with pictures, and that it never says it has failed. LOOK at Temp/shots as well.
//   node Temp/NEBULA-LOOK/built.cjs [share of the cycle, 0.4] [--off: the same ride with the clouds off, to lay beside it]          only on GitHub: it switches the clouds on in the copy it stands in
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub: it changes the files it stands in'); process.exit(1); }
const off = process.argv.includes('--off'), at = Number(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 0.4), PORT = 4578, SHOTS = 'Temp/shots';
const file = 'app/lib/backdrops/starfieldplus/nebula/live.ts', was = fs.readFileSync(file, 'utf8');
fs.writeFileSync(file, was.replace(/export const NEBULAE = \{ on: (true|false) as boolean \};/, `export const NEBULAE = { on: ${!off} as boolean };`));
if (!fs.readFileSync(file, 'utf8').includes(`NEBULAE = { on: ${!off} as boolean }`)) throw new Error('NEBULAE is not as asked');
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); console.log('RED it does not build'); process.exit(1); }
console.log(`built, NEBULAE ${off ? 'off' : 'on'}`);
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
const stop = (why) => { site.kill(); console.log(`RED ${why}`); process.exit(1); };
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const length = 3_600_000, share = (Date.now() - Date.UTC(2026, 11, 5)) / length, cycle = process.argv.includes('--cycle') ? Number(process.argv[process.argv.indexOf('--cycle') + 1]) : Math.floor(share) + 1, by = (cycle + at - share) * length;
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  /** In the sky's own thread: the clock, and what its helpers say. */
  const inside = (ms) => {
    const real = Date.now.bind(Date); Date.now = () => real() + ms;
    const told = (self.__helpers = []);
    const Real = self.Worker;
    if (Real === undefined) return;
    self.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        const one = { from: String(args[0]).slice(-60), asked: {}, said: {}, tiles: 0, clouds: 0 };
        this.__one = one;
        told.push(one);
        this.addEventListener('message', (e) => { const word = e.data?.type ?? '?'; one.said[word] = (one.said[word] ?? 0) + 1; one.tiles += e.data?.tiles?.length ?? 0; one.clouds = e.data?.all?.length ?? one.clouds; });
        this.addEventListener('error', (e) => { one.error = e.message || 'an error with no words'; });
      }
      postMessage(...all) { const word = all[0]?.type ?? '?'; this.__one.asked[word] = (this.__one.asked[word] ?? 0) + 1; return super.postMessage(...all); }
    };
  };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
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
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(inside, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(8000);
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (name) => page.screenshot({ path: `${SHOTS}/nebulae-${off ? 'off-' : ''}${name}.png` });
  // (Into a galaxy by the wheel; where there is none to go into, out again and in somewhere else.)
  for (const [x, y] of [[1050, 570], [750, 450], [1290, 630], [630, 690], [1140, 360]]) {
    await page.mouse.move(x, y);
    for (let n = 0; n < 60 && (await words()) === null; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
    if ((await words()) !== null) break;
    for (let n = 0; n < 60; n += 1) { await page.mouse.wheel(0, 100); await sleep(30); }
    await sleep(1500);
  }
  if ((await words()) === null) stop('no galaxy was gone into: this proves nothing');
  console.log('in:', await words());
  const helpers = async () => (await Promise.all(page.workers().map((w) => w.evaluate(() => self.__helpers ?? []).catch(() => [])))).flat();
  const looks = async () => (await helpers()).reduce((n, h) => n + (h.said.seen ?? 0), 0);
  for (let n = 0; n < (off ? 20 : 90) && (await looks()) < 3; n += 1) await sleep(1000);
  await sleep(6000);
  await shot('1-in');
  const first = await looks();
  for (let n = 0; n < 25; n += 1) { await page.mouse.wheel(0, -100); await sleep(150); }
  await sleep(25_000);
  await shot('2-on');
  const second = await looks();
  for (let n = 0; n < 10; n += 1) { await page.mouse.wheel(0, -100); await sleep(150); }
  await sleep(20_000);
  await shot('3-farther-in');
  const all = await helpers(), failed = await page.evaluate(() => window.__failed ?? null);
  for (const h of all) console.log('helper', JSON.stringify(h));
  await browser.close();
  if (failed !== null) errors.push(`the sky failed: ${failed}`);
  for (const h of all) { if (h.error) errors.push(h.error); if (h.said.failed) errors.push('a helper said it had failed'); }
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  if (errors.length > 0) stop(`${errors.length} errors`);
  // (A small galaxy with few clouds asks for few: then the helper is well if it has answered all it was asked. One question may be under way.)
  const open = all.reduce((n, h) => n + (h.asked.look ?? 0) - (h.said.seen ?? 0) + (h.asked.make ?? 0) - (h.said.made ?? 0), 0);
  if (!off) console.log(`asked and not answered at the end: ${open}`);
  if (!off && (first < 1 || (second <= first && open > 1))) stop(`the clouds' helper gave ${first} pictures on the way in and ${second} by the star, ${open} questions open: it is not at work`);
  site.kill();
  console.log(`ok NEBULAE ${off ? 'off' : 'on'}: builds, starts, ridden in and on; the helper gave ${first} pictures, then ${second}; no error`);
  process.exit(0);
})().catch((e) => stop(e.stack));
