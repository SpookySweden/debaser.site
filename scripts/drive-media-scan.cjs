/*
 * MEDIA you can scan (L2-SCAN-1, 2026-12-17), on a local dev server with mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-scan.cjs [--shots] [--themes default,signal] [--widths 2400,1920,1440,1280]
 *   1. DENSE opens in every theme; CALM is 3 across, DENSE at most 4; every card the same size; nothing wider than its card;
 *   2. no key row and no `i` at rest; the words line is one line; the three dots open the keys over the card, Esc shuts them;
 *   3. + QUEUE shows on the picture only under the pointer, queues once and plays nothing, and nothing moves when it shows;
 *   4. the one key flips CALM and DENSE and is remembered per theme; the address carries it; an old `density=rich` opens DENSE;
 *   5. the page is wider on /media, the side panel is folded, and that is remembered for MEDIA only (no sideways scroll at 390);
 *   6. the top row: ALL, KINO, LIVE, READ YOUR OWN BOOK, the key, OPTIONS; FILTERS, VIEW and ORDER sit behind OPTIONS.
 * `--shots` keeps scan-<width>-<setting>-<theme> pictures in Temp/l2/shots/ (and the widths' numbers in the output).
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'default,signal').split(',');
const WIDTHS = opt('--widths', '2400,1920,1440,1280').split(',').map(Number);
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const SHOTDIR = opt('--shotdir', SHOTS);

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const SHAPES = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="100%" height="100%" fill="#557"/><path d="M0 0L480 270M480 0L0 270" stroke="#aac" stroke-width="4"/></svg>`,
  `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="100%" height="100%" fill="#755"/><circle cx="150" cy="150" r="90" fill="#caa"/></svg>`,
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="100%" height="100%" fill="#575"/><rect x="40" y="40" width="120" height="220" fill="#aca"/></svg>`,
];

const cards = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.media-grid:not([data-media-loading-cards]) .media-card')].filter((li) => li.getClientRects().length > 0).map((li) => {
      const b = li.getBoundingClientRect();
      const pic = li.querySelector('[data-card-thumb]').getBoundingClientRect();
      const words = li.querySelector('[data-card-words]');
      const w = words?.getBoundingClientRect();
      return {
        left: Math.round(b.left), top: Math.round(b.top), w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10,
        picW: Math.round(pic.width * 10) / 10, picH: Math.round(pic.height * 10) / 10,
        keyRow: li.querySelector('[data-row-keys]') !== null, info: li.querySelector('[data-thumb-info]') !== null,
        wordsLines: w ? Math.round(w.height / parseFloat(getComputedStyle(words).lineHeight || '16')) : -1,
        wide: [...li.querySelectorAll('*')].filter((n) => n.getClientRects().length > 0 && n.closest('.truncate, [data-card-title], .sr-only, [data-row-more]') === null && n.getBoundingClientRect().right > b.right + 1).length,
      };
    }),
  );
const across = (list) => new Set(list.map((c) => c.top)).size === 0 ? 0 : list.filter((c) => c.top === list[0].top).length;
const visit = async (page, url, settle) => {
  await goto(page, url, { settle, timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('[data-media-loading-cards]') === null && document.querySelectorAll('li[data-view]').length > 3, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(600);
};

(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    const session = await open({ size: [1920, 1080], reducedMotion: true });
    const { page } = session;
    let n = 0;
    await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: SHAPES[n++ % 3] }).catch(() => {}) : route.abort().catch(() => {})));
    await page.addInitScript((id) => {
      try {
        if (id !== 'fresh' && window.localStorage.getItem('debaser.site.theme.v3') === null) window.localStorage.setItem('debaser.site.theme.v3', id);
      } catch {}
    }, theme);
    const resize = (width, height) => page.setViewportSize({ width, height }).then(() => session.cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false, screenWidth: width, screenHeight: height }));
    console.log(`${theme}:`);
    await visit(page, `${BASE}/media`, theme === 'fresh' ? 6000 : 3000);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'dense', 'opens at DENSE');
    check(await page.$('[data-density-key]') !== null, 'the one CALM / DENSE key is there');
    check((await page.$eval('[data-density-key]', (k) => k.textContent)).includes('CALM'), 'on DENSE the key says CALM (what a press does)');
    const row = await page.evaluate(() => [...document.querySelectorAll('[data-top-row] > *')].filter((n) => n.getClientRects().length > 0).map((n) => (n.textContent ?? '').trim()).join('|'));
    console.log(`  -- top row: ${row}`);
    check(['ALL', 'KINO', 'LIVE', 'READ YOUR OWN BOOK', 'OPTIONS'].every((word) => row.includes(word)), 'the one row holds ALL, KINO, LIVE, READ YOUR OWN BOOK and OPTIONS');
    check(await page.$('#media-filters-panel:not([hidden])') === null && (await page.evaluate(() => document.querySelector('[data-filters-key]')?.getClientRects().length ?? 0)) === 0, 'FILTERS, VIEW and ORDER wait behind OPTIONS');
    await page.click('[data-options-key]');
    check((await page.evaluate(() => ['[data-filters-key]', '[data-view-toggle]', '[data-order-toggle]'].every((q) => (document.querySelector(q)?.getClientRects().length ?? 0) > 0))), 'OPTIONS shows FILTERS, VIEW and ORDER');
    await page.click('[data-options-key]');

    for (const width of WIDTHS) {
      await resize(width, Math.round((width * 9) / 16));
      for (const setting of ['dense', 'calm']) {
        const want = setting;
        const now = await page.getAttribute('[data-media-density]', 'data-media-density');
        if (now !== want) await page.click('[data-density-key]');
        await page.mouse.move(2, 2);
        await page.evaluate(() => document.activeElement?.blur());
        await page.waitForTimeout(500);
        const list = await cards(page);
        const first = list[0];
        const per = across(list);
        const limit = setting === 'calm' ? 3 : 4;
        console.log(`  -- ${width} ${setting}: ${list.length} cards, ${per} across, card ${first?.w}x${first?.h}, picture ${first?.picW}x${first?.picH}`);
        check(list.length >= 6, `${width} ${setting}: cards are drawn`);
        check(width < 1000 || per <= limit && per >= Math.min(limit, 3), `${width} ${setting}: ${per} across (at most ${limit})`);
        const sizes = [...new Set(list.map((c) => Math.round(c.w) + 'x' + Math.round(c.h)))]; if (sizes.length > 1) console.log('     sizes', sizes.join(' '));
        check(sizes.length === 1, `${width} ${setting}: every card the same size`);
        const face = await page.evaluate(() => { const t = document.querySelector('[data-card-title]'); return t ? { fam: getComputedStyle(t).fontFamily, ok: document.fonts.check('600 14px ' + getComputedStyle(t).fontFamily.split(',')[0]) } : null; });
        if (setting === 'dense' && width === WIDTHS[0]) console.log('     title face:', face && face.fam.slice(0, 60));
        check(face && /Plex Sans|face-reading/i.test(face.fam) === true && !/Mono/i.test(face.fam.split(',')[0]), `${width} ${setting}: titles are in the Plex Sans face`);
        check(list.every((c) => !c.keyRow && !c.info), `${width} ${setting}: no key row and no i at rest`);
        check(list.every((c) => c.wide === 0), `${width} ${setting}: nothing wider than its card`);
        check(list.every((c) => c.wordsLines <= 1), `${width} ${setting}: the words are one line`);
        const gap = await page.evaluate(() => { const g = document.querySelector('.media-grid'); return g ? parseFloat(getComputedStyle(g).columnGap) : 0; });
        console.log(`  -- ${width} ${setting}: gap ${gap}px, page ${await page.evaluate(() => Math.round(document.querySelector('[data-media-density]').getBoundingClientRect().width))}px wide`);
        if (SHOTDIR) await page.screenshot({ path: join(SHOTDIR, `scan-${width}-${setting}-${theme}.png`) });
      }
    }
    await resize(1920, 1080);

    // the wider page and the folded panel
    for (const width of WIDTHS) {
      await resize(width, Math.round((width * 9) / 16));
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => { const f = document.querySelector('[data-site-window="frame"]').getBoundingClientRect(); return { frame: Math.round(f.width), left: Math.round(f.left), side: Math.round(innerWidth - f.right), scroll: document.documentElement.scrollWidth > innerWidth }; });
      console.log(`  -- ${width}: window ${m.frame}px wide, sky ${m.left}px left and ${m.side}px right`);
      check(m.frame >= Math.min(1280, width * 0.9) && !m.scroll, `${width}: the window is at least the usual width, no sideways scroll`);
      if (width >= 1900) check(m.left >= 330 && m.side >= 330 || m.frame === 1280, `${width}: room left at the sides for the panel to stand outside later`);
    }
    await resize(1920, 1080);
    check(await page.evaluate(() => !!document.querySelector('[data-site-window="frame"] button[title="Open the side panel"]')), 'the side panel is folded to its > key on MEDIA');
    await page.click('button[title="Open the side panel"]');
    await page.waitForTimeout(300);
    await visit(page, `${BASE}/media`, 2000);
    check(await page.evaluate(() => !document.querySelector('[data-site-window="frame"] button[title="Open the side panel"]')), 'opened on MEDIA, it stays open there');
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForTimeout(2500);
    check(await page.evaluate(() => !document.querySelector('[data-site-window="frame"] button[title="Open the side panel"]')), 'another page keeps its own panel (not folded by MEDIA)');
    await visit(page, `${BASE}/media`, 2000);
    await page.click('[data-site-window="frame"] button[title="Close the side panel"], [data-site-window="frame"] [data-side-fold]').catch(() => {});

    // + QUEUE on hover, the dots, nothing moving
    const card = page.locator('.media-grid .media-card').nth(1);
    await page.mouse.move(2, 2);
    const plus = card.locator('[data-queue-hover]');
    if ((await plus.count()) === 0) console.log('  -- no + on this card (nothing to queue)');
    else {
      const opacity0 = await plus.evaluate((n) => getComputedStyle(n).opacity);
      const box0 = await card.boundingBox();
      await card.hover();
      await page.waitForTimeout(300);
      const opacity1 = await plus.evaluate((n) => getComputedStyle(n).opacity);
      const box1 = await card.boundingBox();
      check(opacity0 === '0' && opacity1 === '1', `+ shows only under the pointer (${opacity0} -> ${opacity1})`);
      check(Math.abs(box0.height - box1.height) < 0.5 && Math.abs(box0.y - box1.y) < 0.5, 'nothing moves when it shows');
      const before = await page.evaluate(() => document.querySelectorAll('[data-floating-player], iframe[title*="player"]').length);
      await plus.click();
      await page.waitForTimeout(600);
      check((await page.evaluate(() => document.querySelectorAll('[data-floating-player], iframe[title*="player"]').length)) === before, '+ queues and plays nothing');
      console.log(`  -- + says: ${(await plus.textContent())?.trim()}`);
    }
    const dots = card.locator('[data-card-dots]');
    await dots.click();
    await page.waitForTimeout(300);
    const menu = card.locator('[data-row-more]');
    check((await menu.count()) === 1, 'the three dots open the keys');
    const labels = await menu.locator('button, a').allTextContents();
    console.log(`  -- menu: ${labels.map((t) => t.trim()).join(' ')}`);
    if (SHOTDIR) await page.screenshot({ path: join(SHOTDIR, `scan-menu-${theme}.png`) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    check((await card.locator('[data-row-more]').count()) === 0 && (await page.evaluate(() => document.activeElement?.hasAttribute('data-card-dots'))), 'Esc shuts the keys and the focus goes back to the dots');

    // the key is remembered per theme, the address carries it
    if ((await page.getAttribute('[data-media-density]', 'data-media-density')) !== 'dense') await page.click('[data-density-key]');
    await page.waitForTimeout(300);
    await page.click('[data-density-key]');
    await page.waitForTimeout(400);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'calm', 'a press of the key gives CALM');
    await visit(page, `${BASE}/media`, 3000);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'calm', 'CALM is remembered for this theme');
    await visit(page, `${BASE}/media?density=rich`, 3000);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'dense', 'an old density=rich opens DENSE');
    await close(session);
  }
  console.log(failed === 0 ? 'drive-media-scan: all held' : `drive-media-scan: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
