/*
 * Cloud lane (CLOUD ROOM, R1206-04): pictures of the room window on a local mock dev server.
 *   NODE_OPTIONS="-r $PWD/Temp/cloud/linux-chrome.cjs" node Temp/cloud/room-pictures.cjs --base http://localhost:3317 --out Temp/cloud/pictures/room [--tag before]
 * Takes, at 1366x768: the room window (chat open), chat folded, full screen; and one at 390 wide.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('../../scripts/browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3317');
const OUT = opt('--out', join('Temp', 'cloud', 'pictures', 'room'));
const TAG = opt('--tag', 'after');
mkdirSync(OUT, { recursive: true });
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
const ROOM = '[data-dock-window="stream"]';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'SWEDEN', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]');
    if (!items.some((item) => item.id === 'drive-video')) {
      items.push({ id: 'drive-video', kind: 'video', bucket: '', path: '', src: '${VIDEO}', sha256: 'drive-video', bytes: 1, mime: 'video/webm', length: '0:05', title: 'DRIVE VIDEO', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
      localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
    }
  } catch {}
})()`;

async function open(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
  for (const text of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(text, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await sleep(800);
}
async function startRoom(page) {
  await open(page, '/files?kind=video');
  await page.waitForFunction(() => {
    const play = document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']');
    if (play !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes('DRIVE VIDEO')) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, null, { timeout: 60000, polling: 500 });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']').click());
  await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"] video[data-watch-video]') !== null, null, { timeout: 30000 });
  await page.evaluate(() => {
    document.querySelector('[data-dock-window="stream"] video[data-watch-video]').loop = true;
  });
  await sleep(1500);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 });
    await context.addInitScript(SEED);
    await context.route(/supabase\.(co|in)/, (route) => route.abort());
    const page = await context.newPage();
    await startRoom(page);
    // Filled to the page, as Luke usually has it, so the title line is wide.
    await page.screenshot({ path: join(OUT, `${TAG}-1366-room.png`) });
    const fold = page.locator('[data-room-chat-key]');
    if (await fold.count()) {
      await fold.first().click();
      await sleep(600);
      await page.screenshot({ path: join(OUT, `${TAG}-1366-chat-folded.png`) });
      await fold.first().click();
      await sleep(600);
    }
    await page.evaluate(() => document.querySelector('button[aria-label="Fullscreen"]:not([data-site-fullscreen-key])')?.click());
    await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 8000 }).catch(() => undefined);
    await sleep(800);
    await page.mouse.move(600, 300);
    await page.mouse.move(640, 320, { steps: 4 });
    await sleep(300);
    await page.screenshot({ path: join(OUT, `${TAG}-1366-fullscreen.png`) });
    await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
    await sleep(500);
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(1200);
    const wide = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    console.log(`390 wide: page ${wide.scroll} for a ${wide.inner} window (${wide.scroll > wide.inner ? 'SIDEWAYS SCROLL' : 'no sideways scroll'})`);
    await page.screenshot({ path: join(OUT, `${TAG}-390-room.png`) });
    const title = await page.evaluate((room) => document.querySelector(`${room} .title-line`)?.innerText.replace(/\s+/g, ' ').trim(), ROOM);
    console.log(`title line at 390: ${title}`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
