/*
 * THE SITE WALK, FOR REAL: the site used as somebody uses it, on practice data, at desktop and phone size. Every step says what was
 * pressed and what was seen, takes a picture, and the walk goes on after a step that fails.
 *   node Temp/run-mock-drive.cjs Temp/site-walk/walk.cjs [--only desktop|phone|daily]
 * Out: Temp/shots/site-walk/<nn>-<name>.png and steps.txt (STEP nn WORKS|BROKEN <what> :: <what was seen>); names.txt: the keys on each page.
 * The songs are quiet tones written here and taken away at the end. Nothing outside is asked but what the pages ask by themselves.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');

const args = process.argv.slice(2);
const opt = (name, other) => (args.includes(name) ? args[args.indexOf(name) + 1] : other);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
const ONLY = opt('--only', '');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'shots', 'site-walk');
const TONES = path.join(ROOT, 'assets', 'audio', '_walk');
const ME = 'mock-test-account';
fs.mkdirSync(OUT, { recursive: true });

function writeTones() {
  fs.mkdirSync(TONES, { recursive: true });
  for (const [index, pitch] of [220, 330, 440].entries()) {
    const body = Buffer.alloc(8000 * 60);
    for (let at = 0; at < body.length; at += 1) body[at] = 128 + Math.round(20 * Math.sin((2 * Math.PI * pitch * at) / 8000));
    const head = Buffer.alloc(44);
    head.write('RIFF', 0); head.writeUInt32LE(36 + body.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
    head.writeUInt32LE(8000, 24); head.writeUInt32LE(8000, 28); head.writeUInt16LE(1, 32); head.writeUInt16LE(8, 34); head.write('data', 36); head.writeUInt32LE(body.length, 40);
    fs.writeFileSync(path.join(TONES, `tone-${index + 1}.wav`), Buffer.concat([head, body]));
  }
}

function seed(me) {
  const keep = (key, value) => localStorage.getItem(key) ?? localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  const person = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: false });
  const profile = (id, name) => ({ userId: id, displayName: name, bio: '', tags: [], comments: [], updatedAt: '2026-11-14T00:00:00.000Z', privacySeen: true });
  keep('debaser.lost-account.never.v1', '1');
  keep('debaser.tour.v2', 'skipped');
  keep('debaser.auth.mock.v1', { users: [person(me, 'WALKER'), person('mock-friend', 'FRIEND')], sessionUserId: me, bannedIds: [] });
  keep('debaser.profile.mock.v1', { version: 1, profiles: { [me]: profile(me, 'WALKER'), 'mock-friend': profile('mock-friend', 'FRIEND') } });
  const track = (n, folder) => ({ id: `walk-${n}`, title: `WALK TONE ${n}`, credit: 'THE WALK', kind: 'TEST', src: `/assets/audio/_walk/tone-${n}.wav`, length: '1:00', tags: [], folderPath: folder, shelf: 'bucket' });
  keep('debaser.audio.mock.v1', { version: 1, tracks: [track(1, null), track(2, null), track(3, 'HEXHAM/GRIDLOCK')] });
  const Made = window.Audio;
  window.__audios = [];
  window.Audio = function (...from) {
    const audio = new Made(...from);
    window.__audios.push(audio);
    return audio;
  };
  window.Audio.prototype = Made.prototype;
}

let number = 0;
const steps = [];
const names = [];
const say = (line) => {
  steps.push(line);
  console.log(line);
};
const short = (text, most = 220) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, most);

/** The names of what can be pressed on the page now. */
const keysOn = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input, textarea, select, [role="tab"]')]
      .filter((each) => {
        const box = each.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth && getComputedStyle(each).visibility !== 'hidden';
      })
      .map((each) => (each.getAttribute('aria-label') || each.textContent || each.getAttribute('placeholder') || each.tagName).replace(/\s+/g, ' ').trim().slice(0, 50)),
  );

/** One step: `act` presses and answers what was seen; it may throw. */
async function step(page, name, act) {
  number += 1;
  const at = String(number).padStart(2, '0');
  let line;
  try {
    const seen = await act();
    line = `STEP ${at} WORKS ${name} :: ${short(seen)}`;
  } catch (error) {
    line = `STEP ${at} BROKEN ${name} :: ${short(error.message, 420)}`;
  }
  say(line);
  await page.waitForTimeout(600).catch(() => undefined);
  await page.screenshot({ path: path.join(OUT, `${at}-${name.replace(/[^\w]+/g, '-').slice(0, 50).toLowerCase()}.png`) }).catch(() => undefined);
  names.push(`${line}\n    ${(await keysOn(page).catch(() => [])).join(' | ')}`);
}
const must = (value, why) => {
  if (!value) throw new Error(why);
  return value;
};
const sound = (page) =>
  page.evaluate(() => {
    const made = [...(window.__audios ?? []), ...document.querySelectorAll('audio,video')].filter((each) => each.currentSrc || each.src);
    const on = made.find((each) => !each.paused) ?? made.at(-1);
    return on ? { playing: !on.paused, at: Math.round(on.currentTime * 10) / 10, volume: on.volume, src: on.currentSrc.split('/').pop() } : null;
  });
const go = async (page, address, ready) => {
  await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  if (ready) await page.locator(ready).first().waitFor({ timeout: 120_000 });
  await page.waitForTimeout(1500);
};
const text = (page) => page.locator('body').innerText();

