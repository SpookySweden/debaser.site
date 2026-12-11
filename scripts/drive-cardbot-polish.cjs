/*
 * CARDBOT polish, push 6 (SPEC-cardbot.md row 6), in a real browser against a local dev server cut off from the live site
 * (every data switch on mock, mock sign-in, the Supabase address and key empty).
 *
 *   node scripts/drive-cardbot-polish.cjs [--pictures <dir>]
 *
 * By the keyboard: End and Home walk the tabs; a pasted deck is still there after another tab; the deck's cards are one
 * Tab stop, and the arrows, Home and End move between them with the whole card following; RENAME puts the typing in its
 * box and CANCEL gives the key back; HISTORY's opened match shows under its own row. No 2px box round a title or a row in
 * any tab. At 390 wide no tab scrolls sideways. No console errors.
 * Pictures: each tab at 1366, each tab at 390.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { open, goto, capture, close, sleep } = require('./browser.cjs');
const { HUNTER } = require('./drive-cardbot-match.cjs');
const { seed, seeding, tabUntil } = require('./drive-cardbot-stats.cjs');

const PORT = 3218;
// localhost, not 127.0.0.1: `next dev` keeps its page scripts from other origins, and the page never comes alive.
const ORIGIN = `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const PICTURES = args.includes('--pictures') ? args[args.indexOf('--pictures') + 1] : null;

async function up() {
  try {
    return (await fetch(`${ORIGIN}/cardbot`, { signal: AbortSignal.timeout(5000) })).status < 500;
  } catch {
    return false;
  }
}

const focusedOn = (page) => page.evaluate(() => document.activeElement?.getAttribute('data-cardbot-tab') ?? document.activeElement?.id ?? '');
/** Which row of the deck's list has the keyboard (-1: none), and how many of its rows Tab stops at. */
const inList = (page) =>
  page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-cardbot-list] > li')];
    return { at: rows.indexOf(document.activeElement), rows: rows.length, stops: rows.filter((r) => r.tabIndex === 0).length };
  });
/** Anything inside CARDBOT that isn't a key or a box to type in, but has a border on all four sides. */
const boxed = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-cardbot-tab]').closest('[data-cardbot]') ?? document.querySelector('main') ?? document.body;
    return [...root.querySelectorAll('p, li, h1, h2, h3, tr, td, ul, ol, div')]
      .filter((n) => n.offsetParent !== null && n.closest('[role="tabpanel"]') !== null)
      .filter((n) => ['Top', 'Right', 'Bottom', 'Left'].every((side) => parseFloat(getComputedStyle(n)[`border${side}Width`]) > 0))
      .map((n) => `${n.tagName} ${n.className}`);
  });

