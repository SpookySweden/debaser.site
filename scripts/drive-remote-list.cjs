#!/usr/bin/env node
/*
 * DRIVE-REMOTE-LIST: REMOTE's list asks again when it is opened, and says when THE PC is not answering (Luke,
 * 2026-11-29, to "Should the REMOTE list ask again every time you press it, and show "THE PC :: NOT ANSWERING RIGHT
 * NOW: TRY AGAIN" instead of silently leaving the PC out?": "Yes, fix it (Recommended)").
 *
 *   node scripts/drive-remote-list.cjs [--port 3393] [--pc-port 8496] [--server-port 8497] [--console]
 *
 * Everything runs on 127.0.0.1 and stops at the end: the local dev server on mock data, opened for a drive
 * (SCREENS_DEV_OPEN=1), and two pretend engines that answer only /settings: THE SERVER's always answers (so the page
 * knows it is the owner's), THE PC's answers or goes silent (holds the ask with no answer, as a busy or asleep PC
 * does, so the site's own two-second limit runs out). Nothing is connected: no choice is pressed.
 *
 * What it proves, from the page a hidden Edge shows:
 *   a. THE PC answering: REMOTE's list has THE PC.
 *   b. THE PC silent: pressing REMOTE again (no reload) asks again, and the list says
 *      [ THE PC :: NOT ANSWERING RIGHT NOW: TRY AGAIN ] where THE PC was.
 *   c. THE PC answering again: pressing that line asks again (ASKING IT AGAIN while it waits) and THE PC is listed.
 */
'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const ROOT = path.join(__dirname, '..');
const NEXT = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = Number(opt('--port', '3393'));
const PC_PORT = Number(opt('--pc-port', '8496'));
const SERVER_PORT = Number(opt('--server-port', '8497'));
const BASE = `http://localhost:${PORT}`;
const VIEW = { width: 1440, height: 900 };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const results = [];
const pass = (what, seen) => {
  results.push(what);
  console.log(`  ok    ${what}${seen ? `\n        ${seen}` : ''}`);
};

function answering(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    const done = (yes) => { socket.destroy(); resolve(yes); };
    socket.setTimeout(700);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function waitFor(test, ms, every = 100) {
  const began = Date.now();
  for (;;) {
    const value = await test();
    if (value) return value;
    if (Date.now() - began > ms) return null;
    await sleep(every);
  }
}

/* --- the pretend engines ------------------------------------------------------------------------- */

const SETTINGS = { width: 1920, height: 1080, fps: 60, bitrate_kbps: 8000 };
/** An engine that answers /settings, or (silent) holds every ask without a word until it is told to answer again. */
function pretendEngine(port) {
  const engine = { silent: false, asked: 0, held: [] };
  engine.server = http.createServer((request, response) => {
    engine.asked += 1;
    if (engine.silent) {
      engine.held.push(response);
      return;
    }
    if (!request.url.startsWith('/settings')) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(SETTINGS));
  });
  engine.listen = () => new Promise((resolve, reject) => engine.server.once('error', reject).listen(port, '127.0.0.1', resolve));
  engine.close = () => {
    for (const held of engine.held) held.destroy();
    engine.server.closeAllConnections?.();
    return new Promise((resolve) => engine.server.close(() => resolve()));
  };
  return engine;
}

/* --- the site ------------------------------------------------------------------------------------ */

let site = null;
function stopTree(child) {
  if (!child || child.exitCode !== null || child.pid === undefined) return;
  try {
    execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  } catch {
    child.kill();
  }
}
process.on('exit', () => stopTree(site));

