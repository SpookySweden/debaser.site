/*
 * Bugs fixed on 2026-11-29 (found while writing the EXPLAIN words), driven on a LOCAL mock dev server only
 * (`node scripts/dev-mock-live.cjs <port>`). Live hosts are blocked and counted.
 *
 *   rematch   two players, two pages: REMATCH from either one is one new game for both (the invited player's press reset
 *             only their own screen, and the host's old board came back).
 *   clear     CLEAR on a declined invitation writes nothing into the conversation; CANCEL on a waiting one still does.
 *   save      SAVE in the profile editor's unsaved prompt fails: the editor stays open with the edits and says so.
 *   comic     the comic studio keeps unsaved boxes across its tabs, and a moved box keeps its own id on SAVE.
 *   spread    a page marked SPREAD is wider than a single page in the reader (Luke, 2026-11-29: "spreads go wider").
 *
 * Ask first (Luke, 2026-11-29: "Deletes (playlist, file x), Wipes (CLEAR, PURGE, LOAD), Comms HAND OVER, Game invites"):
 * one press changes nothing, leaving the key keeps everything, the second press does it.
 *   delete    the x on a playlist and the x taking a file out of one, in MY MUSIC and in the queue window.
 *   wipes     tag station CLEAR, PURGE LOCAL COMMS, the character shelf's LOAD, animate's ALL BACK TO START.
 *   handover  a comms group's HAND OVER, naming who.
 *   invite    a waiting game invitation opened from its address, from COMMS or from the bell is only shown.
 *
 * The leftovers (BUGS-2, the same day), asking first the same way, with the key still under the pointer once it asks:
 *   docs      DELETE on a doc comment and on a reply, REMOVE on a saved version in HISTORY.
 *   bookmark  DELETE on a book's bookmark (the book is a made-up PDF answered here).
 *   letter    TAKE OUT on a thing in a letter.
 *   desk      /forum?queues=playlists: the DESK's daily pop-up does not land on the queue, and still comes on the next
 *             plain visit. (BUGS-3) Nor over the QUEUE, MY MUSIC or ARCADE window left open from an earlier visit.
 *
 *   node scripts/drive-bugs.cjs --base http://localhost:<port> [--only rematch,clear,save,comic,spread,delete,wipes,handover,invite,docs,bookmark,letter,desk]
 *   SPREAD_SHOT=<file> keeps the picture of the reader somewhere else than Temp/bugs-spread.png.
 *   BUGS_WIDTH=390 drives in a window that wide (the look at phone width; desktop is what is proved).
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3341');
const ONLY = opt('--only', 'rematch,clear,save,comic,spread,delete,wipes,handover,invite,docs,bookmark,letter,desk').split(',');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const A = { id: 'bugs-a', name: 'BUGSAYE' };
const B = { id: 'bugs-b', name: 'BUGSBEE' };

function invite(id, game, status, from, to) {
  const now = new Date().toISOString();
  return { id, game, fromUserId: from.id, fromName: from.name, toUserId: to.id, toName: to.name, status, createdAt: now, updatedAt: now };
}

/** Both accounts, signed in as A, who is also a moderator (the comic studio's door). Written once per browser context. */
function seed({ users, invites, extra }) {
  if (window.localStorage.getItem('bugs-seeded') !== null) return;
  window.localStorage.setItem('bugs-seeded', '1');
  const at = new Date(Date.now() - 3600000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: users.map((u) => ({ id: u.id, email: `${u.id}@debaser.site`, displayName: u.name, createdAt: at, salt: '', secretHash: '' })), sessionUserId: users[0].id, bannedIds: [] }),
  );
  const profiles = Object.fromEntries(users.map((u) => [u.id, { userId: u.id, displayName: u.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true }]));
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles }));
  window.localStorage.setItem('debaser.moderation.mock.v1', JSON.stringify({ moderators: [{ id: users[0].id, owner: true, addedAt: at }] }));
  window.localStorage.setItem('debaser.games.mock.v1', JSON.stringify({ version: 1, invites }));
  for (const [name, value] of Object.entries(extra)) window.localStorage.setItem(name, JSON.stringify(value));
}

let live = 0;
async function open(browser, invites, extra = {}) {
  const context = await browser.newContext({ viewport: { width: Number(process.env.BUGS_WIDTH) || 1440, height: 900 } });
  await context.route(/supabase\.(co|in)\/|debaser-site\.vercel\.app|api\.debaser\.site|debaser\.site\//, (route) => {
    live += 1;
    return route.abort();
  });
  await context.addInitScript(seed, { users: [A, B], invites, extra });
  return context;
}

async function visit(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 240000 });
}

