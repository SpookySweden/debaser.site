/*
 * A project's LORE and DOCS (SPEC-new-projects.md), in a real browser on mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-project-docs.cjs            (add --built for the built site)
 * It needs both switches, which `run-mock-drive.cjs` reads off these lines:
 *   NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock'
 *   NEXT_PUBLIC_PROJECT_DOCS = 'on'
 *
 *   1. account A makes a private project, starts a LORE page and writes in it: no SHARE key, no board thread, not in
 *      DOCS or LORE, and account B gets nothing;
 *   2. as EVERYONE, B and a visitor read it and can't write, the visitor seeing no name;
 *   3. A adds B as an editor for DOCS: B starts a document there and no page on LORE;
 *   4. A deletes the project: the page is back in A's MY DOCS, ONLY YOU.
 *
 * Pictures of what it saw go to Temp/shots/project-docs-*.png.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = 'Temp/shots';
const pass = (what) => console.log(`  ok   ${what}`);

const person = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: '2026-01-01T00:00:00.000Z', salt: '', secretHash: '' });
const PEOPLE = [person('drive-a', 'DRIVE A'), person('drive-b', 'DRIVE B')];

const key = (page, name) => page.getByRole('button', { name });

async function become(page, id) {
  await page.evaluate(([people, sessionUserId]) => localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: people, sessionUserId, bannedIds: [] })), [PEOPLE, id]);
}

async function closePrivacy(page, wait = 0) {
  const shut = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if (wait > 0) await shut.first().waitFor({ timeout: wait }).catch(() => {});
  if ((await shut.count()) > 0) await shut.first().click().catch(() => {});
}

async function at(page, path) {
  await goto(page, path.startsWith('http') ? path : `${BASE}${path}`, { settle: 1200, timeout: 120000 });
  for (let tries = 0; tries < 3 && (await page.locator('div.fixed.inset-0.z-popout').count()) > 0; tries += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  await closePrivacy(page);
}

const shot = (page, name) => page.screenshot({ path: `${SHOTS}/project-docs-${name}.png` });
const editor = (page) => page.locator('.ProseMirror').first();
const listed = (page) => page.locator('[data-project-doc]');
async function visibility(page, level) {
  await at(page, '/projects/glass-lore');
  await key(page, '[ SETTINGS ]').click({ timeout: 60000 });
  const window = page.getByRole('dialog', { name: 'PROJECT SETTINGS' });
  await window.getByRole('button', { name: `[ ${level} ]` }).click();
  await window.getByRole('button', { name: '[ SAVE ]' }).click();
  await window.waitFor({ state: 'detached' });
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  for (const warm of ['/projects', '/projects/glass-lore', '/projects/glass-lore/lore', '/docs', '/docs/doc-warm', '/lore']) await fetch(`${BASE}${warm}`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text()).catch(() => {});
  const session = await open({ size: [1366, 900], reducedMotion: true });
  const { page } = session;
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));

  try {
    // 1. A.
    await at(page, '/projects');
    await become(page, 'drive-a');
    await at(page, '/projects');
    await closePrivacy(page, 8000);
    await key(page, /NEW PROJECT/).click({ timeout: 60000 });
    const form = page.getByRole('dialog', { name: 'NEW PROJECT' });
    await form.locator('#project-name').fill('Glass Lore');
    await form.getByRole('button', { name: '[ CREATE ]' }).click();
    await page.waitForURL(`${BASE}/projects/glass-lore`, { timeout: 120000 });
    await page.locator('[data-project-shelves] a').filter({ hasText: 'LORE' }).click({ timeout: 60000 });
    await page.waitForURL(`${BASE}/projects/glass-lore/lore`, { timeout: 120000 });
    await key(page, '[ + NEW PAGE ]').click({ timeout: 60000 });
    await page.locator('[data-doc-form] input').first().fill('The Corridor');
    await page.locator('[data-doc-form]').getByRole('button', { name: '[ CREATE ]' }).click();
    await page.waitForURL(/\/docs\//, { timeout: 120000 });
    const address = page.url();
    await editor(page).waitFor({ timeout: 60000 });
    await page.getByRole('link', { name: '[ < Glass Lore LORE ]' }).waitFor({ timeout: 30000 });
    await page.getByText('WHO CAN OPEN IT: WHOEVER CAN SEE THE PROJECT').waitFor();
    assert.equal(await key(page, '[ SHARE ]').count(), 0, 'no SHARE key');
    assert.equal(await page.getByRole('button', { name: /BOARD THREAD/ }).count(), 0, 'no board thread');
    assert.equal(await key(page, '[ DELETE THIS DOCUMENT ]').count(), 1);
    await editor(page).click();
    await page.keyboard.type('Glass on one side.');
    await page.waitForTimeout(5000);
    await shot(page, 'page');
    pass('A started a LORE page on a private project and wrote in it: no SHARE key, no board thread');

    await at(page, '/projects/glass-lore/lore');
    await listed(page).filter({ hasText: 'THE CORRIDOR' }).waitFor({ timeout: 60000 });
    await shot(page, 'shelf');
    for (const elsewhere of ['/docs', '/lore']) {
      await at(page, elsewhere);
      await page.waitForTimeout(2500);
      assert.equal(await page.getByText('THE CORRIDOR', { exact: true }).filter({ visible: true }).count(), 0, `not listed on ${elsewhere}`);
    }
    await become(page, 'drive-b');
    await at(page, address);
    await page.getByText(/NO DOCUMENT HERE/).waitFor({ timeout: 60000 });
    pass('it is on the project\'s shelf and in neither DOCS nor LORE; B gets nothing');

    // 2. EVERYONE.
    await become(page, 'drive-a');
    await visibility(page, 'EVERYONE');
    for (const reader of ['drive-b', null]) {
      await become(page, reader);
      await at(page, address);
      await editor(page).getByText('Glass on one side.').waitFor({ timeout: 60000 });
      assert.equal(await editor(page).getAttribute('contenteditable'), 'false', `${reader ?? 'a visitor'} can't write`);
      assert.equal(await key(page, '[ DELETE THIS DOCUMENT ]').count(), 0, 'nor delete');
      await at(page, '/projects/glass-lore/lore');
      await listed(page).filter({ hasText: 'THE CORRIDOR' }).waitFor({ timeout: 60000 });
      assert.equal(await key(page, '[ + NEW PAGE ]').count(), 0, 'nor start one');
      assert.match(await listed(page).first().innerText(), reader === null ? /BY ANONYMOUS/ : /BY DRIVE A/);
    }
    pass('as EVERYONE, B and a visitor read it and write nothing; the visitor sees no name');

    // 3. B as an editor for DOCS.
    await become(page, 'drive-a');
    await at(page, '/projects/glass-lore/people');
    await key(page, '[ + ADD SOMEONE ]').click({ timeout: 60000 });
    const who = page.locator('[data-person-form]');
    await who.locator('select option', { hasText: 'DRIVE B' }).waitFor({ state: 'attached', timeout: 30000 });
    await who.locator('select').selectOption({ label: 'DRIVE B' });
    for (const off of ['CONCEPTS', 'MUSIC', 'NOTES', 'LINKS', 'BOARD', 'TIMELINE', 'GALLERY', 'LORE']) await who.getByRole('button', { name: `[ ✓ ${off} ]` }).click();
    await who.getByRole('button', { name: '[ ADD ]' }).click();
    await page.locator('[data-person]').filter({ hasText: 'DRIVE B' }).waitFor({ timeout: 30000 });
    await become(page, 'drive-b');
    await at(page, '/projects/glass-lore/lore');
    await listed(page).first().waitFor({ timeout: 60000 });
    assert.equal(await key(page, '[ + NEW PAGE ]').count(), 0, 'not ticked for LORE');
    await at(page, '/projects/glass-lore/docs');
    await key(page, '[ + NEW DOCUMENT ]').click({ timeout: 60000 });
    await page.locator('[data-doc-form] input').first().fill('B Script');
    await page.locator('[data-doc-form]').getByRole('button', { name: '[ CREATE ]' }).click();
    await page.waitForURL(/\/docs\//, { timeout: 120000 });
    await editor(page).waitFor({ timeout: 60000 });
    assert.equal(await editor(page).getAttribute('contenteditable'), 'true');
    pass('B, an editor for DOCS, started a document there and no page on LORE');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/projects/glass-lore', '/projects/glass-lore/lore', '/projects/glass-lore/docs']) {
      await at(page, path);
      await page.locator('[data-project-name]').waitFor({ timeout: 60000 });
      const over = await page.evaluate(() => {
        const pane = document.querySelector('[data-scroll-pane="page"]') ?? document.documentElement;
        return pane.scrollWidth - pane.clientWidth;
      });
      assert.ok(over <= 0, `${path} scrolls sideways at 390 wide by ${over}px`);
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    pass('at 390 wide nothing scrolls sideways');

    // 4. The project goes.
    await become(page, 'drive-a');
    await at(page, '/projects/glass-lore');
    await key(page, '[ SETTINGS ]').click({ timeout: 60000 });
    const settings = page.getByRole('dialog', { name: 'PROJECT SETTINGS' });
    await settings.getByRole('button', { name: '[ DELETE PROJECT ]' }).click();
    await settings.getByRole('button', { name: /ITS DOCUMENTS GO BACK TO THEIR WRITERS/ }).click();
    await page.waitForURL(`${BASE}/projects`, { timeout: 60000 });
    await at(page, address);
    await editor(page).getByText('Glass on one side.').waitFor({ timeout: 60000 });
    await page.getByText('WHO CAN OPEN IT: ONLY YOU').waitFor();
    await page.getByRole('link', { name: '[ < ALL DOCUMENTS ]' }).waitFor();
    await at(page, '/docs');
    await page.getByText('THE CORRIDOR', { exact: true }).first().waitFor({ timeout: 60000 });
    await shot(page, 'home');
    pass('the project deleted, the page is back in A\'s MY DOCS as ONLY YOU');

    assert.deepEqual(errors, [], 'no page errors');
    console.log('ok drive-project-docs');
  } finally {
    await shot(page, 'end').catch(() => {});
    await close(session).catch(() => {});
  }
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