async function desktop(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(short(error, 160)));
  page.setDefaultTimeout(15_000);

  await step(page, 'the board opens, signed in', async () => {
    await go(page, '/forum', 'button:has-text("+ NEW POST")');
    return must(/WALKER/.test(await text(page)), 'my name is not on the page') && 'my name and + NEW POST';
  });
  await step(page, 'play in the music bar', async () => {
    await page.locator('[data-bar-key="play"]').first().click();
    await page.waitForTimeout(2500);
    const heard = await sound(page);
    must(heard?.playing && heard.at > 0.5, `no sound: ${JSON.stringify(heard)}`);
    return JSON.stringify(heard);
  });
  await step(page, 'next track', async () => {
    const before = await sound(page);
    await page.getByRole('button', { name: 'Next track' }).first().click();
    await page.waitForTimeout(1500);
    const after = await sound(page);
    must(after?.src !== before?.src && after?.playing, `${JSON.stringify(before)} then ${JSON.stringify(after)}`);
    return `${before.src} to ${after.src}`;
  });
  await step(page, 'volume down, and pause', async () => {
    const slider = page.getByRole('slider', { name: 'Volume' }).first();
    await slider.focus();
    for (let n = 0; n < 5; n += 1) await page.keyboard.press('ArrowLeft');
    const low = await sound(page);
    await page.locator('[data-bar-key="play"]').first().click();
    await page.waitForTimeout(700);
    const after = await sound(page);
    return `volume ${low?.volume}; after the press playing: ${after?.playing}`;
  });
  await step(page, 'a new post', async () => {
    await page.getByRole('button', { name: '+ NEW POST' }).first().click();
    await page.waitForTimeout(800);
    await page.getByLabel(/TITLE/i).first().fill('The walk was here');
    await page.locator('textarea:visible').first().fill('A post made by the walk, with a word nobody else uses: quibblewort.');
    await page.getByRole('button', { name: /^\[? ?(POST|PUBLISH|SEND)/i }).first().click();
    await page.getByText('The walk was here', { exact: false }).first().waitFor();
    return 'the post stands on the board';
  });
  await step(page, 'open it and reply', async () => {
    await page.getByText('The walk was here', { exact: false }).first().click();
    await page.waitForTimeout(800);
    const reply = page.getByRole('button', { name: /REPLY|COMMENT/i }).first();
    if (await reply.count()) await reply.click().catch(() => undefined);
    await page.locator('textarea:visible').last().fill('A reply from the walk.');
    await page.getByRole('button', { name: /^\[? ?(REPLY|POST|SEND|COMMENT)/i }).last().click();
    await page.getByText('A reply from the walk.').first().waitFor();
    return 'the reply stands under it';
  });
  await step(page, 'SEARCH finds the post', async () => {
    await page.locator('#site-search-box, [data-dock-window="search"] input').first().isVisible().catch(() => false);
    await page.getByRole('button', { name: /SEARCH/i }).or(page.getByRole('link', { name: /SEARCH/i })).first().click();
    await page.waitForTimeout(900);
    await page.locator('#site-search-box').first().fill('quibblewort');
    await page.waitForTimeout(3000);
    const words = await page.locator('[data-site-search]').first().innerText();
    must(/The walk was here/i.test(words), `not among: ${short(words, 300)}`);
    return short(words);
  });
  await step(page, 'a letter to a friend', async () => {
    await go(page, `/profile/${ME}`);
    await page.locator('[data-new-letter-key]').first().click();
    await page.waitForTimeout(800);
    return short(await page.locator('[role="dialog"]').last().innerText());
  });
  await step(page, 'my profile, and EDIT PROFILE', async () => {
    await go(page, `/profile/${ME}`);
    const words = await text(page);
    must(/WALKER/.test(words), 'my name is not there');
    await page.getByRole('button', { name: /EDIT PROFILE/i }).or(page.getByRole('link', { name: /EDIT PROFILE/i })).first().click();
    await page.waitForTimeout(1500);
    return short(await page.locator('[role="dialog"], main').last().innerText());
  });
  await step(page, "a friend's profile", async () => {
    await go(page, '/profile/mock-friend');
    return must(/FRIEND/.test(await text(page)), 'no name') && short(await page.locator('main, body').first().innerText());
  });
  await step(page, 'COMMS', async () => {
    await go(page, '/forum', 'button:has-text("+ NEW POST")');
    await page.getByRole('button', { name: /COMMS/i }).first().click();
    await page.waitForTimeout(1000);
    const box = page.getByPlaceholder(/message|say|write/i).first();
    await box.fill('hello from the walk');
    await box.press('Enter');
    await page.getByText('hello from the walk').first().waitFor();
    return 'the line stands in COMMS';
  });
  await step(page, 'MEDIA opens', async () => {
    await go(page, '/media', 'li[data-view]');
    return `${await page.locator('li[data-view]').count()} cards`;
  });
  await step(page, 'MEDIA: play the first video', async () => {
    await page.locator('li[data-view] button[data-thumb-play]').first().click();
    await page.waitForTimeout(4000);
    const frames = page.frames().length;
    return `frames ${frames}; sound ${JSON.stringify(await sound(page))}`;
  });
  await step(page, 'MEDIA: search', async () => {
    const box = page.getByLabel(/SEARCH MEDIA/i).first();
    await box.fill('mock');
    await box.press('Enter');
    await page.waitForTimeout(4000);
    return `${page.url().replace(BASE, '')}: ${await page.locator('li[data-view]').count()} cards`;
  });
  await step(page, 'MEDIA: add to the queue', async () => {
    const card = page.locator('li[data-view]').first();
    await card.hover();
    await card.getByRole('button', { name: /QUEUE/i }).first().click();
    await page.waitForTimeout(1200);
    return short(await page.locator('[data-bar-queue]').first().getAttribute('data-bar-queue').catch(() => 'no number'));
  });
  await step(page, 'QUEUE window', async () => {
    await page.getByRole('button', { name: /QUEUE/i }).last().click();
    await page.waitForTimeout(1200);
    return short(await page.locator('[data-dock-window]').last().innerText());
  });
  await step(page, 'ROOM from the dock', async () => {
    await go(page, '/forum', 'button:has-text("+ NEW POST")');
    await page.locator('[data-dock-key="room"]').first().click();
    await page.waitForTimeout(3500);
    return short(await page.locator('[data-dock-window]').last().innerText(), 300);
  });
  await step(page, 'ROOM: say something in the chat', async () => {
    const box = page.locator('[data-dock-window] textarea:visible, [data-dock-window] input[type="text"]:visible').last();
    await box.fill('chat from the walk');
    await box.press('Enter');
    await page.getByText('chat from the walk').first().waitFor();
    return 'the line stands in the chat';
  });
  for (const [name, address] of [['STREAM', '/streams'], ['HISTORY', '/forum?history=1'], ['DISCOVER', '/discover'], ['READ', '/read'], ['FILES', '/files'], ['DOCS', '/docs'], ['LORE', '/lore'], ['PROJECTS', '/projects'], ['COMIC', '/comic'], ['ANIMATE', '/animate'], ['ACCOUNT', '/account'], ['USERS', '/users'], ['LEAGUEBOT', '/leaguebot'], ['BROWSER', '/browser']]) {
    await step(page, `${name} opens`, async () => {
      await go(page, address);
      await page.waitForTimeout(2500);
      const words = short(await page.locator('main').last().innerText().catch(() => text(page)), 260);
      must(!/THIS PAGE STOPPED|404|COULD NOT BE FOUND/i.test(words), words);
      return words;
    });
  }
  say(`PAGE ERRORS desktop: ${problems.length === 0 ? 'none' : [...new Set(problems)].join(' || ')}`);
  await context.close();
}

async function phone(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    extraHTTPHeaders: { 'Sec-CH-UA-Mobile': '?1' },
  });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(short(error, 160)));
  page.setDefaultTimeout(15_000);
  for (const [name, address] of [['home', '/'], ['forum', '/forum'], ['media', '/media'], ['rooms', '/streams'], ['my profile', `/profile/${ME}`], ['users', '/users'], ['read', '/read'], ['comic', '/comic'], ['account', '/account'], ['leaguebot', '/leaguebot']]) {
    await step(page, `phone: ${name}`, async () => {
      await go(page, address);
      await page.waitForTimeout(3000);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const words = short(await text(page), 240);
      must(!/THIS PAGE STOPPED|COULD NOT BE FOUND/i.test(words), words);
      must(wide <= 1, `scrolls sideways by ${wide} px at ${page.url()}`);
      return `${page.url().replace(BASE, '')}: ${words}`;
    });
  }
  say(`PAGE ERRORS phone: ${problems.length === 0 ? 'none' : [...new Set(problems)].join(' || ')}`);
  await context.close();
}

