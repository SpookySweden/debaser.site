/*
 * STARFIELDPLUS-4 (R1201-14), steps 3 and 4: STARFIELDPLUS is the background of a browser that never chose, and THE LOADING
 * SCREEN (SPEC-backgrounds.md, "STARFIELDPLUS-4"; app/lib/ui/gate.ts). Driven on a LOCAL mock dev server only; live hosts are
 * blocked and counted.
 *
 *   node scripts/drive-starfield-default.cjs --base http://localhost:<port> [--shots <dir>] [--only <part letters>] [--gpu]
 *
 * A  THE DEFAULT: a fresh browser opens on STARFIELDPLUS, painted (its canvas sized); a browser that chose FLUID keeps FLUID and
 *    gets no gate; a test browser that did not ask for the gate never meets it.
 * B  THE GATE: up in the first HTML's boot (before React), the windows hidden behind it, DEBASER and [ ENTER ] on it; each way
 *    in enters (ENTER, SPACE, ESC, a letter, TAB, a click, a tap) and reaches nothing under it; the windows fade in (a mark for
 *    0.6 s) and are there; a reload, another page, a page opened from the site (a same-site referrer) have no gate; a new tab
 *    typed does; the sky is sent flying in; the first-visit tour waits for the gate.
 * C  NOT HERE: under reduced motion no fly-in and no fade, but the gate and the click; never on /m, in a frame, or on a sign-in's
 *    return; a profile opening in its owner's other background has it step aside; with the page's scripts all blocked the gate
 *    still enters; no sideways scroll at 390 wide.
 * D  IDLE TOUR (step 6; the wait shortened by localStorage debaser.idle.drive): untouched, a tour is sent and lands at a system,
 *    then on to another; a moving mouse and a playing video hold it; reduced motion, another background and a test browser
 *    that did not ask never get one.
 * E  A SLOW MACHINE STEPS DOWN (step 5a; localStorage debaser.sky.ease.drive): on the software renderer (a few steps a second)
 *    fewer systems, then a bigger dot, then no more, nothing saved; never for a reader who moved a knob or a test browser that
 *    did not ask. With --gpu: nothing changes on a machine that keeps up.
 * --shots: pictures at 1366 x 768 for Luke (the gate before the click, the fly-in midway, the fly-in landed, after entering).
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3014');
const SHOTS = opt('--shots', null);
const ONLY = opt('--only', 'ABCDE');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
let liveHits = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/** Before every page: the gate's drive key (or not), a stored background, and counters of what leaks past the gate. */
function seed({ gate, backdrop, tour }) {
  if (gate) window.localStorage.setItem('debaser.gate.drive', '1');
  if (tour) window.localStorage.setItem('debaser.tour.drive', '1');
  if (backdrop) window.localStorage.setItem('debaser.site.backdrop.v3', backdrop);
  // Heard on the document, after the window's own listeners: the boot script's listeners on the window stop what enters.
  window.__leak = { click: 0, key: 0, down: 0 };
  document.addEventListener('click', () => (window.__leak.click += 1), true);
  document.addEventListener('keydown', () => (window.__leak.key += 1), true);
  document.addEventListener('pointerdown', () => (window.__leak.down += 1), true);
}

async function open(browser, { gate = true, backdrop = null, tour = false, reducedMotion = 'no-preference', width = 1366, height = 768, hasTouch = false, blockScripts = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, hasTouch });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site|\/\/debaser\.site|vercel\.app/, (route) => {
    liveHits += 1;
    return route.abort();
  });
  if (blockScripts) await context.route(/\/_next\/static\/.*\.js/, (route) => route.abort());
  await context.addInitScript(seed, { gate, backdrop, tour });
  const page = await context.newPage();
  return { context, page };
}

const html = (page, name) => page.evaluate((n) => document.documentElement.getAttribute(n), name);
const gateUp = async (page) => (await html(page, 'data-gate')) === 'up';
const visible = (page, selector) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0 && box.height > 0;
  }, selector);
const leaks = (page) => page.evaluate(() => window.__leak);

async function go(page, path = '/forum', referer) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 240000, ...(referer ? { referer } : {}) });
}

