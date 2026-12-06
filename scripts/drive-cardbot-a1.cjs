/*
 * CARDBOT LIVE, push 2, A1 (SPEC-cardbot.md): does LIVE keep reading the log while its page is hidden, as it is behind the
 * game? A real headless browser (Chrome, or Edge where there is no Chrome: SERVER) against this folder's build
 * (`next start` on :3214, after a build), mock data, the folder picker answered by a folder in the browser's private file
 * system, and the CC0 match in app/lib/cardbot/fixtures/ written into it piece by piece by a second page (the "game").
 *
 *   node scripts/drive-cardbot-a1.cjs --half covered   [--minutes 7.5]   CARDBOT's tab covered by the game's tab
 *   node scripts/drive-cardbot-a1.cjs --half minimised [--minutes 7.5]   CARDBOT's window minimised, the game in its own
 *
 * Two halves of about 7.5 minutes each, two heavy-steps (the fleet's turn is under 10 minutes): together the 15 minutes the
 * plan names. Each half replays the whole match while hidden and passes only if the page really reported hidden for all of
 * it, LIVE's line count grew at least three times while hidden, and it ends with exactly one finished match and every line,
 * still hidden, with no console errors.
 *
 * Why not Playwright (scripts/browser.cjs): a Playwright page reports `visible` whatever covers or minimises it, even with
 * its background switches left out and focus emulation off (probed 2026-12-06 on the GAMING PC), and it starts the browser
 * with background throttling off. So this drive starts the browser itself, with no switches of that kind, and speaks the
 * DevTools protocol over the debug port; a plain headless browser reports a covered tab and a minimised window as hidden
 * (probed the same day on SERVER).
 */
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { findChrome } = require('./browser.cjs');

const PORT = 3214;
const DEBUG_PORT = 9334;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const args = process.argv.slice(2);
const HALF = args[args.indexOf('--half') + 1];
const MINUTES = Number(args[args.indexOf('--minutes') + 1]) || 7.5;
if (HALF !== 'covered' && HALF !== 'minimised') {
  console.log('FAIL say --half covered or --half minimised');
  process.exit(1);
}

const FIXTURE = path.join(__dirname, '..', 'app', 'lib', 'cardbot', 'fixtures', '186852_hearthstone_access_eoe.power.log');
// As the game writes it: Windows line ends, and the last line ended too (the published file stops without one).
const fixture = Buffer.concat([Buffer.from(fs.readFileSync(FIXTURE, 'latin1').replace(/\r?\n/g, '\r\n'), 'latin1'), Buffer.from('\r\n')]);
const LINES = 3664;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const two = (n) => String(n).padStart(2, '0');
const launchName = (d) =>
  `Hearthstone_${d.getFullYear()}_${two(d.getMonth() + 1)}_${two(d.getDate())}_${two(d.getHours())}_${two(d.getMinutes())}_${two(d.getSeconds())}`;

async function up(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return r.status < 500;
  } catch {
    return false;
  }
}

/* The DevTools protocol over one socket, sessions flattened. */
function devtools(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    } else if (msg.method) for (const listen of listeners) listen(msg);
  };
  const ready = new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error('the debug socket would not open'));
  });
  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      id += 1;
      waiting.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  return { ready, send, on: (listen) => listeners.push(listen), close: () => ws.close() };
}

