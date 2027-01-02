/**
 * ROUNDS AS THE SITE'S BACKGROUND AGAINST ROUNDS ON ITS OWN PAGE: how evenly its pictures come, by turns in one browser on a real graphics
 * card. Beside it the page against itself, which is how much two turns differ for nothing. The player runs and shoots all the while.
 *   heavy-step GAMES --alone -- node Temp/run-mock-drive.cjs Temp/games/rounds-speed.cjs --built      (the gaming PC; about a minute after the build)
 */
const { chromium } = require('playwright-core');
const { existsSync } = require('node:fs');
/** (Its own look for the browser: the shared one may read settings that never leave home, and then this could not go to another computer.) */
const findChrome = () => ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);

const at = process.argv.indexOf('--base');
if (at < 0) { console.error('rounds-speed: through Temp/run-mock-drive.cjs'); process.exit(2); }
const BASE = process.argv[at + 1];
const TURN_MS = 7000;
const TURNS = ['own', 'framed', 'own', 'framed', 'framed', 'own'];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('rounds-speed: stopped at its 5-minute limit'); process.exit(3); }, 5 * 60_000).unref();

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--mute-audio', '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.addInitScript(() => { if (window === top) localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); });
  await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
  const own = await context.newPage();
  await own.goto(`${BASE}/arcade/rounds`, { timeout: 120_000 });
  await own.waitForFunction(() => globalThis.ROUNDS !== undefined, null, { timeout: 60_000 });
  const site = await context.newPage();
  await site.goto(`${BASE}/forum?games=1`, { waitUntil: 'load', timeout: 120_000 });
  await site.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 60_000 });
  await sleep(1500);
  await site.evaluate(() => [...document.querySelectorAll('[data-side-panel] button')].find((key) => key.textContent.includes('GAMES')).click());
  await site.locator('[data-play-key="rounds"]').click();
  await site.waitForFunction(() => document.querySelector('[data-game-frame]')?.contentWindow.ROUNDS !== undefined, null, { timeout: 60_000 });
  const framed = site.frames().find((frame) => frame.url().includes('/arcade/rounds'));
  const card = await own.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const info = gl?.getExtension('WEBGL_debug_renderer_info'); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'none'; });
  const drawn = [await own.evaluate(() => globalThis.ROUNDS.drawn), await framed.evaluate(() => globalThis.ROUNDS.drawn)];
  console.log(`card: ${card}; drawn: ${drawn}`);
  await sleep(8000); // (The line of keys goes, and the game settles how fine it draws.)
  /** The times between its pictures, over one turn. (The other page lies behind and is not drawn.) */
  const turn = async (which) => {
    const page = which === 'own' ? own : site;
    await page.bringToFront();
    await sleep(700);
    await page.mouse.move(900, 300);
    await page.mouse.down();
    const hands = (async () => { for (const end = Date.now() + TURN_MS; Date.now() < end;) { await page.keyboard.down('d'); await sleep(450); await page.keyboard.up('d'); await page.keyboard.press(' '); await page.keyboard.down('a'); await sleep(450); await page.keyboard.up('a'); } })();
    const gaps = await (which === 'own' ? own : framed).evaluate((ms) => new Promise((done) => { const out = []; let last = performance.now(); const end = last + ms; const beat = (now) => { out.push(now - last); last = now; if (now < end) requestAnimationFrame(beat); else done(out.slice(2)); }; requestAnimationFrame(beat); }), TURN_MS);
    await hands;
    await page.mouse.up();
    const sorted = [...gaps].sort((a, b) => a - b), beat = sorted[Math.floor(sorted.length / 2)];
    return { which, n: gaps.length, middle: beat, p95: sorted[Math.floor(sorted.length * 0.95)], late: (100 * gaps.filter((gap) => gap > beat * 1.5).length) / gaps.length };
  };
  const all = [];
  for (const which of TURNS) { const one = await turn(which); all.push(one); console.log(`${which.padEnd(7)} ${one.n} pictures, ${one.middle.toFixed(2)} ms between two, 19 in 20 under ${one.p95.toFixed(2)} ms, ${one.late.toFixed(1)}% late`); }
  const mean = (which, key) => { const own = all.filter((one) => one.which === which); return own.reduce((sum, one) => sum + one[key], 0) / own.length; };
  const spread = (key) => { const own = all.filter((one) => one.which === 'own').map((one) => one[key]); return Math.max(...own) - Math.min(...own); };
  for (const key of ['middle', 'p95', 'late']) console.log(`${key}: framed ${mean('framed', key).toFixed(2)}, own page ${mean('own', key).toFixed(2)}, own page against itself up to ${spread(key).toFixed(2)}`);
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