/** The page is drawn and React has hydrated (the board's NEW POST is there in the DOM, hidden or not). */
async function settled(page) {
  await page.locator('[data-site-window="frame"]').first().waitFor({ state: 'attached', timeout: 240000 });
  await page.waitForFunction(() => document.querySelector('[data-backdrop-scene] canvas') !== null, null, { timeout: 60000 }).catch(() => undefined);
  await sleep(800);
}

async function partA(browser) {
  console.log('A  THE DEFAULT');
  {
    const { context, page } = await open(browser, { gate: false });
    await go(page);
    check((await html(page, 'data-backdrop')) === 'starfieldplus', 'a fresh browser: <html data-backdrop="starfieldplus"> at DOMContentLoaded (the boot script, before React)', await html(page, 'data-backdrop'));
    check(!(await gateUp(page)), 'a test browser that did not ask for the gate never meets it');
    await settled(page);
    const canvas = await page.evaluate(() => {
      const c = document.querySelector('[data-backdrop-scene="starfieldplus"] canvas');
      return c ? { w: c.width, h: c.height, scene: c.parentElement.getAttribute('data-backdrop-running') } : null;
    });
    check(canvas !== null && canvas.w > 0 && canvas.h > 0, "STARFIELDPLUS's sky is drawn (its canvas sized)", JSON.stringify(canvas));
    check(await visible(page, '[data-site-window="frame"]'), 'the site window shows as always');
    await context.close();
  }
  {
    const { context, page } = await open(browser, { gate: true, backdrop: 'fluid' });
    await go(page);
    check((await html(page, 'data-backdrop')) === 'fluid', 'a browser that chose FLUID keeps FLUID', await html(page, 'data-backdrop'));
    check(!(await gateUp(page)), 'and gets no gate (only STARFIELDPLUS has one), even asking for it');
    await context.close();
  }
}

/** One way in: a fresh tab with the gate, the way tried, then: entered, nothing leaked, the windows back. */
async function wayIn(browser, name, how, opts = {}) {
  const { context, page } = await open(browser, opts);
  await go(page);
  await settled(page);
  const before = await gateUp(page);
  const leakedBefore = await leaks(page);
  await how(page);
  await sleep(150);
  const after = await gateUp(page);
  const leaked = await leaks(page);
  const down = leaked.down - leakedBefore.down;
  check(before && !after && leaked.click === leakedBefore.click && leaked.key === leakedBefore.key && down === 0, `${name} enters, and reaches nothing under the gate`, JSON.stringify({ before, after, leaked }));
  return { context, page };
}

