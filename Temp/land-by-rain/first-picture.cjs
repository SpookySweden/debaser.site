// MOTION OFF, IN A REAL BROWSER: the site built and started with GROWN.rain on (or the development server) at BASE; the visitor has motion off, and the land's own files are held back for a few seconds. No picture of the sky may be drawn till they are here; then one is.
//   node Temp/land-by-rain/first-picture.cjs http://localhost:4577 [--off]     (--off: a site with the switch off: nothing of the land is fetched, and the picture is there at once)
const assert = require('node:assert/strict'); const { browserHere } = require('../omega-laws/page.cjs');
const BASE = process.argv[2] ?? 'http://localhost:4577', OFF = process.argv.includes('--off'), HELD = 6000;
(async () => {
  const { chromium, chrome } = browserHere(); const browser = await chromium.launch({ ...chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }); const errors = [];
    await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' })); window.__drawn = []; const put = CanvasRenderingContext2D.prototype.putImageData; CanvasRenderingContext2D.prototype.putImageData = function (...a) { if (this.canvas.classList.contains('backdrop-canvas')) window.__drawn.push(performance.now()); return put.apply(this, a); }; });
    // (The land's files are told by what is in them.)
    let held = 0, came = 0; await context.route(/\.js(\?|$)/, async (route) => { const r = await route.fetch().catch(() => null); if (r === null) return route.abort().catch(() => {}); const body = await r.text(); if (/land-have/.test(body) && /land-forget/.test(body)) { held += 1; await new Promise((ok) => setTimeout(ok, HELD)); came = Date.now(); } await route.fulfill({ response: r, body }).catch(() => {}); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort()); const page = await context.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 120_000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 }); const drawn = () => page.evaluate(() => window.__drawn.length);
    if (OFF) { await page.waitForFunction(() => window.__drawn.length > 0, null, { timeout: 60_000 }); await page.waitForTimeout(2000); assert.equal(held, 0, 'OFF, and yet the land is fetched'); console.log('OFF: the one picture is drawn, nothing of the land is fetched'); return; }
    for (let n = 0; n < 600 && held === 0; n += 1) await page.waitForTimeout(50); assert.ok(held > 0, 'the land\'s files are never asked for');
    let early = 0; while (came === 0) { early = Math.max(early, await drawn()); if (came === 0) await page.waitForTimeout(100); } assert.equal(early, 0, `${early} pictures drawn before the land's files were here`);
    await page.waitForFunction(() => window.__drawn.length > 0, null, { timeout: 60_000 }); await page.waitForTimeout(1500); assert.deepEqual(errors, []); console.log(`MOTION OFF: the land's files held back for ${HELD / 1000} s: no picture till they came, then ${await drawn()}; no error on the page`);
  } finally { await browser.close(); }
})().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
