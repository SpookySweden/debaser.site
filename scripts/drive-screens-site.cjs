#!/usr/bin/env node
/*
 * DRIVE-SCREENS-SITE: REMOTE's way THROUGH THE SITE, end to end on this machine (SPEC-screens.md, "Away from home with
 * no setup"; Luke, 2026-11-28: "Wait until sound works too", so it proves picture, control and sound together).
 *
 *   a hidden Edge (the room's REMOTE, marked by the drive to take the site's way)
 *     <-- websocket, ws://127.0.0.1:<gateway>/api/screens/site-socket -->  the REAL gateway (scripts/host/screens-site-gateway.cjs)
 *     <-- the engine's site line -->  a REAL engine (the given file: the one built for the gaming PC), in its dry run
 *
 * Everything runs on 127.0.0.1 and stops at the end. The engine is in its dry run (control reaches its log, never
 * Windows), sends a test tone in place of this machine's sound, and pretends its pointer. The gateway gets a scratch
 * settings file (a made-up pass secret, the engine's local address, no key) and a scratch count file, so the real
 * month's count is never touched. The site is the local dev server on mock data, opened for a drive
 * (SCREENS_DEV_OPEN=1), which is the only kind of server that honours the drive's mark.
 *
 *   node scripts/drive-screens-site.cjs --engine <path to debaser-engine.exe> [--port 3391] [--engine-port 8494] [--gateway-port 8499] [--console]
 *
 * What it proves, each from the browser, the gateway or the engine, not from the site's own code:
 *   a. [ REMOTE ] on THE PC takes the site's way: one websocket to the gateway, a pass first, the route reads
 *      OVER THE INTERNET (THROUGH THE SITE); the browser decodes the engine's own H.264 into the room's video, held to
 *      720 lines; the engine counts one viewer through the site, the gateway one viewer, and the scratch count grows.
 *   b. NEVER QUEUEING: a frame the drive throws away in the browser makes the browser ask for a full picture (18),
 *      one comes, and the picture goes on; the browser says where it has got to several times a second.
 *   c. SOUND: offered (this is not the PC itself), on asking the engine's tone arrives as Opus, is decoded and plays
 *      in its own element with a level above nothing; off stops it at the engine.
 *   d. CONTROL: the pointer and the letter A reach the engine's log as the right screen pixel and scan code 30.
 *   e. Turned off: the gateway and the engine both let the viewer go.
 *   f. HIDDEN: without the drive's mark the same room takes the direct way (WebRTC) and opens no websocket at all.
 */
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const ROOT = path.join(__dirname, '..');
const NEXT = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const GATEWAY = path.join(ROOT, 'scripts', 'host', 'screens-site-gateway.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const ENGINE = opt('--engine', null);
const PORT = Number(opt('--port', '3391'));
const ENGINE_PORT = Number(opt('--engine-port', '8494'));
const GATEWAY_PORT = Number(opt('--gateway-port', '8499'));
const BASE = `http://localhost:${PORT}`;
const ENGINE_AT = `http://127.0.0.1:${ENGINE_PORT}`;
const GATEWAY_AT = `http://127.0.0.1:${GATEWAY_PORT}`;
const VIEW = { width: 1440, height: 900 };
const NEVER = [8478, 8481, 3000];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), 'debaser-drive-site-'));
const SECRET = crypto.randomBytes(32).toString('base64url');
const POINTER_FILE = path.join(SCRATCH, 'pointer');
const SETTINGS_FILE = path.join(SCRATCH, 'site.env');
const USAGE_FILE = path.join(SCRATCH, 'usage.json');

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

function leagueRunning() {
  try {
    return /League of Legends\.exe/i.test(execFileSync('tasklist', { encoding: 'utf8', windowsHide: true }));
  } catch {
    return false;
  }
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

const started = [];
function stopTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  try {
    execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  } catch {
    child.kill();
  }
}
process.on('exit', () => started.forEach(stopTree));

function startProgram(file, programArgs, options, readyWords, name) {
  const child = spawn(file, programArgs, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], ...options });
  started.push(child);
  const it = { child, text: '' };
  child.stdout.on('data', (chunk) => { it.text += chunk; });
  child.stderr.on('data', (chunk) => { it.text += chunk; });
  it.lines = () => it.text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  it.ready = async (ms) => {
    const ok = await waitFor(() => readyWords.test(it.text) || child.exitCode !== null, ms, 50);
    if (!ok || child.exitCode !== null) throw new Error(`${name} did not start: ${it.lines().slice(-3).join(' | ') || 'it said nothing'}`);
  };
  return it;
}

