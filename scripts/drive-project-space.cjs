/*
 * Members' projects (SPEC-new-projects.md), in a real browser on mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-project-space.cjs            (add --built for the built site)
 * It needs the switch, which `run-mock-drive.cjs` reads off this line: NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock'
 *
 *   1. a visitor gets DEBASER and no NEW PROJECT key;
 *   2. account A makes a private project (name, line, colour), adds a note and a link; a script address is refused;
 *   3. A turns LINKS off and on again in SETTINGS: hidden, then there again with its link;
 *   4. account B, and a visitor, get nothing of it; as MEMBERS B reads it and can't write, a visitor still gets nothing; as
 *      EVERYONE a visitor reads it;
 *   5. A deletes it: the key asks, naming what goes;
 *   6. DEBASER's own page is as it was, and at 390 wide neither page scrolls sideways.
 *
 * Pictures of what it saw go to Temp/shots/project-space-*.png.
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
const row = (page) => page.locator('[data-member-projects] li').filter({ hasText: 'GLASS COMIC' });

/** Whoever is signed in from the next page load on: 'drive-a', 'drive-b', or null for a visitor. */
async function become(page, id) {
  await page.evaluate(
    ([people, sessionUserId]) => localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: people, sessionUserId, bannedIds: [] })),
    [PEOPLE, id],
  );
}

