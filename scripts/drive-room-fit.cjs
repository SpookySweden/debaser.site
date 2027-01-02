/*
 * How the room's picture fits its box, by kind of player and by screen.
 *
 * In a real browser, on your own room's window, it puts on in turn a wide file, a very wide file, a YouTube video, a film
 * player, and a media server's page, at 1366x768, 1920x1080 and 2560x1440. In the window as it opens (chat out and folded),
 * the window filling the screen, and fullscreen, it takes a picture and measures the picture's box, the player in it and the
 * bar: nothing off the screen, no bar of ours on another site's player, and a file's own picture as large as its box allows.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-room-fit.cjs [--only file,youtube] [--measure]
 *
 * `--measure` says what it finds and judges nothing. Every data source on mock and Supabase EMPTY (`run-mock-drive.cjs`):
 * nothing reaches the live database. The other players' pages are stand-ins the drive answers itself; YouTube is its own.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3321';
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const MEASURE = args.includes('--measure');
const SHOTS = join('Temp', 'shots', 'room-fit');
mkdirSync(SHOTS, { recursive: true });

const SIZES = [[1366, 768], [1920, 1080], [2560, 1440]];
const MEDIA = 'https://drive-media.example.org/room-fit';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A stand-in player page: a frame drawn round its whole box, so anything cut off shows. */
const standIn = (words) => `<!doctype html><html><body style="margin:0;height:100vh;box-sizing:border-box;border:6px solid #e33;background:#123;color:#fff;font:24px sans-serif;display:flex;align-items:center;justify-content:center;overflow:hidden">${words}</body></html>`;

