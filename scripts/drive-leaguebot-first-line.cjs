/*
 * LEAGUEBOT's first line from the patch brain, in a real browser on a mock server:
 *   node Temp/run-mock-drive.cjs scripts/drive-leaguebot-first-line.cjs --built
 * On LIVE: the two lines stand straight under the headline, OP.GG's word has left the headline and stays in YOUR LANE,
 * nothing is under 13px, a player not in a game gets no line, and at 390 wide nothing scrolls sideways.
 * Pictures go to Temp/shots/first-line-*.png.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = join('Temp', 'shots');
mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  const open = async (who) => {
    await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent(who)}&server=EUW`, { waitUntil: 'domcontentloaded' });
    await page.locator('#lb-tab-live').waitFor({ timeout: 120000 });
    await page.locator('#lb-tab-live').click();
  };

  await open('MOCK PLAYER#EUW');
  await page.locator('[data-first-line]').waitFor({ timeout: 60000 });
  await page.waitForTimeout(800);
  const headline = (await page.locator('[data-headline="live"]').innerText()).trim();
  const lines = await page.locator('[data-first-line] p').allInnerTexts();
  console.log(`  headline: ${headline}\n  line 1:   ${lines[0]}\n  line 2:   ${lines[1]}`);
  check(lines.length === 2 && / into .+ wins 53\.2%, give or take 1\.1 \(fairly sure\)\.$/.test(lines[0]), 'the first line says the matchup, the per cent and how sure');
  check(/^1,234 MEETINGS IN 3 PATCHES · .+ STRENGTHENED IN 26\.23 · .+ WEAKENED IN 26\.24 · U\.GG, COUNTED TO 1 JAN$/.test(lines[1] ?? ''), 'the second says the meetings, the changes and the day');
  check(/^You on .+, against .+\.$/.test(headline) && !headline.includes('OP.GG'), "OP.GG's word has left the headline");
  check(await page.locator('[data-headline="live"] + [data-first-line]').count() === 1, 'the lines stand straight under the headline');
  const sizes = await page.locator('[data-first-line] p').evaluateAll((list) => list.map((p) => parseFloat(getComputedStyle(p).fontSize)));
  check(sizes.every((s) => s >= 13), `nothing under 13px (${sizes.join(', ')})`);
  check(/LANE FAVOURS/.test(await page.locator('[data-leaguebot-live="playing"]').innerText()), 'LANE FAVOURS is still in YOUR LANE');
  check((await page.locator('[data-leaguebot-notice]').innerText()).includes('AramHex'), 'the credit is in the small print');
  await page.screenshot({ path: join(SHOTS, 'first-line-1366.png') });

  await page.setViewportSize({ width: 390, height: 800 });
  await page.waitForTimeout(500);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const over = await page.locator('[data-first-line]').evaluate((el) => el.scrollWidth - el.clientWidth);
  check(over <= 0, `at 390 the lines wrap inside their box (${over}px over)`);
  console.log(`  (the page is ${wide}px wider than 390: phones get the desktop zoomed out, viewport 1280)`);
  await page.locator('[data-first-line]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'first-line-390.png') });
  await page.setViewportSize({ width: 1366, height: 768 });

  await open('idle player#EUW');
  await page.locator('[data-leaguebot-live="waiting"]').waitFor({ timeout: 60000 });
  await page.waitForTimeout(800);
  check((await page.locator('[data-first-line]').count()) === 0, 'not in a game: no line');
  check(errors.length === 0, `no errors in the console${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);

  await browser.close();
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
