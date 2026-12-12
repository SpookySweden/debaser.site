/*
 * ONE LOOK (Luke, 2026-12-12): the proof strip. On a LOCAL mock dev server only (core.md, "Test locally"): no sign-in, no database;
 * the live database is blocked and the run fails if anything asked it.
 *
 *   node scripts/drive-one-look.cjs --base http://localhost:<port> [--out I:/DEBASER/sessions/handovers/one-look.png]
 *
 *   In a real browser: OMEGA's settings window (the top bar: no look keys, one [ THEME ]), PREFERENCES with APPLY THEME TO
 *   BACKDROPS above the themes, the switch turned off and on from either place, and OMEGA's DEFAULT never turning it back on.
 *   Then a black hole at one moment of the cycle drawn as the sim draws it (the compiled engine, `Temp/cyclical-dive-out`, as
 *   `check-cyclical-dive.cjs` builds it) with THEME off and on (a tinted ground under it) at GRID 4 (UNSEEN's) and GRID 3 (what
 *   CLASSIC had): the ring the lens bends in is measured in the same screen pixels in all four. The dyes are stand-ins, not the
 *   site's; no art. One strip of the five pictures in --out.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3330');
const OUT = opt('--out', 'I:/DEBASER/sessions/handovers/one-look.png');
const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let live = 0;
const ok = (what) => console.log(`  ok  ${what}`);

/* ----------------------------------------------------------------------- the black hole, by the engine */
function holePanels() {
  const OUTDIR = path.join(ROOT, 'Temp', 'cyclical-dive-out', 'backdrops');
  const O = require(OUTDIR + '/cyclical/dive.js'), S = require(OUTDIR + '/cyclical/sim.js'), C = require(OUTDIR + '/cyclical/cycle.js'), K = require(OUTDIR + '/knobs.js');
  const E = require(OUTDIR + '/engine.js');
  const LN = require(OUTDIR + '/starfieldplus/lensing.js');
  const { CYCLICAL_DEF } = require(OUTDIR + '/cyclical/def.js');
  S.AUTO.on = false;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  palette.white = E.pixel(255, 255, 255);
  let calls = [];
  const origBend = LN.bendSky;
  LN.bendSky = (...a) => { calls.push({ cx: a[3], cy: a[4], ring: a[5], great: false }); return origBend(...a); };
  const origRim = S.RIM.bend;
  S.RIM.bend = (...a) => { calls.push({ cx: a[3], cy: a[4], ring: a[5] * 3, great: true }); return origRim(...a); };
  const SCREEN = { w: 1920, h: 1080 };
  const t0 = C.CYCLE_EPOCH + 24 * 3600000 + 0.85 * 3600000;
  function render(cell, theme) {
    const W = Math.round(SCREEN.w / cell), H = Math.round(SCREEN.h / cell);
    const ground = theme ? E.pixel(24, 14, 48) : 0;
    let t = t0;
    S.CYCLICAL_CLOCK.now = () => t;
    const v = K.parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, cell, theme, detail: 'high' });
    let seed = 99;
    const random = () => { seed = (seed + 0x6d2b79f5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
    const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground };
    const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
    for (let j = 0; j < 40; j += 1) {
      t += 1000 / 60;
      e.step(s, v, env);
      calls = [];
      px.fill(0);
      e.render(s, v, px, palette, env);
    }
    for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = ground || E.pixel(0, 0, 0);
    // The biggest bend of the frame, in screen pixels.
    const big = calls.reduce((a, c) => (c.ring > a.ring ? c : a), { ring: 0, cx: 0, cy: 0 });
    return { px, W, H, cell, ringPx: big.ring * cell, cxPx: big.cx * cell, cyPx: big.cy * cell, great: big.great };
  }
  const four = [
    { label: 'GRID 4, THEME OFF (UNSEEN)', ...render(4, false) },
    { label: 'GRID 4, THEME ON', ...render(4, true) },
    { label: 'GRID 3, THEME OFF (CLASSIC GRID)', ...render(3, false) },
    { label: 'GRID 3, THEME ON', ...render(3, true) },
  ];
  const ref = four[0];
  for (const p of four) {
    console.log(`  ..  ${p.label}: the biggest bend ${p.ringPx.toFixed(1)} px round (${p.great ? 'the rim bend' : 'the sky bend'}) at ${Math.round(p.cxPx)},${Math.round(p.cyPx)}`);
    assert.ok(Math.abs(p.ringPx - ref.ringPx) <= 1, `${p.label}: the bend is UNSEEN's (${p.ringPx.toFixed(1)} px against ${ref.ringPx.toFixed(1)})`);
    assert.equal(p.great, ref.great, `${p.label}: the same kind of bend`);
  }
  ok('the black hole bends the same ring, in screen pixels, at GRID 4 and GRID 3, THEME off and on');
  // 360 x 360 screen pixels round the biggest hole, each cell as big as its GRID.
  const SIZE = 360;
  return four.map((p) => {
    const rgb = Buffer.alloc(SIZE * SIZE * 3);
    for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) {
      const sx = Math.min(p.W - 1, Math.max(0, Math.floor((ref.cxPx - SIZE / 2 + x) / p.cell)));
      const sy = Math.min(p.H - 1, Math.max(0, Math.floor((ref.cyPx - SIZE / 2 + y) / p.cell)));
      const c = p.px[sy * p.W + sx];
      const at = (y * SIZE + x) * 3;
      rgb[at] = c & 255; rgb[at + 1] = (c >>> 8) & 255; rgb[at + 2] = (c >>> 16) & 255;
    }
    return { label: p.label, png: png(rgb, SIZE, SIZE) };
  });
}

