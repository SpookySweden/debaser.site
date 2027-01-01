/*
 * A LETTER on the phone (SPEC-android-app.md, step 8c, LETTERS; android-step8-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-letters.cjs --serve [--port 3375] [--also scripts/drive-new-letter.cjs,scripts/drive-letter-drag.cjs]
 *   node scripts/drive-phone-letters.cjs --base http://localhost:3375
 * `--also`: after its own steps, runs those desktop drives against the same mock server (each with `--base <it> --mock`), so
 * the desktop's letter drives are proved green on the same code. Never point it at the live site: every request to
 * another host is stopped.
 *
 * Seeded in this browser: two mock accounts (TEST DRIVE, signed in, and OTHER ACCOUNT) and one post by OTHER ACCOUNT. Mock letters live in the page's
 * memory, so the letter is made on the phone and reached without loading a page. Steps:
 *   1. On a post's phone screen, [ + LETTER ] then a name and [ + NEW LETTER ] makes a letter with the post in it.
 *   2. A link to the letter (`/forum?letter=<id>`, as a message or a card names it) opens `/m/letters/<id>` without
 *      loading a page: the name, the owner's keys (SETTINGS, SEND TO, PRIVATE, SHUFFLE), the canvas with one card.
 *   3. A link pasted in the box under the canvas lands on it as a second card; the canvas sits inside the screen at 390
 *      and 360 wide and every card shows at least 60 per cent of itself (the canvas cuts an edge card as on the desktop).
 *   4. A tap on a card opens its pop-up, wholly on the screen; ESC puts it away.
 *   5. SEND TO opens its box wholly on the screen at 390 and 360, with OTHER ACCOUNT to tick; ESC puts it away.
 *   6. BACK returns to the post; a letter this browser cannot see says so on its screen.
 *   7. No sideways scroll, keys 44 px on the letter's screen, no desktop window on /m, no page errors.
 * Proved red by hand (docs/phone.md): with the `?letter=` rule out of phone-href.ts step 2 fails (the link opens the
 * desktop board with the letter window instead), and steps 3 to 5 with it.
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3375');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
const ALSO = opt('--also', '').split(',').filter(Boolean);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-letters: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-letters');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const ME = 'drive-user';
const THEM = 'other-user';
const LETTER = 'HARBOUR LETTER';
const POST = 'harbour-post';
const seedPost = () => ({
  id: POST,
  title: 'THE HARBOUR POST',
  body: 'A post to put in a letter.',
  author: { id: THEM, displayName: 'OTHER ACCOUNT' },
  createdAt: new Date(Date.now() - 60000).toISOString(),
  anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' },
  tags: [],
  comments: [],
  origin: 'user',
});

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED = `(() => {
  try {
    if (sessionStorage.getItem('drive-letters-seeded') === '1') return;
    sessionStorage.setItem('drive-letters-seeded', '1');
    const at = new Date().toISOString();
    // OTHER ACCOUNT is not hidden: SEND TO lists only people the site shows.
    const account = (id, name, hidden) => ({ id, email: id + '@debaser.site', displayName: name, createdAt: at, salt: '', secretHash: '', hidden });
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [account('${ME}', 'TEST DRIVE', true), account('${THEM}', 'OTHER ACCOUNT', false)], bannedIds: [], sessionUserId: '${ME}' }));
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    const profile = (id, name) => ({ userId: id, displayName: name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true });
    localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, threads: [${JSON.stringify(seedPost())}], pins: [] }));
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { '${ME}': profile('${ME}', 'TEST DRIVE'), '${THEM}': profile('${THEM}', 'OTHER ACCOUNT') } }));
  } catch {}
})()`;

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const desktopWindow = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-dock-window]')]
      .filter((node) => node.getClientRects().length > 0)
      .map((node) => node.getAttribute('data-dock-window')),
  );
const shortKeys = (page, scope) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (root === null) return ['(no screen)'];
    return [...root.querySelectorAll('a[href], button, input, textarea')]
      .filter((node) => node.getClientRects().length > 0)
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('placeholder') || node.getAttribute('aria-label') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)}`);
  }, scope);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
/**
 * The canvas inside the screen's width, and every card mostly on it. A card lands 12 to 88 per cent down the canvas and
 * the canvas cuts what spills over its edge, on the desktop as here (cards and canvas shrink together), so a card at the
 * top or foot is cut a little: each must show at least 60 per cent of itself, its middle on the canvas.
 */