async function drive({ page, log }) {
  const shoot = async (name) => {
    if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, name) });
  };
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="decks"]', timeout: 240000 });
  await goto(page, `${ORIGIN}/cardbot`, { settle: 3000, waitFor: '[data-cardbot-tab="decks"]', timeout: 120000 });
  await tabUntil(page, 'stats', '[data-cardbot-stats="list"]');
  await shoot('4-stats.png');

  // The tabs by the keyboard.
  await page.locator('[data-cardbot-tab="stats"]').focus();
  await page.keyboard.press('Home');
  await sleep(300);
  assert.equal(await focusedOn(page), 'decks', 'Home goes to the first tab');
  await page.keyboard.press('End');
  await sleep(300);
  assert.equal(await focusedOn(page), 'stats', 'End goes to the last');
  await page.keyboard.press('ArrowRight');
  await sleep(300);
  assert.equal(await focusedOn(page), 'decks', 'and round again');
  console.log('ok   Home, End and the arrows walk the tabs');

  await page.locator('#cb-paste').fill(HUNTER);
  await page.waitForSelector('[data-cardbot-list] > li', { timeout: 60000 });
  await page.locator('[data-cardbot-tab="live"]').click();
  await sleep(500);
  await shoot('2-live.png');
  await page.locator('[data-cardbot-tab="decks"]').click();
  await sleep(500);
  assert.equal(await page.locator('#cb-paste').inputValue(), HUNTER, 'the pasted deck is still there');
  console.log('ok   a pasted deck outlives a look at another tab');

  // The deck's cards.
  let list = await inList(page);
  assert.ok(list.rows > 5, `${list.rows} cards`);
  assert.equal(list.stops, 1, 'one Tab stop for the whole list');
  await page.locator('[data-cardbot-list] > li').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  list = await inList(page);
  assert.deepEqual([list.at, list.stops], [2, 1]);
  assert.equal(await page.locator('[data-cardbot-whole]').count(), 1, 'the whole card shows for the card the keyboard is on');
  await page.waitForFunction(() => document.querySelector('[data-cardbot-whole] img')?.complete, null, { timeout: 30000 });
  await shoot('1-decks.png');
  await page.keyboard.press('End');
  assert.equal((await inList(page)).at, list.rows - 1);
  await page.keyboard.press('ArrowDown');
  assert.equal((await inList(page)).at, list.rows - 1, 'past the last card it stays');
  await page.keyboard.press('Home');
  assert.equal((await inList(page)).at, 0);
  await page.keyboard.press('Tab');
  assert.equal((await inList(page)).at, -1, 'one Tab leaves the list');
  console.log(`ok   ${list.rows} cards, one Tab stop; the arrows, Home and End move between them`);

  const rename = page.locator('button[id^="cb-rename-key-"]').first();
  const key = await rename.getAttribute('id');
  await rename.click();
  await sleep(300);
  assert.equal(await focusedOn(page), key.replace('-key-', '-'), 'RENAME puts the typing in its box');
  await page.locator('button', { hasText: 'CANCEL' }).click();
  await sleep(300);
  assert.equal(await focusedOn(page), key, 'CANCEL gives the key back');
  console.log('ok   RENAME and CANCEL keep the keyboard');

  await tabUntil(page, 'history', '[data-cardbot-history="list"]');
  const second = page.locator('[data-cardbot-history-open]').nth(1);
  await second.click();
  await page.waitForSelector('[data-cardbot-history-log]', { timeout: 60000 });
  assert.equal(await second.getAttribute('aria-expanded'), 'true');
  const under = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-cardbot-history-rows] tbody tr')];
    return rows.findIndex((r) => r.querySelector('[data-cardbot-history-log]'));
  });
  assert.equal(under, 2, 'the opened match is straight under its own row');
  await sleep(500);
  await shoot('3-history.png');
  console.log('ok   an opened match shows under its own row');

  for (const tab of ['decks', 'live', 'history', 'stats']) {
    await page.locator(`[data-cardbot-tab="${tab}"]`).click();
    await sleep(700);
    assert.deepEqual(await boxed(page), [], `${tab}: something wears a box`);
  }
  console.log('ok   no stray box in any tab');

  await page.setViewportSize({ width: 390, height: 800 });
  for (const tab of ['decks', 'live', 'history', 'stats']) {
    await page.locator(`[data-cardbot-tab="${tab}"]`).click();
    await sleep(700);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 0, `${tab} at 390 wide scrolls sideways by ${wide}px`);
    await shoot(`390-${tab}.png`);
  }
  console.log('ok   no tab scrolls sideways at 390 wide');

  const errors = [...log.errors, ...log.console.filter((m) => m.type === 'error').map((m) => m.text)];
  assert.deepEqual(errors, [], 'no console errors');
  console.log('ok   no console errors');
}

(async () => {
  const switches = 'AQUARIUM BEATBOX BOOKS CARDBOT COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const server = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
  let session = null;
  try {
    for (let i = 0; i < 180 && !(await up()); i += 1) await sleep(1000);
    if (!(await up())) throw new Error(`nothing serving ${ORIGIN}`);
    session = await open({ size: [1366, 900] });
    await session.context.addInitScript(seed, seeding(false));
    await drive(session);
    console.log('drive-cardbot-polish: passed');
  } catch (error) {
    console.log(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (session !== null) await close(session);
    server.kill();
  }
})();