const KINDS = [
  { name: 'file', link: null, item: 'fit-wide', title: 'FIT WIDE', shape: [1280, 720] },
  { name: 'scope', link: null, item: 'fit-scope', title: 'FIT SCOPE', shape: [1280, 536] },
  { name: 'youtube', link: { url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', kind: 'youtube', title: 'DRIVE YOUTUBE' } },
  { name: 'vidsrc', link: { url: 'https://vidsrc.sh/embed/movie/550', kind: 'embed', title: 'DRIVE FILM' } },
  { name: 'vidlink', link: { url: 'https://vidlink.pro/movie/550', kind: 'embed', title: 'DRIVE FILM TWO' } },
  { name: 'server', link: { url: 'https://media.debaser.site/debaser/play/movie/21', kind: 'embed', title: 'DRIVE SERVER FILM' } },
];

/** A few seconds of a test picture of that shape, with a frame round its edge, made by the browser itself. */
async function record(page, [width, height]) {
  const base64 = await page.evaluate(async ([w, h]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const draw = canvas.getContext('2d');
    const recorder = new MediaRecorder(canvas.captureStream(10), { mimeType: 'video/webm' });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const done = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.start();
    for (let frame = 0; frame < 40; frame += 1) {
      draw.fillStyle = '#2a6';
      draw.fillRect(0, 0, w, h);
      draw.strokeStyle = '#fd0';
      draw.lineWidth = 16;
      draw.strokeRect(8, 8, w - 16, h - 16);
      draw.fillStyle = '#000';
      draw.font = '64px sans-serif';
      draw.fillText(`${w}x${h} ${frame}`, w / 2 - 160, h / 2);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    recorder.stop();
    await done;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let at = 0; at < bytes.length; at += 32768) text += String.fromCharCode(...bytes.subarray(at, at + 32768));
    return btoa(text);
  }, [width, height]);
  return Buffer.from(base64, 'base64');
}

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => !String(held.id).startsWith('fit-'));
    for (const [id, title] of [['fit-wide', 'FIT WIDE'], ['fit-scope', 'FIT SCOPE']]) items.push({ id, kind: 'video', bucket: '', path: '', src: '${MEDIA}/' + id + '.webm', sha256: id, bytes: 1, mime: 'video/webm', length: '0:04', title, credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
    localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
  } catch {}
})()`;

async function settle(page) {
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
}

/** The first file by its PLAY key, which makes your room and opens its window. */
async function openRoom(page) {
  await page.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' });
  await settle(page);
  await page.waitForFunction(() => {
    const play = document.querySelector(`button[aria-label='Play "FIT WIDE" here']`);
    if (play !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes('FIT WIDE')) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, undefined, { timeout: 60000, polling: 500 });
  await page.evaluate(() => document.querySelector(`button[aria-label='Play "FIT WIDE" here']`).click());
  await page.waitForSelector('[data-dock-window="stream"] [data-room-picture]', { timeout: 60000 });
}

async function putOn(page, kind) {
  await page.evaluate(({ link, item }) => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    const at = new Date().toISOString();
    const id = crypto.randomUUID();
    for (const row of tables.queue) if (row.roomId === room.id) row.inQueue = false;
    tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: link === null ? item : null, link: link ?? null, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
    Object.assign(room, { currentEntryId: id, positionSeconds: 0, isPlaying: false, updatedAt: at });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
  }, { link: kind.link, item: kind.item ?? null });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await settle(page);
  await page.waitForSelector('[data-dock-window="stream"] [data-room-picture]', { timeout: 60000 });
  await sleep(3500);
}

/** Where everything is, in CSS pixels of the screen. */
const measure = (page) => page.evaluate(() => {
  const box = (element) => {
    if (!element) return null;
    const r = element.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const room = document.querySelector('[data-dock-window="stream"]');
  const picture = room.querySelector('[data-room-picture]');
  const media = picture.querySelector('iframe, video');
  const holder = media?.parentElement;
  const player = holder && getComputedStyle(holder).overflow === 'hidden' && holder !== picture ? holder : media;
  const bar = room.querySelector('[data-watch-bar="shown"]') ?? [...room.querySelectorAll('[data-watch-bar]')].find((each) => each.getClientRects().length > 0);
  return { screen: { w: innerWidth, h: innerHeight }, full: document.fullscreenElement !== null, window: box(room), picture: box(picture), player: box(player), tag: media?.tagName ?? null, own: media?.tagName === 'VIDEO' ? { w: media.videoWidth, h: media.videoHeight, fit: getComputedStyle(media).objectFit } : null, embed: picture.querySelector('iframe[data-watch-embed]') !== null, bar: box(bar), barName: bar?.getAttribute('data-watch-bar') ?? null, scroll: document.documentElement.scrollWidth };
});

const faults = [];
const table = [];
function judge(where, kind, state, seen) {
  const wrong = [];
  const { screen, picture, player, bar, own } = seen;
  if (!player || player.w < 2 || player.h < 2) wrong.push('no player drawn');
  else {
    if (player.x < -1 || player.y < -1 || player.x + player.w > screen.w + 1 || player.y + player.h > screen.h + 1) wrong.push('player off the screen');
    if (player.x < picture.x - 1 || player.y < picture.y - 1 || player.x + player.w > picture.x + picture.w + 1 || player.y + player.h > picture.y + picture.h + 1) wrong.push('player spills out of its box');
    if (bar && seen.embed) {
      const over = Math.min(player.y + player.h, bar.y + bar.h) - Math.max(player.y, bar.y);
      if (over > 1 && bar.x < player.x + player.w && bar.x + bar.w > player.x) wrong.push(`our bar covers ${over}px of another site's player`);
    }
    if (state.startsWith('fullscreen') && seen.embed && player.w < screen.w - 2) wrong.push(`strips at the sides of another site's player (${player.w} of ${screen.w} wide)`);
    if (state === 'fullscreen-still' && seen.embed && player.h < screen.h - 10) wrong.push(`a band under the player while the bar sleeps (${player.h} of ${screen.h} high)`);
    if (player.w < picture.w - 2 && player.h < picture.h - 2) wrong.push(`player smaller than its box both ways (${player.w}x${player.h} in ${picture.w}x${picture.h})`);
    if (state === 'fullscreen') {
      const wide = own && own.w > 0 ? Math.min(screen.w, (screen.h * own.w) / own.h) : screen.w;
      if (player.w < wide - 2 || (own === null && player.h < screen.h - (bar && bar.y >= player.y + player.h - 1 ? bar.h : 0) - 2)) wrong.push(`does not fill the screen (${player.w}x${player.h} of ${screen.w}x${screen.h})`);
    }
  }
  if (seen.scroll > screen.w) wrong.push('the page scrolls sideways');
  table.push({ where, kind, state, ...seen, wrong });
  console.log(`  ${wrong.length ? 'FAULT' : 'fits '} ${where} ${kind} ${state}: box ${picture.w}x${picture.h} player ${player?.w}x${player?.h}@${player?.x},${player?.y} bar ${bar?.h}@${bar?.y} ${wrong.join('; ')}`);
  for (const each of wrong) faults.push(`${where} ${kind} ${state}: ${each}`);
}

/**
 * The pointer brought to the foot and left there, on the thin strip and just above it (where the woken bar is, and the
 * player again once it sleeps): the bar must wake, sleep once and stay asleep, and the player's page is never loaded anew.
 */