async function at(page, path) {
  await goto(page, `${BASE}${path}`, { settle: 1200, timeout: 120000 });
  // A first-look or notice window another part of the site opens would sit over the keys.
  for (let tries = 0; tries < 3 && (await page.locator('div.fixed.inset-0.z-popout').count()) > 0; tries += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
}

const shot = (page, name) => page.screenshot({ path: `${SHOTS}/project-space-${name}.png` });

async function settings(page, change) {
  await key(page, '[ SETTINGS ]').click();
  const window = page.getByRole('dialog', { name: 'PROJECT SETTINGS' });
  await window.waitFor();
  await change(window);
  await window.getByRole('button', { name: '[ SAVE ]' }).click();
  await window.waitFor({ state: 'detached' });
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  for (const warm of ['/projects', '/projects/glass-comic', '/projects/glass-comic/notes']) await fetch(`${BASE}${warm}`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text()).catch(() => {});
  const session = await open({ size: [1366, 900], reducedMotion: true });
  const { page } = session;
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));

  try {
    // 1. A visitor.
    await at(page, '/projects');
    await page.locator('a[href="/projects/debaser"]').first().waitFor({ timeout: 120000 });
    await page.waitForTimeout(1500);
    assert.equal(await key(page, /NEW PROJECT/).count(), 0, 'a visitor is not offered NEW PROJECT');
    pass('a visitor gets DEBASER and no NEW PROJECT key');

    // 2. A makes a project.
    await become(page, 'drive-a');
    await at(page, '/projects');
    await key(page, /NEW PROJECT/).click({ timeout: 60000 });
    const form = page.getByRole('dialog', { name: 'NEW PROJECT' });
    await form.locator('#project-name').fill('Glass Comic');
    await form.locator('#project-line').fill('A comic about a city of glass.');
    await form.getByRole('button', { name: /ROYAL BLUE/ }).click();
    assert.equal(await form.getByRole('button', { name: '[ PRIVATE ]' }).getAttribute('aria-pressed'), 'true', 'a new project starts PRIVATE');
    await shot(page, 'form');
    await form.getByRole('button', { name: '[ CREATE ]' }).click();
    await page.waitForURL(`${BASE}/projects/glass-comic`, { timeout: 120000 });
    await page.locator('[data-project-name]').waitFor({ timeout: 60000 });
    assert.equal(await page.locator('[data-project-name]').innerText(), 'Glass Comic');
    const tiles = page.locator('[data-project-shelves] a');
    assert.equal(await tiles.count(), 2, 'NOTES and LINKS');
    assert.match(await tiles.first().innerText(), /NOTES[\s\S]*0 NOTES/);
    await shot(page, 'page-empty');
    pass('A made a private project at /projects/glass-comic, with NOTES and LINKS');

    await tiles.first().click();
    await page.waitForURL(/glass-comic\/notes$/, { timeout: 120000 });
    await key(page, '[ + ADD A NOTE ]').click({ timeout: 60000 });
    await page.locator('[data-note-form] input').fill('CHAPTER ONE');
    await page.locator('[data-note-form] textarea').fill('The glass corridor opens.\nSecond line.');
    await key(page, '[ ADD NOTE ]').click();
    const note = page.locator('[data-note]');
    await note.filter({ hasText: 'CHAPTER ONE' }).locator('summary').click({ timeout: 30000 });
    await note.getByText('The glass corridor opens.').waitFor();
    await shot(page, 'notes');
    pass('A added a note, and it opens to its writing');

    await at(page, '/projects/glass-comic/links');
    await key(page, '[ + ADD A LINK ]').click({ timeout: 60000 });
    const linkForm = page.locator('[data-link-form]');
    await linkForm.locator('input').first().fill('javascript:alert(1)');
    await key(page, '[ ADD LINK ]').click();
    await linkForm.getByRole('alert').getByText('THAT IS NOT A WEB ADDRESS.').waitFor();
    await linkForm.locator('input').first().fill('example.com/reference');
    await key(page, '[ ADD LINK ]').click();
    const link = page.locator('[data-link] a');
    await link.waitFor({ timeout: 30000 });
    assert.equal(await link.getAttribute('href'), 'https://example.com/reference');
    assert.equal(await link.innerText(), 'example.com', 'a link with no name takes its site');
    await shot(page, 'links');
    pass('A added a link; a script address was refused');

    // 3. A shelf off and on.
    await settings(page, async (window) => window.getByRole('button', { name: /✓ LINKS/ }).click());
    await page.getByText('THIS SHELF IS OFF', { exact: false }).waitFor({ timeout: 30000 });
    assert.equal(await key(page, '[ + ADD A LINK ]').count(), 0, 'an off shelf takes nothing new');
    await at(page, '/projects/glass-comic');
    await page.locator('[data-project-shelves] a').first().waitFor({ timeout: 60000 });
    assert.equal(await page.locator('[data-project-shelves] a').count(), 1, 'only NOTES is listed');
    await settings(page, async (window) => window.getByRole('button', { name: /\[ LINKS \]/ }).click());
    await page.locator('[data-project-shelves] a').nth(1).waitFor({ timeout: 30000 });
    assert.match(await page.locator('[data-project-shelves] a').nth(1).innerText(), /LINKS[\s\S]*1 LINK/);
    await shot(page, 'page');
    pass('LINKS turned off was hidden; turned on again it still holds its link');

    // 4. Who else sees it.
    const sees = async (who, label) => {
      await become(page, who);
      await at(page, '/projects/glass-comic/notes');
      await page.locator('[data-project-missing], [data-note], [data-project-name]').first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(800);
      const missing = (await page.locator('[data-project-missing]').count()) > 0;
      const writes = (await key(page, '[ + ADD A NOTE ]').count()) > 0;
      const notes = await page.locator('[data-note]').count();
      await at(page, '/projects');
      await page.waitForTimeout(1200);
      const listed = (await row(page).count()) > 0;
      console.log(`  --   ${label}: ${missing ? 'no page' : `reads ${notes} note`}, listed ${listed ? 'yes' : 'no'}, writes ${writes ? 'yes' : 'no'}`);
      return { missing, listed, writes, notes };
    };
    const nothing = { missing: true, listed: false, writes: false, notes: 0 };
    const reads = { missing: false, listed: true, writes: false, notes: 1 };
    assert.deepEqual(await sees('drive-b', 'PRIVATE, account B'), nothing);
    assert.deepEqual(await sees(null, 'PRIVATE, a visitor'), nothing);
    const show = async (visibility) => {
      await become(page, 'drive-a');
      await at(page, '/projects/glass-comic');
      await key(page, '[ SETTINGS ]').waitFor({ timeout: 60000 });
      await settings(page, async (window) => window.getByRole('button', { name: `[ ${visibility} ]` }).click());
    };
    await show('MEMBERS');
    assert.deepEqual(await sees('drive-b', 'MEMBERS, account B'), reads);
    assert.deepEqual(await sees(null, 'MEMBERS, a visitor'), nothing);
    await show('EVERYONE');
    assert.deepEqual(await sees(null, 'EVERYONE, a visitor'), reads);
    await become(page, 'drive-b');
    await at(page, '/projects/glass-comic');
    await page.locator('[data-project-name]').waitFor({ timeout: 60000 });
    assert.equal(await key(page, '[ SETTINGS ]').count(), 0, 'B has no SETTINGS key');
    pass('PRIVATE: nothing for B or a visitor; MEMBERS: B reads, the visitor not; EVERYONE: both read, neither writes');

    // 5. Delete.
    await become(page, 'drive-a');
    await at(page, '/projects');
    assert.equal(await row(page).count(), 1);
    await shot(page, 'index');

    // 6. 390 wide, then DEBASER as it was.
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/projects', '/projects/glass-comic', '/projects/glass-comic/links']) {
      await at(page, path);
      await page.locator(path === '/projects' ? '[data-member-projects]' : '[data-project-name]').waitFor({ timeout: 60000 });
      const over = await page.evaluate(() => {
        const pane = document.querySelector('[data-scroll-pane="page"]') ?? document.documentElement;
        return pane.scrollWidth - pane.clientWidth;
      });
      assert.ok(over <= 0, `${path} scrolls sideways at 390 wide by ${over}px`);
      await shot(page, `390${path.replace(/\//g, '-')}`);
    }
    pass('at 390 wide nothing scrolls sideways');
    await page.setViewportSize({ width: 1366, height: 900 });

    await at(page, '/projects/glass-comic');
    await key(page, '[ SETTINGS ]').click({ timeout: 60000 });
    const last = page.getByRole('dialog', { name: 'PROJECT SETTINGS' });
    await last.getByRole('button', { name: '[ DELETE PROJECT ]' }).click();
    await last.getByRole('button', { name: '[ DELETE THE PROJECT AND 1 NOTE, 1 LINK? ]' }).click();
    await page.waitForURL(`${BASE}/projects`, { timeout: 60000 });
    await page.waitForTimeout(1500);
    assert.equal(await row(page).count(), 0, 'gone from the list');
    pass('DELETE asked, named what goes, and removed it');

    await at(page, '/projects/debaser');
    for (const shelf of ['CONCEPTS', 'LORE', 'MUSIC', 'NOTES', 'LINKS']) await page.locator('a').filter({ hasText: `[ ${shelf} ]` }).first().waitFor({ timeout: 60000 });
    pass("DEBASER's own page still has its five shelves");

    assert.deepEqual(errors, [], 'no page errors');
    console.log('ok drive-project-space');
  } finally {
    await shot(page, 'end').catch(() => {});
    await close(session).catch(() => {});
  }
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
