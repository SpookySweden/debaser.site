/**
 * THE FOOT HIDES (Luke, 2026-12-22; app/lib/ui/foot-hide.ts, dock/FootHideEdge.tsx). A real Chrome on a mock dev server, 1366 x 900.
 *   1. As it comes: the dock and the bar stand, the dock's arrow reads HIDE (▼), the reserves are not 0.
 *   2. The arrow: HIDES is on, and they stay up under the pointer; the pointer gone, they are unseen, unpressable, and the
 *      reserves say 0 (windows take the room).
 *  0. (First, in a browser of its own.) Hidden, nothing is left lying over the page (2026-12-23: the unseen box that holds the bars took every press along the
 *      foot of every page): a press near the bottom edge reaches a forum link and ANIMATE's keys; risen, the bar's keys take
 *      theirs; a bar floated out of the hidden foot still does.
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
// `--luke`: his screen, 1920 x 1080 at 80% zoom (2400 x 1350 CSS pixels less the browser's own bars: 2400 x 1290, ratio 0.8).
const LUKE = args.includes('--luke');
const WIDTH = LUKE ? 2400 : 1366;
const HEIGHT = LUKE ? 1290 : 900;
const EDGE_X = Math.round(WIDTH / 2);
const EDGE_Y = HEIGHT - 1;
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

const FOOT = '[data-dock], [data-bars-foot], [data-foot-strip]';
/** How far above the bottom edge the drive presses: inside the box the bars stand in (about 94 px), well clear of the edge's strip. */
const ABOVE = 60;

/**
 * A real press on the middle of `handle`: whether it landed on it. The pointer's going down is what is read (a greyed key
 * reports no click at all); the click itself goes no further, so nothing plays or navigates. A miss says what was there.
 */
async function pressLands(page, handle) {
  const box = await handle.boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await handle.evaluate((element) => {
    window.__landed = false;
    window.addEventListener('pointerdown', (event) => {
      window.__landed = element === event.target || element.contains(event.target);
    }, { capture: true, once: true });
    window.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true, once: true });
  });
  await page.mouse.click(x, y);
  const landed = await page.evaluate(() => window.__landed);
  if (!landed) {
    const there = await page.evaluate(([px, py]) => {
      const at = document.elementFromPoint(px, py);
      return at === null ? 'nothing' : `${at.tagName} "${at.textContent.trim().slice(0, 30)}" ${[...at.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(' ')}${at.closest(':disabled') ? ' (greyed)' : ''}`;
    }, [x, y]);
    console.log(`      at ${Math.round(x)},${Math.round(y)}: ${there}`);
  }
  return landed;
}

/** Where along the line `ABOVE` the edge the foot, not the page, would take a press. */
const covered = (page) =>
  page.evaluate(([y, foot]) => {
    const found = [];
    for (let x = 20; x < window.innerWidth - 20; x += 60) {
      if (document.elementFromPoint(x, y)?.closest(foot)) found.push(x);
    }
    return found;
  }, [HEIGHT - ABOVE, FOOT]);

/** The dev server's own round badge sits in the bottom left corner, over ANIMATE's PLAY; the built site has none. */
const noDevBadge = (page) => page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });

