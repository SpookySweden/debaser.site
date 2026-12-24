/*
 * Drives the small faults Luke's visitor test found (cards R1130-43 to -51), as a stranger would meet them. Not in
 * `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-visitor-faults.cjs --base http://localhost:3001 [--only name,signup,guestpost,tags,numbers,desk,escape,empty,settings,time,media,modulos,replies,requests,lives,newpost]
 *
 * For a local dev server on mock data only: accounts, profiles and posts are seeded into this browser's own storage,
 * and the live hosts are blocked.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3001');
const ONLY = opt('--only', '').split(',').filter(Boolean);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SLOW = 180000;

const ME = { id: 'vf-me', name: 'STRANGER' };
const MODERATION_KEY = 'debaser.moderation.mock.v1';

/** Runs before every page, once per context: the theme, and (when asked) a signed-in mock account and stored posts. */
function seed({ account, nameColour, theme, threads, firstVisit, stored }) {
  if (window.localStorage.getItem('vf-seeded') !== null) return;
  window.localStorage.setItem('vf-seeded', '1');
  window.localStorage.setItem('debaser.site.theme.v3', theme);
  // A first visit is toured like a person's. Elsewhere the tour has been seen and the DESK does not open by itself.
  if (firstVisit) window.localStorage.setItem('debaser.tour.drive', '1');
  else {
    window.localStorage.setItem('debaser.tour.v2', 'done');
    window.localStorage.setItem('debaser.desk.auto.v1', '0');
  }
  for (const [key, value] of Object.entries(stored)) window.localStorage.setItem(key, value);
  if (threads !== null) window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 1, threads, pins: [] }));
  if (account === null) return;
  const at = new Date(Date.now() - 60000).toISOString();
  const user = { id: account.id, email: `${account.id}@debaser.site`, displayName: account.name, createdAt: at, salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: account.id, bannedIds: [] }));
  const profile = { userId: account.id, displayName: account.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: !firstVisit, ...(nameColour === null ? {} : { nameColour }) };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [account.id]: profile } }));
}

/** The browser's own project store refuses every write, as a full or locked-down one does. */
function refuseProjectSaves() {
  const real = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function transaction(stores, mode, ...rest) {
    if (mode === 'readwrite' && [].concat(stores).includes('projects')) throw new DOMException('refused by the drive', 'QuotaExceededError');
    return real.call(this, stores, mode, ...rest);
  };
}

async function open(browser, path, { account = null, nameColour = null, theme = 'dark', threads = null, firstVisit = false, stored = {}, watch = null, before = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site|\/\/debaser\.site|vercel\.app/, (route) => route.abort());
  await context.addInitScript(seed, { account, nameColour, theme, threads, firstVisit, stored });
  if (before !== null) await context.addInitScript(before);
  const page = await context.newPage();
  if (watch !== null) page.on('response', watch);
  page.on('pageerror', (error) => console.log(`  page error: ${String(error).slice(0, 300)}`));
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: SLOW });
  return { context, page };
}

/** How far an element's words stand from the field they are drawn on, 1 to 21 (WCAG). Run in the page. */
function contrastOf(element) {
  const rgb = (text) => (text.match(/[\d.]+/g) || []).map(Number);
  const light = ([r, g, b]) => {
    const part = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
  };
  let field = null;
  for (let at = element; at !== null && field === null; at = at.parentElement) {
    const colour = rgb(getComputedStyle(at).backgroundColor);
    if (colour.length === 3 || (colour.length === 4 && colour[3] > 0.9)) field = colour;
  }
  const words = rgb(getComputedStyle(element).color);
  const [high, low] = [light(words), light(field ?? [255, 255, 255])].sort((a, b) => b - a);
  const edged = getComputedStyle(element).textShadow !== 'none';
  return { ratio: Math.round(((high + 0.05) / (low + 0.05)) * 100) / 100, words: words.join(','), field: (field ?? []).join(','), edged };
}

