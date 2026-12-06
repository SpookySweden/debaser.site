/*
 * CARDBOT LIVE, push 2 (SPEC-cardbot.md): a real browser against this folder's build (`next start` on :3214, after a build),
 * mock data, with the folder picker answered by a folder in the browser's private file system (the way
 * scripts/drive-see.cjs stubs it), so no real folder and no real game is involved. The fixture is the CC0 log in
 * app/lib/cardbot/fixtures/ (its README), written into that folder piece by piece as the game would.
 *
 *   node scripts/drive-cardbot-live.cjs [--pictures <dir>]      the states (about 4 minutes)
 *
 * States: no folder (CONNECT LOGS FOLDER and the setup steps), a picked folder with nothing in it, a launch folder with
 * no Power.log, the log half written (IN A MATCH), the rest (WAITING, one finished match, every line), a new launch
 * folder (read from its start), the log cut and restarted, a stretch of NUL bytes, a reload (connected again by itself,
 * no press: B1), NO NEW LOGS SINCE for a newest folder three days old after a quiet minute and not for today's, a
 * browser without the folder picker (the Chrome or Edge line), FORGET FOLDER. No console errors.
 *
 * A1 (the page hidden behind the game) is its own drive: scripts/drive-cardbot-a1.cjs.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { open, goto, capture, close, sleep } = require('./browser.cjs');

const PORT = 3214;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const args = process.argv.slice(2);
const PICTURES = args.includes('--pictures') ? args[args.indexOf('--pictures') + 1] : null;

const FIXTURE = path.join(__dirname, '..', 'app', 'lib', 'cardbot', 'fixtures', '186852_hearthstone_access_eoe.power.log');
// As the game writes it: Windows line ends, and the last line ended too (the published file stops without one).
const fixture = Buffer.concat([Buffer.from(fs.readFileSync(FIXTURE, 'latin1').replace(/\r?\n/g, '\r\n'), 'latin1'), Buffer.from('\r\n')]);
const LINES = 3664;

const two = (n) => String(n).padStart(2, '0');
function launchName(date) {
  return `Hearthstone_${date.getFullYear()}_${two(date.getMonth() + 1)}_${two(date.getDate())}_${two(date.getHours())}_${two(date.getMinutes())}_${two(date.getSeconds())}`;
}

async function up() {
  try {
    const r = await fetch(`${ORIGIN}/cardbot`, { signal: AbortSignal.timeout(3000) });
    return r.status < 500;
  } catch {
    return false;
  }
}

/* The private file system, from a page of the site. */
const write = (page, parts, name, bytes, append = false) =>
  page.evaluate(
    async ([where, file, b64, more]) => {
      let dir = await navigator.storage.getDirectory();
      for (const part of where) dir = await dir.getDirectoryHandle(part, { create: true });
      const handle = await dir.getFileHandle(file, { create: true });
      const size = more ? (await handle.getFile()).size : 0;
      const writing = await handle.createWritable({ keepExistingData: more });
      if (more) await writing.seek(size);
      const text = atob(b64);
      const out = new Uint8Array(text.length);
      for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
      await writing.write(out);
      await writing.close();
    },
    [parts, name, Buffer.from(bytes).toString('base64'), append],
  );
const makeFolder = (page, parts) =>
  page.evaluate(async (where) => {
    let dir = await navigator.storage.getDirectory();
    for (const part of where) dir = await dir.getDirectoryHandle(part, { create: true });
  }, parts);
const clearAll = (page) =>
  page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
  });

const live = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('[data-cardbot-live]');
    if (box === null) return null;
    return {
      state: box.getAttribute('data-cardbot-live'),
      kind: box.getAttribute('data-live-kind'),
      finished: Number(box.getAttribute('data-live-finished')),
      lines: Number(box.getAttribute('data-live-lines')),
      refused: Number(box.getAttribute('data-live-refused')),
      line: document.querySelector('[data-cardbot-connection]')?.textContent ?? '',
      key: document.querySelector('[data-cardbot-key]')?.getAttribute('data-cardbot-key') ?? null,
      steps: document.querySelector('[data-cardbot-setup-steps]') !== null,
    };
  });