async function underTheFoot(browser) {
  // A browser of its own, hiding from the start: the bar it floats out must not be left to the steps after.
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: LUKE ? 0.8 : 1 });
  await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
  await context.addInitScript(() => window.localStorage.setItem('debaser.shell.foot-hide.v1', 'on'));
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-dock][data-dock-settled]', { timeout: 120000 });
  await dismissAsks(page);
  await noDevBadge(page);
  await page.mouse.move(600, 300);
  await sleep(1500);
  assert.equal((await state(page)).up, false, 'the foot is away');
  const faults = [];
  const want = (ok, what) => {
    console.log(`  ${ok ? 'ok ' : 'NO '} ${what}`);
    if (!ok) faults.push(what);
  };
  const tall = await page.evaluate(() => Math.round(document.querySelector('[data-bars-foot], [data-foot-strip]')?.getBoundingClientRect().height ?? 0));
  assert.ok(tall > ABOVE, `a player bar stands on the foot, or this proves nothing (${tall} px tall)`);

  let taken = await covered(page);
  want(taken.length === 0, `/forum, hidden: nothing of the foot lies ${ABOVE} px above the edge (${taken.length} spot(s) taken)`);
  const link = await page.evaluateHandle(([y, foot]) => {
    // The board's own links first, then its own keys: never the top strip's, which stands above the bars and would pass without the fix.
    const own = () => ['a[href]', 'button:not(:disabled)'].flatMap((what) => [...document.querySelectorAll(`[data-scroll-pane="page"] ${what}`)]);
    for (const anchor of own()) {
      if (anchor.closest(`nav, [data-top-bar], ${foot}`) || anchor.getBoundingClientRect().height < 4) continue;
      let roller = anchor.parentElement;
      while (roller !== null && !(roller.scrollHeight > roller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(roller).overflowY))) roller = roller.parentElement;
      const pane = roller ?? document.scrollingElement;
      const before = anchor.getBoundingClientRect();
      pane.scrollTop += before.top + before.height / 2 - y;
      const box = anchor.getBoundingClientRect();
      if (Math.abs(box.top + box.height / 2 - y) < 12 && box.width > 4) return anchor;
    }
    // A short board has nothing that scrolls that far: one of its own links is set down there instead, unlayered, as page words are.
    for (const anchor of own()) {
      if (anchor.closest(`nav, [data-top-bar], ${foot}`) || anchor.getBoundingClientRect().height < 4) continue;
      Object.assign(anchor.style, { position: 'fixed', left: '200px', top: `${y - 8}px`, height: '16px', overflow: 'hidden' });
      const box = anchor.getBoundingClientRect();
      if (Math.abs(box.top + box.height / 2 - y) < 12 && box.width > 4) return anchor;
      anchor.removeAttribute('style');
    }
    return null;
  }, [HEIGHT - ABOVE, FOOT]);
  assert.ok(link.asElement(), `a link or key of the forum page can be put ${ABOVE} px above the edge`);
  console.log(`      the link: ${await link.asElement().evaluate((anchor) => {
    const box = anchor.getBoundingClientRect();
    const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    const layers = [];
    for (let node = anchor; node !== null; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.zIndex !== 'auto') layers.push(`${node.tagName} ${node.getAttributeNames().filter((name) => name.startsWith('data-')).join(' ')} z${style.zIndex}`);
    }
    return `${Math.round(box.left)},${Math.round(box.top)} ${Math.round(box.width)}x${Math.round(box.height)} "${anchor.textContent.trim().slice(0, 24)}"; on top there: ${anchor.contains(at) ? 'the link' : at?.getAttributeNames().join(' ')}; layers: ${layers.join(' < ') || 'none'}`;
  })}`);
  want(await pressLands(page, link.asElement()), '/forum, hidden: a press on the forum page there reaches it');

  await page.goto(`${BASE}/animate`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-animate-frames-key]', { timeout: 120000 });
  await page.waitForSelector('[data-dock][data-dock-settled]', { timeout: 120000 });
  await dismissAsks(page);
  await noDevBadge(page);
  await page.mouse.move(600, 300);
  await sleep(1200);
  taken = await covered(page);
  want(taken.length === 0, `/animate, hidden: nothing of the foot lies ${ABOVE} px above the edge (${taken.length} spot(s) taken)`);
  for (const [name, key] of [['PLAY', page.getByRole('button', { name: '[ PLAY ]' })], ['FRAMES', page.locator('[data-animate-frames-key]')]]) {
    const box = await key.boundingBox();
    want(await pressLands(page, await key.elementHandle()), `/animate, hidden: ${name} takes its press (${Math.round(HEIGHT - box.y - box.height / 2)} px above the edge)`);
  }

  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-dock][data-dock-settled]', { timeout: 120000 });
  await dismissAsks(page);
  await noDevBadge(page);
  await page.mouse.move(EDGE_X, EDGE_Y);
  await sleep(900);
  assert.equal((await state(page)).up, true, 'resting on the edge still brings the foot back');
  const barKey = page.locator('[data-bars-foot] [data-bar-key="play"], [data-foot-strip] [data-bar-key="play"]').first();
  want(await pressLands(page, await barKey.elementHandle()), 'risen: the player bar\'s PLAY takes its press');
  want(await pressLands(page, await page.locator('[data-dock-key="modules"]').elementHandle()), 'risen: a dock key takes its press');

  // A bar floated out stands mid-screen, inside the same box: it must keep its presses while the foot is away.
  await page.evaluate(() => document.querySelector('[data-bar-slot="personal"] [data-bar-float-key]').click());
  await sleep(900);
  await page.mouse.move(600, 300);
  await sleep(1200);
  assert.equal((await state(page)).up, false);
  assert.equal(await page.evaluate(() => document.querySelector('[data-bar-slot="personal"]').getAttribute('data-bar-floating')), 'true', 'the personal bar floats');
  const floating = page.locator('[data-bar-slot="personal"] [data-bar-key="play"]');
  want(await pressLands(page, await floating.elementHandle()), 'hidden: a floated bar\'s PLAY still takes its press');
  taken = await covered(page);
  want(taken.length === 0, `hidden with a bar floated out: nothing else of the foot lies ${ABOVE} px above the edge (${taken.length} spot(s) taken)`);
  await page.mouse.move(600, 300);
  await page.evaluate(() => document.querySelector('[data-bar-slot="personal"] [data-bar-float-key]').click());
  await sleep(900);
  await page.mouse.move(600, 300);
  await sleep(1200);
  await context.close();
  assert.deepEqual(faults, [], 'what is under the hidden foot takes its press');
}