async function partB(browser) {
  console.log('B  THE GATE');
  // Up from the boot script: at DOMContentLoaded, before the bundle.
  {
    const { context, page } = await open(browser, { tour: true });
    await go(page);
    check(await gateUp(page), '<html data-gate="up"> at DOMContentLoaded (the boot script, before React)');
    await settled(page);
    check(await visible(page, '[data-gate-screen]'), 'the gate shows');
    const words = await page.locator('[data-gate-screen]').innerText();
    check(/DEBASER/.test(words) && /\[ ENTER \]/.test(words) && /OR PRESS ANY KEY/.test(words), 'DEBASER, [ ENTER ] and OR PRESS ANY KEY on it', words.replace(/\s+/g, ' '));
    check(!(await visible(page, '[data-site-window="frame"]')), 'the site window is hidden behind it');
    check(await visible(page, '[data-backdrop-scene="starfieldplus"]'), 'the sky shows behind it');
    check(await page.evaluate(() => document.activeElement && document.activeElement.id === 'debaser-gate-enter'), '[ ENTER ] has the focus');
    const flown = await page.waitForFunction(() => document.documentElement.getAttribute('data-gate-sky') === 'flown', null, { timeout: 30000 }).then(() => true, () => false);
    check(flown, 'the sky is sent flying in to a system once its first frames are drawn');
    check((await page.locator('[data-tour-card]').count()) === 0, 'the first-visit tour waits while the gate is up');
    // A click on the button enters; the windows fade in.
    await page.locator('#debaser-gate-enter').click();
    const fade = await html(page, 'data-gate-fade');
    check(!(await gateUp(page)) && fade !== null, 'a click on [ ENTER ] enters, and the windows fade in (the mark is on)');
    await sleep(900);
    check((await html(page, 'data-gate-fade')) === null, 'the fade is over within 0.9 s');
    check(await visible(page, '[data-site-window="frame"]'), 'the site window is there');
    check(!(await visible(page, '[data-gate-screen]')), 'the gate is gone');
    check(await page.evaluate(() => window.sessionStorage.getItem('debaser.gate.entered') === '1'), "the tab's mark is kept (sessionStorage)");
    const toured = await page.locator('[data-tour-card]').first().waitFor({ timeout: 15000 }).then(() => true, () => false);
    check(toured, 'the first-visit tour starts after entering');
    // Where the sky was flown, read off the BACKGROUND window's meters: at a system, not FREE FLIGHT (the press that entered
    // did not make it leave).
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    const at = await page
      .waitForFunction(() => /(^|\s)AT [A-Z]/.test(document.querySelector('[data-backdrop-meters]')?.innerText ?? ''), null, { timeout: 10000 })
      .then(() => true, () => false);
    const meters = await page.locator('[data-backdrop-meters]').first().innerText().catch(() => '');
    check(at, 'the sky was flown to a system and stays there (the meters read AT <a name>)', meters.replace(/\s+/g, ' ').slice(0, 120));
    // The same tab: a reload, another page.
    await page.reload({ waitUntil: 'domcontentloaded' });
    check(!(await gateUp(page)), 'a reload of the same tab: no gate');
    await go(page, '/users');
    check(!(await gateUp(page)), 'another page in the same tab: no gate');
    // A page of the site opened in a new tab from the site (a same-site referrer): the same visit.
    const fresh = await context.newPage();
    await go(fresh, '/lore', `${BASE}/forum`);
    check(!(await gateUp(fresh)), 'a new tab opened from the site (same-site referrer): no gate');
    // The address typed in a new tab: a new visit.
    const typed = await context.newPage();
    await go(typed, '/forum');
    check(await gateUp(typed), 'the address typed in a new tab: the gate');
    await context.close();
  }
  // Each way in.
  for (const [name, how, opts] of [
    ['ENTER', (p) => p.keyboard.press('Enter')],
    ['SPACE', (p) => p.keyboard.press('Space')],
    ['ESC', (p) => p.keyboard.press('Escape')],
    ['a letter', (p) => p.keyboard.press('k')],
    ['TAB', (p) => p.keyboard.press('Tab')],
    ['a click', (p) => p.mouse.click(200, 200)],
    ['a tap', (p) => p.touchscreen.tap(200, 200), { hasTouch: true }],
  ]) {
    const { context } = await wayIn(browser, name, how, opts);
    await context.close();
  }
  // SHIFT alone, or CTRL with a key, is not a way in (CTRL+R and the like stay the browser's).
  {
    const { context, page } = await open(browser);
    await go(page);
    await settled(page);
    await page.keyboard.press('Shift');
    await page.keyboard.press('Control+KeyB');
    check(await gateUp(page), 'SHIFT alone and CTRL+B leave the gate up');
    // The counter works: a click after entering is heard.
    await page.keyboard.press('Enter');
    await sleep(600);
    const before = (await leaks(page)).click;
    await page.mouse.click(5, 5);
    check((await leaks(page)).click === before + 1, 'after entering, a click reaches the page again (the leak counter hears it)');
    await context.close();
  }
}