async function startEngine() {
  fs.writeFileSync(POINTER_FILE, 'block\n');
  const env = { ...process.env, DEBASER_PRETEND_MATCH: '', DEBASER_PRETEND_MATCH_FILE: '', DEBASER_PRETEND_STILL: '', DEBASER_PRETEND_TONE: '1', DEBASER_PRETEND_POINTER_FILE: POINTER_FILE };
  const engine = startProgram(ENGINE, ['serve', '--allow-control', '--control-dry-run', '--port', String(ENGINE_PORT), '--seconds', '300'], { cwd: path.join(ROOT, 'engine'), env }, /waiting for a viewer/, 'the engine');
  await engine.ready(15000);
  assert.ok(/dry run/i.test(engine.text), `the engine says it is a dry run (nothing reaches Windows): ${engine.lines().join(' | ')}`);
  engine.settings = async () => (await fetch(`${ENGINE_AT}/settings`)).json();
  engine.log = async () => (await fetch(`${ENGINE_AT}/control-log`)).json();
  return engine;
}

async function startGateway() {
  fs.writeFileSync(SETTINGS_FILE, `SCREENS_RDP_SECRET=${SECRET}\nSCREENS_ENGINE_URL=${ENGINE_AT}\n`);
  const env = { ...process.env, DEBASER_SITE_WAY_PORT: String(GATEWAY_PORT), DEBASER_HOST_FOLDER: SCRATCH, DEBASER_SITE_WAY_SETTINGS: SETTINGS_FILE, DEBASER_SITE_WAY_USAGE: USAGE_FILE };
  const gateway = startProgram(process.execPath, [GATEWAY], { cwd: ROOT, env }, /listening|127\.0\.0\.1/i, 'the gateway');
  await gateway.ready(10000);
  gateway.health = async () => (await fetch(`${GATEWAY_AT}/health`)).json();
  const health = await waitFor(async () => { try { return await gateway.health(); } catch { return null; } }, 5000);
  assert.ok(health && health.ok && health.engineSet && health.passesSet, `the gateway reads its scratch settings: ${JSON.stringify(health)}`);
  return gateway;
}

async function startSite() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
    NEXT_PUBLIC_AUTH_BACKEND: 'mock',
    SCREENS_ENGINE_URL: ENGINE_AT,
    SCREENS_OWNER_ID: '',
    SCREENS_DEV_OPEN: '1',
    SCREENS_RDP_SECRET: SECRET,
    SCREENS_SITE_WAY_GATEWAY_URL: GATEWAY_AT,
    SCREENS_SITE_WAY_SOCKET_URL: `ws://127.0.0.1:${GATEWAY_PORT}/api/screens/site-socket`,
  };
  for (const name of switches) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  delete env.NODE_ENV;
  const site = startProgram(process.execPath, [NEXT, 'dev', '-p', String(PORT)], { cwd: ROOT, env }, /./, 'the dev server');
  const answered = await waitFor(async () => {
    if (site.child.exitCode !== null) throw new Error(`the dev server stopped: ${site.lines().slice(-4).join(' | ')}`);
    try {
      return (await fetch(`${BASE}/api/screens/host`, { signal: AbortSignal.timeout(60000) })).status === 200;
    } catch {
      return false;
    }
  }, 180000, 500);
  if (!answered) throw new Error(`the dev server never answered on ${BASE}`);
  return site;
}

/* --- the page ------------------------------------------------------------------------------------ */

/**
 * Run before the site's own scripts: the made-up account, the drive's mark (or not), and an eye on every websocket to
 * the gateway: what arrives by kind, what the page sends, and a way to throw one frame away before the page sees it.
 */
const seed = (siteWay, breakStraight = false) => `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    if (${siteWay ? 'true' : 'false'}) localStorage.setItem('debaser.screens.drive.site-way', '1');
    else localStorage.removeItem('debaser.screens.drive.site-way');
  } catch {}
  window.__connections = [];
  const RealPeer = window.RTCPeerConnection;
  const WatchedPeer = function (...a) {
    const made = new RealPeer(...a);
    window.__connections.push(made);
    // A network that lets no straight line through: the engine's answer arrives with none of its addresses.
    if (${breakStraight ? 'true' : 'false'}) {
      const real = made.setRemoteDescription.bind(made);
      made.setRemoteDescription = (d) => real(d && d.sdp ? { type: d.type, sdp: d.sdp.split('\\r\\n').filter((line) => !line.startsWith('a=candidate:')).join('\\r\\n') } : d);
    }
    return made;
  };
  WatchedPeer.prototype = RealPeer.prototype;
  Object.setPrototypeOf(WatchedPeer, RealPeer);
  window.RTCPeerConnection = WatchedPeer;
  window.__site = { sockets: 0, inBy: {}, inBytes: 0, out: { pass: 0, acks: 0, other: 0 }, outBy: {}, dropFrames: 0, dropped: 0, lastAck: null, fullsAt: [], words: [] };
  const Real = window.WebSocket;
  class Watched extends Real {
    constructor(...a) {
      super(...a);
      if (!String(a[0]).includes('site-socket')) return;
      const site = window.__site;
      site.sockets += 1;
      this.__watched = true;
      // The page's handler is wrapped and then handed to the real socket's own onmessage, or the page would hear nothing.
      const realOnMessage = Object.getOwnPropertyDescriptor(Real.prototype, 'onmessage');
      let handler = null;
      Object.defineProperty(this, 'onmessage', {
        configurable: true,
        get: () => handler,
        set: (fn) => {
          handler = fn;
          realOnMessage.set.call(this, typeof fn !== 'function' ? null : (event) => {
            if (typeof event.data === 'string') site.words.push(event.data.slice(0, 200));
            if (event.data instanceof ArrayBuffer && event.data.byteLength >= 13) {
              const kind = new Uint8Array(event.data)[0];
              site.inBy[kind] = (site.inBy[kind] || 0) + 1;
              site.inBytes += event.data.byteLength;
              if (kind === 1 && site.dropFrames > 0) { site.dropFrames -= 1; site.dropped += 1; return; }
              if (kind === 2) site.fullsAt.push(performance.now());
            }
            return fn.call(this, event);
          });
        },
      });
    }
    send(data) {
      if (this.__watched) {
        const site = window.__site;
        if (typeof data === 'string') {
          if (data.includes('"pass"')) site.out.pass += 1;
          else if (data.includes('"got"')) { site.out.acks += 1; site.lastAck = data; }
          else site.out.other += 1;
        } else {
          const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
          site.outBy[bytes[0]] = (site.outBy[bytes[0]] || 0) + 1;
        }
      }
      return super.send(data);
    }
  }
  window.WebSocket = Watched;
  window.__keysHeard = [];
  document.addEventListener('keydown', (event) => window.__keysHeard.push(event.code));
})()`;

