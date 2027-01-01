/*
 * Members' projects (SPEC-new-projects.md), in a real browser on mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-project-space.cjs            (add --built for the built site)
 * It needs the switch, which `run-mock-drive.cjs` reads off this line: NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock'
 *
 *   1. a visitor gets DEBASER and no NEW PROJECT key;
 *   2. account A makes a private project (name, line, colour), adds a note and a link; a script address is refused;
 *   3. A turns LINKS off and on again in SETTINGS: hidden, then there again with its link;
 *      then pictures: a cover in SETTINGS, a sheet on CONCEPTS, a picture in GALLERY opened large, and a wrong type and
 *      an oversized file refused with nothing filed;
 *   4. account B, and a visitor, get nothing of it; as MEMBERS B reads it and can't write, a visitor still gets nothing; as
 *      EVERYONE a visitor reads it;
 *   5. A adds B as an editor ticked for LINKS only (and can't add C, who blocked A); B writes a link and no note, then
 *      LEAVES and sees nothing of the private project; then A deletes it: the key asks, naming what goes;
 *   6. DEBASER's own page is as it was, and at 390 wide neither page scrolls sideways.
 *
 * The BOARD (after the pictures): cards added, moved by their keys and by dragging, a reload keeping them, two tabs
 * moving different cards, a card for somebody, and no move keys for who may not write it.
 * The TIMELINE (after the board): events on real days and in own words, days filing themselves in order, UP and DOWN,
 * and a day changed moving its event.
 * MUSIC (after the timeline), with the account's queue published: a song added and played through, and its address in
 * no published queue, listen row, playlist or room, its name nowhere on /files, and no song menu on the bar.
 *
 * Pictures of what it saw go to Temp/shots/project-space-*.png.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const zlib = require('node:zlib');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = 'Temp/shots';
const pass = (what) => console.log(`  ok   ${what}`);

const person = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: '2026-01-01T00:00:00.000Z', salt: '', secretHash: '' });
const PEOPLE = [person('drive-a', 'DRIVE A'), person('drive-b', 'DRIVE B'), person('drive-c', 'DRIVE C')];

/** A real PNG made here: two colours in squares, `width` by `height`. */
function png(width, height) {
  const rows = [];
  for (let y = 0; y < height; y += 1) {
    const line = [0];
    for (let x = 0; x < width; x += 1) line.push(...(((x >> 4) + (y >> 4)) % 2 === 0 ? [255, 0, 160] : [29, 60, 166]));
    rows.push(Buffer.from(line));
  }
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    let c = 0xffffffff;
    for (const byte of body) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE((c ^ 0xffffffff) >>> 0);
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}
/** Six seconds of silence: long enough that playing it counts as a listen (half of it, under a minute). */
const SONG = (() => {
  const rate = 8000;
  const length = rate * 6;
  const wav = Buffer.alloc(44 + length, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + length, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(length, 40);
  return { name: 'glass theme.wav', mimeType: 'audio/wav', buffer: wav };
})();
const PICTURE = { name: 'sheet.png', mimeType: 'image/png', buffer: png(900, 600) };
/** Waits for the picture to load and be that wide: a small copy or the original. */
const wide = (page, selector, width) => page.waitForFunction(([at, w]) => document.querySelector(at)?.naturalWidth === w, [selector, width], { timeout: 30000 });
const filedCount = (page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('debaser.projects.mock.files.v1') ?? '{}')).length);

const key = (page, name) => page.getByRole('button', { name });
/** The board as words: each column's card titles, top first. */
const boardNow = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-lane]')].map((lane) => [lane.dataset.lane, [...lane.querySelectorAll('[data-card-title]')].map((title) => title.textContent).join(',')])));
async function boardIs(page, todo, doing, done, when) {
  const want = { todo, doing, done };
  await page.waitForFunction(
    (expected) => [...document.querySelectorAll('[data-lane]')].every((lane) => [...lane.querySelectorAll('[data-card-title]')].map((title) => title.textContent).join(',') === expected[lane.dataset.lane]),
    want,
    { timeout: 30000 },
  ).catch(() => {});
  assert.deepEqual(await boardNow(page), want, when);
}
/** What the mock store keeps of the board, to see a move was saved and not only drawn. */
const keptBoard = (page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem('debaser.projects.mock.v1'))
      .items.filter((item) => item.shelf === 'board')
      .sort((a, b) => a.position - b.position)
      .map((item) => `${item.title}:${item.lane}`)
      .sort()
      .join(' '),
  );
