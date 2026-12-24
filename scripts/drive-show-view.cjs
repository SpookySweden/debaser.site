#!/usr/bin/env node
/**
 * SHOW VIEW in a real browser (docs/lanes/show-and-true/): [ SHOW ] by OMEGA's corner and the S key put it up; ESC, S or the key
 * take it down. With MY MUSIC open: it goes out of sight and comes back in its place, still open. The keyboard comes back to the
 * key. The large words stand at 1920 x 1080 and 1280 x 720, on a dark and a light theme, with motion on and off.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-show-view.cjs
 * `--pictures <folder>` takes Luke's pictures instead (SHOW at four moments, the corner before and after, the card).
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const BASE = arg('--base');
if (BASE === null) {
  console.error('drive-show-view: run it as `node Temp/run-mock-drive.cjs scripts/drive-show-view.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-show-view: stopped at its 9-minute limit');
  process.exit(3);
}, 9 * 60_000).unref();

const PICTURES = arg('--pictures');
const EPOCH = Date.UTC(2026, 11, 5);
const HOUR = 3_600_000;
/** The clock moved on so the next cycle stands at share `f`. */
const clockBy = (f) => EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1 + f) * HOUR - Date.now();
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};
const chrome = () => (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : require('./browser.cjs').findChrome());

async function open(browser, { f = 0.45, width = 1920, height = 1080, theme = null, address = '/forum', detail = 'high', onPage = false, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  await context.addInitScript(
    ([theme, detail, onPage]) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      // (`onPage`: the sky drawn by the page's own clock, as the galaxy drives do, and the settings as they come but for DETAIL.)
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(onPage ? { detail } : { detail, pointer: 'ignore', cell: 4 }));
      if (onPage) delete HTMLCanvasElement.prototype.transferControlToOffscreen;
      if (theme !== null) localStorage.setItem('debaser.site.theme.v3', theme);
    },
    [theme, detail, onPage],
  );
  const by = clockBy(f);
  await context.addInitScript(shiftClock, by);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  // (Pictures: the development server's own badge is not the site's.)
  if (PICTURES !== null) await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: 'nextjs-portal { display: none !important }' }))));
  const page = await context.newPage();
  const errors = [];
  page.on('worker', (worker) => worker.evaluate(shiftClock, by).catch(() => {}));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}${address}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector(process.argv.includes('--before') ? '[data-cyclical-readout]' : '[data-omega-show-key]', { timeout: 120000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  return { context, page, errors };
}

const up = (page) => page.evaluate(() => document.documentElement.getAttribute('data-omega-show') === 'on');
const waitUp = (page, want) => page.waitForFunction((want) => (document.documentElement.getAttribute('data-omega-show') === 'on') === want, want, { timeout: 15000 }).then(() => true, () => false);
/** Whether a window lies over a key of the corner's (it is behind them all since 2026-12-24; on a small screen the page's own covers the three). */
const covered = (page, key) => page.evaluate((key) => {
  const el = document.querySelector(key);
  const box = el.getBoundingClientRect();
  return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) !== el;
}, key);
/** A key of the corner's pressed: with the pointer where it is free, else with the keyboard. */
async function press(page, key) {
  if (!(await covered(page, key))) return page.locator(key).click();
  await page.locator(key).focus();
  return page.keyboard.press('Enter');
}
/** SHOW's corner: what it says, and how much of the screen it covers. */
const panel = (page) =>
  page.evaluate(() => {
    const el = document.querySelector('[data-cyclical-readout]');
    const box = el.getBoundingClientRect();
    return { text: el.innerText, kinds: [...el.querySelectorAll('[data-show-line]')].map((line) => line.getAttribute('data-show-line')), part: (box.width * box.height) / (innerWidth * innerHeight), w: Math.round(box.width), h: Math.round(box.height), leave: el.querySelector('[data-show-leave]') !== null };
  });