/** Round 2: what round 1 pressed by a wrong name, and the questions it left open. */
async function daily(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(short(error, 160)));
  page.setDefaultTimeout(15_000);
  const board = () => go(page, '/forum', 'button:has-text("+ NEW POST")');
  const win = (name) => page.locator(`[data-dock-window="${name}"]`).last();

  await step(page, 'a new post', async () => {
    await board();
    await page.getByRole('button', { name: '+ NEW POST' }).first().click();
    const body = page.getByLabel('Comment body').first();
    await body.waitFor();
    const form = page.locator('[role="dialog"], form').filter({ has: body }).last();
    await form.locator('input[type="text"]:visible, input:not([type]):visible').first().fill('The walk was here');
    await body.fill('A post made by the walk, with a word nobody else uses: quibblewort.');
    await page.getByRole('button', { name: /FILE POST/ }).first().click();
    await page.getByText('The walk was here').first().waitFor();
    return 'the post stands on the board';
  });
  await step(page, 'open the post and reply', async () => {
    await page.getByText('The walk was here').first().click();
    await page.waitForTimeout(1200);
    const box = page.getByLabel('Comment body').last();
    if (!(await box.isVisible().catch(() => false))) await page.getByRole('button', { name: /REPLY|COMMENT/i }).first().click();
    await box.fill('A reply from the walk.');
    await page.getByRole('button', { name: /FILE (COMMENT|REPLY)|^\[? ?(REPLY|COMMENT|POST|SEND)/i }).last().click();
    await page.getByText('A reply from the walk.').first().waitFor();
    return 'the reply stands under it';
  });
  await step(page, 'reload: post and reply are still there', async () => {
    await board();
    await page.getByText('The walk was here').first().click();
    await page.getByText('A reply from the walk.').first().waitFor();
    return 'both there';
  });
  await step(page, 'SEARCH finds the post and goes to it', async () => {
    await board();
    await page.locator('[data-search-key]').first().click();
    await page.locator('#site-search-box').first().fill('quibblewort');
    const hit = page.locator('[data-site-search] a', { hasText: /The walk was here/i }).first();
    await hit.waitFor({ timeout: 20_000 });
    await hit.click();
    await page.waitForTimeout(1500);
    return `${page.url().replace(BASE, '')}; the post's words on screen: ${await page.getByText('quibblewort').first().isVisible()}`;
  });
  await step(page, 'COMMS: write a line to everybody', async () => {
    await go(page, '/comms');
    const box = page.locator('#comms-page-body');
    await box.waitFor({ timeout: 60_000 });
    await box.fill('hello from the walk');
    await box.press('Enter');
    await page.getByText('hello from the walk').first().waitFor();
    return short(await page.locator('main').last().innerText(), 200);
  });
  await step(page, 'a letter made and opened', async () => {
    await go(page, `/profile/${ME}`);
    await page.locator('[data-new-letter-key]').first().click();
    await page.locator('#new-letter-name').fill('A letter from the walk');
    await page.getByRole('button', { name: /MAKE LETTER/i }).first().click();
    await page.waitForTimeout(2500);
    return `${page.url().replace(BASE, '')}: ${short(await page.locator('[role="dialog"], [data-dock-window]').last().innerText(), 200)}`;
  });
  await step(page, 'EDIT PROFILE: about me, saved, seen on the profile', async () => {
    await go(page, `/profile/${ME}`);
    await page.getByRole('button', { name: /EDIT PROFILE/i }).first().click();
    await page.waitForTimeout(1200);
    const about = page.locator('textarea:visible').first();
    await about.fill('Walks the site.');
    await page.getByRole('button', { name: /SAVE|APPLY|DONE/i }).first().click();
    await page.waitForTimeout(1500);
    await go(page, `/profile/${ME}`);
    return must(/Walks the site/i.test(await text(page)), 'the words are not on the profile after a reload') && 'the words stand on the profile after a reload';
  });
  for (const [what, name] of [['a song', 'recording'], ['a video', 'PeerTube video'], ['a podcast', 'podcast episode']]) {
    await step(page, `MEDIA: play ${what}`, async () => {
      await go(page, '/media', 'li[data-view]');
      const card = page.locator('li[data-view]', { hasText: name }).first();
      await card.scrollIntoViewIfNeeded();
      await card.locator('button[data-thumb-play]').first().click();
      const seen = [];
      for (let n = 0; n < 8; n += 1) {
        await page.waitForTimeout(1000);
        seen.push(JSON.stringify(await sound(page)));
      }
      const outside = page.frames().slice(1).map((frame) => frame.url()).filter((url) => url.startsWith('http')).map((url) => new URL(url).host);
      const bar = short(await page.locator('[data-tour="music"], [data-foot-strip]').first().innerText().catch(() => ''), 140);
      must(outside.length > 0 || /"playing":true/.test(seen.at(-1)), `nothing plays; the bar says: ${bar}; ${seen.at(-1)}`);
      return `frames from ${outside.join(', ') || 'none'}; ${seen.at(-1)}; the bar: ${bar}`;
    });
  }
  await step(page, 'MEDIA: search by typing', async () => {
    await go(page, '/media', 'li[data-view]');
    const box = page.locator('form[aria-label="Search media"] input').first();
    await box.fill('mock');
    await box.press('Enter');
    await page.waitForTimeout(6000);
    return `${page.url().replace(BASE, '')}: ${await page.locator('li[data-view]').count()} cards`;
  });
  await step(page, 'WATCH LATER: two saved, the newest first', async () => {
    await go(page, '/media', 'li[data-view]');
    const titles = [];
    for (const n of [0, 1]) {
      const card = page.locator('li[data-view]').nth(n);
      titles.push(short(await card.locator('p[id^="web-row-"], h3, a').first().innerText(), 20));
      await card.getByRole('button', { name: /^More for/ }).first().click();
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: /WATCH LATER/i }).filter({ hasNotText: 'what you saved' }).last().click();
      await page.waitForTimeout(900);
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: /^Watch Later/ }).first().click();
    await page.waitForTimeout(2500);
    return `saved ${titles.join(' then ')}; shown: ${short(await page.locator('main').last().innerText(), 420)}`;
  });
  await step(page, 'QUEUE: two queued, then dragged into another order', async () => {
    await go(page, '/media', 'li[data-view]');
    for (const n of [0, 1, 2]) {
      await page.locator('li[data-view]').nth(n).getByRole('button', { name: /^Add / }).first().click();
      await page.waitForTimeout(900);
      const queue = page.getByRole('button', { name: /QUEUE/i }).filter({ hasText: /\+ ?QUEUE|ADD TO QUEUE/i }).last();
      if (await queue.isVisible().catch(() => false)) await queue.click();
      await page.waitForTimeout(700);
    }
    await page.locator('[data-bar-queue]').first().click();
    await page.waitForTimeout(1500);
    return `the bar says ${await page.locator('[data-bar-queue]').first().getAttribute('data-bar-queue')}; ${short(await page.locator('[data-dock-window]').last().innerText(), 320)}`;
  });
  await step(page, 'ROOM: open it, and say something', async () => {
    await board();
    const open = async () => (await win('stream').isVisible().catch(() => false));
    if (!(await open())) await page.locator('[data-dock-key="room"]').first().click();
    await page.waitForTimeout(3000);
    must(await open(), 'no room window after pressing ROOM');
    let box = page.getByPlaceholder('Say something...').first();
    if (!(await box.isVisible().catch(() => false))) await win('stream').getByRole('button', { name: /CHAT/ }).first().click();
    await box.fill('chat from the walk');
    await box.press('Enter');
    await page.getByText('chat from the walk').first().waitFor();
    return short(await win('stream').innerText(), 260);
  });
  await step(page, 'one song alone: does it call me streaming', async () => {
    await board();
    await page.locator('[data-bar-key="play"]').first().click().catch(() => undefined);
    await page.waitForTimeout(3000);
    const words = await text(page);
    return `IS STREAMING on the page: ${/IS STREAMING/.test(words)}; GO LIVE pressed: no; rooms: ${short(await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[]}').rooms.map((room) => [room.origin, room.privacy, room.isPublic, room.endedAt === null]))), 200)}`;
  });
  await step(page, 'a wrong address', async () => {
    const answer = await page.goto(`${BASE}/no-such-page`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    const words = short(await text(page), 400);
    return `${answer.status()}: ${words}`;
  });
  await step(page, 'STREAM opens', async () => {
    await go(page, '/stream');
    await page.waitForTimeout(3000);
    return short(await page.locator('main').last().innerText(), 300);
  });
  say(`PAGE ERRORS daily: ${problems.length === 0 ? 'none' : [...new Set(problems)].join(' || ')}`);
  await context.close();
}

/** Round 3: what is still open of the daily things. */
async function third(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(short(error, 160)));
  page.setDefaultTimeout(15_000);
  const board = () => go(page, '/forum', 'button:has-text("+ NEW POST")');

  await step(page, 'a new post', async () => {
    await board();
    await page.getByRole('button', { name: '+ NEW POST' }).first().click();
    await page.getByPlaceholder('Write the post...').fill('A post made by the walk, with a word nobody else uses: quibblewort.');
    await page.locator('input[type="text"]:visible, input:not([type]):visible').last().fill('The walk was here');
    await page.getByRole('button', { name: /FILE POST/ }).click();
    await page.getByText('The walk was here').first().waitFor();
    return 'the post stands on the board';
  });
  await step(page, 'open the post and reply', async () => {
    await page.getByText('The walk was here').first().click();
    await page.waitForTimeout(1200);
    const box = page.locator('textarea:visible').last();
    if (!(await box.isVisible().catch(() => false))) await page.getByRole('button', { name: /REPLY|COMMENT/i }).first().click();
    await page.locator('textarea:visible').last().fill('A reply from the walk.');
    await page.getByRole('button', { name: /FILE|REPLY|SEND/i }).last().click();
    await page.getByText('A reply from the walk.').first().waitFor();
    return 'the reply stands under it';
  });
  await step(page, 'SEARCH finds the post and goes to it', async () => {
    await board();
    await page.locator('[data-search-key]').first().click();
    await page.locator('#site-search-box').first().fill('quibblewort');
    const hit = page.locator('[data-site-search] a', { hasText: /The walk was here/i }).first();
    await hit.waitFor({ timeout: 20_000 });
    await hit.click();
    await page.waitForTimeout(1500);
    return `${page.url().replace(BASE, '')}; its words on screen: ${await page.getByText('quibblewort').last().isVisible()}`;
  });
  await step(page, 'COMMS: a message to FRIEND', async () => {
    await go(page, '/comms');
    await page.getByRole('button', { name: /NEW MESSAGE/ }).first().click();
    await page.waitForTimeout(800);
    const pick = page.locator('main select:visible').first();
    if (await pick.isVisible().catch(() => false)) await pick.selectOption({ label: 'FRIEND' });
    else await page.locator('main').getByText('FRIEND').first().click();
    await page.waitForTimeout(800);
    const box = page.locator('main textarea:visible, main input[type="text"]:visible').last();
    await box.fill('hello from the walk');
    await box.press('Enter');
    await page.waitForTimeout(1500);
    const words = short(await page.locator('main').last().innerText(), 300);
    must(/hello from the walk/.test(words), words);
    return words;
  });
  await step(page, 'MEDIA: a podcast whose host is silent: what is said', async () => {
    await go(page, '/media', 'li[data-view]');
    const card = page.locator('li[data-view]', { hasText: 'podcast episode' }).first();
    await card.scrollIntoViewIfNeeded();
    const before = short(await card.innerText(), 300);
    await card.locator('button[data-thumb-play]').first().click();
    const said = [];
    for (const wait of [1, 4, 10, 30]) {
      await page.waitForTimeout(wait * 1000);
      said.push(`+${wait}s card: ${short(await card.innerText(), 260) === before.slice(0, 260) ? 'unchanged' : short(await card.innerText(), 260)}; sound ${JSON.stringify(await sound(page))}`);
    }
    return said.join(' // ').slice(0, 400);
  });
  await step(page, 'WATCH LATER: two saved, the newest first', async () => {
    await go(page, '/media', 'li[data-view]');
    const titles = [];
    for (const name of ['PeerTube video', 'real recording']) {
      const card = page.locator('li[data-view]', { hasText: name }).first();
      await card.scrollIntoViewIfNeeded();
      await card.hover();
      titles.push(name);
      await card.getByRole('button', { name: /^More for/ }).first().click();
      await page.waitForTimeout(700);
      await card.locator('[data-watch-later]').last().click({ force: true });
      await page.waitForTimeout(900);
    }
    await page.getByRole('button', { name: /^Watch Later/ }).first().click();
    await page.waitForTimeout(3000);
    return `saved ${titles.join(' then ')}; shown: ${short(await page.locator('main').last().innerText(), 420)}`;
  });
  await step(page, 'QUEUE: three queued from the cards, then one dragged', async () => {
    await go(page, '/media', 'li[data-view]');
    for (const name of ['PeerTube video', 'real recording', 'Openverse audio']) {
      const card = page.locator('li[data-view]', { hasText: name }).first();
      await card.scrollIntoViewIfNeeded();
      await card.hover();
      await card.locator('[data-queue-hover]').first().click({ force: true });
      await page.waitForTimeout(1200);
    }
    const waiting = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"queue":[]}').queue.map((entry) => entry.link?.title ?? entry.mediaItemId));
    await page.getByRole('button', { name: /QUEUE/ }).last().click();
    await page.waitForTimeout(1500);
    return `in the queue: ${JSON.stringify(waiting)}`;
  });
  say(`PAGE ERRORS third: ${problems.length === 0 ? 'none' : [...new Set(problems)].join(' || ')}`);
  await context.close();
}

