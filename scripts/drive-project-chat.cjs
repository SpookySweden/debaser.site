/*
 * A project's CHAT (SPEC-new-projects.md), in a real browser on mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-project-chat.cjs            (add --built for the built site)
 * It needs both switches, which `run-mock-drive.cjs` reads off these lines:
 *   NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock'
 *   NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE = 'mock'
 *
 *   1. account A makes a private project, says a line in #general and makes a second channel;
 *   2. account B, not on it, gets nothing while it is private; as EVERYONE B reads and talks, replying to A, and cannot
 *      change or remove A's line; a visitor gets no chat;
 *   3. A sees the reply quoted, a NEW mark on the other channel, and a line arriving without a reload; A edits and
 *      removes; after blocking B, A sees none of B's lines;
 *   4. older lines come as A scrolls up; at 390 wide nothing scrolls sideways.
 *
 * Pictures of what it saw go to Temp/shots/project-chat-*.png.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = 'Temp/shots';
const CHAT = '/projects/glass-room/chat';
const pass = (what) => console.log(`  ok   ${what}`);

const person = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: '2026-01-01T00:00:00.000Z', salt: '', secretHash: '' });
const PEOPLE = [person('drive-a', 'DRIVE A'), person('drive-b', 'DRIVE B')];

const key = (page, name) => page.getByRole('button', { name });
const lines = (page) => page.locator('[data-line]');
const line = (page, words) => lines(page).filter({ has: page.locator('p.text-prose', { hasText: words }) });

async function become(page, id) {
  await page.evaluate(([people, sessionUserId]) => localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: people, sessionUserId, bannedIds: [] })), [PEOPLE, id]);
}

/** The PRIVACY window a newly signed-in account is shown once lies over the right of the page. */
async function closePrivacy(page, wait = 0) {
  const shut = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if (wait > 0) await shut.first().waitFor({ timeout: wait }).catch(() => {});
  if ((await shut.count()) > 0) await shut.first().click().catch(() => {});
}