const canvasFits = (page) =>
  page.evaluate(() => {
    const canvas = document.querySelector('.phone-letter .aspect-\\[4\\/3\\]');
    if (canvas === null) return { fits: false, why: 'no canvas', cards: 0 };
    const box = canvas.getBoundingClientRect();
    const cards = [...canvas.querySelectorAll('li > button')];
    const shows = cards.map((card) => {
      const r = card.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, box.right) - Math.max(r.left, box.left));
      const h = Math.max(0, Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top));
      const midX = (r.left + r.right) / 2;
      const midY = (r.top + r.bottom) / 2;
      const middleOn = midX >= box.left && midX <= box.right && midY >= box.top && midY <= box.bottom;
      return middleOn ? (w * h) / (r.width * r.height) : 0;
    });
    const least = shows.length === 0 ? 1 : Math.min(...shows);
    const fits = box.left >= 0 && box.right <= window.innerWidth + 1 && least >= 0.6;
    return { fits, why: `canvas ${Math.round(box.left)}..${Math.round(box.right)} of ${window.innerWidth}, cards show ${shows.map((s) => Math.round(s * 100) + '%').join(', ')}`, cards: cards.length };
  });
/** The open pop-up (the shared PopoutWindow): its title, and whether all of it is on the screen. */
const popup = (page) =>
  page.evaluate(() => {
    const dialogs = [...document.querySelectorAll('[role="dialog"][data-surface="window"]')].filter((node) => node.getClientRects().length > 0);
    const node = dialogs[dialogs.length - 1];
    if (node === undefined) return null;
    const r = node.getBoundingClientRect();
    return { title: (node.querySelector('[id]')?.textContent ?? '').trim(), onScreen: r.left >= 0 && r.right <= window.innerWidth + 1 && r.top >= 0 && r.bottom <= window.innerHeight + 1, words: (node.textContent ?? '').replace(/\s+/g, ' ').slice(0, 200) };
  });

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}
function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}
async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/m`, { headers: { cookie: 'debaser-layout=phone-always' } });
      if (response.ok) {
        for (const warm of [`/m/thread/${POST}`, '/m/letters/warm', '/forum']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

async function phoneSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.addInitScript(SEED);
  await phone.route(outside, (route) => route.abort());
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

  /* 1. A letter made from a post. */
  let threadPath = '';
  let made = false;
  try {
    threadPath = `/m/thread/${POST}`;
    await page.goto(`${BASE}${threadPath}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /^Add ".*" to a letter$/ }).first().click({ timeout: 20000 });
    await page.getByLabel("New letter's name").fill(LETTER);
    await page.getByRole('button', { name: '[ + NEW LETTER ]' }).click();
    made = await page.getByText(`ADDED TO "${LETTER}".`).waitFor({ timeout: 10000 }).then(() => true, () => false);
    await page.keyboard.press('Escape');
    await sleep(300);
  } catch (error) {
    console.log(`      make: ${error.message.split('\n')[0]}`);
  }
  ok('1 on a post, [ + LETTER ] and [ + NEW LETTER ] make a letter with the post in it', made, `at ${threadPath}`);

  /* 2. A link to it opens its phone screen, no page load. */
  let reached = false;
  let drawn = false;
  let detail = '';
  try {
    await mark(page);
    await page.evaluate(() => {
      const holder = document.querySelector('[data-phone-links]');
      const link = document.createElement('a');
      link.href = '/forum?letter=mock-1';
      link.textContent = 'THE LETTER';
      link.id = 'drive-letter-link';
      holder.prepend(link);
    });
    await page.locator('#drive-letter-link').click();
    reached = await page.waitForURL((url) => url.pathname === '/m/letters/mock-1', { timeout: 20000 }).then(() => true, () => false);
    reached = reached && (await marked(page));
    await page.locator('.phone-letter h2').waitFor({ timeout: 20000 });
    const name = ((await page.locator('.phone-letter h2').textContent()) ?? '').trim();
    const keys = await Promise.all([page.getByRole('button', { name: 'Letter settings' }).isVisible(), page.getByRole('button', { name: '[ SEND TO ]' }).isVisible(), page.getByRole('button', { name: /^Private: / }).isVisible(), page.getByRole('button', { name: '[ SHUFFLE ]' }).isVisible()]);
    const fit = await canvasFits(page);
    drawn = name === LETTER && keys.every(Boolean) && fit.cards === 1;
    detail = `name="${name}" keys=${JSON.stringify(keys)} cards=${fit.cards}`;
    await page.screenshot({ path: join(SHOTS, 'letter-390.png') });
  } catch (error) {
    console.log(`      open: ${error.message.split('\n')[0]}`);
  }
  ok('2 a link to the letter opens /m/letters/<id> without loading a page: name, owner keys, the card', reached && drawn, `reached=${reached} at ${pathOf(page)} ${detail}`);

  /* 3. A pasted link lands as a second card; the canvas fits at 390 and 360. */
  let pasted = false;
  let fit390 = { fits: false, why: '(not reached)' };
  let fit360 = { fits: false, why: '(not reached)' };
  try {
    await page.getByPlaceholder('PASTE A LINK').fill('https://example.com/harbour-chart');
    await page.getByPlaceholder('ITS TITLE (OPTIONAL)').fill('THE HARBOUR CHART');
    await page.getByPlaceholder('ITS TITLE (OPTIONAL)').press('Enter');
    for (let i = 0; i < 20 && !pasted; i += 1) {
      await sleep(500);
      pasted = (await canvasFits(page)).cards === 2;
    }
    fit390 = await canvasFits(page);
    await page.setViewportSize({ width: 360, height: 800 });
    fit360 = await canvasFits(page);
    await page.screenshot({ path: join(SHOTS, 'letter-360.png') });
    await page.setViewportSize({ width: 390, height: 800 });
  } catch (error) {
    console.log(`      paste: ${error.message.split('\n')[0]}`);
  }
  ok('3 a pasted link lands as a second card; the canvas inside the screen at 390 and 360, every card 60% or more on it', pasted && fit390.fits && fit360.fits, `pasted=${pasted} 390: ${fit390.why} | 360: ${fit360.why}`);

  /* 4. A card's pop-up. */
  let card = null;
  let cardGone = false;
  try {
    await page.locator('.phone-letter li > button').first().click({ timeout: 10000 });
    await sleep(500);
    card = await popup(page);
    await page.screenshot({ path: join(SHOTS, 'card-390.png') });
    await page.keyboard.press('Escape');
    await sleep(300);
    cardGone = (await popup(page)) === null;
  } catch (error) {
    console.log(`      card: ${error.message.split('\n')[0]}`);
  }
  ok('4 a tap on a card opens its pop-up wholly on the screen; ESC puts it away', card !== null && card.onScreen && cardGone, `popup=${JSON.stringify(card)} gone=${cardGone}`);

  /* 5. SEND TO. */
  let send390 = null;
  let send360 = null;
  let sendGone = false;
  try {
    await page.getByRole('button', { name: '[ SEND TO ]' }).click({ timeout: 10000 });
    await page.getByLabel('Find a person').waitFor({ timeout: 10000 });
    await sleep(500);
    send390 = await popup(page);
    await page.screenshot({ path: join(SHOTS, 'send-390.png') });
    await page.setViewportSize({ width: 360, height: 800 });
    send360 = await popup(page);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.keyboard.press('Escape');
    await sleep(300);
    sendGone = (await popup(page)) === null;
  } catch (error) {
    console.log(`      send: ${error.message.split('\n')[0]}`);
  }
  const sendOk = (box) => box !== null && box.title === 'SEND TO' && box.onScreen && box.words.includes('OTHER ACCOUNT');
  ok('5 SEND TO opens its box wholly on the screen at 390 and 360, OTHER ACCOUNT to tick; ESC puts it away', sendOk(send390) && sendOk(send360) && sendGone, `390=${JSON.stringify(send390)} 360=${send360 && send360.onScreen} gone=${sendGone}`);

  /* 7's numbers, on the letter's screen. */
  const wide390 = await noSideways(page);
  await page.setViewportSize({ width: 360, height: 800 });
  const wide360 = await noSideways(page);
  const short = await shortKeys(page, '.phone-body');
  await page.setViewportSize({ width: 390, height: 800 });
  const windowsHere = await desktopWindow(page);

  /* 6. BACK, and a letter this browser cannot see. */
  let back = false;
  let missing = false;
  try {
    await page.locator('.phone-back-key').click({ timeout: 10000 });
    back = await page.waitForURL((url) => url.pathname === threadPath, { timeout: 15000 }).then(() => true, () => false);
    await page.goto(`${BASE}/m/letters/not-a-letter`, { waitUntil: 'domcontentloaded' });
    missing = await page.locator('.phone-letter').getByText('THIS LETTER IS PRIVATE, OR IT HAS BEEN DELETED.').waitFor({ timeout: 20000 }).then(() => true, () => false);
  } catch (error) {
    console.log(`      back: ${error.message.split('\n')[0]}`);
  }
  ok('6 BACK returns to the post; a letter this browser cannot see says so on its screen', back && missing, `back=${back} missing-said=${missing} at ${pathOf(page)}`);

  ok(
    '7 no sideways scroll (390/360), keys 44 px on the letter screen, no desktop window on /m, no page errors',
    wide390 && wide360 && short.length === 0 && windowsHere.length === 0 && errors.length === 0,
    `wide ${wide390}/${wide360} short=${JSON.stringify(short)} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`,
  );
  await phone.close();
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-letters: no dev server at ${BASE}`);
    process.exit(2);
  }
  let alsoFailed = [];
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      await phoneSteps(browser);
    } finally {
      await browser.close();
    }
    for (const script of ALSO) {
      console.log(`\n--- ${script} --base ${BASE} --mock`);
      const run = spawnSync(process.execPath, [script, '--base', BASE, '--mock'], { stdio: 'inherit' });
      if (run.status !== 0) alsoFailed.push(`${script} (exit ${run.status})`);
    }
  } finally {
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-letters: ${results.length - failed}/${results.length} passed${ALSO.length > 0 ? `; desktop drives: ${alsoFailed.length === 0 ? 'all green' : `FAILED ${alsoFailed.join(', ')}`}` : ''}`);
  process.exit(failed > 0 || alsoFailed.length > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