const GONE = /CYCLICAL OMEGA|CYCLE \d|E [■·]|ON A THREAD|CLICK|1 S =|SEEN IN|\[ /;
const small = (at) => !GONE.test(at.text) && at.part <= 0.1;
/** The key of WHAT IS REAL as it is drawn now: its words on its own fill. */
const openKey = (page) => page.evaluate(() => { const style = getComputedStyle(document.querySelector('[data-omega-real-key]')); return { ink: style.color, ground: style.backgroundColor }; });
/** What of the page can be seen, and where. */
const seen = (page) =>
  page.evaluate(() => {
    const of = (selector) => {
      const el = document.querySelector(selector);
      if (el === null) return null;
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return { shown: style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0, x: box.x, y: box.y, w: box.width, h: box.height, size: parseFloat(style.fontSize), ink: style.color, ground: style.backgroundColor, text: el.innerText };
    };
    return {
      window: of('[data-dock-window], [data-surface="window"]:not([data-site-window])'),
      site: of('[data-site-window="frame"]'),
      dock: of('[data-dock] button'),
      corner: of('[data-cyclical-readout]'),
      words: of('[data-omega-show-words]'),
      name: of('[data-omega-show-name]'),
      line: of('[data-omega-show-line]'),
      hidden: document.documentElement.getAttribute('data-site-hidden'),
      focus: document.activeElement === document.body ? 'body' : (document.activeElement?.getAttribute('data-omega-show-key') === '' ? 'key' : document.activeElement?.tagName),
    };
  });
const luminance = (rgb) => {
  const c = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
const same = (a, b) => a !== null && b !== null && ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) < 1);