async function startSite() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
    NEXT_PUBLIC_AUTH_BACKEND: 'mock',
    SCREENS_ENGINE_URL: `http://127.0.0.1:${PC_PORT}`,
    SCREENS_SERVER_ENGINE_URL: `http://127.0.0.1:${SERVER_PORT}`,
    SCREENS_ENGINE_TOKEN: '',
    SCREENS_SERVER_ENGINE_TOKEN: '',
    SCREENS_OWNER_ID: '',
    SCREENS_DEV_OPEN: '1',
    SCREENS_RDP_SECRET: '',
  };
  for (const name of switches) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  delete env.NODE_ENV;
  const child = spawn(process.execPath, [NEXT, 'dev', '-p', String(PORT)], { cwd: ROOT, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let text = '';
  child.stdout.on('data', (chunk) => { text += chunk; });
  child.stderr.on('data', (chunk) => { text += chunk; });
  site = child;
  const answered = await waitFor(async () => {
    if (child.exitCode !== null) throw new Error(`the dev server stopped: ${text.split(/\r?\n/).slice(-4).join(' | ')}`);
    try {
      return (await fetch(`${BASE}/api/screens/host`, { signal: AbortSignal.timeout(60000) })).status === 200;
    } catch {
      return false;
    }
  }, 180000, 500);
  if (!answered) throw new Error(`the dev server never answered on ${BASE}`);
}

/* --- the page ------------------------------------------------------------------------------------ */

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
  } catch {}
  window.__hostAsks = 0;
  window.__hostAnswers = [];
  const began = performance.now();
  const realFetch = window.fetch;
  window.fetch = (...a) => {
    const address = String(a[0] && a[0].url ? a[0].url : a[0]);
    if (!address.includes('/api/screens/host')) return realFetch(...a);
    window.__hostAsks += 1;
    const asked = Math.round(performance.now() - began);
    return realFetch(...a).then((response) => {
      response.clone().text().then((text) => window.__hostAnswers.push({ address, asked, took: Math.round(performance.now() - began) - asked, status: response.status, available: text.includes('"available":true') }), () => undefined);
      return response;
    }, (error) => {
      window.__hostAnswers.push({ address, asked, failed: String(error) });
      throw error;
    });
  };
})()`;

async function openRoom(page) {
  await page.goto(`${BASE}/stream`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.mouse.move(300, 300);
  await page.waitForSelector('[data-cytube-go-live]', { timeout: 180000 });
  await sleep(1200);
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  const first = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if (await first.count()) await first.first().click().catch(() => undefined);
  const pictureShown = () => page.locator('[data-dock-window="stream"] [data-room-picture]').first().isVisible().catch(() => false);
  if (!(await pictureShown())) {
    const folded = page.locator('[data-room-shelf-key] button, [data-own-room-door] button');
    if (await folded.count()) await folded.first().click();
    else {
      await page.locator('[data-cytube-go-live]').click();
      const opened = await waitFor(async () => (await page.locator('[data-go-live-window], [data-dock-window="stream"]').count()) > 0, 60000);
      assert.ok(opened, 'GO LIVE opened something');
      if (await page.locator('[data-go-live-window]').count()) {
        await page.locator('[data-go-live-window] [data-room-privacy="private"]').click();
        await page.locator('[data-go-live-window] [data-go-live-start]').click();
      }
    }
  }
  await page.waitForSelector('[data-dock-window="stream"] [data-room-picture]', { timeout: 60000 });
  await sleep(1000);
  const join = page.locator('[data-dock-window="stream"]').getByRole('button', { name: '[ JOIN ]' });
  if (await join.count()) await join.first().click();
  if (await page.locator('[data-room-settings]').count()) {
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-room-settings]') === null, null, { timeout: 5000 }).catch(() => undefined);
  }
  await page.waitForSelector('[data-dock-window="stream"] [data-screen-toggle]', { timeout: 30000 });
}

/** What REMOTE's list shows now: THE PC listed, its NOT ANSWERING line (and which), THE SERVER, the words. */
const listSeen = (page) =>
  page.evaluate(() => {
    const menu = document.querySelector('[data-dock-window="stream"] [data-remote-choices]');
    if (!menu) return { open: false };
    const line = menu.querySelector('[data-remote-pc-line]');
    return {
      open: true,
      pc: menu.querySelector('[data-remote-choice="engine"]') !== null,
      server: menu.querySelector('[data-remote-choice="engine-server"]') !== null,
      line: line ? line.getAttribute('data-remote-pc-line') : null,
      lineWords: line ? line.textContent.trim() : null,
      lineDisabled: line ? line.disabled : null,
      asks: window.__hostAsks,
    };
  });

const remoteKey = (page) => page.locator('[data-dock-window="stream"] [data-screen-toggle]').first();

let pc = null;
let server = null;

async function main() {
  for (const port of [PORT, PC_PORT, SERVER_PORT]) {
    if (await answering(port)) throw new Error(`something already answers on ${port}: stop it, or pick other ports`);
  }
  pc = pretendEngine(PC_PORT);
  server = pretendEngine(SERVER_PORT);
  await pc.listen();
  await server.listen();
  console.log(`drive-remote-list: pretend engines on ${PC_PORT} (THE PC) and ${SERVER_PORT} (THE SERVER); starting the dev server on ${PORT}`);
  await startSite();

  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  try {
    // The dev server builds the room on first sight, which on a busy machine takes minutes and holds back every answer
    // meanwhile (a first run once saw none for 15 s): a throwaway tab opens it first, so the drive times the site, not
    // the build.
    const warm = await browser.newContext({ viewport: VIEW, screen: VIEW, deviceScaleFactor: 1 });
    await warm.addInitScript(SEED);
    const warmPage = await warm.newPage();
    await openRoom(warmPage);
    await warmPage.locator('[data-dock-window="stream"] [data-screen-toggle]').first().click();
    await waitFor(async () => (await warmPage.evaluate(() => window.__hostAnswers.length)) >= 4, 120000, 250);
    await warm.close();
    console.log(`        the room built and answering (THE PC's pretend engine asked ${pc.asked} time(s) so far)`);

    const context = await browser.newContext({ viewport: VIEW, screen: VIEW, deviceScaleFactor: 1 });
    await context.addInitScript(SEED);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    if (args.includes('--console')) page.on('console', (message) => console.log(`        [page] ${message.text()}`));
    await openRoom(page);
    const answersAtOpen = await page.evaluate(() => window.__hostAnswers.slice());
    console.log(`        the room's own asks, before REMOTE is pressed: ${JSON.stringify(answersAtOpen)}`);

    /* a. THE PC answering: listed */
    await remoteKey(page).click();
    const a = await waitFor(async () => {
      const seen = await listSeen(page);
      return seen.open && seen.pc && seen.server ? seen : null;
    }, 30000);
    assert.ok(a, `THE PC answering: REMOTE's list has THE PC (saw ${JSON.stringify(await listSeen(page))}; answers ${JSON.stringify(await page.evaluate(() => window.__hostAnswers))})`);
    assert.equal(a.line, null, 'and no NOT ANSWERING line');
    pass('a. THE PC answering: REMOTE\'s list has THE PC (and THE SERVER), no NOT ANSWERING line', JSON.stringify(a));

    /* b. THE PC silent: pressing REMOTE again asks again and says so */
    await remoteKey(page).click();
    await page.waitForSelector('[data-dock-window="stream"] [data-remote-choices]', { state: 'detached', timeout: 5000 });
    pc.silent = true;
    const pcAskedBefore = pc.asked;
    const asksBefore = (await page.evaluate(() => window.__hostAsks));
    await remoteKey(page).click();
    const b = await waitFor(async () => {
      const seen = await listSeen(page);
      return seen.open && seen.line === 'not-answering' ? seen : null;
    }, 15000);
    assert.ok(b, `THE PC silent: the list says it is not answering (saw ${JSON.stringify(await listSeen(page))})`);
    assert.equal(b.pc, false, 'THE PC is no longer a choice');
    assert.equal(b.server, true, 'THE SERVER still is');
    assert.equal(b.lineWords, '[ THE PC :: NOT ANSWERING RIGHT NOW: TRY AGAIN ]', "Luke's words");
    assert.ok(b.asks >= asksBefore + 2, `opening the list asked the site again for both machines (${asksBefore} -> ${b.asks})`);
    assert.ok(pc.asked > pcAskedBefore, 'and the site asked THE PC\'s engine, which said nothing');
    pass('b. THE PC silent: REMOTE pressed again (no reload) asks again; the list shows [ THE PC :: NOT ANSWERING RIGHT NOW: TRY AGAIN ] in its place', JSON.stringify(b));

    /* c. THE PC answering again: TRY AGAIN asks, says it is asking, and THE PC is listed */
    pc.silent = false;
    for (const held of pc.held.splice(0)) held.destroy();
    // The engine waits a little before answering this time, so the ASKING line can be seen.
    const answerLater = pc.server.listeners('request')[0];
    pc.server.removeAllListeners('request');
    pc.server.on('request', (request, response) => setTimeout(() => answerLater(request, response), 900));
    await page.locator('[data-dock-window="stream"] [data-remote-pc-line]').click();
    const asking = await waitFor(async () => {
      const seen = await listSeen(page);
      return seen.line === 'asking' ? seen : null;
    }, 3000, 30);
    assert.ok(asking, `pressed, the line says it is asking again (saw ${JSON.stringify(await listSeen(page))})`);
    assert.equal(asking.lineWords, '[ THE PC :: ASKING IT AGAIN ]');
    assert.equal(asking.lineDisabled, true, 'and cannot be pressed twice meanwhile');
    const c = await waitFor(async () => {
      const seen = await listSeen(page);
      return seen.open && seen.pc && seen.line === null ? seen : null;
    }, 15000);
    assert.ok(c, `THE PC answering again: listed (saw ${JSON.stringify(await listSeen(page))})`);
    pass('c. TRY AGAIN: the line says [ THE PC :: ASKING IT AGAIN ] (not pressable), then THE PC is back in the list and the line is gone', `asking ${JSON.stringify(asking)} | after ${JSON.stringify(c)}`);

    assert.deepEqual(errors, [], 'no errors on the page');
    pass('no errors on the page');
  } finally {
    await browser.close().catch(() => undefined);
    stopTree(site);
    await pc.close();
    await server.close();
  }
  console.log(`\ndrive-remote-list: ${results.length} passed, 0 failed`);
}

main().catch((error) => {
  console.error(`\ndrive-remote-list: FAILED after ${results.length} passed\n  ${error.stack || error}`);
  if (pc) console.error(`  THE PC's pretend engine was asked ${pc.asked} time(s); THE SERVER's ${server.asked}`);
  stopTree(site);
  process.exit(1);
});