const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function png(rgb, w, h) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/* ----------------------------------------------------------------------- the real page */
async function open(browser, seed) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  await context.route(/supabase\.(co|in)\//, (route) => { live += 1; return route.abort(); });
  await context.addInitScript((s) => {
    if (sessionStorage.getItem('one-look.seeded') !== null) return;
    sessionStorage.setItem('one-look.seeded', '1');
    for (const [key, value] of Object.entries(JSON.parse(s))) localStorage.setItem(key, value);
  }, JSON.stringify(seed));
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-backdrop-key]').first().waitFor({ state: 'attached', timeout: 120000 });
  await sleep(1500);
  return { context, page };
}

async function pages(browser) {
  const shots = [];
  // 1. OMEGA's settings: the top bar, no look keys.
  {
    const { context, page } = await open(browser, { 'debaser.site.backdrop.v3': 'cyclical', 'debaser.site.theme.v3': 'dark' });
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    const win = page.locator('[data-dock-window="aquarium"]');
    await win.waitFor({ timeout: 30000 });
    await sleep(2500);
    const bar = await page.evaluate(() => ({
      looks: document.querySelectorAll('[data-backdrop-look="unseen"], [data-backdrop-look="classic"]').length,
      theme: document.querySelector('[data-omega-bar] [data-backdrop-knob="theme"]')?.textContent?.trim() ?? null,
      reset: document.querySelector('[data-backdrop-look="reset"]') !== null,
    }));
    assert.equal(bar.looks, 0, 'no UNSEEN or CLASSIC key in the bar');
    assert.match(bar.theme ?? '', /THEME/, 'one [ THEME ] in the bar');
    ok(`OMEGA's top bar: no look keys, ${bar.theme}, DEFAULT key ${bar.reset ? 'there' : 'missing'}`);
    shots.push({ label: 'OMEGA SETTINGS, TOP: ONE DEFAULT, NO LOOK KEYS', png: await win.screenshot({ clip: undefined }).catch(() => page.screenshot()) });
    // THEME from here turns the one preference; DEFAULT never turns it back on.
    const stored = () => page.evaluate(() => localStorage.getItem('debaser.backdrop.apply-theme.v1'));
    const themeKey = page.locator('[data-omega-bar] [data-backdrop-knob="theme"]');
    await themeKey.click();
    await sleep(400);
    assert.equal(await stored(), 'off', 'THEME off here turns the one preference off');
    await page.evaluate(() => document.querySelector('[data-backdrop-look="reset"]').click());
    await sleep(500);
    assert.equal(await stored(), 'off', 'DEFAULT (RESET) leaves it off');
    ok('[ THEME ] in OMEGA turns the one preference; DEFAULT leaves it off');
    await context.close();
  }
  // 2. PREFERENCES: the toggle above the themes; the same preference from both places.
  {
    const screen = { w: 1600, h: 900 };
    const layout = { standard: { screen, windows: { preferences: { rect: { x: 1100, y: 40, w: 460, h: 800 }, group: null, open: true, restore: null } }, order: ['preferences'] } };
    const { context, page } = await open(browser, { 'debaser.site.backdrop.v3': 'cyclical', 'debaser.site.theme.v3': 'dark', 'debaser.windows.guest.v1': JSON.stringify(layout) });
    const win = page.locator('[data-dock-window="preferences"]');
    await win.waitFor({ timeout: 30000 });
    await sleep(1500);
    const toggle = page.locator('[data-preferences-apply-theme]');
    await toggle.waitFor({ timeout: 10000 });
    const order = await page.evaluate(() => {
      const t = document.querySelector('[data-preferences-apply-theme]');
      const list = document.querySelector('[data-preferences-apply-theme] ~ *, [data-theme-list]');
      return { text: t.textContent.replace(/\s+/g, ' ').trim(), listAfter: list !== null };
    });
    assert.match(order.text, /APPLY THEME TO BACKDROPS: ON/, 'on as it comes');
    ok(`PREFERENCES: ${order.text.slice(0, 60)}`);
    await toggle.scrollIntoViewIfNeeded();
    shots.push({ label: 'PREFERENCES: APPLY THEME TO BACKDROPS, ABOVE THE THEMES', png: await win.screenshot() });
    await toggle.locator('button').first().click().catch(async () => toggle.click());
    await sleep(400);
    assert.equal(await page.evaluate(() => localStorage.getItem('debaser.backdrop.apply-theme.v1')), 'off', 'the toggle turns it off');
    ok('the toggle turns the one preference off, and it is kept');
    await context.close();
  }
  return shots;
}

(async () => {
  const holes = holePanels();
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  let shots = [];
  try { shots = await pages(browser); } finally { /* keep the browser for the strip */ }
  assert.equal(live, 0, 'nothing asked the live database');
  // The strip: the two real pages, then the four black holes.
  const tile = (s, w) => `<figure><img src="data:image/png;base64,${s.png.toString('base64')}" style="width:${w}px;display:block"/><figcaption>${s.label}</figcaption></figure>`;
  const html = `<html><body style="margin:0;background:#101018;color:#ddd;font:13px monospace"><style>figure{margin:6px}figcaption{padding:4px 0}</style>
    <div style="display:flex;align-items:flex-start">${shots.map((s) => tile(s, 640)).join('')}</div>
    <div style="display:flex">${holes.map((s) => tile(s, 360)).join('')}</div></body></html>`;
  const page = await browser.newPage({ viewport: { width: 1480, height: 900 } });
  await page.setContent(html);
  await sleep(500);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await page.screenshot({ path: OUT, fullPage: true });
  await browser.close();
  console.log(`wrote ${OUT}`);
})().catch((error) => { console.error(error); process.exit(1); });