const STEPS = {
  /* R1130-43: the name in a profile's heading reads in a dark theme and a light one. */
  async name(browser) {
    for (const theme of ['dark', 'default']) {
      for (const colour of ['#005050', '#7d3400']) {
        const { context, page } = await open(browser, `/profile/${ME.id}`, { account: ME, nameColour: colour, theme });
        try {
          const heading = page.locator('.title-line:has(button:has-text("EDIT PROFILE"))').first().getByText(ME.name, { exact: true });
          await heading.waitFor({ timeout: SLOW });
          await sleep(800);
          const seen = await heading.evaluate(contrastOf);
          console.log(`  ${theme} ${colour}: ${seen.ratio}:1 (${seen.words} on ${seen.field})`);
          assert.ok(seen.ratio >= 4.5, `the heading name in ${colour} on ${theme} is ${seen.ratio}:1`);
        } finally {
          await context.close();
        }
      }
    }
  },

  /* R1130-44: sign-up's error lines go as the box is typed in, and the browser's own bubble never stands in. */
  async signup(browser) {
    const { context, page } = await open(browser, '/account');
    try {
      const form = page.locator('form:has(#account-signup-email)');
      const submit = form.locator('button[type="submit"]');
      await form.waitFor({ timeout: SLOW });
      await sleep(1500);
      await page.fill('#account-signup-email', 'nope');
      await submit.click();
      await form.getByText('CHECK THE EMAIL ADDRESS.').waitFor({ timeout: 8000 }).catch(() => {
        throw new Error('a bad address got no line of the site’s own (the browser’s bubble stood in)');
      });
      for (const line of ['ENTER A DISPLAY NAME.', 'ENTER A PASSWORD.']) assert.equal(await form.getByText(line).count(), 1, `${line} is said`);
      await page.fill('#account-signup-email', 'someone@example.com');
      assert.equal(await form.getByText('CHECK THE EMAIL ADDRESS.').count(), 0, 'the address line goes as the address is typed');
      await page.fill('#account-signup-name', 'Someone');
      assert.equal(await form.getByText('ENTER A DISPLAY NAME.').count(), 0, 'the name line goes as the name is typed');
      await page.fill('#account-signup-password', 'a-long-enough-one');
      assert.equal(await form.getByText('ENTER A PASSWORD.').count(), 0, 'the password line goes as the password is typed');
      await submit.click();
      await form.getByText('PASSWORDS DO NOT MATCH.').waitFor({ timeout: 8000 });
      await page.fill('#account-signup-confirm', 'a');
      assert.equal(await form.getByText('PASSWORDS DO NOT MATCH.').count(), 0, 'the match line goes as the repeat is typed');
    } finally {
      await context.close();
    }
  },

  /* R1130-47: a signed-out visitor pressing + NEW POST is asked to log in before typing anything. */
  async guestpost(browser) {
    const { context, page } = await open(browser, '/forum');
    try {
      const key = page.getByRole('button', { name: '+ NEW POST' }).first();
      await key.waitFor({ timeout: SLOW });
      await sleep(1500);
      await key.click();
      const box = page.getByRole('dialog').filter({ hasText: 'NEW POST' }).first();
      await box.waitFor({ timeout: 30000 });
      assert.equal(await box.locator('#new-post-title').count(), 0, 'no form to type into while signed out');
      assert.match(await box.innerText(), /LOG IN FIRST/, 'it says to log in first');
      assert.equal(await box.locator('a[href="/account"]').count(), 1, 'with a key to the account page');
    } finally {
      await context.close();
    }
  },

  /* R1130-45: a picked THEME tag reads as one, replies are numbered through the post, and no name says (account). */
  async tags(browser) {
    const { context, page } = await open(browser, '/forum', { account: ME });
    try {
      await page.getByRole('button', { name: '+ NEW POST' }).first().waitFor({ timeout: SLOW });
      await sleep(1500);

      await page.getByRole('button', { name: '+ NEW POST' }).first().click();
      await page.locator('#new-post-title').fill('VF TAGGED POST');
      await page.locator('#new-post-body').fill('nothing to detect here at all');
      await page.locator('fieldset[id$="-tags"] button').filter({ hasText: /^lore/ }).first().click();
      await page.getByRole('button', { name: '[ FILE POST ]' }).click();
      await page.waitForFunction(() => window.localStorage.getItem('debaser.forum.ugc.v2').includes('VF TAGGED POST'), null, { timeout: 15000 });
      const tags = await page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.forum.ugc.v2')).threads.find((thread) => thread.title === 'VF TAGGED POST').tags);
      assert.deepEqual(tags.map((tag) => `${tag.kind}:${tag.label}`), ['category:LORE'], 'the picked LORE tag is filed as a theme tag');

    } finally {
      await context.close();
    }
  },

  async numbers(browser) {
    const at = (minutes) => new Date(Date.now() - (60 - minutes) * 60000).toISOString();
    const reply = (id, minutes, parentId) => ({ id, threadId: 'vf-thread', body: `reply ${id}`, author: { id: ME.id, displayName: ME.name }, createdAt: at(minutes), tags: [], ...(parentId ? { parentId } : {}) });
    const threads = [{ id: 'vf-thread', title: 'VF NUMBERED THREAD', body: 'a post with three replies', author: { id: ME.id, displayName: ME.name }, createdAt: at(0), anchor: { kind: 'board', id: 'board', label: 'BOARD' }, tags: [], origin: 'user', comments: [reply('first', 1), reply('under-first', 2, 'first'), reply('third', 3)] }];
    const { context, page } = await open(browser, '/forum', { account: ME, threads });
    try {
      const title = page.getByText('VF NUMBERED THREAD').first();
      await title.waitFor({ timeout: SLOW });
      await sleep(1500);
      await title.click();
      await page.locator('#comment-third').waitFor({ timeout: 30000 });
      const lines = {};
      for (const id of ['first', 'under-first', 'third']) lines[id] = (await page.locator(`#comment-${id} > div > div`).first().innerText()).replace(/\s+/g, ' ');
      const numbers = Object.fromEntries(Object.entries(lines).map(([id, line]) => [id, (line.match(/#(\d+)/) || [])[1]]));
      assert.deepEqual(numbers, { first: '1', 'under-first': '2', third: '3' }, `replies are numbered through the post, in the order written (got ${JSON.stringify(numbers)})`);
      for (const line of Object.values(lines)) assert.doesNotMatch(line, /\(account\)/i,`no "(account)" after the name (${line})`);
    } finally {
      await context.close();
    }
  },

  /* R1130-49: on a first visit PRIVACY comes, then the tour, and only then the DESK. */
  async desk(browser) {
    const { context, page } = await open(browser, '/forum', { account: ME, firstVisit: true });
    try {
      const privacy = page.locator('aside[aria-label="PRIVACY"]');
      const desk = page.locator('aside[aria-label="DESK"]');
      await privacy.waitFor({ timeout: SLOW });
      await sleep(4000);
      assert.equal(await desk.count(), 0, 'no DESK over the PRIVACY window');
      // Its key says what keeping means: PRIVATE with nothing shared, THESE SETTINGS otherwise.
      await privacy.getByRole('button', { name: /\[ KEEP (IT PRIVATE|THESE SETTINGS) \]/ }).click();
      await page.locator('[data-tour-card]').waitFor({ timeout: 40000 });
      await sleep(1500);
      assert.equal(await desk.count(), 0, 'no DESK under the tour');
      await page.locator('[data-tour-skip]').click();
      await desk.waitFor({ timeout: 20000 }).catch(() => {
        throw new Error('the DESK never came after PRIVACY and the tour');
      });
    } finally {
      await context.close();
    }
  },

  /* R1130-46: ESC closes the front window and only that one; a field with words in it keeps the key. */
  async escape(browser) {
    const { context, page } = await open(browser, '/forum', { account: ME });
    const problems = [];
    try {
      const shelf = page.locator('section[data-tour="shelf"]');
      await shelf.waitFor({ timeout: SLOW });
      await sleep(2500);
      const keys = {
        MODULOS: page.locator('[data-tour="modulos"]'),
        MUSIC: shelf.getByRole('button', { name: /MUSIC/ }),
        QUEUE: shelf.getByRole('button', { name: /QUEUE/ }),
        HISTORY: shelf.getByRole('button', { name: /HISTORY/ }),
        DESK: page.locator('[data-desk-key]'),
      };
      const aside = (title) => page.locator(`aside[aria-label="${title}"]`);
      const gone = (title) => aside(title).waitFor({ state: 'detached', timeout: 4000 }).then(() => true, () => false);
      const up = async (title) => {
        await keys[title].click();
        await aside(title).waitFor({ timeout: 40000 });
        await sleep(900);
      };
      const shut = async (title) => {
        if ((await aside(title).count()) > 0) await aside(title).locator(`button[aria-label="Close ${title}"]`).click();
        await gone(title);
      };

      // Straight after the press that opened it, with the keyboard still on that key.
      for (const title of Object.keys(keys)) {
        await up(title);
        await page.keyboard.press('Escape');
        if (await gone(title)) console.log(`  ${title}: ESC closed it`);
        else problems.push(`ESC did not close ${title}`);
        await shut(title);
      }

      await up('MUSIC');
      // The first window may lie over the shelf, so the second key is pressed where it stands.
      await keys.HISTORY.evaluate((key) => {
        key.focus();
        key.click();
      });
      await aside('HISTORY').waitFor({ timeout: 40000 });
      await sleep(900);
      await page.keyboard.press('Escape');
      if (!(await gone('HISTORY')) || (await aside('MUSIC').count()) !== 1) problems.push('ESC did not close just the front window (HISTORY over MUSIC)');
      else {
        await page.keyboard.press('Escape');
        if (!(await gone('MUSIC'))) problems.push('a second ESC did not close MUSIC');
      }
      await shut('HISTORY');
      await shut('MUSIC');

      await up('QUEUE');
      const field = aside('QUEUE').locator('input[type="search"], input[type="text"], input:not([type])').first();
      if ((await field.count()) === 0) console.log('  QUEUE has no text field: the words-in-a-field rule was not tried');
      else {
        await field.fill('some words');
        await field.press('Escape');
        await sleep(1200);
        if ((await aside('QUEUE').count()) !== 1) problems.push('ESC closed a window from a field with words in it');
      }
      await shut('QUEUE');

      // Boxes and panels with an ESC of their own keep the key, empty or not (the review's three cases).
      await up('MUSIC');
      const mine = aside('MUSIC').getByRole('button', { name: '[ MY MUSIC ]' });
      if ((await mine.count()) > 0) await mine.click({ timeout: 30000 });
      await aside('MUSIC').getByRole('button', { name: '[ + NEW PLAYLIST ]' }).click({ timeout: 30000 });
      const naming = aside('MUSIC').getByRole('textbox', { name: 'New playlist name' });
      await naming.focus();
      await page.keyboard.press('Escape');
      await sleep(1200);
      if ((await aside('MUSIC').count()) !== 1) problems.push('ESC in the empty new-playlist box closed MUSIC');
      else if ((await naming.count()) !== 0) problems.push('ESC no longer shuts the new-playlist box');
      else console.log('  new-playlist box: ESC shut the box, MUSIC stayed');
      await shut('MUSIC');

      await up('HISTORY');
      for (const [words, id] of [[/^\[ FILTER/, 'board-tags-panel'], [/^\[ SORT/, 'board-controls-panel']]) {
        await page.getByRole('button', { name: words }).first().evaluate((key) => {
          key.focus();
          key.click();
        });
        await page.locator(`#${id}`).waitFor({ timeout: 20000 });
        await page.keyboard.press('Escape');
        await sleep(1200);
        if ((await page.locator(`#${id}`).count()) !== 0) problems.push(`ESC did not fold ${id}`);
        if ((await aside('HISTORY').count()) !== 1) {
          problems.push(`one ESC folded ${id} and closed HISTORY too`);
          await up('HISTORY');
        } else console.log(`  ${id}: ESC folded it, HISTORY stayed`);
      }

      const search = page.getByRole('combobox', { name: 'Search the board' });
      // The window may lie over the box: the keyboard is put there as a Tab would.
      await search.focus();
      // A finished filter (key, word, space) becomes a pill in front of the box.
      await search.pressSequentially('from:someone ', { delay: 60 });
      await sleep(900);
      const pill = page.getByText('×', { exact: true });
      if ((await pill.count()) === 0) console.log('  no search filter pill could be made: that case was not tried');
      else {
        await search.fill('');
        await search.focus();
        // The first ESC shuts an open list; the second takes the pills off.
        for (let press = 0; press < 3 && (await pill.count()) > 0; press += 1) {
          await page.keyboard.press('Escape');
          await sleep(900);
        }
        if ((await aside('HISTORY').count()) !== 1) problems.push('ESC taking the search filters off closed HISTORY too');
        else console.log('  search filters: ESC took them off, HISTORY stayed');
      }
      assert.deepEqual(problems, [], problems.join('; '));
    } catch (failure) {
      await page.screenshot({ path: 'Temp/quick-escape-fail.png' }).catch(() => undefined);
      console.log(`  so far: ${problems.join('; ') || 'no problems'}`);
      throw failure;
    } finally {
      await context.close();
    }
  },

  /* R1130-50: an empty place says what is empty. */
  async empty(browser) {
    const comic = (volumes) => ({ 'debaser.site.comic.mock.v1': JSON.stringify({ volumes, chapters: [], pages: [], panels: [], tags: [], characters: [] }) });
    const problems = [];
    const look = async (what, path, sentence, options, press) => {
      const { context, page } = await open(browser, path, { account: ME, ...options });
      try {
        if (press) await press(page);
        await page.getByText(sentence, { exact: true }).first().waitFor({ timeout: 60000 });
        console.log(`  ${what}: ${sentence}`);
      } catch (failure) {
        problems.push(`${what} does not say "${sentence}" (${failure.message.split('\n')[0].slice(0, 80)})`);
      } finally {
        await context.close();
      }
    };
    await look('an empty comic', '/comic', 'THE FIRST PAGES ARE NOT OUT YET.', { stored: comic([]) });
    // A visitor is never shown a volume with nothing released in it, so only a moderator meets this one.
    const moderator = JSON.stringify({ moderators: [{ id: ME.id, owner: false, addedAt: new Date(0).toISOString() }] });
    await look('an empty volume, seen by a moderator', '/comic', 'NO CHAPTERS IN THIS VOLUME YET.', { stored: { ...comic([{ id: 'vf-v', number: 1, title: 'EMPTY' }]), [MODERATION_KEY]: moderator } });
    await look('a new profile', `/profile/${ME.id}`, 'NO POSTS OR REPLIES ON THE BOARD YET.', {}, async (page) => {
      const key = page.locator('[data-board-activity] button').first();
      await key.waitFor({ timeout: SLOW });
      await sleep(1500);
      await key.click();
    });
    // The animator saves the open project as the list opens, so the list is empty only when the browser refuses to save.
    await look('the animator, in a browser that will not save', '/animate', 'NO PROJECTS SAVED IN THIS BROWSER YET.', { before: refuseProjectSaves }, async (page) => {
      await sleep(9000);
      await page.keyboard.press('Shift+?');
      await page.getByRole('button', { name: /^PROJECTS/ }).first().click({ timeout: 30000 });
    });
    assert.deepEqual(problems, [], problems.join('; '));
  },

  /* R1130-72: the SETTINGS list shuts when one of its rows opens a window, so it covers none of that window's keys. */
  async settings(browser) {
    const { context, page } = await open(browser, '/browser', { account: ME });
    try {
      await page.locator('[data-seeing-tabs]').waitFor({ timeout: SLOW });
      await page.getByRole('button', { name: /SIDE PANEL/ }).first().click();
      const menu = page.getByRole('menu', { name: 'Profile settings' });
      const pick = async (row) => {
        const settings = page.getByRole('button', { name: 'Profile settings' });
        const count = await settings.count();
        if (count > 1) {
          const where = await settings.evaluateAll((keys) => keys.map((key) => {
            const holder = key.closest('[data-dock-window], aside, [data-tour], nav, [role="dialog"]');
            return holder === null ? 'the page' : `${holder.tagName.toLowerCase()} ${holder.getAttribute('data-dock-window') ?? holder.getAttribute('aria-label') ?? holder.getAttribute('data-tour') ?? ''}`;
          }));
          console.log(`  ${count} SETTINGS keys: ${where.join(' | ')}`);
        }
        await settings.first().click({ timeout: 30000 });
        await page.getByRole('menuitem', { name: row }).first().click({ timeout: 30000 });
      };
      await pick(/\[ EXTENSION \]/);
      const key = page.getByRole('button', { name: '[ CHOOSE AN EMPTY FOLDER ]' });
      await key.waitFor({ timeout: 30000 });
      // A trial press: everything a real press checks (nothing lies over the key), with no folder picker opened.
      await key.click({ trial: true, timeout: 8000 }).catch((failure) => {
        const over = /<[^\n]*intercepts pointer events/.exec(failure.message);
        throw new Error(`[ CHOOSE AN EMPTY FOLDER ] cannot be pressed: ${over ? over[0].slice(0, 160) : failure.message.split('\n')[0]}`);
      });
      assert.equal(await menu.count(), 0, 'the settings list shut when EXTENSION opened');
      await pick(/\[ PREFERENCES \]/);
      await page.locator('[data-dock-window="preferences"]').waitFor({ timeout: 30000 });
      assert.equal(await menu.count(), 0, 'and when PREFERENCES opened');
      console.log('  EXTENSION and PREFERENCES open with the settings list shut');
    } finally {
      await context.close();
    }
  },

  /* R1130-51: the workbench's saved time is written like the rest of the site's. */
  async time(browser) {
    const { context, page } = await open(browser, `/profile/${ME.id}`, { account: ME });
    try {
      const edit = page.getByRole('button', { name: /EDIT PROFILE/ }).first();
      await edit.waitFor({ timeout: SLOW });
      await sleep(1500);
      await edit.click();
      await page.getByRole('button', { name: /CHAR 🐰/ }).click({ timeout: 40000 });
      await page.getByRole('button', { name: '[ SAVED CHARACTERS ]' }).click({ timeout: 90000 });
      await page.locator('#character-save-name').fill('VF FIGURE');
      await page.getByRole('button', { name: '[ SAVE ]', exact: true }).last().click();
      const row = page.locator('li').filter({ hasText: 'VF FIGURE' }).filter({ hasText: 'SHAPES' }).first();
      await row.waitFor({ timeout: 30000 });
      const line = (await row.innerText()).replace(/\s+/g, ' ');
      console.log(`  ${line.slice(0, 120)}`);
      assert.match(line, /SHAPES :: \d{4}-\d{2}-\d{2} \d{2}:\d{2}(?!:)/, 'the saved time reads like the rest of the site (YYYY-MM-DD HH:MM)');
    } finally {
      await context.close();
    }
  },

  /* R1130-57 (b): MEDIA says its two lines in plain words. */
  async media(browser) {
    const { context, page } = await open(browser, '/media', { account: ME });
    try {
      const box = page.getByRole('combobox').first();
      await box.waitFor({ timeout: SLOW });
      await sleep(3000);
      const ask = async (words) => {
        await box.fill(words);
        await box.press('Enter');
        await sleep(6000);
        return (await page.locator('main').innerText()).replace(/\s+/g, ' ');
      };
      const sorted = await ask('sort:popular');
      assert.ok(sorted.includes('SORTING WORKS ON A SEARCH. WITHOUT ONE, THE NEWEST COMES FIRST.'), 'the plain line about SORT with no words');
      const searched = await ask('comics');
      assert.ok(/ALSO TAGGED WITH YOUR WORDS: (LOOKING\.\.\.|NOTHING YET\.|\d+\+? BELOW\.)/.test(searched), 'the plain line about the tagged rows');
      assert.ok(!searched.includes('TAGGED CATALOGUE:'), 'and not the old one');
      console.log('  both MEDIA lines read plainly');
    } finally {
      await context.close();
    }
  },

  /* R1130-57 (d): MODULOS says what each page is, in words on the window. */
  async modulos(browser) {
    const { context, page } = await open(browser, '/forum', { account: ME });
    try {
      const word = page.locator('[data-tour="modulos"]').first();
      await word.waitFor({ timeout: SLOW });
      await sleep(2000);
      await word.click();
      const first = page.getByText('Goes to the FORUM, the board of posts and threads.', { exact: true }).first();
      await first.waitFor({ timeout: 20000 }).catch(() => {
        throw new Error('MODULOS does not say what FORUM is');
      });
      const lines = page.locator('[data-module-what]');
      const empty = await lines.evaluateAll((all) => all.filter((line) => line.textContent.trim().split(' ').length < 4).length);
      assert.equal(empty, 0, 'every row says something');
      console.log(`  ${await lines.count()} MODULOS rows say what they are`);
    } finally {
      await context.close();
    }
  },

  /* R1201-03: signed out, [ REPLY ] asks you to log in before there is a box to type into, on a post and on a reply. */
  async replies(browser) {
    const at = (minutes) => new Date(Date.now() - (60 - minutes) * 60000).toISOString();
    const author = { id: ME.id, displayName: ME.name };
    const threads = [{ id: 'vf-thread', title: 'VF REPLY THREAD', body: 'a post with one reply', author, createdAt: at(0), anchor: { kind: 'board', id: 'board', label: 'BOARD' }, tags: [], origin: 'user', comments: [{ id: 'first', threadId: 'vf-thread', body: 'reply first', author, createdAt: at(1), tags: [] }] }];
    const { context, page } = await open(browser, '/forum', { account: null, threads });
    try {
      const title = page.getByText('VF REPLY THREAD').first();
      await title.waitFor({ timeout: SLOW });
      await sleep(3000);
      await title.click();
      await page.locator('#comment-first').waitFor({ timeout: 30000 });
      const gates = page.getByText('LOG IN FIRST TO REPLY.');
      const post = page.locator('article').filter({ hasText: 'VF REPLY THREAD' }).first();
      for (const [what, key, count] of [
        ['the post', post.locator('[data-post-reply]'), 1],
        ['a reply', page.locator('#comment-first button').filter({ hasText: '[ REPLY ]' }).first(), 2],
      ]) {
        await key.click({ timeout: 30000 });
        await gates.nth(count - 1).waitFor({ timeout: 15000 }).catch(() => {
          throw new Error(`no ask to log in after [ REPLY ] on ${what}`);
        });
        assert.equal(await post.locator('textarea').count(), 0, `no box to type into on ${what}`);
      }
      console.log('  signed out, [ REPLY ] asks to log in and builds no box, on the post and on a reply');
    } finally {
      await context.close();
    }
  },

  /* R1130-48: a visitor's and a member's pages ask for nothing that comes back refused or not found. The one
     question a tab cannot answer without asking, whether this account owns the screens, is reported apart. */
  async requests(browser) {
    const refused = new Set();
    const devices = [];
    let asked = 0;
    for (const [account, paths] of [[null, ['/forum', '/beatbox']], [ME, ['/forum', '/beatbox', `/profile/${ME.id}`, '/stream']]]) {
      let at = paths[0];
      const watch = (response) => {
        const url = decodeURIComponent(response.url().replace(BASE, ''));
        if (!/^\/(assets\/|_next\/image\?url=\/assets|api\/screens\/devices)/.test(url)) return;
        asked += 1;
        if (response.status() < 400) return;
        if (url.startsWith('/api/screens/devices')) devices.push(at);
        else refused.add(`${response.status()} ${url.split('&')[0]}`);
      };
      // One tab, walked from page to page, as a person does.
      const { context, page } = await open(browser, at, { account, watch });
      try {
        for (const [index, path] of paths.entries()) {
          at = path;
          if (index > 0) await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: SLOW });
          await sleep(12000);
        }
      } finally {
        await context.close();
      }
    }
    console.log(`  ${asked} art and device requests answered, ${refused.size} different refusals; screens refused on: ${devices.join(' ') || 'none'}`);
    assert.deepEqual([...refused].sort(), [], `refused or not found: ${[...refused].sort().join(', ')}`);
    // Not asserted: the mock accounts carry no token, so there is no account to remember the answer against.
    // That memory is proved with a token in Temp/check-doomed-requests.cjs.
  },

  /* R1130-66: the SEARCH window lists a live stream only when the typed words are in its title or game. The outside
     answer is a stand-in, so no platform is asked. */
  async lives(browser) {
    const row = (id, title, game, live) => ({ id: `twitch:${id}`, platform: live ? 'twitch' : 'youtube', kind: 'video', url: `https://example.test/${id}`, title, creator: 'zebra_fan', publishedAt: new Date().toISOString(), ...(game ? { description: game } : {}), ...(live ? { live: true } : {}) });
    const items = [
      row('unrelated', 'LATE NIGHT RANKED', 'Chess', true),
      row('bytitle', 'ZEBRA CAM FROM THE ZOO', 'Animals', true),
      row('bygame', 'FIRST PLAYTHROUGH', 'Zebra Racing', true),
      row('video', 'A FILM ABOUT SOMETHING ELSE', null, false),
    ];
    const { context, page } = await open(browser, '/forum');
    try {
      await page.route((url) => url.pathname === '/api/web/search', (route) => {
        const params = new URL(route.request().url()).searchParams;
        const link = params.get('q').startsWith('https://') ? 'found' : null;
        // SEARCH's films and shows are asked apart (`provider=kino`): none here, or each title would be listed twice.
        const found = params.get('provider') === 'kino' ? [] : link === null ? items : [items[0]];
        return route.fulfill({ json: { items: found, statuses: [], nextCursor: null, link } });
      });
      await page.locator('body').waitFor({ timeout: SLOW });
      await sleep(4000);
      await page.keyboard.press('Control+k');
      const box = page.locator('#site-search-box');
      await box.waitFor({ timeout: 60000 });
      await box.fill('zebra');
      await box.press('Enter');
      await page.getByText('A FILM ABOUT SOMETHING ELSE').waitFor({ timeout: 60000 });
      assert.equal(await page.getByText('ZEBRA CAM FROM THE ZOO').count(), 1, 'a live with the word in its title is listed');
      assert.equal(await page.getByText('FIRST PLAYTHROUGH').count(), 1, 'a live with the word in its game is listed');
      assert.equal(await page.getByText('LATE NIGHT RANKED').count(), 0, 'a live with the word in neither is not listed');
      await box.fill('https://www.twitch.tv/zebra_fan');
      await box.press('Enter');
      await page.getByText('LATE NIGHT RANKED').waitFor({ timeout: 60000 });
      console.log('  lives listed by title or game only; other results as before; a pasted link still shows its live');
    } finally {
      await context.close();
    }
  },

  /* R1130-56: NEW POST is short; FILE UNDER and the picture are folded behind a key each; the submit key is always in
     view; a reply box is as it was. */
  async newpost(browser) {
    const at = new Date(Date.now() - 60000).toISOString();
    const author = { id: ME.id, displayName: ME.name };
    const threads = [{ id: 'vf-thread', title: 'VF OLD POST', body: 'a post to reply to', author, createdAt: at, anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], origin: 'user', comments: [] }];
    const { context, page } = await open(browser, '/forum', { account: ME, threads });
    try {
      const start = page.getByRole('button', { name: '+ NEW POST' }).first();
      await start.waitFor({ timeout: SLOW });
      await sleep(2500);
      await start.click();
      const form = page.getByRole('dialog', { name: 'NEW POST' });
      const send = form.getByRole('button', { name: '[ FILE POST ]' });
      const filing = form.locator('button[aria-controls="new-post-filing"]');
      const picture = form.locator('button[aria-controls="new-post-picture"]');
      const tree = form.getByRole('tree');
      const tiles = form.getByRole('radiogroup', { name: 'Containing media' });
      const shot = (name) => page.screenshot({ path: `Temp/browse/newpost-${name}.png` });
      /** Wholly on screen, and the page not scrolled sideways. */
      const inView = async (what) => {
        const seen = await send.evaluate((key) => {
          const box = key.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return { top: box.top, left: box.left, bottom: box.bottom, right: box.right, w: window.innerWidth, h: window.innerHeight, hit: key.contains(hit), wide: document.documentElement.scrollWidth };
        });
        assert.ok(seen.top >= 0 && seen.left >= 0 && seen.bottom <= seen.h && seen.right <= seen.w && seen.hit, `FILE POST is not in view ${what}: ${JSON.stringify(seen)}`);
        assert.ok(seen.wide <= seen.w, `the page scrolls sideways ${what}: ${seen.wide} on ${seen.w}`);
      };

      await send.waitFor({ timeout: 30000 });
      assert.equal(await tree.isVisible(), false, 'the FILE UNDER tree is shut at first');
      assert.equal(await tiles.isVisible(), false, 'the pictures are shut at first');
      assert.equal((await filing.innerText()).trim(), '[ FILE UNDER: GENERAL BOARD ]', 'the shut key names where the post goes');
      assert.equal((await picture.innerText()).trim(), '[ + PICTURE ]', 'no picture is picked');
      await inView('as it opens');
      await shot('shut');

      const places = () => Promise.all([filing, picture].map((key) => key.evaluate((node) => `${node.offsetLeft},${node.offsetTop}`)));
      const before = await places();
      await filing.click();
      await tree.waitFor({ timeout: 10000 });
      assert.deepEqual(await places(), before, 'opening FILE UNDER moves neither key');
      await tree.getByRole('button', { name: 'Open HOME PAGE' }).click();
      await tree.getByRole('treeitem').filter({ hasText: 'HOME // QUICK NAVIGATION' }).last().click();
      await filing.click();
      assert.equal(await tree.isVisible(), false, 'FILE UNDER shuts again');
      assert.match(await filing.innerText(), /HOME \/\/ QUICK NAVIGATION/, 'the shut key names the place picked');
      assert.equal(await form.getByRole('button', { name: '[ FILE COMMENT ]' }).count(), 1, 'filed onto an item it is a comment');
      assert.equal(await picture.count(), 0, 'a comment is offered no picture, as before');
      await filing.click();
      await tree.getByRole('treeitem').filter({ hasText: 'GENERAL BOARD' }).last().click();
      await filing.click();

      await picture.click();
      await tiles.waitFor({ timeout: 10000 });
      const tile = tiles.getByRole('radio').nth(1);
      await tile.click();
      await picture.click();
      assert.equal(await tiles.isVisible(), false, 'the pictures shut again');
      assert.match(await picture.innerText(), /^\[ PICTURE: .+ \]$/, 'the shut key names the picture picked');

      await filing.click();
      await picture.click();
      await inView('with both folds open');
      await shot('open');
      await form.locator('#new-post-title').fill('VF');
      await send.click();
      await form.getByText('ERROR: TITLE MUST BE AT LEAST 4 CHARACTERS.').waitFor({ timeout: 10000 });
      await inView('with an ERROR line');
      for (const [width, height, name] of [[1024, 560, 'short'], [390, 800, 'phone']]) {
        await page.setViewportSize({ width, height });
        await sleep(1500);
        await inView(`at ${width}x${height}, with an ERROR line`);
        await shot(name);
      }
      await page.setViewportSize({ width: 1440, height: 900 });

      await form.locator('#new-post-title').fill('VF SHORT FORM');
      await form.locator('#new-post-body').fill('filed by the key in the foot');
      await send.click();
      await page.waitForFunction(() => window.localStorage.getItem('debaser.forum.ugc.v2').includes('VF SHORT FORM'), null, { timeout: 15000 });
      const filed = await page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.forum.ugc.v2')).threads.find((thread) => thread.title === 'VF SHORT FORM'));
      assert.equal(filed.anchor.id, 'board-general', 'filed where the key said');
      assert.ok(filed.media?.src ?? filed.preview?.src, `filed with the picture picked: ${Object.keys(filed).join(',')}`);
      await page.keyboard.press('Escape');

      // The reply box is the one it was: its own key beside the words, the rest behind [ + ATTACH ].
      await page.getByText('VF OLD POST').first().click();
      const post = page.locator('article').filter({ hasText: 'VF OLD POST' }).first();
      await post.locator('[data-post-reply]').click({ timeout: 30000 });
      const reply = post.locator('form').filter({ has: page.locator('textarea') });
      await reply.waitFor({ timeout: 15000 });
      assert.equal(await reply.getAttribute('id'), null, 'the reply form takes no id');
      assert.equal(await reply.locator('button[type="submit"]').count(), 1, 'the reply form keeps its own submit key');
      assert.equal(await reply.locator('summary').filter({ hasText: '[ + ATTACH ]' }).count(), 1, 'and [ + ATTACH ]');
      await shot('reply');
      console.log('  short form, folds shut until pressed, FILE POST in view at 1440, 1024x560 and 390; the reply box unchanged');
    } finally {
      await context.close();
    }
  },
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let passed = 0;
  let failed = 0;
  try {
    for (const [step, run] of Object.entries(STEPS)) {
      if (ONLY.length > 0 && !ONLY.includes(step)) continue;
      try {
        await run(browser);
        passed += 1;
        console.log(`  ok   ${step}`);
      } catch (failure) {
        failed += 1;
        console.log(`  FAIL ${step}: ${failure.message.split('\n')[0].slice(0, 300)}`);
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
})();