/** The timeline as words: each event's title, top first. */
async function timeIs(page, want, when) {
  const read = () => page.evaluate(() => [...document.querySelectorAll('[data-event-title]')].map((title) => title.textContent).join(','));
  await page.waitForFunction((expected) => [...document.querySelectorAll('[data-event-title]')].map((title) => title.textContent).join(',') === expected, want, { timeout: 30000 }).catch(() => {});
  assert.equal(await read(), want, when);
}
const eventOf = (page, title) => page.locator('[data-event]').filter({ has: page.locator('[data-event-title]', { hasText: title }) });
async function addEvent(page, title, when) {
  await key(page, '[ + ADD AN EVENT ]').click({ timeout: 60000 });
  const form = page.locator('[data-event-form]');
  await form.locator('input').first().fill(title);
  if (/^\d{4}-/.test(when)) await form.locator('input[type=date]').fill(when);
  else {
    await form.getByRole('button', { name: '[ MY OWN WORDS ]' }).click();
    await form.getByRole('textbox', { name: 'WHEN, IN YOUR OWN WORDS' }).fill(when);
  }
  await form.getByRole('button', { name: '[ ADD EVENT ]' }).click();
  await eventOf(page, title).waitFor({ timeout: 30000 });
}
const cardOf = (page, title) => page.locator('[data-card]').filter({ has: page.locator('[data-card-title]', { hasText: title }) });
async function addCard(page, title, whom) {
  await key(page, '[ + ADD A CARD ]').click({ timeout: 60000 });
  const form = page.locator('[data-card-form]');
  await form.locator('input').fill(title);
  if (whom !== undefined) await form.locator('select').selectOption({ label: whom });
  await form.getByRole('button', { name: '[ ADD CARD ]' }).click();
  await cardOf(page, title).waitFor({ timeout: 30000 });
}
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