/** Round 4: the wishes of every day no green drive holds. */
async function fourth(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(short(error, 160)));
  page.setDefaultTimeout(15_000);
  const board = () => go(page, '/forum', 'button:has-text("+ NEW POST")');
  const keys = (scope) => scope.evaluate((node) => [...node.querySelectorAll('button, a, input, select')].map((key) => (key.getAttribute('aria-label') ?? key.textContent ?? '').trim().slice(0, 40)).filter(Boolean).join(' | ').slice(0, 380));
  const lastWindow = () => page.locator('[data-dock-window]:visible').last();

  await step(page, 'R13 no song on arrival', async () => {
    await board();
    await page.waitForTimeout(4000);
    const now = await sound(page);
    must(now.playing === false, 'a song plays by itself');
    return `${JSON.stringify(now)}; ${short(await page.locator('[data-tour="music"]').first().innerText().catch(() => ''), 100)}`;
  });
  await step(page, 'a post opens itself; reply; still there after a reload', async () => {
    await page.getByRole('button', { name: '+ NEW POST' }).first().click();
    await page.getByPlaceholder('Write the post...').fill('A post made by the walk: quibblewort.');
    await page.locator('input[type="text"]:visible, input:not([type]):visible').last().fill('The walk was here');
    await page.getByRole('button', { name: /FILE POST/ }).click();
    await page.waitForTimeout(2000);
    const row = page.locator('article', { hasText: 'The walk was here' }).first();
    const open = await row.locator('details').first().getAttribute('open');
    const box = row.locator('textarea').first();
    if (!(await box.isVisible().catch(() => false))) await row.getByRole('button', { name: /REPLY|COMMENT/i }).first().click();
    await box.fill('A reply from the walk.');
    await row.getByRole('button', { name: /^\[ (FILE|REPLY|SEND|POST|COMMENT)[^+]*\]$/i }).last().click();
    await page.waitForTimeout(1500);
    must(/A reply from the walk/.test(await row.innerText()), `no reply; keys: ${await keys(row)}`);
    await board();
    const again = page.locator('article', { hasText: 'The walk was here' }).first();
    await again.locator('summary').first().click({ position: { x: 60, y: 10 } });
    await page.waitForTimeout(1200);
    must(/A reply from the walk/.test(await again.innerText()), 'the reply is gone after a reload');
    return `opened by itself: ${open !== null}; the reply is there after a reload`;
  });
  await step(page, 'F02 the board opens with my last view', async () => {
    await board();
    await page.locator('main button:visible, main a:visible', { hasText: /^\[? ?GALLERY ?\]?$/ }).first().click();
    await page.waitForTimeout(1500);
    await go(page, '/docs');
    await page.waitForTimeout(1500);
    await go(page, '/forum');
    await page.waitForTimeout(4000);
    const on = await page.locator('main [aria-pressed="true"]:visible, main [aria-selected="true"]:visible, main [aria-current]:visible').allInnerTexts();
    return `${page.url().replace(BASE, '')}; on: ${short(on.join(', '), 160)}`;
  });
  await step(page, 'R02 a MEDIA card dragged to the bar', async () => {
    await go(page, '/media', 'li[data-view]');
    const card = page.locator('li[data-view]', { hasText: 'PeerTube video' }).first();
    await card.scrollIntoViewIfNeeded();
    const from = await card.locator('[data-card-thumb]').boundingBox();
    const bar = await page.locator('[data-bars-foot]').first().boundingBox();
    await page.mouse.move(from.x + 90, from.y + 60);
    await page.mouse.down();
    for (let n = 1; n <= 16; n += 1) await page.mouse.move(from.x + 90 + ((bar.x + bar.width / 3 - from.x - 90) * n) / 16, from.y + 60 + ((bar.y + bar.height / 2 - from.y - 60) * n) / 16);
    await page.waitForTimeout(500);
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const prompt = page.locator('[data-bar-prompt]').first();
    must(await prompt.isVisible(), 'no prompt after the drop');
    const words = short(await prompt.innerText(), 240);
    await page.screenshot({ path: path.join(__dirname, '..', 'shots', 'site-walk', 'r02-prompt.png') }).catch(() => undefined);
    await prompt.locator('[data-bar-prompt-key]').first().click();
    await page.waitForTimeout(1500);
    return words;
  });
  await step(page, 'RC09 what plays goes on while I go through the site', async () => {
    await go(page, '/media', 'li[data-view]');
    const card = page.locator('li[data-view]', { hasText: 'real recording' }).first();
    await card.scrollIntoViewIfNeeded();
    await card.locator('button[data-thumb-play]').first().click();
    await page.waitForTimeout(6000);
    const before = await sound(page);
    const seen = [];
    for (const name of ['DOCS', 'STREAM', 'PROJECTS']) {
      await page.locator('nav a:visible, header a:visible, main a:visible', { hasText: new RegExp(`^${name}$`) }).first().click();
      await page.waitForTimeout(3500);
      seen.push(`${page.url().replace(BASE, '')} ${JSON.stringify(await sound(page))}`);
    }
    const after = await sound(page);
    must(after.playing && after.at > before.at, `${JSON.stringify(before)} then ${seen.join('; ')}`);
    return `${before.at} then ${seen.join('; ')}`;
  });
  await step(page, 'MB09 HISTORY names what was played', async () => {
    await board();
    await page.getByRole('button', { name: /HISTORY/ }).first().click();
    await page.waitForTimeout(3000);
    return short(await lastWindow().innerText(), 400);
  });
  await step(page, 'M15 the medium MEDIA window', async () => {
    await board();
    await page.locator('[data-dock-key="media"]').first().click();
    await page.waitForTimeout(6000);
    const win = lastWindow();
    const box = await win.boundingBox();
    return `${Math.round(box.width)}x${Math.round(box.height)}; ${short(await win.innerText(), 260)}`;
  });
  await step(page, 'MB25 sorted, and turned round', async () => {
    await go(page, '/media?q=mock', 'li[data-view]');
    await page.waitForTimeout(3000);
    const order = () => page.locator('li[data-view]').evaluateAll((list) => list.slice(0, 4).map((row) => (row.textContent ?? '').match(/MOCK [A-Z]+ \d+/)?.[0] ?? (row.textContent ?? '').trim().slice(0, 18)).join(','));
    const first = await order();
    await page.locator('[data-search-sort] button, button[data-search-sort], select[data-search-sort]').first().click();
    await page.waitForTimeout(1200);
    const offered = await page.locator('[data-search-sort-by]').allInnerTexts();
    return `${first}; offered: ${short(offered.join(' '), 200)}; keys: ${await keys(page.locator('[data-search-sort]').first())}`;
  });
  await step(page, 'SA08 VANITY in the music window', async () => {
    await board();
    await page.getByRole('button', { name: /MUSIC/ }).first().click();
    await page.waitForTimeout(2500);
    const win = lastWindow();
    await win.getByText('VANITY', { exact: false }).first().click();
    await page.waitForTimeout(2500);
    return short(await win.innerText(), 360);
  });
  await step(page, 'MB08 RECOMMENDATIONS', async () => {
    await go(page, '/recommendations');
    await page.waitForTimeout(3000);
    return short(await page.locator('main').last().innerText(), 300);
  });
  await step(page, 'S08 the modules at the bottom can be hidden', async () => {
    await board();
    await page.locator('[data-dock-hide]').first().click();
    await page.mouse.move(700, 300);
    await page.waitForTimeout(1500);
    const hidden = await page.locator('[data-dock-key="media"]').first().isVisible();
    await page.mouse.move(700, 898);
    await page.waitForTimeout(1200);
    return `after the arrow the keys show: ${hidden}; ${short(await page.evaluate(() => document.querySelector('[data-foot-hide]')?.outerHTML.slice(0, 160) ?? 'no edge'), 200)}`;
  });
  await step(page, 'MB04 READ: a book opens in the reader', async () => {
    await go(page, '/read');
    await page.waitForTimeout(4000);
    const words = short(await page.locator('main').last().innerText(), 200);
    const book = page.locator('main a[href*="/read/"]:visible').first();
    if ((await book.count()) === 0) return `READ: ${words}; no book link; keys: ${await keys(page.locator('main').last())}`;
    await book.click();
    await page.waitForTimeout(7000);
    return `${page.url().replace(BASE, '')}: ${short(await page.locator('main').last().innerText(), 260)}`;
  });
  await step(page, 'MB02 MB03 a book: its copies and MARK AS READ', async () => {
    await go(page, '/media?in=books&q=alice', 'li[data-view]');
    await page.waitForTimeout(6000);
    const link = page.locator('a[href*="/media/book/"]').first();
    const href = (await link.count()) === 0 ? null : await link.getAttribute('href');
    must(href !== null, `no book link; ${short(await page.locator('main').last().innerText(), 300)}`);
    await go(page, href);
    await page.waitForTimeout(6000);
    return `${href}: ${short(await page.locator('main').last().innerText(), 400)}`;
  });
  say(`PAGE ERRORS fourth: ${problems.length === 0 ? 'none' : [...new Set(problems)].join(' || ')}`);
  await context.close();
}

