/*
 * SIGNAL coverage pictures and the CLASSIC no-change proof (l2-signal-1), on a mock dev server:
 *   node Temp/run-mock-drive.cjs Temp/l2/signal-shots.cjs --out Temp/l2/signal [--themes signal,tigerbread-crumb,dark]
 * Per theme, desktop 1280 x 900 with reduced motion: the board, /media grid, nothing found, ADVANCED open, a key with the keyboard on it,
 * the QUEUE window over the board, a forum thread; then 390 wide: no sideways scroll on three pages. For every theme it also writes a
 * hash of the computed colours of every element on /media and /forum, so a run on main and a run on the branch can be compared
 * (the same hash = no element changed colour). A word on whether the scanline layer is drawn is printed per theme.
 */
const { mkdirSync, writeFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const { close, goto, open } = require('../../scripts/browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const OUT = opt('--out', join('Temp', 'l2', 'signal'));
const THEMES = opt('--themes', 'signal,tigerbread-crumb,dark').split(',');
mkdirSync(OUT, { recursive: true });

const sums = {};
const say = (ok, what) => console.log(`  ${ok ? 'ok  ' : 'NOTE'} ${what}`);

async function seed(page, theme) {
  await page.addInitScript((id) => {
    try {
      window.localStorage.setItem('debaser.site.theme.v3', id);
    } catch {}
  }, theme);
}

async function styleHash(page) {
  return page.evaluate(() => {
    const rows = [];
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      rows.push([el.tagName, s.color, s.backgroundColor, s.borderTopColor, s.textShadow, s.outlineColor].join('|'));
    }
    return rows.join('\n');
  });
}

(async () => {
  for (const theme of THEMES) {
    console.log(`== ${theme}`);
    const desk = await open({ size: [1280, 900], mobile: false, reducedMotion: true });
    const { page } = desk;
    await seed(page, theme);
    const shot = (name) => page.screenshot({ path: join(OUT, `${theme}-${name}.png`) });

    await goto(page, `${BASE}/`, { settle: 3500 });
    await shot('board');
    const scan = await page.evaluate(() => getComputedStyle(document.body, '::after').content);
    say(true, `scanline layer content: ${scan}`);

    await goto(page, `${BASE}/media?view=grid`, { settle: 3500 });
    await shot('media-grid');
    const hash1 = await styleHash(page);

    await goto(page, `${BASE}/media?q=zzqqxxnothing`, { settle: 3000 });
    await shot('media-nothing-found');

    await goto(page, `${BASE}/media?view=grid`, { settle: 3000 });
    try {
      await page.getByText(/ADVANCED/i).first().click({ timeout: 4000 });
      await page.waitForTimeout(600);
      await shot('media-advanced-open');
      say(true, 'ADVANCED opened');
    } catch {
      say(false, 'ADVANCED key not found');
    }

    // The keyboard's ring: tab a few times, then a picture.
    await goto(page, `${BASE}/media?view=grid`, { settle: 3000 });
    for (let i = 0; i < 6; i += 1) await page.keyboard.press('Tab');
    await shot('media-focus-ring');
    const ring = await page.evaluate(() => {
      const el = document.activeElement;
      const s = el ? getComputedStyle(el) : null;
      return s ? { tag: el.tagName, outline: s.outlineColor, width: s.outlineWidth, style: s.outlineStyle } : null;
    });
    say(!!ring && ring.style !== 'none', `focus ring: ${JSON.stringify(ring)}`);

    // QUEUE (the player bar's key) over the board.
    await goto(page, `${BASE}/media?view=grid`, { settle: 3000 });
    try {
      await page.getByText(/QUEUE/).last().click({ timeout: 4000 });
      await page.waitForTimeout(900);
      await shot('queue-window');
      say(true, 'QUEUE opened');
    } catch {
      say(false, 'QUEUE key not found');
    }

    await close(desk);
    const fsess = await open({ size: [1280, 900], mobile: false, reducedMotion: true });
    const fpage = fsess.page;
    await seed(fpage, theme);
    const fshot = (name) => fpage.screenshot({ path: join(OUT, `${theme}-${name}.png`) });
    await goto(fpage, `${BASE}/forum`, { settle: 3500 });
    await fshot('forum');
    const hash2 = await styleHash(fpage);
    console.log('  links', JSON.stringify(await fpage.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => /forum|thread|post/i.test(h)).slice(0, 6))));
    try {
      const link = fpage.locator('a[href*="/forum/"], a[href*="thread"], a[href*="post"]').first();
      await link.click({ timeout: 4000 });
      await fpage.waitForTimeout(2500);
      await fshot('forum-thread');
      say(true, 'a forum thread opened');
    } catch {
      say(false, 'no thread link found to open');
    }
    sums[theme] = createHash('sha1').update(hash1 + '\n' + hash2).digest('hex');
    await close(fsess);

    const phone = await open({ size: [390, 844], mobile: true, reducedMotion: true });
    await seed(phone.page, theme);
    for (const path of ['/', '/media?view=grid', '/forum']) {
      await goto(phone.page, `${BASE}${path}`, { settle: 3000 });
      const sideways = await phone.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      say(!sideways, `390 wide, ${path}: ${sideways ? 'SCROLLS SIDEWAYS' : 'no sideways scroll'}`);
      if (path === '/media?view=grid') await phone.page.screenshot({ path: join(OUT, `${theme}-phone-media.png`) });
    }
    await close(phone);
  }
  writeFileSync(join(OUT, 'style-hashes.json'), JSON.stringify(sums, null, 2));
  console.log('style hashes', JSON.stringify(sums));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
