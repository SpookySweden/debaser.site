/*
 * PANEL-1: the side panel comes out of the window (Luke, 2026-12-17). Driven with a real pointer on a mock dev server:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-side-panel.cjs     (starts a mock dev server, runs this, stops it)
 *   node scripts/drive-side-panel.cjs --base http://localhost:3362 [--only <part>] [--shots]
 *
 * Parts: places (every place, drag in and out, x, the spot, Esc, a press that does not travel), room (smaller browser, FILL WINDOW,
 * HIDE WINDOW), keys (MOVE and the keyboard), windows (the shelf windows open beside it on either side), pages (a reload and a page
 * change in every place), themes (every place in the themes and the materials, signed in and out), screens (the four sizes),
 * extras (browser FULLSCREEN, a profile page, the player bars, COMMS kept while it moves), pictures (the five places in signal and default at 2400x1350, with --shots). Each part measures: the panel's box against the
 * window's, that the page gains the panel's width when it leaves, and that nothing overlaps. Mock data only; the "account" is a
 * made-up one in the browser's mock store.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const ONLY = opt('--only', null);
const SHOTS_ON = args.includes('--shots');
const SHOTS = join('Temp', 'browse', 'side-panel');
mkdirSync(SHOTS, { recursive: true });

const PLACE_KEY = 'debaser.shell.sidebar.place.v1';
const HOME_KEY = 'debaser.shell.sidebar.v1';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failures = [];
const notes = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok    ${what}`);
};
const fail = (what, why) => {
  failures.push(`${what}: ${why}`);
  console.log(`  FAIL  ${what}: ${why}`);
};
/** The same, for an assertion that has to ask the page first. */
async function soon(what, fn) {
  try {
    await fn();
    pass(what);
  } catch (error) {
    fail(what, String(error.message).split('\n')[0]);
  }
}
/** One assertion that records instead of stopping, so a part shows every miss. */
function check(what, fn) {
  try {
    fn();
    pass(what);
  } catch (error) {
    fail(what, String(error.message).split('\n')[0]);
  }
}

const SEED = (kept, extra) => `(() => {
  try {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    const kept = ${JSON.stringify(kept)};
    for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, value);
    ${extra.signedIn ? `
    const held = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...held, users: [user], sessionUserId: user.id }));` : ''}
  } catch {}
})()`;

/** A fresh browser tab at `size`, with what the reader had kept already in place. */
async function open(browser, { w = 2400, h = 1350, kept = {}, signedIn = true, path = '/forum', reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error.message)));
  await context.addInitScript(SEED({ 'debaser.cookies.v1': 'accepted', ...kept }, { signedIn }));
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.waitForSelector('[data-site-window="frame"]', { state: 'attached', timeout: 240000 });
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);
  await sleep(1500);
  page.drivErrors = errors;
  page.ctx = context;
  return page;
}

const rectOf = (page, selector) =>
  page.evaluate((sel) => {
    const element = document.querySelector(sel);
    if (element === null) return null;
    const box = element.getBoundingClientRect();
    return { x: box.left, y: box.top, w: box.width, h: box.height, r: box.right, b: box.bottom };
  }, selector);
const ASIDE = '[data-side-panel]';
const FRAME = '[data-site-window="frame"]';
const PANE = '[data-scroll-pane="page"]';
const GRIP = '[data-side-grip]';
const marks = (page) =>
  page.evaluate(() => ({ place: document.documentElement.getAttribute('data-panel-place'), collapsed: document.documentElement.hasAttribute('data-panel-collapsed'), slide: document.documentElement.hasAttribute('data-panel-slide') }));