async function until(page, what, test, timeout = 20000) {
  const end = Date.now() + timeout;
  let last = null;
  while (Date.now() < end) {
    last = await live(page);
    if (last !== null && test(last)) return last;
    await sleep(250);
  }
  throw new Error(`${what}: not reached in ${timeout} ms; last ${JSON.stringify(last)}`);
}

const STUB = () => {
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(window.pickThis ?? 'picked', { create: true });
};

async function openLive(page) {
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="live"]' });
  await page.locator('[data-cardbot-tab="live"]').click();
  await page.locator('[data-cardbot-live]').waitFor({ timeout: 10000 });
}

async function press(page, key, pick = null) {
  if (pick !== null) await page.evaluate((name) => (window.pickThis = name), pick);
  await page.locator(`[data-cardbot-key="${key}"]`).click();
}

async function states(session) {
  const { page, context, log } = session;
  const seen = [];
  const note = (what, it) => {
    seen.push(`${what}: ${it.state} | ${it.line}`);
    console.log(`ok   ${what}: ${it.line}`);
  };
  const shoot = async (name) => {
    if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, name) });
  };
  await openLive(page);
  await clearAll(page);
  await openLive(page);

  let it = await until(page, 'no folder', (s) => s.kind === 'none');
  assert.equal(it.key, 'CONNECT LOGS FOLDER');
  assert.ok(it.steps, 'the setup steps by hand show with no folder');
  note('no folder', it);
  await page.locator('[data-cardbot-setup-steps] summary').click();
  await shoot('1-no-folder.png');

  await press(page, 'CONNECT LOGS FOLDER', 'picked');
  it = await until(page, 'picked, nothing in it', (s) => s.kind === 'empty');
  assert.match(it.line, /NO HEARTHSTONE LOGS IN picked YET/);
  note('picked, nothing in it', it);

  const now = new Date();
  const first = launchName(new Date(now.getTime() - 60 * 60 * 1000));
  await makeFolder(page, ['picked', first]);
  it = await until(page, 'a launch folder with no Power.log', (s) => s.kind === 'no-log');
  assert.match(it.line, new RegExp(`${first} HAS NO Power\\.log`));
  note('launch folder, no log', it);

  const half = Math.floor(fixture.length * 0.4);
  await write(page, ['picked', first], 'Power.log', fixture.subarray(0, half));
  it = await until(page, 'half a match', (s) => s.state === 'in-match');
  assert.match(it.line, new RegExp(`^CONNECTED: ${first}, Power\\.log \\d+ KB, IN A MATCH$`));
  note('half a match', it);
  await shoot('2-in-a-match.png');

  await write(page, ['picked', first], 'Power.log', fixture.subarray(half), true);
  it = await until(page, 'the match finished', (s) => s.state === 'waiting' && s.finished === 1);
  assert.equal(it.lines, LINES);
  note('the match finished', it);
  await shoot('3-waiting.png');

  const second = launchName(new Date(now.getTime() - 5 * 60 * 1000));
  await write(page, ['picked', second], 'Power.log', fixture.subarray(0, 50000));
  it = await until(page, 'a new launch folder', (s) => s.line.includes(second) && s.state === 'in-match');
  assert.equal(it.finished, 0, 'counted afresh in the new log');
  note('new launch folder', it);

  // Cut and started again: shorter than what was read.
  await write(page, ['picked', second], 'Power.log', Buffer.from('D 09:00:00.0000000 GameState.DebugPrintGame() - BuildNumber=1\r\n'));
  it = await until(page, 'the log cut and restarted', (s) => s.line.includes(second) && s.state === 'waiting');
  note('log cut and restarted', it);

  // A stretch of NUL bytes, then a whole match.
  await write(page, ['picked', second], 'Power.log', Buffer.alloc(300000), true);
  await write(page, ['picked', second], 'Power.log', fixture, true);
  it = await until(page, 'NUL bytes then a match', (s) => s.line.includes(second) && s.finished === 1);
  note('NUL bytes, then a match', it);

  // Back by itself after a reload: no press (B1).
  await openLive(page);
  it = await until(page, 'reconnected by itself', (s) => s.kind === 'connected' && s.finished === 1);
  assert.equal(it.key, null);
  note('reload: connected by itself', it);
  const kept = await page.evaluate(
    () =>
      new Promise((done) => {
        const request = indexedDB.open('debaser-cardbot');
        request.onsuccess = () => {
          const keys = request.result.transaction('logs-folder').objectStore('logs-folder').getAllKeys();
          keys.onsuccess = () => done(keys.result);
        };
      }),
  );
  assert.deepEqual(kept, ['signed-out'], 'kept under this account\'s key only');
  console.log(`ok   kept in its own store, keyed: ${JSON.stringify(kept)}`);

  // NO NEW LOGS SINCE: a newest folder three days old, after a quiet minute; today's never.
  const old = launchName(new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000));
  await write(page, ['picked-old', old], 'Power.log', fixture);
  await page.locator('[data-cardbot-forget]').click();
  await until(page, 'forgotten', (s) => s.kind === 'none');
  await press(page, 'CONNECT LOGS FOLDER', 'picked-old');
  it = await until(page, 'an old folder before the quiet minute', (s) => s.kind === 'connected');
  assert.equal(it.state, 'waiting', 'not stale before a quiet minute');
  it = await until(page, 'NO NEW LOGS SINCE', (s) => s.state === 'stale', 90000);
  assert.match(it.line, /^NO NEW LOGS SINCE \d{4}-\d{2}-\d{2}: IF YOU'VE PLAYED SINCE, RUN RUN-ME-hearthstone-logs AGAIN WITH HEARTHSTONE CLOSED\.$/);
  note('three days old, a quiet minute', it);
  await shoot('4-no-new-logs.png');
  await page.locator('[data-cardbot-forget]').click();
  await press(page, 'CONNECT LOGS FOLDER', 'picked');
  await sleep(70000);
  it = await live(page);
  assert.equal(it.state, 'waiting', `today's folder after a quiet minute is not stale: ${it.line}`);
  note("today's folder, a quiet minute", it);

  // A browser without the folder picker.
  const other = await context.newPage();
  await other.addInitScript(() => {
    delete window.showDirectoryPicker;
    delete Window.prototype.showDirectoryPicker;
  });
  await openLive(other);
  it = await until(other, 'no folder picker', (s) => s.kind === 'unsupported');
  assert.equal(it.key, null);
  note('no folder picker', it);
  if (PICTURES !== null) await capture(other, { out: path.join(PICTURES, '5-no-picker.png') });
  await other.close();

  await page.locator('[data-cardbot-forget]').click();
  it = await until(page, 'forgotten', (s) => s.kind === 'none');
  note('FORGET FOLDER', it);

  const errors = [...log.errors, ...log.console.filter((m) => m.type === 'error').map((m) => m.text)];
  assert.deepEqual(errors, [], 'no console errors');
  console.log('ok   no console errors');
  return seen;
}

(async () => {
  const server = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { stdio: 'ignore' });
  let session = null;
  try {
    for (let i = 0; i < 40 && !(await up()); i += 1) await sleep(1000);
    if (!(await up())) throw new Error(`nothing serving ${ORIGIN}`);
    session = await open({ size: [1366, 900] });
    await session.context.addInitScript(STUB);
    await states(session);
    console.log(`drive-cardbot-live: states passed`);
  } catch (error) {
    console.log(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (session !== null) await close(session);
    server.kill();
  }
})();