const signInAs = (page, user) =>
  page.evaluate((id) => {
    const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...auth, sessionUserId: id }));
  }, user.id);

const stored = (page, key) => page.evaluate((name) => window.localStorage.getItem(name) ?? '', key);

/** The nine squares as one word: `.` empty, `X`, `O`. */
const squares = (page) =>
  page.locator('[aria-label^="Cell "]').evaluateAll((cells) => cells.map((cell) => (cell.getAttribute('aria-label').endsWith('empty') ? '.' : cell.getAttribute('aria-label').slice(-1))).join(''));
const press = (page, cell) => page.locator(`[aria-label="Cell ${cell}, empty"]`).click();
const key = (page, label) => page.getByRole('button', { name: label, exact: true }).first();

async function twoPlayers(browser, row) {
  const context = await open(browser, [row]);
  const host = await context.newPage();
  await visit(host, `/forum?invite=${row.id}`);
  await host.getByText(`MATCH :: ${B.name}`).waitFor({ timeout: 240000 });
  await signInAs(host, B);
  const guest = await context.newPage();
  await visit(guest, `/forum?invite=${row.id}`);
  await guest.getByText(`MATCH :: ${A.name}`).waitFor({ timeout: 240000 });
  await sleep(1000);
  const waiting = [];
  for (const [who, page] of [['first', host], ['second', guest]]) {
    if ((await page.getByText(/^WAITING FOR /).count()) > 0) waiting.push(who);
  }
  check(waiting.length === 0, `${row.game}: both sides know the other is there`, waiting.length === 0 ? '' : `still waiting: the ${waiting.join(' and ')} to open it`);
  return { context, host, guest };
}

async function rematch(browser) {
  console.log('REMATCH');
  const { context, host, guest } = await twoPlayers(browser, invite('inv-ttt', 'tic-tac-toe', 'accepted', A, B));
  const both = async () => `${await squares(host)} / ${await squares(guest)}`;

  await press(host, 1);
  await sleep(600);
  await press(guest, 5);
  await sleep(600);
  check((await both()) === 'X...O.... / X...O....', 'a move each, seen by both', await both());
  await key(guest, '[ REMATCH ]').click();
  await sleep(1500);
  check((await both()) === '......... / .........', 'the invited player presses REMATCH: an empty board for both, and it stays', await both());

  await press(host, 3);
  await sleep(600);
  check((await both()) === '..X...... / ..X......', 'the new game plays', await both());
  await key(host, '[ REMATCH ]').click();
  await sleep(1500);
  check((await both()) === '......... / .........', 'the host presses REMATCH: the same', await both());
  await context.close();

  const duel = await twoPlayers(browser, invite('inv-duel', 'paddle-duel', 'accepted', A, B));
  const score = async (page) => ((await page.locator('body').innerText()).match(/(\d+) - (\d+) :: FIRST TO/) ?? ['none'])[0].replace(' :: FIRST TO', '');
  let seen = '0 - 0';
  for (let turn = 0; turn < 60 && (seen === '0 - 0' || seen === 'none'); turn += 1) {
    await sleep(500);
    seen = await score(duel.guest);
  }
  check(seen !== '0 - 0' && seen !== 'none', 'the paddle duel reaches a point', seen);
  await key(duel.guest, '[ REMATCH ]').click();
  await sleep(700);
  const after = `${await score(duel.host)} / ${await score(duel.guest)}`;
  check(after === '0 - 0 / 0 - 0', 'paddle duel REMATCH by the invited player: 0 - 0 for both', after);
  await duel.context.close();
}

async function clear(browser) {
  console.log('CLEAR AN OLD INVITATION');
  const context = await open(browser, [invite('inv-declined', 'tic-tac-toe', 'declined', A, B), invite('inv-waiting', 'paddle-duel', 'pending', A, B)]);
  const page = await context.newPage();
  await visit(page, '/forum?arcade=1');
  await key(page, '[ CLEAR ]').waitFor({ timeout: 240000 });
  await sleep(1500);
  const calledOff = async () => ((await stored(page, 'debaser.comms.mock.v2')).match(/CHALLENGE CALLED OFF/g) ?? []).length;
  await key(page, '[ CLEAR ]').click();
  await sleep(1500);
  check(!(await stored(page, 'debaser.games.mock.v1')).includes('inv-declined'), 'CLEAR takes the declined row away');
  check((await calledOff()) === 0, 'and writes no CALLED OFF line', `${await calledOff()}`);
  await key(page, '[ CANCEL ]').click();
  await sleep(1500);
  check((await calledOff()) === 1, 'CANCEL on a waiting invitation still says it was called off', `${await calledOff()}`);
  await context.close();
}