const kept = (page) => page.evaluate((key) => ({ place: localStorage.getItem(key), home: localStorage.getItem('debaser.shell.sidebar.v1') }), PLACE_KEY);
const keptPlace = async (page) => {
  const raw = (await kept(page)).place;
  return raw === null ? null : JSON.parse(raw);
};
const centre = (rect) => ({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
const overlaps = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;

/** A real pointer: down on the title line, travel in steps, optionally let go. */
async function carry(page, to, { release = true, steps = 14, from = null } = {}) {
  const grip = await rectOf(page, `${ASIDE} ${GRIP}`);
  assert.ok(grip, 'the title line is there');
  // The dotted part of the line is the handle; its keys are not.
  const start = from ?? (await page.evaluate(() => {
    const dots = document.querySelector('[data-side-grip] .side-grip-dots').getBoundingClientRect();
    return { x: dots.left + dots.width / 2, y: dots.top + dots.height / 2 };
  }));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let step = 1; step <= steps; step += 1) {
    await page.mouse.move(start.x + ((to.x - start.x) * step) / steps, start.y + ((to.y - start.y) * step) / steps);
    await sleep(15);
  }
  await sleep(120);
  if (release) {
    await page.mouse.up();
    await sleep(500);
  }
}

async function frameAndSlot(page) {
  const frame = await rectOf(page, FRAME);
  const aside = await rectOf(page, ASIDE);
  return { frame, aside };
}

/** Where a drop lands for each place, from the window's box. */
const spots = (frame, width) => ({
  right: { x: frame.r + width / 2, y: frame.y + 220 },
  left: { x: frame.x - width / 2, y: frame.y + 220 },
  float: { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 },
});

async function shot(page, name) {
  if (SHOTS_ON) await page.screenshot({ path: join(SHOTS, `${name}.png`) });
}

/* ---------------------------------------------------------------------------------------------------- */

async function partPlaces(browser) {
  console.log('PLACES (2400x1350, signed in)');
  const page = await open(browser);
  const home = await frameAndSlot(page);
  const homePane = await rectOf(page, PANE);
  check('HOME open: the panel stands inside the window on the right, with its title line', () => {
    assert.ok(home.aside && home.aside.r <= home.frame.r + 1 && home.aside.x > home.frame.x + 400, JSON.stringify(home.aside));
  });
  const m0 = await marks(page);
  check('HOME open: no place marks', () => assert.equal(m0.place, null));
  await soon('HOME open: a title line is drawn at HOME too', async () => assert.ok(await page.$(`${ASIDE} ${GRIP}`)));

  // A press that does not travel is not a drag.
  const dots = await page.evaluate(() => {
    const box = document.querySelector('[data-side-grip] .side-grip-dots').getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  });
  await page.mouse.move(dots.x, dots.y);
  await page.mouse.down();
  await page.mouse.move(dots.x + 2, dots.y + 1);
  await page.mouse.up();
  await sleep(250);
  await soon('a press that does not travel moves nothing', async () => {
    assert.equal((await marks(page)).place, null);
    assert.equal(await page.$('[data-side-cue]'), null, 'no cues after a press');
  });

  // While carried: the spot and the edges light up, and the page keeps its place.
  const width = home.aside.w;
  const where = spots(home.frame, width);
  await carry(page, where.right, { release: false });
  const cues = await page.$$eval('[data-side-cue]', (list) => list.map((cue) => ({ place: cue.getAttribute('data-side-cue'), hot: cue.hasAttribute('data-hot') })));
  check('while carried: its own spot and both edges light up, the edge under the pointer is the hot one', () => {
    assert.deepEqual(cues.map((cue) => cue.place).sort(), ['attached-left', 'attached-right', 'home']);
    assert.deepEqual(cues.filter((cue) => cue.hot).map((cue) => cue.place), ['attached-right']);
  });
  const lifted = await rectOf(page, ASIDE);
  check('while carried: the panel follows the pointer', () => assert.ok(Math.abs(lifted.x + lifted.w / 2 - where.right.x) < width, JSON.stringify(lifted)));
  const paneWhile = await rectOf(page, PANE);
  check('while carried from its spot: the page keeps its width until it lands', () => assert.ok(Math.abs(paneWhile.w - homePane.w) < 2, `${paneWhile.w} vs ${homePane.w}`));
  await shot(page, 'carried');
  // Esc puts it back.
  await page.keyboard.press('Escape');
  await sleep(300);
  const back = await rectOf(page, ASIDE);
  check('Esc during a drag puts it back where it was', () => {
    assert.ok(Math.abs(back.x - home.aside.x) < 2 && Math.abs(back.y - home.aside.y) < 2, JSON.stringify(back));
  });
  await soon('Esc: no place marks, nothing kept, no cues', async () => {
    assert.equal((await marks(page)).place, null);
    assert.equal((await kept(page)).place, null);
    assert.equal(await page.$('[data-side-cue]'), null);
  });
  await page.mouse.up();

  // Drop on the right edge: ATTACHED, flush, same top and height, one outline; the page gains the panel's width.
  await carry(page, where.right);
  let now = await frameAndSlot(page);
  const attachedPane = await rectOf(page, PANE);
  await soon('drop on the right edge: ATTACHED right', async () => assert.equal((await marks(page)).place, 'attached-right'));
  check('ATTACHED right: flush to the window\'s right edge, one outline (it shares the window\'s line)', () => {
    assert.ok(Math.abs(now.aside.x - (now.frame.r - 2)) <= 1, `panel left ${now.aside.x} vs window right ${now.frame.r}`);
  });
  check('ATTACHED right: the window\'s top and height', () => {
    assert.ok(Math.abs(now.aside.y - now.frame.y) <= 1 && Math.abs(now.aside.h - now.frame.h) <= 1, JSON.stringify([now.aside, now.frame]));
  });
  check('ATTACHED right: the window did not move or change', () => assert.ok(Math.abs(now.frame.w - home.frame.w) < 2 && Math.abs(now.frame.x - home.frame.x) < 2));
  check('ATTACHED right: the page gained the panel\'s width at once', () => assert.ok(Math.abs(attachedPane.w - (homePane.w + width)) < 3, `${attachedPane.w} vs ${homePane.w + width}`));
  check('ATTACHED right: it overlaps nothing of the window\'s inside', () => assert.ok(now.aside.x >= now.frame.r - 3));
  const k1 = await keptPlace(page);
  check('ATTACHED right: remembered in this browser (place, side)', () => {
    assert.equal(k1.place, 'attached');
    assert.equal(k1.side, 'right');
  });
  await shot(page, 'attached-right-open');
  // One panel, never two copies: the very same element goes through every move below (so what was typed in COMMS stays).
  await page.evaluate(() => { window.__panelNode = document.querySelector('[data-side-panel]'); });

  // Collapse: a slim tab flush to the edge.
  await page.click(`${ASIDE} [aria-label="Fold the side panel"]`);
  await sleep(300);
  now = await frameAndSlot(page);
  check('ATTACHED collapsed: a slim tab stuck to that edge', () => {
    assert.ok(now.aside.w < 40 && Math.abs(now.aside.x - (now.frame.r - 2)) <= 1 && Math.abs(now.aside.h - now.frame.h) <= 1, JSON.stringify(now.aside));
  });
  await soon('ATTACHED collapsed: marked folded', async () => assert.equal((await marks(page)).collapsed, true));
  await shot(page, 'attached-right-collapsed');
  await page.click(`${ASIDE} [aria-label="Open the side panel"]`);
  await sleep(300);
  now = await frameAndSlot(page);
  check('pressing the tab opens it again, stuck where it was', () => assert.ok(now.aside.w > 200 && Math.abs(now.aside.x - (now.frame.r - 2)) <= 1));

  // Left edge.
  const grip2 = await rectOf(page, `${ASIDE} ${GRIP}`);
  assert.ok(grip2);
  await carry(page, where.left);
  now = await frameAndSlot(page);
  check('drop on the left edge: ATTACHED left, flush to the window\'s left edge', () => {
    assert.ok(Math.abs(now.aside.r - (now.frame.x + 2)) <= 1, `${now.aside.r} vs ${now.frame.x}`);
    assert.ok(Math.abs(now.aside.y - now.frame.y) <= 1 && Math.abs(now.aside.h - now.frame.h) <= 1);
  });
  await soon('ATTACHED left: marked', async () => assert.equal((await marks(page)).place, 'attached-left'));
  await shot(page, 'attached-left-open');

  // Float.
  await carry(page, where.float);
  now = await frameAndSlot(page);
  const box = await keptPlace(page);
  check('drop away from every edge: FLOATING, a window of its own with a title line', () => {
    assert.equal(box.place, 'floating');
    assert.ok(now.aside.w > 200 && now.aside.y >= 0 && now.aside.b <= 1350);
  });
  await soon('FLOATING: marked', async () => assert.equal((await marks(page)).place, 'floating'));
  const floatPane = await rectOf(page, PANE);
  check('FLOATING: the page keeps the panel\'s width too', () => assert.ok(Math.abs(floatPane.w - attachedPane.w) < 3));
  await shot(page, 'floating-open');
  // Fold it: the title line only.
  await page.click(`${ASIDE} [aria-label="Fold the side panel"]`);
  await sleep(300);
  now = await frameAndSlot(page);
  check('FLOATING folded: its title line alone', () => assert.ok(now.aside.h < 60 && now.aside.w > 200, JSON.stringify(now.aside)));
  await shot(page, 'floating-collapsed');
  await soon('one panel, never two copies: the same element through attach, fold, open, the other edge and floating', async () => {
    const same = await page.evaluate(() => ({ same: window.__panelNode === document.querySelector('[data-side-panel]'), count: document.querySelectorAll('[data-side-panel]').length }));
    assert.deepEqual(same, { same: true, count: 1 });
  });
  await page.click(`${ASIDE} [aria-label="Open the side panel"]`);
  await sleep(300);
  // x: HOME collapsed, from every place.
  for (const [name, spot] of [['floating', null], ['attached-right', where.right], ['attached-left', where.left]]) {
    if (spot !== null) {
      await carry(page, spot);
      await soon(`carried to ${name}`, async () => assert.equal((await marks(page)).place, name));
    }
    await page.click(`${ASIDE} [aria-label^="Close the side panel"]`);
    await sleep(400);
    const m = await marks(page);
    const state = await kept(page);
    const rail = await page.$('div.md\\:flex >> text=SIDE PANEL');
    check(`x from ${name}: HOME, folded (rail with the < key), nothing kept of the place`, () => {
      assert.equal(m.place, null);
      assert.equal(state.place, null);
      assert.equal(state.home, 'closed');
      assert.ok(rail);
    });
    // Back out for the next one.
    await page.click('[title="Open the side panel"]');
    await sleep(300);
  }
  // Dropping on its spot: HOME, folded, every time.
  await carry(page, where.right);
  const slotNow = await frameAndSlot(page);
  const spotBox = { x: home.aside.x, y: home.aside.y, w: home.aside.w, h: home.aside.h };
  await carry(page, centre(spotBox));
  const mm = await marks(page);
  const st = await kept(page);
  check('dropped back on its spot: HOME collapsed', () => {
    assert.equal(mm.place, null);
    assert.equal(st.place, null);
    assert.equal(st.home, 'closed');
    assert.ok(slotNow.aside);
  });
  await page.ctx.close();
}

/* ---------------------------------------------------------------------------------------------------- */

async function partRoom(browser) {
  console.log('ROOM (smaller browser, FILL WINDOW, HIDE WINDOW)');
  const attached = { [PLACE_KEY]: JSON.stringify({ place: 'attached', side: 'right', collapsed: false, box: null }) };
  const page = await open(browser, { kept: attached });
  await soon('kept ATTACHED draws ATTACHED at 2400x1350', async () => assert.equal((await marks(page)).place, 'attached-right'));
  await page.setViewportSize({ width: 1500, height: 900 });
  await sleep(700);
  let m = await marks(page);
  let rail = await page.$('div.md\\:flex >> text=SIDE PANEL');
  check('no room (1500 wide): ATTACHED goes HOME collapsed by itself', () => {
    assert.equal(m.place, null);
    assert.ok(rail);
  });
  await soon('...and what was kept is left alone', async () => assert.equal((await keptPlace(page)).place, 'attached'));
  await page.setViewportSize({ width: 2400, height: 1350 });
  await sleep(700);
  m = await marks(page);
  check('room again: it comes back out by itself', () => assert.equal(m.place, 'attached-right'));
  // The reader presses the HOME strip meanwhile: open there for now, kept as it was.
  await page.setViewportSize({ width: 1500, height: 900 });
  await sleep(600);
  await page.click('[title="Open the side panel"]');
  await sleep(400);
  const forced = await rectOf(page, ASIDE);
  check('pressing the HOME strip\'s < where there is no room opens the panel inside, for now', () => assert.ok(forced && forced.w > 200));
  assert.equal((await keptPlace(page)).place, 'attached');
  await page.ctx.close();

  // FILL WINDOW.
  const fill = await open(browser, { kept: { ...attached, 'debaser.shell.fill.v1': 'on' } });
  m = await marks(fill);
  check('FILL WINDOW leaves no room: ATTACHED is drawn HOME collapsed', () => assert.equal(m.place, null));
  await fill.evaluate(() => {
    localStorage.removeItem('debaser.shell.fill.v1');
    document.documentElement.removeAttribute('data-site-fill');
  });
  await sleep(1200);
  await fill.ctx.close();

  // HIDE WINDOW with each place.
  for (const [name, keptValue, wantVisible] of [
    ['attached', attached[PLACE_KEY], false],
    ['floating', JSON.stringify({ place: 'floating', side: 'right', collapsed: false, box: { x: 1800, y: 200, w: 288, h: 600 } }), true],
  ]) {
    const hidden = await open(browser, { kept: { [PLACE_KEY]: keptValue, 'debaser.shell.hidden.v1': 'on' } });
    await sleep(500);
    const visible = await hidden.evaluate(() => {
      const aside = document.querySelector('[data-side-panel]');
      if (aside === null) return false;
      const style = getComputedStyle(aside);
      const box = aside.getBoundingClientRect();
      return style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0;
    });
    check(`HIDE WINDOW: ${name} ${wantVisible ? 'stays' : 'hides with the window'}`, () => assert.equal(visible, wantVisible));
    await hidden.ctx.close();
  }
}

/* ---------------------------------------------------------------------------------------------------- */

async function partKeys(browser) {
  console.log('KEYS (MOVE, the keyboard, screen reader names)');
  const page = await open(browser);
  const move = page.locator(`${ASIDE} [data-side-grip] button[aria-haspopup="menu"]`);
  await move.focus();
  await page.keyboard.press('Enter');
  await sleep(250);
  const menu = await page.$$eval('[data-side-move-menu] [role="menuitemradio"]', (items) => items.map((item) => ({ to: item.getAttribute('data-side-move-to'), on: item.getAttribute('aria-checked'), disabled: item.disabled })));
  check('MOVE opens a menu with the places as choices, the current one marked', () => {
    assert.deepEqual(menu.map((item) => item.to), ['home', 'attached-left', 'attached-right', 'floating']);
    assert.deepEqual(menu.filter((item) => item.on === 'true').map((item) => item.to), ['home']);
  });
  await page.keyboard.press('Escape');
  await sleep(200);
  await soon('Esc closes the menu and focus is back on MOVE', async () => {
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-haspopup')), 'menu');
    assert.equal(await page.$('[data-side-move-menu]'), null);
  });
  // Choose RIGHT EDGE with the keyboard only.
  await page.keyboard.press('Enter');
  await sleep(200);
  await page.click('[data-side-move-to="attached-right"]');
  await sleep(500);
  await soon('MOVE to RIGHT EDGE: attached, focus stays on the MOVE key', async () => {
    assert.equal((await marks(page)).place, 'attached-right');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-haspopup')), 'menu');
  });
  const names = await page.$$eval(`${ASIDE} [data-side-grip] button`, (list) => list.map((button) => button.getAttribute('aria-label') ?? button.textContent));
  check('every key on the title line has a name for a screen reader', () => assert.ok(names.every((name) => name && name.length > 1), names.join(' | ')));
  const said = await page.$eval('[data-side-panel-place]', (element) => element.textContent);
  check('the place is announced', () => assert.ok(/right edge/.test(said), said));
  await page.keyboard.press('Enter');
  await sleep(200);
  await page.click('[data-side-move-to="home"]');
  await sleep(500);
  await soon('MOVE to HOME opens it in its spot', async () => {
    assert.equal((await marks(page)).place, null);
    assert.ok(await page.$(`${ASIDE} ${GRIP}`));
  });
  await page.ctx.close();

  // No room: the edge is not a choice.
  const small = await open(browser, { w: 1500, h: 900 });
  await small.locator(`${ASIDE} [data-side-grip] button[aria-haspopup="menu"]`).click();
  await sleep(200);
  const off = await small.$$eval('[data-side-move-menu] [role="menuitemradio"]', (items) => items.filter((item) => item.disabled).map((item) => item.getAttribute('data-side-move-to')));
  check('with no room, the edges are not offered', () => assert.deepEqual(off.sort(), ['attached-left', 'attached-right']));
  const small2 = await rectOf(small, ASIDE);
  const frame2 = await rectOf(small, FRAME);
  await small.keyboard.press('Escape');
  await carry(small, { x: frame2.r + 100, y: frame2.y + 200 }, { release: false });
  const lit = await small.$$eval('[data-side-cue]', (list) => list.map((cue) => cue.getAttribute('data-side-cue')));
  check('with no room, that edge does not light up', () => assert.deepEqual(lit, ['home']));
  await small.mouse.up();
  assert.ok(small2);
  await small.ctx.close();
}

/* ---------------------------------------------------------------------------------------------------- */

async function partWindows(browser) {
  console.log('WINDOWS (the shelf windows open beside the panel, either side)');
  for (const [name, side] of [['right', 'right'], ['left', 'left']]) {
    const page = await open(browser, { kept: { [PLACE_KEY]: JSON.stringify({ place: 'attached', side, collapsed: false, box: null }) } });
    for (const label of ['MUSIC', 'QUEUE', 'HISTORY']) {
      await page.click(`${ASIDE} button:has-text("${label}")`);
      await sleep(900);
      const win = await page.evaluate((win) => {
        const element = document.querySelector(`[data-dock-window="${win}"]`);
        if (element === null) return null;
        const box = element.getBoundingClientRect();
        return { x: box.left, y: box.top, w: box.width, h: box.height };
      }, label.toLowerCase());
      const aside = await rectOf(page, ASIDE);
      const keyBox = await page.locator(`${ASIDE} button:has-text("${label}")`).first().boundingBox();
      check(`${label} beside a panel on the ${name}: not over the panel`, () => {
        assert.ok(win && aside);
        assert.equal(overlaps(win, { x: aside.x, y: aside.y, w: aside.w, h: aside.h }), false, JSON.stringify([win, aside]));
      });
      check(`${label}: its key is still in sight`, () => assert.ok(keyBox && keyBox.width > 10));
      await page.click(`${ASIDE} button:has-text("${label}")`);
      await sleep(300);
    }
    await page.ctx.close();
  }
}

/* ---------------------------------------------------------------------------------------------------- */

async function partPages(browser) {
  console.log('PAGES (reload and a page change in every place)');
  const places = {
    'attached-right': { place: 'attached', side: 'right', collapsed: false, box: null },
    'attached-left-collapsed': { place: 'attached', side: 'left', collapsed: true, box: null },
    floating: { place: 'floating', side: 'right', collapsed: false, box: { x: 1700, y: 220, w: 288, h: 700 } },
  };
  for (const [name, value] of Object.entries(places)) {
    const page = await open(browser, { kept: { [PLACE_KEY]: JSON.stringify(value) } });
    const first = await marks(page);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240000 });
    await page.waitForSelector(ASIDE, { state: 'attached' });
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-panel-place'), null, { timeout: 30000 }).catch(() => undefined);
    await sleep(900);
    const second = await marks(page);
    check(`${name}: still there after a reload`, () => assert.equal(second.place, first.place, JSON.stringify([first, second])));
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await sleep(800);
    await page.click('text=MEDIA').catch(() => undefined);
    await sleep(1500);
    const third = await marks(page);
    check(`${name}: still there after a page change (MEDIA folds only a panel at HOME)`, () => assert.equal(third.place, first.place, JSON.stringify([first, third, page.url()])));
    const panel = await rectOf(page, ASIDE);
    check(`${name}: and drawn`, () => assert.ok(panel && panel.w > 20));
    await page.ctx.close();
  }
  // The first frame: the marks are on <html> before anything is drawn (needs the boot script in the layout).
  const early = await browser.newContext({ viewport: { width: 2400, height: 1350 } });
  const page = await early.newPage();
  await early.addInitScript(SEED({ [PLACE_KEY]: JSON.stringify(places['attached-right']) }, { signedIn: true }));
  await page.addInitScript(() => {
    document.addEventListener('readystatechange', () => {
      if (document.readyState === 'interactive' && window.__firstMarks === undefined) window.__firstMarks = document.documentElement.getAttribute('data-panel-place');
    });
  });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  const first = await page.evaluate(() => window.__firstMarks ?? document.documentElement.getAttribute('data-panel-place'));
  check('the place is on <html> from the first frame (the boot script)', () => assert.equal(first, 'attached-right', String(first)));
  await early.close();
}