async function partC(browser) {
  console.log('C  NOT HERE, AND STILL');
  {
    const { context, page } = await open(browser, { reducedMotion: 'reduce' });
    await go(page);
    await settled(page);
    check(await gateUp(page), 'reduced motion: the gate is up');
    await sleep(5000);
    check((await html(page, 'data-gate-sky')) === null, 'reduced motion: no fly-in is sent');
    await page.keyboard.press('Enter');
    check(!(await gateUp(page)) && (await html(page, 'data-gate-fade')) === null, 'reduced motion: a key enters, at once (no fade)');
    await context.close();
  }
  for (const [name, path] of [
    ['the phone pages (/m)', '/m'],
    ["a sign-in's return (?code=)", '/account?code=abc'],
  ]) {
    const { context, page } = await open(browser);
    await go(page, path);
    check(!(await gateUp(page)), `${name}: no gate`);
    await context.close();
  }
  // A profile opening in its owner's look (PROFILE PAGES 3b, its first-paint script runs after the gate's): another background
  // put on has the gate step aside before the first paint; a look with no background of its own leaves it up. The look comes
  // through the profile page's mock-only `?look=` seam.
  for (const [name, backdrop, expectUp] of [
    ["a profile in its owner's look with FLUID", 'fluid', false],
    ["a profile whose owner's look has no background", null, true],
  ]) {
    const { context, page } = await open(browser);
    const look = encodeURIComponent(JSON.stringify({ v: 1, theme: null, constitution: null, backdrop }));
    await go(page, `/profile/gate-drive-owner?look=${look}`);
    const state = await page.evaluate(() => ({
      gate: document.documentElement.getAttribute('data-gate'),
      backdrop: document.documentElement.getAttribute('data-backdrop'),
      entered: window.sessionStorage.getItem('debaser.gate.entered'),
    }));
    const ok = expectUp ? state.gate === 'up' && state.backdrop === 'starfieldplus' : state.gate === null && state.backdrop === backdrop && state.entered === '1';
    check(ok, `${name}: ${expectUp ? 'the gate stays up' : 'the gate steps aside at once, and the visit counts as begun'}`, JSON.stringify(state));
    await context.close();
  }
  {
    const { context, page } = await open(browser);
    await page.setContent(`<iframe src="${BASE}/lore" width="800" height="600"></iframe>`);
    const frame = await (await page.waitForSelector('iframe')).contentFrame();
    await frame.waitForLoadState('domcontentloaded', { timeout: 240000 });
    check((await frame.evaluate(() => document.documentElement.getAttribute('data-gate'))) === null, 'in a frame: no gate');
    await context.close();
  }
  {
    const { context, page } = await open(browser, { blockScripts: true });
    await go(page);
    await sleep(1500);
    check(await gateUp(page), "the page's scripts all blocked: the gate is still up");
    await page.mouse.click(300, 300);
    check(!(await gateUp(page)), 'and a click still enters (the boot script alone does it)');
    await context.close();
  }
  {
    const { context, page } = await open(browser, { width: 390, height: 844 });
    await go(page);
    await settled(page);
    const wide = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    check((await gateUp(page)) && wide.scroll <= wide.inner, '390 wide: the gate is up and nothing scrolls sideways', JSON.stringify(wide));
    await context.close();
  }
}