/** Round 5: what round 4 left open. */
async function fifth(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(short(error, 160)));
  page.setDefaultTimeout(15_000);
  const main = async (most = 360) => short(await page.locator('main').last().innerText(), most);
  const dockTop = async () => Math.round((await page.locator('[data-dock-key="media"]').first().boundingBox())?.y ?? -1);

  await step(page, 'S08 the arrow, the pointer away, the foot', async () => {
    await go(page, '/forum', 'button:has-text("+ NEW POST")');
    await page.waitForTimeout(1500);
    const before = await dockTop();
    await page.locator('[data-dock-hide]').first().click();
    await page.mouse.move(700, 300);
    await page.waitForTimeout(3000);
    const away = await dockTop();
    await page.screenshot({ path: path.join(__dirname, '..', 'shots', 'site-walk', 's08-away.png') });
    await page.mouse.move(700, 899);
    await page.waitForTimeout(2500);
    const back = await dockTop();
    await page.locator('[data-dock-hide]').first().click().catch(() => undefined);
    must(away === -1 || away >= 900, `still on the screen: top ${before}, ${away}, ${back}`);
    return `top of the MEDIA key: ${before}, pointer away ${away}, at the foot ${back}`;
  });
  await step(page, 'MB25 the order of a search', async () => {
    await go(page, '/media?q=mock', 'li[data-view]');
    await page.waitForTimeout(3000);
    const order = () => page.locator('li[data-view]').evaluateAll((list) => list.slice(0, 5).map((row) => (row.textContent ?? '').match(/MOCK [A-Z]+ \d+/)?.[0] ?? (row.textContent ?? '').trim().slice(0, 18)).join(','));
    await page.getByRole('button', { name: /OPTIONS/ }).first().click();
    await page.waitForTimeout(800);
    await page.locator('[data-order-toggle]').first().click();
    await page.waitForTimeout(800);
    const panel = page.locator('[data-order-panel]').first();
    const offered = short(await panel.innerText(), 260);
    const seen = [await order()];
    for (const name of [/NEWEST|DATE/i, /REVERSE|OLDEST|TURN/i]) {
      const key = panel.getByRole('button', { name }).first();
      if ((await key.count()) === 0) { seen.push(`no key ${name}`); continue; }
      await key.click();
      await page.waitForTimeout(5000);
      seen.push(`${await order()} (${page.url().replace(BASE, '')})`);
    }
    return `${offered}; ${seen.join(' // ')}`;
  });
  await step(page, 'MB02 MB03 a book page: its copies, MARK AS READ', async () => {
    await go(page, '/media/book/books:OL138052W');
    await page.waitForTimeout(12_000);
    const first = await main(420);
    const key = page.getByRole('button', { name: /MARK AS READ/i }).first();
    await key.click();
    await page.waitForTimeout(1500);
    const marked = short(await page.locator('main').last().innerText(), 2000).match(/.{0,40}(MARKED|READ ✓|✓ READ|READ ON|NOT READ).{0,40}/)?.[0] ?? 'no word';
    await go(page, '/read');
    await page.waitForTimeout(4000);
    return `${first}; after the press: ${marked}; READ: ${await main(260)}`;
  });
  await step(page, 'MB04 the book opened in the reader', async () => {
    await go(page, '/media/book/books:OL138052W');
    await page.waitForTimeout(10_000);
    await page.locator('main a:visible, main button:visible', { hasText: /^\[? ?(▶ )?READ( HERE| NOW| IT)?( ↗)? ?\]?$/ }).first().click();
    await page.waitForTimeout(12_000);
    return `${page.url().replace(BASE, '')}: ${await main(300)}`;
  });
  await step(page, 'SA14 DISCOVER: the map of words', async () => {
    await go(page, '/discover');
    await page.waitForTimeout(5000);
    return main(420);
  });
  await step(page, 'M15 more cards at the foot of the MEDIA window', async () => {
    await go(page, '/forum', 'button:has-text("+ NEW POST")');
    await page.locator('[data-dock-key="media"]').first().click();
    await page.waitForTimeout(6000);
    const win = page.locator('[data-dock-window="media"]').first();
    const cards = () => win.locator('li:has(img), li:has([data-card-thumb]), article').count();
    const before = await cards();
    const box = await win.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let n = 0; n < 25; n += 1) await page.mouse.wheel(0, 900);
    await page.waitForTimeout(4000);
    return `${before} then ${await cards()}; at the foot: ${short((await win.innerText()).slice(-200), 200)}`;
  });
  say(`PAGE ERRORS fifth: ${problems.length === 0 ? 'none' : [...new Set(problems)].join(' || ')}`);
  await context.close();
}

