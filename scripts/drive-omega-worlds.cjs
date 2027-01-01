#!/usr/bin/env node
/**
 * THE PICKER on the real page (docs/lanes/picker/REPORT.md), by a real pointer, wheel and keys, nothing live: WORLDS on, from the web in to a sun; its list, a press, the keyboard, its own key, SHOW.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-worlds.cjs [--size 1920x1080] [--name fine]        pictures: Temp/shots/worlds/<name>-<width>-*.png
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const opt = (name, or) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]; };
const BASE = opt('--base', null), [WIDE, TALL] = opt('--size', '1920x1080').split('x').map(Number), NAME = opt('--name', 'fine');
if (BASE === null) { console.error('drive-omega-worlds: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-worlds.cjs`'); process.exit(2); }
setTimeout(() => { console.error('drive-omega-worlds: stopped at its 9-minute limit'); process.exit(3); }, 9 * 60_000).unref();
/** The same moment of the same universe each run: cycle 2552, four tenths in. */
const MOMENT = Date.UTC(2026, 11, 5) + (2552 + 1 + 0.4) * 600_000;
const OUT = 'Temp/shots/worlds';

(async () => {
  mkdirSync(OUT, { recursive: true });
  const wrong = [], browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 });
  await context.addInitScript((ms) => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + ms;
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, worlds: 'on' }));
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: 'nextjs-portal { visibility: hidden !important }' })));
  }, MOMENT - Date.now());
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  page.on('worker', (worker) => worker.evaluate((ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; }, MOMENT - Date.now()).catch(() => {}));
  page.on('pageerror', (error) => wrong.push(`page error: ${error}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);
  await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
  await sleep(2000);
  const ask = (what, holds) => { if (!holds) wrong.push(what); console.log(`${holds ? 'ok  ' : 'WRONG'} ${what}`); };
  const shot = (what) => page.screenshot({ path: `${OUT}/${NAME}-${WIDE}-${what}.png` });
  const list = () => page.evaluate(() => {
    const box = document.querySelector('[data-system-list]');
    if (box === null) return null;
    const r = box.getBoundingClientRect(), foot = document.querySelector('[data-cyclical-readout]')?.getBoundingClientRect(), name = box.querySelector('.system-name'), line = [...box.querySelectorAll('.system-line')].find((e) => e.getClientRects().length > 0);
    return { up: box.dataset.up === 'yes', opacity: Number(getComputedStyle(box).opacity), x: r.x, y: r.y, r: r.right, b: r.bottom, foot: foot?.top ?? null, tight: box.dataset.tight, scrolls: box.dataset.scrolls !== undefined, more: box.querySelector('[data-system-more]')?.innerText ?? '', tall: Math.round(r.height), cards: [...box.querySelectorAll('[data-system-card]')].map((c) => c.innerText.replace(/\n/g, ' | ')), picked: box.querySelector('[aria-current="true"]')?.closest('[data-system-card]')?.dataset.systemCard ?? null, name: parseFloat(getComputedStyle(name).fontSize), line: line === undefined ? 0 : parseFloat(getComputedStyle(line).fontSize), focus: document.activeElement?.closest('[data-system-card]')?.dataset.systemCard ?? null, moons: box.querySelectorAll('.system-moon').length };
  });
  const wait = async (holds, most = 30_000) => { const from = Date.now(); for (;;) { const now = await list(); if (holds(now)) return now; if (Date.now() - from > most) return null; await sleep(200); } };
  // In, as the drive of MARK AND GO goes: a few rolls at a spot, then the + key, which goes in to the galaxy nearest the middle; then rolled in till a sun is come to and says what it has.
  const title = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
  const inside = (t) => / (GALAXY|SYSTEM|STAR|PLANET)$/.test(t), has = (l) => l?.up === true && l.cards.length >= 3;
  const corner = () => page.evaluate(() => document.querySelector('[data-cyclical-readout]')?.innerText.replace(/\n+/g, ' | ') ?? '');
  let now = null, rolls = 0;
  for (const [px, py] of [[0.4, 0.4], [0.62, 0.42], [0.33, 0.62], [0.55, 0.65], [0.7, 0.3], [0.25, 0.3], [0.5, 0.5]]) {
    await page.mouse.move(WIDE * px, TALL * py);
    for (let n = 0; n < 40 && !inside(await title()); n += 1, rolls += 1) { if (n < 6) await page.mouse.wheel(0, -100); else await page.keyboard.press('+'); await sleep(150); }
    // (One that is not lit yet, or is burnt out, has no suns to read: out again.)
    if (inside(await title()) && !/GALAXY · (UNLIT|SPENT|SWALLOWED)/.test(await corner())) {
      await page.mouse.move(WIDE / 2, TALL / 2);
      for (let n = 0; n < 90 && !has(now) && !/ PLANET$/.test(await title()); n += 1, rolls += 1) { await page.mouse.wheel(0, -100); await sleep(250); now = await list(); }
      now = await wait(has, 4000) ?? (await list());
    }
    console.log(`${rolls} rolls, ${await title()}`, JSON.stringify(now));
    if (!has(now)) console.log(`  the corner: ${await corner()}`);
    if (has(now)) break;
    for (let n = 0; n < 9 && inside(await title()); n += 1) { await page.keyboard.press('Escape'); await sleep(900); }
    // (Once more, and the whole web is in view again.)
    await page.keyboard.press('Escape'); await sleep(900);
  }
  if (!has(now)) await shot('never');
  ask('at a sun the list comes', now?.up === true);
  if (now?.up === true) {
    await sleep(1500); now = await list(); await shot('sun');
    ask(`its words are large enough (${now.name}, ${now.line})`, now.name >= 16 && now.line >= 13);
    ask('it stands over the corner words, in the window', now.y >= 0 && now.b <= (now.foot ?? TALL) && now.r < WIDE);
    ask('the sun is the one picked', now.picked === 'sun');
    const before = now;
    const cards = await page.locator('[data-system-key="world"]:not([disabled])').count(), to = Math.min(1, cards - 1);
    const key = page.locator('[data-system-key="world"]:not([disabled])').nth(to);
    await key.hover(); await sleep(900); await shot('pointed');
    await key.click(); now = await wait((l) => l !== null && l.picked !== 'sun' && l.up);
    ask(`a card pressed is gone to (${now?.picked})`, now !== null); await sleep(9000); await shot('world'); now = await list();
    ask('its card is open and the list stands', now.up && /YEARS/.test(now.more) && /EARTHS/.test(now.more));
    ask(`no card has moved (${before.y}, ${now.y})`, before.y === now.y && before.tall === now.tall);
    if (now.moons > 0) { await page.locator('.system-moon').first().click(); await sleep(4000); await shot('moon'); ask('a moon is ringed', (await page.locator('.system-moon[aria-pressed="true"]').count()) === 1); }
    // The keyboard: in, down, there, out.
    await page.keyboard.press('l'); await sleep(200); now = await list(); ask(`L goes into the list (${now.focus})`, now.focus !== null);
    await page.keyboard.press('ArrowUp'); await sleep(100); const up = (await list()).focus; ask(`up goes up (${up})`, up !== now.focus);
    const was = (await list()).picked; await page.keyboard.press('Enter'); now = await wait((l) => l !== null && l.picked !== was && l.up); ask(`Enter goes there (${now?.picked})`, now !== null && now.picked === up);
    await page.keyboard.press('l'); await sleep(200); ask('L gives the keys back', (await list()).focus === null);
    // Put away, and back.
    await page.click('[data-omega-worlds-key]'); ask('[ WORLDS ] puts it away', (await wait((l) => l === null || !l.up, 5000)) !== undefined && !(await list())?.up); await sleep(900); await shot('away');
    await page.click('[data-omega-worlds-key]'); ask('and has it back', (await wait((l) => l?.up === true, 8000)) !== null);
    await page.keyboard.press('s'); await sleep(1800); ask('set out for a room there is none', (await list())?.up !== true); await page.keyboard.press('Escape'); ask('and after it there is', (await wait((l) => l?.up === true, 8000)) !== null);
    // The whole universe comes, and stays, with the list out of its way; and back.
    await page.keyboard.press('w'); await sleep(5000); ask('W: the whole universe stands', (await page.locator('[data-cyclical-survey]').count()) === 1 && (await list())?.up !== true); await shot('whole'); await page.keyboard.press('w'); ask('and the list is there again after it', (await wait((l) => l?.up === true, 15000)) !== null);
    // The site's own window lies over it.
    await page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden')); await sleep(1500); await shot('window');
    const over = await page.evaluate(() => { const box = document.querySelector('[data-system-list]')?.getBoundingClientRect(), frame = document.querySelector('[data-site-window="frame"]')?.getBoundingClientRect(); if (!box || !frame) return 'none'; const [x, y] = [Math.max(box.left, frame.left) + 4, Math.max(box.top, frame.top) + 20]; if (x > Math.min(box.right, frame.right) || y > Math.min(box.bottom, frame.bottom)) return 'apart'; return document.elementFromPoint(x, y)?.closest('[data-system-list]') ? 'under it' : 'over it'; });
    ask(`the site's window and the list: ${over}`, over !== 'under it');
  }
  await browser.close();
  if (wrong.length > 0) { console.log(`\n${wrong.length} wrong:\n${wrong.join('\n')}`); process.exit(1); }
  console.log('\nall right');
})().catch((e) => { console.error(e); process.exit(1); });