/** The room's own video element, read by the browser: its size, and how many frames it has been handed. */
const picture = (page) =>
  page.evaluate(() => {
    const video = document.querySelector('[data-room-screen] video');
    if (!video) return { there: false, frames: 0 };
    if (!video.__counted) {
      video.__counted = 0;
      const count = () => { video.__counted += 1; video.requestVideoFrameCallback(count); };
      video.requestVideoFrameCallback(count);
    }
    return { there: true, width: video.videoWidth, height: video.videoHeight, frames: video.__counted, track: video.srcObject ? video.srcObject.getVideoTracks().map((t) => t.readyState).join(',') : null };
  });

const siteSeen = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__site)));

/** The level of the sound element's own stream, listened to for half a second (the drive's own listener). */
const soundLevel = (page) =>
  page.evaluate(async () => {
    const audio = document.querySelector('[data-room-screen] audio');
    if (!audio || !audio.srcObject) return { level: 0, paused: audio ? audio.paused : null };
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(audio.srcObject).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let most = 0;
    for (let i = 0; i < 10; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      analyser.getFloatTimeDomainData(samples);
      most = Math.max(most, Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length));
    }
    await context.close();
    return { level: most, paused: audio.paused, tracks: audio.srcObject.getTracks().map((t) => t.kind) };
  });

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