/* ---------------------------------------------------------------------------------------------------- */

const THEMES = ['default', 'fresh', 'dark', 'signal'];
const MATERIALS = ['original', 'glass', 'dithered', 'phosphor'];

async function partThemes(browser) {
  console.log('THEMES (every place in the themes and materials, signed in and out)');
  const placesKept = {
    home: null,
    'attached-right': { place: 'attached', side: 'right', collapsed: false, box: null },
    'attached-left': { place: 'attached', side: 'left', collapsed: true, box: null },
    floating: { place: 'floating', side: 'right', collapsed: false, box: { x: 1700, y: 220, w: 288, h: 700 } },
  };
  for (const signedIn of [true, false]) {
    for (const theme of THEMES) {
      for (const [place, value] of Object.entries(placesKept)) {
        const page = await open(browser, { signedIn, kept: { 'debaser.site.theme.v3': theme, ...(value === null ? {} : { [PLACE_KEY]: JSON.stringify(value) }) } });
        const aside = await rectOf(page, ASIDE);
        const frame = await rectOf(page, FRAME);
        const readable = await page.evaluate(() => {
          const element = document.querySelector('[data-side-panel]');
          const style = getComputedStyle(element);
          return { background: style.backgroundColor, display: style.display, visibility: style.visibility };
        });
        check(`${signedIn ? 'in' : 'out'} / ${theme} / ${place}: drawn, and clear of the window's inside`, () => {
          assert.ok(aside && aside.w > 20 && readable.visibility === 'visible');
          if (place.startsWith('attached')) assert.ok(aside.x >= frame.r - 3 || aside.r <= frame.x + 3);
          if (place === 'floating') assert.ok(aside.y >= 0 && aside.b <= 1350 && aside.r <= 2400);
        });
        if (SHOTS_ON && signedIn && (theme === 'default' || theme === 'signal')) await shot(page, `${theme}-${place}`);
        await page.ctx.close();
      }
    }
    for (const material of MATERIALS) {
      const page = await open(browser, { signedIn, kept: { 'debaser.site.constitution.v2': material, [PLACE_KEY]: JSON.stringify(placesKept.floating) } });
      const aside = await rectOf(page, ASIDE);
      check(`${signedIn ? 'in' : 'out'} / ${material} material / floating: drawn on screen`, () => assert.ok(aside && aside.w > 20 && aside.r <= 2400));
      await page.ctx.close();
    }
  }
}

