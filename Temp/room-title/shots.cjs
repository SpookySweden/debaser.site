/*
 * Pictures of the room's title line (R1206-04) on mock data: wide, 600 and 560, chat open and folded, dark and SIGNAL,
 * and one window that is not a room (QUEUE), since DockWindow is every window's frame.
 *   node Temp/run-mock-drive.cjs Temp/room-title/shots.cjs
 */
const { chromium } = require('playwright-core');
const { mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('../../scripts/browser.cjs');

const args = process.argv.slice(2);
const BASE = args[args.indexOf('--base') + 1];
const OUT = join('Temp', 'browse', 'room-title');
mkdirSync(OUT, { recursive: true });
const ROOM = '[data-dock-window="stream"]';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
// The drive's own seed (a made-up account and one test video), read from it so the two never differ.
const drive = readFileSync(join(__dirname, '..', '..', 'scripts', 'drive-roomui.cjs'), 'utf8');
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
const SEED = drive.split('const SEED = `')[1].split('`;')[0].replaceAll('${VIDEO}', VIDEO);

const rectOf = (page, selector) => page.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().toJSON(), selector);

async function open(page) {
  await page.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
  for (const text of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(text, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await sleep(800);
}

async function roomUp(page) {
  await open(page);
  const playing = await page
    .waitForFunction((room) => document.querySelector(`${room} video[data-watch-video]`) !== null, ROOM, { timeout: 8000 })
    .then(() => true)
    .catch(() => false);
  if (!playing) {
    await page.waitForFunction(() => {
      if (document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']') !== null) return true;
      const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
      (shut.find((button) => button.textContent.includes('DRIVE VIDEO')) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
      return false;
    }, null, { timeout: 60000, polling: 500 });
    await page.evaluate(() => document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']').click());
  }
  await page.waitForFunction((room) => (document.querySelector(`${room} video[data-watch-video]`)?.videoWidth ?? 0) > 0, ROOM, { timeout: 30000 });
  if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
  await page.evaluate((room) => {
    document.querySelector(`${room} video[data-watch-video]`).loop = true;
  }, ROOM);
  await page.waitForSelector(`${ROOM} .title-line [data-visualiser-toggle]`, { timeout: 15000 });
}

async function foldChat(page, away) {
  const key = page.locator(`${ROOM} [data-room-chat-key]`);
  if (((await key.getAttribute('data-room-chat-key')) === 'folded') !== away) await key.click();
  await page.waitForSelector(`${ROOM} [data-room-chat-column="${away ? 'folded' : 'open'}"]`, { state: 'attached', timeout: 5000 });
  await page.mouse.move(5, 5);
}

/** Drags the window's left edge until it is `width` wide. */
async function makeWide(page, width) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const now = await rectOf(page, ROOM);
    if (Math.abs(now.width - width) < 1) return;
    const y = now.top + now.height / 2;
    await page.mouse.move(now.left + 1, y);
    await page.mouse.down();
    await page.mouse.move(now.left + 1 + (now.width - width), y, { steps: 5 });
    await page.mouse.up();
    await page.mouse.move(5, 5);
  }
  throw new Error(`the window would not go to ${width} wide`);
}

const shoot = async (page, selector, name) => {
  const at = await rectOf(page, selector);
  await page.screenshot({ path: join(OUT, `${name}.png`), clip: { x: Math.max(0, at.left - 4), y: Math.max(0, at.top - 4), width: at.width + 8, height: at.height + 8 } });
  console.log(`  ${name}.png (${Math.round(at.width)} x ${Math.round(at.height)})`);
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const errors = [];
  try {
    for (const theme of ['dark', 'signal']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.addInitScript(SEED);
      await context.addInitScript(`try { localStorage.setItem('debaser.site.theme.v3', '${theme}'); } catch {}`);
      await context.route(/supabase\.(co|in)/, (route) => route.abort());
      // "Is the engine there?" answered yes for THE PC, so REMOTE is drawn; nothing is connected to.
      await context.route(/\/api\/screens\//, (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/screens/host' && !url.search.includes('server')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true, settings: null, drive: false }) });
        return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`${theme}: ${error.message}`));
      await roomUp(page);
      // Another device of the same account in the room, so DEVICES is drawn too: the longest the line gets.
      const second = await context.newPage();
      await open(second);
      await page.bringToFront();
      await page.waitForSelector(`${ROOM} .title-line [data-room-devices-key]`, { timeout: 30000 });
      const worn = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      if (worn !== theme) throw new Error(`asked for ${theme}, the page wears ${worn}`);
      const first = (await rectOf(page, ROOM)).width;
      for (const width of [first, 600, 560]) {
        const label = width === first ? 'wide' : String(width);
        await makeWide(page, width);
        for (const away of [false, true]) {
          await foldChat(page, away);
          await sleep(900);
          await shoot(page, ROOM, `${theme}-${label}-chat-${away ? 'folded' : 'open'}`);
        }
      }
      await foldChat(page, false);
      // A window that is not a room, in the same frame.
      // HISTORY, from the side panel's SHELF (pressed in the page: the room window lies over part of the panel).
      await page.evaluate(() => [...document.querySelectorAll('button, a')].find((key) => /\bHISTORY\b/.test(key.textContent) && key.textContent.includes('['))?.click());
      await page.waitForFunction(() => [...document.querySelectorAll('[data-dock-window]')].some((el) => el.getAttribute('data-dock-window') !== 'stream' && el.getBoundingClientRect().width > 0), null, { timeout: 10000 });
      await sleep(900);
      const other = await page.evaluate(() => [...document.querySelectorAll('[data-dock-window]')].map((el) => el.getAttribute('data-dock-window')).find((id) => id !== 'stream'));
      await shoot(page, `[data-dock-window="${other}"]`, `${theme}-not-a-room-${other}`);
      await context.close();
    }
    console.log(`page errors: ${errors.join(' | ') || 'none'}`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