(async () => {
  const executablePath = findChrome();
  assert.ok(executablePath, 'no Chrome on this machine');
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    console.log('0. UNDER THE HIDDEN FOOT');
    await underTheFoot(browser);
    pass('hidden, the page takes the presses along its foot; risen and floated, the bar takes its own');

    const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: LUKE ? 0.8 : 1 });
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
    await page.mouse.move(EDGE_X, EDGE_Y);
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
    await page.mouse.move(EDGE_X, EDGE_Y);
    await sleep(150);
    await page.mouse.move(600, 300);
    await sleep(700);
    assert.equal((await state(page)).up, false, 'a quick pass over the edge brings nothing up');
    pass('off them they go again; a quick pass over the edge brings nothing');
    // Up, the pointer on a dock tile keeps it, and the tile takes its press.
    await page.mouse.move(EDGE_X, EDGE_Y);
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
    // The dock is one Tab stop (2026-12-23): the next key is an arrow away.
    // Away and back by TAB: the arrows walk only where TAB brought the keyboard.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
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
    // The whole site fullscreen, as the installed app enters it on the first press (installed-fullscreen.ts): the foot still
    // rises (Luke, 2026-12-22: "the module bar doesnt seem to come back when hovering at the bottom of the screen").
    await page.mouse.click(600, 300);
    assert.equal(await page.evaluate(() => document.documentElement.requestFullscreen().then(() => true, () => false)), true, 'the browser lets the drive put the site fullscreen');
    await sleep(300);
    await page.mouse.move(600, 300);
    await sleep(900);
    assert.equal((await state(page)).up, false);
    await page.mouse.move(EDGE_X, EDGE_Y);
    await sleep(900);
    now = await state(page);
    assert.equal(now.up, true, 'the whole site fullscreen: resting on the bottom edge still brings them up');
    assert.equal(now.dock.opacity, '1');
    pass('the whole site fullscreen (the installed app): resting on the bottom edge brings them up');
    await page.mouse.move(600, 300);
    await sleep(1100);
    assert.equal((await state(page)).up, false, 'and they go again');
    // A picture fullscreen on top of it (a room's stage, a player): the edge is its own bar's, nothing rises.
    await page.mouse.click(600, 300);
    assert.equal(await page.evaluate(() => {
      const box = document.createElement('div');
      box.setAttribute('data-drive-picture', '');
      document.body.append(box);
      return box.requestFullscreen().then(() => true, () => false);
    }), true, 'the browser lets the drive put a box fullscreen');
    await sleep(300);
    await page.mouse.move(EDGE_X, EDGE_Y);
    await sleep(900);
    assert.equal((await state(page)).up, false, 'a picture fullscreen: the bottom edge brings nothing up');
    pass('a picture fullscreen on top of the site: resting on the bottom edge brings nothing up');
    // Back out of the picture to the still-fullscreen site: it rises again.
    await page.mouse.move(600, 300);
    await page.evaluate(() => document.exitFullscreen());
    await sleep(400);
    assert.equal(await page.evaluate(() => document.fullscreenElement === document.documentElement), true, 'back on the fullscreen site');
    await page.evaluate(() => document.querySelector('[data-drive-picture]').remove());
    await page.mouse.move(EDGE_X, EDGE_Y);
    await sleep(900);
    assert.equal((await state(page)).up, true, 'out of the picture, the site still fullscreen: it rises again');
    pass('out of the picture, back on the fullscreen site: it rises again');
    await page.mouse.move(600, 300);
    await page.evaluate(() => document.exitFullscreen());
    await sleep(1100);
    assert.equal((await state(page)).up, false);
    // The edge is easy to hit: the bottom 5 pixels of the screen all feel the pointer (about 4 on a screen zoomed to 80%).
    for (const up of [1, 3, 5]) {
      await page.mouse.move(EDGE_X, HEIGHT - up);
      await sleep(900);
      assert.equal((await state(page)).up, true, `${up} px above the bottom edge still brings them up`);
      await page.mouse.move(600, 300);
      await sleep(1100);
    }
    pass('1, 3 and 5 px above the bottom edge all bring them up');

    console.log('7. THE ARROW STAYS');
    await page.mouse.move(EDGE_X, EDGE_Y);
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