/* ---------------------------------------------------------------------------------------------------- */

async function partScreens(browser) {
  console.log('SCREENS (2400x1350, 1920x1080, 1440x900, 1280x800)');
  const only = opt('--size', null);
  for (const [w, h] of [[2400, 1350], [1920, 1080], [1440, 900], [1280, 800]]) {
    if (only !== null && Number(only) !== w) continue;
    // Signed out at 1280: the first-visit PRIVACY card (a window of its own, shown once per account) lies over the panel's head there.
    const page = await open(browser, { w, h, signedIn: w > 1300 });
    const under = await page.evaluate(() => {
      const dots = document.querySelector('[data-side-grip] .side-grip-dots').getBoundingClientRect();
      const top = document.elementFromPoint(dots.left + dots.width / 2, dots.top + dots.height / 2);
      return top === null ? 'nothing' : `${top.tagName} ${String(top.className).slice(0, 60)} inside-grip=${top.closest('[data-side-grip]') !== null} window=${top.closest('[data-surface="window"]')?.textContent?.slice(0, 30) ?? 'no'}`;
    });
    if (!under.includes('inside-grip=true')) {
      // A pop-up window (the DESK, the privacy card) lies over the title line at this size: not the panel's doing. Put it away so the drag can be proved.
      notes.push(`${w}x${h}: something lay over the title line: ${under}`);
      await page.addStyleTag({ content: '[data-surface="window"]:not([data-side-panel]):not(nav) { visibility: hidden !important; pointer-events: none !important; }' });
    }
    const home = await frameAndSlot(page);
    const where = spots(home.frame, home.aside.w);
    const roomRight = w - home.frame.r >= home.aside.w;
    const target = roomRight ? { x: Math.min(where.right.x, w - 4), y: where.right.y } : { x: Math.round(home.frame.x + 120), y: Math.round((home.frame.y + home.frame.b) / 2) };
    const m = await carry(page, target, { release: false }).then(async () => {
      const lit = await page.$$eval('[data-side-cue]', (list) => list.map((cue) => cue.getAttribute('data-side-cue')));
      await page.mouse.up();
      await sleep(500);
      return { lit, ...(await marks(page)) };
    });
    check(`${w}x${h}: the right edge ${roomRight ? 'lights up and takes it' : 'does not light up'}`, () => {
      if (roomRight) {
        assert.ok(m.lit.includes('attached-right'));
        assert.equal(m.place, 'attached-right');
      } else {
        assert.ok(!m.lit.includes('attached-right'), JSON.stringify(m));
        assert.equal(m.place, 'floating', JSON.stringify(m));
      }
    });
    const after = await rectOf(page, ASIDE);
    check(`${w}x${h}: on screen`, () => assert.ok(after.x >= 0 && after.r <= w && after.y >= 0 && after.b <= h, JSON.stringify(after)));
    await page.ctx.close();
  }
  // Phone width: untouched.
  const phone = await open(browser, { w: 390, h: 844 });
  const sideways = await phone.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const aside = await phone.$(ASIDE);
  const shown = aside === null ? false : await aside.isVisible();
  check('390 wide: no sideways scroll, and no side panel (as before)', () => {
    assert.equal(sideways, false);
    assert.equal(shown, false);
  });
  await phone.ctx.close();
}

