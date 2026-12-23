#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's WHOLE (SURVEY in the code) in a real browser: W shows the whole universe fitted to the screen (its edge dotted top and bottom),
 * W or ESC goes back to the same place, the corner says so, rolling out past the furthest zoom gets there. SANDBOX's strip
 * has the key too, and with motion off one still picture fades into the other. `Temp/check-omega-survey.cjs` holds what it does; this holds that the page does it.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-survey.cjs
 *
 * Read off the screen, everything but the sky see-through. Nothing reaches the live database.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { readPng } = require('./png-read.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-survey: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-survey.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-survey: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();

const OUT = path.join(__dirname, '..', 'Temp', 'shots');
fs.mkdirSync(OUT, { recursive: true });
const CELL = 4;
const [WIDE, TALL] = [1920, 1080];
// The next cycle, 50% of the way through: the web formed and spread wide.
const EPOCH = Date.UTC(2026, 11, 5);
const HOUR = 3_600_000;
const clockBy = EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1.5) * HOUR - Date.now();
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

async function cells(page, name) {
  const file = path.join(OUT, `survey-${name}.png`);
  await page.evaluate(() => document.documentElement.setAttribute('data-only-sky', ''));
  await page.screenshot({ path: file });
  await page.evaluate(() => document.documentElement.removeAttribute('data-only-sky'));
  const shot = readPng(file);
  if (shot.error) throw new Error(shot.error);
  const w = Math.floor(shot.width / CELL);
  const h = Math.floor(shot.height / CELL);
  const out = new Uint32Array(w * h);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const k = ((y * CELL + 1) * shot.width + x * CELL + 1) * shot.channels;
      out[y * w + x] = (shot.pixels[k] << 16) | (shot.pixels[k + 1] << 8) | shot.pixels[k + 2];
    }
  return { w, h, out };
}

/** Where the universe's dotted edge lies: rows whose every other cell is one same colour. */
function edges(a) {
  const rows = [];
  for (let y = 0; y < a.h; y += 1) {
    const ink = a.out[y * a.w];
    let same = 0;
    for (let x = 0; x < a.w; x += 2) if (a.out[y * a.w + x] === ink) same += 1;
    const light = Math.max(ink >> 16, (ink >> 8) & 255, ink & 255);
    if (light > 80 && same > a.w * 0.49) rows.push(y);
  }
  return rows;
}
/** How much of what is lit in either is the same cell for cell, 0 to 1. */
function alike(a, b) {
  let same = 0;
  let seen = 0;
  for (let i = 0; i < a.out.length; i += 1) {
    if (a.out[i] === b.out[i] && Math.max(a.out[i] >> 16, (a.out[i] >> 8) & 255, a.out[i] & 255) < 60) continue;
    seen += 1;
    if (a.out[i] === b.out[i]) same += 1;
  }
  return seen === 0 ? 0 : same / seen;
}

/** Into SANDBOX, by the settings window's own key. */
async function openSandbox(page) {
  const SETTINGS = '[data-dock-window="aquarium"]';
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
  await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
  await sleep(1200);
}

