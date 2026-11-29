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
 *   node scripts/drive-bugs.cjs --base http://localhost:<port> [--only rematch,clear,save,comic,spread,delete,wipes,handover,invite]
 *   SPREAD_SHOT=<file> keeps the picture of the reader somewhere else than Temp/bugs-spread.png.
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3341');
const ONLY = opt('--only', 'rematch,clear,save,comic,spread,delete,wipes,handover,invite').split(',');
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
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
async function asksFirst(page, name, key, question, untouched) {
  const text = async () => ((await key.count()) === 0 ? 'gone' : (await key.innerText({ timeout: 5000 })).trim());
  const before = await text();
  await key.click();
  await sleep(700);
  check(await untouched(), `${name}: one press changes nothing`);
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

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader'] });
  const parts = { rematch, clear, save, comic, spread, delete: remove, wipes, handover, invite: waitingInvite };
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
