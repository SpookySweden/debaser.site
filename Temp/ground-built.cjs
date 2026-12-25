// A SWITCH OF THE GROUND'S, SWITCHED ON, IN THE PAGE AS IT IS SERVED, in the look of a visitor who has chosen nothing (the brown page): one build and one ride, from the map into a galaxy by
// a real mouse, to a sun and its worlds by the site's own keys NEXT and FOLLOW, and down to the ground by the wheel. That there is ground is told by its own helper threads, which send the
// land they have baked. Then the clock is put on, a part of the world's day at a time, and a picture taken at each: LOOK at them.
//   node Temp/ground-built.cjs <SWITCH> <file under app/lib/backdrops> [share of the cycle, 0.4] [--off] [--worlds 6]
//   node Temp/ground-built.cjs NONE - [share] --falls 4          no switch: falls to so many worlds with air, a picture every tenth turn of the wheel, and the words on the page
// --cycle 464: that universe, not the next one.  --low: from the landing on, a look every ten seconds or so, four ways round each time (SHIFT and a drag), to meet a low sun.
// Only on GitHub: it changes the copy it stands in
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub: it changes the files it stands in'); process.exit(1); }
const off = process.argv.includes('--off'), [name, own, given] = process.argv.slice(2).filter((a) => !a.startsWith('--')), at = Number(given ?? 0.4), PORT = 4578, SHOTS = 'Temp/shots';
const falls = process.argv.includes('--falls') ? Number(process.argv[process.argv.indexOf('--falls') + 1]) : 0;
if (name !== 'NONE') {
const file = path.join('app/lib/backdrops', own), was = fs.readFileSync(file, 'utf8'), line = new RegExp(`export const ${name} = \\{ on: (true|false) as boolean \\};`);
if (!line.test(was)) throw new Error(`no switch ${name} in ${own}`);
fs.writeFileSync(file, was.replace(line, `export const ${name} = { on: ${!off} as boolean };`));
}
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); console.log('RED it does not build'); process.exit(1); }
console.log(`built, ${name} ${off ? 'off' : 'on'}`);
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
        const one = { from: String(args[0]).slice(-60), said: {}, tiles: 0 };
        told.push(one);
        this.addEventListener('message', (e) => { const word = e.data?.type ?? '?'; one.said[word] = (one.said[word] ?? 0) + 1; one.tiles += e.data?.tiles?.length ?? 0; });
        this.addEventListener('error', (e) => { one.error = e.message || 'an error with no words'; });
      }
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
        window.__sky ??= this;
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
  const shot = (what) => page.screenshot({ path: `${SHOTS}/${name}-${off ? 'off-' : ''}${what}.png` });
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
  const land = async () => (await helpers()).filter((h) => !('dealt' in h.said) && !('seen' in h.said)).reduce((n, h) => n + Object.values(h.said).reduce((a, b) => a + b, 0), 0);
  await sleep(4000);
  let before = await land();
  const start = before;
  const act = (action) => page.evaluate((n) => window.__sky.postMessage({ type: 'action', name: n }), action);
  const scale = () => page.evaluate(() => document.body.innerText.match(/FRICTION · (\\w+)/)?.[1] ?? null);
  await page.mouse.move(960, 540);
  await act('next');
  await sleep(9000);
  await shot('sun');
  const most = process.argv.includes('--worlds') ? Number(process.argv[process.argv.indexOf('--worlds') + 1]) : 14;
  // (--at 0: the wheel starts down the moment the flight does, 1500: about as he arrives; else he looks at the world for some seconds.)
  const wait = process.argv.includes('--at') ? Number(process.argv[process.argv.indexOf('--at') + 1]) : 6000;
  let there = false, fallen = 0;
  for (let k = 1; k <= most && !there; k += 1) {
    if (k % 4 === 0) { await act('next'); await sleep(9000); }
    await act('follow');
    await sleep(wait);
    for (let n = 0; n < 70; n += 1) { await page.mouse.wheel(0, -100); await sleep(110); if (falls > 0 && n % 10 === 9) await shot(`world-${String(k).padStart(2, '0')}-fall-${(n + 1) / 10}`); }
    await sleep(12_000);
    const sent = await land();
    console.log('world', k, '| scale', await scale(), '| the land helpers have sent', sent - before);
    // (With air: over an airless world the sky is the page itself, and there is no evening to see.)
    const { data, info } = await require('sharp')(await page.screenshot()).extract({ left: 500, top: 40, width: 700, height: 130 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let own = 0;
    for (let n = 0; n < data.length; n += info.channels) if (Math.abs(data[n] - 48) + Math.abs(data[n + 1] - 20) + Math.abs(data[n + 2] - 4) > 40) own += 1;
    const air = own / (data.length / info.channels);
    console.log('      of the sky over it', (100 * air).toFixed(0) + '% is not the page');
    if (falls > 0) { console.log('      says', JSON.stringify(await words())?.slice(0, 300)); if (sent > before && air > 0.4) fallen += 1; there = fallen >= falls; } else there = sent > before && air > 0.4;
    before = sent;
    await shot(`world-${k}`);
    if (!there) { for (let n = 0; n < 25; n += 1) { await page.mouse.wheel(0, 100); await sleep(60); } await sleep(1500); }
  }
  // (A day down there is some half an hour of the clock: twelve looks, two thirds of the way round it.)
  if (there && process.argv.includes('--low')) for (let k = 1; k <= 16; k += 1) {
    for (const way of ['a', 'b', 'c', 'd']) {
      await shot(`low-${String(k).padStart(2, '0')}-${way}`);
      await page.keyboard.down('Shift');
      await page.mouse.move(960, 400);
      await page.mouse.down();
      await page.mouse.move(1440, 400, { steps: 6 });
      await page.mouse.up();
      await page.keyboard.up('Shift');
      await sleep(900);
    }
    await sleep(3000);
  }
  else if (there && falls === 0) for (let k = 1; k <= 12; k += 1) {
    const on = 100_000;
    await Promise.all([page.evaluate(shift, on), ...page.workers().map((w) => w.evaluate(shift, on).catch(() => {}))]);
    await sleep(7000);
    await shot(`day-${String(k).padStart(2, '0')}`);
  }
  const after = there ? await land() : start;
  const all = await helpers(), failed = await page.evaluate(() => window.__failed ?? null);
  for (const h of all) console.log('helper', JSON.stringify(h));
  await browser.close();
  if (failed !== null) errors.push(`the sky failed: ${failed}`);
  for (const h of all) { if (h.error) errors.push(h.error); if (h.said.failed) errors.push('a helper said it had failed'); }
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  if (errors.length > 0) stop(`${errors.length} errors`);
  if (after <= start) stop('no world with air was come down to: this proves nothing of its sky');
  site.kill();
  console.log(`ok ${name} ${off ? 'off' : 'on'}: builds, starts, ridden down to a world, with air, whose land came in ${after - start} pieces; no error`);
  process.exit(0);
})().catch((e) => stop(e.stack));
