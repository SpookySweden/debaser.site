/**
 * THE FOOT HIDES (Luke, 2026-12-22; app/lib/ui/foot-hide.ts, dock/FootHideEdge.tsx). A real Chrome on a mock dev server, 1366 x 900.
 *   1. As it comes: the dock and the bar stand, the dock's arrow reads HIDE (▼), the reserves are not 0.
 *   2. The arrow: HIDES is on, and they stay up under the pointer; the pointer gone, they are unseen, unpressable, and the
 *      reserves say 0 (windows take the room).
 *   3. The pointer on the bottom edge: nothing for the first moments, then both rise; off them, they go again.
 *   4. A reload keeps it, hidden from the first paint.
 *   5. The keyboard reaching a dock key brings them up.
 *   6. Fullscreen: the bottom edge brings nothing up.
 *   7. The arrow again (▲, STAY): they stand and reserve their room as in 1.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-foot-hide.cjs
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const state = (page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    const dock = document.querySelector('[data-dock]');
    const bar = document.querySelector('[data-foot-strip], [data-bars-foot] > .bars-slot:not([data-bar-floating])');
    const look = (el) => (el === null ? null : { opacity: getComputedStyle(el).opacity, press: getComputedStyle(el).pointerEvents });
    return {
      hides: root.hasAttribute('data-foot-hide'),
      up: root.hasAttribute('data-foot-up'),
      dock: look(dock),
      bar: look(bar),
      arrow: document.querySelector('[data-dock-hide]')?.getAttribute('data-dock-hide') ?? null,
      streamBox: root.style.getPropertyValue('--stream-box'),
      musicTop: root.style.getPropertyValue('--music-top'),
      kept: localStorage.getItem('debaser.shell.foot-hide.v1'),
    };
  });

async function dismissAsks(page) {
  for (const text of ['NOT NOW', '[ KEEP THESE SETTINGS ]', '[ I NEVER HAD ONE ]', '[ SKIP ]']) {
    const key = page.getByText(text, { exact: false });
    if (await key.count()) await key.first().click({ timeout: 2000 }).catch(() => undefined);
  }
}

(async () => {
  const executablePath = findChrome();
  assert.ok(executablePath, 'no Chrome on this machine');
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-dock][data-dock-settled]', { timeout: 120000 });
    await dismissAsks(page);
    await sleep(800);

    console.log('1. AS IT COMES');
    let now = await state(page);
    assert.equal(now.hides, false);
    assert.equal(now.arrow, 'stays');
    assert.equal(now.dock.opacity, '1');
    assert.ok(Number.parseFloat(now.streamBox) > 0, `the dock reserves its room (${now.streamBox})`);
    const standing = { streamBox: now.streamBox, musicTop: now.musicTop };
    pass(`the dock stands, its arrow reads HIDE, reserves ${now.streamBox} / ${now.musicTop}`);

    console.log('2. THE ARROW HIDES');
    await page.locator('[data-dock-hide]').click();
    now = await state(page);
    assert.equal(now.hides, true);
    assert.equal(now.kept, 'on');
    assert.equal(now.up, true, 'still up under the pointer that pressed it');
    assert.equal(now.dock.opacity, '1');
    await page.mouse.move(600, 300);
    await sleep(1100);
    now = await state(page);
    assert.equal(now.up, false);
    assert.equal(now.dock.opacity, '0');
    assert.equal(now.dock.press, 'none');
    if (now.bar !== null) assert.equal(now.bar.opacity, '0', 'the player bar goes too');
    assert.equal(now.streamBox, '0px');
    assert.equal(now.musicTop === '' ? '0px' : now.musicTop, '0px');
    pass(`pressed: up while the pointer is there; the pointer gone, dock ${now.bar === null ? '' : 'and bar '}unseen and unpressable, reserves 0`);

    console.log('3. THE BOTTOM EDGE');
    await page.mouse.move(683, 899);
    await sleep(250);
    assert.equal((await state(page)).up, false, 'not at once: the pointer has to rest there');
    await sleep(600);
    now = await state(page);
    assert.equal(now.up, true);
    assert.equal(now.dock.opacity, '1');
    assert.equal(now.dock.press, 'auto');
    if (now.bar !== null) assert.equal(now.bar.opacity, '1');
    assert.equal(now.streamBox, '0px', 'risen, it still takes no room: it comes up over the page');
    pass('resting on the bottom edge: nothing at 0.25 s, both up by 0.85 s, over the page');
    // A pass across the edge that does not rest brings nothing.
    await page.mouse.move(600, 300);
    await sleep(1100);
    assert.equal((await state(page)).up, false, 'the pointer off them: gone again');
    await page.mouse.move(683, 899);
    await sleep(150);
    await page.mouse.move(600, 300);
    await sleep(700);
    assert.equal((await state(page)).up, false, 'a quick pass over the edge brings nothing up');
    pass('off them they go again; a quick pass over the edge brings nothing');
    // Up, the pointer on a dock tile keeps it, and the tile takes its press.
    await page.mouse.move(683, 899);
    await sleep(800);
    const tile = await page.locator('[data-dock-key="modules"]').boundingBox();
    await page.mouse.move(tile.x + tile.width / 2, tile.y + tile.height / 2, { steps: 6 });
    await sleep(1200);
    assert.equal((await state(page)).up, true, 'the pointer on the dock keeps it up');
    pass('the pointer on a dock tile keeps it up');
    await page.mouse.move(600, 300);
    await sleep(1100);

    console.log('4. A RELOAD KEEPS IT');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-foot-hide')), true, 'marked before the page wakes');
    await page.waitForSelector('[data-dock][data-dock-settled]', { timeout: 120000 });
    await sleep(500);
    now = await state(page);
    assert.equal(now.dock.opacity, '0');
    assert.equal(now.streamBox, '0px');
    assert.equal(now.arrow, 'hides');
    pass('after a reload: marked from the start, hidden, reserves 0');

    console.log('5. THE KEYBOARD');
    await page.evaluate(() => document.querySelector('[data-dock-key="os"]').focus());
    await page.keyboard.press('Tab');
    await sleep(100);
    now = await state(page);
    assert.equal(now.up, true, 'a dock key reached by Tab brings it up');
    assert.equal(now.dock.opacity, '1');
    await sleep(1500);
    assert.equal((await state(page)).up, true, 'and it stays while the keyboard is on it');
    pass('Tab onto a dock key brings them up, and they stay while the keyboard is there');
    await page.evaluate(() => document.activeElement.blur());
    await page.mouse.move(600, 300);
    await sleep(1100);
    assert.equal((await state(page)).up, false);

    console.log('6. FULLSCREEN');
    await page.mouse.click(600, 300);
    const full = await page.evaluate(() => document.documentElement.requestFullscreen().then(() => true, () => false));
    if (full) {
      await page.mouse.move(683, 899);
      await sleep(900);
      assert.equal((await state(page)).up, false, 'fullscreen: the bottom edge brings nothing up');
      await page.evaluate(() => document.exitFullscreen());
      await sleep(300);
      pass('while something is fullscreen, resting on the bottom edge brings nothing up');
    } else console.log('  --  NOT PROVED: this browser refused fullscreen to the drive');
    await page.mouse.move(600, 300);
    await sleep(700);

    console.log('7. THE ARROW STAYS');
    await page.mouse.move(683, 899);
    await sleep(800);
    await page.locator('[data-dock-hide]').click();
    await sleep(300);
    now = await state(page);
    assert.equal(now.hides, false);
    assert.equal(now.kept, null);
    assert.equal(now.dock.opacity, '1');
    assert.equal(now.streamBox, standing.streamBox, 'the dock reserves its room again');
    assert.equal(now.musicTop, standing.musicTop);
    await page.mouse.move(600, 300);
    await sleep(1100);
    assert.equal((await state(page)).dock.opacity, '1', 'and stays with the pointer gone');
    pass('the arrow again (STAY): they stand, with their room reserved as before');

    await page.setViewportSize({ width: 390, height: 800 });
    await sleep(500);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(wide <= 0, `no sideways scroll at 390 (${wide})`);
    pass('390 wide: no sideways scroll');

    assert.deepEqual(errors, [], 'no page errors');
    console.log(`\nFOOT HIDE: ${passed} held, 0 failed`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(`\nFOOT HIDE: FAILED after ${passed} held\n`, error);
  process.exit(1);
});