/** The BACKGROUND window's meters, read and closed again: "AT <name>" or "FREE FLIGHT", and SYSTEMS IN VIEW. */
async function meters(page) {
  await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  await page.locator('[data-backdrop-meters]').first().waitFor({ timeout: 10000 }).catch(() => undefined);
  const text = (await page.locator('[data-backdrop-meters]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  // The whole name (one or two words), so two systems that share a first word are not taken for one.
  const at = /(?:^|\s)AT ([A-Z0-9-]+(?: [A-Z][A-Z0-9-]*)?)/.exec(text);
  return { text: text.slice(0, 200), at: at ? at[1] : null };
}

async function partD(browser) {
  console.log('D  IDLE TOUR (the wait shortened to 3 s by the drive key)');
  const IDLE = '3000';
  const idleOpen = async (opts = {}) => {
    const opened = await open(browser, opts);
    await opened.context.addInitScript((wait) => window.localStorage.setItem('debaser.idle.drive', wait), IDLE);
    return opened;
  };
  const tours = (page) => page.evaluate(() => Number(document.documentElement.getAttribute('data-idle-tour') ?? 0));
  {
    const { context, page } = await idleOpen({ gate: false });
    await go(page);
    await settled(page);
    await page.mouse.move(700, 400);
    // 3 s untouched, then 4 pulls 0.45 s apart and NEXT: within 7 s.
    const first = await page.waitForFunction(() => document.documentElement.getAttribute('data-idle-tour') === '1', null, { timeout: 12000 }).then(() => true, () => false);
    check(first, 'untouched for the wait: a tour is sent');
    // The mark goes on with the 'next' itself; the meters report every half second: a moment for the visit to reach them.
    await sleep(1500);
    const one = await meters(page);
    check(one.at !== null, 'it travels to a system (the meters read AT <a name>)', one.text);
    // Still untouched (the meters are read with a script's click, no pointer): the next after the wait again.
    const second = await page.waitForFunction(() => document.documentElement.getAttribute('data-idle-tour') === '2', null, { timeout: 15000 }).then(() => true, () => false);
    // The meters report every half second: a moment for the new visit to reach them.
    await sleep(1500);
    const two = await meters(page);
    check(second && two.at !== null && two.at !== one.at, 'and on to another one while still untouched', `${one.at} then ${two.at}`);
    // A mouse moving every second: no tour in 8 s.
    const before = await tours(page);
    for (let i = 0; i < 8; i += 1) {
      await page.mouse.move(600 + i * 10, 400);
      await sleep(1000);
    }
    check((await tours(page)) === before, 'a mouse moving holds it', `${before} -> ${await tours(page)}`);
    // A video playing on the page holds it.
    await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      canvas.getContext('2d').fillRect(0, 0, 16, 16);
      const video = document.createElement('video');
      video.muted = true;
      video.srcObject = canvas.captureStream(5);
      video.setAttribute('data-drive-video', '');
      document.body.appendChild(video);
      await video.play();
    });
    const held = await tours(page);
    await sleep(8000);
    check((await tours(page)) === held, 'a video playing holds it', `${held} -> ${await tours(page)}`);
    await page.evaluate(() => document.querySelector('[data-drive-video]').pause());
    const resumed = await page.waitForFunction((n) => Number(document.documentElement.getAttribute('data-idle-tour') ?? 0) > n, held, { timeout: 12000 }).then(() => true, () => false);
    check(resumed, 'the video paused: the tours go on after the wait');
    await context.close();
  }
  {
    const { context, page } = await idleOpen({ gate: false, reducedMotion: 'reduce' });
    await go(page);
    await settled(page);
    await sleep(9000);
    check((await tours(page)) === 0, 'reduced motion: never');
    await context.close();
  }
  {
    const { context, page } = await idleOpen({ gate: false, backdrop: 'fluid' });
    await go(page);
    await settled(page);
    await sleep(9000);
    check((await tours(page)) === 0, 'another background (FLUID): never');
    await context.close();
  }
  {
    // A test browser that did not ask: never (other lanes' drives keep the sky still).
    const { context, page } = await open(browser, { gate: false });
    await go(page);
    await settled(page);
    await sleep(9000);
    check((await tours(page)) === 0, 'a test browser that did not ask: never');
    await context.close();
  }
}