/* One page: evaluate an expression (a promise is awaited), with or without a user gesture. */
function pageOf(cdp, sessionId) {
  return async (expression, gesture = false) => {
    const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: gesture }, sessionId);
    if (r.exceptionDetails) throw new Error(`in the page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
}

const STUB = `window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(window.pickThis ?? 'picked', { create: true });`;

const LIVE = `(() => {
  const box = document.querySelector('[data-cardbot-live]');
  if (box === null) return null;
  return {
    kind: box.getAttribute('data-live-kind'),
    finished: Number(box.getAttribute('data-live-finished')),
    lines: Number(box.getAttribute('data-live-lines')),
    refused: Number(box.getAttribute('data-live-refused')),
    line: document.querySelector('[data-cardbot-connection]')?.textContent ?? '',
    seen: document.visibilityState,
  };
})()`;

async function until(run, what, test, timeout = 20000) {
  const end = Date.now() + timeout;
  let last = null;
  while (Date.now() < end) {
    last = await run(LIVE);
    if (last !== null && test(last)) return last;
    await sleep(250);
  }
  throw new Error(`${what}: not reached in ${timeout} ms; last ${JSON.stringify(last)}`);
}

const writeExpression = (parts, name, bytes, append) => `(async () => {
  let dir = await navigator.storage.getDirectory();
  for (const part of ${JSON.stringify(parts)}) dir = await dir.getDirectoryHandle(part, { create: true });
  const handle = await dir.getFileHandle(${JSON.stringify(name)}, { create: true });
  const size = ${append} ? (await handle.getFile()).size : 0;
  const writing = await handle.createWritable({ keepExistingData: ${append} });
  if (${append}) await writing.seek(size);
  const text = atob(${JSON.stringify(Buffer.from(bytes).toString('base64'))});
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  await writing.write(out);
  await writing.close();
  return true;
})()`;

const CLEAR = `(async () => {
  const root = await navigator.storage.getDirectory();
  for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
  return true;
})()`;

async function waitForSelector(run, selector, timeout = 30000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await run(`document.querySelector(${JSON.stringify(selector)}) !== null`)) return;
    await sleep(250);
  }
  throw new Error(`${selector} never appeared`);
}

async function a1(cdp) {
  const errors = [];
  const pages = (await cdp.send('Target.getTargets')).targetInfos.filter((t) => t.type === 'page');
  const cardbot = pages[0].targetId;
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: cardbot, flatten: true });
  cdp.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  });
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: STUB }, sessionId);
  const run = pageOf(cdp, sessionId);

  const openLive = async () => {
    await cdp.send('Page.navigate', { url: `${ORIGIN}/cardbot` }, sessionId);
    await sleep(1500);
    await waitForSelector(run, '[data-cardbot-tab="live"]');
    // The tab is in the server's HTML before the page is live: press until the LIVE view answers.
    for (let i = 0; i < 30; i += 1) {
      await run(`document.querySelector('[data-cardbot-tab="live"]').click()`, true);
      if (await run(`document.querySelector('[data-cardbot-live]') !== null`)) return;
      await sleep(1000);
    }
    throw new Error('[data-cardbot-live] never appeared after 30 presses of the LIVE tab');
  };
  await openLive();
  await run(CLEAR);
  await openLive();
  const folder = launchName(new Date());
  await run(writeExpression(['picked', folder], 'Power.log', Buffer.alloc(0), false));
  await waitForSelector(run, '[data-cardbot-key="CONNECT LOGS FOLDER"]');
  await run(`window.pickThis = 'picked'; document.querySelector('[data-cardbot-key="CONNECT LOGS FOLDER"]').click()`, true);
  await until(run, 'connected', (s) => s.kind === 'connected');
  // Every change LIVE makes, with whether the page was hidden then (written by the page itself).
  await run(`(() => {
    window.__seen = [];
    const box = document.querySelector('[data-cardbot-live]');
    new MutationObserver(() => window.__seen.push({ at: Date.now(), lines: Number(box.getAttribute('data-live-lines')), seen: document.visibilityState }))
      .observe(box, { attributes: true });
    return true;
  })()`);

  // The "game": a page of the site (the private file system is the site's), in CARDBOT's window over its tab, or in a
  // window of its own while CARDBOT's is minimised.
  const { targetId: game } = await cdp.send('Target.createTarget', { url: `${ORIGIN}/manifest.webmanifest`, newWindow: HALF === 'minimised' });
  const { sessionId: gameSession } = await cdp.send('Target.attachToTarget', { targetId: game, flatten: true });
  const gameRun = pageOf(cdp, gameSession);
  await sleep(1500);
  if (HALF === 'covered') {
    await cdp.send('Target.activateTarget', { targetId: game });
  } else {
    const { windowId } = await cdp.send('Browser.getWindowForTarget', { targetId: cardbot });
    await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } });
  }
  await sleep(1000);
  const from = Date.now();
  const startSeen = await run('document.visibilityState');
  console.log(`     ${HALF}: the page reports ${startSeen}`);
  assert.equal(startSeen, 'hidden', `${HALF}: the page is hidden`);

  const pieces = Math.round(MINUTES * 6);
  const each = Math.ceil(fixture.length / pieces);
  for (let i = 0; i < pieces; i++) {
    await gameRun(writeExpression(['picked', folder], 'Power.log', fixture.subarray(i * each, (i + 1) * each), true));
    await sleep(10000);
  }
  const end = await until(run, 'one finished match, every line', (s) => s.finished === 1 && s.lines === LINES, 60000);
  const after = await run(`({ seen: document.visibilityState, log: window.__seen })`);
  assert.equal(after.seen, 'hidden', 'read to the end while still hidden');
  const shown = after.log.filter((m) => m.at >= from && m.seen !== 'hidden');
  assert.deepEqual(shown, [], 'never shown during the half');
  const counts = new Set(after.log.filter((m) => m.at >= from && m.seen === 'hidden').map((m) => m.lines));
  assert.ok(counts.size >= 3, `LIVE kept reading while hidden: ${counts.size} line counts seen`);
  assert.deepEqual(errors, [], 'no console errors');
  console.log(
    `ok   A1 ${HALF}: ${MINUTES} minutes hidden, ${pieces} pieces written by the game; ${counts.size} line counts seen while hidden; ended with ${end.finished} finished match, ${end.lines} lines, ${end.refused} refused reads tried again; no console errors`,
  );
}

(async () => {
  const server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '-p', String(PORT)], { stdio: 'ignore' });
  const profile = path.resolve(`Temp/cardbot-a1-profile-${Date.now()}`);
  let browser = null;
  let cdp = null;
  try {
    for (let i = 0; i < 40 && !(await up(`${ORIGIN}/cardbot`)); i += 1) await sleep(1000);
    if (!(await up(`${ORIGIN}/cardbot`))) throw new Error(`nothing serving ${ORIGIN}`);
    browser = spawn(
      findChrome(),
      [`--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1366,900', `--remote-debugging-port=${DEBUG_PORT}`, 'about:blank'],
      { stdio: 'ignore' },
    );
    let version = null;
    for (let i = 0; i < 50 && version === null; i += 1) {
      try {
        version = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)).json();
      } catch {
        await sleep(300);
      }
    }
    if (version === null) throw new Error(`the browser never opened its debug port ${DEBUG_PORT}`);
    console.log(`     browser: ${version.Browser}`);
    cdp = devtools(version.webSocketDebuggerUrl);
    await cdp.ready;
    await a1(cdp);
    console.log(`drive-cardbot-a1: ${HALF} passed`);
  } catch (error) {
    console.log(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (cdp !== null) cdp.close();
    for (const child of [browser, server]) {
      if (child === null) continue;
      try {
        execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } catch {
        /* already gone */
      }
    }
    await sleep(1000);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    } catch {
      /* the browser still holds a file: Temp/ is swept */
    }
  }
})();