/** Motion off: W fades one still into the other, and back to the same place. (Each still is of its own moment since SMOOTH ROLLS, 2026-12-22, and drawn a frame after what asked for it.) */
async function calm(browser) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'low', cell: 4 }));
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-backdrop-running="still"] .backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(3000);
  const picture = (name) => page.evaluate((as) => {
    const all = [...document.querySelectorAll('.backdrop-canvas')];
    const own = all.find((each) => each.dataset.fading === undefined);
    const { data } = own.getContext('2d').getImageData(0, 0, own.width, own.height);
    (window.stills ??= {})[as] = new Uint32Array(data.slice().buffer);
    return { fading: all.length - 1 };
  }, name);
  /** The share of the cells lit in either picture that differ. */
  const differ = (a, b) => page.evaluate(([one, two]) => {
    const [p, q] = [window.stills[one], window.stills[two]];
    const ground = p[0];
    let [lit, off] = [0, 0];
    for (let i = 0; i < p.length; i += 1) { if (p[i] !== ground || q[i] !== ground) lit += 1; if (p[i] !== q[i]) off += 1; }
    return off / Math.max(1, lit);
  }, [a, b]);
  /** Of all shifts to 4 cells, the one that lays `a` on `b` best (lit cells only), and how many lit cells there are: the camera's place, by the picture itself. */
  const shift = (a, b) => page.evaluate(([one, two]) => {
    const w = [...document.querySelectorAll('.backdrop-canvas')].find((each) => each.dataset.fading === undefined).width;
    const [p, q] = [window.stills[one], window.stills[two]];
    const h = p.length / w;
    const ground = p[0];
    let best = { n: -1 };
    let lit = 0;
    for (let i = 0; i < p.length; i += 1) if (p[i] !== ground) lit += 1;
    for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) {
      let n = 0;
      for (let y = 8; y < h - 8; y += 1) for (let x = 8; x < w - 8; x += 1) if (p[y * w + x] !== ground && q[(y + dy) * w + x + dx] === p[y * w + x]) n += 1;
      if (n > best.n) best = { n, dx, dy };
    }
    return { ...best, lit };
  }, [a, b]);
  /** How much of the universe the corner says is in view (billions of light-years): the zoom, by its own number. */
  const inView = () => page.evaluate(() => { const said = document.querySelector('[data-cyclical-width]')?.innerText ?? ''; const at = /(?:IN VIEW|ALL) ([\d.]+) ?(MILLION|BILLION)?/.exec(said); return at === null ? null : Number(at[1]) / (at[2] === 'MILLION' ? 1000 : 1); });
  const press = async (name) => {
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press('w');
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    return picture(name);
  };
  // (Rolled in first: OMEGA opens as far out as the wheel goes, which on this window is nearly the whole already.)
  await page.mouse.move(WIDE / 2, TALL / 2);
  for (let k = 0; k < 6; k += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
  await sleep(1200);
  await picture('before');
  const viewWas = await inView();
  const there = await press('there');
  const far = await differ('before', 'there');
  say(far > 0.5 && there.fading === 1, `motion off: W shows the whole of it (${(far * 100).toFixed(0)}% of its cells differ), the picture before fading over it (${there.fading})`);
  await sleep(1200);
  say((await picture('after')).fading === 0, 'and gone');
  await press('back');
  const fit = await shift('before', 'back');
  const viewIs = await inView();
  say(fit.dx === 0 && fit.dy === 0 && fit.lit > 200 && viewWas !== null && Math.abs(viewIs - viewWas) <= Math.max(1, viewWas * 0.03), `and W again is the same place a few seconds on: the picture lies on the one left without moving (${fit.dx}, ${fit.dy}; ${fit.n} of ${fit.lit} lit cells the same), and as much is in view (${viewWas}, ${viewIs} BILLION LY)`);
  await context.close();
}

