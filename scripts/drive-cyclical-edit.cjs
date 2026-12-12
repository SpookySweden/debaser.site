#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's EDIT card and saved scenes in a real browser (SPEC-starfield-3 pushes 5 and 7), at 1366 x 768.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-cyclical-edit.cjs [--shots <folder>]
 *
 * On a local dev server on mock data only (it signs nobody in; nothing may reach the live database):
 *   1. dives into a galaxy, flies to the nearest sun, goes into SANDBOX and presses the sun: its card opens, every row whole
 *      inside the window, every key of it reachable; [ + ] on MASS changes the number; [ RESET ], [ CLOSE ];
 *   2. follows a planet and presses it: its card, the same; and (BODY EDITOR F1) the planet still lit where it was pressed
 *      five seconds after its mass edit (BODY EDITOR B2: the edit keeps it on a re-fitted rail, the visit following it);
 *   3. [ SCENES ]: a name and [ SAVE ], the scene listed; ESC shuts the row before it leaves SANDBOX; after the page is loaded
 *      afresh the scene is still there and [ LOAD ] puts the galaxy back (the label's title is inside a galaxy again);
 *      [ DELETE ] asks once more, then it is gone.
 * What is put back, bit for bit, is Temp/check-cyclical-dive.cjs's section 15; here: the page and the sky's thread do it.
 * The clock is put 30% into the next cycle, so the web is formed whatever the hour. It stops itself after 8 minutes.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
setTimeout(() => {
  console.error('drive-cyclical-edit: stopped at its 8-minute limit');
  process.exit(3);
}, 8 * 60_000).unref();

const W = 1366;
const H = 768;
const SETTINGS = '[data-dock-window="aquarium"]';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function main() {
  const base = arg('--base', null);
  if (base === null) throw new Error('needs --base (run it through Temp/run-mock-drive.cjs)');
  const shots = arg('--shots', null);
  if (shots !== null) fs.mkdirSync(shots, { recursive: true });
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H } });
    await context.addInitScript(() => {
      try {
        localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      } catch {
        // No storage: the run fails on what it expects next.
      }
    });
    // The page and the sky's thread see the clock at 30% into the next cycle (drive-cyclical's `webbed`): the dive needs the web
    // formed, and the real clock in PRIMORDIAL BLACK HOLES (minutes 1 to 5 of every hour) has no galaxy to dive into.
    const EPOCH = Date.UTC(2026, 11, 5, 0, 0, 0);
    const HOUR = 60 * 60_000;
    const webbed = EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1.3) * HOUR;
    const shift = (at) => {
      const real = Date.now.bind(Date);
      const by = at - real();
      Date.now = () => real() + by;
    };
    await context.addInitScript(shift, webbed);
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('worker', (worker) => worker.evaluate(shift, webbed).catch(() => {}));
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    // (Said only if the way in fails: what the page and the sky's thread complained of.)
    const said = [];
    page.on('console', (message) => message.type() === 'error' && said.push(message.text()));
    const shot = async (name) => {
      if (shots !== null) await page.screenshot({ path: path.join(shots, `${name}.png`) });
    };
    const goto = async () => {
      await page.goto(`${base}/forum`, { waitUntil: 'load', timeout: 180000 });
      await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
      await sleep(3000);
    };
    const sheet = async () => {
      if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(SETTINGS).waitFor({ timeout: 30000 });
    };
    const knob = async (key) => {
      await sheet();
      await page.locator(`${SETTINGS} [data-backdrop-knob="${key}"]`).click();
    };
    const sky = async (key) => {
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press(key);
    };
    const shut = async () => {
      await page.keyboard.press('Escape');
      await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 });
      await sleep(300);
    };
    const meter = async () => {
      await sheet();
      const text = (await page.locator(`${SETTINGS} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      await shut();
      return text;
    };
    const title = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
    const sandbox = async () => {
      await knob('sandbox');
      await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
      await sleep(2500);
    };
    // (CYCLICAL's 0ee71953: = dives one rung at a time, about 20 presses from the web into a galaxy, nothing between them.)
    const dive = async () => {
      for (let n = 0; n < 20; n += 1) {
        await sky('=');
        await sleep(250);
      }
      await sleep(1500);
      for (let n = 0; n < 12 && !/SYSTEMS IN VIEW/.test(await meter()); n += 1) {
        await sky('=');
        await sleep(1200);
      }
      return meter();
    };

    // The card open now: its id, its rows, and whether all of it can be seen and pressed.
    const card = () =>
      page.evaluate(() => {
        const el = document.querySelector('[data-inspect-card]');
        if (el === null) return null;
        const holder = document.querySelector('[data-omega-inspect]').getBoundingClientRect();
        const strip = document.querySelector('[data-sandbox-strip]')?.getBoundingClientRect() ?? null;
        const rows = [...el.querySelectorAll('[data-inspect-row]')].map((row) => row.getAttribute('data-inspect-row'));
        const wide = [...el.querySelectorAll('[data-inspect-row]')].filter((row) => row.scrollWidth > row.clientWidth + 1).map((row) => row.getAttribute('data-inspect-row'));
        return { id: el.getAttribute('data-inspect-card'), line: el.querySelector('[data-inspect-line]').textContent, text: el.innerText, rows, wide, box: { top: holder.top, right: holder.right, bottom: holder.bottom }, strip: strip === null ? null : strip.top };
      });
    const rowText = (key) => page.locator(`[data-inspect-row="${key}"] .text-accent-ink`).innerText();
    /** Presses round the middle of the screen, nearest first, until a card that `wanted` takes is open. */
    const press = async (wanted, reach) => {
      const spots = [];
      for (let y = -reach; y <= reach; y += 9) for (let x = -reach; x <= reach; x += 9) spots.push([x, y]);
      spots.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
      for (const [x, y] of spots.slice(0, 120)) {
        await page.mouse.click(W / 2 + x, H / 2 + y);
        await sleep(250);
        const open = await card();
        if (open !== null && wanted(open.id)) return { ...open, at: { x: W / 2 + x, y: H / 2 + y } };
      }
      return null;
    };
    const whole = async (open, what) => {
      assert.ok(open.rows.includes('mass') && open.rows.length >= 4, `${what}: its rows (${open.rows.join(', ')})`);
      assert.deepEqual(open.wide, [], `${what}: no row wider than the card`);
      assert.ok(open.box.right <= W && open.box.bottom <= H, `${what}: inside the window (its bottom ${open.box.bottom.toFixed(0)} of ${H})`);
      assert.ok(open.strip === null || open.box.bottom <= open.strip + 1, `${what}: clear of the strip (its bottom ${open.box.bottom.toFixed(0)}, the strip from ${open.strip})`);
      // Playwright's own test of a key: in sight (scrolled to if need be) and nothing over it.
      for (const key of ['[ RESET ]', '[ CLOSE ]']) await page.locator('[data-inspect-card] button', { hasText: key }).click({ trial: true, timeout: 5000 });
      for (const key of open.rows) await page.locator(`[data-inspect-row="${key}"]`).scrollIntoViewIfNeeded();
    };
    /** How many cells are lit (not the dark sky) in an 80-cell box round `at`, from a screenshot of it. */
    const lit = async (at) => {
      const sharp = require('sharp');
      const box = { x: Math.max(0, at.x - 40), y: Math.max(0, at.y - 40), width: 80, height: 80 };
      const { data, info } = await sharp(await page.screenshot({ clip: box })).raw().toBuffer({ resolveWithObject: true });
      let n = 0;
      for (let i = 0; i < data.length; i += info.channels) if (data[i] + data[i + 1] + data[i + 2] > 150) n += 1;
      return n;
    };
    const heavier = async (what) => {
      const before = await rowText('mass');
      const key = page.locator('[data-inspect-row="mass"] button', { hasText: '[ + ]' });
      for (let n = 0; n < 3; n += 1) {
        await key.click({ timeout: 5000 });
        await sleep(400);
      }
      await sleep(800);
      const after = await rowText('mass');
      assert.notEqual(after, before, `${what}: [ + ] on MASS changes it (${before})`);
      return `MASS ${before} to ${after}`;
    };

    await goto();
    const dived = await dive();
    if (!/SYSTEMS IN VIEW/.test(dived)) {
      // The sky bare (SANDBOX's own rule puts every window away): what the = key had to dive into.
      await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
      await sleep(1500);
      await shot('dive-missed');
    }
    assert.ok(/SYSTEMS IN VIEW/.test(dived), `the = key dives into a galaxy (${dived.slice(0, 100)}; ${await title()}; page errors: ${errors.join(' | ').slice(0, 400) || 'none'}; console: ${said.join(' | ').slice(0, 600) || 'none'})`);
    await knob('nearest');
    await sleep(5000);
    await shut();
    await sandbox();
    // The flight ends going round a sun, at the middle of the screen: its card first.
    const sun = await press((id) => /^s[0-9]+b?$/.test(id), 60);
    assert.ok(sun !== null, 'pressing the sun at the middle opens its card');
    console.log(`      ${sun.id}: ${sun.line} (${sun.rows.join(', ')})`);
    await shot('card-sun');
    await whole(sun, "the sun's card");
    const suns = await heavier("the sun's card");
    await shot('card-sun-heavier');
    console.log(`  ok  the sun's card: ${sun.rows.length} rows, ${suns}`);
    await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
    await sleep(800);
    await page.locator('[data-inspect-card] button', { hasText: '[ CLOSE ]' }).click();
    await sleep(500);
    assert.equal(await card(), null, '[ CLOSE ] puts the card away');
    for (let n = 0; n < 4 && (await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox'))); n += 1) {
      await page.keyboard.press('Escape');
      await sleep(600);
    }
    await knob('follow');
    await sleep(4000);
    await shut();
    await sandbox();
    const planet = await press((id) => !/^s[0-9]+b?$/.test(id), 60);
    assert.ok(planet !== null, 'pressing the planet followed opens its card');
    console.log(`      ${planet.id}: ${planet.line} (${planet.rows.join(', ')})`);
    await shot('card-1');
    await whole(planet, 'the first card');
    // BODY EDITOR F1: the planet stays where it was pressed through its mass edit and after (the camera held on it, not its sun).
    const litBefore = await lit(planet.at);
    const one = await heavier('the first card');
    await shot('card-1-heavier');
    await sleep(5000);
    const litLater = await lit(planet.at);
    await shot('card-1-later');
    assert.ok(litBefore >= 12 && litLater >= litBefore * 0.4, `the planet stays where it was pressed through its mass edit (lit cells round it: ${litBefore} before, ${litLater} five seconds after)`);
    console.log(`  ok  the planet stays in view through its mass edit (lit cells round where it was pressed: ${litBefore} before, ${litLater} five seconds after)`);
    assert.deepEqual(errors, [], 'no page errors (the card)');
    console.log(`  ok  a body's card in a real browser: ${planet.id}, ${planet.rows.length} rows, ${one}`);

    // The scenes.
    const where = await title();
    await page.locator('[data-sandbox-key="scenes"]').click();
    await page.locator('[data-sandbox-scenes]').waitFor({ timeout: 5000 });
    await page.locator('[data-scene-name]').fill('test one');
    await page.locator('[data-sandbox-key="scene-save"]').click();
    await page.locator('[data-scene="TEST ONE"]').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-scene-word]').innerText(), 'SAVED TEST ONE', 'it says it is saved');
    const strip = await page.evaluate(() => {
      const el = document.querySelector('[data-sandbox-strip]');
      const box = el.getBoundingClientRect();
      return { left: box.left, right: box.right, bottom: box.bottom, over: el.scrollWidth - el.clientWidth };
    });
    assert.ok(strip.left >= 0 && strip.right <= W && strip.bottom <= H && strip.over <= 1, `the strip with its scenes fits the window (${JSON.stringify(strip)})`);
    await shot('scenes');
    await page.keyboard.press('Escape');
    await page.locator('[data-sandbox-scenes]').waitFor({ state: 'detached', timeout: 5000 });
    assert.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox')), 'ESC shuts the scenes and stays in SANDBOX');
    console.log(`  ok  [ SCENES ]: saved (in "${where}"), listed, ESC shuts the row only`);

    await goto();
    assert.ok(/ · COSMOS$/.test(await title()), `the page loaded afresh is on the web (${await title()})`);
    await sandbox();
    await page.locator('[data-sandbox-key="scenes"]').click();
    await page.locator('[data-scene="TEST ONE"] [data-sandbox-key="scene-load"]').click({ timeout: 10000 });
    await sleep(3000);
    const back = await title();
    assert.equal(await page.locator('[data-scene-word]').innerText(), 'LOADED TEST ONE', 'it says it is loaded');
    assert.ok(/ · (GALAXY|SYSTEM|PLANET)$/.test(back), `the galaxy is back (${back}; saved in ${where})`);
    await shot('scenes-loaded');
    const gone = page.locator('[data-scene="TEST ONE"] [data-sandbox-key="scene-delete"]');
    await gone.click();
    assert.equal(await gone.innerText(), '[ SURE? ]', '[ DELETE ] asks once more');
    await gone.click();
    await page.locator('[data-scene="TEST ONE"]').waitFor({ state: 'detached', timeout: 5000 });
    assert.deepEqual(errors, [], 'no page errors (the scenes)');
    console.log(`  ok  after the page is loaded afresh the scene is still there; [ LOAD ] puts it back (${back}); [ DELETE ] asks, then it is gone`);
    await context.close();
  } finally {
    await browser.close();
  }
  console.log('drive-cyclical-edit: OK');
}

main().catch((error) => {
  console.error(`drive-cyclical-edit: FAILED: ${error && error.message ? error.message : error}`);
  process.exit(1);
});