/** Round 6: a book's page and the reader, EDIT LAYOUT, the door; then the phone, wish by wish. */
async function sixth(browser) {
  const open = async (options, who) => {
    const context = await browser.newContext(options);
    if (who === null) await context.addInitScript(() => localStorage.setItem('debaser.tour.v2', 'skipped'));
    else await context.addInitScript(seed, who);
    const page = await context.newPage();
    page.on('pageerror', (error) => say(`PAGE ERROR ${short(error, 160)}`));
    page.setDefaultTimeout(15_000);
    return page;
  };
  const main = async (page, most = 360) => short(await page.locator('main').last().innerText(), most);
  const keys = (page) => page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea')].filter((key) => key.getClientRects().length > 0).map((key) => (key.getAttribute('aria-label') ?? (key.textContent || key.getAttribute('placeholder')) ?? '').trim().slice(0, 30)).filter(Boolean).join(' | ').slice(0, 500));
  const ALICE = '/media/book/books:OL138052W';
  const desk = await open({ viewport: { width: 1440, height: 900 } }, ME);

  await step(desk, 'MB02 a book and all its copies', async () => {
    await go(desk, ALICE);
    await desk.locator('[data-edition]').first().waitFor({ timeout: 60_000 });
    await desk.locator('[data-edition]').first().scrollIntoViewIfNeeded();
    return `${short(await desk.locator('[data-editions-count]').first().innerText(), 120)}; shown ${await desk.locator('[data-edition]').count()}; first: ${short(await desk.locator('[data-edition]').first().innerText(), 200)}`;
  });
  await step(desk, 'MB03 MARK AS READ, and READ has it', async () => {
    await desk.getByRole('button', { name: /MARK AS READ/i }).first().click();
    await desk.getByRole('button', { name: /NOT READ/i }).first().waitFor();
    await go(desk, '/read');
    await desk.waitForTimeout(4000);
    const words = await main(desk, 2000);
    must(/Alice/i.test(words), words.slice(0, 300));
    return words.match(/.{0,80}Alice.{0,80}/i)?.[0] ?? '';
  });
  await step(desk, 'MB04 a copy opened in the reader', async () => {
    await go(desk, ALICE);
    await desk.locator('[data-edition]').first().waitFor({ timeout: 60_000 });
    const key = desk.locator('main a, main button').filter({ hasText: /^\[ READ( GUTENBERG TEXT| IPFS COPY)? \]$/ }).first();
    const what = `${await key.innerText()} ${await key.getAttribute('href')}`;
    await key.click();
    await desk.waitForTimeout(15_000);
    return `${what} -> ${desk.url().replace(BASE, '')}: ${await main(desk, 260)}`;
  });
  await step(desk, 'S13 EDIT LAYOUT: a block added, saved, there after a reload', async () => {
    await go(desk, `/profile/${ME}`);
    await desk.waitForTimeout(2500);
    await desk.getByRole('button', { name: /EDIT LAYOUT/i }).first().click();
    await desk.locator('[data-profile-editor]').waitFor();
    const count = () => desk.locator('[data-edit-block]').count();
    const before = await count();
    await desk.getByRole('button', { name: /\+ BLOCK/ }).click();
    const offered = short(await desk.locator('[data-block-list]').innerText(), 240);
    await desk.locator('[data-block-list] button').first().click();
    await desk.waitForTimeout(800);
    const added = await count();
    await desk.getByRole('button', { name: /SAVE LAYOUT/ }).click();
    await desk.waitForTimeout(2500);
    await go(desk, `/profile/${ME}`);
    await desk.waitForTimeout(2500);
    await desk.getByRole('button', { name: /EDIT LAYOUT/i }).first().click();
    await desk.waitForTimeout(1500);
    const after = await count();
    must(added === before + 1 && after === added, `${before}, ${added}, after the reload ${after}; offered ${offered}`);
    return `${before} then ${added}, after the reload ${after}; offered: ${offered}`;
  });
  await desk.context().close();

  const stranger = await open({ viewport: { width: 1440, height: 900 } }, null);
  await step(stranger, 'DOOR1 signed out: LOG IN opens what', async () => {
    await go(stranger, '/forum');
    await stranger.waitForTimeout(3000);
    await stranger.getByRole('button', { name: /LOG IN/ }).or(stranger.getByRole('link', { name: /LOG IN/ })).first().click();
    await stranger.waitForTimeout(3500);
    return `${stranger.url().replace(BASE, '')}; keys: ${(await keys(stranger)).slice(0, 420)}`;
  });
  await stranger.context().close();

  const thumb = {
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    extraHTTPHeaders: { 'Sec-CH-UA-Mobile': '?1' },
  };
  const lost = await open(thumb, null);
  await step(lost, 'DOOR1 phone, signed out, the plain address', async () => {
    await go(lost, '/');
    await lost.waitForTimeout(5000);
    return `${lost.url().replace(BASE, '')}; ${short(await text(lost), 220)}; keys: ${(await keys(lost)).slice(0, 260)}`;
  });
  await lost.context().close();

  const phone = await open(thumb, ME);
  await step(phone, 'phone: a post and it stands on the board', async () => {
    await go(phone, '/forum');
    await phone.locator('[data-phone-new-post]').waitFor({ timeout: 60_000 });
    await phone.locator('[data-phone-new-post]').tap();
    await phone.getByPlaceholder('Write the post...').fill('Written on the phone by the walk.');
    await phone.locator('input[type="text"]:visible, input:not([type]):visible').last().fill('From the phone');
    await phone.getByRole('button', { name: /FILE POST/ }).tap();
    await phone.getByText('From the phone').first().waitFor();
    return `${phone.url().replace(BASE, '')}; the post stands there`;
  });
  await step(phone, 'PM1 phone MEDIA, the plain address: what one meets, and a press', async () => {
    await go(phone, '/media');
    await phone.waitForTimeout(8000);
    const first = `${phone.url().replace(BASE, '')}: ${short(await text(phone), 200)}; keys: ${(await keys(phone)).slice(0, 260)}`;
    await phone.getByRole('button', { name: /LISTEN/ }).or(phone.getByRole('link', { name: /LISTEN/ })).first().tap().catch(() => undefined);
    await phone.waitForTimeout(6000);
    return `${first} // after LISTEN: ${short(await text(phone), 200)}`;
  });
  await step(phone, 'PR1 phone: ROOM, the plain address', async () => {
    await go(phone, '/stream');
    await phone.waitForTimeout(6000);
    return `${phone.url().replace(BASE, '')}: ${short(await text(phone), 260)}; keys: ${(await keys(phone)).slice(0, 260)}`;
  });
  await step(phone, 'DISC4 the record turned over', async () => {
    await go(phone, '/');
    await phone.locator('[data-disc-flip]').waitFor({ timeout: 60_000 });
    await phone.waitForTimeout(2500);
    const side = () => phone.locator('nav[aria-label^="The record"]').getAttribute('aria-label');
    const look = () => phone.locator('.disc-root').evaluate((node) => getComputedStyle(node).getPropertyValue('--disc-on') || node.getAttribute('style'));
    const before = [await side(), short(await look(), 60)];
    await phone.locator('[data-disc-flip]').tap();
    await phone.waitForTimeout(2500);
    const after = [await side(), short(await look(), 60)];
    must(before[0] !== after[0], `still ${before[0]}`);
    return `${before.join(' ')} -> ${after.join(' ')}`;
  });
  await phone.context().close();
}