async function partE(browser) {
  console.log('E  A SLOW MACHINE STEPS DOWN (the page kept busy on purpose: about 10 frames a second)');
  const KEY = 'debaser.site.backdrop.starfieldplus.v1';
  // The software renderer keeps the sky near 60 steps a second (SERVER and the laptop, 2026-12-06), and slowing the
  // processor (DevTools' throttling) barely touches it: the sky steps and draws on its own thread. So a slow machine is made
  // the way one is slow to the sky: the page's own thread busy 90 ms of every 100, which leaves room for about 10 frames a
  // second (3 steps a frame at most: 30 steps a second, under the 50), on any machine. Every case below gets it, so its
  // "never" means something.
  const slowDown = (page) =>
    page.evaluate(() => {
      window.setInterval(() => {
        const until = performance.now() + 90;
        while (performance.now() < until) {
          // busy, as a slow machine is
        }
      }, 100);
    });
  const easeOpen = async (opts = {}, seedScene = null) => {
    const opened = await open(browser, { gate: false, ...opts });
    await opened.context.addInitScript(
      ({ key, scene }) => {
        window.localStorage.setItem('debaser.sky.ease.drive', '1');
        if (scene !== null) window.localStorage.setItem(key, scene);
      },
      { key: KEY, scene: seedScene },
    );
    return opened;
  };
  const eased = (page) => page.evaluate(() => document.documentElement.getAttribute('data-sky-eased'));
  const stepsNow = async (page) => /STEPS A SECOND (\d+)/.exec((await meters(page)).text)?.[1] ?? '?';
  // A "never" waits as long as the easing case took and says what the sky read meanwhile (slow, or it proves nothing).
  const watchSteps = async (page) => {
    const readings = [];
    for (let i = 0; i < 8; i += 1) {
      readings.push(await stepsNow(page));
      await sleep(2000);
    }
    return readings.join(' ');
  };
  if (args.includes('--gpu')) {
    // On the graphics card it keeps 60: nothing changes.
    const { context, page } = await easeOpen();
    await go(page);
    await settled(page);
    await sleep(14000);
    check((await eased(page)) === null, 'on a machine that keeps up: nothing changes', String(await eased(page)));
    await context.close();
    return;
  }
  {
    const { context, page } = await easeOpen();
    await go(page);
    await settled(page);
    await slowDown(page);
    // What the sky's own meter reads while it waits, so a fail says which side is wrong.
    const readings = [];
    let one = false;
    for (let i = 0; i < 15 && !one; i += 1) {
      readings.push(await stepsNow(page));
      one = (await page.waitForFunction(() => document.documentElement.getAttribute('data-sky-eased') !== null, null, { timeout: 2000 }).then(() => true, () => false));
    }
    one = one && (await eased(page)) !== null;
    check(one, 'slow for 3 s after the warm-up: fewer systems', `steps a second: ${readings.join(' ')}; eased ${await eased(page)}`);
    const two = await page.waitForFunction(() => document.documentElement.getAttribute('data-sky-eased') === '2', null, { timeout: 30000 }).then(() => true, () => false);
    check(two, 'still slow: a bigger dot too', `steps a second ${await stepsNow(page)}`);
    await sleep(12000);
    check((await eased(page)) === '2', 'and then no more');
    check((await page.evaluate((key) => window.localStorage.getItem(key), KEY)) === null, 'nothing saved (the browser copy of the knobs is untouched)');
    await context.close();
  }
  {
    // A reader who moved a knob of their own: theirs, never stepped down.
    const { context, page } = await easeOpen({}, JSON.stringify({ twinkle: 5, _d: 2 }));
    await go(page);
    await settled(page);
    await slowDown(page);
    const readings = await watchSteps(page);
    check((await eased(page)) === null, 'a reader who moved a knob: never', `eased ${await eased(page)}; steps a second ${readings}`);
    await context.close();
  }
  {
    // A test browser that did not ask: never.
    const { context, page } = await open(browser, { gate: false });
    await go(page);
    await settled(page);
    await slowDown(page);
    const readings = await watchSteps(page);
    check((await eased(page)) === null, 'a test browser that did not ask: never', `eased ${await eased(page)}; steps a second ${readings}`);
    await context.close();
  }
}

async function shots(browser) {
  console.log('SHOTS (1366 x 768)');
  const { context, page } = await open(browser);
  await go(page);
  await settled(page);
  // The sky's first frames, the moment it is sent flying.
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate-sky') === 'flown', null, { timeout: 30000 }).catch(() => undefined);
  await page.screenshot({ path: join(SHOTS, '1-gate-before-the-click.png') });
  await sleep(1500);
  await page.screenshot({ path: join(SHOTS, '2-fly-in-midway.png') });
  await sleep(5000);
  await page.screenshot({ path: join(SHOTS, '3-fly-in-landed.png') });
  await page.keyboard.press('Enter');
  await sleep(1000);
  await page.screenshot({ path: join(SHOTS, '4-after-entering.png') });
  console.log(`  pictures in ${SHOTS}`);
  await context.close();
}

(async () => {
  // --gpu: the machine's own graphics card (the sky at its real speed, for the pictures); else the software one, which runs
  // the sky at a few steps a second but everywhere.
  const angle = args.includes('--gpu') ? ['--use-angle=d3d11', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: angle });
  try {
    if (ONLY.includes('A')) await partA(browser);
    if (ONLY.includes('B')) await partB(browser);
    if (ONLY.includes('C')) await partC(browser);
    if (ONLY.includes('D')) await partD(browser);
    if (ONLY.includes('E')) await partE(browser);
    if (SHOTS) await shots(browser);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL the drive stopped: ${error.message}`);
  } finally {
    await browser.close();
  }
  check(liveHits === 0, 'no request reached a live host', String(liveHits));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
