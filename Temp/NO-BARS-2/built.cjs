// NO BARS 2 on the page as it is served, in the look of a visitor who has chosen nothing (the brown page): one build, then the key W pressed as a visitor does, at Luke's window (2400 x 1290) with the
// page's strip at the foot and without it, at 1920 x 1080 and at an upright one: out by W, a drag, back; out by the wheel, in by the wheel; every click there is on the chart (a galaxy, again, and the
// way back), also up at the edge where the web goes round; at Luke's window the opening (0:14 to 1:12) and the crunch (55:48) too. LOOK at them.
//   node Temp/NO-BARS-2/built.cjs <folder>          only on GitHub: it builds where it stands
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const out = process.argv[2], PORT = 4580, HOUR = 3_600_000, EPOCH = Date.UTC(2026, 11, 5), CYCLE = 464;
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); console.log('RED it does not build'); process.exit(1); }
console.log('built');
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
const stop = (why) => { site.kill(); console.log(`RED ${why}`); process.exit(1); };
const errors = [];
let browser;
async function visit([width, height, strip], minute) {
  const context = await browser.newContext({ viewport: { width, height } });
  const by = EPOCH + CYCLE * HOUR + minute * 60_000 - Date.now();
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
        const kept = [];
        this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  if (!strip) await page.addStyleTag({ content: '.bars-foot, .dock { display: none !important }' });
  const name = `${width}x${height}${strip ? '-strip' : ''}-${String(minute).replace('.', '_')}`;
  const shot = async (what) => {
    const png = await page.screenshot({ path: path.join(out, `${name}-${what}.png`) });
    const { data, info } = await require('sharp')(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let [n, own] = [0, 0];
    // (The rightmost and leftmost twentieth in the upper half, clear of the page's own words: the scale at the right is left out.)
    for (let y = 60; y < info.height * 0.55; y += 2) for (let x = 2; x < width * 0.02; x += 2) { const i = (y * info.width + x) * info.channels; n += 1; if (Math.abs(data[i] - 48) + Math.abs(data[i + 1] - 20) + Math.abs(data[i + 2] - 4) > 12) own += 1; }
    const time = await page.evaluate(() => /TIME [0-9:]+/.exec(document.body.innerText)?.[0] ?? /TIME .{0,3}/.exec(document.body.innerText)?.[0] ?? '-');
    console.log(`${name} ${what}: ${time}, at the left edge ${((100 * own) / n).toFixed(1)}% is not the page`);
  };
  return { page, shot, close: async () => { const failed = await page.evaluate(() => window.__failed ?? null); if (failed !== null) errors.push(`the sky failed: ${failed}`); await context.close(); } };
}
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  fs.mkdirSync(out, { recursive: true });
  for (const size of [[2400, 1290, true], [2400, 1290, false], [1920, 1080, false], [1000, 1400, false]]) {
    const [w, h] = size;
    {
      // (Minute 29: great collisions are marked on the map.)
      const { page, shot, close } = await visit(size, 29);
      await sleep(30_000);
      await shot('1-web');
      await page.keyboard.press('w');
      await sleep(700); await shot('2-on-the-way');
      await sleep(5000); await shot('3-whole');
      await page.mouse.move(w * 0.5, h * 0.4); await page.mouse.down(); await page.mouse.move(w * 0.5 + 260, h * 0.4 + 90, { steps: 12 }); await page.mouse.up();
      await sleep(2500); await shot('4-dragged');
      await page.keyboard.press('w'); await sleep(5000); await shot('6-back');
      await page.mouse.move(w * 0.5, h * 0.45);
      for (let n = 0; n < 14; n += 1) { await page.mouse.wheel(0, 100); await sleep(150); }
      await sleep(4000); await shot('7-out-by-the-wheel');
      await page.mouse.wheel(0, -100); await sleep(4000); await shot('8-in-by-the-wheel');
      // Every click there is on the chart: on a galaxy in the middle, again, once more; and the way back. Then the same up at the edge.
      const inside = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
      for (const [where, x, y] of [['middle', w * 0.42, h * 0.38], ['edge', w * 0.6, 14]]) {
        for (let n = 0; n < 6 && (await inside()) !== null; n += 1) { await page.keyboard.press('Escape'); await sleep(2500); }
        await page.keyboard.press('Escape'); await sleep(3000);
        await page.keyboard.press('w'); await sleep(5000);
        await page.mouse.click(x, y); await sleep(6000);
        const told = [await inside()];
        await shot(`9-${where}-first-click`);
        for (let n = 0; n < 2; n += 1) { await page.mouse.click(w / 2, h / 2); await sleep(8000); told.push(await inside()); }
        await shot(`9-${where}-third-click`);
        await page.keyboard.press('w'); await sleep(5000);
        await shot(`9-${where}-w-again`);
        console.log(`${w}x${h}${size[2] ? ' strip' : ''} clicks, ${where}: ${told.map((t) => t ?? 'on the map').join(' | ')}`);
      }
      await close();
    }
    if (!size[2]) continue;
    {
      const { page, shot, close } = await visit(size, 0.05);
      await sleep(3000);
      await page.keyboard.press('w');
      for (let k = 1; k <= 8; k += 1) { await sleep(8000); await shot(`opening-${k}`); }
      await close();
    }
    {
      const { page, shot, close } = await visit(size, 55.4);
      await sleep(6000);
      await page.keyboard.press('w');
      for (let k = 1; k <= 6; k += 1) { await sleep(8000); await shot(`crunch-${k}`); }
      await close();
    }
  }
  await browser.close();
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  if (errors.length > 0) stop(`${errors.length} errors`);
  site.kill();
  console.log('ok W pressed at all four windows, clicked, dragged, rolled, and at the first the opening and the crunch; no error');
  process.exit(0);
})().catch((e) => stop(e.stack));
