/*
 * PROJECTS in VANITY's FOR YOU (SPEC-vanity.md, "Project folders"), in a real browser on the mock site:
 *   1. songs filed in a folder a project owns, played by somebody: a PROJECTS row names the project;
 *   2. pressed, it lists that folder's songs and no other, with a way to the project's own page, and BACK;
 *   3. no such folder in the archive: no PROJECTS row at all. No sideways scroll at 390 wide. Pictures for the eye.
 *   node Temp/run-mock-drive.cjs scripts/drive-project-folders.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
const ok = (value, what) => {
  assert.ok(value, what);
  console.log(`  ok  ${what}`);
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    for (const owned of [true, false]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addInitScript((folder) => {
        localStorage.setItem('debaser.tour.v2', 'skipped');
        const track = (id, title, folderPath) => ({ id, title, credit: 'SOMEBODY', kind: 'TRACK', src: `/made-up/${id}.mp3`, length: '1:00', tags: [], folderPath, shelf: 'bucket' });
        localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [track('a', 'GLASS CORRIDOR', `${folder}/GRIDLOCK`), track('b', 'LOW WATER', folder), track('c', 'ANOTHER THING', 'ELSEWHERE')] }));
        const at = new Date().toISOString();
        localStorage.setItem('debaser.audio.listens.v1', JSON.stringify(['a', 'a', 'b', 'c'].map((id) => ({ userId: 'somebody-far', src: `/made-up/${id}.mp3`, at }))));
      }, owned ? 'HEXHAM' : 'OTHER FOLDER');
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(String(error).slice(0, 200)));
      await page.goto(`${BASE}/forum?music=vanity`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      const view = page.locator('section', { has: page.locator('[aria-label="Vanity views"]') }).last();
      await view.getByRole('tab', { name: /FOR YOU/ }).click({ timeout: 120_000 });
      await view.getByText('GLASS CORRIDOR').first().waitFor({ timeout: 120_000 });
      const key = view.getByRole('button', { name: /DEBASER PROJECT/ });
      if (!owned) {
        ok((await key.count()) === 0 && !/PROJECTS/.test(await view.innerText()), 'no folder of a project\'s: no PROJECTS row');
      } else {
        ok((await key.count()) === 1 && /PROJECTS/.test(await view.innerText()) && /2 SONGS/.test(await key.innerText()), `the row: ${(await key.innerText()).replace(/\s+/g, ' ')}`);
        await key.scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(SHOTS, 'project-folders-row.png') });
        await key.click();
        const opened = page.locator('[data-vanity-project="debaser"]');
        await opened.waitFor({ timeout: 10_000 });
        const words = await opened.innerText();
        ok(/GLASS CORRIDOR/.test(words) && /LOW WATER/.test(words) && !/ANOTHER THING/.test(words), 'opened: that folder\'s songs, and no other');
        ok((await opened.getByRole('link', { name: /THE PROJECT/ }).getAttribute('href')) === '/projects/debaser', 'with a way to the project\'s own page');
        await page.screenshot({ path: path.join(SHOTS, 'project-folders-open.png') });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(500);
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390 wide');
        await page.setViewportSize({ width: 1280, height: 900 });
        await opened.getByRole('button', { name: /BACK/ }).click();
        await key.waitFor({ timeout: 10_000 });
        ok(true, 'BACK to the rows');
      }
      ok(problems.length === 0, `no page error (${problems.join(' | ')})`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
