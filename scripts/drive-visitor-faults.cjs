/*
 * Drives the small faults Luke's visitor test found (cards R1130-43 to -51), as a stranger would meet them. Not in
 * `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-visitor-faults.cjs --base http://localhost:3001 [--only name,signup,guestpost,tags,numbers]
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

/** Runs before every page, once per context: the theme, and (when asked) a signed-in mock account and stored posts. */
function seed({ account, nameColour, theme, threads }) {
  if (window.localStorage.getItem('vf-seeded') !== null) return;
  window.localStorage.setItem('vf-seeded', '1');
  window.localStorage.setItem('debaser.site.theme.v2', theme);
  // The tour has been seen, and the DESK does not open by itself in the steps that are about something else.
  window.localStorage.setItem('debaser.tour.v2', 'done');
  if (threads !== null) window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 1, threads, pins: [] }));
  if (account === null) return;
  const at = new Date(Date.now() - 60000).toISOString();
  const user = { id: account.id, email: `${account.id}@debaser.site`, displayName: account.name, createdAt: at, salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: account.id, bannedIds: [] }));
  const profile = { userId: account.id, displayName: account.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true, ...(nameColour === null ? {} : { nameColour }) };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [account.id]: profile } }));
}

async function open(browser, path, { account = null, nameColour = null, theme = 'dark', threads = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site|\/\/debaser\.site|vercel\.app/, (route) => route.abort());
  await context.addInitScript(seed, { account, nameColour, theme, threads });
  const page = await context.newPage();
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
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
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