/** Whether `b` is `a` where it is, rather than moved a little: the best fit of all shifts to 6 cells is none. */
function unmoved(a, b) {
  const fit = (dx, dy) => {
    let same = 0;
    for (let y = 20; y < a.h - 40; y += 1)
      for (let x = 20; x < a.w - 20; x += 1) {
        const p = a.out[y * a.w + x];
        if (Math.max(p >> 16, (p >> 8) & 255, p & 255) >= 60 && b.out[(y + dy) * a.w + x + dx] === p) same += 1;
      }
    return same;
  };
  const here = fit(0, 0);
  for (let dy = -6; dy <= 6; dy += 1) for (let dx = -6; dx <= 6; dx += 1) if ((dx !== 0 || dy !== 0) && fit(dx, dy) >= here) return false;
  return here > 0;
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', pointer: 'ignore', cell: 4 }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-site-hidden', 'on');
    for (let el = document.querySelector('.backdrop-canvas'); el !== null; el = el.parentElement) el.setAttribute('data-peek-keep', '');
    const style = document.createElement('style');
    style.textContent = 'html[data-only-sky] body *:not([data-peek-keep]) { opacity: 0 !important; transition: none !important; animation: none !important; }';
    document.head.appendChild(style);
  });
  const mid = { x: WIDE / 2, y: TALL / 2 };
  await page.mouse.move(mid.x, mid.y);
  await sleep(5000);

  // Zoomed in on the web, somewhere off the middle.
  await page.mouse.move(1250, 420);
  // (Thirteen rolls, not eight: since 2026-12-22 OMEGA opens on the whole web, up to three times further out, and this is the same depth.)
  for (let k = 0; k < 13; k += 1) {
    await page.mouse.wheel(0, -120);
    await sleep(120);
  }
  // (The pointer away, so that nothing is followed or named under it.)
  await page.mouse.move(700, 800);
  await sleep(1800);
  const there = await cells(page, '1-there');
  // The control: as long as SURVEY's way there and back will take, with no SURVEY (galaxies move on their threads meanwhile).
  await sleep(11000);
  const drift = await cells(page, '1b-there');
  const own = alike(there, drift);
  say(edges(drift).length === 0, 'zoomed in: no edge on the screen');

  await page.keyboard.press('w');
  await sleep(2600);
  const chart = await cells(page, '2-survey');
  const rows = edges(chart);
  const bar = await page.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--bottom-bar')) || 0);
  const foot = Math.floor((TALL - bar) / CELL);
  // (The edge's two lines stand just outside it; with no room for one above, there is only the one below.)
  say(rows.length >= 1 && rows[rows.length - 1] <= foot && (rows.length === 1 || Math.abs(rows[1] - rows[0] - 1 - Math.min(chart.w / 2, foot)) <= 1), `W: the whole of it above the bar, its edge at rows ${rows.join(' and ')}, the bar from ${foot}`);
  await page.waitForSelector('[data-cyclical-survey]', { timeout: 3000 }).catch(() => {});
  say((await page.locator('[data-cyclical-survey]').count()) === 1, 'the corner says so, and how to get back');
  await page.screenshot({ path: path.join(OUT, 'survey-2-whole-page.png') });
  await sleep(4000);
  const later = await cells(page, '2b-survey');
  const again = edges(later);
  say(unmoved(chart, later) && again.join() === rows.join(), `it holds still (${(alike(chart, later) * 100).toFixed(0)}% cell for cell four seconds on, best fit unmoved)`);

  await page.keyboard.press('w');
  await sleep(2600);
  const back = await cells(page, '3-back');
  const same = alike(drift, back);
  say(edges(back).length === 0 && unmoved(drift, back) && same > own * 0.7, `W again: the same place (${(same * 100).toFixed(0)}% cell for cell, best fit unmoved; as long a wait with no SURVEY ${(own * 100).toFixed(0)}%)`);
  await sleep(800);
  say((await page.locator('[data-cyclical-survey]').count()) === 0, 'and the corner no longer says it');

  await page.keyboard.press('w');
  await sleep(2600);
  await page.keyboard.press('Escape');
  await sleep(2600);
  say(edges(await cells(page, '4-esc')).length === 0, 'ESC goes back too');

  for (let k = 0; k < 24; k += 1) {
    await page.mouse.wheel(0, 120);
    await sleep(120);
  }
  await sleep(1500);
  say(edges(await cells(page, '5-rolled')).length >= 1, 'rolling all the way out gets there');
  await page.mouse.wheel(0, -120);
  await sleep(1500);
  say(edges(await cells(page, '6-in')).length === 0, 'a roll in leaves it');
  // SANDBOX's strip has the key.
  await page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden'));
  await openSandbox(page);
  const key = page.locator('[data-sandbox-key="survey"]');
  say((await key.count()) === 1 && /WHOLE/.test((await key.textContent()) ?? ''), 'SANDBOX\'s strip has [ WHOLE ]');
  await key.click();
  await sleep(2600);
  await cells(page, '7-strip');
  await page.waitForSelector('[data-cyclical-survey]', { timeout: 3000 }).catch(() => {});
  say((await page.locator('[data-cyclical-survey]').count()) === 1, 'and pressed, it shows the whole of it');
  // (Its button keeps the focus: the key must work all the same.)
  await page.keyboard.press('w');
  await sleep(3400);
  say((await page.locator('[data-cyclical-survey]').count()) === 0, 'and W straight after the button takes you back');
  // The beat box plays on W.
  await page.goto(`${BASE}/beatbox`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-cyclical-readout]', { timeout: 60000 });
  await sleep(4000);
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.keyboard.press('w');
  await sleep(400);
  // (The beat box covers the sky, which rests meanwhile and says nothing: put away, it says where it is.)
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(3500);
  say((await page.locator('[data-cyclical-survey]').count()) === 0, 'on the beat box W is its note, not WHOLE');
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden'));
  await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'F24', bubbles: true, cancelable: true })));
  await sleep(400);
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(3500);
  say((await page.locator('[data-cyclical-survey]').count()) === 1, 'and the same look does see WHOLE when nobody else took the W');
  await calm(browser);
  say(errors.length === 0, `no page errors${errors.length > 0 ? `: ${errors[0]}` : ''}`);
  await browser.close();
  console.log(bad === 0 ? '\ndrive-omega-survey: ok' : `\ndrive-omega-survey: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-survey: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