/** The editor with one field changed, its window closed, and [ SAVE ] pressed in the question that appears. */
async function saveInPrompt(browser, change, fails) {
  const context = await open(browser, []);
  const page = await context.newPage();
  await visit(page, '/account');
  await key(page, '[ EDIT PROFILE ]').click({ timeout: 240000 });
  const editor = page.getByRole('dialog').first();
  await editor.waitFor({ timeout: 60000 });
  await sleep(1500);
  await change(editor);
  await editor.locator('[aria-label="Close window"]').first().click();
  await page.getByText('CLOSING LOSES THEM').waitFor({ timeout: 15000 });
  if (fails) {
    // The store fails once, on the press: the first date it stamps is its own write.
    await page.evaluate(() => {
      document.addEventListener(
        'click',
        () => {
          const real = Date.prototype.toISOString;
          Date.prototype.toISOString = () => {
            Date.prototype.toISOString = real;
            throw new Error('THE STORE DID NOT ANSWER.');
          };
        },
        { capture: true, once: true },
      );
    });
  }
  await page.getByRole('button', { name: /^\[ SAVE/ }).last().click();
  await sleep(2000);
  return { context, page };
}

async function save(browser) {
  console.log('A SAVE THAT FAILS KEEPS THE EDITOR OPEN');
  const storedName = async (page) => JSON.parse(await stored(page, 'debaser.profile.mock.v1')).profiles[A.id].displayName;

  const failedWrite = await saveInPrompt(browser, (editor) => editor.locator('textarea').first().fill('A BIO TO KEEP'), true);
  const { page } = failedWrite;
  check((await page.locator('textarea').filter({ hasText: 'A BIO TO KEEP' }).count()) > 0, 'the store fails: the editor is still open, with the edit in it');
  check((await page.getByText(/NOT SAVED\. THE STORE DID NOT ANSWER/).count()) > 0, 'and it says NOT SAVED, and why');
  check((await page.getByText('CLOSING LOSES THEM').count()) === 0, 'the question is out of the way');
  await failedWrite.context.close();

  const badName = await saveInPrompt(browser, (editor) => editor.locator(`input[value="${A.name}"]`).first().fill('Q'), false);
  check((await badName.page.locator('input[value="Q"]').count()) > 0, 'a name the account refuses: the editor is still open, with it');
  check((await badName.page.getByText(/NOT SAVED/).count()) > 0, 'and it says NOT SAVED');
  check((await storedName(badName.page)) === A.name, 'and nothing was half-saved', await storedName(badName.page));
  await badName.context.close();
}

async function comic(browser) {
  console.log('COMIC STUDIO: BOXES KEEP');
  const context = await open(browser, []);
  const page = await context.newPage();
  await visit(page, '/comic/studio');
  await key(page, '[ PANELS ]').click({ timeout: 240000 });
  const box = (number) => page.locator(`[aria-label="PANEL ${number}"]`);
  await box(4).waitFor({ timeout: 60000 });
  const place = (number) => box(number).evaluate((element) => `${element.style.left} ${element.style.top}`);
  const first = await place(1);
  const second = await place(2);
  await box(2).locator('span').first().click();
  await key(page, '[ ▲ EARLIER ]').click();
  check((await place(1)) === second && (await place(2)) === first, 'the second box moved first');

  await key(page, '[ LORE ]').click();
  await sleep(800);
  await key(page, '[ PANELS ]').click();
  await box(4).waitFor({ timeout: 60000 });
  await sleep(1000);
  check((await place(1)) === second && (await place(2)) === first, 'after LORE and back, the unsaved order is still there', `${await place(1)}`);
  check(await key(page, '[ SAVE ]').isEnabled(), 'and still waiting to be saved');

  if (await key(page, '[ SAVE ]').isDisabled()) {
    // The old code dropped the change: make it again, so the ids can still be checked.
    await box(2).locator('span').first().click();
    await key(page, '[ ▲ EARLIER ]').click();
  }
  await key(page, '[ SAVE ]').click();
  await page.getByText('SAVED', { exact: true }).waitFor({ timeout: 15000 });
  const panels = JSON.parse(await stored(page, 'debaser.site.comic.mock.v1'))
    .panels.filter((panel) => panel.pageId === 'mock-p-1-1')
    .sort((a, b) => a.position - b.position)
    .map((panel) => panel.id.replace('mock-p-1-1-', ''));
  check(panels.join(' ') === 'b a c d', 'saved: each box kept its own id in its new place', panels.join(' '));

  // UNDO CHANGES really drops them: nothing comes back from the other tab.
  await sleep(1000);
  await box(2).locator('span').first().click();
  await key(page, '[ ▲ EARLIER ]').click();
  await key(page, '[ UNDO CHANGES ]').click();
  await sleep(800);
  await key(page, '[ LORE ]').click();
  await sleep(800);
  await key(page, '[ PANELS ]').click();
  await box(4).waitFor({ timeout: 60000 });
  await sleep(1000);
  check(await key(page, '[ SAVE ]').isDisabled(), 'after UNDO CHANGES nothing is left waiting');
  await context.close();
}

async function spread(browser) {
  console.log('A SPREAD IS WIDER IN THE READER');
  const context = await open(browser, []);
  const page = await context.newPage();
  await visit(page, '/comic/studio');
  // Page 2 of the first chapter, marked SPREAD in the studio.
  const mark = page.getByRole('button', { name: '[ SPREAD ]', exact: true }).nth(1);
  await mark.click({ timeout: 240000 });
  await sleep(1000);
  const widths = async () => {
    await visit(page, '/comic/1');
    await page.locator('#p2').waitFor({ timeout: 240000 });
    await sleep(1000);
    return page.evaluate(() => {
      const pane = document.querySelector('[data-scroll-pane="page"]');
      return {
        single: Math.round(document.querySelector('#p1').firstElementChild.getBoundingClientRect().width),
        double: Math.round(document.querySelector('#p2').firstElementChild.getBoundingClientRect().width),
        room: Math.round(document.querySelector('#p2').parentElement.getBoundingClientRect().width),
        sideways: Math.max(pane.scrollWidth - pane.clientWidth, document.documentElement.scrollWidth - window.innerWidth),
      };
    });
  };
  const usual = await widths();
  const said = (w) => `single ${w.single}, spread ${w.double}, room ${w.room}, sideways ${w.sideways}`;
  check(usual.single === 640, 'at the normal window size a single page is 640 wide', said(usual));
  check(usual.double === usual.room && usual.double > usual.single + 200, 'and the spread takes the whole width, well wider', said(usual));
  await page.screenshot({ path: (process.env.SPREAD_SHOT || 'Temp/bugs-spread.png').replace('.png', '-usual.png') });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.locator('button', { hasText: '[ FILL WINDOW ]' }).click();
  await sleep(800);
  const filled = await widths();
  check(filled.single === 640 && filled.double === filled.room && filled.double > 1400, 'with FILL WINDOW at 1920 the spread is more than twice a single page', said(filled));
  await page.screenshot({ path: process.env.SPREAD_SHOT || 'Temp/bugs-spread.png' });
  await page.setViewportSize({ width: 390, height: 800 });
  const narrow = await widths();
  check(narrow.double === narrow.single && narrow.sideways <= 0, 'at 390 wide both fill the screen and nothing scrolls sideways', said(narrow));
  await context.close();
}

/** Focus leaves whatever key has it, as a press elsewhere or Tab would. */
const leave = async (page) => {
  await page.evaluate(() => document.activeElement?.blur());
  await sleep(300);
};

/**
 * One ask-first key: a press only asks, leaving it forgets, a double-click is one press, the second press does it.
 * `untouched` is true while nothing has happened. A key that is gone counts as having acted.
 */
async function asksFirst(page, name, key, question, untouched, { inPlace = false } = {}) {
  const text = async () => ((await key.count()) === 0 ? 'gone' : (await key.innerText({ timeout: 5000 })).trim());
  const before = await text();
  await key.scrollIntoViewIfNeeded();
  const box = await key.boundingBox();
  await key.click();
  await sleep(700);
  check(await untouched(), `${name}: one press changes nothing`);
  if (inPlace && (await key.count()) > 0) {
    // The second press of a hand that has not moved: the same spot is still this key.
    const under = await key.evaluate((element, spot) => element.contains(document.elementFromPoint(spot.x, spot.y)), { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    check(under, `${name}: the key is still under the pointer`);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(sideways <= 0, `${name}: while it asks nothing scrolls sideways`, `${sideways}`);
  }
  const asked = await text();
  check(asked.toUpperCase() === question.toUpperCase(), `${name}: and the key now asks`, asked);
  if (!(await untouched())) return;
  await leave(page);
  check((await untouched()) && (await text()) === before, `${name}: leaving the key forgets it and keeps everything`, await text());
  await key.dblclick();
  await sleep(700);
  check(await untouched(), `${name}: a double-click does not confirm`);
  if (!(await untouched())) return;
  await leave(page);
  await key.click();
  await key.click();
  await sleep(900);
  check(!(await untouched()), `${name}: the second press does it`);
}

const at = () => new Date(Date.now() - 600000).toISOString();

async function remove(browser) {
  console.log('DELETES ASK FIRST');
  const playlist = { id: `${A.id}:KEEPME`, ownerId: A.id, name: 'KEEPME', createdAt: at(), items: [{ trackId: 'file:bugs-1', addedAt: at() }] };
  const context = await open(browser, [], { 'debaser.audio.library.v1': { [A.id]: { likes: [], playlists: [playlist] } } });
  const page = await context.newPage();
  await visit(page, '/forum?music=1');
  const row = page.locator('button', { hasText: 'KEEPME' }).first();
  await row.waitFor({ timeout: 240000 });
  await sleep(1500);
  await row.click();
  const others = page.locator('[data-library-others] li');
  await others.first().waitFor({ timeout: 60000 });
  const lists = async () => JSON.parse(await stored(page, 'debaser.audio.library.v1'))[A.id].playlists;
  await asksFirst(page, 'x on a file in a playlist', others.first().locator('button').last(), '[ TAKE OUT? ]', async () => (await lists())[0].items.length === 1);
  await asksFirst(page, 'x on a playlist', row.locator('xpath=following-sibling::button[1]'), '[ DELETE? ]', async () => (await lists()).length === 1);
  await context.close();

  // The same x inside the queue window's PLAYLISTS tab.
  const queueContext = await open(browser, [], { 'debaser.audio.library.v1': { [A.id]: { likes: [], playlists: [playlist] } } });
  const queuePage = await queueContext.newPage();
  await visit(queuePage, '/links?queues=playlists');
  const list = queuePage.locator('li[data-playlist="KEEPME"]');
  await list.locator('[data-playlist-open]').click({ timeout: 240000 });
  const item = list.locator('[data-playlist-item] button').first();
  await item.waitFor({ timeout: 60000 });
  await asksFirst(queuePage, "x in the queue's playlists", item, '[ TAKE OUT? ]', async () => JSON.parse(await stored(queuePage, 'debaser.audio.library.v1'))[A.id].playlists[0].items.length === 1);
  await queueContext.close();
}

async function wipes(browser) {
  console.log('WIPES ASK FIRST');
  const group = { id: 'grp:bugs', participants: [A.id, B.id], kind: 'group', name: 'BUGSGROUP', ownerId: A.id, createdAt: at(), updatedAt: at(), messages: [], readAt: {} };
  const context = await open(browser, [], { 'debaser.comms.mock.v2': { version: 2, threads: [group] } });
  const page = await context.newPage();

  await visit(page, '/discover?strict=any');
  const clearKey = page.locator('section[aria-label="Recipe"] button', { hasText: /^\[ CLEAR( IT\?)? \]$/ }).first();
  await clearKey.waitFor({ timeout: 240000 });
  await sleep(1500);
  await asksFirst(page, 'tag station CLEAR', clearKey, '[ CLEAR IT? ]', async () => page.url().includes('strict=any'));

  await visit(page, '/comms');
  const purge = page.locator('button', { hasText: /^\[ PURGE LOCAL COMMS\??/ }).first();
  await purge.waitFor({ timeout: 240000 });
  await sleep(1500);
  await asksFirst(page, 'PURGE LOCAL COMMS', purge, '[ PURGE LOCAL COMMS? ]', async () => (await stored(page, 'debaser.comms.mock.v2')).includes('BUGSGROUP'));

  await visit(page, '/account');
  await key(page, '[ EDIT PROFILE ]').click({ timeout: 240000 });
  await page.locator('button', { hasText: '[ CHAR' }).first().click();
  const shelfKey = page.locator('button', { hasText: '[ SAVED CHARACTERS ]' }).first();
  await shelfKey.waitFor({ timeout: 240000 });
  await page.locator('canvas').first().waitFor({ timeout: 120000 });
  await sleep(3000);
  await shelfKey.click();
  await page.locator('#character-save-name').fill('BUGSFIG');
  await page.locator('button', { hasText: '[ SAVE ]' }).last().click();
  await sleep(1000);
  const load = page.locator('li', { hasText: 'BUGSFIG' }).locator('button', { hasText: /LOAD/ }).first();
  await load.waitFor({ timeout: 15000 });
  const shelfOpen = async () => (await page.locator('#character-save-name').count()) > 0;
  await asksFirst(page, 'character shelf LOAD', load, '[ LOAD OVER THE BENCH? ]', shelfOpen);

  await visit(page, '/animate');
  await page.waitForFunction(() => window.__animate?.project && document.querySelector('[data-animate-stage]'), null, { timeout: 240000 });
  await sleep(1500);
  await page.keyboard.press('Control+,');
  await page.getByRole('button', { name: 'Change the key for PENCIL' }).click({ timeout: 60000 });
  await page.keyboard.press('j');
  await sleep(500);
  const remapped = async () => JSON.parse(await stored(page, 'debaser.animate.settings')).shortcuts['tool.pencil'] === 'j';
  check(await remapped(), 'animate: a key is remapped first');
  const reset = page.locator('button', { hasText: /^\[ ALL BACK TO START\??/ }).first();
  await asksFirst(page, 'animate ALL BACK TO START', reset, '[ ALL BACK TO START? ]', remapped);
  await context.close();
}

async function handover(browser) {
  console.log('COMMS HAND OVER ASKS FIRST');
  const group = { id: 'grp:bugs', participants: [A.id, B.id], kind: 'group', name: 'BUGSGROUP', ownerId: A.id, createdAt: at(), updatedAt: at(), messages: [], readAt: {} };
  const context = await open(browser, [], { 'debaser.comms.mock.v2': { version: 2, threads: [group] } });
  const page = await context.newPage();
  await visit(page, '/comms');
  await page.locator('button', { hasText: 'BUGSGROUP' }).first().click({ timeout: 240000 });
  await key(page, '[ HAND OVER ]').click({ timeout: 60000 });
  const owner = async () => JSON.parse(await stored(page, 'debaser.comms.mock.v2')).threads[0].ownerId;
  const name = page.locator('li', { hasText: 'HAND TO:' }).locator('xpath=following-sibling::li[1]').locator('button');
  await asksFirst(page, 'HAND OVER', name, `[ HAND THE GROUP TO ${B.name}? ]`, async () => (await owner()) === A.id);
  check((await owner()) === B.id, 'HAND OVER: the group is now theirs', await owner());
  await context.close();
}

async function waitingInvite(browser) {
  console.log('A WAITING INVITATION IS SHOWN, NOT ACCEPTED');
  const row = invite('inv-ask', 'tic-tac-toe', 'pending', B, A);
  const message = { id: 'm-ask', threadId: `dm:${A.id}|${B.id}`, authorId: B.id, body: 'A GAME?', createdAt: at(), event: { kind: 'invite', gameId: 'tic-tac-toe', inviteId: row.id } };
  const dm = { id: message.threadId, participants: [A.id, B.id], kind: 'dm', name: '', ownerId: null, createdAt: at(), updatedAt: at(), messages: [message], readAt: {} };
  const note = { id: 'note-ask', userId: A.id, kind: 'invite', actorId: B.id, actorName: B.name, threadId: null, threadTitle: 'TIC-TAC-TOE', body: 'A GAME?', gameId: 'tic-tac-toe', inviteId: row.id, recommendationId: null, createdAt: at(), readAt: null };
  const extra = { 'debaser.comms.mock.v2': { version: 2, threads: [dm] }, 'debaser.notifications.mock.v1': { version: 1, items: [note] } };

  const doors = {
    'its address': async (page) => {
      await visit(page, `/forum?invite=${row.id}`);
    },
    '[ OPEN ] in COMMS': async (page) => {
      await visit(page, '/comms');
      await page.locator('button', { hasText: B.name }).first().click({ timeout: 240000 });
      await key(page, '[ OPEN ]').click({ timeout: 60000 });
    },
    'the bell': async (page) => {
      await visit(page, '/forum');
      await sleep(2000);
      await page.locator('button[aria-label^="Notifications:"]').first().click({ timeout: 240000 });
      await page.getByText(/\[ (SEE INVITE|ACCEPT & PLAY) \]/).first().click({ timeout: 60000 });
    },
  };

  for (const [door, go] of Object.entries(doors)) {
    const context = await open(browser, [row], extra);
    const page = await context.newPage();
    await go(page);
    await page.getByText(/INVITATION|MATCH ::|ARCADE/).first().waitFor({ timeout: 240000 });
    await sleep(2500);
    const status = async () => JSON.parse(await stored(page, 'debaser.games.mock.v1')).invites.find((found) => found.id === row.id)?.status;
    check((await status()) === 'pending', `from ${door}: opening answers nothing`, await status());
    const panel = page.locator('[data-asked-invite]');
    const shown = (await panel.count()) === 1 && (await panel.locator('button', { hasText: '[ ACCEPT ]' }).count()) === 1 && (await panel.locator('button', { hasText: '[ DECLINE ]' }).count()) === 1;
    check(shown, `from ${door}: it is shown with ACCEPT and DECLINE`);
    if (shown && door === 'its address') {
      await panel.locator('button', { hasText: '[ DECLINE ]' }).click();
      await sleep(1200);
      check((await status()) === 'declined', 'DECLINE declines', await status());
      check((await page.getByText(`YOU DECLINED ${B.name}.`).count()) > 0, 'and says it was you who declined');
    }
    if (shown && door === '[ OPEN ] in COMMS') {
      await panel.locator('button', { hasText: '[ ACCEPT ]' }).click();
      await page.getByText(`MATCH :: ${B.name}`).waitFor({ timeout: 60000 });
      check((await status()) === 'accepted', 'ACCEPT accepts and opens the game', await status());
    }
    await context.close();
  }
}

async function docs(browser) {
  console.log('DOCS: COMMENT, REPLY AND VERSION ASK FIRST');
  const made = at();
  const doc = { id: 'doc-bugs0001', slug: null, title: 'BUGSDOC', summary: '', access: 'private', folderId: null, ownerId: A.id, ownerLabel: A.name, createdAt: made, createdByLabel: A.name, updatedAt: made, updatedByLabel: A.name, state: '', bodyText: '', boardThreadId: null };
  const note = (id, parentId, body) => ({ id, docId: doc.id, parentId, authorId: A.id, authorLabel: A.name, body, anchorFrom: null, anchorTo: null, quote: '', resolved: false, resolvedByLabel: null, createdAt: made });
  const version = { id: 'version-bugs1', docId: doc.id, name: 'KEPTCOPY', snippet: '', createdByLabel: A.name, createdAt: made, state: '' };
  const shelf = { version: 1, folders: [], docs: [doc], shares: [], comments: [note('comment-bugs1', null, 'A NOTE TO KEEP'), note('comment-bugs2', 'comment-bugs1', 'A REPLY TO KEEP')], versions: [version] };
  const context = await open(browser, [], { 'debaser.docs.mock.v1': shelf });
  const page = await context.newPage();
  await visit(page, `/docs/${doc.id}`);
  const card = page.locator('[data-comment-card="comment-bugs1"]');
  await card.waitFor({ timeout: 240000 });
  await sleep(2500);
  const kept = () => stored(page, 'debaser.docs.mock.v1');
  // The reply's DELETE comes first in the card, the comment's own after it.
  const deletes = card.locator('button', { hasText: /^\[ DELETE/ });
  await asksFirst(page, 'DELETE on a reply', deletes.first(), '[ DELETE IT? ]', async () => (await kept()).includes('comment-bugs2'), { inPlace: true });
  await sleep(800);
  await asksFirst(page, 'DELETE on a comment', deletes.last(), '[ DELETE IT? ]', async () => (await kept()).includes('comment-bugs1'), { inPlace: true });
  await key(page, '[ HISTORY ]').click();
  const removeKey = page.locator('li', { hasText: 'KEPTCOPY' }).locator('button', { hasText: /REMOVE/ });
  await removeKey.waitFor({ timeout: 60000 });
  await asksFirst(page, 'REMOVE on a saved version', removeKey, '[ REMOVE IT? ]', async () => (await kept()).includes('version-bugs1'), { inPlace: true });
  await context.close();
}

/** A made-up PDF whose pages say so, never a real book's text. */
function testPdf(pages = 4) {
  const objects = [];
  const add = (body) => objects.push(body) && objects.length;
  const catalog = add('');
  const tree = add('');
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const kids = [];
  for (let n = 1; n <= pages; n += 1) {
    const words = `BT /F1 24 Tf 30 200 Td (DEBASER TEST PAGE ${n}) Tj ET`;
    const content = add(`<< /Length ${words.length} >>\nstream\n${words}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 360 480] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objects[tree - 1] = `<< /Type /Pages /Kids [${kids.map((kid) => `${kid} 0 R`).join(' ')}] /Count ${pages} >>`;
  let out = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(out.length);
    out += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

async function bookmark(browser) {
  console.log('A BOOKMARK ASKS FIRST');
  const context = await open(browser, []);
  await context.route('**/api/web/book/**', (route) =>
    new URL(route.request().url()).pathname.endsWith('/epub') ? route.fulfill({ contentType: 'application/pdf', body: testPdf() }) : route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }),
  );
  const page = await context.newPage();
  await visit(page, '/read/books:OL1W-pg1');
  await page.locator('footer input[type="range"]:not([disabled])').waitFor({ timeout: 240000 });
  await sleep(1500);
  await page.locator('button', { hasText: /BOOKMARKS/ }).first().click();
  await page.locator('button', { hasText: '+ BOOKMARK THIS PAGE' }).click({ timeout: 60000 });
  const rows = page.locator('li', { has: page.locator('button', { hasText: '[ GO TO ]' }) });
  await rows.first().waitFor({ timeout: 30000 });
  await asksFirst(page, 'DELETE on a bookmark', rows.first().locator('button').last(), '[ DELETE IT? ]', async () => (await rows.count()) === 1, { inPlace: true });
  await context.close();
}

async function letter(browser) {
  console.log('TAKE OUT ON A LETTER ASKS FIRST');
  const context = await open(browser, []);
  const page = await context.newPage();
  // Mock letters live in the page's memory: made and read without a page load.
  await visit(page, `/profile/${A.id}`);
  const make = page.locator('[data-new-letter-key]');
  await make.waitFor({ timeout: 240000 });
  await sleep(2500);
  await make.click();
  await page.locator('#new-letter-name').fill('BUGSLETTER');
  await page.keyboard.press('Enter');
  await page.locator('input[aria-label="Link address"]').fill('https://example.org/', { timeout: 60000 });
  await page.locator('input[aria-label="Link title"]').fill('BUGSLINK');
  await key(page, '[ + ADD LINK ]').click();
  const thing = page.getByRole('button', { name: /BUGSLINK\. Open its details/ });
  await thing.waitFor({ timeout: 30000 });
  await sleep(800);
  await thing.click();
  const takeOut = page.locator('button', { hasText: /^\[ TAKE (IT )?OUT\??/ }).first();
  await takeOut.waitFor({ timeout: 30000 });
  await asksFirst(page, 'TAKE OUT on a letter', takeOut, '[ TAKE IT OUT? ]', async () => (await thing.count()) === 1, { inPlace: true });
  await context.close();
}

async function desk(browser) {
  console.log('THE DESK DOES NOT LAND ON THE QUEUE');
  const context = await open(browser, []);
  const page = await context.newPage();
  await visit(page, '/forum?queues=playlists');
  const queue = page.locator('[data-dock-window="queue"]');
  const over = page.locator('[data-dock-window="desk"]');
  await queue.waitFor({ timeout: 240000 });
  await over.waitFor({ timeout: 15000 }).catch(() => undefined);
  await sleep(1500);
  // Nine points across the queue window: whatever is on top at each is the queue's own.
  const covered = await queue.evaluate((element) => {
    const box = element.getBoundingClientRect();
    let hidden = 0;
    for (const x of [0.15, 0.5, 0.85]) for (const y of [0.15, 0.5, 0.85]) if (!element.contains(document.elementFromPoint(box.left + box.width * x, box.top + box.height * y))) hidden += 1;
    return hidden;
  });
  check(covered === 0, 'opened by its address, nothing sits on the queue window', `${covered} of 9 points covered`);
  check((await over.count()) === 0, 'and the DESK has not popped up');
  await queue.locator('[aria-label^="Close "]').first().click();
  await sleep(1500);
  await visit(page, '/forum');
  const came = await over.waitFor({ timeout: 60000 }).then(() => true, () => false);
  check(came, 'the next plain visit to the forum: the DESK still pops up that day');
  await context.close();

  // BUGS-3: a window left open from an earlier visit comes back on a plain /forum, and the desk keeps off it too.
  for (const [what, address, id] of [['the QUEUE window', '/forum?queues=playlists', 'queue'], ['MY MUSIC', '/forum?music=1', 'music'], ['the ARCADE', '/forum?arcade=1', 'arcade']]) {
    const later = await open(browser, []);
    const tab = await later.newPage();
    const left = tab.locator(`[data-dock-window="${id}"]`);
    const popped = tab.locator('[data-dock-window="desk"]');
    const waitForDesk = () => popped.waitFor({ timeout: 15000 }).then(() => true, () => false);
    await visit(tab, address);
    await left.waitFor({ timeout: 240000 });
    await waitForDesk();
    check((await popped.count()) === 0, `opened by its address, the DESK does not pop up over ${what}`);
    // As a new day: the desk has not been today, and the window is still open from before.
    await sleep(1500);
    await tab.evaluate(() => window.localStorage.removeItem('debaser.desk.opened-day.v1'));
    await visit(tab, '/forum');
    await left.waitFor({ timeout: 240000 });
    await waitForDesk();
    await sleep(1500);
    check((await popped.count()) === 0, `${what} left open from an earlier visit: a plain /forum, and the DESK does not pop up over it`);
    await left.locator('[aria-label^="Close "]').first().click();
    await sleep(1500);
    await visit(tab, '/forum');
    const back = await popped.waitFor({ timeout: 60000 }).then(() => true, () => false);
    check(back, `${what} closed: the next plain visit has the DESK again`);
    await later.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader'] });
  const parts = { rematch, clear, save, comic, spread, delete: remove, wipes, handover, invite: waitingInvite, docs, bookmark, letter, desk };
  for (const name of ONLY) {
    try {
      await parts[name](browser);
    } catch (error) {
      check(false, `${name} stopped`, String(error.message).split('\n').slice(0, 8).join(' | '));
    }
  }
  check(live === 0, 'nothing reached the live site', `${live} blocked`);
  await browser.close();
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