/** The PRIVACY window a newly signed-in account is shown once lies over the right of the page: closed, it stays closed. */
async function closePrivacy(page, wait = 0) {
  const close = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if (wait > 0) await close.first().waitFor({ timeout: wait }).catch(() => {});
  if ((await close.count()) > 0) await close.first().click().catch(() => {});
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
  for (const warm of ['/projects', '/projects/glass-comic', '/projects/glass-comic/notes', '/projects/glass-comic/board', '/projects/glass-comic/timeline', '/projects/glass-comic/music', '/files']) await fetch(`${BASE}${warm}`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text()).catch(() => {});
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
    assert.equal(await tiles.count(), 8, 'CONCEPTS, MUSIC, NOTES, LINKS, BOARD, TIMELINE, GALLERY and PEOPLE');
    assert.match(await tiles.nth(4).innerText(), /BOARD[\s\S]*0 CARDS/);
    assert.match(await tiles.nth(5).innerText(), /TIMELINE[\s\S]*0 EVENTS/);
    assert.match(await tiles.nth(7).innerText(), /PEOPLE[\s\S]*1 PERSON/);
    assert.match(await tiles.nth(2).innerText(), /NOTES[\s\S]*0 NOTES/);
    await shot(page, 'page-empty');
    pass('A made a private project at /projects/glass-comic, with its eight shelves');

    await tiles.nth(2).click();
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
    assert.equal(await page.locator('[data-project-shelves] a').count(), 7, 'LINKS is not listed');
    await settings(page, async (window) => window.getByRole('button', { name: /\[ LINKS \]/ }).click());
    await page.locator('[data-project-shelves] a').nth(7).waitFor({ timeout: 30000 });
    assert.match(await page.locator('[data-project-shelves] a').nth(3).innerText(), /LINKS[\s\S]*1 LINK/);
    await shot(page, 'page');
    pass('LINKS turned off was hidden; turned on again it still holds its link');

    // Pictures: a cover, a sheet, a gallery picture, and two files that will not do.
    await settings(page, async (window) => {
      await window.locator('#project-cover').setInputFiles(PICTURE);
      await window.locator('[data-cover-field] img[data-project-cover]').waitFor({ timeout: 30000 });
    });
    await page.locator('img[data-project-cover]').first().waitFor({ timeout: 30000 });
    assert.equal(await filedCount(page), 1, 'the cover is one small file');
    pass('a cover was added in SETTINGS');

    await at(page, '/projects/glass-comic/concepts');
    await key(page, '[ + ADD A SHEET ]').click({ timeout: 60000 });
    const sheetForm = page.locator('[data-picture-form]');
    await sheetForm.locator('input[type=file]').setInputFiles({ name: 'words.txt', mimeType: 'text/plain', buffer: Buffer.from('not a picture') });
    await sheetForm.getByRole('alert').getByText('PNG, JPG, WEBP OR GIF ONLY.').waitFor();
    await sheetForm.locator('input[type=file]').setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: Buffer.concat([png(8, 8), Buffer.alloc(10 * 1024 * 1024)]) });
    await sheetForm.getByRole('alert').getByText('A PICTURE IS 10 MB AT MOST.').waitFor();
    await sheetForm.locator('input[type=file]').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
    await sheetForm.getByRole('alert').getByText('THAT FILE DID NOT OPEN AS A PICTURE.').waitFor();
    assert.equal(await filedCount(page), 1, 'nothing refused was filed');
    await sheetForm.locator('input[type=file]').setInputFiles(PICTURE);
    await sheetForm.locator('[data-picture-preview]').waitFor({ timeout: 30000 });
    await sheetForm.locator('input:not([type=file])').fill('THE CORRIDOR');
    await key(page, '[ ADD SHEET ]').click();
    const sheet = page.locator('[data-sheet]');
    await sheet.getByText('THE CORRIDOR').waitFor({ timeout: 30000 });
    await wide(page, '[data-sheet] img', 900); // the original, not the small copy
    await shot(page, 'concepts');
    pass('a wrong type, a huge file and a broken one were refused; a sheet went up with its caption');

    await at(page, '/projects/glass-comic/gallery');
    await key(page, '[ + ADD A PICTURE ]').click({ timeout: 60000 });
    await page.locator('[data-picture-form] input[type=file]').setInputFiles(PICTURE);
    await page.locator('[data-picture-preview]').waitFor({ timeout: 30000 });
    await key(page, '[ ADD PICTURE ]').click();
    const thumb = page.locator('[data-gallery] img');
    await thumb.waitFor({ timeout: 30000 });
    await wide(page, '[data-gallery] img', 480); // the grid shows the small copy
    await shot(page, 'gallery');
    await page.locator('[data-gallery] button').click();
    await wide(page, '[data-picture-open] img', 900); // opened large, it is the original
    await shot(page, 'gallery-open');
    await page.keyboard.press('Escape');
    assert.equal(await filedCount(page), 5, 'cover, and two files for each of the two pictures');
    pass('a gallery picture went up, shows small, and opens at full size');

    // The board: three cards, then moved by key.
    await at(page, '/projects/glass-comic/board');
    await closePrivacy(page, 8000);
    await addCard(page, 'INK', 'DRIVE A');
    await addCard(page, 'LETTER');
    await addCard(page, 'COVER');
    await boardIs(page, 'INK,LETTER,COVER', '', '', 'new cards go to the bottom of TO DO');
    assert.match(await cardOf(page, 'INK').innerText(), /FOR[\s\S]*DRIVE A/);
    await key(page, 'MOVE RIGHT: INK').click();
    await boardIs(page, 'LETTER,COVER', 'INK', '', 'RIGHT moves a card a column on');
    const held = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    assert.equal(held, 'MOVE RIGHT: INK', 'the keyboard stays on the card that moved');
    await page.keyboard.press('Enter');
    await boardIs(page, 'LETTER,COVER', '', 'INK', 'and Enter moves it again');
    await key(page, 'MOVE LEFT: INK').click();
    await boardIs(page, 'LETTER,COVER', 'INK', '', 'LEFT moves it back');
    await key(page, 'MOVE DOWN: LETTER').click();
    await boardIs(page, 'COVER,LETTER', 'INK', '', 'DOWN changes the order');
    await key(page, 'MOVE UP: LETTER').click();
    await boardIs(page, 'LETTER,COVER', 'INK', '', 'UP changes it back');
    pass('cards were added and moved by LEFT, RIGHT, UP and DOWN, the keyboard staying with them');

    // A move that can't be saved: the card goes back, and the words saying so stay once the rows have been read again.
    await page.evaluate(() => {
      const real = Storage.prototype.setItem;
      window.unbreak = () => { Storage.prototype.setItem = real; };
      Storage.prototype.setItem = function (name, value) {
        if (name === 'debaser.projects.mock.v1') throw new Error('full');
        return real.call(this, name, value);
      };
    });
    await key(page, 'MOVE RIGHT: LETTER').click();
    await page.waitForTimeout(1500);
    await boardIs(page, 'LETTER,COVER', 'INK', '', 'a move that was not saved is taken back');
    const why = page.getByRole('alert').filter({ hasText: 'THIS BROWSER COULD NOT KEEP IT.' });
    assert.equal(await why.count(), 1, 'and says why, for as long as nothing else is done');
    await page.evaluate(() => window.unbreak());
    await key(page, 'MOVE RIGHT: LETTER').click();
    await boardIs(page, 'COVER', 'INK,LETTER', '', 'the next move is saved');
    assert.equal(await why.count(), 0, 'and the words are gone');
    await key(page, 'MOVE LEFT: LETTER').click();
    await boardIs(page, 'COVER,LETTER', 'INK', '', 'back in its column');
    await key(page, 'MOVE UP: LETTER').click();
    await boardIs(page, 'LETTER,COVER', 'INK', '', 'and its place');
    pass('a move that was not saved goes back and says why until the next one');

    // By dragging: onto a column, and onto a card.
    await closePrivacy(page);
    await cardOf(page, 'COVER').dragTo(page.locator('[data-lane="done"]'));
    await boardIs(page, 'LETTER', 'INK', 'COVER', 'dragged to DONE');
    await cardOf(page, 'COVER').dragTo(cardOf(page, 'LETTER'));
    await boardIs(page, 'COVER,LETTER', 'INK', '', 'dropped on a card, it takes its place');
    await at(page, '/projects/glass-comic/board');
    await boardIs(page, 'COVER,LETTER', 'INK', '', 'a reload keeps the board');
    await shot(page, 'board');
    pass('cards were dragged to a column and onto a card, and stayed there');

    // Two tabs, the second still showing the board as it was.
    const other = await session.context.newPage();
    other.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
    await other.setViewportSize({ width: 1366, height: 900 });
    await at(other, '/projects/glass-comic/board');
    await boardIs(other, 'COVER,LETTER', 'INK', '', 'the second tab');
    await key(page, 'MOVE RIGHT: COVER').click();
    await boardIs(page, 'LETTER', 'INK,COVER', '', 'the first tab moves COVER');
    await key(other, 'MOVE RIGHT: LETTER').click();
    // Both cards were put just under INK, so they hold the same place, and the tie goes by the card's id (order.ts): either is first.
    await other.waitForFunction(() => document.querySelectorAll('[data-lane="doing"] [data-card-title]').length === 3, undefined, { timeout: 30000 }).catch(() => {});
    const both = (await boardNow(other)).doing;
    assert.ok(['INK,COVER,LETTER', 'INK,LETTER,COVER'].includes(both), `the second moves LETTER, and then reads both (${both})`);
    assert.equal(await keptBoard(page), 'COVER:doing INK:doing LETTER:doing', 'both moves landed');
    await other.close();
    await at(page, '/projects/glass-comic/board');
    await key(page, 'MOVE LEFT: LETTER').click();
    await boardIs(page, 'LETTER', 'INK,COVER', '', 'back to TO DO');
    pass('two tabs moved different cards and both landed');

    // The timeline: real days file themselves, own words go where they are put.
    await at(page, '/projects/glass-comic/timeline');
    await addEvent(page, 'THE FALL', '2030-01-01');
    await addEvent(page, 'THE LONG WINTER', 'YEAR 12, WINTER');
    await timeIs(page, 'THE FALL,THE LONG WINTER', 'own words go at the end');
    await addEvent(page, 'THE FIRST GLASS', '2020-05-05');
    await timeIs(page, 'THE FIRST GLASS,THE FALL,THE LONG WINTER', 'an earlier day files itself first');
    assert.equal(await eventOf(page, 'THE LONG WINTER').locator('[data-event-when]').innerText(), 'YEAR 12, WINTER');
    assert.equal(await key(page, 'MOVE UP: THE FALL').isDisabled(), true, 'a later day never goes above an earlier one');
    await key(page, 'MOVE UP: THE LONG WINTER').click();
    await timeIs(page, 'THE FIRST GLASS,THE LONG WINTER,THE FALL', 'an event in words moves between them');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'MOVE UP: THE LONG WINTER', 'the keyboard stays on it');
    await eventOf(page, 'THE FIRST GLASS').getByRole('button', { name: '[ EDIT ]' }).click();
    await page.locator('[data-event-form] input[type=date]').fill('2040-01-01');
    await page.locator('[data-event-form]').getByRole('button', { name: '[ SAVE ]' }).click();
    await timeIs(page, 'THE LONG WINTER,THE FALL,THE FIRST GLASS', 'a changed day moves its event');
    await at(page, '/projects/glass-comic/timeline');
    await timeIs(page, 'THE LONG WINTER,THE FALL,THE FIRST GLASS', 'a reload keeps the order');
    await shot(page, 'timeline');
    pass('real days filed themselves in order, an event in words moved between them, a changed day moved its event');

    // Music, with A's queue published: the song plays on the bar and its address goes nowhere others read.
    await page.evaluate(() => {
      const at = new Date().toISOString();
      localStorage.setItem('debaser.audio.queues.v1', JSON.stringify([{ userId: 'drive-a', trackId: '/assets/audio/before.mp3', trackIndex: 0, trackTotal: 1, positionSeconds: 0, isPublic: true, isPlaying: false, startedAt: at, updatedAt: at }]));
    });
    await at(page, '/projects/glass-comic/music');
    await key(page, '[ + ADD A SONG ]').click({ timeout: 60000 });
    const songForm = page.locator('[data-song-form]');
    await songForm.locator('input[type=file]').setInputFiles({ name: 'words.txt', mimeType: 'text/plain', buffer: Buffer.from('not a song') });
    await songForm.getByRole('alert').getByText('MP3, M4A, OGG, WAV OR FLAC ONLY.').waitFor();
    await songForm.locator('input[type=file]').setInputFiles(SONG);
    await songForm.locator('input:not([type=file])').fill('GLASS THEME');
    await songForm.getByRole('button', { name: '[ ADD SONG ]' }).click();
    const songRow = page.locator('[data-song]').filter({ hasText: 'GLASS THEME' });
    await songRow.waitFor({ timeout: 30000 });
    assert.match(await songRow.innerText(), /SCORE[\s\S]*0:06/);
    await key(page, 'PLAY: GLASS THEME').click();
    await key(page, 'PAUSE: GLASS THEME').waitFor({ timeout: 30000 });
    // Past the listen mark (3 s) and two publish writes.
    await page.waitForTimeout(5500);
    await shot(page, 'music');
    assert.equal(await page.getByRole('button', { name: 'Song options for GLASS THEME' }).count(), 0, 'no song menu for it on the bar');
    const leaked = await page.evaluate(() =>
      ['debaser.audio.queues.v1', 'debaser.audio.listens.v1', 'debaser.audio.library.v1', 'debaser.audio.mock.v1', 'debaser.watch.v1'].filter((name) => (localStorage.getItem(name) ?? '').includes('data:audio/')),
    );
    assert.deepEqual(leaked, [], 'its address is in no published queue, listen row, playlist or room');
    const elsewhere = await page.evaluate(() => Object.keys(localStorage).filter((name) => name !== 'debaser.projects.mock.files.v1' && localStorage.getItem(name).includes('data:audio/')));
    console.log(`  --   the song's address is otherwise held in this browser by: ${elsewhere.join(', ') || 'nothing'}`);
    await at(page, '/files');
    await page.waitForTimeout(2500);
    assert.equal(await page.getByText('GLASS THEME').filter({ visible: true }).count() - (await page.locator('.fixed.bottom-0').getByText('GLASS THEME').filter({ visible: true }).count()), 0, 'not in the site\'s files');
    pass('a song was added and played, a wrong type refused; published queue on, and its address went nowhere others read');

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

    // 5. People.
    await become(page, 'drive-a');
    await page.evaluate(() => localStorage.setItem('debaser.moderation.mock.v1', JSON.stringify({ blocks: { 'drive-c': ['drive-a'] } })));
    await show('PRIVATE');
    await at(page, '/projects/glass-comic/people');
    await key(page, '[ + ADD SOMEONE ]').click({ timeout: 60000 });
    const who = page.locator('[data-person-form]');
    await who.locator('select option', { hasText: 'DRIVE B' }).waitFor({ state: 'attached', timeout: 30000 });
    await who.locator('select').selectOption({ label: 'DRIVE C' });
    await who.getByRole('button', { name: '[ ADD ]' }).click();
    await who.getByRole('alert').getByText('YOU CAN\'T ADD THIS PERSON.').waitFor();
    await who.locator('select').selectOption({ label: 'DRIVE B' });
    for (const off of ['CONCEPTS', 'MUSIC', 'NOTES', 'BOARD', 'TIMELINE', 'GALLERY']) await who.getByRole('button', { name: `[ ✓ ${off} ]` }).click();
    await who.locator('input').fill('INKS');
    await who.getByRole('button', { name: '[ ADD ]' }).click();
    const bee = page.locator('[data-person]').filter({ hasText: 'DRIVE B' });
    await bee.waitFor({ timeout: 30000 });
    assert.match(await bee.innerText(), /EDITOR[\s\S]*LINKS[\s\S]*INKS/);
    await shot(page, 'people');
    pass('A added B as an editor for LINKS; somebody who blocked A was refused');

    // A card for somebody added, and no move keys for who may not write the board.
    await at(page, '/projects/glass-comic/board');
    await cardOf(page, 'LETTER').getByRole('button', { name: '[ EDIT ]' }).click({ timeout: 60000 });
    await page.locator('[data-card-form] select option', { hasText: 'DRIVE B' }).waitFor({ state: 'attached', timeout: 30000 });
    await page.locator('[data-card-form] select').selectOption({ label: 'DRIVE B' });
    await page.locator('[data-card-form]').getByRole('button', { name: '[ SAVE ]' }).click();
    await page.locator('[data-card-for]').filter({ hasText: 'DRIVE B' }).waitFor({ timeout: 30000 });
    await boardIs(page, 'LETTER', 'INK,COVER', '', 'new words and a new person leave it where it was');
    await shot(page, 'board-for');
    await become(page, 'drive-b');
    await at(page, '/projects/glass-comic/board');
    await boardIs(page, 'LETTER', 'INK,COVER', '', 'B reads the board');
    assert.equal(await page.locator('button[data-step]').count(), 0, 'not ticked for BOARD: no move keys');
    assert.equal(await page.locator('[data-card][draggable="true"]').count(), 0, 'and nothing to drag');
    assert.equal(await key(page, '[ + ADD A CARD ]').count(), 0);
    pass('a card was given to B, who is not ticked for BOARD and can move nothing');
    await at(page, '/projects/glass-comic/timeline');
    await timeIs(page, 'THE LONG WINTER,THE FALL,THE FIRST GLASS', 'B reads the timeline');
    assert.equal(await page.locator('button[data-step]').count(), 0, 'not ticked for TIMELINE either');

    await at(page, '/projects/glass-comic/notes');
    await page.locator('[data-note]').first().waitFor({ timeout: 60000 });
    assert.equal(await key(page, '[ + ADD A NOTE ]').count(), 0, 'not ticked for NOTES');
    await at(page, '/projects/glass-comic/links');
    await key(page, '[ + ADD A LINK ]').click({ timeout: 60000 });
    await page.locator('[data-link-form] input').first().fill('b.example.com');
    await key(page, '[ ADD LINK ]').click();
    await page.locator('[data-link]').nth(1).waitFor({ timeout: 30000 });
    await key(page, '[ LEAVE ]').click();
    await key(page, '[ LEAVE IT? ]').click();
    await page.waitForURL(`${BASE}/projects`, { timeout: 60000 });
    await page.waitForTimeout(1500);
    assert.equal(await row(page).count(), 0, 'gone from their list');
    pass('B wrote a link and no note, then left and no longer sees it');

    // 6. Delete.
    await become(page, 'drive-a');
    await at(page, '/projects');
    assert.equal(await row(page).count(), 1);
    await shot(page, 'index');

    // 7. 390 wide, then DEBASER as it was.
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/projects', '/projects/glass-comic', '/projects/glass-comic/links', '/projects/glass-comic/concepts', '/projects/glass-comic/gallery', '/projects/glass-comic/people', '/projects/glass-comic/board', '/projects/glass-comic/timeline', '/projects/glass-comic/music']) {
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
    await last.getByRole('button', { name: '[ DELETE THE PROJECT AND 1 SHEET, 1 TRACK, 1 NOTE, 2 LINKS, 3 CARDS, 3 EVENTS, 1 PICTURE? ]' }).click();
    await page.waitForURL(`${BASE}/projects`, { timeout: 60000 });
    await page.waitForTimeout(1500);
    assert.equal(await row(page).count(), 0, 'gone from the list');
    assert.equal(await filedCount(page), 0, 'and its files with it');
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
