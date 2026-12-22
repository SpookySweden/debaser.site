/*
 * AUTO EVERYWHERE, the hunt for a stop on the web, in a real browser: OMEGA left on the web (then rolled a little), every second whether the page's
 * own frames go on, how many steps it sent its thread, how many pictures came back, and the last reading.
 *   node Temp/run-mock-drive.cjs Temp/AUTO-EVERYWHERE/stop.cjs [--wide 3840] [--stay 150] [--name main]
 * Says STOP for 6 s without a picture, and which side it is: no frames (the browser), frames but no step sent (the page), a step never answered (the thread).
 */
const { chromium } = require('playwright-core');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const wide = Number(arg('wide', 3840)); const stay = Number(arg('stay', 150)); const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
(async () => {
  const browser = await chromium.launch({ ...(process.platform === 'win32' ? { channel: 'chrome' } : { executablePath: '/opt/pw-browsers/chromium' }), headless: true, args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: wide, height: Math.round((wide * 9) / 16) } })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('crash', () => errors.push('PAGE CRASHED')); page.on('worker', (w) => w.on('close', () => errors.push('a thread closed: ' + w.url().slice(-50))));
  await page.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    const s = (window.__s = { frames: 0, sent: 0, drawn: 0, inits: 0, ms: 0, detail: 0, read: 0, failed: null, hidden: false });
    const beat = () => { s.frames += 1; s.hidden = document.hidden; requestAnimationFrame(beat); }; requestAnimationFrame(beat);
    const Real = window.Worker;
    window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { const m = e.data; if (m?.type === 'drawn') s.drawn += 1; if (m?.type === 'failed') s.failed = m.message; if (m?.meters) { s.read += 1; for (const r of m.meters) { if (r.id === 'frame-ms') s.ms = r.value; if (r.id === 'detail') s.detail = r.value; } } }); const post = this.postMessage; this.postMessage = (m, ...r) => { if (m?.type === 'step') s.sent += 1; if (m?.type === 'init') s.inits += 1; return post.call(this, m, ...r); }; } };
  });
  await page.goto(`${arg('base')}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  if (!process.argv.includes('--covered')) await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  let was = await page.evaluate(() => ({ ...window.__s })); let still = 0; let stops = 0; let least = Infinity; const from = Date.now();
  for (let n = 0; Date.now() - from < stay * 1000; n += 1) {
    await sleep(1000);
    if (n % 20 === 10) { await page.mouse.move(wide * (0.3 + 0.4 * ((n * 0.618) % 1)), wide * 0.25); await page.mouse.wheel(0, n % 40 === 10 ? -100 : 100); }
    const s = await page.evaluate(() => ({ ...window.__s, on: !!document.querySelector('.backdrop-canvas') }));
    const got = s.drawn - was.drawn; if (n > 3) least = Math.min(least, got);
    still = got === 0 ? still + 1 : 0;
    if (still === 6) { stops += 1; const why = s.frames === was.frames ? 'no frames: the browser' : s.sent === was.sent && s.sent > s.drawn ? 'a step never answered: the thread' : s.sent === was.sent ? 'frames, but no step sent: the page (covered, or hidden)' : 'steps sent, none drawn'; console.log(`${arg('name', 'here')} STOP at ${Math.round((Date.now() - from) / 1000)} s: ${why}`, JSON.stringify(s)); }
    if (n % 30 === 0) console.log(`${arg('name', 'here')} ${Math.round((Date.now() - from) / 1000)} s:`, JSON.stringify(s));
    was = s;
  }
  console.log(`${arg('name', 'here')}: ${stops} stops in ${stay} s, ${was.drawn} pictures, ${was.read} readings, the fewest in a second ${least}; ${errors.length ? JSON.stringify(errors.slice(0, 4)) : 'no errors'}`);
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
