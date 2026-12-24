// HOT DISC on the page as it is served, in the look of a visitor who has chosen nothing (the brown page): one build and one ride by a real mouse into the galaxy where the black slabs were found
// (cycle 463, UMTOV-17), to its great hole by the site's own key, and closer by the wheel. LOOK at the pictures. For each: how many cells between the page's edge and the hole's own disc are black.
//   node Temp/hot-disc/built.cjs <folder> [--before]          only on GitHub: --before takes the page's colour away again, which is the disc as it was
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub: it changes the files it stands in'); process.exit(1); }
const out = process.argv[2], before = process.argv.includes('--before'), PORT = 4579;
if (before) {
  const f = 'app/lib/backdrops/starfieldplus/draw-behind.ts', text = fs.readFileSync(f, 'utf8'), from = 'page: PAGE.on ? PAGE.ink : undefined';
  if (text.split(from).length !== 2) throw new Error('draw-behind.ts has moved');
  fs.writeFileSync(f, text.replace(from, 'page: PAGE.on && PAGE.ink < 0 ? PAGE.ink : undefined'));
}
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); console.log('RED it does not build'); process.exit(1); }
console.log('built', before ? 'as it was' : 'as it is now');
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
const stop = (why) => { site.kill(); console.log(`RED ${why}`); process.exit(1); };
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const day = /CYCLE_EPOCH = Date\.UTC\((\d+), (\d+), (\d+)/.exec(fs.readFileSync('app/lib/backdrops/cyclical/cycle.ts', 'utf8'));
  const epoch = day === null ? 0 : Date.UTC(Number(day[1]), Number(day[2]), Number(day[3]));
  if (!(epoch > 0)) throw new Error('the clock\'s beginning was not found');
  const by = epoch + (463 + 0.4) * 3_600_000 - Date.now();
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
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
  page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
  await sleep(8000);
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
  fs.mkdirSync(out, { recursive: true });
  const act = (action) => page.evaluate((n) => window.__sky.postMessage({ type: 'action', name: n }), action);
  /** A picture, and its black cells: all of them, and those in short runs between other colours along a row (the hole's own dark is one long run). */
  const shot = async (what) => {
    const png = await page.screenshot({ path: path.join(out, `${before ? 'was' : 'now'}-${what}.png`) });
    const { data, info } = await require('sharp')(png).extract({ left: 0, top: 0, width: 1800, height: 800 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let [all, loose] = [0, 0];
    for (let y = 2; y < info.height; y += 4) {
      let run = 0;
      for (let x = 2; x <= info.width; x += 4) {
        const i = (y * info.width + x) * info.channels;
        if (x < info.width && data[i] + data[i + 1] + data[i + 2] < 6) { run += 1; continue; }
        all += run; if (run < 24) loose += run;
        run = 0;
      }
    }
    console.log(`${what}: black cells ${all}, of them in short runs ${loose} | ${(await words())?.slice(0, 160)}`);
    return all;
  };
  await page.mouse.move(1050, 570);
  for (let n = 0; n < 90 && (await words()) === null; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
  if ((await words()) === null) stop('no galaxy was gone into: this proves nothing');
  await sleep(4000);
  await shot('0-in');
  await act('toheart');
  await sleep(14_000);
  let most = await shot('1-there');
  await page.mouse.move(960, 540);
  for (let k = 2; k <= 8; k += 1) {
    for (let n = 0; n < 5; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
    await sleep(6000);
    most = Math.max(most, await shot(`${k}-closer`));
  }
  const failed = await page.evaluate(() => window.__failed ?? null);
  await browser.close();
  if (failed !== null) errors.push(`the sky failed: ${failed}`);
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  if (errors.length > 0) stop(`${errors.length} errors`);
  if (most < 2000) stop('no great hole was come to: this proves nothing');
  site.kill();
  console.log('ok ridden to the great hole and close up; no error');
  process.exit(0);
})().catch((e) => stop(e.stack));