/** Round 7: the phone with one thumb: only taps and swipes, and how high up the screen each tap had to reach. */
async function seventh(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    extraHTTPHeaders: { 'Sec-CH-UA-Mobile': '?1' },
  });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  page.on('pageerror', (error) => say(`PAGE ERROR ${short(error, 160)}`));
  page.setDefaultTimeout(12_000);
  const touch = await context.newCDPSession(page);
  let reach = [];
  const keys = (most = 420) => page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea')].filter((key) => { const box = key.getBoundingClientRect(); return box.width > 0 && box.bottom > 0 && box.top < innerHeight && getComputedStyle(key).visibility !== 'hidden'; }).map((key) => `${(key.getAttribute('aria-label') ?? (key.textContent || key.getAttribute('placeholder')) ?? '').trim().slice(0, 26)}@${Math.round(key.getBoundingClientRect().top)}`).join(' | ')).then((all) => all.slice(0, most));
  const tap = async (what) => {
    const key = what.first();
    await key.waitFor();
    await key.scrollIntoViewIfNeeded();
    const box = await key.boundingBox();
    reach.push(Math.round(box.y + box.height / 2));
    await key.tap();
    await page.waitForTimeout(1200);
  };
  const named = (words) => page.locator('button:visible, a:visible').filter({ hasText: words });
  const swipe = async (x0, y0, x1, y1, steps = 12) => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let n = 1; n <= steps; n += 1) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * n) / steps, y: y0 + ((y1 - y0) * n) / steps }] }); await page.waitForTimeout(16); }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(1800);
  };
  const thumb = async (name, act) => {
    reach = [];
    await step(page, `thumb: ${name}`, async () => `${await act()} [taps at ${reach.join(', ') || 'none'} of 844]`);
  };

  await thumb('the record turned by a swipe, OPEN goes in', async () => {
    await go(page, '/');
    await page.locator('[data-disc-hub]').waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2500);
    const top = () => page.locator('[data-disc-hub]').getAttribute('aria-label');
    const before = await top();
    await swipe(300, 560, 90, 640);
    const after = await top();
    await tap(page.locator('[data-disc-hub]'));
    await page.waitForTimeout(2500);
    return `${before} -> ${after} -> ${page.url().replace(BASE, '')}`;
  });
  await thumb('the board: write a post', async () => {
    await go(page, '/forum');
    await page.waitForTimeout(5000);
    const box = page.locator('textarea:visible, input:visible').last();
    if ((await box.count()) > 0) await tap(box); else await tap(named(/New post/i));
    await page.waitForTimeout(800);
    const seen = await keys();
    const words = page.locator('textarea:visible').last();
    await words.fill('Written with one thumb: quibblewort.');
    await page.waitForTimeout(600);
    const after = await keys();
    await tap(named(/^\s*\[?\s*(POST|SEND|FILE POST|PUT IT UP)\s*\]?\s*$/i));
    await page.waitForTimeout(1500);
    must(/quibblewort/.test(await text(page)), `not on the board; at first ${seen}; then ${after}`);
    return `it stands on the board; ${await keys(200)}`;
  });
  await thumb('the post opened and answered', async () => {
    await tap(page.getByText('quibblewort'));
    await page.waitForTimeout(1500);
    const seen = await keys();
    const words = page.locator('textarea:visible, input[type="text"]:visible').last();
    await tap(words);
    await words.fill('An answer with one thumb.');
    await tap(named(/^\s*\[?\s*(POST|SEND|REPLY|ANSWER|FILE (COMMENT|REPLY))\s*\]?\s*$/i));
    must(/An answer with one thumb/.test(await text(page)), `no answer; ${seen}`);
    return page.url().replace(BASE, '');
  });
  await thumb('MEDIA: WATCH, a film, back', async () => {
    await go(page, '/media');
    await page.waitForTimeout(6000);
    await tap(named(/^WATCH/));
    await page.waitForTimeout(4000);
    const list = await keys(260);
    await tap(page.locator('main button:visible:has(img), main a:visible:has(img), .disc-page button:visible:has(img), .disc-page a:visible:has(img)'));
    await page.waitForTimeout(5000);
    const film = `${page.url().replace(BASE, '')}: ${short(await text(page), 200)}; ${await keys(260)}`;
    await page.goBack();
    await page.waitForTimeout(2500);
    return `${list} // ${film} // back: ${page.url().replace(BASE, '')}`;
  });
  await thumb('MEDIA: LISTEN, a song plays, and goes on at HOME', async () => {
    await go(page, '/media');
    await page.waitForTimeout(6000);
    await tap(named(/^LISTEN/));
    await page.waitForTimeout(6000);
    await tap(page.getByText('Art Tatum').or(page.locator('.disc-page li button:visible')));
    await page.waitForTimeout(7000);
    const playing = await sound(page);
    const shown = await keys(300);
    await tap(named(/^HOME$/));
    await page.waitForTimeout(3000);
    return `${JSON.stringify(playing)}; ${shown} // HOME: ${page.url().replace(BASE, '')} ${JSON.stringify(await sound(page))}`;
  });
  await thumb('ROOM: GO LIVE, say something, leave', async () => {
    await go(page, '/stream');
    await page.waitForTimeout(5000);
    await tap(named(/GO LIVE/));
    await page.waitForTimeout(4000);
    const seen = `${page.url().replace(BASE, '')}: ${await keys()}`;
    const box = page.locator('input[type="text"]:visible, input:not([type]):visible, textarea:visible').last();
    await box.fill('from the thumb');
    await box.press('Enter');
    await page.waitForTimeout(1500);
    return `said: ${/from the thumb/.test(await text(page))}; ${seen}`;
  });
  await thumb('SEARCH finds the post', async () => {
    await go(page, '/search');
    await page.waitForTimeout(4000);
    await page.locator('input:visible').last().fill('quibblewort');
    await page.waitForTimeout(4000);
    return `${page.url().replace(BASE, '')}: ${short(await text(page), 260)}`;
  });
  await thumb('PROFILE: what can be changed', async () => {
    await go(page, `/profile/${ME}`);
    await page.waitForTimeout(4000);
    return `${page.url().replace(BASE, '')}: ${await keys(500)}`;
  });
  await context.close();
}

/** Round 8: what round 7 pressed wrongly on the phone: the record's rim, a song, FIND, the room's own chat, EDIT PROFILE. */
async function eighth(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    extraHTTPHeaders: { 'Sec-CH-UA-Mobile': '?1' },
  });
  await context.addInitScript(seed, ME);
  const page = await context.newPage();
  page.on('pageerror', (error) => say(`PAGE ERROR ${short(error, 160)}`));
  page.setDefaultTimeout(12_000);
  const touch = await context.newCDPSession(page);
  const keys = (most = 420) => page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea')].filter((key) => { const box = key.getBoundingClientRect(); return box.width > 0 && box.bottom > 0 && box.top < innerHeight && getComputedStyle(key).visibility !== 'hidden'; }).map((key) => `${(key.getAttribute('aria-label') ?? (key.textContent || key.getAttribute('placeholder')) ?? '').trim().slice(0, 26)}@${Math.round(key.getBoundingClientRect().top)}`).join(' | ')).then((all) => all.slice(0, most));
  const named = (words) => page.locator('button:visible, a:visible').filter({ hasText: words }).first();
  const arc = async (fromDegrees, toDegrees) => {
    const hub = await page.locator('[data-disc-hub]').boundingBox();
    const [cx, cy, r] = [hub.x + hub.width / 2, hub.y + hub.height / 2, 150];
    const at = (degrees) => ({ x: cx + r * Math.cos((degrees * Math.PI) / 180), y: cy + r * Math.sin((degrees * Math.PI) / 180) });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(fromDegrees)] });
    for (let n = 1; n <= 24; n += 1) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(fromDegrees + ((toDegrees - fromDegrees) * n) / 24)] }); await page.waitForTimeout(20); }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(2500);
  };

  await step(page, 'thumb: the record turned by its rim, both ways', async () => {
    await go(page, '/');
    await page.locator('[data-disc-hub]').waitFor({ timeout: 60_000 });
    await page.waitForTimeout(3000);
    const top = () => page.locator('[data-disc-hub]').getAttribute('aria-label');
    const seen = [await top()];
    await arc(-45, -100);
    seen.push(await top());
    await arc(-100, -45);
    seen.push(await top());
    must(seen[0] !== seen[1], `it did not turn: ${seen.join(' > ')}`);
    return seen.join(' > ');
  });
  await step(page, 'thumb: LISTEN, a song, HOME and it goes on', async () => {
    await go(page, '/media');
    await page.waitForTimeout(6000);
    await named(/^\s*LISTEN/).tap();
    await page.waitForTimeout(9000);
    const list = await keys(260);
    await page.locator('button:visible, a:visible').filter({ has: page.locator('img') }).first().tap().catch(async () => page.getByText(/\d+:\d\d/).first().tap());
    await page.waitForTimeout(9000);
    const playing = await sound(page);
    const shown = `${short(await text(page), 160)}; ${await keys(260)}`;
    await named(/^\s*HOME\s*$/).tap();
    await page.waitForTimeout(4000);
    const after = await sound(page);
    must(playing.playing || after.playing, `no sound: ${JSON.stringify(playing)}; list ${list}; then ${shown}`);
    return `${JSON.stringify(playing)} then at ${page.url().replace(BASE, '')} ${JSON.stringify(after)}; ${shown}`;
  });
  await step(page, 'thumb: FIND finds the post', async () => {
    await go(page, '/forum');
    await page.waitForTimeout(4000);
    await page.locator('textarea:visible, input:visible').last().tap();
    await page.waitForTimeout(600);
    await page.locator('textarea:visible').last().fill('Written with one thumb: quibblewort.');
    await named(/^\s*\[?\s*(POST|SEND|FILE POST)\s*\]?\s*$/i).tap();
    await page.waitForTimeout(1500);
    await named(/^\s*FIND\s*$/).tap();
    await page.waitForTimeout(2500);
    const box = page.locator('input[type="search"]:visible, input[type="text"]:visible, input:not([type]):visible').last();
    await box.fill('quibblewort');
    await page.waitForTimeout(5000);
    const words = short(await text(page), 320);
    must(/Written with one thumb/.test(words), `${page.url().replace(BASE, '')}: ${words}`);
    return `${page.url().replace(BASE, '')}: ${words}`;
  });
  await step(page, "thumb: my room, its settings put away, its own chat", async () => {
    await go(page, '/stream');
    await page.waitForTimeout(5000);
    await named(/GO LIVE/).tap();
    await page.waitForTimeout(4000);
    await page.getByRole('button', { name: 'Close window' }).first().tap();
    await page.waitForTimeout(1200);
    const before = await keys();
    await page.getByPlaceholder(/Say something/i).or(named(/Say something/i)).first().tap();
    await page.waitForTimeout(1000);
    const box = page.locator('textarea:visible, input[type="text"]:visible, input:not([type]):visible').last();
    await box.fill('said from the thumb');
    await box.press('Enter');
    await page.waitForTimeout(2000);
    const words = await text(page);
    must(/said from the thumb/.test(words), `not said; ${before}; then ${await keys()}`);
    return `it stands in the chat; ${short(words, 260)}`;
  });
  await step(page, 'thumb: EDIT PROFILE, a word, saved', async () => {
    await go(page, `/profile/${ME}`);
    await page.waitForTimeout(4000);
    await named(/EDIT PROFILE/).tap();
    await page.waitForTimeout(2500);
    const before = await keys();
    await page.locator('textarea:visible').first().fill('Walks with one thumb.');
    await named(/SAVE|DONE/).tap();
    await page.waitForTimeout(2000);
    await go(page, `/profile/${ME}`);
    await page.waitForTimeout(4000);
    must(/Walks with one thumb/.test(await text(page)), `not kept; ${before}`);
    return 'the words stand there after a reload';
  });
  await context.close();
}