async function newPage(browser, siteWay, blocked, errors, breakStraight = false) {
  const context = await browser.newContext({ viewport: VIEW, screen: VIEW, deviceScaleFactor: 1 });
  await context.addInitScript(seed(siteWay, breakStraight));
  await context.route(/supabase\.(co|in)|api\.debaser\.site|debaser-site\.vercel\.app/, (route) => {
    blocked.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(String(error && error.message ? error.message : error)));
  if (args.includes('--console')) page.on('console', (message) => { if (message.type() === 'error' || message.type() === 'warning') console.log(`        console ${message.type()}: ${message.text().slice(0, 400)}`); });
  return { context, page };
}

async function remoteOn(page) {
  const toggle = page.locator('[data-dock-window="stream"] [data-screen-toggle]');
  // After a reload the room may bring REMOTE back by itself: then it is already on.
  await sleep(500);
  if (await page.locator('[data-dock-window="stream"] [data-room-picture] [data-room-screen]').count()) return toggle;
  await toggle.click();
  await page.waitForSelector('[data-remote-choice="engine"]', { timeout: 5000 });
  await page.locator('[data-remote-choice="engine"]').click();
  await page.waitForSelector('[data-dock-window="stream"] [data-room-picture] [data-room-screen]', { timeout: 10000 });
  return toggle;
}

const routeSaid = (page) => waitFor(async () => ((await page.locator('[data-screen-route]').count()) ? page.locator('[data-screen-route]').evaluate((el) => ({ route: el.getAttribute('data-screen-route'), words: el.textContent })) : null), 10000);

/* --- the drive ----------------------------------------------------------------------------------- */

async function throughTheSite(browser, engine, gateway) {
  console.log('\nTHROUGH THE SITE (the drive\'s mark set)');
  const blocked = [];
  const errors = [];
  const { context, page } = await newPage(browser, true, blocked, errors);
  try {
    await openRoom(page);
    await remoteOn(page);

    // a. The way, the picture, the cap, the counts.
    const flowing = await waitFor(async () => { const p = await picture(page); return p.frames > 30 ? p : null; }, 20000);
    assert.ok(flowing, `the room's video is handed frames: ${JSON.stringify(await picture(page))} / ${JSON.stringify(await siteSeen(page))}`);
    const route = await routeSaid(page);
    assert.ok(route && route.route === 'site' && route.words.includes('OVER THE INTERNET (THROUGH THE SITE)'), `the route label: ${JSON.stringify(route)}`);
    const seen = await siteSeen(page);
    assert.deepEqual([seen.sockets, seen.out.pass], [1, 1], 'one websocket to the gateway, and the pass said once, first');
    assert.equal((await page.evaluate(() => window.__connections.length)), 0, 'and no WebRTC connection at all');
    // The video's own count also goes up on screen refreshes, so the pictures that really arrive are counted too.
    const arrived = (seen.inBy[1] || 0) + (seen.inBy[2] || 0);
    await sleep(1000);
    const later = await picture(page);
    const seenLater = await siteSeen(page);
    const arrivedLater = (seenLater.inBy[1] || 0) + (seenLater.inBy[2] || 0);
    assert.ok(later.frames > flowing.frames, `frames keep coming: ${flowing.frames} then ${later.frames}`);
    assert.ok(arrivedLater > arrived, `pictures keep arriving on the websocket: ${arrived} then ${arrivedLater}`);
    assert.ok(later.height > 0 && later.height <= 720, `held to 720 lines through the site: ${later.width}x${later.height}`);
    const settings = await engine.settings();
    const health = await gateway.health();
    assert.equal(settings.throughTheSite, 1, `the engine counts one viewer through the site: ${JSON.stringify({ throughTheSite: settings.throughTheSite, cap: settings.cap })}`);
    assert.equal(health.viewers, 1, `the gateway has one viewer: ${JSON.stringify(health)}`);
    const counted = health.month && health.month.usedBytes;
    assert.ok(counted > 100_000, `the scratch month's count grows: ${JSON.stringify(health.month)}`);
    const readout = (await page.locator('[data-screen-readout]').count()) ? (await page.locator('[data-screen-readout]').innerText()).split('\n')[0] : '(no readout shown)';
    pass(
      "[ REMOTE ] on THE PC, with the drive's mark: the site's way, the engine's own H.264 decoded by the browser into the room's video, held to 720 lines",
      `route "${route.words}" (data-screen-route=${route.route}); websockets to the gateway ${seen.sockets}, passes said ${seen.out.pass}, WebRTC connections 0; the room's video: ${later.width}x${later.height}, pictures arrived ${arrived} then ${arrivedLater} a second later (a still screen sends few); arrived by kind ${JSON.stringify(seen.inBy)}; the engine: throughTheSite ${settings.throughTheSite}, cap ${JSON.stringify(settings.cap)}; the gateway: viewers ${health.viewers}, month ${health.month.name} ${health.month.usedBytes} bytes of ${health.month.limitBytes}; readout "${readout}"`,
    );

    // b. Never queueing: a frame thrown away in the browser is followed by "send a full picture", a full picture, and more frames.
    {
      const before = await siteSeen(page);
      const framesBefore = (await picture(page)).frames;
      await page.evaluate(() => { window.__site.dropFrames = 1; });
      const after = await waitFor(async () => { const s = await siteSeen(page); return s.dropped === 1 && (s.outBy[18] || 0) > (before.outBy[18] || 0) && (s.inBy[2] || 0) > (before.inBy[2] || 0) ? s : null; }, 6000);
      assert.ok(after, `a full picture was asked for and came: ${JSON.stringify(await siteSeen(page))}`);
      await sleep(800);
      const framesAfter = (await picture(page)).frames;
      assert.ok(framesAfter > framesBefore + 10, `and the picture goes on: ${framesBefore} then ${framesAfter}`);
      const pictures = (s) => (s.inBy[1] || 0) + (s.inBy[2] || 0);
      const goesOn = await waitFor(async () => { const s = await siteSeen(page); return pictures(s) > pictures(after) ? s : null; }, 3000);
      assert.ok(goesOn, `and pictures arrive after the full one: ${pictures(after)} then ${pictures(await siteSeen(page))}`);
      const acksA = (await siteSeen(page)).out.acks;
      await sleep(2000);
      const s2 = await siteSeen(page);
      const ack = JSON.parse(s2.lastAck);
      assert.ok(s2.out.acks - acksA >= 7, `the browser says where it has got to several times a second: ${s2.out.acks - acksA} in 2 s`);
      assert.ok(['got', 'sent', 'at', 'now'].every((name) => typeof ack[name] === 'number') && ack.got > 0, `each saying names the frame and its times: ${s2.lastAck}`);
      pass(
        'NEVER QUEUEING in the browser: one frame thrown away, and the browser asks for a full picture (18), one comes, the picture goes on; it says where it is several times a second',
        `frames thrown away by the drive ${after.dropped}; "send a full picture" sent ${before.outBy[18] || 0} -> ${after.outBy[18]}; full pictures arrived ${before.inBy[2] || 0} -> ${after.inBy[2]}; pictures arrived ${pictures(before)} -> ${pictures(goesOn)}; sayings ${s2.out.acks - acksA} in 2 s, the last ${s2.lastAck}`,
      );
    }

    // c. SOUND.
    const settingsKey = page.locator('[data-screen-settings-key]');
    {
      const hostSound = async () => (await engine.settings()).sound;
      const soundKey = page.locator('[data-screen-sound-key]');
      await soundKey.waitFor({ timeout: 8000 });
      assert.equal(await soundKey.getAttribute('aria-pressed'), 'false', '[ SOUND ] is offered, and off');
      const quiet = await siteSeen(page);
      await sleep(1000);
      assert.equal((await siteSeen(page)).inBy[3] || 0, quiet.inBy[3] || 0, 'no sound travels until it is asked for');
      await soundKey.click();
      const heard = await waitFor(async () => { const s = await siteSeen(page); return (s.inBy[3] || 0) >= 150 ? s : null; }, 8000);
      assert.ok(heard, `sound messages arrive: ${JSON.stringify(await siteSeen(page))}`);
      const host = (await waitFor(async () => { const h = await hostSound(); return h.heard ? h : null; }, 3000)) || (await hostSound());
      assert.deepEqual([host.capturing, host.source, host.heard], [true, 'a test tone', 'sound'], `the engine reads its tone: ${JSON.stringify(host)}`);
      const level = await waitFor(async () => { const l = await soundLevel(page); return l.level > 0.01 ? l : null; }, 6000);
      assert.ok(level, `the sound element's stream carries the tone: ${JSON.stringify(await soundLevel(page))}`);
      assert.deepEqual([level.paused, level.tracks], [false, ['audio']], 'in its own element, playing');
      pass(
        '[ SOUND ] through the site: the engine\'s tone arrives as Opus, is decoded by the browser and plays in its own element with a level above nothing',
        `sound messages arrived ${heard.inBy[3]}; the engine: listeners ${host.listeners}, reading ${host.capturing}, source "${host.source}", it heard "${host.heard}"; the element's stream, measured by the drive: level ${level.level.toFixed(3)}, paused ${level.paused}`,
      );
      await settingsKey.click();
      await page.waitForSelector('[data-screen-panel]', { timeout: 5000 });
      await page.locator('[data-screen-sound-choice="off"]').click();
      const off = await waitFor(async () => { const h = await hostSound(); return !h.capturing ? h : null; }, 5000);
      assert.ok(off, `the engine stops reading its sound: ${JSON.stringify(await hostSound())}`);
      await sleep(600);
      const a = (await siteSeen(page)).inBy[3];
      await sleep(1200);
      const b = (await siteSeen(page)).inBy[3];
      assert.equal(b, a, `no more sound arrives: ${a} then ${b}`);
      pass('[ SOUND OFF ]: the engine stops reading its sound and no more arrives', `the engine: reading ${off.capturing}; sound messages ${a} then ${b} 1.2 s later`);
      await settingsKey.click();
      await page.waitForFunction(() => document.querySelector('[data-screen-panel]') === null, null, { timeout: 5000 });
    }

    // d. CONTROL.
    {
      const controlKey = page.locator('[data-screen-control-key]');
      await controlKey.click();
      await page.waitForSelector('[data-screen-control-key="mine"]', { timeout: 6000 });
      await sleep(300);
      const sending = (await engine.settings()).sending;
      const shown = await picture(page);
      const stage = await page.locator('[data-screen-stage]').boundingBox();
      const fit = Math.min(stage.width / shown.width, stage.height / shown.height);
      const box = { left: stage.x + (stage.width - shown.width * fit) / 2, top: stage.y + (stage.height - shown.height * fit) / 2, width: shown.width * fit, height: shown.height * fit };
      const [fx, fy] = [0.25, 0.6];
      const mark = (await engine.log()).everLogged;
      await page.mouse.move(box.left + fx * box.width, box.top + fy * box.height);
      const moved = await waitFor(async () => (await engine.log()).entries.filter((entry) => entry.n > mark && entry.what === 'pointer').pop() ?? null, 3000);
      assert.ok(moved, 'the engine heard the pointer through the site');
      const want = { x: sending.x + fx * sending.regionWidth, y: sending.y + fy * sending.regionHeight };
      assert.ok(Math.abs(moved.x - want.x) <= 3 && Math.abs(moved.y - want.y) <= 3, `the pointer lands on the right pixel: wanted ${want.x.toFixed(0)},${want.y.toFixed(0)}, the engine would move to ${moved.x},${moved.y}`);
      const heardBefore = await page.evaluate(() => window.__keysHeard.length);
      const keyMark = (await engine.log()).everLogged;
      await page.keyboard.down('KeyA');
      await page.keyboard.up('KeyA');
      const typed = await waitFor(async () => { const list = (await engine.log()).entries.filter((entry) => entry.n > keyMark && entry.what === 'key'); return list.length >= 2 ? list : null; }, 3000);
      assert.ok(typed, 'the engine heard the key through the site');
      assert.deepEqual(typed.map((entry) => `${entry.code} ${entry.scan} ${entry.down ? 'down' : 'up'}`), ['KeyA 30 down', 'KeyA 30 up'], 'the letter A arrives as scan code 30, down then up');
      assert.deepEqual(await page.evaluate((from) => window.__keysHeard.slice(from), heardBefore), [], 'and the site itself never heard it');
      const dry = await engine.log();
      assert.equal(dry.dryRun, true, 'a dry run: nothing reached Windows');
      const sent = await siteSeen(page);
      pass(
        '[ CONTROL ] through the site: the pointer and the letter A reach the engine as the right screen pixel and scan code 30',
        `wanted screen pixel ${want.x.toFixed(0)},${want.y.toFixed(0)}, the engine would move to ${moved.x},${moved.y}; it would press ${typed.map((entry) => `${entry.code} scan ${entry.scan} ${entry.down ? 'down' : 'up'}`).join(', ')}; the page sent keys ${sent.outBy[16] || 0} times and pointer ${sent.outBy[17] || 0} times on the websocket; dry run ${dry.dryRun}`,
      );
      await controlKey.click();
      await page.waitForFunction(() => document.querySelector('[data-screen-control-key="mine"]') === null, null, { timeout: 5000 });
    }

    // e. Off.
    await page.locator('[data-dock-window="stream"] [data-screen-toggle]').click();
    const gone = await waitFor(async () => { const h = await gateway.health(); const s = await engine.settings(); return h.viewers === 0 && s.throughTheSite === 0 ? { h, s } : null; }, 8000);
    assert.ok(gone, `the gateway and the engine let the viewer go: ${JSON.stringify(await gateway.health())} / throughTheSite ${(await engine.settings()).throughTheSite}`);
    pass('[ REMOTE ] off: the gateway and the engine both let the viewer go', `the gateway: viewers ${gone.h.viewers}; the engine: throughTheSite ${gone.s.throughTheSite}`);
    assert.deepEqual(blocked, [], 'nothing tried to reach the live database');
    assert.deepEqual(errors, [], `no errors on the page: ${errors.join(' | ')}`);
  } finally {
    await context.close().catch(() => undefined);
  }
}

async function hiddenWithoutTheMark(browser) {
  console.log('\nWITHOUT THE MARK, NOTHING CHOSEN (AUTOMATIC)');
  const blocked = [];
  const errors = [];
  const { context, page } = await newPage(browser, false, blocked, errors);
  try {
    await openRoom(page);
    await remoteOn(page);
    const route = await routeSaid(page);
    const flowing = await waitFor(async () => { const p = await picture(page); return p.frames > 10 ? p : null; }, 20000);
    assert.ok(flowing, `the picture arrives the direct way: ${JSON.stringify(await picture(page))}`);
    const seen = await siteSeen(page);
    const peers = await page.evaluate(() => window.__connections.length);
    assert.equal(seen.sockets, 0, 'no websocket to the gateway is opened');
    assert.ok(peers >= 1, 'a WebRTC connection is');
    assert.ok(route && route.route !== 'site', `and the route is not the site's: ${JSON.stringify(route)}`);
    const says = await waySaid(page);
    assert.ok(says && says.way === 'auto' && /AUTOMATIC, STRAIGHT TO THE PC/.test(says.words), `the line under the route says AUTOMATIC, straight: ${JSON.stringify(says)}`);
    pass('AUTOMATIC (no mark, nothing chosen): the same room takes the straight line, says so, and never opens the site\'s websocket', `websockets to the gateway ${seen.sockets}; WebRTC connections ${peers}; route "${route.words}" (${route.route}); "${says.words}"; frames handed ${flowing.frames}`);
    assert.deepEqual(errors, [], `no errors on the page: ${errors.join(' | ')}`);
  } finally {
    await context.close().catch(() => undefined);
  }
}

const waySaid = (page) => waitFor(async () => ((await page.locator('[data-screen-way-says]').count()) ? page.locator('[data-screen-way-says]').evaluate((el) => ({ way: el.getAttribute('data-screen-way-says'), words: el.textContent })) : null), 10000);
const routeNow = (page) => page.evaluate(() => { const el = document.querySelector('[data-screen-route]'); return el ? { route: el.getAttribute('data-screen-route'), words: el.textContent } : null; });
const pictures = (s) => (s.inBy[1] || 0) + (s.inBy[2] || 0);

/** SETTINGS, ROUTE, one of the WAY keys. */
async function chooseWay(page, way) {
  if (!(await page.locator('[data-screen-panel]').count())) await page.locator('[data-screen-settings-key]').click();
  await page.locator(`[data-screen-way-choice="${way}"]`).click();
  await waitFor(async () => (await page.locator(`[data-screen-way-choice="${way}"][aria-pressed="true"]`).count()) > 0, 5000);
}

async function waysByHand(browser, gateway) {
  console.log('\nTHE WAY, CHOSEN BY HAND (no mark: what the owner has)');
  const blocked = [];
  const errors = [];
  const { context, page } = await newPage(browser, false, blocked, errors);
  try {
    await openRoom(page);
    await remoteOn(page);
    const straight = await waitFor(async () => { const r = await routeNow(page); return r && r.route !== 'site' ? r : null; }, 20000);
    assert.ok(straight, `AUTOMATIC first takes the straight line: ${JSON.stringify(await routeNow(page))}`);
    const keys = await page.locator('[data-screen-settings-key]').click().then(() => page.locator('[data-screen-way-choice]').evaluateAll((all) => all.map((el) => `${el.textContent}${el.getAttribute('aria-pressed') === 'true' ? '*' : ''}`)));
    assert.deepEqual(keys, ['[ AUTOMATIC ]*', '[ DIRECT ]', '[ ROUTER PORT ]', '[ THROUGH THE SITE ]'], 'SETTINGS, ROUTE offers the four ways, AUTOMATIC pressed');

    // THROUGH THE SITE.
    await chooseWay(page, 'site');
    const site = await waitFor(async () => { const r = await routeNow(page); const s = await siteSeen(page); return r && r.route === 'site' && pictures(s) > 3 ? { r, s } : null; }, 20000);
    assert.ok(site, `THROUGH THE SITE by hand: the route and pictures: ${JSON.stringify(await routeNow(page))} / ${JSON.stringify(await siteSeen(page))}`);
    const siteSays = await waySaid(page);
    assert.ok(/THROUGH THE SITE \(CHOSEN BY HAND/.test(siteSays.words), `the line says chosen by hand: ${JSON.stringify(siteSays)}`);
    const allowance = await waitFor(async () => ((await page.locator('[data-screen-allowance]').count()) ? page.locator('[data-screen-allowance]').textContent() : null), 5000);
    assert.ok(allowance && /THROUGH THE SITE THIS MONTH \(\d{4}-\d{2}\): [\d.]+ GB OF 20 GB USED/.test(allowance), `the allowance line, from the gateway's count: ${allowance}`);
    assert.equal(await page.evaluate(() => localStorage.getItem('debaser.screens.way')), 'site', 'the choice is remembered on this device');
    pass('THROUGH THE SITE chosen by hand (no mark): the site\'s way, said as chosen by hand, with the month\'s allowance from the gateway', `route "${site.r.words}"; pictures arrived ${pictures(site.s)}; "${siteSays.words}"; "${allowance}"`);

    // Remembered: a new visit goes the same way.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await openRoom(page);
    await remoteOn(page);
    const again = await waitFor(async () => { const r = await routeNow(page); return r && r.route === 'site' ? r : null; }, 20000);
    assert.ok(again, `a new visit takes the remembered way: ${JSON.stringify(await routeNow(page))}`);
    pass('REMEMBERED: after a reload the room goes through the site again', `route "${again.words}"`);

    // DIRECT.
    const peersBefore = await page.evaluate(() => window.__connections.length);
    await chooseWay(page, 'direct');
    const direct = await waitFor(async () => { const r = await routeNow(page); const p = await picture(page); return r && (r.route === 'this-pc' || r.route === 'lan') && p.width > 0 ? r : null; }, 20000);
    assert.ok(direct, `DIRECT by hand: the engine's own address: ${JSON.stringify(await routeNow(page))}`);
    const directSays = await waySaid(page);
    assert.ok(/DIRECT \(CHOSEN BY HAND/.test(directSays.words) && (await page.evaluate(() => window.__connections.length)) > peersBefore, `the line says DIRECT, and a WebRTC line was made: ${JSON.stringify(directSays)}`);
    assert.equal(await page.locator('[data-screen-allowance]').count(), 0, 'no allowance line off the site\'s way');
    pass('DIRECT chosen by hand: the engine\'s own address only (WebRTC), said as chosen by hand', `route "${direct.words}"; "${directSays.words}"`);

    // ROUTER PORT: this engine (as on any PC without --router-port) has none open, and says so.
    await chooseWay(page, 'router');
    const refused = await waitFor(async () => ((await page.locator('[data-room-screen="problem"]').count()) ? page.locator('[data-screen-readout]').textContent() : null), 15000);
    assert.ok(refused && /no router port open/.test(refused), `ROUTER PORT with no port open says why: ${refused}`);
    assert.ok((await page.locator('[data-screen-try-again]').count()) > 0, 'and offers TRY AGAIN');
    pass('ROUTER PORT chosen by hand with no port open: no picture, the reason said in plain words', `"${refused.trim()}"`);

    // Back to AUTOMATIC.
    await chooseWay(page, 'auto');
    const back = await waitFor(async () => { const r = await routeNow(page); return r && r.route !== 'site' ? r : null; }, 20000);
    assert.ok(back && (await page.evaluate(() => localStorage.getItem('debaser.screens.way'))) === null, `AUTOMATIC again: straight, and nothing remembered: ${JSON.stringify(back)}`);
    pass('AUTOMATIC chosen again: the straight line, and the choice forgotten', `route "${back.words}"`);
    assert.deepEqual(blocked, [], 'nothing tried to reach the live database');
    assert.deepEqual(errors, [], `no errors on the page: ${errors.join(' | ')}`);
  } finally {
    await context.close().catch(() => undefined);
  }
  const free = await waitFor(async () => ((await gateway.health()).viewers === 0 ? true : null), 8000);
  assert.ok(free, 'the gateway let that viewer go');
}

async function automaticStepsDown(browser, gateway) {
  console.log('\nAUTOMATIC STEPS DOWN (a network that lets no straight line through)');
  const blocked = [];
  const errors = [];
  const { context, page } = await newPage(browser, false, blocked, errors, true);
  try {
    await openRoom(page);
    const began = Date.now();
    await remoteOn(page);
    const site = await waitFor(async () => { const r = await routeNow(page); const s = await siteSeen(page); return r && r.route === 'site' && pictures(s) > 3 ? { r, s } : null; }, 40000);
    const took = (Date.now() - began) / 1000;
    assert.ok(site, `AUTOMATIC stepped down to the site's way: ${JSON.stringify(await routeNow(page))} / ${JSON.stringify(await siteSeen(page))}`);
    const says = await waySaid(page);
    assert.ok(says.way === 'auto' && /AUTOMATIC, THROUGH THE SITE: (NO STRAIGHT LINE CONNECTED WITHIN 10 SECONDS|THE STRAIGHT LINE FAILED)/.test(says.words), `the line says why: ${JSON.stringify(says)}`);
    const peers = await page.evaluate(() => window.__connections.map((c) => c.connectionState));
    // The room keeps one WebRTC connection of its own (it never connects anywhere here): the straight line is the closed one.
    assert.ok(peers.includes('closed') && !peers.includes('connected'), `the straight line was tried, and let go of: ${JSON.stringify(peers)}`);
    assert.equal(site.s.sockets, 1, 'one websocket to the gateway');
    assert.equal((await gateway.health()).viewers, 1, 'the gateway has the viewer');
    assert.equal(await page.evaluate(() => localStorage.getItem('debaser.screens.way')), null, 'nothing remembered: AUTOMATIC stays AUTOMATIC');
    pass('AUTOMATIC STEPS DOWN: no straight line connects, so the site\'s way is taken by itself, with the reason said', `after ${took.toFixed(1)} s; the straight line ${JSON.stringify(peers)}; route "${site.r.words}"; "${says.words}"; pictures arrived ${pictures(site.s)}`);
    assert.deepEqual(blocked, [], 'nothing tried to reach the live database');
    assert.deepEqual(errors, [], `no errors on the page: ${errors.join(' | ')}`);
  } finally {
    await context.close().catch(() => undefined);
  }
  const free = await waitFor(async () => ((await gateway.health()).viewers === 0 ? true : null), 8000);
  assert.ok(free, 'the gateway let that viewer go');
}

async function main() {
  if (!ENGINE || !fs.existsSync(ENGINE)) {
    console.log('NOT RUN. Give the engine to drive: --engine <path to debaser-engine.exe> (one with the site line).');
    return 1;
  }
  if (leagueRunning()) {
    console.log('NOT RUN. A League match is running on this machine.');
    return 3;
  }
  for (const port of [PORT, ENGINE_PORT, GATEWAY_PORT]) {
    if (NEVER.includes(port)) {
      console.log(`NOT RUN. Port ${port} belongs to something live on SERVER; this drive never uses it.`);
      return 1;
    }
    if (await answering(port)) {
      console.log(`NOT RUN. Something already answers on port ${port}. Nothing was started.`);
      return 1;
    }
  }
  console.log(`DRIVE-SCREENS-SITE: the site on ${BASE} (mock data, opened for a drive), the gateway on ${GATEWAY_AT}, the engine ${path.basename(ENGINE)} on ${ENGINE_AT} (dry run, test tone). Nothing leaves this machine.`);
  let failure = null;
  let browser = null;
  const programs = {};
  try {
    const engine = await startEngine();
    programs.engine = engine;
    const gateway = await startGateway();
    programs.gateway = gateway;
    await startSite();
    browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run', '--mute-audio'] });
    await throughTheSite(browser, engine, gateway);
    await hiddenWithoutTheMark(browser);
    await waysByHand(browser, gateway);
    await automaticStepsDown(browser, gateway);
    const usage = fs.existsSync(USAGE_FILE) ? fs.readFileSync(USAGE_FILE, 'utf8').slice(0, 200) : '(none written)';
    console.log(`\n  the scratch count file: ${usage}`);
  } catch (error) {
    failure = error;
    for (const [name, it] of Object.entries(programs)) console.log(`\n  the ${name}'s last words:\n    ${it.lines().slice(-12).join('\n    ')}`);
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    started.forEach(stopTree);
    await sleep(500);
    fs.rmSync(SCRATCH, { recursive: true, force: true });
  }
  console.log('\nDRIVE-SCREENS-SITE RESULT');
  for (const what of results) console.log(`  PASS  ${what}`);
  if (failure) {
    console.log(`  FAIL  ${failure && failure.message ? failure.message : failure}`);
    console.log(`\nFAILED after ${results.length} passed.`);
    return 1;
  }
  console.log(`\nPASS: ${results.length} of ${results.length}. Browser ${path.basename(findChrome())}, headless; the engine's dry run put nothing into Windows; the real month's count was not touched.`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(`FAIL. ${error && error.stack ? error.stack : error}`);
    process.exit(1);
  },
);
