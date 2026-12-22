#!/usr/bin/env node
/**
 * ONE STORY (docs/lanes/one-story/BRIEF.md, 2026-12-22): CYCLICAL OMEGA's words as a browser shows them, at 1280 wide, on a local dev
 * server on mock data (it signs nobody in; nothing may reach the live database).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-one-story.cjs
 *
 * SANDBOX scrubbed to the middle of every act (each line prints; the corner fits the screen, and no act's word is cut in its cell of
 * the strip); a knot's hover against the corner's title, and the label under a still hand going on with the clock; the key; into a
 * galaxy with the = key; then WATCH THE CYCLE from in there, through the turn, with no age greater than the universe's at any tick.
 * Four pictures go to docs/lanes/one-story/. It stops itself after 8 minutes.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-one-story-drive');
const SHOTS = path.join(ROOT, 'docs', 'lanes', 'one-story');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (!BASE) {
  console.error('drive-omega-one-story: needs --base (run it through Temp/run-mock-drive.cjs)');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-one-story: stopped at its 8-minute limit');
  process.exit(3);
}, 8 * 60_000).unref();
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '--strictNullChecks', 'app/lib/backdrops/cyclical/cosmology.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
const K = require(path.join(OUT, 'cyclical', 'cosmology.js'));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIDE = 1280;
const number = (text) => {
  const [, n, unit] = /([\d,.]+)(?: (BILLION|MILLION))?/.exec(text);
  return Number(n.replace(/,/g, '')) * ({ BILLION: 1e9, MILLION: 1e6 }[unit] ?? 1);
};

(async () => {
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    const context = await browser.newContext({ viewport: { width: WIDE, height: 800 }, deviceScaleFactor: 2 });
    await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'));
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('[data-cyclical-readout]', { timeout: 60000 });
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
    await sleep(3000);
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
    await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
    const slider = page.locator('[data-sandbox-pace]');
    const live = async () => slider.fill(Number(await slider.getAttribute('data-live-at')).toFixed(4));
    const corner = () =>
      page.evaluate(() => {
        const text = (s) => document.querySelector(s)?.textContent ?? null;
        const r = document.querySelector('[data-cyclical-readout]').getBoundingClientRect();
        return { title: text('[data-cyclical-title]'), clock: text('[data-cyclical-clock]'), galaxy: text('[data-cyclical-galaxy]'), where: text('[data-cyclical-where]'), width: text('[data-cyclical-width]'), pace: text('[data-time-scale]'), x: r.left, y: r.top, w: r.width, h: r.height };
      });
    const say = (what, c) => console.log(`      ${what} (${Math.round(c.w)} wide): ${[c.title, c.clock, c.galaxy, c.where, c.width, c.pace].filter((t) => t !== null).join(' | ')}`);
    const scrub = async (f) => {
      const cells = await page.evaluate(() => {
        const r = document.querySelector('[data-sandbox-cycle]').getBoundingClientRect();
        return { x: r.left, y: r.top, width: r.width, height: r.height };
      });
      const k = K.ACT_SPANS.findIndex((a) => f >= a.from && f < a.to);
      const act = K.ACT_SPANS[k];
      await page.mouse.click(cells.x + (cells.width * (k + (f - act.from) / (act.to - act.from))) / K.ACT_SPANS.length, cells.y + cells.height / 2);
      await page.waitForFunction((name) => document.querySelector('[data-cyclical-title]')?.textContent.includes(` · ${name}`), act.name, { timeout: 15000 });
      await sleep(1500);
    };
    const picture = async (name, c, wide, high) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), clip: { x: Math.max(0, c.x - 8), y: Math.max(0, c.y - 8), width: Math.min(WIDE - Math.max(0, c.x - 8), wide), height: high } });
    const fits = (c, what) => assert.ok(c.x >= 0 && c.x + c.w <= WIDE, `${what}: the corner fits ${WIDE} (${c.x} + ${c.w})`);
    await live();

    // Every act.
    for (const act of K.ACT_SPANS) {
      const f = (act.from + act.to) / 2;
      await scrub(f);
      const c = await corner();
      say(act.name, c);
      fits(c, act.name);
      const cut = await page.evaluate(() => [...document.querySelectorAll('[data-sandbox-phase]')].filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map((el) => el.textContent));
      assert.deepEqual(cut, [], `no act's word is cut in the strip at ${WIDE}`);
    }

    // The long middle, and a knot's hover there.
    await scrub(0.33);
    let c = await corner();
    await picture('1-the-long-middle', c, c.w + 16, c.h + 16);
    let hover = null;
    const label = () => page.evaluate(() => document.querySelector('[data-cyclical-label]')?.textContent ?? null);
    for (let y = 220; y < 620 && hover === null; y += 40)
      for (let x = 200; x < 1100 && hover === null; x += 60) {
        await page.mouse.move(x, y);
        await sleep(750);
        const said = await label();
        if (said !== null && said.startsWith('KNOT')) hover = { x, y, said };
      }
    assert.ok(hover !== null, 'a knot was named');
    console.log(`      hover: ${hover.said}`);
    assert.equal(hover.said.split(' · ')[1], (await corner()).title.split(' · ')[2], "the hover's name for the moment is the corner's");
    await page.screenshot({ path: path.join(SHOTS, '2-a-knots-hover.png'), clip: { x: Math.max(0, Math.min(hover.x - 340, WIDE - 640)), y: hover.y - 80, width: 640, height: 200 } });
    // The hand held still, the clock sent into the next act (the arrow keys would move it: x100 by the slider's own key).
    await slider.focus();
    for (let n = 0; n < 2; n += 1) await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => !document.querySelector('[data-cyclical-title]').textContent.includes('FRICTION'), null, { timeout: 60000 }).catch(() => {});
    await sleep(2500);
    const later = await label();
    c = await corner();
    console.log(`      the same still hand later: ${later} (${c.title})`);
    assert.ok(later === null || later !== hover.said, 'the label under a still hand is not frozen');
    if (later !== null && later.startsWith('KNOT')) assert.equal(later.split(' · ')[1], c.title.split(' · ')[2], 'and still says what the corner says');
    await live();

    // The key.
    await scrub(0.33);
    await page.locator('[data-sandbox-key="key"]').click();
    const card = page.locator('[data-sandbox-key-card]');
    const says = await card.locator('[data-key-row]').evaluateAll((rows) => rows.map((row) => `${row.textContent}: ${row.title}`));
    console.log(`      the key, and what each says under the pointer: ${says.join(' / ')}`);
    assert.deepEqual(says.filter((line) => /MOST/.test(line)).map((line) => line.split(':')[0]), ['DWARF'], 'the most common, in the key');
    await card.screenshot({ path: path.join(SHOTS, '3-the-key.png') });
    await page.locator('[data-sandbox-key="key"]').click();

    // Into a galaxy.
    await page.mouse.move(WIDE / 2 + 90, 330);
    let inside = false;
    for (let n = 0; n < 60 && !inside; n += 1) {
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press('=');
      await sleep(n < 14 ? 100 : 900);
      inside = !/· COSMOS$/.test((await corner()).title);
    }
    assert.ok(inside, 'into a galaxy');
    await sleep(6000);
    c = await corner();
    say('INSIDE', c);
    fits(c, 'inside a galaxy');
    await picture('4-inside-a-galaxy', c, c.w + 16, c.h + 16);

    // Paused, neither pace runs, and the corner says what the strip says (`claude/look-at-it` 8).
    await page.locator('[data-sandbox-key="pause"]').click();
    await sleep(2500);
    c = await corner();
    say('PAUSED', c);
    assert.equal(c.pace, 'ITS WORLDS AND THE UNIVERSE TIME STOPPED', 'paused');
    await page.locator('[data-sandbox-key="pause"]').click();

    // The whole cycle from in there, over the turn: no age greater than the universe's.
    await page.locator('[data-sandbox-key="watch"]').click();
    let was = '';
    let turned = 0;
    let ticks = 0;
    for (const end = Date.now() + 66_000; Date.now() < end; await sleep(250)) {
      c = await corner();
      ticks += 1;
      const years = /([\d,.]+(?: (?:BILLION|MILLION))?) YEARS IN/.exec(c.galaxy ?? '');
      const age = /AGE ([\d,.]+(?: (?:BILLION|MILLION))?) YEARS?/.exec(c.clock);
      if (years !== null && !/^0 YEARS/.test(years[0])) assert.ok(age !== null && number(years[1]) <= number(age[1]) + 1e8, `older than its universe: ${c.galaxy} | ${c.clock}`);
      fits(c, 'inside a galaxy');
      if (/FROM CYCLE/.test(c.galaxy ?? '')) {
        turned += 1;
        // (The meters come once a second.)
        if (turned > 8) assert.match(c.clock, /E — P — F —$/, `the last universe's bars: ${c.clock}`);
      }
      assert.ok(!/AS YOU FOUND IT/.test(c.galaxy ?? ''), `at speed it goes on with the universe: ${c.galaxy}`);
      const key = `${c.title} ${(c.galaxy ?? '').replace(/[\d.]+/g, '')}`;
      if (key !== was) say('watching', c);
      was = key;
    }
    console.log(`      ${ticks} ticks watched, ${turned} of them past the turn`);
    assert.deepEqual(errors, [], 'no page errors');
  } finally {
    await browser.close();
  }
  console.log('drive-omega-one-story: OK (four pictures in docs/lanes/one-story)');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