async function onAndOff(browser, label, options, sizes) {
  const { page, context, errors } = await open(browser, { address: '/forum?music=1', ...options });
  await page.waitForSelector('[data-surface="window"]:not([data-site-window]), [data-dock-window]', { timeout: 90000 });
  await sleep(2500);
  console.log(label);
  const before = await seen(page);
  say(before.window?.shown === true && before.corner?.shown === true && before.words === null, 'before: a window open, the corner there, no large words');

  await press(page, '[data-omega-show-key]');
  say(await waitUp(page, true), 'a press on [ SHOW ] puts it up');
  await sleep(1200);
  const during = await seen(page);
  say(during.window?.shown !== true && during.dock?.shown !== true && during.site?.shown !== true, 'the window, the site window and the dock are out of sight');
  say(during.words?.shown === true && during.corner?.shown === true, 'the large words and the corner are there');
  say(during.name !== null && during.name.size >= sizes.name && during.line.size >= sizes.line && during.corner.size >= sizes.corner, `the sizes: name ${during.name?.size}px, line ${during.line?.size}px, corner ${during.corner?.size}px (it was ${before.corner.size}px)`);
  say(contrast(during.name.ink, during.words.ground) >= 7 && contrast(during.corner.ink, during.corner.ground) >= 7, `contrast ${contrast(during.name.ink, during.words.ground).toFixed(1)} and ${contrast(during.corner.ink, during.corner.ground).toFixed(1)} to 1`);
  const said = await panel(page);
  say(small(said) && said.kinds.includes('time') && said.kinds.includes('sky'), `the corner says only its facts and covers ${(said.part * 100).toFixed(1)}% (${said.w} x ${said.h}): ${said.text.replace(/\n/g, ' / ')}`);
  say(said.leave && said.text.includes('S OR ESC TO LEAVE'), 'S OR ESC TO LEAVE is said');
  await sleep(6000);
  const later = await panel(page);
  say(!later.leave && small(later), 'and after six seconds it is gone');
  const view = page.viewportSize();
  const inside = (b) => b.x >= 0 && b.y >= 0 && b.x + b.w <= view.width + 1 && b.y + b.h <= view.height + 1;
  say(inside(during.words) && inside(during.corner) && during.words.y + during.words.h < during.corner.y, `both stand whole on ${view.width} x ${view.height}, the corner clear below the words (${Math.round(during.words.h)}px and ${Math.round(during.corner.h)}px)`);

  await page.keyboard.press('Escape');
  say(await waitUp(page, false), 'ESC takes it down');
  await sleep(800);
  const after = await seen(page);
  say(after.window?.shown === true && same(before.window, after.window) && same(before.site, after.site), 'the window is still open, and it and the site window are where they were');
  say(after.hidden === before.hidden && after.dock?.shown === before.dock?.shown && after.words === null, 'the dock is back and no mark is left behind');
  say(after.focus === 'key', `the keyboard is on the key (${after.focus})`);

  await page.keyboard.press('Enter');
  say(await waitUp(page, true), 'ENTER on the key puts it up');
  await page.keyboard.press('Escape');
  say((await waitUp(page, false)) && (await seen(page)).focus === 'key', 'ESC takes it down again, the keyboard back on the key');
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('s');
  say(await waitUp(page, true), 'S on the bare page puts it up');
  await page.keyboard.press('s');
  say(await waitUp(page, false), 'S takes it down');
  say(!(await up(page)) && (await seen(page)).window?.shown === true, 'and the window is there still');
  await press(page, '[data-omega-real-key]');
  await page.waitForSelector('[data-what-real]', { timeout: 15000 });
  const card = await page.locator('[data-what-real]').boundingBox();
  say(card.x >= 0 && card.y >= 0 && card.x + card.width <= view.width + 1 && card.y + card.height <= view.height + 1 && (await page.locator('[data-what-real-column]').count()) === 3, `the card opens whole with three columns (${Math.round(card.width)} x ${Math.round(card.height)})`);
  await page.mouse.move(view.width / 2, 5);
  const key = await openKey(page);
  say(contrast(key.ink, key.ground) >= 4.5, `the open key reads at ${contrast(key.ink, key.ground).toFixed(1)} to 1 (${key.ink} on ${key.ground})`);
  // (Behind the window no pointer comes to it.)
  if (!(await covered(page, '[data-omega-real-key]'))) {
    await page.locator('[data-omega-real-key]').hover();
    const over = await openKey(page);
    say(contrast(over.ink, over.ground) >= 4.5, `and under the pointer at ${contrast(over.ink, over.ground).toFixed(1)} to 1`);
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('[data-what-real]', { state: 'detached', timeout: 15000 });
  const shut = await seen(page);
  say(shut.window?.shown === true && (await page.evaluate(() => document.activeElement?.getAttribute('data-omega-real-key') === '')), 'ESC shuts the card alone: the window stays open, the keyboard back on its key');
  await press(page, '[data-omega-real-key]');
  await page.waitForSelector('[data-what-real]', { timeout: 15000 });
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('s');
  say((await waitUp(page, true)) && (await page.locator('[data-what-real]').count()) === 0, 'with the card open, S puts SHOW up and the card away');
  await page.keyboard.press('Escape');
  say((await waitUp(page, false)) && (await page.locator('[data-what-real]').count()) === 1, 'ESC takes SHOW down and the card is there again');
  await page.keyboard.press('Escape');
  say((await page.locator('[data-what-real]').count()) === 0, 'ESC shuts it');
  say(errors.length === 0, `no errors on the page ${errors.join(' | ')}`);
  await context.close();
}

/** A lit spiral on the page's own web at share `f`, as near the middle as there is one, in screen pixels (as `drive-omega-ground-words.cjs` finds it). */
function spiral(f) {
  const { loadTs } = require('../Temp/cyclical/ts-load.cjs');
  const mod = (name) => loadTs(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', `${name}.ts`));
  const [D, S, C, P, G] = ['dive', 'sim', 'cycle', 'places', 'galaxies'].map(mod);
  const real = Date.now() + clockBy(f);
  S.CYCLICAL_CLOCK.now = () => real;
  const values = { ...mod('def').CYCLICAL_DEF.defaults, detail: 'low' };
  const cell = D.omegaEngine.cell(values);
  const env = { w: Math.ceil(1920 / cell), h: Math.ceil(1080 / cell), pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  const { cosmos } = state;
  const { matter, ignite } = cosmos.cycle;
  const { kind } = P.placesOf(cosmos.cycle);
  let best = null;
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.rails.matterIn[i] === 1 || ignite[i] > cosmos.rails.f - 0.1 || P.KIND_IDS[kind[P.patchIndexOf(matter.qx[i], matter.qy[i])]] !== 'spiral' || G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
    const p = S.dotAt(cosmos, i, env);
    const off = Math.hypot(p.x - env.w / 2, p.y - env.h / 2);
    if (best === null || off < best.off) best = { off, x: p.x * cell, y: p.y * cell };
  }
  return best;
}

/** SHOW inside a galaxy, then at a world: two clicks on a galaxy, then the settings' own A BIG ONE and FOLLOW (pressed out of sight). */
async function inside(browser, wants, file) {
  const f = 0.45;
  const { page, context } = await open(browser, { f, detail: 'low', onPage: true });
  await press(page, '[data-omega-show-key]');
  await waitUp(page, true);
  await sleep(2000);
  const place = () => page.evaluate(() => [...document.querySelectorAll('[data-show-line="place"]')].map((line) => line.textContent).join(' / '));
  const there = async (what) => {
    await sleep(500);
    const at = await panel(page);
    say(small(at), `${what}: ${(at.part * 100).toFixed(1)}% (${at.w} x ${at.h}): ${at.text.replace(/\n/g, ' / ')}`);
  };
  const until = async (test, ms) => {
    for (const from = Date.now(); Date.now() - from < ms; await sleep(400)) if (await test()) return true;
    return false;
  };
  const at = spiral(f);
  await page.mouse.click(at.x, at.y);
  await sleep(4000);
  await page.mouse.click(at.x, at.y);
  if (!(await until(async () => (await place()) !== '', 9000))) {
    await page.mouse.move(at.x, at.y);
    await until(async () => {
      await page.mouse.wheel(0, -100);
      return (await place()) !== '';
    }, 40000);
  }
  say((await place()).includes('GALAXY'), `in a galaxy (${await place()})`);
  await page.mouse.move(1900, 400);
  await sleep(9000);
  await there('in the galaxy');
  if (wants('3-galaxy')) await titled(browser, await page.screenshot(), 'SHOW: A GALAXY', file('3-galaxy'));
  if (wants('4-world')) {
    const press = async (name) => {
      const knob = `[data-dock-window="aquarium"] [data-backdrop-knob="${name}"]`;
      if ((await page.locator(knob).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(knob).waitFor({ state: 'attached', timeout: 30000 });
      await page.evaluate((s) => document.querySelector(s).click(), knob);
    };
    await press('big');
    await sleep(9000);
    await press('follow');
    say(await until(async () => (await place()).includes('A WORLD'), 20000), 'at a world');
    await sleep(8000);
    await there('at the world');
    if (file !== null) await titled(browser, await page.screenshot(), 'SHOW: A WORLD', file('4-world'));
  }
  await context.close();
}

/** A large plain title over a picture, so it says what it is by itself. */
async function titled(browser, png, title, file) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const context = await browser.newContext({ viewport: { width, height: height + 90 } });
  const page = await context.newPage();
  await page.setContent(`<body style="margin:0;background:#fff"><div style="height:90px;font:bold 52px/90px monospace;color:#000;padding-left:24px;white-space:nowrap">${title}</div><img style="display:block" src="data:image/png;base64,${png.toString('base64')}"></body>`);
  await page.screenshot({ path: file });
  await context.close();
}

/** ESC under SHOW is SHOW's alone: with THE BLOCK open (hidden), one press takes SHOW down and the block is still as it was. */
async function overBlock(browser) {
  const { page, context, errors } = await open(browser, { address: '/forum?block=1' });
  console.log('over THE BLOCK');
  await page.waitForSelector('[data-block-words]', { timeout: 90000 });
  await sleep(4000);
  await press(page, '[data-omega-show-key]');
  say(await waitUp(page, true), 'SHOW goes up over it');
  await sleep(500);
  say((await seen(page)).words?.shown === true && (await page.locator('[data-block-words]').isHidden()), "the block's strip is out of sight");
  await page.keyboard.press('Escape');
  say(await waitUp(page, false), 'one ESC takes SHOW down');
  say((await page.locator('[data-block-words]').isVisible()) && (await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) === 'on', 'and the block is there as it was, the windows still aside');
  say(errors.length === 0, `no errors on the page ${errors.join(' | ')}`);
  await context.close();
}

/** The most SHOW ever says on the web, measured: the opening (NOT TO SCALE, the long sky) and the map. */
async function smallAt(browser) {
  console.log('the corner at the opening, the map and a long age, 1920 x 1080');
  for (const f of [0.0025, 0.045, 0.45]) {
    const { page, context } = await open(browser, { f });
    await press(page, '[data-omega-show-key]');
    await waitUp(page, true);
    await sleep(2500);
    const at = await panel(page);
    say(small(at) && at.kinds.includes('width'), `${(at.part * 100).toFixed(1)}% (${at.w} x ${at.h}): ${at.text.replace(/\n/g, ' / ')}`);
    await context.close();
  }
}

async function pictures(browser) {
  fs.mkdirSync(PICTURES, { recursive: true });
  const file = (name) => path.join(PICTURES, `${name}.png`);
  const only = arg('--only');
  const wants = (name) => only === null || name.startsWith(only);
  const corner = { x: 0, y: 700, width: 1100, height: 380 };
  if (process.argv.includes('--before')) {
    const { page, context } = await open(browser, { f: 0.05 });
    await sleep(8000);
    await titled(browser, await page.screenshot({ clip: corner }), 'THE CORNER, BEFORE (main)', file('5-corner-before'));
    await context.close();
    return;
  }
  const shown = async (name, title, f) => {
    const { page, context } = await open(browser, { f });
    await press(page, '[data-omega-show-key]');
    await waitUp(page, true);
    await sleep(6000);
    console.log(name, JSON.stringify((await seen(page)).corner?.text));
    await titled(browser, await page.screenshot(), title, file(name));
    await context.close();
  };
  const shots = {
    '1-opening': ['SHOW: THE OPENING', 0.0025, 0],
    '2-map': ['SHOW: THE MAP', 0.045, 0],
    '3-galaxy': ['SHOW: A GALAXY', null],
    '4-world': ['SHOW: A WORLD', null],
  };
  for (const [name, [title, f]] of Object.entries(shots)) if (wants(name) && f !== null) await shown(name, title, f);
  if (wants('3-galaxy') || wants('4-world')) await inside(browser, wants, file);
  if (wants('6-corner-after')) {
    const { page, context } = await open(browser, { f: 0.05 });
    await sleep(8000);
    await titled(browser, await page.screenshot({ clip: corner }), 'THE CORNER, AFTER', file('6-corner-after'));
    await context.close();
  }
  if (wants('7-card')) {
    const { page, context } = await open(browser, { f: 0.45 });
    await press(page, '[data-omega-real-key]');
    await page.waitForSelector('[data-what-real]');
    await sleep(3000);
    await titled(browser, await page.screenshot(), 'THE CARD: WHAT IS REAL', file('7-card'));
    await page.keyboard.press('Escape');
    say((await page.locator('[data-what-real]').count()) === 0, 'ESC shuts the card');
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: chrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  if (PICTURES !== null) await pictures(browser);
  else {
    await onAndOff(browser, '1920 x 1080, dark', {}, { name: 90, line: 46, corner: 39 });
    await onAndOff(browser, '1280 x 720, light, motion off', { width: 1280, height: 720, theme: 'default', reducedMotion: 'reduce' }, { name: 60, line: 30, corner: 26 });
    await overBlock(browser);
    await smallAt(browser);
    await inside(browser, (name) => name === '4-world', null);
  }
  await browser.close();
  if (PICTURES === null) console.log(bad === 0 ? 'drive-show-view: all passed' : `drive-show-view: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