/** Round 9: FIND on the phone; then the reader, as a reader uses it, on the desktop and on the phone. */
async function ninth(browser) {
  const open = async (options) => {
    const context = await browser.newContext(options);
    await context.addInitScript(seed, ME);
    const page = await context.newPage();
    page.on('pageerror', (error) => say(`PAGE ERROR ${short(error, 160)}`));
    page.setDefaultTimeout(15_000);
    return page;
  };
  const phone = await open({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    extraHTTPHeaders: { 'Sec-CH-UA-Mobile': '?1' },
  });
  const named = (page, words) => page.locator('button:visible, a:visible').filter({ hasText: words }).first();
  const keys = (page, most = 420) => page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea')].filter((key) => { const box = key.getBoundingClientRect(); return box.width > 0 && box.bottom > 0 && box.top < innerHeight && getComputedStyle(key).visibility !== 'hidden'; }).map((key) => (key.getAttribute('aria-label') ?? (key.textContent || key.getAttribute('placeholder')) ?? '').trim().slice(0, 28)).filter(Boolean).join(' | ')).then((all) => all.slice(0, most));
  const inBook = (page) => Promise.all(page.frames().slice(1).map((frame) => frame.evaluate(() => (document.body?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160)).catch(() => ''))).then((all) => all.filter(Boolean).join(' ~ ').slice(0, 200));
  const percent = (page) => page.locator('[data-reader-percent]').first().innerText().catch(() => '?');
  const BOOK = '/read/books:OL138052W-pg11';

  await step(phone, 'thumb: FIND finds the post', async () => {
    await go(phone, '/forum');
    await phone.waitForTimeout(4000);
    await named(phone, /^\s*New post\s*$/).tap();
    await phone.waitForTimeout(1000);
    await phone.locator('textarea:visible').last().fill('Written with one thumb: quibblewort.');
    await named(phone, /^\s*\[?\s*(POST|SEND|FILE POST)\s*\]?\s*$/i).tap();
    await phone.waitForTimeout(1500);
    await named(phone, /^\s*FIND\s*$/).tap();
    await phone.waitForTimeout(2500);
    const seen = await keys(phone);
    await phone.locator('input[type="search"]:visible, input[type="text"]:visible, input:not([type]):visible').last().fill('quibblewort');
    await phone.waitForTimeout(5000);
    const words = short(await text(phone), 320);
    must(/Written with one thumb/.test(words), `${phone.url().replace(BASE, '')}: ${words}; ${seen}`);
    return `${phone.url().replace(BASE, '')}: ${words}`;
  });

  const desk = await open({ viewport: { width: 1440, height: 900 } });
  await step(desk, 'reader: Alice opens, and it is the right Alice', async () => {
    await go(desk, BOOK);
    await desk.waitForTimeout(15_000);
    return `${await percent(desk)}; ${await keys(desk, 260)}; in the book: ${await inBook(desk)}`;
  });
  await step(desk, 'reader: turn pages by key and by press', async () => {
    const before = [await percent(desk), await inBook(desk)];
    for (let n = 0; n < 6; n += 1) { await desk.keyboard.press('ArrowRight'); await desk.waitForTimeout(700); }
    const middle = [await percent(desk), await inBook(desk)];
    await named(desk, /^\s*\[ ▶ \]\s*$/).click();
    await desk.waitForTimeout(1200);
    must(before[1] !== middle[1] || before[0] !== middle[0], `nothing turned: ${before.join(' ')}`);
    return `${before[0]} > ${middle[0]} > ${await percent(desk)}`;
  });
  await step(desk, 'reader: CONTENTS goes to a chapter', async () => {
    await named(desk, /CONTENTS/).click();
    await desk.waitForTimeout(1500);
    const list = desk.getByText(/CHAPTER V\b|CHAPTER V\.|Advice from a Caterpillar/i).first();
    await list.click();
    await desk.waitForTimeout(3000);
    return `${await percent(desk)}; ${await inBook(desk)}`;
  });
  await step(desk, 'reader: SEARCH inside the book', async () => {
    await named(desk, /^\s*\[ SEARCH \]\s*$/).click();
    await desk.waitForTimeout(1000);
    const box = desk.locator('main input[type="text"]:visible, main input[type="search"]:visible, main input:not([type]):visible').last();
    await box.fill('Cheshire');
    await box.press('Enter');
    await desk.waitForTimeout(5000);
    return short(await desk.locator('main').last().innerText(), 360);
  });
  await step(desk, 'reader: LOOK changes the page', async () => {
    await named(desk, /^\s*\[ LOOK \]\s*$/).click();
    await desk.waitForTimeout(1200);
    return await keys(desk, 500);
  });
  await step(desk, 'reader: the place is kept, in the same visit', async () => {
    const at = await percent(desk);
    await named(desk, /BACK/).click();
    await desk.waitForTimeout(2500);
    const where = desk.url().replace(BASE, '');
    await desk.goBack().catch(() => undefined);
    await desk.waitForTimeout(12_000);
    return `${at}; BACK goes to ${where}; opened again at ${await percent(desk)} (${desk.url().replace(BASE, '')})`;
  });
  await desk.context().close();

  await step(phone, 'thumb: reader: a swipe turns the page', async () => {
    await go(phone, BOOK);
    await phone.waitForTimeout(15_000);
    const touch = await phone.context().newCDPSession(phone);
    const before = [await percent(phone), await inBook(phone)];
    for (let round = 0; round < 3; round += 1) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y: 450 }] });
      for (let n = 1; n <= 10; n += 1) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320 - 25 * n, y: 450 }] }); await phone.waitForTimeout(16); }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await phone.waitForTimeout(1500);
    }
    const after = [await percent(phone), await inBook(phone)];
    must(before[1] !== after[1] || before[0] !== after[0], `nothing turned: ${before.join(' ')}; ${await keys(phone)}`);
    return `${before[0]} > ${after[0]}; ${await keys(phone, 260)}`;
  });
  await phone.context().close();
}

(async () => {
  writeTones();
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    if (ONLY === '' || ONLY === 'desktop') await desktop(browser);
    if (ONLY === '' || ONLY === 'phone') await phone(browser);
    if (ONLY === '' || ONLY === 'daily') await daily(browser);
    if (ONLY === '' || ONLY === 'third') await third(browser);
    if (ONLY === '' || ONLY === 'fourth') await fourth(browser);
    if (ONLY === '' || ONLY === 'fifth') await fifth(browser);
    if (ONLY === '' || ONLY === 'sixth') await sixth(browser);
    if (ONLY === '' || ONLY === 'seventh') await seventh(browser);
    if (ONLY === '' || ONLY === 'eighth') await eighth(browser);
    if (ONLY === '' || ONLY === 'ninth') await ninth(browser);
  } finally {
    await browser.close().catch(() => undefined);
    fs.rmSync(TONES, { recursive: true, force: true });
    fs.writeFileSync(path.join(OUT, 'steps.txt'), steps.join('\n'));
    fs.writeFileSync(path.join(OUT, 'names.txt'), names.join('\n'));
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