/* ---------------------------------------------------------------------------------------------------- */

/** Gets the panel to a place by dragging it there, from HOME. */
async function goTo(page, name, width) {
  if (name === 'home') return;
  const frame = await rectOf(page, FRAME);
  const where = spots(frame, width);
  await carry(page, name === 'attached-right' ? where.right : name === 'attached-left' ? where.left : where.float);
  await soon(`carried to ${name}`, async () => assert.equal((await marks(page)).place, name));
}

/** What the first drive left unproved: browser FULLSCREEN, a profile page, the player bars, COMMS kept while the panel moves. */
async function partExtras(browser) {
  console.log('EXTRAS (FULLSCREEN, a profile page, bar counts, COMMS state)');
  const PLACES = ['home', 'attached-right', 'attached-left', 'floating'];

  // FULLSCREEN in every place: the place stays, and the panel stays on screen, flush where it is stuck.
  for (const name of PLACES) {
    const page = await open(browser);
    const width = (await rectOf(page, ASIDE)).w;
    await goTo(page, name, width);
    const before = await marks(page);
    await page.click('[aria-label="Fullscreen"]').catch(() => undefined);
    await sleep(800);
    const full = await page.evaluate(() => document.fullscreenElement !== null);
    if (!full) {
      notes.push(`FULLSCREEN in ${name}: this headless browser refused to go fullscreen, so only the place was checked`);
    }
    const after = await marks(page);
    const now = await frameAndSlot(page);
    const viewport = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
    check(`FULLSCREEN${full ? '' : ' (refused here)'} in ${name}: the place is kept`, () => assert.equal(after.place, before.place));
    check(`FULLSCREEN in ${name}: the panel is on screen`, () => assert.ok(now.aside.x >= -1 && now.aside.r <= viewport.w + 1 && now.aside.y >= -1 && now.aside.b <= viewport.h + 1, JSON.stringify([now.aside, viewport])));
    if (name === 'attached-right') check('FULLSCREEN: stuck right is still flush to the window', () => assert.ok(Math.abs(now.aside.x - (now.frame.r - 2)) <= 1, `${now.aside.x} vs ${now.frame.r}`));
    if (name === 'attached-left') check('FULLSCREEN: stuck left is still flush to the window', () => assert.ok(Math.abs(now.aside.r - (now.frame.x + 2)) <= 1, `${now.aside.r} vs ${now.frame.x}`));
    if (full) {
      await page.keyboard.press('Escape');
      await sleep(500);
      const back = await frameAndSlot(page);
      check(`FULLSCREEN left in ${name}: back where it was`, () => assert.ok(Math.abs(back.aside.x - now.aside.x) < 3 && Math.abs(back.aside.y - now.aside.y) < 3 || name === 'home', JSON.stringify([back.aside, now.aside])));
    }
    await page.ctx.close();
  }

  // A profile page: the panel is there in every place and does what it does elsewhere.
  for (const name of PLACES) {
    const page = await open(browser, { path: '/profile/drive-user' });
    const aside = await page.$(ASIDE);
    if (aside === null) {
      fail(`profile page, ${name}`, 'no side panel on the profile page');
      await page.ctx.close();
      continue;
    }
    const width = (await rectOf(page, ASIDE)).w;
    await goTo(page, name, width);
    const now = await frameAndSlot(page);
    const viewport = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
    const paint = await page.evaluate((sel) => {
      const element = document.querySelector(sel);
      const style = getComputedStyle(element);
      return { bg: style.backgroundColor, ink: style.color, border: style.borderLeftWidth };
    }, ASIDE);
    check(`profile page, ${name}: on screen`, () => assert.ok(now.aside.x >= -1 && now.aside.r <= viewport.w + 1 && now.aside.b <= viewport.h + 1, JSON.stringify(now.aside)));
    if (name === 'attached-right') check('profile page: stuck right, flush to the window, same top and height', () => assert.ok(Math.abs(now.aside.x - (now.frame.r - 2)) <= 1 && Math.abs(now.aside.y - now.frame.y) <= 1 && Math.abs(now.aside.h - now.frame.h) <= 1, JSON.stringify([now.aside, now.frame])));
    if (name === 'attached-left') check('profile page: stuck left, flush to the window', () => assert.ok(Math.abs(now.aside.r - (now.frame.x + 2)) <= 1, JSON.stringify([now.aside, now.frame])));
    if (name !== 'home') check(`profile page, ${name}: a solid face, not see-through (${paint.bg})`, () => assert.ok(!/rgba\(.*,\s*0\)$/.test(paint.bg) && paint.bg !== 'transparent', paint.bg));
    await shot(page, `profile-${name}`);
    await page.ctx.close();
  }

  // The player bars: a floating panel stops above them, whatever they are (the bar's own shape, none, or taller).
  {
    const page = await open(browser);
    const width = (await rectOf(page, ASIDE)).w;
    await goTo(page, 'floating', width);
    const reserve = () => page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      const px = (name) => Number.parseFloat(style.getPropertyValue(name)) || 0;
      // The strips along the foot: the player bar(s), and the dock (`--start-bar`) over them; the panel stops above the biggest.
      const reach = Math.max(px('--bottom-bar'), px('--music-top'), px('--start-bar'), px('--stream-box'));
      return { bottom: px('--bottom-bar'), music: px('--music-top'), dock: px('--start-bar'), reach, top: px('--top-bar'), h: window.innerHeight };
    });
    const dragDown = async () => {
      const grip = await rectOf(page, `${ASIDE} ${GRIP}`);
      const dots = await page.evaluate(() => { const d = document.querySelector('[data-side-grip] .side-grip-dots').getBoundingClientRect(); return { x: d.left + d.width / 2, y: d.top + d.height / 2 }; });
      assert.ok(grip);
      await carry(page, { x: dots.x, y: dots.y + 1100 }, { from: dots });
      notes.push(`bars drag: from ${Math.round(dots.x)},${Math.round(dots.y)} down 1100; kept ${JSON.stringify(await keptPlace(page))}; box ${JSON.stringify(await rectOf(page, ASIDE))}`);
    };
    await dragDown();
    let bars = await reserve();
    let box = await rectOf(page, ASIDE);
    check(`one bar (the shelf's, ${bars.bottom}px, music ${bars.music}px, dock ${bars.dock}px): the panel went to the foot and stopped above the biggest of them`, () => {
      const floor = bars.h - bars.reach;
      assert.ok(box.b <= floor + 1 && box.b >= floor - 40, JSON.stringify([box, bars, floor]));
    });
    // Two bars (or a taller one): the page's reserve grows and the panel is pulled up clear of it.
    await page.evaluate(() => { document.documentElement.style.setProperty('--bottom-bar', '260px'); });
    await sleep(600);
    bars = await reserve();
    box = await rectOf(page, ASIDE);
    check('two bars (a taller reserve, 260px): the panel is pulled up clear of it', () => assert.ok(box.b <= bars.h - Math.max(260, bars.reach) + 1, JSON.stringify([box, bars])));
    // No bar.
    await page.evaluate(() => { document.documentElement.style.setProperty('--bottom-bar', '0px'); document.documentElement.style.setProperty('--music-top', '0px'); });
    await sleep(600);
    await dragDown();
    bars = await reserve();
    box = await rectOf(page, ASIDE);
    const await_marks = await marks(page);
    check(`no player bar (the dock, ${bars.dock}px, stays): the panel goes down to the dock and no further`, () => assert.ok(box.b <= bars.h - bars.reach + 1 && box.b >= bars.h - bars.reach - 40, JSON.stringify([box, bars, await_marks])));
    await page.ctx.close();
  }

  // COMMS: what is open in it stays open while the panel moves (it is one element, never two).
  {
    const page = await open(browser);
    const width = (await rectOf(page, ASIDE)).w;
    const comms = await page.$(`${ASIDE} button[aria-expanded]:has-text("COMMS")`);
    if (comms === null) {
      notes.push('COMMS: no expandable COMMS key in the panel (not signed in here?), so its open state was not checked');
    } else {
      await comms.click();
      await sleep(300);
      const field = await page.$(`${ASIDE} textarea, ${ASIDE} input[type="text"], ${ASIDE} input:not([type])`);
      let typed = null;
      if (field !== null) {
        typed = 'half a message';
        await field.fill(typed);
      } else {
        notes.push('COMMS: the panel holds no text field in this build (typing happens in the COMMS window), so the state that is kept is the open list');
      }
      const openOf = (sel) => [...document.querySelectorAll(sel + ' button[aria-expanded]')].find((b) => b.textContent.includes('COMMS'))?.getAttribute('aria-expanded');
      const openBefore = await page.evaluate((fn) => eval('(' + fn + ')')('[data-side-panel]'), openOf.toString());
      await page.evaluate(() => { window.__panelNode = document.querySelector('[data-side-panel]'); });
      for (const name of ['attached-right', 'floating', 'attached-left']) {
        await goTo(page, name, width);
        const state = await page.evaluate((sel) => ({
          open: [...document.querySelectorAll(sel + ' button[aria-expanded]')].find((b) => b.textContent.includes('COMMS'))?.getAttribute('aria-expanded'),
          same: window.__panelNode === document.querySelector('[data-side-panel]'),
          text: document.querySelector(sel + ' textarea, ' + sel + ' input[type="text"], ' + sel + ' input:not([type])')?.value ?? null,
        }), ASIDE);
        check(`COMMS kept moving to ${name}: still open, same panel${typed === null ? '' : ', typed text still there'}`, () => {
          assert.equal(state.open, openBefore, JSON.stringify({ state, openBefore }));
          assert.equal(state.same, true, JSON.stringify(state));
          if (typed !== null) assert.equal(state.text, typed);
        });
      }
    }
    await page.ctx.close();
  }
}

/* ---------------------------------------------------------------------------------------------------- */

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader'] });
  const parts = { places: partPlaces, room: partRoom, keys: partKeys, windows: partWindows, pages: partPages, themes: partThemes, screens: partScreens, extras: partExtras };
  for (const [name, run] of Object.entries(parts)) {
    if (ONLY !== null && !ONLY.split(',').includes(name)) continue;
    try {
      await run(browser);
    } catch (error) {
      fail(name, String(error.stack ?? error.message).split('\n').slice(0, 4).join(' | '));
    }
  }
  await browser.close();
  for (const note of notes) console.log(`  note  ${note}`);
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length > 0) {
    for (const failure of failures) console.log(`  - ${failure}`);
    process.exit(1);
  }
}

main();
