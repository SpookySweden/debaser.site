/*
 * THE SITE WALK, FOR REAL: the site used as somebody uses it, on practice data, at desktop and phone size. Every step says what was
 * pressed and what was seen, takes a picture, and the walk goes on after a step that fails.
 *   node Temp/run-mock-drive.cjs Temp/site-walk/walk.cjs [--only desktop|phone]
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

(async () => {
  writeTones();
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    if (ONLY !== 'phone') await desktop(browser);
    if (ONLY !== 'desktop') await phone(browser);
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