async function rest(page, where, kind, width, height) {
  const frame = page.locator('[data-dock-window="stream"] iframe[data-watch-embed]').first();
  const born = () => frame.elementHandle().then((element) => element.contentFrame()).then((inside) => inside.evaluate(() => performance.timeOrigin));
  const first = await born();
  await frame.evaluate((element) => (element.dataset.fitSeen = 'yes'));
  for (const up of [3, 20]) {
    await page.mouse.move(width / 2, height / 2 + 200);
    await sleep(200);
    await page.mouse.move(width / 2, height - up);
    const seen = await page.evaluate(async () => {
      const states = [];
      for (let at = 0; at < 45; at += 1) {
        const state = document.querySelector('[data-watch-bar="shown"]')?.getAttribute('data-watch-bar-awake');
        if (states.at(-1) !== state) states.push(state);
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      return states;
    });
    const same = (await born()) === first && (await frame.getAttribute('data-fit-seen')) === 'yes';
    const calm = seen.join('>') === 'awake>asleep' || seen.join('>') === 'asleep';
    console.log(`  ${calm && same ? 'rests ' : 'FAULT'} ${where} ${kind} pointer ${up}px up: bar ${seen.join('>')}, player ${same ? 'not reloaded' : 'LOADED ANEW'}`);
    if (!calm) faults.push(`${where} ${kind}: the bar does not settle with the pointer ${up}px up (${seen.join('>')})`);
    if (!same) faults.push(`${where} ${kind}: the player was loaded anew`);
  }
}

async function look(page, where, kind, state) {
  await page.mouse.move(40, 40);
  await page.mouse.move(60, 60);
  await sleep(700);
  judge(where, kind, state, await measure(page));
  await page.screenshot({ path: join(SHOTS, `${where}-${kind}-${state}.jpg`), type: 'jpeg', quality: 55 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  try {
    const films = new Map();
    const maker = await browser.newPage();
    for (const kind of KINDS.filter((each) => each.shape)) films.set(kind.item, await record(maker, kind.shape));
    await maker.close();
    for (const [width, height] of SIZES) {
      const where = `${width}x${height}`;
      const context = await browser.newContext({ viewport: { width, height } });
      await context.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: 'video/webm', body: films.get(route.request().url().split('/').pop().replace('.webm', '')), headers: { 'access-control-allow-origin': '*' } }));
      await context.route(/^https:\/\/(vidsrc\.sh|vidlink\.pro|media\.debaser\.site)\//, (route) => route.fulfill({ contentType: 'text/html', body: standIn('ANOTHER SITE\'S PLAYER') }));
      await context.addInitScript(SEED);
      const page = await context.newPage();
      page.on('pageerror', (error) => console.log(`  page error: ${error.message}`));
      await openRoom(page);
      await sleep(2000);
      await settle(page);
      for (const kind of KINDS.filter((each) => !ONLY || ONLY.includes(each.name))) {
        await putOn(page, kind);
        await look(page, where, kind.name, 'window');
        const chat = page.locator('[data-dock-window="stream"] button', { hasText: /\[ CHAT( \S+)? \]/ }).first();
        if (await chat.count()) {
          await chat.click();
          await look(page, where, kind.name, 'window-nochat');
          await chat.click();
        }
        const fill = page.locator('[data-dock-window="stream"] button[aria-label^="Fill the page with"]').first();
        if (await fill.count()) {
          await fill.click();
          await look(page, where, kind.name, 'filled');
        }
        const full = page.locator('[data-dock-window="stream"] [data-room-full]:visible, [data-stream-bar] [data-room-full]:visible').first();
        if (await full.count()) {
          await full.click();
          await page.waitForFunction(() => document.fullscreenElement !== null, undefined, { timeout: 8000 });
          await sleep(1200);
          await look(page, where, kind.name, 'fullscreen');
          // Left alone, the bar sleeps; the pointer brought to the foot wakes it.
          await sleep(5000);
          judge(where, kind.name, 'fullscreen-still', await measure(page));
          await page.screenshot({ path: join(SHOTS, `${where}-${kind.name}-fullscreen-still.jpg`), type: 'jpeg', quality: 55 });
          await page.mouse.move(width / 2, height - 3);
          await sleep(600);
          judge(where, kind.name, 'fullscreen-woken', await measure(page));
          if (await page.locator('[data-dock-window="stream"] iframe[data-watch-embed]').count()) await rest(page, where, kind.name, width, height);
          await page.evaluate(() => document.exitFullscreen());
          await sleep(600);
        } else faults.push(`${where} ${kind.name}: no FULL key`);
        // The window as it was, for the next kind.
        const back = page.locator('[data-dock-window="stream"] button[aria-label$="back to its size"]').first();
        if (await back.count()) await back.click();
      }
      await context.close();
    }
  } finally {
    await browser.close();
    writeFileSync(join(SHOTS, 'measures.json'), JSON.stringify(table, null, 1));
  }
  console.log(`room fit: ${table.length} looks, ${faults.length} faults`);
  if (!MEASURE) assert.deepEqual(faults, []);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