async function at(page, path) {
  await goto(page, `${BASE}${path}`, { settle: 1200, timeout: 120000 });
  for (let tries = 0; tries < 3 && (await page.locator('div.fixed.inset-0.z-popout').count()) > 0; tries += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  await closePrivacy(page);
}

const shot = (page, name) => page.screenshot({ path: `${SHOTS}/project-chat-${name}.png` });
const room = (page) => page.locator('[data-chat-room]');
async function say(page, words) {
  await room(page).locator('textarea').fill(words);
  await room(page).locator('textarea').press('Enter');
  await line(page, words).first().waitFor({ timeout: 30000 });
}
async function settings(page, visibility) {
  await at(page, '/projects/glass-room');
  await key(page, '[ SETTINGS ]').click({ timeout: 60000 });
  const window = page.getByRole('dialog', { name: 'PROJECT SETTINGS' });
  await window.getByRole('button', { name: `[ ${visibility} ]` }).click();
  await window.getByRole('button', { name: '[ SAVE ]' }).click();
  await window.waitFor({ state: 'detached' });
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  for (const warm of ['/projects', '/projects/glass-room', CHAT]) await fetch(`${BASE}${warm}`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text()).catch(() => {});
  const session = await open({ size: [1366, 900], reducedMotion: true });
  const { page } = session;
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));

  try {
    // 1. A makes the room.
    await at(page, '/projects');
    await become(page, 'drive-a');
    await at(page, '/projects');
    await closePrivacy(page, 8000);
    await key(page, /NEW PROJECT/).click({ timeout: 60000 });
    const form = page.getByRole('dialog', { name: 'NEW PROJECT' });
    await form.locator('#project-name').fill('Glass Room');
    await form.getByRole('button', { name: '[ CREATE ]' }).click();
    await page.waitForURL(`${BASE}/projects/glass-room`, { timeout: 120000 });
    const tile = page.locator('[data-project-shelves] a').filter({ hasText: 'CHAT' });
    await tile.waitFor({ timeout: 60000 });
    await tile.click();
    await page.waitForURL(`${BASE}${CHAT}`, { timeout: 120000 });
    await key(page, '# general').waitFor({ timeout: 60000 });
    await page.getByText('NOTHING SAID YET.').waitFor();
    await say(page, 'HELLO FROM A');
    await key(page, '[ + CHANNEL ]').click();
    const channelForm = page.locator('[data-channel-form]');
    await channelForm.locator('input').first().fill('Lettering Desk');
    await channelForm.getByRole('button', { name: '[ ADD CHANNEL ]' }).click();
    await key(page, '# lettering-desk').waitFor({ timeout: 30000 });
    assert.equal(await key(page, '# lettering-desk').getAttribute('aria-pressed'), 'true', 'the new channel opens');
    pass('A said a line in #general and made #lettering-desk');

    // 2. B, not on it.
    await become(page, 'drive-b');
    await at(page, CHAT);
    await page.locator('[data-project-missing]').waitFor({ timeout: 60000 });
    pass('while it is private, B gets nothing');
    await become(page, 'drive-a');
    await settings(page, 'EVERYONE');
    await become(page, 'drive-b');
    await at(page, CHAT);
    await closePrivacy(page, 8000);
    const fromA = line(page, 'HELLO FROM A');
    await fromA.waitFor({ timeout: 60000 });
    assert.equal(await fromA.getByRole('button', { name: '[ EDIT ]' }).count(), 0, 'B cannot change A\'s line');
    assert.equal(await fromA.getByRole('button', { name: '[ REMOVE ]' }).count(), 0, 'nor remove it');
    assert.equal(await key(page, '[ + CHANNEL ]').count(), 0, 'and makes no channel');
    await fromA.getByRole('button', { name: /^REPLY TO DRIVE A/ }).click();
    await page.locator('[data-answering]').waitFor();
    await say(page, 'HELLO BACK FROM B');
    await key(page, '# lettering-desk').click();
    await say(page, 'LETTERS FROM B');
    await shot(page, 'b');
    pass('as EVERYONE, B reads, replies and talks in both channels, and can change none of A\'s');

    await become(page, null);
    await at(page, CHAT);
    await page.getByText('SIGN IN TO SEE THE CHAT.').waitFor({ timeout: 60000 });
    await at(page, '/projects/glass-room');
    await page.locator('[data-project-shelves] a').first().waitFor({ timeout: 60000 });
    assert.equal(await page.locator('[data-project-shelves] a').filter({ hasText: 'CHAT' }).count(), 0, 'no CHAT tile for a visitor');
    pass('a visitor gets no chat');

    // 3. A again.
    await become(page, 'drive-a');
    await at(page, CHAT);
    await line(page, 'HELLO BACK FROM B').waitFor({ timeout: 60000 });
    assert.match(await line(page, 'HELLO BACK FROM B').innerText(), /↳ DRIVE A: HELLO FROM A/, 'the reply quotes what it answers');
    await key(page, '# lettering-desk (1 NEW)').waitFor({ timeout: 30000 });
    pass('A sees the reply quoted and one new line in the other channel');
    // A line from elsewhere, written by another tab: it shows without a reload.
    const other = await session.context.newPage();
    await other.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
    await goto(other, `${BASE}/projects`, { settle: 500, timeout: 120000 });
    await other.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('debaser.projects.chat.mock.v1'));
      const general = store.channels.find((channel) => channel.name === 'general');
      store.lines.push({ id: 'line-elsewhere', channelId: general.id, projectId: general.projectId, authorId: 'drive-b', authorName: 'DRIVE B', body: 'ARRIVING LIVE', replyTo: null, createdAt: new Date().toISOString(), editedAt: null });
      localStorage.setItem('debaser.projects.chat.mock.v1', JSON.stringify(store));
    });
    await other.close();
    await line(page, 'ARRIVING LIVE').waitFor({ timeout: 30000 });
    pass('a line from another tab arrived by itself');
    await line(page, 'HELLO FROM A').getByRole('button', { name: '[ EDIT ]' }).click();
    await room(page).getByRole('textbox', { name: 'THE LINE' }).fill('HELLO AGAIN FROM A');
    await room(page).getByRole('button', { name: '[ SAVE ]' }).click();
    await line(page, 'HELLO AGAIN FROM A').getByText('(CHANGED)').waitFor({ timeout: 30000 });
    await line(page, 'ARRIVING LIVE').getByRole('button', { name: '[ REMOVE ]' }).click();
    await line(page, 'ARRIVING LIVE').getByRole('button', { name: '[ REMOVE IT? ]' }).click();
    await line(page, 'ARRIVING LIVE').waitFor({ state: 'detached', timeout: 30000 });
    await shot(page, 'a');
    pass('A rewrote their line and removed one of B\'s');
    await page.evaluate(() => localStorage.setItem('debaser.moderation.mock.v1', JSON.stringify({ blocks: { 'drive-a': ['drive-b'] } })));
    await at(page, CHAT);
    await line(page, 'HELLO AGAIN FROM A').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    assert.equal(await line(page, 'HELLO BACK FROM B').count(), 0, 'a blocked person says nothing to A');
    await page.evaluate(() => localStorage.removeItem('debaser.moderation.mock.v1'));
    pass('after blocking B, A sees none of B\'s lines');

    // 4. Older lines.
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('debaser.projects.chat.mock.v1'));
      const general = store.channels.find((channel) => channel.name === 'general');
      for (let n = 0; n < 120; n += 1) {
        store.lines.push({ id: `old-${n}`, channelId: general.id, projectId: general.projectId, authorId: 'drive-a', authorName: 'DRIVE A', body: `FILLER ${n}`, replyTo: null, createdAt: new Date(Date.now() + n).toISOString(), editedAt: null });
      }
      localStorage.setItem('debaser.projects.chat.mock.v1', JSON.stringify(store));
    });
    await at(page, CHAT);
    await line(page, 'FILLER 119').waitFor({ timeout: 60000 });
    assert.equal(await lines(page).count(), 50, 'fifty at a time');
    const atBottom = () => page.locator('[data-chat-lines]').evaluate((list) => list.scrollHeight - list.scrollTop - list.clientHeight < 5);
    assert.ok(await atBottom(), 'it opens at the newest');
    await page.locator('[data-chat-lines]').evaluate((list) => { list.scrollTop = 0; });
    await page.waitForFunction(() => document.querySelectorAll('[data-line]').length === 100, undefined, { timeout: 30000 });
    assert.ok(!(await atBottom()), 'and stays where the reader was');
    await page.locator('[data-chat-lines]').evaluate((list) => { list.scrollTop = 0; });
    await page.waitForFunction(() => document.querySelectorAll('[data-line]').length === 122, undefined, { timeout: 30000 });
    pass('older lines came as A scrolled up, fifty at a time');

    await page.setViewportSize({ width: 390, height: 844 });
    await at(page, CHAT);
    await room(page).waitFor({ timeout: 60000 });
    const over = await page.evaluate(() => {
      const pane = document.querySelector('[data-scroll-pane="page"]') ?? document.documentElement;
      return pane.scrollWidth - pane.clientWidth;
    });
    assert.ok(over <= 0, `the chat scrolls sideways at 390 wide by ${over}px`);
    await shot(page, '390');
    pass('at 390 wide nothing scrolls sideways');

    assert.deepEqual(errors, [], 'no page errors');
    console.log('ok drive-project-chat');
  } finally {
    await shot(page, 'end').catch(() => {});
    await close(session).catch(() => {});
  }
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
