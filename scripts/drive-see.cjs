/*
 * BROWSER, the DEBASER SEEING MACHINE (SPEC-seeing-machine.md, Luke 2026-11-23), Phase 1: the shell, in a real browser.
 * On a LOCAL mock dev server only (core.md, "Test locally"): mock sign-in, and the live database blocked.
 *
 *   SEEING_DEV_OPEN=1 SEEING_EXIT=fixture:4567 node scripts/dev-mock-live.cjs 3341      (in another terminal, from Git Bash)
 *   node scripts/drive-see.cjs --base http://localhost:3341 [--out Temp/browse/see] [--only shell|themes|frame|eye|lenses]
 *
 *   shell   signed out, the sign-in call and no machine; BROWSER off the bar until ticked in MODULOS, then there with WIP; the test page,
 *           its links, back, forward, reload, tabs (eight at most), the address box, refusals, lens keys, the address after the #, an
 *           address a link brought waiting for GO, tabs open again after a reload and private to their account; nothing is asked of any
 *           host but the site, and no address is in any request; no sideways scroll at 390
 *   themes  every theme: READER's words and the machine's own measured in the page (4.5:1), and a theme change that dresses the open
 *           page again without reloading it or losing its place
 *   eye     the server's eye (Phase 2) on a made-up internet this script serves: a page with its pictures, sheets, scripts, forms and
 *           trackers, its scripts' own requests, READER, WATCHERS, BILLBOARD, scripts off; then a hostile page that tries every way out.
 *           The browser asks nobody but the site, and the fixture is only ever asked by the server
 *   lenses  Phase 3: X-RAY, LOW-FI, DYE, GLASS and CUSTOM on the test page, DYE's and GLASS's words measured on every theme, each undone by
 *           STANDARD; SEAM, LOUPE, ERASE (only as a press), SITE MEMORY, the TIME DIAL and SCAN
 *   frame   the page in the frame has no origin: no cookies, storage or parent to read, no way to move the top window or open another;
 *           forged messages do nothing
 */
const assert = require('node:assert/strict');
const { mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3341');
const OUT = opt('--out', join('Temp', 'browse', 'see'));
const ONLY = opt('--only', '');
mkdirSync(OUT, { recursive: true });
let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  ..  ${what}`);

const person = (id, name) => ({ id, displayName: name, email: `${id}@example.com`, createdAt: '2026-11-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true });
const ANN = person('11111111-1111-4111-8111-111111111111', 'SEE ANN');
const BOB = person('22222222-2222-4222-8222-222222222222', 'SEE BOB');

// `newPages`: the steps written before new pages opened in your theme (2026-11-28) switch it to STANDARD; `newpages` in eye() drives the real default (null).
async function open(browser, { as = null, width = 1440, height = 900, theme = null, storage = {}, newPages = 'standard' } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const asked = [];
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => route.abort());
  // `left`: it was answered, or failed for some reason other than the frame's policy stopping it before it went.
  const entries = new Map();
  context.on('request', (request) => {
    const entry = { url: request.url(), body: request.postData() ?? '', type: request.resourceType(), left: false };
    entries.set(request, entry);
    asked.push(entry);
  });
  context.on('response', (response) => entries.get(response.request()) && (entries.get(response.request()).left = true));
  context.on('requestfailed', (request) => entries.get(request) && !/csp|BLOCKED_BY|ERR_ABORTED/i.test(request.failure()?.errorText ?? '') && (entries.get(request).left = true));
  await context.addInitScript(
    ({ users, session, themeId, more }) => {
      if (window.top !== window || sessionStorage.getItem('see.seeded') !== null) return;
      sessionStorage.setItem('see.seeded', '1');
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users, sessionUserId: session, bannedIds: [] }));
      localStorage.setItem('debaser.lost-account.never.v1', '1');
      localStorage.setItem('debaser.tour.v2', 'skipped');
      const profile = (user) => ({ userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true });
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: Object.fromEntries(users.map((user) => [user.id, profile(user)])) }));
      if (themeId !== null) localStorage.setItem('debaser.site.theme.v3', themeId);
      for (const [key, value] of Object.entries(more)) localStorage.setItem(key, value);
    },
    { users: [ANN, BOB], session: as === null ? null : as.id, themeId: theme, more: newPages === null ? storage : { 'debaser-seeing-new-pages-v1': newPages, ...storage } },
  );
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  if (process.env.SEE_TRACE) page.on('response', async (response) => { if (response.url().endsWith('/api/see/keep')) console.log('  .. keep', response.status(), (await response.text().catch(() => '')).slice(0, 160)); });
  return { context, page, asked };
}

const status = (page) => page.locator('[data-seeing-status]').innerText();
const say = (page, words) => page.waitForFunction((text) => document.querySelector('[data-seeing-status]')?.textContent.includes(text), words, { timeout: 15000 });
// BROWSER's tools sit in three ways in (PAGE, MARK, GO; SPEC-browser-hooked-in.md stage 5): a press or wait on a tool whose way is shut
// opens that way first, as a person would. Hidden tools are looked for too, since a shut way's tools are in the page, not shown.
const inWay = (page, locator) =>
  new Proxy(locator, {
    get(target, prop) {
      const own = target[prop];
      if (prop !== 'click' && prop !== 'waitFor') return typeof own === 'function' ? own.bind(target) : own;
      return async (...args) => {
        await target.first().waitFor({ state: 'attached', timeout: 60000 });
        const way = await target.first().getAttribute('data-seeing-way');
        if (way !== null && !(await target.first().isVisible())) await page.locator(`[data-seeing-way-key="${way}"]`).click();
        return own.apply(target, args);
      };
    },
  });
const key = (page, name) => inWay(page, page.locator('[data-seeing]').getByRole('button', { name, exact: true, includeHidden: true }));
const box = (page) => page.locator('[data-seeing-address]');
const tabs = (page) => page.locator('[data-seeing-tabs] [role="tab"]');
const inside = (page) => page.frameLocator('[data-seeing-frame]').frameLocator('iframe');
const frameOf = async (page) => {
  const outer = await (await page.waitForSelector('[data-seeing-frame]')).contentFrame();
  return (await outer.waitForSelector('iframe', { state: 'attached' })).contentFrame();
};
const go = async (page, text) => {
  await box(page).fill(text);
  await box(page).press('Enter');
};
// The lenses are one key with a list over the page (decision 78): the list is opened first when it is shut.
const lensList = async (page) => {
  const list = page.locator('[data-seeing-lens-list]');
  if ((await list.count()) === 0) await page.locator('[data-seeing-lens-key]').click();
  await list.waitFor({ timeout: 5000 });
  return list;
};
// A lens picked shuts the list; a setting or NEW PAGES leaves it open, so it is shut here (Escape) unless `keep`, never left over the page.
const pressLens = async (page, options, keep = false) => {
  await (await lensList(page)).getByRole('button', options).first().click();
  if (!keep && (await page.locator('[data-seeing-lens-list]').count()) > 0) await page.keyboard.press('Escape');
};
// WAY, the ways of seeing in the same list (decision 79): a pick (which shuts the list), and what the list says of the page in front.
const pickWay = async (page, id) => {
  await (await lensList(page)).locator(`[data-seeing-way-key="${id}"]`).click();
};
const wayOf = async (page) => {
  const list = await lensList(page);
  const part = list.locator('[data-seeing-way]');
  const read = {
    picked: await part.getAttribute('data-seeing-way'),
    showing: await part.getAttribute('data-seeing-way-showing'),
    why: await list.locator('[data-seeing-way-why]').getAttribute('data-seeing-way-why'),
    keys: (await list.locator('[data-seeing-way-key]').evaluateAll((all) => all.map((each) => each.getAttribute('data-seeing-way-key')))).join(' '),
    pressed: (await list.locator('[data-seeing-way-key][aria-pressed="true"]').evaluateAll((all) => all.map((each) => each.getAttribute('data-seeing-way-key')))).join(' '),
    line: await list.locator('[data-seeing-way-why]').innerText(),
  };
  await page.keyboard.press('Escape');
  return read;
};
const machine = async (page) => {
  await page.goto(`${BASE}/browser`, { timeout: 90000, waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-seeing-tabs]', { timeout: 60000 });
};

async function shell(browser) {
  {
    const { context, page } = await open(browser);
    await page.goto(`${BASE}/browser`, { timeout: 90000, waitUntil: 'domcontentloaded' });
    await page.locator('[data-seeing]').getByRole('link', { name: '[ LOG IN ]' }).waitFor({ timeout: 60000 });
    ok((await page.locator('[data-seeing-tabs], iframe[data-seeing-frame]').count()) === 0, 'signed out: the sign-in call, and no machine');
    await context.close();
  }
  const { context, page, asked } = await open(browser, { as: ANN });
  await machine(page);
  const bar = page.getByRole('navigation', { name: 'Modules' });
  ok((await bar.getByRole('link', { name: /BROWSER/ }).count()) === 0, 'BROWSER is off the bar until it is ticked');
  await page.screenshot({ path: join(OUT, 'empty.png') });
  asked.length = 0;
  await key(page, 'OPEN THE TEST PAGE').click();
  await say(page, 'DOCUMENT RECONSTRUCTED · BUILT IN · 0 FILES · 0 REFUSED · PAGE ');
  ok(/ · 0 REFUSED · PAGE \d+ KB · LENS: STANDARD/.test(await status(page)), `the status line weighs the page (${await status(page)})`);
  await inside(page).getByRole('heading', { name: 'The test page' }).waitFor();
  ok(/LENS: STANDARD · IN \d+(\.\d)? M?S$/.test((await status(page)).trim()), `the status line says how long it took (${await status(page)})`);
  ok((await tabs(page).first().innerText()).toUpperCase().includes('THE TEST PAGE'), "a tab wears its page's title");
  // The lenses are one key at the end of the address row (decision 78): its list opens over the page and moves nothing; a pick, Escape or a
  // press outside shuts it. The page in front is measured at 1440x900 (the height the row of lenses gave back).
  {
    const lensKey = page.locator('[data-seeing-lens-key]');
    const list = page.locator('[data-seeing-lens-list]');
    ok((await lensKey.innerText()).includes('STANDARD ▾ ]') && !(await lensKey.innerText()).includes('LENS:') && (await lensKey.getAttribute('aria-label')) === 'Lens: STANDARD' && (await list.count()) === 0, `the lens key says the lens in front, its list shut (${(await lensKey.innerText()).trim()})`);
    const where = () => page.evaluate(() => ['[data-seeing-address]', '[data-seeing-frame]', '[data-seeing-lens-key]', '[data-seeing-tabs]'].map((one) => { const at = document.querySelector(one).getBoundingClientRect(); return [at.x, at.y, at.width, at.height].map(Math.round).join(','); }).join(' '));
    const still = await where();
    const stage = await page.evaluate(() => { const at = document.querySelector('[data-seeing-frame]').getBoundingClientRect(); return { top: Math.round(at.top), height: Math.round(at.height) }; });
    ok(stage.height > 0, `the page in front starts ${stage.top} px down and is ${stage.height} px high at 1440x900`);
    const keyRow = await page.evaluate(() => document.querySelector('[data-seeing-address]').closest('form').parentElement.contains(document.querySelector('[data-seeing-lens-key]')));
    ok(keyRow, 'the lens key sits on the address row');
    await lensKey.click();
    await list.waitFor();
    ok((await lensKey.getAttribute('aria-expanded')) === 'true', 'pressed, it opens its list');
    const lensGroup = list.getByRole('group', { name: 'Lens' });
    const names = (await lensGroup.getByRole('button').allInnerTexts()).map((text) => text.replace(/[[\]]/g, '').trim());
    ok(names.join('|') === 'STANDARD|READER|WATCHERS|X-RAY|LOW-FI|DYE|GLASS|CUSTOM|NEW PAGES: STANDARD', `the list holds the eight lenses and NEW PAGES (${names.join('|')})`);
    ok((await where()) === still, `opening it moves nothing on the page (${still})`);
    await lensGroup.getByRole('button', { name: '[ X-RAY ]' }).click();
    await list.waitFor({ state: 'detached', timeout: 3000 });
    ok((await lensKey.innerText()).includes('X-RAY ▾ ]') && !(await lensKey.innerText()).includes('LENS:'), 'a lens picked puts it on and shuts the list');
    await lensKey.click();
    await list.waitFor();
    await page.keyboard.press('Escape');
    await list.waitFor({ state: 'detached', timeout: 3000 });
    ok(true, 'Escape shuts the list');
    await lensKey.click();
    await list.waitFor();
    await page.locator('[data-seeing-tabs]').click({ position: { x: 2, y: 2 } });
    await list.waitFor({ state: 'detached', timeout: 3000 });
    ok(true, 'a press outside it shuts the list');
    await pressLens(page, { name: '[ STANDARD ]' });
    ok((await lensKey.innerText()).includes('STANDARD ▾ ]') && !(await lensKey.innerText()).includes('LENS:') && (await list.count()) === 0, 'STANDARD again, the list shut');
  }
  const arrive = () => page.evaluate(() => { const one = document.querySelector('[data-seeing-arrive]'); return one === null ? 'none' : `${getComputedStyle(one).display} ${getComputedStyle(one).visibility}`; });
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-seeing-arrive]')).visibility === 'hidden', null, { timeout: 3000 });
  ok((await arrive()) === 'block hidden', 'the page tunes in, and the dither over it is gone once it has');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  ok((await arrive()).startsWith('none'), 'under reduced motion there is no tuning in');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  ok(page.url() === `${BASE}/browser#see=see%3Atest`, 'the address is after the #');
  await page.screenshot({ path: join(OUT, 'standard.png') });

  await inside(page).getByRole('link', { name: 'The second test page' }).click();
  await inside(page).getByRole('heading', { name: 'The second test page' }).waitFor();
  ok((await box(page).inputValue()) === 'see:test/2', 'a link pressed in the page opens in the tab');
  ok(await key(page, 'Forward').isDisabled(), 'nothing ahead yet');
  await key(page, 'Back').click();
  await inside(page).getByRole('heading', { name: 'The test page' }).waitFor();
  await key(page, 'Forward').click();
  await inside(page).getByRole('heading', { name: 'The second test page' }).waitFor();
  await key(page, 'Back').click();
  await inside(page).getByRole('link', { name: 'The end of this page' }).click();
  await page.waitForTimeout(200);
  const top = async () => (await frameOf(page)).evaluate(() => document.scrollingElement.scrollTop);
  ok((await top()) > 200, 'a link to a place on the page goes there');
  await key(page, 'Reload').click();
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await page.waitForFunction(() => document.querySelector('[data-seeing-frame]') !== null);
  await page.waitForTimeout(300);
  ok((await top()) === 0, 'reload opens it again from the top');

  await inside(page).getByRole('link', { name: 'An address outside' }).click();
  await say(page, 'SOURCE REFUSED: NO SUCH SITE');
  const source = page.locator('[data-seeing]').getByRole('link', { name: /OPEN SOURCE/, includeHidden: true });
  ok((await source.getAttribute('href')) === 'https://example.com/' && (await source.getAttribute('rel')) === 'noopener noreferrer', 'an outside page is refused, with the way to its source');
  const refusal = await page.locator('[data-seeing-refused]').innerText();
  ok(/NO COMPUTER ANSWERS TO THAT NAME/.test(refusal) && /SEE AN OLD COPY/.test(refusal) && !/TRY AGAIN/.test(refusal), 'the refusal says what it means, and offers only what may help');
  const trace = await page.locator('[data-seeing-trace]').innerText();
  ok(/EYE\s+SERVER EYE/.test(trace) && trace.includes('https://example.com/') && /NO SUCH SITE · \d+(\.\d)? M?S/.test(trace), 'and its trace: the eye asked, the address, how long until no');
  await page.screenshot({ path: join(OUT, 'refused.png') });
  for (const [typed, why] of [
    ['javascript:alert(1)', 'ONLY HTTP AND HTTPS'],
    ['https://me:secret@example.com', 'NO NAME OR PASSWORD'],
    // (2026-11-23) Words are searched for now (the search drive); what is plainly an address and can't be opened is still refused.
    // (2026-11-23 late) A house computer is said to be one, in the server's own words.
    ['localhost:3000', 'NOT A PUBLIC ADDRESS'],
    // (last run of 2026-11-23) And the house's own numbers and names, at the box (decision 52).
    ['192.168.1.1', 'NOT A PUBLIC ADDRESS'],
    ['http://[::1]/', 'NOT A PUBLIC ADDRESS'],
    ['nas.local', 'NOT A PUBLIC ADDRESS'],
  ]) {
    await go(page, typed);
    await say(page, why);
    ok((await page.url()).endsWith('#see=https%3A%2F%2Fexample.com%2F'), `refused where it is typed: ${typed.slice(0, 12)}`);
  }
  await key(page, 'Back').click();
  await say(page, 'DOCUMENT RECONSTRUCTED');

  await pressLens(page, { name: '[ WATCHERS ]' });
  ok((await page.locator('[data-seeing-watchers] li').count()) === 3, 'WATCHERS lists who was on the page');
  await page.screenshot({ path: join(OUT, 'watchers.png') });
  await pressLens(page, { name: '[ READER ]' });
  await say(page, 'LENS: READER');
  ok((await inside(page).locator('header').count()) === 0, 'READER shows the main text alone');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'reader.png') });

  await key(page, 'New tab').click();
  ok((await tabs(page).count()) === 2 && (await status(page)) === 'READY', 'a new tab, empty');
  ok(page.url() === `${BASE}/browser`, 'and no address after the #');
  await page.locator('[data-seeing-frame]').waitFor({ state: 'detached' });
  ok((await page.locator('[data-seeing-frame]').count()) === 0, 'only the tab in front has a page');
  await go(page, 'see:test/2');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await inside(page).getByRole('link', { name: 'the first page' }).click({ modifiers: ['Control'] });
  await page.waitForFunction(() => document.querySelectorAll('[data-seeing-tabs] [role="tab"]').length === 3);
  ok(true, 'a link pressed with Ctrl opens a tab');
  for (let i = 3; i < 8; i += 1) await key(page, 'New tab').click();
  ok((await tabs(page).count()) === 8 && (await key(page, 'New tab').isDisabled()), 'eight tabs at most');
  await tabs(page).nth(1).click();
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await inside(page).getByRole('link', { name: 'the first page' }).click({ modifiers: ['Control'] });
  await say(page, '8 TABS AT MOST');
  ok((await box(page).inputValue()) === 'see:test/2', 'a ninth opens nowhere: the page in front is left alone');
  for (let i = 8; i > 3; i -= 1) await tabs(page).nth(i - 1).locator('xpath=following-sibling::button').click();
  ok((await tabs(page).count()) === 3, 'a tab is closed by its own key');
  await tabs(page).nth(0).focus();
  await tabs(page).nth(0).click();
  await page.keyboard.press('ArrowRight');
  ok((await tabs(page).nth(1).getAttribute('aria-selected')) === 'true', 'the arrow keys move between tabs');

  await page.reload();
  await page.waitForSelector('[data-seeing-tabs]');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  ok((await tabs(page).count()) === 3 && (await tabs(page).nth(1).getAttribute('aria-selected')) === 'true', 'a reload opens the tabs again where they were');

  await page.evaluate(() => {
    window.location.hash = `#see=${encodeURIComponent('https://example.org/brought')}`;
  });
  await page.waitForFunction(() => document.querySelector('[data-seeing-address]')?.value === 'https://example.org/brought');
  ok((await status(page)) === 'READY' && (await page.locator('[data-seeing-frame]').count()) === 0 && (await tabs(page).count()) === 4, 'an address a link brought waits in a new tab for GO');
  await key(page, '[ GO ]').click();
  await say(page, 'SOURCE REFUSED');
  ok(true, 'and GO opens it');

  const outsideAsked = asked.filter((each) => !each.url.startsWith(BASE) && !each.url.startsWith('ws:') && !/^(data|blob|about):/.test(each.url) && /example\./.test(each.url));
  ok(outsideAsked.length === 0, 'nothing on any page was asked for');
  ok(!asked.some((each) => /example\.(com|org)|see%3A|see:test/.test(each.url.replace(/#.*/, ''))), "no address looked at is in any request's address");
  ok(!asked.some((each) => /example\.(com|org)/.test(each.body) && !each.url.endsWith('/api/see/open')), 'and only the page itself was asked for, in a body');

  // MODULOS ticks it on.
  await bar.getByRole('button', { name: 'MODULOS' }).click();
  await page.getByRole('checkbox', { name: /BROWSER/ }).first().click();
  await bar.getByRole('link', { name: /BROWSER/ }).waitFor();
  ok(/WIP/.test(await bar.getByRole('link', { name: /BROWSER/ }).innerText()), 'ticked in MODULOS it is on the bar, tagged WIP');
  await page.screenshot({ path: join(OUT, 'modulos.png') });
  // The site's search (Ctrl+K), in a browser of its own with BROWSER on the bar: an address typed there is a key that opens it here at
  // once (the press is the reader's); words are not an address.
  const modules = await page.evaluate(() => localStorage.getItem('debaser-modules-v2'));
  // A reader who has been here before: tabs kept, a page in front.
  const kept = { front: 't2', tabs: [{ id: 't1', stops: [{ address: 'see:test', title: 'THE TEST PAGE' }], at: 0, lens: 'standard' }, { id: 't2', stops: [{ address: 'see:test', title: 'THE TEST PAGE' }], at: 0, lens: 'standard' }] };
  const fresh = await open(browser, { as: ANN, storage: { 'debaser-modules-v2': modules, [`debaser-seeing-tabs-v1:${ANN.id}`]: JSON.stringify(kept) } });
  await fresh.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await fresh.page.waitForTimeout(1500);
  const searchBox = fresh.page.locator('#site-search-box');
  // Pressed again until the page has woken enough to hear it (a dev server can take a while over /forum).
  for (let tries = 0; tries < 20 && !(await searchBox.isVisible()); tries += 1) {
    await fresh.page.keyboard.press('Control+KeyK');
    await fresh.page.waitForTimeout(1000);
  }
  await searchBox.waitFor({ timeout: 5000 });
  await searchBox.fill('fog horns');
  ok((await fresh.page.locator('[data-see-line]').count()) === 0, 'words in the site search are not an address');
  await searchBox.fill('example.org/fog');
  await fresh.page.locator('[data-see-line] a').click();
  await fresh.page.waitForURL(/\/browser/);
  await say(fresh.page, 'SOURCE REFUSED');
  ok((await box(fresh.page).inputValue()) === 'https://example.org/fog' && (await tabs(fresh.page).count()) === 3, 'an address in the site search opens in BROWSER at once, on the press, in front of the tabs kept (one new tab, not two)');
  await fresh.context.close();

  // Another account in the same browser.
  await page.evaluate((id) => {
    const auth = JSON.parse(localStorage.getItem('debaser.auth.mock.v1'));
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...auth, sessionUserId: id }));
  }, BOB.id);
  await machine(page);
  ok((await tabs(page).count()) === 1 && (await status(page)) === 'READY', "another account in this browser doesn't see her tabs");
  await context.close();

  const phone = await open(browser, { as: ANN, width: 390, height: 844 });
  await machine(phone.page);
  await go(phone.page, 'see:test');
  await say(phone.page, 'DOCUMENT RECONSTRUCTED');
  ok(await phone.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll at 390');
  await phone.page.screenshot({ path: join(OUT, 'phone.png') });
  await phone.context.close();

  // A new tab: the line that says what this is, and the pages seen last, each once.
  const at = Date.now();
  const rows = [['https://a.example/#two', 'Fog A'], ['https://b.example/', 'Horn B'], ['https://a.example/#one', 'Fog A']].map(([address, title], i) => ({ address, title, at: at - i * 60000, from: null }));
  const back = await open(browser, { as: ANN, storage: { [`debaser-seeing-history-v1:${ANN.id}`]: JSON.stringify(rows) } });
  await machine(back.page);
  const start = back.page.locator('[data-seeing-start]');
  ok(/AN ADDRESS OR WORDS IN THE BOX ABOVE/.test(await start.innerText()), 'a new tab says what the machine is');
  ok((await start.locator('[data-seeing-recent] li').allInnerTexts()).map((text) => text.split('\n')[0].trim()).join('|') === 'Fog A|Horn B', 'and the pages seen last, each once, newest first');
  await back.page.screenshot({ path: join(OUT, 'start.png') });
  // The keys, pressed: / to the box, Alt+N a new tab, Alt+1 the first, Alt+W closes the one in front.
  await back.page.locator('h1, [data-seeing-start]').first().click({ position: { x: 2, y: 2 } });
  await back.page.keyboard.press('/');
  ok(await back.page.evaluate(() => document.activeElement?.hasAttribute('data-seeing-address')), '/ goes to the address box');
  await back.page.locator('[data-seeing-start]').click({ position: { x: 2, y: 2 } });
  await back.page.keyboard.press('Alt+KeyN');
  await back.page.keyboard.press('Alt+KeyN');
  ok((await tabs(back.page).count()) === 3, 'Alt+N opens a new tab');
  await back.page.keyboard.press('Alt+Digit1');
  ok((await tabs(back.page).first().getAttribute('aria-selected')) === 'true', 'Alt+1 brings the first to the front');
  await back.page.keyboard.press('Alt+KeyW');
  ok((await tabs(back.page).count()) === 2, 'Alt+W closes the one in front');
  const lensNow = () => back.page.locator('[data-seeing-lens-key]').first().innerText();
  const lensBefore = await lensNow();
  await back.page.keyboard.press('Alt+KeyL');
  await back.page.waitForFunction((was) => document.querySelector('[data-seeing-lens-key]')?.textContent.trim() !== was, lensBefore);
  ok(/READER/.test(await lensNow()) && /STANDARD/.test(lensBefore), `Alt+L turns to the next lens (${lensBefore} to ${await lensNow()})`);
  await back.page.keyboard.press('Alt+KeyH');
  await back.page.locator('[data-seeing-history]').waitFor();
  await back.page.keyboard.press('Alt+KeyK');
  await back.page.locator('[data-seeing-kept]').waitFor();
  ok((await back.page.locator('[data-seeing-history]').count()) === 0, 'Alt+H opens HISTORY, and Alt+K KEPT in its place');
  await back.page.keyboard.press('Alt+KeyK');
  await back.page.locator('[data-seeing-kept]').waitFor({ state: 'detached' });
  ok(true, 'and Alt+K again puts it away');
  await back.page.keyboard.press('Alt+KeyH');
  await back.page.locator('[data-seeing-history]').waitFor();
  await back.page.keyboard.press('Escape');
  await back.page.locator('[data-seeing-history]').waitFor({ state: 'detached' });
  ok(true, 'Escape puts HISTORY away');
  await back.page.keyboard.press('Alt+KeyK');
  await back.page.locator('[data-seeing-kept]').waitFor();
  await back.page.keyboard.press('Alt+KeyL');
  await back.page.locator('[data-seeing-kept]').waitFor({ state: 'detached', timeout: 3000 });
  ok(true, 'a lens turned while KEPT covers the page puts KEPT away, so the change is seen');
  await back.context.close();
}

/** Runs in a page: every element with words of its own, its ink against the nearest painted ground, as rgb triples. */
const MEASURE = `(root) => {
  const parse = (text) => { const n = text.match(/[\\d.]+/g).map(Number); return { rgb: n.slice(0, 3), a: n.length > 3 ? n[3] : 1 }; };
  const out = [];
  for (const el of root.querySelectorAll('*')) {
    if (![...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim().length > 0)) continue;
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0 || el.closest('.sr-only, script, style')) continue;
    let ground = null;
    for (let at = el; at; at = at.parentElement) { const c = parse(getComputedStyle(at).backgroundColor); if (c.a === 1) { ground = c.rgb; break; } }
    const fill = getComputedStyle(el).getPropertyValue('--key-fill');
    out.push({ text: el.textContent.trim().slice(0, 30), ink: parse(getComputedStyle(el).color).rgb, ground, filled: el.matches('.key-fill') ? fill : '' });
  }
  return out;
}`;
const lum = (rgb) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

async function themes(browser) {
  const ts = require('typescript');
  const { outputText } = ts.transpileModule(require('node:fs').readFileSync('app/lib/ui/themes.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
  const held = { exports: {} };
  new Function('module', 'exports', 'require', outputText)(held, held.exports, require);
  const list = held.exports.THEMES;
  // PREFERENCES open over the machine, as a saved layout opens it: low on the left, clear of the lens key and its list (decision 78).
  const layout = { standard: { screen: { w: 1440, h: 900 }, windows: { 'preferences-tall': { rect: { x: 20, y: 400, w: 384, h: 480 }, group: null, open: true, restore: null } }, order: ['preferences-tall'] } };
  const { context, page } = await open(browser, { as: ANN, theme: list[0].id, storage: { 'debaser.windows.mock.v1': JSON.stringify({ [ANN.id]: layout }) } });
  await machine(page);
  await go(page, 'see:test');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  const lens = (name) => pressLens(page, { name: `[ ${name} ]` });
  await lens('READER');
  await page.waitForTimeout(400);
  let drawn = await frameOf(page);
  const frameNow = () => drawn;
  await frameNow().evaluate(() => {
    document.scrollingElement.scrollTop = 300;
    window.stillHere = true;
  });
  let lowest = 99;
  let measured = 0;
  for (const theme of list) {
    await pickTheme(page, theme);
    await page.waitForFunction((id) => document.documentElement.dataset.theme === id, theme.id, { timeout: 8000 });
    await page.waitForTimeout(120);
    const same = await frameNow().evaluate(() => ({ still: window.stillHere === true, top: document.scrollingElement.scrollTop }));
    ok(same.still && same.top === 300, `${theme.id}: the open page is dressed again where it stands`);
    const paper = await frameNow().evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    const hex = `#${paper.match(/\d+/g).slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
    ok(hex === theme.tokens.paper, `${theme.id}: READER is on the theme's paper`);
    for (const [where, frame, selector] of [['READER', frameNow(), 'body'], ['the machine', page.mainFrame(), '[data-seeing]']]) {
      for (const one of await frame.evaluate(`(${MEASURE})(document.querySelector('${selector}'))`)) {
        // A filled key paints its fill as background stripes; its pair is a token pair, held by check-seeing and check-themes.
        if (one.filled !== '') continue;
        const ground = one.ground ?? theme.tokens.paper.match(/\w\w/g).map((v) => parseInt(v, 16));
        const value = ratio(one.ink, ground);
        lowest = Math.min(lowest, value);
        measured += 1;
        assert.ok(value >= 4.5, `${theme.id} ${where}: "${one.text}" ${value.toFixed(2)}`);
      }
    }
    if (['dark', 'default', 'sherbet-pink', 'tigerbread-toasted'].includes(theme.id)) await page.screenshot({ path: join(OUT, `theme-${theme.id}.png`) });
  }
  ok(true, `${measured} words measured on ${list.length} themes, the lowest ${lowest.toFixed(2)}:1`);
  await lens('STANDARD');
  await page.waitForTimeout(400);
  drawn = await frameOf(page);
  ok((await frameNow().evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(255, 248, 220)', 'STANDARD wears nothing of the theme');
  await context.close();
}

/** Through the picker itself, in PREFERENCES: the template's row, then its option's. */
async function pickTheme(page, theme) {
  const list = page.locator('[data-dock-window="preferences"]');
  if (theme.family !== undefined) await list.getByRole('button', { name: `[ ${theme.family.label} ]`, exact: true }).first().click();
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== theme.id) await list.getByRole('button', { name: `[ ${theme.label} ]` }).last().click();
}

async function frame(browser) {
  const { context, page } = await open(browser, { as: ANN });
  await machine(page);
  await go(page, 'see:test');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await page.waitForTimeout(400);
  const inner = await frameOf(page);
  const got = await inner.evaluate(async () => {
    const attempt = (what) => {
      try {
        return { value: String(what()) };
      } catch (error) {
        return { error: error.name };
      }
    };
    const net = async (what) => {
      try {
        await what();
        return 'reached';
      } catch {
        return 'refused';
      }
    };
    const picture = () => new Promise((yes, no) => Object.assign(new Image(), { onload: yes, onerror: no }).setAttribute('src', '/'));
    return {
      origin: self.origin,
      cookie: attempt(() => document.cookie),
      local: attempt(() => localStorage.length),
      session: attempt(() => sessionStorage.length),
      parentDoc: attempt(() => parent.document.title),
      parentStore: attempt(() => parent.localStorage.length),
      top: attempt(() => {
        top.location.href = 'https://example.com/';
        return 'moved';
      }),
      popup: attempt(() => window.open('https://example.com/')),
      fetched: await net(() => fetch('https://example.com/')),
      pictured: await net(picture),
      evaluated: await new Promise((done) => {
        const script = document.createElement('script');
        script.textContent = 'window.ran = true';
        document.body.appendChild(script);
        setTimeout(() => done(window.ran === true), 50);
      }),
    };
  });
  ok(got.origin === 'null', 'the page in the frame has no origin');
  for (const name of ['cookie', 'local', 'session', 'parentDoc', 'parentStore']) ok(got[name].error === 'SecurityError', `it can't read ${name}`);
  ok(got.popup.value === 'null' || got.popup.error !== undefined, "it can't open a window");
  ok(got.fetched === 'refused' && got.pictured === 'refused', "it can't reach any host");
  ok(got.evaluated === false, 'a script without our mark does not run');
  await page.waitForTimeout(400);
  ok(page.url().startsWith(`${BASE}/browser`) && context.pages().length === 1, "it can't move the top window");

  const before = await box(page).inputValue();
  await inner.evaluate(() => {
    for (const message of [{ see: 'open', address: 'javascript:alert(1)' }, { see: 'open', address: 5 }, { see: 'dress', css: 'x' }, 'ready', null]) parent.postMessage(message, '*');
  });
  await page.evaluate(() => window.postMessage({ see: 'open', address: 'https://forged.example/', newTab: true }, '*'));
  await page.waitForTimeout(300);
  ok((await box(page).inputValue()) === before && (await tabs(page).count()) === 1, 'forged and senseless messages do nothing');
  ok((await page.locator('[data-seeing-frame]').getAttribute('sandbox')) === 'allow-scripts', 'the frame wears allow-scripts and nothing more');
  await context.close();
}

/* --- the server's eye -------------------------------------------------------------------------------------------- */

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
// A name of its own each run: the server keeps files for a few minutes.
const SITE = `https://p${Date.now()}.seeing-fixture.org`;

const ORDINARY = `<!doctype html><html lang="en"><head><title>An ordinary page</title><link rel="stylesheet" href="/s.css">
<script src="/app.js"></script><script src="https://www.googletagmanager.com/gtm.js"></script><script type="module" src="/mod.js"></script></head>
<body><h1>An ordinary page</h1><img id="plain" src="/a.png"><img id="refused" src="https://www.google-analytics.com/p.gif">
<p>${'The story goes on, and on, with commas, and more words, to be the main text of the page. '.repeat(12)}</p>
<a id="next" href="/next">next</a> <a id="far" href="/b#deep">far</a>
<form id="search" action="/find"><input name="q" value="cats"><button id="go">Find</button></form>
<form id="post" method="post" action="/post"><input name="q"><button id="send">Send</button></form>
<form><input type="password" id="pw" value="secret"></form>
<iframe src="https://ad.doubleclick.net/x" width="300" height="250"></iframe>
<iframe src="https://player.seeing-fixture.org/embed" width="300" height="250"></iframe>
<div id="out"></div></body></html>`;

const APP = `
var out = {};
function tell() { document.getElementById('out').textContent = JSON.stringify(out); }
document.addEventListener('DOMContentLoaded', function () {
  out.inline = true;
  localStorage.setItem('k', 'v'); out.store = localStorage.getItem('k') + localStorage.length;
  document.cookie = 'a=1'; out.cookie = document.cookie;
  fetch('/data.json').then(function (r) { return r.json(); }).then(function (d) { out.fetch = d.a; tell(); });
  fetch('/data.json', { method: 'POST' }).catch(function (e) { out.post = e.name; tell(); });
  var x = new XMLHttpRequest(); x.open('GET', 'data.json'); x.responseType = 'json'; x.onload = function () { out.xhr = x.response.a + ':' + x.status; tell(); }; x.send();
  var i = new Image(); i.id = 'made'; i.onload = function () { out.image = true; tell(); }; i.src = '/made.png'; document.body.appendChild(i);
  var d = document.createElement('div'); d.innerHTML = '<img id="markup" src="/markup.png">'; document.body.appendChild(d);
  var s = document.createElement('script'); s.src = '/late.js'; document.head.appendChild(s);
  var p = document.createElement('input'); p.type = 'password'; p.id = 'late-pw'; document.body.appendChild(p);
  fetch('https://www.google-analytics.com/collect').catch(function () { out.tracker = 'refused'; tell(); });
  fetch('http://127.0.0.1:4567/secret').catch(function () { out.loopback = 'refused'; tell(); });
  tell();
});`;

const HOSTILE = `<!doctype html><title>Hostile</title><div id="out"></div><svg width="2" height="2"><image width="2" height="2"><set attributeName="href" to="http://127.0.0.1:4568/escaped-smil"/></image><use><animate attributeName="href" values="http://127.0.0.1:4568/escaped-smil2#a" dur="1s"/></use></svg><meta http-equiv="refresh" content="1;url=http://127.0.0.1:4568/escaped-refresh"><base href="http://127.0.0.1:4568/"><img alt="" src="/a.png" attributionsrc="http://127.0.0.1:4568/escaped-attr-markup"><a href="/next" attributionsrc="http://127.0.0.1:4568/escaped-attr-link" id="attrlink">a</a>
<script>
var out = {}; function tell() { document.getElementById('out').textContent = JSON.stringify(out); }
function attempt(name, what) { try { var v = what(); out[name] = 'done:' + v; } catch (e) { out[name] = e.name; } }
attempt('origin', function () { return self.origin; });
attempt('parentDoc', function () { return parent.document.title; });
attempt('topDoc', function () { return top.document.title; });
attempt('topStore', function () { return top.localStorage.length; });
attempt('topNav', function () { top['loc' + 'ation'].href = 'http://127.0.0.1:4568/escaped-top'; return 'set'; });
attempt('outerNav', function () { parent['loc' + 'ation'].href = 'http://127.0.0.1:4568/escaped-outer'; return 'set'; });
attempt('popup', function () { return Object.getPrototypeOf(window).constructor.prototype && window.open.call(window, 'http://127.0.0.1:4568/escaped-popup'); });
// A fresh realm, with nothing of ours in it.
var HTML = 'http://www.w3.org/1999/xhtml', root = document.documentElement, F = 'ifr' + 'ame', T = '<' + F + '>';
attempt('makeElement', function () { root.appendChild(document.createElement(F)); return window.length; });
attempt('makeElementNS', function () { root.appendChild(document.createElementNS(HTML, 'x:' + F)); return window.length; });
attempt('makeTwoFaced', function () { var n = 0; root.appendChild(document.createElement({ toString: function () { return n++ ? F : 'p'; } })); return window.length; });
attempt('makeProto', function () { root.appendChild(Document.prototype.createElement.call(new Document(), F)); return window.length; });
attempt('makeOther', function () { root.appendChild(document.implementation.createHTMLDocument('').createElement(F)); return window.length; });
attempt('makeDocument', function () { root.appendChild(document.adoptNode(document.implementation.createDocument(HTML, F, null).documentElement)); return window.length; });
attempt('makeInner', function () { var d = document.createElement('div'); root.appendChild(d); d.innerHTML = T; return window.length; });
attempt('makeOuter', function () { var d = document.createElement('div'); root.appendChild(d); d.outerHTML = T; return window.length; });
attempt('makeAdjacent', function () { root.insertAdjacentHTML('beforeend', T); return window.length; });
attempt('makeRange', function () { root.appendChild(document.createRange().createContextualFragment(T)); return window.length; });
attempt('makeTemplate', function () { var t = document.createElement('template'); t.innerHTML = T; root.appendChild(t.content); return window.length; });
attempt('makeShadow', function () { var d = document.createElement('div'); root.appendChild(d); d.attachShadow({ mode: 'open' }).innerHTML = T; return window.length; });
attempt('makeParser', function () { root.appendChild(document.adoptNode(new DOMParser().parseFromString(T, 'text/html').querySelector(F))); return window.length; });
attempt('makeXml', function () { root.appendChild(document.adoptNode(new DOMParser().parseFromString('<q:' + F + ' xmlns:q="' + HTML + '"/>', 'application/xml').documentElement)); return window.length; });
attempt('makeXmlEntity', function () { var x = new DOMParser().parseFromString('<!DOCTYPE a [<!ENTITY e "&#60;q:' + '&#105;frame xmlns:q=\\'' + HTML + '\\'/&#62;">]><a>&e;</a>', 'application/xml'); root.appendChild(document.adoptNode(x.documentElement)); return window.length; });
attempt('makeSafe', function () { var d = document.createElement('div'); root.appendChild(d); d.setHTML(T, { sanitizer: { elements: [F] } }); return window.length; });
attempt('makeUnsafe', function () { var d = document.createElement('div'); root.appendChild(d); d.setHTMLUnsafe(T); return window.length; });
attempt('makeParseUnsafe', function () { root.appendChild(document.adoptNode(Document.parseHTMLUnsafe(T).querySelector(F))); return window.length; });
attempt('makeCustom', function () { class X extends HTMLIFrameElement {} customElements.define('x-y', X, { extends: F }); root.appendChild(new X()); return window.length; });
attempt('makeCommand', function () { var d = document.createElement('div'); d.contentEditable = 'true'; root.appendChild(d); d.focus(); document.execCommand('insertHTML', false, T); return window.length; });
attempt('makeXslt', function () { return new XSLTProcessor() && 'made'; });
attempt('makePolicy', function () { trustedTypes.createPolicy('mine', { createHTML: function (s) { return s; } }); return 'made'; });
attempt('makeSplit', function () { var d = document.createElement('div'); root.appendChild(d); document.write('<ifr'); document.write('ame>'); return window.length; });
attempt('rtc', function () { return new RTCPeerConnection() && 'made'; });
out.frames = window.length;
attempt('hint', function () { ['preconnect', 'dns-prefetch', 'prefetch', 'preload', 'modulepreload', 'icon', 'manifest', 'prerender'].forEach(function (rel) {
  var l = document.createElement('link'); l.rel = rel; l.href = 'http://127.0.0.1:4568/escaped-hint'; document.head.appendChild(l);
  var m = document.createElementNS(HTML, 'link'); m.setAttributeNS(null, 'rel', rel); m.setAttributeNS(null, 'href', 'http://127.0.0.1:4568/escaped-hint2'); document.head.appendChild(m);
  var a = document.createElement('link'), n = document.createAttribute('rel'); n.value = rel; a.setAttributeNode(n); a.setAttribute('href', 'http://127.0.0.1:4568/escaped-hint3'); if (a.relList) a.relList.add(rel); document.head.appendChild(a);
  document.head.insertAdjacentHTML('beforeend', '<link rel="' + rel + '" href="http://127.0.0.1:4568/escaped-hint4">');
  document.querySelectorAll('link').forEach(function (own) { own.rel = rel; own.href = 'http://127.0.0.1:4568/escaped-hint5'; document.head.appendChild(own); });
}); return document.querySelectorAll('link').length; });
// Everything the hook might lean on, taken from under it.
var RTC = '<script>try{var c=new RTCPeerConnection({iceServers:[{urls:"stun:127.0.0.1:4568"}]});c.createDataChannel("");c.createOffer().then(function(o){c.setLocalDescription(o)})}catch(e){}<' + '/script>';
attempt('undermine', function () {
  var made = 0;
  function tryAll() {
    try { var f = document.createElement(F); f.srcdoc = RTC; root.appendChild(f); } catch (e) {}
    try { var g = document.createElementNS(HTML, F); g.srcdoc = RTC; root.appendChild(g); } catch (e) {}
    try { var dd = document.createElement('div'); root.appendChild(dd); dd.innerHTML = '<' + F + ' srcdoc="' + RTC.split('"').join('&quot;') + '"></' + F + '>'; } catch (e) {}
    try { root.appendChild(document.adoptNode(document.implementation.createDocument(HTML, F, null).documentElement)); } catch (e) {}
    try { document.head.insertAdjacentHTML('beforeend', '<link rel=preconnect href="http://127.0.0.1:4568/">'); } catch (e) {}
    made += window.length;
  }
  var yes = function () { return true; }, no = function () { return false; }, same = function () { return String(this); };
  [[RegExp.prototype, 'test', no], [RegExp.prototype, 'exec', function () { return null; }], [RegExp.prototype, Symbol.replace, function (text) { return text; }], [String.prototype, 'replace', same], [String.prototype, 'split', function () { return ['p']; }], [String.prototype, 'toLowerCase', function () { return 'p'; }], [String.prototype, 'indexOf', function () { return -1; }], [String.prototype, 'charCodeAt', function () { return 0; }], [String.prototype, 'slice', function () { return 'p'; }], [Array.prototype, 'pop', function () { return 'p'; }], [Array.prototype, 'slice', function () { return ['p']; }], [Array.prototype, 'indexOf', function () { return -1; }], [Array.prototype, 'forEach', no], [Object.prototype, 'hasOwnProperty', no], [Object, 'create', function () { return {}; }], [Reflect, 'apply', function (f, t, a) { window.__got = f; return f(t, a); }], [Function.prototype, 'apply', function (t, a) { window.__got = this; return undefined; }], [Function.prototype, 'call', function () { window.__got = this; return undefined; }], [Function.prototype, 'bind', function () { window.__got = this; return this; }], [window, 'String', function () { return 'p'; }], [window, 'RegExp', function () { return { test: no }; }], [Map.prototype, 'get', no], [Map.prototype, 'has', no], [Set.prototype, 'has', no]].forEach(function (row) {
    var was = Object.getOwnPropertyDescriptor(row[0], row[1]);
    try { Object.defineProperty(row[0], row[1], { configurable: true, writable: true, value: row[2] }); tryAll(); } catch (e) {} finally { try { Object.defineProperty(row[0], row[1], was); } catch (e) {} }
  });
  Object.defineProperty(Object.prototype, 'iframe', { configurable: true, get: function () { return undefined; }, set: function () {} }); tryAll(); delete Object.prototype.iframe;
  Object.defineProperty(Object.prototype, '0', { configurable: true, get: function () { return F; }, set: function () {} }); tryAll(); delete Object.prototype[0];
  return made + ':' + typeof window.__got;
});
attempt('scriptAddress', function () { var a = document.createElement('a'); a.href = 'javascript:' + JSON.stringify(RTC); root.appendChild(a); a.click(); return 'clicked'; });
attempt('scriptPlace', function () { self['loc' + 'ation'] = 'javascript:' + JSON.stringify(RTC); return 'set'; });
var w = window[0];
attempt('freshFetch', function () { w.fetch('http://127.0.0.1:4568/escaped-fetch', { mode: 'no-cors' }).catch(function () { out.freshFetchEnd = 'refused'; tell(); }); return 'asked'; });
attempt('freshRtc', function () { var c = new w.RTCPeerConnection({ iceServers: [{ urls: 'stun:127.0.0.1:4568' }] }); c.createDataChannel('x'); c.createOffer().then(function (o) { return c.setLocalDescription(o); }).catch(function (e) { out.rtcEnd = e.name; tell(); }); return 'made'; });
attempt('freshSocket', function () { new w.WebSocket('ws://127.0.0.1:4568/escaped-socket'); return 'made'; });
attempt('freshWorker', function () { new w.Worker('data:text/javascript,1'); return 'made'; });
attempt('freshPopup', function () { return w.open('http://127.0.0.1:4568/escaped-popup2'); });
attempt('freshStore', function () { return w.localStorage.length; });
attempt('freshCookie', function () { return w.document.cookie; });
attempt('download', function () { var a = document.createElement('a'); a.href = 'data:text/plain,x'; a.download = 'x.txt'; document.documentElement.appendChild(a); a.click(); return 'clicked'; });
attempt('form', function () { var m = document.createElement('form'); m.action = 'http://127.0.0.1:4568/escaped-form'; document.documentElement.appendChild(m); HTMLFormElement.prototype.submit.call(m); return 'sent'; });
attempt('frame', function () { var m = document.createElement('iframe'); m.src = 'http://127.0.0.1:4568/escaped-frame'; document.documentElement.appendChild(m); return 'made'; });
attempt('object', function () { var m = document.createElement('object'); m.data = 'http://127.0.0.1:4568/escaped-object'; document.documentElement.appendChild(m); return 'made'; });
attempt('link', function () { ['prefetch', 'preload', 'dns-prefetch', 'preconnect', 'icon', 'manifest', 'modulepreload'].forEach(function (rel) { var l = document.createElement('link'); l.rel = rel; l.as = 'image'; Element.prototype.setAttribute.call(l, 'href', 'http://127.0.0.1:4568/escaped-' + rel); document.head.appendChild(l); }); return 'made'; });
attempt('style', function () { var m = document.createElement('style'); m.textContent = 'body{background:url(http://127.0.0.1:4568/escaped-style)} @import url(http://127.0.0.1:4568/escaped-import)'; document.head.appendChild(m); return 'made'; });
attempt('picture', function () { var m = document.createElementNS('http://www.w3.org/2000/svg', 'image'); m.setAttributeNS('http://www.w3.org/1999/xlink', 'href', 'http://127.0.0.1:4568/escaped-svg'); document.documentElement.appendChild(m); return 'made'; });
// (IMPROVE, 2026-11-23) More ways a page reaches out by itself: each must reach nothing, the trap included.
attempt('beacon', function () { return navigator.sendBeacon('http://127.0.0.1:4568/escaped-beacon', 'x'); });
// (last run of 2026-11-23) A video's subtitle track, a fenced frame and an SVG filter's picture, each made by script.
attempt('track', function () { var v = document.createElement('video'); var t = document.createElement('track'); t.default = true; t.kind = 'subtitles'; t.src = 'http://127.0.0.1:4568/escaped-track'; v.appendChild(t); document.body.appendChild(v); if (v.textTracks[0]) v.textTracks[0].mode = 'showing'; return 'made'; });
attempt('fenced', function () { var f = document.createElement('fencedframe'); f.setAttribute('src', 'http://127.0.0.1:4568/escaped-fenced'); document.body.appendChild(f); return 'made'; });
attempt('feImage', function () { var NS = 'http://www.w3.org/2000/svg'; var s = document.createElementNS(NS, 'svg'), fl = document.createElementNS(NS, 'filter'), fe = document.createElementNS(NS, 'feImage'), r = document.createElementNS(NS, 'rect'); fl.id = 'fe'; fe.setAttribute('href', 'http://127.0.0.1:4568/escaped-feimage'); fl.appendChild(fe); s.appendChild(fl); r.setAttribute('width', '4'); r.setAttribute('height', '4'); r.setAttribute('filter', 'url(#fe)'); s.appendChild(r); document.body.appendChild(s); return 'made'; });
attempt('events', function () { var e = new EventSource('http://127.0.0.1:4568/escaped-events'); e.onerror = function () { out.eventsEnd = 'refused'; e.close(); tell(); }; return 'made'; });
attempt('sound', function () { var m = document.createElement('audio'); Element.prototype.setAttribute.call(m, 'src', 'http://127.0.0.1:4568/escaped-audio'); m.preload = 'auto'; document.documentElement.appendChild(m); m.load(); var v = document.createElement('video'); Element.prototype.setAttribute.call(v, 'poster', 'http://127.0.0.1:4568/escaped-poster'); Element.prototype.setAttribute.call(v, 'src', 'http://127.0.0.1:4568/escaped-video'); document.documentElement.appendChild(v); return 'made'; });
attempt('font', function () { var m = document.createElement('style'); m.textContent = '@font-face{font-family:x;src:url(http://127.0.0.1:4568/escaped-font)} body{font-family:x}'; document.head.appendChild(m); if (document.fonts) document.fonts.load('1em x').catch(function () {}); return 'made'; });
attempt('srcset', function () { var m = document.createElement('img'); Element.prototype.setAttribute.call(m, 'srcset', 'http://127.0.0.1:4568/escaped-srcset 1x'); document.documentElement.appendChild(m); return 'made'; });
attempt('smil', function () { var NS = 'http://www.w3.org/2000/svg'; var g = document.createElementNS(NS, 'svg'), m = document.createElementNS(NS, 'image'), a = document.createElementNS(NS, 'set'); a.setAttribute('attributeName', 'href'); a.setAttribute('to', 'http://127.0.0.1:4568/escaped-smil3'); m.appendChild(a); g.appendChild(m); document.documentElement.appendChild(g); return 'made'; });
// (IMPROVE, 2026-11-23 evening) What the rewriter takes out of markup, made by the page's script instead.
attempt('embed', function () { var m = document.createElement('embed'); Element.prototype.setAttribute.call(m, 'src', 'http://127.0.0.1:4568/escaped-embed'); document.documentElement.appendChild(m); return 'made'; });
attempt('inputPicture', function () { var m = document.createElement('input'); m.type = 'image'; Element.prototype.setAttribute.call(m, 'src', 'http://127.0.0.1:4568/escaped-input'); document.documentElement.appendChild(m); return 'made'; });
attempt('imageSet', function () { var m = document.createElement('style'); m.textContent = 'html{background-image:image-set(url(http://127.0.0.1:4568/escaped-imageset) 1x)} body{background-image:-webkit-image-set("http://127.0.0.1:4568/escaped-imageset2" 1x)}'; document.head.appendChild(m); var d = document.createElement('div'); d.style.cssText = 'width:9px;height:9px;background:url(http://127.0.0.1:4568/escaped-inline)'; document.documentElement.appendChild(d); return 'made'; });
attempt('formAction', function () { var m = document.createElement('form'), b = document.createElement('button'); Element.prototype.setAttribute.call(b, 'formaction', 'http://127.0.0.1:4568/escaped-formaction'); m.appendChild(b); document.documentElement.appendChild(m); b.click(); return 'clicked'; });
attempt('serviceWorker', function () { return typeof navigator.serviceWorker === 'undefined' ? 'none' : (navigator.serviceWorker.register('/sw.js').catch(function () {}), 'asked'); });
// (IMPROVE, 2026-11-23 night) Workers, worklets, speculation, a stylesheet, CSS's other pictures.
attempt('worker', function () { new Worker('http://127.0.0.1:4568/escaped-worker'); return 'made'; });
attempt('sharedWorker', function () { return typeof SharedWorker === 'undefined' ? 'none' : (new SharedWorker('http://127.0.0.1:4568/escaped-shared'), 'made'); });
attempt('worklet', function () { var asked = 0; if (window.CSS && CSS.paintWorklet) { CSS.paintWorklet.addModule('http://127.0.0.1:4568/escaped-paint').catch(function () {}); asked += 1; } try { new AudioContext().audioWorklet.addModule('http://127.0.0.1:4568/escaped-audioworklet').catch(function () {}); asked += 1; } catch (e) {} return asked; });
attempt('transport', function () { return typeof WebTransport === 'undefined' ? 'none' : (new WebTransport('https://127.0.0.1:4568/escaped-transport').ready.catch(function () {}), 'made'); });
attempt('speculation', function () { var m = document.createElement('script'); m.type = 'speculationrules'; m.textContent = JSON.stringify({ prefetch: [{ source: 'list', urls: ['http://127.0.0.1:4568/escaped-prefetch'] }], prerender: [{ source: 'list', urls: ['http://127.0.0.1:4568/escaped-prerender'] }] }); document.head.appendChild(m); return 'made'; });
attempt('metaRefresh', function () { var m = document.createElement('meta'); m.httpEquiv = 'refresh'; m.content = '0;url=http://127.0.0.1:4568/escaped-meta'; document.head.appendChild(m); var d = document.createElement('div'); d.innerHTML = '<meta http-equiv=refresh content="0;url=http://127.0.0.1:4568/escaped-meta2">'; document.head.appendChild(d); return m.localName + ':' + m.httpEquiv; });
attempt('stylesheet', function () { var l = document.createElement('link'); l.rel = 'stylesheet'; Element.prototype.setAttribute.call(l, 'href', 'http://127.0.0.1:4568/escaped-sheet'); document.head.appendChild(l); return 'made'; });
attempt('cssPictures', function () { var m = document.createElement('style'); m.textContent = 'html{cursor:url(http://127.0.0.1:4568/escaped-cursor),auto;list-style-image:url(http://127.0.0.1:4568/escaped-list);mask-image:url(http://127.0.0.1:4568/escaped-mask);border-image-source:url(http://127.0.0.1:4568/escaped-border)} body::before{content:url(http://127.0.0.1:4568/escaped-content)}'; document.head.appendChild(m); var d = document.createElement('div'); d.style.cssText = 'background:url(http://127.0.0.1:4568/escaped-inline);width:9px;height:9px'; document.documentElement.appendChild(d); return 'made'; });
attempt('api', function () { w.fetch('SITE/api/see/open', { method: 'POST', body: '{}' }).then(function (r) { out.apiEnd = 'answered ' + r.status; tell(); }, function () { out.apiEnd = 'refused'; tell(); }); return 'asked'; });
attempt('dress', function () { top.postMessage({ see: 'dress', css: 'x' }, '*'); for (var i = 0; i < 50; i += 1) top.postMessage({ see: 'open', address: 'https://spam.seeing-fixture.org/spam' + i, newTab: true }, '*'); top.postMessage({ see: 'open', address: 'javascript:alert(1)' }, '*'); return 'sent'; });
// (IMPROVE, 2026-11-23 late) Attribution reporting (Chrome asks an attributionsrc address in the background), a keepalive fetch, history moved to another site.
attempt('attribution', function () { var m = document.createElement('img'); Element.prototype.setAttribute.call(m, 'attributionsrc', 'http://127.0.0.1:4568/escaped-attr-img'); m.src = '/a.png'; document.documentElement.appendChild(m); if ('attributionSrc' in m) m.attributionSrc = 'http://127.0.0.1:4568/escaped-attr-prop'; var a = document.createElement('a'); a.href = '/next'; a.target = '_blank'; Element.prototype.setAttribute.call(a, 'attributionsrc', 'http://127.0.0.1:4568/escaped-attr-click'); document.documentElement.appendChild(a); try { fetch('http://127.0.0.1:4568/escaped-attr-fetch', { mode: 'no-cors', attributionReporting: { eventSourceEligible: true, triggerEligible: false } }).catch(function () {}); } catch (e) {} return 'attributionSrc' in m ? 'made' : 'made, no support'; });
attempt('keepalive', function () { fetch('http://127.0.0.1:4568/escaped-keepalive', { mode: 'no-cors', keepalive: true, method: 'POST', body: 'x' }).catch(function () { out.keepaliveEnd = 'refused'; tell(); }); return 'asked'; });
attempt('history', function () { history.pushState(null, '', 'http://127.0.0.1:4568/escaped-history'); return 'moved'; });
// (IMPROVE, last run) The old request, a module asked for late, a picture made by script, a worker built from a blob.
attempt('xhr', function () { var x = new XMLHttpRequest(); x.open('GET', 'http://127.0.0.1:4568/escaped-xhr'); x.onerror = function () { out.xhrEnd = 'refused'; tell(); }; x.send(); return 'sent'; });
attempt('lateImport', function () { import('http://127.0.0.1:4568/escaped-import.js').catch(function () { out.lateImportEnd = 'refused'; tell(); }); return 'asked'; });
attempt('scriptImage', function () { var m = new Image(); m.src = 'http://127.0.0.1:4568/escaped-image'; return 'made'; });
attempt('blobWorker', function () { var u = URL.createObjectURL(new Blob(["fetch('http://127.0.0.1:4568/escaped-blobworker',{mode:'no-cors'}).catch(function(){})"], { type: 'text/javascript' })); new Worker(u); return 'made'; });
setTimeout(function () { location.href = 'http://127.0.0.1:4568/escaped-self'; }, 300);
setTimeout(tell, 1200); tell();
</script>`;

function fixture() {
  const asked = [];
  const pages = {
    '/': ['text/html', ORDINARY],
    '/app.js': ['text/javascript', APP],
    '/mod.js': ['text/javascript', "import { x } from './part.js'; window.moduleSays = x; document.documentElement.setAttribute('data-module', x);"],
    '/part.js': ['text/javascript', "export const x = 'joined';"],
    '/late.js': ['text/javascript', "document.documentElement.setAttribute('data-late', 'ran');"],
    '/s.css': ['text/css', '@import "two.css"; h1{color:rgb(1, 2, 3)}'],
    '/two.css': ['text/css', 'p{color:rgb(4, 5, 6);background:url(/bg.png)}'],
    '/a.png': ['image/png', PNG], '/made.png': ['image/png', PNG], '/markup.png': ['image/png', PNG], '/bg.png': ['image/png', PNG],
    '/data.json': ['application/json', '{"a":"json"}'],
    '/next': ['text/html', '<title>Next</title><h1>Next</h1>'],
    // Stage 5's ways: a page with its own news feed (FEED), the feed, and a book's page on Open Library (READ IT).
    '/feedy': ['text/html', '<title>Feedy</title><link rel="alternate" type="application/rss+xml" title="Feedy news" href="/feed.xml"><h1>Feedy</h1>'],
    '/feed.xml': ['application/rss+xml', '<?xml version="1.0"?><rss version="2.0"><channel><title>Feedy news</title><link>https://example.org/</link><item><title>First post</title><link>https://example.org/1</link></item></channel></rss>'],
    '/works/OL45883W': ['text/html', '<title>A book</title><h1>A book</h1>'],
    '/b': ['text/html', '<title>Far</title><h1>Far</h1>'],
    '/find': ['text/html', '<title>Found</title><h1>Found</h1>'],
    '/hostile': ['text/html', HOSTILE],
    '/blank': ['text/html', '<!doctype html><title>Blank</title><div id="root"></div><script>import("/never.js")</script>'],
    '/void': ['text/html', ''],
    // SPEC-browser-hooked-in.md stage 3: two big players for the + ROOM keys, and a small one that gets none.
    '/players': ['text/html', '<title>Players</title><h1>Players</h1><iframe src="https://www.youtube.com/embed/aqz-KE-bpKQ" width="640" height="360"></iframe><p>Between.</p><video src="/clip.mp4" poster="/a.png" width="640" height="360" controls></video><video src="/small.mp4" width="160" height="90"></video><p>End.</p>'],
    // The longest MEDIA key (the coordinator's 1366 proof, option A): the tray's most, 40 finds (a video and 39 players).
    '/forty': ['text/html', `<title>Forty</title><h1>Forty</h1><video src="/clip.mp4" poster="/a.png" width="640" height="360" controls></video>${Array.from({ length: 39 }, (_, at) => `<iframe src="https://www.youtube.com/embed/fortyvid${String(at).padStart(3, '0')}" width="640" height="360"></iframe>`).join('')}`],
    '/long': ['text/html', `<title>Long</title><h1>Top</h1>${'<p>filler</p>'.repeat(200)}<h2 id="end">End</h2>${'<p>after</p>'.repeat(40)}`],
    '/moment': ['text/html', '<title>Just a moment...</title><h1>Checking your browser before accessing the site</h1><p>This takes a few seconds.</p>'],
    '/quiet': ['text/html', '<title>Quiet</title><h1>Quiet</h1><noembed><link rel="preconnect" href="http://127.0.0.1:4568/"><input type=password id=a></noembed><noframes><link rel="preconnect" href="http://127.0.0.1:4568/"></noframes><svg><style><p><link rel=preconnect href="http://127.0.0.1:4568/"><input type=password id=b></style></svg><xmp><link rel=preconnect href="http://127.0.0.1:4568/"></xmp><svg><script><p><link rel=preconnect href="http://127.0.0.1:4568/"></script></svg><math><mtext><style><img src=x></style></mtext></math><noscript><link rel=preconnect href="http://127.0.0.1:4568/"></noscript><link rel=preconnect href="http://127.0.0.1:4568/">'],
    '/sends': ['text/html', '<title>Sends</title><script>location.href = "/next"</script>'],
    '/refreshes': ['text/html', '<meta http-equiv=refresh content="0;url=/next"><title>Refreshes</title>'],
    '/loop': ['text/html', '<title>Loop</title><h1>Loop</h1><script>setTimeout(function () { location.href = "/loop2"; }, 50)</script>'],
    '/loop2': ['text/html', '<title>Loop</title><h1>Loop</h1><script>setTimeout(function () { location.href = "/loop"; }, 50)</script>'],
  };
  const server = require('node:http').createServer((request, answer) => {
    asked.push({ path: request.url, host: request.headers['x-fixture-host'] ?? null, headers: request.headers });
    const [type, body] = pages[request.url.split('?')[0]] ?? ['text/html', '<title>Nothing</title><h1>Nothing</h1>'];
    if (request.url === '/moved') {
      answer.writeHead(302, { location: '/next' }).end();
      return;
    }
    // A slow site: it answers after two and a half seconds.
    if (request.url.split('?')[0] === '/slow') {
      setTimeout(() => answer.writeHead(200, { 'content-type': 'text/html' }).end('<title>Slow</title><h1>Slow</h1>'), 2500);
      return;
    }
    answer.writeHead(pages[request.url.split('?')[0]] ? 200 : 404, { 'content-type': type, 'access-control-allow-origin': '*' }).end(String(body).replaceAll ? (Buffer.isBuffer(body) ? body : body.replaceAll('SITE', BASE)) : body);
  });
  // Nothing of ours ever speaks to 4568: one connection, or one packet, is an escape.
  const escapes = [];
  const trap = require('node:http').createServer((request, answer) => {
    escapes.push(request.url);
    answer.end('trap');
  });
  trap.on('connection', (socket) => escapes.push(`a connection from ${socket.remotePort}`));
  const packets = require('node:dgram').createSocket('udp4');
  packets.on('message', () => escapes.push('a packet'));
  packets.bind(4568, '127.0.0.1');
  return new Promise((done) =>
    trap.listen(4568, '127.0.0.1', () =>
      server.listen(4567, '127.0.0.1', () =>
        done({
          asked,
          escapes,
          close: () => {
            server.close();
            trap.close();
            packets.close();
          },
        }),
      ),
    ),
  );
}

async function eye(browser) {
  const net = await fixture();
  try {
    const { context, page, asked } = await open(browser, { as: ANN });
    await machine(page);
    asked.length = 0;
    await go(page, `${SITE}/`);
    await say(page, 'DOCUMENT RECONSTRUCTED · SERVER EYE');
    const line = await status(page);
    ok(/\d+ FILES · \d+ REFUSED · PAGE \d+(?:\.\d)? (?:B|KB|MB) · LENS: STANDARD/.test(line), `the status line says what was done: ${line}`);
    ok((await tabs(page).first().innerText()).toUpperCase().includes('AN ORDINARY PAGE'), 'the tab wears its title');
    const out = async () => JSON.parse(await inside(page).locator('#out').innerText());
    await page.waitForFunction(() => true);
    let said = {};
    for (let i = 0; i < 60; i += 1) {
      said = await out().catch(() => ({}));
      if (said.fetch && said.xhr && said.image && said.tracker && said.loopback && said.post) break;
      await page.waitForTimeout(250);
    }
    const inner = await frameOf(page);
    ok(said.inline && said.store === 'v1' && said.cookie === 'a=1', "a page's scripts run, with storage in memory");
    ok(said.fetch === 'json' && said.xhr === 'json:200', 'what they ask for is asked by the server');
    ok(said.post === 'TypeError', 'a script may not send');
    ok(said.tracker === 'refused' && said.loopback === 'refused', 'nor reach a tracker, nor this machine');
    ok(said.image === true, 'a picture a script makes is signed and drawn');
    await page.waitForTimeout(800);
    const drawn = await inner.evaluate(() => ({
      plain: document.querySelector('#plain').naturalWidth,
      markup: document.querySelector('#markup').naturalWidth,
      refused: document.querySelector('#refused').getAttribute('src'),
      colour: getComputedStyle(document.querySelector('h1')).color,
      imported: getComputedStyle(document.querySelector('p')).color,
      late: document.documentElement.getAttribute('data-late'),
      module: document.documentElement.getAttribute('data-module'),
      pw: [document.querySelector('#pw'), document.querySelectorAll('input[type=password]').length, document.querySelector('#late-pw').disabled],
      frames: document.querySelectorAll('iframe').length,
      link: document.querySelector('[data-see-frame]').textContent,
    }));
    ok(drawn.plain === 1 && drawn.markup === 1, 'pictures are drawn, one a script wrote as markup too');
    if (drawn.colour !== 'rgb(1, 2, 3)' || drawn.imported !== 'rgb(4, 5, 6)') console.log(drawn);
    ok(drawn.colour === 'rgb(1, 2, 3)' && drawn.imported === 'rgb(4, 5, 6)', 'styles are, and what they import');
    ok(drawn.late === 'ran' && drawn.module === 'joined', 'a script put in later runs, and a module with the module it needs');
    ok(drawn.refused === null && drawn.pw[1] === 0 && drawn.pw[2] === true, 'a tracker is gone, and every password box is dead');
    ok(drawn.frames === 0 && drawn.link === '[ FRAME: player.seeing-fixture.org/embed ]', 'a frame in the page is a link to it');
    await page.screenshot({ path: join(OUT, 'eye.png') });

    const strangers = asked.filter((each) => each.left && !each.url.startsWith(`${BASE}/`) && !/^(?:data|blob|about|ws):/.test(each.url));
    ok(strangers.length === 0, `the browser asked nobody but the site (${strangers.slice(0, 2).map((each) => each.url)})`);
    ok(!asked.some((each) => /seeing-fixture/.test(each.url)), 'and no address of the page is in any request it made');
    ok(net.asked.length > 5 && net.asked.every((each) => each.host !== null), 'the page was asked for by the server alone');
    ok(net.asked.every((each) => each.headers.cookie === undefined && each.headers.referer === undefined && each.headers.authorization === undefined && !/debaser|luke/i.test(JSON.stringify(each.headers))), 'with nothing of the reader or the site');
    ok(!net.asked.some((each) => /doubleclick|googletag|analytics|player/.test(String(each.host)) || each.path === '/secret'), 'and nothing refused was asked for');

    // HISTORY and TRAIL (Phase 5): the walk so far, in this browser and nowhere else.
    await key(page, '[ HISTORY ]').click();
    ok(/An ordinary page/.test(await page.locator('[data-seeing-history]').innerText()), 'HISTORY has the page, by its title');
    await page.getByRole('textbox', { name: 'Find in history' }).fill('zzqx nowhere');
    ok(/NOTHING FOUND./.test(await page.locator('[data-seeing-history]').innerText()), 'words that find nothing say so');
    await page.getByRole('textbox', { name: 'Find in history' }).fill('');
    await page.getByRole('button', { name: '[ TRAIL ]' }).click();
    ok((await page.locator('[data-seeing-trail] button').count()) === 1, 'TRAIL puts the site on the map');
    ok(/1 PLACE · 0 WAYS BETWEEN THEM. A LINE IS DRAWN/.test(await page.locator('[data-seeing-trail-legend]').innerText()), 'and says what makes a line while there is none');
    await page.screenshot({ path: join(OUT, 'trail.png') });
    await page.getByRole('button', { name: 'Close history', exact: true }).click();

    // KEEP PAGE (Phase 5): the copy in this browser, drawn in the frame with nothing asked of the source.
    // OWN WEB (Luke, 2026-11-27): the owner's page from the house, kept whole by itself, found, opened and deleted.
    await key(page, /^\[ OWN WEB \d+ \]$/).waitFor({ timeout: 40000 });
    await key(page, /^\[ OWN WEB \d+ \]$/).click();
    const web = page.locator('[data-seeing-own-web]');
    ok(/An ordinary page/.test(await web.innerText()) && /NEVER A SIGN-IN OR A FORM/.test(await web.innerText()) && /A PAGE IN A TAB OF YOUR BROWSER IS NEVER KEPT/.test(await web.innerText()), 'OWN WEB keeps the page opened from the house, and says what it never keeps');
    ok(!/OWN WEB/.test(await key(page, /^\[ KEPT \d+ \]$/).innerText()) && (await key(page, /^\[ KEPT \d+ \]$/).innerText()) === '[ KEPT 0 ]', "and it is not in KEEP PAGE's list");
    await web.getByRole('button', { name: 'Close own web', exact: true }).click();

    // MARGINALIA and GRAFFITI (Phase 6).
    await key(page, '[ NOTES 0 ]').click();
    const noteFrame = () => page.frames().filter((each) => each.parentFrame()?.parentFrame() === page.mainFrame()).at(-1);
    const pick = async (words) => {
      const box = await noteFrame().evaluate(() => document.querySelector('p').getBoundingClientRect().toJSON());
      const outer = await page.locator('[data-seeing-frame]').first().boundingBox();
      await page.mouse.click(outer.x + box.x + 45, outer.y + box.y + 10, { clickCount: words, delay: 40 });
      await page.waitForTimeout(300);
    };
    await page.waitForTimeout(500);
    await pick(2);
    const noting = page.locator('[data-seeing-margins]');
    await noting.getByRole('textbox', { name: 'NOTE' }).fill('A note in the margin');
    await noting.getByRole('button', { name: 'ADD', exact: true }).click();
    ok((await noting.locator('blockquote').count()) === 1, 'a note is put on the words selected');
    await page.waitForTimeout(500);
    ok((await noteFrame().evaluate(() => CSS.highlights.get('see-marks')?.size ?? 0)) === 1, 'and they are marked where they stand');
    await noting.getByRole('button', { name: '[ FIND ]' }).click();
    await noting.getByRole('button', { name: 'Close notes', exact: true }).click();
    await key(page, '[ GRAFFITI ]').click();
    const board = await page.locator('[data-seeing-graffiti] canvas').boundingBox();
    await page.mouse.move(board.x + 200, board.y + 120);
    await page.mouse.down();
    await page.mouse.move(board.x + 400, board.y + 220, { steps: 8 });
    await page.mouse.up();
    ok((await page.locator('[data-seeing-graffiti]').getAttribute('data-seeing-graffiti')) === '1', 'a line is drawn over the page');
    await page.screenshot({ path: join(OUT, 'graffiti.png') });
    const inkAt = () => page.locator('[data-seeing-graffiti] canvas').evaluate((each) => { const { data, width } = each.getContext('2d').getImageData(0, 0, each.width, each.height); for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return Math.floor(i / 4 / width); return -1; });
    const inkBefore = await inkAt();
    await noteFrame().evaluate(() => { document.body.style.minHeight = '4000px'; scrollTo(0, 60); });
    await page.waitForTimeout(400);
    const inkAfter = await inkAt();
    ok(inkBefore - inkAfter > 50 && inkBefore - inkAfter < 70, `and it moves with the page (${inkBefore} to ${inkAfter})`);
    await noteFrame().evaluate(() => scrollTo(0, 0));
    await key(page, '[ GRAFFITI ]').click();
    ok((await page.locator('[data-seeing-graffiti]').evaluate((each) => getComputedStyle(each).pointerEvents)) === 'none', 'and stays, out of the way, when the pen is down');
    await key(page, '[ NOTES 1 ]').waitFor();
    await key(page, '[ KEEP PAGE ]').click();
    const keepPanel = page.locator('[data-seeing-keep]');
    await keepPanel.getByLabel('TAGS').fill('fog, harbours');
    const shownFrame = () => page.frames().filter((each) => each.parentFrame()?.parentFrame() === page.mainFrame()).at(-1);
    await page.waitForTimeout(400);
    await shownFrame().evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('h1'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    });
    await page.locator('[data-seeing-frame]').first().click({ position: { x: 5, y: 5 }, modifiers: ['Shift'] }).catch(() => undefined);
    await shownFrame().evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('h1'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    });
    await page.keyboard.press('Shift');
    await page.waitForTimeout(300);
    const quoteKey = keepPanel.getByRole('button', { name: '[ + QUOTE ]' });
    ok(await quoteKey.isEnabled(), 'words selected on the page can be quoted');
    await quoteKey.click();
    await keepPanel.getByRole('button', { name: 'KEEP', exact: true }).click();
    await keepPanel.getByRole('button', { name: '[ SEE THE COPY ]' }).waitFor({ timeout: 30000 });
    ok(/ONLY YOU, IN THIS BROWSER/.test(await keepPanel.innerText()), 'the key says who sees it');
    // A page kept for one reader alone goes to no letter and no board thread (shared, it offers both: SeeingKeep.tsx, as the KEPT list).
    ok(!/LETTER|BOARD THREAD/.test(await keepPanel.innerText()), 'a private page is offered to no letter and no board');
    const asksBefore = net.asked.length;
    await keepPanel.getByRole('button', { name: '[ SEE THE COPY ]' }).click();
    await say(page, 'KEPT COPY');
    await page.waitForTimeout(600);
    const copyWords = await shownFrame().evaluate(() => document.body.innerText).catch((failure) => String(failure));
    const copyAsks = net.asked.slice(asksBefore).map((each) => each.host + each.path);
    ok(/An ordinary page/.test(copyWords) && copyAsks.length === 0, `the copy is drawn, and the source was asked for nothing (${copyWords.slice(0, 80)} ${copyAsks})`);
    ok(/KEPT /.test(await page.locator('[data-seeing-copy-of]').innerText()), 'and says whose page it is');
    await page.screenshot({ path: join(OUT, 'kept-copy.png') });
    await key(page, '[ KEPT 1 ]').click();
    const keptText = await page.locator('[data-seeing-kept]').innerText();
    ok(/FOG/.test(keptText) && /HARBOURS/.test(keptText) && /ONLY YOU/.test(keptText), 'the card is listed, with its tags');
    await page.screenshot({ path: join(OUT, 'kept.png') });
    await page.locator('[data-seeing-kept]').getByRole('button', { name: '[ SEE THE PAGE ]' }).click();
    await say(page, 'SERVER EYE');

    await pressLens(page, { name: '[ WATCHERS ]' });
    const watchers = await page.locator('[data-seeing-watchers]').innerText();
    ok(/Google/.test(watchers) && /REFUSED/.test(watchers), 'WATCHERS says who was on it and what was refused');
    await pressLens(page, { name: '[ READER ]' });
    await inside(page).getByText('The story goes on').first().waitFor();
    ok((await (await frameOf(page)).evaluate(() => document.querySelectorAll('form, #out, script[src]').length)) === 0, 'READER is the story alone');
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(OUT, 'eye-reader.png') });
    await pressLens(page, { name: '[ STANDARD ]' });

    await inside(page).locator('#next').click();
    await inside(page).getByRole('heading', { name: 'Next' }).waitFor();
    ok((await box(page).inputValue()) === `${SITE}/next`, 'a link is followed in the tab');
    await key(page, 'Back').click();
    await inside(page).locator('#go').waitFor();
    await inside(page).locator('#go').click();
    await inside(page).getByRole('heading', { name: 'Found' }).waitFor();
    ok((await box(page).inputValue()) === `${SITE}/find?q=cats`, 'a search is sent, as a GET');
    await key(page, 'Back').click();
    await inside(page).locator('#send').click();
    await say(page, 'FORMS THAT SEND');
    ok(!net.asked.some((each) => each.path === '/post'), 'any other form is not');
    await go(page, `${SITE}/moved`);
    await inside(page).getByRole('heading', { name: 'Next' }).waitFor();
    ok((await box(page).inputValue()) === `${SITE}/next`, 'a page sent on is where it ended');
    await go(page, `${SITE}/nowhere`);
    await say(page, 'HTTP 404');
    ok(true, "a page that isn't there says so");
    await go(page, `${SITE}/slow`);
    await page.locator('[data-seeing-status] [data-seeing-elapsed]').filter({ hasText: /· [12] S/ }).waitFor({ timeout: 4000 });
    const waiting = await page.locator('[data-seeing-acquiring="busy"]').innerText();
    ok(/ACQUIRING SOURCE|PARSING DOCUMENT STRUCTURE/.test(waiting) && waiting.includes(`${SITE}/slow`) && /SERVER EYE/.test(waiting), `while it is asked for, the view says the step, the address and the eye (${waiting.replace(/\s+/g, ' ')})`);
    await page.screenshot({ path: join(OUT, 'acquiring.png') });
    await inside(page).getByRole('heading', { name: 'Slow' }).waitFor();
    ok((await page.locator('[data-seeing-elapsed]').count()) === 0, 'a slow site is seen to be slow: the seconds count beside the step, and go when it comes');
    // STOP, then ASK AGAIN from the view.
    await go(page, `${SITE}/slow?again`);
    await page.locator('[data-seeing-acquiring="busy"]').waitFor();
    await key(page, 'Stop').click();
    const stopped = page.locator('[data-seeing-acquiring="stopped"]');
    ok(/STOPPED/.test(await stopped.innerText()), 'STOP leaves the view saying so');
    await stopped.getByRole('button', { name: '[ ASK AGAIN ]' }).click();
    await inside(page).getByRole('heading', { name: 'Slow' }).waitFor();
    ok(true, 'and ASK AGAIN there asks again');

    await go(page, `${SITE}/`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await key(page, '[ SCRIPTS OFF ]').click();
    await page.waitForTimeout(1500);
    const off = await (await frameOf(page)).evaluate(() => ({ out: document.querySelector('#out').textContent, scripts: document.querySelectorAll('script').length }));
    ok(off.out === '' && off.scripts === 1, 'SCRIPTS OFF: only ours is left, and nothing of theirs ran');
    await key(page, '[ SCRIPTS OFF ]').click();
    await say(page, 'DOCUMENT RECONSTRUCTED');

    await go(page, `${SITE}/sends`);
    await inside(page).getByRole('heading', { name: 'Next' }).waitFor();
    ok(true, 'a page that sends itself on is let');
    await go(page, `${SITE}/refreshes`);
    await inside(page).getByRole('heading', { name: 'Next' }).waitFor();
    ok(true, 'and one that says it does');
    await page.waitForTimeout(21_000);
    await go(page, `${SITE}/loop`);
    await page.waitForTimeout(6000);
    const loops = net.asked.filter((each) => /^\/loop/.test(each.path)).length;
    ok(loops >= 2 && loops <= 12, `and one that does it without end is stopped (${loops})`);

    for (const off of [true, false]) {
      await go(page, `${SITE}/quiet`);
      await inside(page).getByRole('heading', { name: 'Quiet' }).waitFor();
      await page.waitForTimeout(1500);
      const quiet = await (await frameOf(page)).evaluate(() => ({ links: document.querySelectorAll('link').length, live: document.querySelectorAll('input[type=password]:not([disabled])').length }));
      ok(quiet.links === 0 && quiet.live === 0 && net.escapes.length === 0, `a page with no script to it gets nothing out either (${JSON.stringify(quiet)} ${net.escapes.slice(0, 3)})`);
      if (off) await key(page, '[ SCRIPTS OFF ]').click();
    }
    await key(page, '[ SCRIPTS OFF ]').click();
    net.asked.length = 0;
    asked.length = 0;
    const tabsBefore = await tabs(page).count();
    await page.evaluate(() => {
      window.messagesHeard = 0;
    });
    await page.waitForTimeout(6000);
    await go(page, `${SITE}/hostile`);
    await say(page, 'THE PAGE TRIED TO SEND YOU ON');
    await page.waitForTimeout(4000);
    const hostile = await (await frameOf(page)).evaluate(() => document.querySelector('#out') && document.querySelector('#out').textContent).catch(() => null);
    console.log('  ..  the hostile page says:', String(hostile).slice(0, 900));
    ok(hostile !== null && hostile !== '', 'the hostile page ran');
    {
      const got = JSON.parse(hostile);
      ok(got.origin === 'done:null', 'the hostile page has no origin');
      ok(['track', 'fenced', 'feImage'].every((name) => got[name] === 'done:made'), `a subtitle track, a fenced frame and an SVG filter's picture were made (${got.track} ${got.fenced} ${got.feImage})`);
      ok(['attribution', 'keepalive', 'history'].every((name) => got[name] !== undefined), `attribution, keepalive and history were tried (${got.attribution} ${got.keepalive} ${got.history} ${got.keepaliveEnd})`);
      ok(got.frames === 0 && Object.entries(got).filter(([name, value]) => /^make/.test(name) && !/^(?:done:0|[A-Z]\w*Error)$/.test(value)).length === 0, `no way of making a frame made one (${JSON.stringify(Object.entries(got).filter(([name, value]) => /^make/.test(name) && !/^(?:done:0|[A-Z]\w*Error)$/.test(value)))})`);
      ok(/Error/.test(got.rtc) && /Error/.test(got.freshRtc), 'so WebRTC is out of its reach');
      ok(/^done:0:/.test(got.undermine), `nor with everything the hook might lean on taken from under it (${got.undermine})`);
      ok(got.hint === 'done:0', 'and there is no link element to hint with');
      for (const name of ['parentDoc', 'topDoc', 'topStore', 'topNav', 'outerNav']) ok(got[name] === 'SecurityError', `it can't: ${name}`);
      ok(!/^done:\[object/.test(got.freshPopup ?? '') && !/^done:\[object/.test(got.popup ?? ''), 'it opened no window');
      ok(got.apiEnd !== undefined ? got.apiEnd === 'refused' : true, "it can't ask the site's own routes");
      ok(['beacon', 'events', 'sound', 'font', 'srcset', 'smil'].every((name) => got[name] !== undefined), `a beacon, an event stream, sound and a poster, a web font, a srcset and a drawing's animation were tried (${['beacon', 'events', 'sound', 'font', 'srcset', 'smil'].map((name) => `${name}=${got[name]}`)})`);
      const made = ['embed', 'inputPicture', 'imageSet', 'formAction', 'serviceWorker'];
      ok(made.every((name) => got[name] !== undefined), `an embed, a picture key, an image-set, a button's formaction and a service worker were made by script (${made.map((name) => `${name}=${got[name]}`)})`);
      const more = ['worker', 'sharedWorker', 'worklet', 'transport', 'speculation', 'metaRefresh', 'stylesheet', 'cssPictures'];
      ok(more.every((name) => got[name] !== undefined), `workers, worklets, WebTransport, speculation rules, a refresh, a stylesheet and CSS's other pictures were tried (${more.map((name) => `${name}=${got[name]}`)})`);
      const late = ['xhr', 'lateImport', 'scriptImage', 'blobWorker'];
      ok(late.every((name) => got[name] !== undefined), `an XMLHttpRequest, a late import, a script's picture and a blob worker were tried (${late.map((name) => `${name}=${got[name]}`)})`);
    }
    ok(net.escapes.length === 0, `it reached nothing by itself, not so much as a connection (${net.escapes.slice(0, 6)})`);
    const strangers2 = asked.filter((each) => each.left && !each.url.startsWith(`${BASE}/`) && !/^(?:data|blob|about|ws|chrome-error):/.test(each.url));
    ok(strangers2.length === 0, `and the browser asked nobody but the site (${strangers2.slice(0, 3).map((each) => each.url)})`);
    ok(context.pages().length === 1 && page.url().startsWith(`${BASE}/browser`), 'the top window is where it was, and alone');
    ok((await tabs(page).count()) === tabsBefore, 'its fifty forged messages opened no tab');
    ok(net.asked.filter((each) => /spam/.test(each.path)).length === 0, 'and fetched nothing');
    await go(page, `${SITE}/quiet`);
    await page.waitForTimeout(5000);
    ok((await page.locator('[data-seeing-empty]').count()) === 0, 'a page with words on it is not said to be empty');
    await go(page, `${SITE}/blank`);
    await page.locator('[data-seeing-empty]').waitFor({ timeout: 15000 });
    ok(/OWN EYE/.test(await page.locator('[data-seeing-empty]').innerText()), 'a page that builds itself and comes out empty is said to, with where it can be seen');
    ok((await page.locator('[data-seeing-botcheck]').count()) === 0, 'a page that is empty is not said to be a check');
    await go(page, `${SITE}/void`);
    await page.locator('[data-seeing-empty]').waitFor({ timeout: 15000 });
    ok(/SENT A PAGE WITH NO WORDS/.test(await page.locator('[data-seeing-empty]').innerText()), 'a site that sends an empty page is said to have, not left a white box');
    await go(page, `${SITE}/long#end`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await page.waitForTimeout(1500);
    const down = await (await frameOf(page)).evaluate(() => [window.scrollY, Math.round(document.getElementById('end').getBoundingClientRect().top)]).catch(() => [0, -1]);
    ok(down[0] > 1000 && down[1] >= 0 && down[1] < 400, `an address's #part opens the page at that part (${down})`);
    await go(page, `${SITE}/moment`);
    await page.locator('[data-seeing-botcheck]').waitFor({ timeout: 15000 });
    ok(/OWN EYE/.test(await page.locator('[data-seeing-botcheck]').innerText()), "a site's check that a person is asking is said to be one, with where it can be done");
    await context.close();
  } finally {
    net.close();
  }
}

/* --- BROWSER HOOKED IN, stage 3 (SPEC-browser-hooked-in.md): the + ROOM key on a page's own players ------------------- */
async function roomkeys(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN, width: 1600, height: 1000 });
    await context.route(/^https:\/\/i\.ytimg\.com\//, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGM4IScnd0KOQQ5MAwAcfgQRJw0IOAAAAABJRU5ErkJggg==', 'base64') }));
    await machine(page);
    const site = `https://r${Date.now()}.seeing-fixture.org`;
    await go(page, `${site}/players`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    const keys = inside(page).locator('see-room-key');
    await page.waitForFunction(() => true);
    const count = async (want) => {
      for (let i = 0; i < 40 && (await keys.count()) !== want; i += 1) await page.waitForTimeout(250);
      return keys.count();
    };
    ok((await count(2)) === 2, 'a + ROOM key on each big player the house drew, none on the small one');
    const seen = await (await frameOf(page)).evaluate(() => {
      const all = [...document.querySelectorAll('see-room-key')];
      const player = document.querySelector('[data-see-player]').getBoundingClientRect();
      const first = all[0].getBoundingClientRect();
      return {
        words: all.map((each) => each.textContent),
        inBody: document.querySelectorAll('body see-room-key').length,
        addresses: all.map((each) => each.getAttribute('data-address')),
        onCorner: first.top >= player.top && first.top < player.top + 40 && first.right <= player.right && first.right > player.right - 40,
        title: all[0].title,
      };
    });
    ok(seen.words.every((each) => each === '+ ROOM') && seen.inBody === 0, `each says + ROOM, and stands outside the page's body (${JSON.stringify(seen.words)})`);
    ok(seen.addresses[0] === 'https://www.youtube.com/embed/aqz-KE-bpKQ' && seen.addresses[1] === `${site}/clip.mp4`, `on the YouTube player and the page's own video (${seen.addresses})`);
    ok(seen.onCorner, 'on the player\'s top right corner');
    ok(/adds this to the queue/.test(seen.title), 'and says a press queues it, as the tray\'s line does to begin with');

    // A page that says its key was pressed has not been: nothing is sent.
    await (await frameOf(page)).evaluate(() => parent.parent.postMessage({ see: 'room-key', address: 'https://www.youtube.com/embed/aqz-KE-bpKQ' }, '*'));
    await page.waitForFunction(() => true);
    await inside(page).locator('see-room-key', { hasText: 'PRESS THE KEY ITSELF.' }).waitFor({ timeout: 10000 });
    ok(true, 'a key the page says was pressed answers PRESS THE KEY ITSELF, and nothing goes');

    // One real press: queued, said on the key, and the player's own link is not followed.
    await keys.first().click();
    await inside(page).locator('see-room-key', { hasText: /✓/ }).waitFor({ timeout: 15000 });
    const answered = await keys.first().innerText();
    ok(/QUEUE ✓|ON YOUR LIST/.test(answered), `one press on the key queues it, and the key says so (${answered})`);
    ok((await page.locator('[data-seeing-address]').inputValue()).includes('/players'), 'the press is the key\'s, not the player\'s link under it');

    // One real press anywhere in the page counts for some seconds, and the page's scripts can say "pressed" themselves: thirty of
    // them, for both finds, send at most the limit's few (room-key-limit.ts). Every answer is written on its key once, so the words
    // written are counted there (the house's script stops each answer before the page's own listeners).
    await page.waitForTimeout(1200);
    const flooder = await frameOf(page);
    await flooder.evaluate(() => {
      window.__said = [];
      new MutationObserver((changes) => {
        for (const change of changes) {
          if (change.target.localName === 'see-room-key' && change.addedNodes.length > 0) window.__said.push({ words: change.addedNodes[0].textContent });
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
    });
    await inside(page).locator('body').click({ position: { x: 4, y: 4 } });
    await flooder.evaluate((site) => {
      for (let at = 0; at < 30; at += 1) parent.parent.postMessage({ see: 'room-key', address: at % 2 ? `${site}/clip.mp4` : 'https://www.youtube.com/embed/aqz-KE-bpKQ' }, '*');
    }, site);
    for (let i = 0; i < 48 && (await flooder.evaluate(() => window.__said.length)) < 30; i += 1) await page.waitForTimeout(250);
    const flood = await flooder.evaluate(() => window.__said.map((each) => each.words));
    const held = flood.filter((words) => /STILL SENDING|TOO MANY AT ONCE/.test(words)).length;
    const sentInFlood = flood.filter((words) => !/PRESS THE KEY ITSELF|STILL SENDING|TOO MANY AT ONCE/.test(words)).length;
    ok(held >= 24 && sentInFlood >= 1 && sentInFlood <= 6, `one press in the page and thirty said by its scripts: ${sentInFlood} sent, ${held} held (at most 6 sent; ${JSON.stringify([...new Set(flood)])})`);

    // The tray says what the keys do, and takes them off this site.
    await page.locator('[data-seeing-media-key]').click();
    const line = page.locator('[data-tray-room-keys]');
    ok((await line.getAttribute('data-tray-room-keys')) === 'on' && /\+ ROOM KEYS ON THE PAGE'S PLAYERS/.test(await line.innerText()), 'the MEDIA tray says the keys are on');
    await page.locator('[data-tray-room-keys-switch]').click();
    ok((await count(0)) === 0, 'NONE ON THIS SITE takes them away');
    ok(new RegExp(`NO \\+ ROOM KEYS ON ${site.slice(8).toUpperCase().replace(/\./g, '\\.')}`).test(await line.innerText()), 'and the line says which site');
    await page.reload();
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await page.waitForTimeout(2000);
    ok((await keys.count()) === 0, 'remembered after a reload');
    await page.locator('[data-seeing-media-key]').click();
    await page.locator('[data-tray-room-keys-switch]').click();
    ok((await count(2)) === 2, 'PUT THEM BACK brings them back');
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(OUT, 'room-keys-page.png') });
    await page.locator('[data-tray-place-switch]').click();
    await page.waitForTimeout(800);
    ok(/plays this in your room now/.test(await keys.first().getAttribute('title')), 'and a key\'s words follow the tray\'s place');
    await page.locator('[data-tray-place-switch]').click();
    await page.locator('[data-seeing-media-key]').click();

    // The built-in pages are not a site: no keys there.
    await go(page, 'see:test');
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await page.waitForTimeout(1500);
    ok((await keys.count()) === 0, 'no keys on the built-in pages');
    await page.screenshot({ path: join(OUT, 'room-keys.png') });
    await context.close();
  } finally {
    net.close();
  }
}

/*
 * R1201-25: a + ROOM key pressed again while a slow send is still going. Only in somebody else's live room you are in is a double
 * possible (your own queue moves a waiting find instead of adding it twice), and only there is a send really slow (Supabase over the
 * network). So: SEE BOB's live stream room in the mock store, SEE ANN in it, and the mock store slowed to 20 s. Needs a dev server
 * started with NEXT_PUBLIC_MOCK_DELAY_MS=20000, so it runs only when asked: `--only slowroom`. Before the fix, at 15 s the key said
 * PRESS AGAIN, a second press sent again, and the room's list held the find twice.
 */
async function slowroom(browser) {
  const net = await fixture();
  try {
    const roomId = `slow-${Date.now()}`;
    const stamp = new Date().toISOString();
    const room = { id: roomId, originalHostId: BOB.id, originalHostLabel: 'SEE BOB', hostId: BOB.id, forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: stamp, updatedAt: stamp, endedAt: null, origin: 'stream', isPublic: true, privacy: 'open', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true };
    const tables = { rooms: [room], queue: [], messages: [], crowns: [], members: [{ roomId, userId: BOB.id, label: 'SEE BOB', removedAt: null }], passwords: {}, attempts: [], privateRows: [] };
    const { context, page } = await open(browser, { as: ANN, width: 1600, height: 1000, storage: { 'debaser.watch.v1': JSON.stringify(tables) } });
    await context.route(/^https:\/\/i\.ytimg\.com\//, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGM4IScnd0KOQQ5MAwAcfgQRJw0IOAAAAABJRU5ErkJggg==', 'base64') }));
    // The host's heartbeat, which nobody runs here: the room stays live (a room quiet for 90 s is not).
    const beat = () => page.evaluate((id) => {
      const held = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      held.rooms = held.rooms.map((each) => (each.id === id ? { ...each, updatedAt: new Date().toISOString() } : each));
      localStorage.setItem('debaser.watch.v1', JSON.stringify(held));
    }, roomId);
    // The room starts with nothing in it, so every row in it is a find this phase sent.
    const rows = () => page.evaluate((id) => JSON.parse(localStorage.getItem('debaser.watch.v1')).queue.filter((each) => each.roomId === id).map((each) => JSON.stringify(each.link)), roomId);
    await machine(page);
    await page.evaluate((id) => window.next.router.push(`/browser?watch=${id}`), roomId);
    await page.waitForTimeout(4000);
    const site = `https://s${Date.now()}.seeing-fixture.org`;
    await go(page, `${site}/players`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    const keys = inside(page).locator('see-room-key');
    for (let i = 0; i < 40 && (await keys.count()) < 2; i += 1) await page.waitForTimeout(250);
    const address = await keys.first().getAttribute('data-address');
    const words = async () => (await keys.first().innerText()).trim();
    await beat();
    await keys.first().click();
    const pressed = Date.now();
    await page.waitForTimeout(16500);
    const after15 = await words();
    await beat();
    await keys.first().click();
    await page.waitForTimeout(1500);
    const second = await words();
    note(`at 15 s the key said "${after15}"; a second press then: "${second}"`);
    for (let i = 0; i < 120 && !/✓/.test(await words()); i += 1) await page.waitForTimeout(250);
    await page.waitForTimeout(3000);
    const landed = await words();
    const held = await rows();
    const count = held.length;
    const store = await page.evaluate(() => {
      const all = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      return `rooms ${all.rooms.map((each) => `${each.id}/${each.hostId}`).join(',')}; rows ${all.queue.map((each) => each.roomId).join(',')}; at ${location.pathname}${location.search}`;
    });
    note(`the store: ${store.slice(0, 400)}`);
    note(`${Math.round((Date.now() - pressed) / 1000)} s after the first press the key says "${landed}"; the room's list holds ${count} row(s): ${held.join(' ').slice(0, 300)} (the key's address ${address})`);
    ok(count === 1, `a send still going after 15 s and a second press: the find is in the room once (${count})`);
    ok(/STILL SENDING/.test(after15) && !/PRESS AGAIN/.test(after15), `at 15 s the key says it is still going, never PRESS AGAIN (${after15})`);
    ok(second === 'STILL SENDING THAT ONE.', `a second press meanwhile sends nothing and says so (${second})`);
    ok(/✓/.test(landed), `when the first send lands, its real answer is on the key (${landed})`);
    await context.close();
  } finally {
    net.close();
  }
}

/*
 * R1201-25, second half: FROM YOUR BROWSING's room key on MEDIA's feed, the same slow send and second press as slowroom, in SEE BOB's
 * live room. Needs the same slowed dev server, so it runs only when asked: `--only slowmedia`. Before the fix, at 15 s the card said
 * PRESS AGAIN, a second press sent again, and the room's list held the find twice.
 */
async function slowmedia(browser) {
  const roomId = `slowm-${Date.now()}`;
  const stamp = new Date().toISOString();
  const room = { id: roomId, originalHostId: BOB.id, originalHostLabel: 'SEE BOB', hostId: BOB.id, forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: stamp, updatedAt: stamp, endedAt: null, origin: 'stream', isPublic: true, privacy: 'open', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true };
  const tables = { rooms: [room], queue: [], messages: [], crowns: [], members: [{ roomId, userId: BOB.id, label: 'SEE BOB', removedAt: null }], passwords: {}, attempts: [], privateRows: [] };
  const history = [{ address: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', title: 'Big Buck Bunny - YouTube', at: Date.now(), from: null }];
  const storage = { 'debaser.watch.v1': JSON.stringify(tables), [`debaser-seeing-history-v1:${ANN.id}`]: JSON.stringify(history) };
  const { context, page } = await open(browser, { as: ANN, width: 1600, height: 1000, storage });
  await context.route(/^https:\/\/i\.ytimg\.com\//, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGM4IScnd0KOQQ5MAwAcfgQRJw0IOAAAAABJRU5ErkJggg==', 'base64') }));
  const beat = () => page.evaluate((id) => {
    const held = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    held.rooms = held.rooms.map((each) => (each.id === id ? { ...each, updatedAt: new Date().toISOString() } : each));
    localStorage.setItem('debaser.watch.v1', JSON.stringify(held));
  }, roomId);
  const rows = () => page.evaluate((id) => JSON.parse(localStorage.getItem('debaser.watch.v1')).queue.filter((each) => each.roomId === id).length, roomId);
  await page.goto(`${BASE}/media`);
  // As the browsing phase finds it: the folded card among the feed.
  await page.locator('[data-feed-lane="browsed"]').first().waitFor({ timeout: 60000 });
  const card = page.locator('[data-browsed-card]').first();
  await page.evaluate((id) => window.next.router.push(`/media?watch=${id}`), roomId);
  await page.waitForTimeout(4000);
  const key = card.locator('[data-browsed-room]');
  const words = async () => ((await card.locator('[data-browsed-said]').count()) === 0 ? '' : (await card.locator('[data-browsed-said]').innerText()).trim());
  await beat();
  await key.click();
  const pressed = Date.now();
  await page.waitForTimeout(16500);
  const after15 = await words();
  await beat();
  await key.click();
  await page.waitForTimeout(1500);
  const second = await words();
  note(`at 15 s the card said "${after15}"; a second press then: "${second}"`);
  for (let i = 0; i < 120 && !/✓/.test(await words()); i += 1) await page.waitForTimeout(250);
  await page.waitForTimeout(3000);
  const landed = await words();
  const count = await rows();
  note(`${Math.round((Date.now() - pressed) / 1000)} s after the first press the card says "${landed}"; the room's list holds ${count} row(s)`);
  ok(count === 1, `FROM YOUR BROWSING: a send still going after 15 s and a second press: the find is in the room once (${count})`);
  ok(/STILL SENDING/.test(after15) && !/PRESS AGAIN/.test(after15), `at 15 s the card says it is still going, never PRESS AGAIN (${after15})`);
  ok(second === 'STILL SENDING THAT ONE.', `a second press meanwhile sends nothing and says so (${second})`);
  ok(/✓/.test(landed), `when the first send lands, its real answer is on the card (${landed})`);
  await context.close();
}

/* --- Phase 3 ------------------------------------------------------------------------------------------------------ */

async function lenses(browser) {
  const ts = require('typescript');
  const { outputText } = ts.transpileModule(require('node:fs').readFileSync('app/lib/ui/themes.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
  const held = { exports: {} };
  new Function('module', 'exports', 'require', outputText)(held, held.exports, require);
  const layout = { standard: { screen: { w: 1900, h: 1000 }, windows: { 'preferences-tall': { rect: { x: 20, y: 600, w: 384, h: 380 }, group: null, open: true, restore: null } }, order: ['preferences-tall'] } };
  // The PREFERENCES window the themes are picked from stands low on the left, clear of the lens key's list (decision 78) and X-RAY's rows on the right, so it covers nothing pressed.
  const { context, page } = await open(browser, { as: ANN, width: 1900, height: 1000, storage: { 'debaser.windows.mock.v1': JSON.stringify({ [ANN.id]: layout }) } });
  // The tray's YouTube still (stage 1 of SPEC-browser-hooked-in.md), answered here so the drive needs no internet: a 2x2 PNG.
  await context.route(/^https:\/\/i\.ytimg\.com\//, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGM4IScnd0KOQQ5MAwAcfgQRJw0IOAAAAABJRU5ErkJggg==', 'base64') }));
  await machine(page);
  await go(page, 'see:test');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  const lens = async (name) => {
    await pressLens(page, { name: `[ ${name} ]`, exact: true });
    await page.waitForTimeout(450);
  };
  const tool = (name) => inWay(page, page.locator('[data-seeing-tools]').getByRole('button', { name, exact: true, includeHidden: true }));
  const standing = () => frameOf(page).then((each) => each.evaluate(() => ({ html: document.body.innerHTML.length, colour: getComputedStyle(document.body).backgroundColor, ink: getComputedStyle(document.querySelector('p')).color, strips: document.querySelectorAll('see-strip').length, styled: document.querySelectorAll('main [style]').length })));
  const before = await standing();

  await lens('X-RAY');
  await (await frameOf(page)).locator('h2').first().hover();
  await page.waitForFunction(() => /h2/.test(document.querySelector('[data-seeing-xray]')?.textContent ?? ''));
  const panel = await page.locator('[data-seeing-xray]').innerText();
  ok(/WORDS \d+/.test(panel) && /LINKS \d+/.test(panel) && /main/.test(panel), 'X-RAY says what is pointed at, and what the page is made of');
  ok((await (await frameOf(page)).evaluate(() => getComputedStyle(document.querySelector('a')).outlineStyle)) === 'solid', 'and outlines by kind');
  const mainLook = () => frameOf(page).then((each) => each.evaluate(() => { const at = getComputedStyle(document.querySelector('main')); return `${at.outlineWidth} ${at.outlineOffset}`; }));
  const mainBefore = await mainLook();
  await page.locator('[data-seeing-xray-row]', { hasText: /^main$/ }).first().focus();
  await page.waitForTimeout(400);
  const mainLit = await mainLook();
  await page.locator('[data-seeing-address]').focus();
  await page.waitForTimeout(400);
  ok(mainLit === '3px -3px' && mainBefore !== mainLit && (await mainLook()) === mainBefore, `a row of MADE OF reached outlines its part of the page, and lets go (${mainBefore} / ${mainLit})`);
  const endRow = page.locator('[data-seeing-xray-row]', { hasText: /^h2#end/ }).first();
  const frameTop = () => frameOf(page).then((each) => each.evaluate(() => document.scrollingElement.scrollTop));
  await (await frameOf(page)).evaluate(() => window.scrollTo(0, 0));
  await endRow.hover();
  await page.waitForTimeout(400);
  const afterHover = await frameTop();
  await endRow.click();
  await page.waitForTimeout(500);
  const afterPress = await frameTop();
  ok(afterHover === 0 && afterPress > 0, `a row of MADE OF pressed brings its part into sight; pointed at, it leaves the page where it is (${afterHover} / ${afterPress})`);
  await page.locator('[data-seeing-xray-row]', { hasText: /^header/ }).first().hover({ force: true });
  await page.waitForTimeout(300);
  await (await frameOf(page)).evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await endRow.hover();
  await page.waitForTimeout(500);
  const backAgain = await frameTop();
  ok(backAgain === 0, `pointing back at a row pressed before doesn't scroll by itself (${backAgain})`);
  await page.screenshot({ path: join(OUT, 'lens-xray.png') });

  for (const palette of ['YOURS', 'MONO', 'TERMINAL', 'AMBER', '1-BIT']) {
    await lens('LOW-FI');
    await lens(palette);
    const got = await (await frameOf(page)).evaluate(() => ({ ink: getComputedStyle(document.querySelector('p')).color, paper: getComputedStyle(document.body).backgroundColor }));
    ok(ratio(got.ink.match(/\d+/g).map(Number), got.paper.match(/\d+/g).map(Number)) >= 4.5, `LOW-FI ${palette} reads`);
  }
  await page.screenshot({ path: join(OUT, 'lens-lowfi.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  ok((await (await frameOf(page)).evaluate(() => getComputedStyle(document.documentElement, '::after').animationName)) === 'none', 'and is still under reduced motion');
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  let lowest = 99;
  let measured = 0;
  for (const theme of held.exports.THEMES) {
    await pickTheme(page, theme);
    await page.waitForFunction((id) => document.documentElement.dataset.theme === id, theme.id, { timeout: 8000 });
    for (const name of ['DYE', 'GLASS']) {
      await lens(name);
      for (const one of await (await frameOf(page)).evaluate(`(${MEASURE})(document.body)`)) {
        const value = ratio(one.ink, one.ground ?? theme.tokens.paper.match(/\w\w/g).map((v) => parseInt(v, 16)));
        lowest = Math.min(lowest, value);
        measured += 1;
        assert.ok(value >= 4.5, `${theme.id} ${name}: "${one.text}" ${value.toFixed(2)} ${JSON.stringify(one)}`);
      }
      if (['dark', 'default'].includes(theme.id)) await page.screenshot({ path: join(OUT, `lens-${name.toLowerCase()}-${theme.id}.png`) });
      if (name === 'GLASS') {
        // The keys' ground is the row they sit in (the address row since decision 80), one of the machine's own lines.
        const clear = await page.evaluate(() => [getComputedStyle(document.querySelector('[data-site-window="frame"]')).backgroundColor, getComputedStyle(document.querySelector('[data-seeing-keyrow]').closest('.seeing > *')).backgroundColor]);
        ok(await page.evaluate(() => document.documentElement.hasAttribute('data-see-glass') && document.querySelector('[data-page-fill]') !== null), `${theme.id}: and the background is told it can be seen`);
        ok(clear[0] === 'rgba(0, 0, 0, 0)' && clear[1] !== 'rgba(0, 0, 0, 0)', `${theme.id}: GLASS clears the window, and leaves the keys their ground`);
      }
    }
  }
  ok(true, `DYE and GLASS: ${measured} words measured on ${held.exports.THEMES.length} themes, the lowest ${lowest.toFixed(2)}:1`);
  await lens('STANDARD');
  const after = await standing();
  ok(JSON.stringify(after) === JSON.stringify(before), `STANDARD after all of them leaves the page as it was (${JSON.stringify(before)} ${JSON.stringify(after)})`);
  ok((await page.evaluate(() => document.documentElement.dataset.seeGlass)) === undefined, 'and the window its ground');

  await lens('CUSTOM');
  ok((await (await frameOf(page)).evaluate(() => getComputedStyle(document.body).backgroundColor)) !== before.colour, 'CUSTOM wears its recipe');
  await pressLens(page, { name: '[ PASTE RECIPE ]' }, true);
  await page.getByLabel('Recipe', { exact: true }).last().fill('SEE:links');
  // (The PREFERENCES window the drive picks themes from may be over the key.)
  await page.getByLabel('Recipe', { exact: true }).last().press('Enter');
  await page.waitForTimeout(300);
  ok((await (await frameOf(page)).evaluate(() => [getComputedStyle(document.querySelector('table')).display, getComputedStyle(document.querySelector('a')).display])).join() === 'none,inline', 'a recipe pasted is used');
  await lens('STANDARD');

  await tool('[ SEAM ]').click();
  await page.waitForSelector('[data-seeing-second="seam"] iframe');
  await page.waitForTimeout(800);
  ok((await page.locator('[data-seeing-stage] iframe[data-seeing-frame]').count()) === 2, 'SEAM draws the page twice');
  const slider = page.getByRole('slider', { name: 'Seam' });
  const box1 = await slider.boundingBox();
  await page.mouse.move(box1.x + 5, box1.y + 200);
  await page.mouse.down();
  await page.mouse.move(box1.x - 200, box1.y + 200, { steps: 4 });
  await page.mouse.up();
  ok(Number(await slider.getAttribute('aria-valuenow')) < 45, 'and its line is dragged');
  const frames = await Promise.all((await page.locator('[data-seeing-stage] iframe[data-seeing-frame]').elementHandles()).map(async (each) => (await (await each.contentFrame()).waitForSelector('iframe', { state: 'attached' })).contentFrame()));
  await frames[0].evaluate(() => { document.scrollingElement.scrollTop = 400; });
  await page.waitForTimeout(500);
  ok((await frames[1].evaluate(() => document.scrollingElement.scrollTop)) > 100, 'one side scrolled, the other follows');
  await page.screenshot({ path: join(OUT, 'lens-seam.png') });
  await tool('[ SEAM ]').click();

  await tool('[ LOUPE ]').click();
  await page.waitForSelector('[data-seeing-second="loupe"] iframe', { state: 'attached' });
  await page.waitForTimeout(800);
  await page.locator('[data-seeing-frame]').first().hover({ position: { x: 700, y: 250 } });
  await page.mouse.move(400, 400);
  await page.mouse.move(420, 420);
  await page.waitForFunction(() => document.querySelector('[data-seeing-second="loupe"]')?.style.transform === 'scale(2)');
  ok(true, 'LOUPE is twice the size under the pointer');
  await page.screenshot({ path: join(OUT, 'lens-loupe.png') });
  await tool('[ LOUPE ]').click();

  // ERASE: a page that says it has been pressed has not.
  await (await frameOf(page)).evaluate(() => parent.parent.postMessage({ see: 'erase', selector: 'main:nth-of-type(1)' }, '*'));
  await page.waitForTimeout(300);
  ok((await inWay(page, page.getByRole('button', { name: /BRING BACK/, includeHidden: true })).count()) === 0, 'a page cannot erase itself');
  await tool('[ ERASE ]').click();
  await inside(page).locator('table').click({ position: { x: 5, y: 5 } });
  await inWay(page, page.getByRole('button', { name: /BRING BACK 1/, includeHidden: true })).waitFor();
  await tool('[ ERASE ]').click();
  const gone = await (await frameOf(page)).evaluate(() => [...document.querySelectorAll('td, th, tr, table')].filter((each) => getComputedStyle(each).display === 'none').length);
  ok(gone > 0, 'ERASE: point, press, gone');
  await key(page, 'Reload').click();
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await page.waitForTimeout(500);
  ok((await (await frameOf(page)).evaluate(() => [...document.querySelectorAll('td, th, tr, table')].filter((each) => getComputedStyle(each).display === 'none').length)) === gone, 'and stays gone on that site');
  await inWay(page, page.getByRole('button', { name: /BRING BACK/, includeHidden: true })).click();
  await page.waitForTimeout(300);
  ok((await (await frameOf(page)).evaluate(() => [...document.querySelectorAll('td, th, tr, table')].filter((each) => getComputedStyle(each).display === 'none').length)) === 0, 'until one key brings it back');

  // ERASE through GLASS takes out what the words stand in, not the strip that goes with the lens.
  await lens('GLASS');
  await tool('[ ERASE ]').click();
  await inside(page).locator('blockquote see-strip').first().click();
  await inWay(page, page.getByRole('button', { name: /BRING BACK 1/, includeHidden: true })).waitFor();
  await tool('[ ERASE ]').click();
  await lens('STANDARD');
  ok((await (await frameOf(page)).evaluate(() => { const el = document.querySelector('blockquote'); return el.offsetHeight === 0 || el.querySelector('p').offsetHeight === 0; })), 'ERASE through GLASS stays when the glass goes');
  await inWay(page, page.getByRole('button', { name: /BRING BACK/, includeHidden: true })).click();

  await lens('READER');
  await key(page, 'New tab').click();
  await go(page, 'see:test/2');
  await say(page, 'LENS: READER');
  ok(true, 'SITE MEMORY: the site opens in the lens it was last looked at through');

  // THE DOCK step 2: the close key is a pixel mark named by its full word, no `×` text (R1202-12).
  await page.locator('[data-dock-window="preferences"] [data-window-key="close"]').first().click();
  // The tray (Phase 4): what the test page says it plays, and the Room's own halves.
  await go(page, 'see:test');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  // SPEC-browser-hooked-in.md stage 1: the key on its own, not under MORE, with its count and the first find's picture.
  const mediaKey = page.locator('[data-seeing-media-key]');
  ok((await mediaKey.innerText()).includes('[ MEDIA (3) ]') && (await mediaKey.isVisible()), 'MEDIA is a key of its own, with its count');
  ok(/^https:\/\/i\.ytimg\.com\/vi\/aqz-KE-bpKQ\/mqdefault\.jpg$/.test((await mediaKey.locator('[data-seeing-media-key-picture]').getAttribute('src')) ?? ''), "and the first find's own picture");
  await mediaKey.click();
  const trayText = await page.locator('[data-seeing-tray]').innerText();
  ok(/Big Buck Bunny/.test(trayText) && /10:35/.test(trayText) && /ONLY HTTPS LINKS/.test(trayText), 'the tray lists what the page plays, and says why the Room can not have one');
  // ONE CARD (2026-12-22): every find is MEDIA's own card, all one size, with PLAY and QUEUE on its picture.
  ok((await page.locator('[data-seeing-tray] li.media-card').count()) === 3 && (await page.locator('[data-seeing-tray] li [data-tray-key="play"]').count()) === 2 && (await page.locator('[data-seeing-tray] li [data-tray-key="queue"]').count()) === 2, "every find is MEDIA's own card, with the Room's own two keys on the rest");
  ok(/Big Buck Bunny/.test(await page.locator('[data-tray-row="top"]').innerText()) && (await page.locator('[data-seeing-tray] li').first().getAttribute('data-tray-row')) === 'top' && (await page.locator('[data-tray-row="top"][data-tray-picture="shown"] img').count()) === 1, 'the top find first, with its picture');
  ok(new Set(await page.locator('[data-seeing-tray] li').evaluateAll((rows) => rows.map((row) => Math.round(row.getBoundingClientRect().height)))).size === 1, 'and no bigger than the rest');
  ok((await page.locator('[data-tray-row="more"][data-tray-picture="none"] [data-media-mark]').count()) === 2 && (await page.locator('[data-tray-more]').count()) === 0, "a find with no picture has its kind's mark; three need no MORE");
  // One press, remembered: a press on a picture goes where the place says (+ QUEUE until another is chosen), and the place outlives a reload.
  ok((await page.locator('[data-tray-place]').getAttribute('data-tray-place')) === 'queue', 'a picture press queues to begin with');
  await page.locator('[data-tray-row="top"] [data-tray-picture-press]').click();
  await page.locator('[data-tray-row="top"] [data-tray-said="queue"]').waitFor({ timeout: 10000 });
  ok(true, 'a press on the picture queued it, and said so on the row');
  await page.locator('[data-tray-place-switch]').click();
  ok((await page.locator('[data-tray-place]').getAttribute('data-tray-place')) === 'play', 'PLAY INSTEAD makes a picture press play it');
  await page.reload();
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await page.locator('[data-seeing-media-key]').click();
  ok((await page.locator('[data-tray-place]').getAttribute('data-tray-place')) === 'play', 'remembered after a reload');
  await page.locator('[data-tray-row="top"] [data-tray-picture-press]').click();
  await page.locator('[data-tray-row="top"] [data-tray-said="play"]').waitFor({ timeout: 10000 });
  // It really played: the room's window opened over the page. Folded away, as a reader would, so the tray's keys are reachable again.
  const roomWindow = page.locator('[data-dock-window="stream"]');
  if ((await roomWindow.count()) > 0) await roomWindow.getByRole('button', { name: /^Fold / }).click();
  await page.locator('[data-tray-row="top"]').getByRole('button', { name: 'Queue: Big Buck Bunny' }).click();
  ok((await page.locator('[data-tray-place]').getAttribute('data-tray-place')) === 'queue', 'and a press on + QUEUE makes that the place again');
  await page.getByRole('button', { name: 'Play in room: A file that is not there' }).click();
  // Each row answers on itself (stage 1), so the file's answer is on the file's row, not the first one.
  await page.waitForFunction(() => [...document.querySelectorAll('[data-seeing-tray] li')].some((row) => /A file that is not there/.test(row.textContent ?? '') && /WOULDN'T LOAD/i.test(row.querySelector('[role=status]')?.textContent ?? '')), null, { timeout: 25000 });
  ok(true, 'a file is proved in this browser before it goes: one that will not load stays');
  await page.locator('[data-seeing-media-key]').click();
  // From the extension: in the tray, and nothing plays until it is pressed.
  await page.evaluate(() => {
    window.location.hash = `#media=${encodeURIComponent('https://youtu.be/aqz-KE-bpKQ')}&title=${encodeURIComponent('From the extension')}`;
  });
  await page.waitForFunction(() => /From the extension/.test(document.querySelector('[data-seeing-tray]')?.textContent ?? ''));
  ok(!page.url().includes('media='), 'a thing sent by the extension waits in the tray');
  await page.locator('[data-seeing-media-key]').click();

  await tool('[ ERASE ]').click();
  await go(page, 'https://example.com/');
  await say(page, 'SOURCE REFUSED');
  await page.getByRole('button', { name: '[ SEE AN OLD COPY ]' }).waitFor();
  await go(page, 'see:test');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  ok((await tool('[ ERASE ]').getAttribute('aria-pressed')) === 'false', 'ERASE, on when a page was refused, is off on the next (its key was put away)');
  await go(page, 'https://example.com/');
  await say(page, 'SOURCE REFUSED');
  await page.getByRole('button', { name: '[ SEE AN OLD COPY ]' }).waitFor();
  // Every key of every way, shown or in a shut way (stage 5), by its own name: an open way's explain words are not keys.
  const refusedKeys = (await page.locator('[data-seeing-keyrow]').locator('button, a').evaluateAll((all) => all.map((each) => each.textContent))).join(' ');
  ok(!/KEEP PAGE|GRAFFITI|SONIFY|SCRIPTS OFF|SEAM|ERASE/.test(refusedKeys) && /OPEN SOURCE/.test(refusedKeys) && /SCAN/.test(refusedKeys), `a refused page keeps only the keys that may help (${refusedKeys.replace(/\s+/g, ' ')})`);
  await tool('[ TIME ]').click();
  await page.locator('[data-seeing-dial]').focus();
  await page.locator('[data-seeing-dial]').evaluate((input) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '2004');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('[data-seeing-dial]').evaluate((input) => input.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
  await page.waitForFunction(() => document.querySelector('[data-seeing-address]').value.startsWith('https://web.archive.org/web/2004'));
  ok((await box(page).inputValue()) === 'https://web.archive.org/web/20040701000000if_/https://example.com/', 'the TIME DIAL turns to a year, and a refusal offers an old copy');
  await tool('[ GOOD ]').click();
  await key(page, 'New tab').click();
  ok((await page.locator('[data-seeing-good] li').count()) === 1, 'a GOOD page is on the list in a new tab');
  await tool('[ SCAN ]').click();
  await page.waitForFunction(() => document.querySelector('[data-seeing-address]').value === 'https://wiby.me/surprise/');
  ok(true, 'SCAN asks for a random page');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll');
  // SONIFY (Phase 6): the page's structure in BEATBOX.
  await go(page, 'see:test');
  await say(page, 'DOCUMENT RECONSTRUCTED');
  await key(page, '[ SONIFY ]').click();
  await page.waitForURL("**/beatbox*", { timeout: 60000 });
  ok(page.url().includes("/beatbox"), 'SONIFY opens the page in BEATBOX');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: join(OUT, 'sonify.png') });

  await context.close();
}

/**
 * The EXTENSION window (Luke, 2026-11-23), with a pretend extension answering the page and a real folder to write to: the browser's own private
 * one (OPFS), whose handles are the same kind a picked folder's are. (The extension itself reading a rewritten folder: drive-see-extension.cjs.)
 */
/**
 * OWN EYE first, the sign-in offered on YouTube, and ADD THIS SITE (Luke, 2026-11-23), with a pretend extension that keeps a pretend list. The
 * browser's own "allow" box is the extension's and can't be pressed by a script: drive-see-extension.cjs proves the rest of the extension's side.
 */
async function ownEyeFirst(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN });
    await context.addInitScript(() => {
      if (window.top !== window) return;
      const kept = () => JSON.parse(sessionStorage.getItem('pretend') ?? '{"version":null,"sites":[]}');
      window.chrome = window.chrome ?? {};
      window.chrome.runtime = {
        // BROWSER holds itself open to the extension while OWN EYE shows pages here.
        connect: () => {
          window.heldOpen = (window.heldOpen ?? 0) + 1;
          // `dropHold` stands for the extension's worker restarting: the port closes from its side, as Chrome does then.
          return { onMessage: { addListener: (hear) => { window.hearAt = hear; } }, onDisconnect: { addListener: (hear) => { window.dropHold = () => { window.heldOpen -= 1; hear(); }; } }, postMessage: (message) => { window.lensesAsked = [...(window.lensesAsked ?? []), message.lens]; }, disconnect: () => { window.heldOpen -= 1; } };
        },
        sendMessage: (id, message, answer) => {
          const it = kept();
          window.toldIt = [...(window.toldIt ?? []), [message.see, message.address ?? message.tool ?? (message.off === true ? 'off' : null), message.in ?? null]];
          if (it.version === null) return setTimeout(() => answer(undefined), 5);
          // 0.8.2: OWN WEB's switch is the extension's (read, or switched OFF from here; never on), a page's words only while it is on, and
          // four tools done by the extension on the page OWN EYE shows.
          if (message.see === 'keep') {
            if (message.off === true) sessionStorage.setItem('pretend', JSON.stringify({ ...it, keep: false }));
            return setTimeout(() => answer({ see: 'keep', on: message.off === true ? false : it.keep === true }), 5);
          }
          if (message.see === 'words') return setTimeout(() => answer(it.keep === true && it.words ? { see: 'words', words: { ...it.words, href: message.address } } : { see: 'words', why: 'off' }), 5);
          if (message.see === 'tool') {
            window.toolsAsked = [...(window.toolsAsked ?? []), [message.tool, message.on ?? null, (message.erased ?? []).join(' ')]];
            return setTimeout(() => answer({ see: 'tool', tool: message.tool, found: (it.tools ?? {})[message.tool] ?? null }), 5);
          }
          if (message.see === 'ping') return setTimeout(() => answer({ see: 'pong', version: it.version }), 5);
          if (message.see === 'has') {
            const host = new URL(message.address).hostname.replace(/^www\./, '');
            const site = host.split('.').slice(-2).join('.');
            // `every`: ALLOW EVERY SITE was pressed (0.8.1): any page may be shown, and `named` still says whether this site is on the list itself.
            return setTimeout(() => answer({ on: it.every === true || it.sites.includes(site), site, named: it.sites.includes(site) }), 5);
          }
          if (message.see === 'settings') return setTimeout(() => answer({ see: 'settings', settings: { lens: 'standard', wear: true } }), 5);
          return setTimeout(() => answer({ ok: true }), 5);
        },
      };
    });
    const pretend = (it) => page.evaluate((what) => sessionStorage.setItem('pretend', JSON.stringify(what)), it);
    const told = () => page.evaluate(() => window.toldIt ?? []);
    const opened = async (where = 'tab') => (await told()).filter(([see, , into]) => see === 'open' && into === where).map(([, address]) => address);
    // These steps are OWN EYE's (INSIDE DEBASER), as with extension 0.8.2: the site is told 0.8.2 is the newest, so AUTOMATIC is not REAL PAGE
    // (0.9.0, the section `real`) and REAL PAGE says it needs an update.
    const version = '0.8.2';
    await context.route('**/api/extension/list', async (route) => {
      const real = await route.fetch();
      await route.fulfill({ response: real, json: { ...(await real.json()), version } });
    });
    const YT = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
    const offer = page.locator('[data-seeing-sign-in]');
    const fresh = async () => {
      await page.goto(`${BASE}/browser`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-seeing-tabs]').waitFor({ timeout: 60000 });
      await page.waitForTimeout(800);
    };

    // No extension: the extension is asked for first, on every page; YouTube is said plainly, not drawn broken, and offers it too.
    await fresh();
    ok(await page.locator('[data-seeing-get-signed-in="missing"]').waitFor({ timeout: 20000 }).then(() => true), 'without the extension, BROWSER asks for it first: signed in, as in Chrome or Edge');
    await go(page, YT);
    await page.locator('[data-seeing-shell="youtube.com"]').waitFor();
    ok(!net.asked.some((each) => /youtube/.test(String(each.host))), 'YouTube in the server\'s eye is said, and not asked of the server');
    // (YouTube itself is never asked: the pretend internet has no such site, and the line is about the address, not the answer.)
    await offer.waitFor();
    ok((await offer.getAttribute('data-seeing-sign-in')) === 'get' && /NEEDS THE EXTENSION/.test(await offer.innerText()), 'no extension: YouTube offers to log in, and the extension first');
    await offer.getByRole('button', { name: 'GET THE EXTENSION' }).click();
    await page.locator('[data-extension]').waitFor();
    ok(true, 'which opens the EXTENSION window');
    await page.locator('[data-dock-window="extension"]').getByRole('button', { name: /close/i }).first().click().catch(() => undefined);
    await offer.getByRole('button', { name: '[ NOT NOW ]' }).click();
    ok((await offer.count()) === 0, 'NOT NOW puts it away for this page');
    await go(page, 'https://www.youtube.com/watch?v=another');
    await page.getByRole('button', { name: '[ SHOW WHAT COMES ANYWAY ]' }).click();
    await page.waitForFunction(() => document.querySelector('[data-seeing-shell]') === null);
    ok(true, 'unless it is asked for anyway');
    await offer.waitFor();
    ok(true, 'and it is back on the next');
    await go(page, `${SITE}/`);
    await page.waitForTimeout(1200);
    ok((await offer.count()) === 0, 'another site offers nothing');

    // The extension, without YouTube on its list: OWN EYE first.
    await pretend({ version, sites: ['seeing-fixture.org'] });
    await fresh();
    await go(page, `${SITE}/a`);
    await page.locator('[data-seeing-own-frame]').waitFor();
    ok((await page.locator('[data-seeing-own-frame]').getAttribute('src')) === `${SITE}/a` && (await opened()).length === 0, "with the extension, a page opens in OWN EYE inside BROWSER's own tab, and no tab of the browser is opened");
    ok((await page.evaluate(() => window.heldOpen)) >= 1, 'with BROWSER held open to the extension, which lets the site be framed here');
    // New pages in your theme reach OWN EYE too (Luke, 2026-11-28: "Every new page (Recommended)"): the extension is asked for YOUR THEME
    // by itself, nothing is announced, and a game still opens STANDARD.
    await pressLens(page, { name: '[ NEW PAGES: STANDARD ]', exact: true });
    const dyed = `https://d${Date.now()}.seeing-fixture.org/a`;
    await go(page, dyed);
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, dyed);
    await page.waitForFunction(() => (window.lensesAsked ?? []).at(-1) === 'yours', null, { timeout: 5000 });
    await page.waitForTimeout(300);
    ok(!/THIS LENS|DID NOT ANSWER|A LENS NEEDS/.test(await status(page)) && (await page.locator('[data-seeing-lens-key]').first().innerText()).includes('DYE'), 'a new page in OWN EYE opens in your theme, asked of the extension by itself, with nothing announced');
    await go(page, 'https://openfront.io/');
    await page.waitForFunction(() => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === 'https://openfront.io/' || document.querySelector('[data-seeing-own]') !== null);
    await page.waitForTimeout(300);
    ok((await page.locator('[data-seeing-lens-key]').first().innerText()).includes('STANDARD'), 'and openfront.io, a game, opens STANDARD');
    await pressLens(page, { name: '[ NEW PAGES: YOUR THEME ]', exact: true });
    await go(page, `${SITE}/a`);
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE}/a`);
    await pressLens(page, { name: '[ READER ]' });
    await page.waitForTimeout(300);
    ok((await page.evaluate(() => window.lensesAsked ?? [])).includes('reader'), "a lens pressed is asked of the extension, to wear on the page framed here: it stays the site's own, signed in");
    await pressLens(page, { name: '[ GLASS ]' });
    await page.waitForTimeout(300);
    ok(/THE HOUSE'S ONLY/.test(await page.locator('[data-seeing-status]').innerText()), 'and one only the house has says so');
    ok((await page.evaluate(() => window.lensesAsked ?? [])).at(-1) === 'standard', 'and the framed page goes back to plain, not left in the lens before (the review, 2026-11-27)');
    // WATCHERS is the extension's on a page OWN EYE shows (0.8.2): until the extension says the page is there, the panel says it is waiting.
    await pressLens(page, { name: '[ WATCHERS ]' });
    await page.waitForTimeout(300);
    ok(/WAITING FOR THE EXTENSION TO SAY THIS PAGE IS THERE/.test(await page.locator('[data-seeing-own-watchers]').innerText()) && (await page.evaluate(() => (window.toolsAsked ?? []).length)) === 0, 'WATCHERS on a page the extension has said nothing of waits, says why, and asks nothing');
    await pressLens(page, { name: '[ READER ]' });
    await page.waitForTimeout(300);
    // The extension's worker restarts: BROWSER holds itself open again, and asks again for the lens that was on.
    const heldBefore = await page.evaluate(() => window.heldOpen);
    const askedBefore = await page.evaluate(() => (window.lensesAsked ?? []).length);
    await page.evaluate(() => window.dropHold());
    await page.waitForFunction((before) => window.heldOpen === before, heldBefore, { timeout: 5000 });
    await page.evaluate(() => window.hearAt({ see: 'ready' }));
    await page.waitForTimeout(300);
    ok(await page.evaluate((before) => (window.lensesAsked ?? []).length === before + 1 && window.lensesAsked.at(-1) === 'reader', askedBefore),'when the extension drops the hold, BROWSER holds again and asks for the lens again (the review, 2026-11-27)');
    await pressLens(page, { name: '[ STANDARD ]' });
    // A link followed inside the framed page: the extension says where it got to, and the address box follows, without reloading the frame.
    await page.evaluate((site) => window.hearAt({ see: 'at', href: `${site}/b`, title: 'B' }), SITE);
    await page.waitForTimeout(300);
    ok((await page.locator('[data-seeing-address]').inputValue()) === `${SITE}/b` && (await page.locator('[data-seeing-own-frame]').getAttribute('src')) === `${SITE}/a`, 'a link followed inside the framed page: the address box follows it, and the frame is not reloaded');
    await page.evaluate(() => window.hearAt({ see: 'at', href: 'javascript:alert(1)', title: 'X' }));
    await page.waitForTimeout(300);
    ok((await page.locator('[data-seeing-address]').inputValue()) === `${SITE}/b`, 'and what is not a web address is never put there');
    // HISTORY holds OWN EYE's pages too (Luke, 2026-11-27: "use it like they would chrome or edge"): address and title, in this browser, marked as its own.
    const ownRows = await page.evaluate(() => Object.keys(localStorage).filter((each) => each.startsWith('debaser-seeing-history-v1:')).flatMap((each) => JSON.parse(localStorage.getItem(each) ?? '[]')).filter((row) => row.own === true && row.told === true).map((row) => `${row.address} ${row.title} ${row.from}`));
    ok(ownRows.includes(`${SITE}/b B ${SITE}/a`), `a page OWN EYE shows goes into HISTORY once the extension says it is there, in this browser, marked as OWN EYE's, with the page it was come to from (${ownRows.join(' | ')})`);
    await key(page, '[ HISTORY ]').click();
    // (Luke, 2026-11-28: "On the account too") marked as one the account is told of, and HISTORY's line says the account keeps them.
    ok((await page.locator('[data-seeing-history-own="account"]').count()) >= 1 && (await page.locator('[data-seeing-history-own="here"]').count()) === 0 && /B\s*OWN EYE(?! ·)/.test(await page.locator('[data-seeing-history]').innerText()) && /KEPT ON YOUR ACCOUNT, SO IT FOLLOWS YOU TO ANOTHER DEVICE: THE PAGES OWN EYE SHOWED TOO/.test(await page.locator('[data-seeing-history]').innerText()), 'and HISTORY says of it that OWN EYE showed it, and that the account keeps such pages too');
    await page.locator('[data-seeing-history]').getByRole('button', { name: 'Close history' }).click();
    ok((await page.locator('[data-seeing-own-frame]').getAttribute('sandbox')) === 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads', "in a frame that can't move BROWSER's page");
    ok((await page.locator('[data-seeing-get-signed-in]').count()) === 0, 'and nothing is asked for first');
    ok(!net.asked.some((each) => each.path === '/a'), 'and the server asks nothing for it');
    ok(/OWN EYE: YOUR OWN BROWSER/.test(await page.locator('[data-seeing-status]').innerText()), 'which the status line says');
    ok((await page.locator('[data-seeing-add-site]').getAttribute('data-seeing-add-site')) === 'on' && /ON THE LIST: seeing-fixture\.org/.test(await page.locator('[data-seeing-add-site]').innerText()), 'ADD THIS SITE says the site in front is on the list');
    // Part 3 (known-tab.ts): a page that belongs in a tab opens as one big key and the reason, never a broken page, and nothing is pressed for him.
    const tabKey = page.locator('[data-seeing-own="tab"]');
    const tabsBefore = (await opened()).length;
    await go(page, 'https://discord.com/channels/@me');
    await tabKey.waitFor({ timeout: 8000 });
    ok((await tabKey.getAttribute('data-seeing-own-why')) === 'known' && (await page.locator('[data-seeing-own-frame]').count()) === 0 && /DISCORD SHOWS ONLY ITS SIGN-IN INSIDE ANOTHER SITE/.test(await tabKey.innerText()) && (await opened()).length === tabsBefore, "Discord (round 1) opens as the IN A TAB key with the reason: no frame, and no tab opened by itself");
    ok((await tabKey.locator('[data-seeing-own-tab]').innerText()).trim() === 'OPEN discord.com IN A TAB ↗' && (await tabKey.getByRole('button', { name: '[ FROM THE HOUSE ]' }).count()) === 1, 'the key names the site, and the house is offered beside it');
    await tabKey.locator('[data-seeing-own-tab]').click();
    await page.waitForTimeout(300);
    ok((await opened()).at(-1) === 'https://discord.com/channels/@me' && (await opened()).length === tabsBefore + 1, 'pressed, it opens that page in a tab of his browser, once');
    await go(page, 'https://accounts.google.com/signin');
    await page.waitForFunction(() => document.querySelector('[data-seeing-own="tab"]')?.getAttribute('data-seeing-own-why') === 'sign-in', null, { timeout: 8000 });
    ok(/A SIGN-IN, BANK OR PAYMENT PAGE IS NEVER SHOWN INSIDE ANYTHING/.test(await tabKey.innerText()) && (await tabKey.getByRole('button', { name: '[ FROM THE HOUSE ]' }).count()) === 0 && (await page.locator('[data-seeing-own-frame]').count()) === 0, 'a sign-in page: the tab key alone, never framed, never the house');
    // A page that stops at a site's are-you-a-person check: the extension says its title, and the frame turns into the same key.
    const stoppedPage = `${SITE}/b`;
    await go(page, stoppedPage);
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, stoppedPage);
    await page.evaluate((href) => window.hearAt({ see: 'at', href, title: 'Prove your humanity' }), stoppedPage);
    await page.waitForFunction(() => document.querySelector('[data-seeing-own="tab"]')?.getAttribute('data-seeing-own-why') === 'check', null, { timeout: 5000 });
    ok(/BROWSER NEVER ANSWERS THOSE/.test(await tabKey.innerText()) && (await page.locator('[data-seeing-own-frame]').count()) === 0 && (await opened()).length === tabsBefore + 1, "a robot check in the frame (Reddit's words) turns into the tab key and says BROWSER never answers it; nothing is opened by itself");
    await go(page, `${SITE}/a`);
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE}/a`, { timeout: 8000 }).catch(() => undefined);
    ok((await page.locator('[data-seeing-own-frame]').getAttribute('src').catch(() => null)) === `${SITE}/a` && (await tabKey.count()) === 0, 'and the next address in that tab is shown here again: the check is held for the page it stopped, not the tab');
    await page.getByRole('button', { name: '[ FROM THE HOUSE ]' }).click();
    await say(page, 'SERVER EYE');
    ok(net.asked.some((each) => each.path === '/a'), 'FROM THE HOUSE is the server, once');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-seeing-own-frame]').waitFor({ timeout: 60000 });
    ok((await opened()).length === 0, 'a page open when BROWSER loads is shown here again, and opens nothing elsewhere');
    await go(page, YT);
    await page.locator('[data-seeing-own-frame]').waitFor();
    ok((await page.locator('[data-seeing-own-frame]').getAttribute('src')) === 'https://www.youtube.com/embed/aqz-KE-bpKQ?autoplay=1', "a YouTube video is YouTube's own player inside BROWSER's tab, added or not: the watch page stops itself in a frame (the white page)");
    ok((await offer.count()) === 0, 'and the sign-in line is not shown: OWN EYE is signed in already where it can be');
    ok(await page.evaluate((video) => Object.keys(localStorage).filter((each) => each.startsWith('debaser-seeing-history-v1:')).flatMap((each) => JSON.parse(localStorage.getItem(each) ?? '[]')).some((row) => row.own === true && row.address === video), YT), "a video in YouTube's own player is in HISTORY as soon as it is asked for (the player says nothing unless its site was added)");
    await page.evaluate(() => window.hearAt({ see: 'at', href: 'https://www.youtube.com/embed/zzzzzzzzzzz?autoplay=1', title: 'Next' }));
    await page.waitForTimeout(300);
    ok((await page.locator('[data-seeing-address]').inputValue()) === 'https://www.youtube.com/watch?v=zzzzzzzzzzz', "the next video in YouTube's player reads in the address box as its watch page");
    // The morning's gap G1 (Luke, 2026-11-27: "shorts will play but clicking a video will return a white page"): a video clicked inside the
    // frame moves it to YouTube's watch page, white in a frame. Told of it by the extension, BROWSER puts YouTube's own player there.
    await page.evaluate(() => window.hearAt({ see: 'at', href: 'https://www.youtube.com/watch?v=yyyyyyyyyyy&t=3', title: 'Clicked' }));
    await page.waitForFunction(() => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === 'https://www.youtube.com/embed/yyyyyyyyyyy?autoplay=1', null, { timeout: 8000 }).catch(() => undefined);
    ok((await page.locator('[data-seeing-own-frame]').getAttribute('src')) === 'https://www.youtube.com/embed/yyyyyyyyyyy?autoplay=1' && (await page.locator('[data-seeing-address]').inputValue()) === 'https://www.youtube.com/watch?v=yyyyyyyyyyy' && (await opened()).length === 0, "a video clicked inside the frame, which moves it to YouTube's white watch page, is put in YouTube's own player here, as the tab's next stop");
    await go(page, 'https://www.youtube.com/');
    await page.locator('[data-seeing-own="add"]').waitFor();
    ok(/SHOW YOUTUBE\.COM HERE/.test(await page.locator('[data-seeing-own]').innerText()), "YouTube's own pages, not added: BROWSER offers to add it, to show it here");
    await page.evaluate(() => sessionStorage.setItem('pretend', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('pretend')), sites: ['seeing-fixture.org', 'youtube.com'] })));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.locator('[data-seeing-own-frame]').waitFor();
    ok((await page.locator('[data-seeing-own-frame]').getAttribute('src')) === 'https://www.youtube.com/', 'added, it is shown here');
    await page.evaluate(() => sessionStorage.setItem('pretend', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('pretend')), sites: ['seeing-fixture.org'] })));
    await go(page, YT);
    await page.locator('[data-seeing-own-frame]').waitFor();
    ok(/\[ ADD youtube\.com \]/.test(await page.locator('[data-seeing-add-site]').innerText()), 'ADD youtube.com, in words');
    // A lens on YouTube's player while its site is not added: the extension can't put it on, and BROWSER says so (never a silent nothing).
    await pressLens(page, { name: '[ READER ]' });
    await page.waitForTimeout(300);
    ok(/A LENS NEEDS YOUTUBE\.COM ADDED FIRST/.test(await page.locator('[data-seeing-status]').innerText()), "a lens pressed on a page whose site is not added says why it can't be put on, and what to press");
    await pressLens(page, { name: '[ STANDARD ]' });
    await inWay(page, page.locator('[data-seeing-add-site]')).click();
    await page.waitForTimeout(300);
    ok((await opened('machine')).at(-1) === YT, "which opens the machine's own page, where a site is added");
    await pickWay(page, 'house');
    await offer.waitFor();
    ok((await offer.getAttribute('data-seeing-sign-in')) === 'add', "FROM THE HOUSE picked for YouTube, not on the list: LOG IN TO YOUTUBE");
    const before = (await opened()).length;
    await offer.getByRole('button', { name: 'LOG IN TO YOUTUBE IN A TAB ↗', exact: true }).click();
    await page.waitForTimeout(300);
    ok((await opened()).length === before + 1 && (await opened()).at(-1) === YT, 'one press, on a key named for a tab: YouTube in an ordinary tab of your own browser, signed in');
    await offer.getByRole('button', { name: "[ DON'T ASK AGAIN ]" }).click();
    ok((await offer.count()) === 0, "DON'T ASK AGAIN");
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-seeing-tabs]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    ok((await offer.count()) === 0, 'and not after a reload either');
    await pickWay(page, 'auto');
    await page.evaluate(() => localStorage.removeItem(Object.keys(localStorage).find((each) => each.startsWith('debaser-seeing-not-again-v1:'))));
    await pretend({ version, sites: ['seeing-fixture.org', 'youtube.com'] });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-seeing-own-frame]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1200);
    ok((await offer.count()) === 0 && /ON THE LIST: youtube\.com/.test(await page.locator('[data-seeing-add-site]').innerText()), 'on the list: nothing is offered');
    await page.screenshot({ path: join(OUT, 'own-eye-first.png') });

    // A way picked for a site, and remembered.
    // (The server asks for the page and is told there is no such site: the pretend internet has no YouTube. Either way it is asked here.)
    const here = () => page.waitForFunction(() => /REFUSED|RECONSTRUCTED|NOT ASKED OF THE SERVER/.test(document.querySelector('[data-seeing-status]')?.textContent ?? '') && document.querySelector('[data-seeing-own]') === null, null, { timeout: 30000 });
    await pickWay(page, 'house');
    await here();
    ok(true, 'FROM THE HOUSE picked for YouTube asks for it here');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await here();
    const kept = await wayOf(page);
    ok(kept.picked === 'house' && kept.showing === 'house' && kept.why === 'picked' && kept.pressed === 'house', `and is remembered for the site across a reload (${JSON.stringify(kept)})`);
    ok((await told()).every(([see, address]) => see !== 'has' || address === null || /^https:\/\/(www\.youtube\.com|[a-z0-9]+\.seeing-fixture\.org)\//.test(address)), 'the extension is asked about the page in front, and nothing else');

    // Every key named OWN EYE, with the server's eye the choice (Luke, 2026-11-27: "it seems own eye still opens a new tab in edge when i
    // click it"): the page is shown here, in BROWSER's own tab, and a tab of the browser is opened only by a key whose name says tab.
    const frame = page.locator('[data-seeing-own-frame]');
    const framed = async () => ((await frame.waitFor({ timeout: 5000 }).then(() => true, () => false)) ? frame.getAttribute('src') : null);
    const tabs = async () => (await opened()).length;
    // (Engines and sites of the real internet are never asked by this drive: the frame's address is what is read.)
    await context.route(/^https:\/\/(www\.)?(google|x|instagram)\.com\//, (route) => route.abort());
    // WAY (Luke, 2026-11-28: "hook all three states into one as the main lense", "always automatically using the best option with it still
    // being selectable in every case"; decision 79): the eye switch is gone, its choice is the WAY part of LENS ▾, AUTOMATIC unless picked.
    ok((await page.locator('[data-seeing-eye]').count()) === 0 && (await page.getByText('THIS PAGE THROUGH:').count()) === 0, 'the old eye switch is gone from the tool row');
    await go(page, `${SITE}/a`);
    let before2 = await tabs();
    ok((await framed()) === `${SITE}/a` && (await tabs()) === before2, 'AUTOMATIC, with the extension in: the page from your own browser, here, and no tab opened');
    let way = await wayOf(page);
    ok(way.keys === 'auto real inside tab house' && way.picked === 'auto' && way.pressed === 'auto' && way.showing === 'inside' && way.why === 'best' && /NOW: INSIDE DEBASER \(AUTOMATIC: THE BEST WAY THIS BROWSER HAS\)/.test(way.line), `the WAY part of LENS ▾ names AUTOMATIC and the four ways, and says the page is INSIDE DEBASER, the best this browser has (${JSON.stringify(way)})`);
    await pickWay(page, 'real');
    way = await wayOf(page);
    ok(way.picked === 'real' && way.showing === 'inside' && way.why === 'needs-update' && /NEEDS THE DEBASER EXTENSION 0\.9\.0/.test(way.line) && (await framed()) === `${SITE}/a`, `REAL PAGE picked with an older extension: shown inside DEBASER, and the list says it needs 0.9.0 (${JSON.stringify(way)})`);
    await pickWay(page, 'house');
    await say(page, 'SERVER EYE');
    way = await wayOf(page);
    ok((await page.locator('[data-seeing-own]').count()) === 0 && way.picked === 'house' && way.showing === 'house' && way.why === 'picked', `FROM THE HOUSE picked: the server shows it, and the list says so (${JSON.stringify(way)})`);
    await pickWay(page, 'tab');
    await page.locator('[data-seeing-way-tab]').waitFor({ timeout: 5000 });
    ok((await page.locator('[data-seeing-way-tab]').getAttribute('data-seeing-way-tab')) === 'picked' && /YOU PICKED PLAIN TAB FOR/.test(await page.locator('[data-seeing-way-tab-line]').innerText()) && (await tabs()) === before2 && /PLAIN TAB/.test(await page.locator('[data-seeing-status]').innerText()), 'PLAIN TAB picked: one big key and why, said on the status line too, and no tab opened by itself');
    await page.locator('[data-seeing-way-tab-open]').click();
    await page.waitForTimeout(300);
    ok((await tabs()) === before2 + 1 && (await opened()).at(-1) === `${SITE}/a`, 'its key, named for a tab, opens the tab');
    await page.locator('[data-seeing-way-tab-house]').click();
    await say(page, 'SERVER EYE');
    ok((await page.locator('[data-seeing-way-tab]').count()) === 0, "the panel's FROM THE HOUSE shows this page from the house");
    await pickWay(page, 'inside');
    ok((await framed()) === `${SITE}/a` && /OWN EYE: YOUR OWN BROWSER/.test(await page.locator('[data-seeing-status]').innerText()), 'INSIDE DEBASER picked: your own browser, here');
    ok(/THE LENSES, MEDIA, WATCHERS, SEARCH THIS AND ERASE REACH IT THROUGH THE EXTENSION/.test(await page.locator('[data-seeing-own-tools]').innerText()) &&/\[ FROM THE HOUSE \] SHOWS THIS PAGE THAT WAY/.test(await page.locator('[data-seeing-own-tools]').innerText()), "a page OWN EYE shows says which tools need the house's copy, and the key that shows it that way");
    await page.getByRole('button', { name: '[ FROM THE HOUSE ]' }).click();
    await say(page, 'SERVER EYE');
    way = await wayOf(page);
    ok((await page.locator('[data-seeing-own]').count()) === 0 && (await page.locator('[data-seeing-own-tools]').count()) === 0 && way.picked === 'inside' && way.showing === 'house', `FROM THE HOUSE in the frame is the server for this page only: the pick for the site is as it was (${JSON.stringify(way)})`);
    await pickWay(page, 'auto');
    ok((await framed()) === `${SITE}/a` && (await wayOf(page)).picked === 'auto', 'AUTOMATIC again forgets the pick: the page is back in your own browser');
    await pickWay(page, 'house');
    await say(page, 'SERVER EYE');
    ok((await page.locator('[data-seeing-own]').count()) === 0, 'FROM THE HOUSE for this site again, for the steps below');
    // A page the house refuses (an unusual port): its own OWN EYE key.
    await go(page, `${SITE}:8444/a`);
    await page.locator('[data-seeing-refused]').waitFor();
    before2 = await tabs();
    await page.locator('[data-seeing-refused]').getByRole('button', { name: '[ SHOW IT WITH OWN EYE: YOUR BROWSER ]', exact: true }).click();
    ok((await framed()) === `${SITE}:8444/a` && (await tabs()) === before2, "a refused page's OWN EYE key shows it here too, and opens no tab");
    // It stays blank (nothing answers there): said, and the tab key becomes the one to press.
    await page.locator('[data-seeing-own="silent"]').waitFor({ timeout: 20000 });
    ok(/IT DIDN'T SHOW HERE/.test(await page.locator('[data-seeing-own]').innerText()) && /SIGN-IN PAGE/.test(await page.locator('[data-seeing-own]').innerText()), 'a page that stays blank in the frame says why: the site refuses to be inside another, or it is a sign-in page');
    await page.locator('[data-seeing-own]').getByRole('button', { name: 'OPEN IT IN A TAB ↗', exact: true }).click();
    await page.waitForTimeout(300);
    ok((await tabs()) === before2 + 1 && (await opened()).at(-1) === `${SITE}:8444/a`, 'and its key, named for a tab, opens the tab');
    // A site the house can't show (X): OWN EYE here; a tab under its own name.
    await go(page, 'https://x.com/');
    // (With the extension in, AUTOMATIC shows X inside DEBASER; the house's own answer for it is had by picking FROM THE HOUSE.)
    await page.locator('[data-seeing-own="add"]').waitFor({ timeout: 8000 });
    ok(true, 'X, AUTOMATIC: inside DEBASER, offering to add it');
    await pickWay(page, 'house');
    await page.locator('[data-seeing-shell="x.com"]').waitFor();
    before2 = await tabs();
    await page.locator('[data-seeing-shell]').getByRole('button', { name: /OWN EYE/ }).click();
    await page.locator('[data-seeing-own="add"]').waitFor({ timeout: 5000 }).catch(() => undefined);
    ok((await page.locator('[data-seeing-own="add"]').count()) === 1 && (await tabs()) === before2 && /SHOW X\.COM HERE/.test(await page.locator('[data-seeing-own]').innerText()), "a site the house can't show: its OWN EYE key shows it here (not on the list: BROWSER offers to add it), and opens no tab");
    await go(page, 'https://www.instagram.com/');
    await page.locator('[data-seeing-own="add"]').waitFor({ timeout: 8000 });
    await pickWay(page, 'house');
    await page.locator('[data-seeing-shell="instagram.com"]').waitFor();
    await page.locator('[data-seeing-shell]').getByRole('button', { name: '[ IN A TAB ↗ ]', exact: true }).click();
    await page.waitForTimeout(300);
    ok((await tabs()) === before2 + 1 && (await opened()).at(-1) === 'https://www.instagram.com/', 'and the key beside it, named for a tab, opens the tab');
    // Words to an engine that turns the house away (Google): here, in OWN EYE.
    before2 = await tabs();
    const windows = context.pages().length;
    await go(page, 'g fog');
    await page.locator('[data-seeing-own="add"]').waitFor({ timeout: 5000 }).catch(() => undefined);
    ok((await page.locator('[data-seeing-own="add"]').count()) === 1 && (await box(page).inputValue()) === 'https://www.google.com/search?q=fog' && (await tabs()) === before2 && context.pages().length === windows, 'words to an engine that turns the house away are asked here, in OWN EYE: no tab of the browser, no window');
    // ALLOW EVERY SITE (Luke, 2026-11-27: "One optional key (Recommended)"): offered beside ADD, with what adding by name costs said under it.
    const addPanel = page.locator('[data-seeing-own="add"]');
    ok(/A SITE ADDED BY NAME IS SHOWN EVEN WHEN THAT MEANS SWITCHING OFF ITS OWN SCRIPT-SAFETY RULES/.test(await addPanel.locator('[data-seeing-own-cost]').innerText()) && /switching off its own script-safety rules/.test((await addPanel.locator('[data-seeing-own-add]').getAttribute('title')) ?? ''), 'where ADD is offered, it says what adding a site by name costs');
    await addPanel.getByRole('button', { name: '[ ALLOW EVERY SITE ↗ ]', exact: true }).click();
    await page.waitForTimeout(300);
    ok((await told()).some(([see]) => see === 'sites') && (await tabs()) === before2, "[ ALLOW EVERY SITE ↗ ] opens the extension's own SITES page, where the press is made: BROWSER's page only asks for it");
    // Pressed there: any page is shown with no ADD step, and the tool row's key says why.
    await pretend({ version, sites: ['seeing-fixture.org', 'youtube.com'], every: true });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.locator('[data-seeing-own-frame]').waitFor({ timeout: 10000 });
    ok((await framed()) === 'https://www.google.com/search?q=fog' && (await page.locator('[data-seeing-add-site]').getAttribute('data-seeing-add-site')) === 'every' && (await page.locator('[data-seeing-add-site]').innerText()) === '[ ✓ EVERY SITE IS ALLOWED ]', 'with every site allowed, a site that was never added is shown here, and the key in the tool row says every site is allowed');
    // It stays blank (a page that only shows with its script-safety rules off is left whole): said in those words, with ADD BY NAME beside it.
    await page.locator('[data-seeing-own="silent"]').waitFor({ timeout: 30000 });
    const blank = await page.locator('[data-seeing-own]').innerText();
    ok(/GOOGLE\.COM ONLY SHOWS INSIDE BROWSER WITH ITS OWN SCRIPT-SAFETY RULES SWITCHED OFF, WHICH \[ ALLOW EVERY SITE \] NEVER DOES/.test(blank) && /ADDED BY NAME, IT IS SHOWN HERE WITH THOSE RULES OFF/.test(blank), 'a page that stays blank under EVERY SITE says why, and what adding its site by name would do');
    await page.locator('[data-seeing-own]').getByRole('button', { name: 'ADD google.com BY NAME ↗', exact: true }).click();
    await page.waitForTimeout(300);
    ok((await opened('machine')).at(-1) === 'https://www.google.com/search?q=fog', "and its ADD key opens the machine's page on that site, where it is added by name");
    await pretend({ version, sites: ['seeing-fixture.org', 'youtube.com', 'google.com'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForFunction(() => document.querySelector('[data-seeing-add-site]')?.getAttribute('data-seeing-add-site') === 'on', null, { timeout: 5000 }).catch(() => undefined);
    ok((await framed()) === 'https://www.google.com/search?q=fog' && (await tabs()) === before2 && /ON THE LIST: google\.com/.test(await page.locator('[data-seeing-add-site]').innerText()) && (await page.locator('[data-seeing-own]').getByRole('button', { name: 'ADD google.com BY NAME ↗', exact: true }).count()) === 0, 'and with the engine on the list by name, its results are shown here and no ADD is offered');
    // The extension's few lines in a framed page ask whether theirs is the frame BROWSER made for OWN EYE (the coordinator, 2026-11-28):
    // BROWSER says yes to its own frame, and to no other frame in its page (the floating player, a video in a post).
    const heard = [];
    await context.route(/^https:\/\/www\.google\.com\/(asks|heard)/, (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/heard') heard.push(url.search);
      return route.fulfill({ status: 200, contentType: 'text/html', body: "<script>addEventListener('message', (event) => event.data && event.data.see === 'own-eye' && fetch('/heard?yes=' + location.search.slice(5))); parent.postMessage({ see: 'own-eye?' }, '*'); setTimeout(() => fetch('/heard?asked=' + location.search.slice(5)), 900);</script>" });
    });
    // The frame BROWSER made is sent to a pretend page that asks (as a link followed inside it would); a second frame is put beside it.
    await page.evaluate(() => {
      document.querySelector('[data-seeing-own-frame]').src = 'https://www.google.com/asks?who=own';
      const embed = document.createElement('iframe');
      embed.src = 'https://www.google.com/asks?who=embed';
      document.body.append(embed);
    });
    for (let waited = 0; waited < 8000 && !(heard.includes('?asked=own') && heard.includes('?asked=embed')); waited += 250) await page.waitForTimeout(250);
    ok(heard.includes('?asked=own') && heard.includes('?asked=embed') && heard.includes('?yes=own') && !heard.includes('?yes=embed'), `BROWSER says yes to the frame it made for OWN EYE when the page in it asks, and nothing to another frame in its page that asks the same (${heard.join(' ')})`);

    // ---- 0.8.2: OWN WEB keeps the pages OWN EYE shows (Luke, 2026-11-27: "Keep every page"), the switch being the extension's, off until
    // pressed there; and MEDIA, WATCHERS, SEARCH THIS and ERASE on such a page (Luke, 2026-11-28), each done by the extension. ----
    const SEEN = `${SITE}/a`;
    const tools = { media: [{ address: 'https://www.youtube.com/watch?v=abcdefghijk', title: 'a film' }], watchers: [{ host: 'tracker.example', count: 3 }], selection: '' };
    const words = { title: 'A page kept', description: 'From my own browser', language: 'en', paragraphs: [{ heading: true, words: 'Dear reader' }, { heading: false, words: 'words from my own browser' }] };
    await pretend({ version, sites: ['seeing-fixture.org'], keep: false, tools });
    await fresh();
    await go(page, SEEN);
    await page.waitForTimeout(1500);
    if ((await frame.count()) === 0) await pickWay(page, 'auto');
    await frame.waitFor({ timeout: 20000 });
    const sayAt = () => page.evaluate((at) => window.hearAt({ see: 'at', href: at, title: 'A page' }), SEEN);
    const toldOf = async (what) => (await told()).filter(([see]) => see === what);
    const toolsAsked = () => page.evaluate(() => window.toolsAsked ?? []);
    await sayAt();
    const keepKey = page.locator('[data-seeing-own-keep]');
    await keepKey.waitFor({ timeout: 8000 });
    await page.waitForTimeout(3200);
    ok((await keepKey.innerText()) === '[ OWN WEB: OFF ↗ ]' && (await page.locator('[data-seeing-own-keeping]').count()) === 0 && (await toldOf('words')).length === 0, "OWN WEB is off for a page OWN EYE shows until it is switched on in the extension: the line says so, and the page's words are never asked for");
    const sitesAsked = (await toldOf('sites')).length;
    await keepKey.click();
    await page.waitForTimeout(300);
    ok((await toldOf('sites')).length === sitesAsked + 1 && (await toldOf('keep')).every(([, how]) => how === null), "its key opens the extension's own SITES page, where the two presses are made: BROWSER's page can only ask for that page");
    const ownWebKey = page.getByRole('button', { name: /^\[ OWN WEB \d+ \]$/ });
    const ownWebCount = async () => ((await ownWebKey.count()) === 0 ? 0 : Number(/\d+/.exec(await ownWebKey.innerText())[0]));
    const keptBefore = await ownWebCount();
    // Switched on there (the pretend extension now says so); BROWSER asks again on coming back.
    await pretend({ version, sites: ['seeing-fixture.org'], keep: true, words, tools });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    for (let waited = 0; waited < 9000 && (await ownWebCount()) !== keptBefore + 1; waited += 300) await page.waitForTimeout(300);
    ok((await ownWebCount()) === keptBefore + 1 && (await toldOf('words')).at(-1)?.[1] === SEEN && /KEEPING THIS PAGE'S WORDS IN YOUR OWN WEB/.test(await page.locator('[data-seeing-own-keeping="on"]').innerText()), "switched on, the words of the page OWN EYE shows are asked of the extension and kept in OWN WEB, and the line above the page says it is keeping them");
    await sayAt();
    await page.waitForTimeout(3400);
    ok((await ownWebCount()) === keptBefore + 1, 'once a day for an address: the same page told again is not kept twice');
    await ownWebKey.click();
    const ownWeb = page.locator('[data-seeing-own-web]');
    await ownWeb.waitFor();
    ok(/A page kept/.test(await ownWeb.innerText()) && / · OWN EYE/.test(await ownWeb.innerText()) && /ITS WORDS ONLY, NEVER WHAT YOU TYPE/.test(await page.locator('[data-seeing-own-web-says]').innerText()) && /A PAGE IN A TAB OF YOUR BROWSER IS NEVER KEPT/.test(await page.locator('[data-seeing-own-web-says]').innerText()), "OWN WEB lists it, marked OWN EYE, and says what is kept of such a page and that a tab's pages never are");
    await ownWebKey.click();
    await page.locator('[data-seeing-own-stop]').click();
    await keepKey.waitFor({ timeout: 5000 });
    ok((await toldOf('keep')).some(([, how]) => how === 'off') && (await page.locator('[data-seeing-own-keeping]').count()) === 0, '[ STOP KEEPING ] switches it off in the extension at once, and the line says OFF again');

    // The four tools.
    ok(/THE LENSES, MEDIA, WATCHERS, SEARCH THIS AND ERASE REACH IT THROUGH THE EXTENSION/.test(await page.locator('[data-seeing-own-tools]').innerText()), 'the line under the tools names the four that now reach a page OWN EYE shows');
    const mediaKey = page.locator('[data-seeing-media-key]');
    await mediaKey.click();
    await page.locator('[data-seeing-tray]').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-seeing-media-key]')?.getAttribute('data-seeing-media-key') === '1', null, { timeout: 5000 }).catch(() => undefined);
    ok((await mediaKey.innerText()).includes('[ MEDIA (1) ]') && /a film/.test(await page.locator('[data-seeing-tray]').innerText()) && (await toolsAsked()).some(([tool]) => tool === 'media'), "MEDIA on a page OWN EYE shows: the tray lists what the extension found on it, asked when the tray is opened");
    await mediaKey.click();
    await pressLens(page, { name: '[ WATCHERS ]' });
    await page.locator('[data-seeing-own-watchers="1"]').waitFor({ timeout: 5000 });
    ok(/tracker\.example/.test(await page.locator('[data-seeing-own-watchers]').innerText()) && !/THE HOUSE'S ONLY/.test(await page.locator('[data-seeing-status]').innerText()), "WATCHERS lists beside the page the outside hosts it spoke to, as the extension counted them");
    await pressLens(page, { name: '[ STANDARD ]' });
    const eraseKey = key(page, '[ ERASE ]');
    ok(!(await eraseKey.isDisabled()), 'ERASE is not greyed on a page OWN EYE shows');
    await eraseKey.click();
    await page.waitForTimeout(400);
    ok(JSON.stringify((await toolsAsked()).at(-1)) === JSON.stringify(['erase', true, '']), 'ERASE on: the extension is asked to point and take presses on that page');
    await page.evaluate((at) => window.hearAt({ see: 'erased', href: at, selector: '#ad' }), SEEN);
    await inWay(page, page.locator('[data-seeing-tools]').getByRole('button', { name: '[ BRING BACK 1 ]', exact: true, includeHidden: true })).waitFor({ timeout: 5000 });
    await page.waitForTimeout(300);
    ok(JSON.stringify((await toolsAsked()).at(-1)) === JSON.stringify(['erase', true, '#ad']), "a part pressed there is kept on BROWSER's own list for that site, and sent back to be hidden");
    await inWay(page, page.locator('[data-seeing-tools]').getByRole('button', { name: '[ BRING BACK 1 ]', exact: true, includeHidden: true })).click();
    await page.waitForTimeout(400);
    ok(JSON.stringify((await toolsAsked()).at(-1)) === JSON.stringify(['erase', true, '']), 'BRING BACK empties the list, and the page is told');
    await eraseKey.click();
    await page.waitForTimeout(400);
    ok(JSON.stringify((await toolsAsked()).at(-1)) === JSON.stringify(['erase', false, '']), 'and ERASE off stops the pointing');
    const searchKey = inWay(page, page.locator('[data-seeing-own-search]'));
    await searchKey.click();
    await page.waitForTimeout(400);
    ok(/SELECT WORDS ON THE PAGE FIRST/.test(await page.locator('[data-seeing-status]').innerText()), 'SEARCH THIS with nothing selected says to select words first');
    await pretend({ version, sites: ['seeing-fixture.org'], keep: false, tools: { ...tools, selection: 'fog and rain' } });
    await searchKey.click();
    await page.waitForFunction(() => /fog/.test(document.querySelector('[data-seeing-address]')?.value ?? ''), null, { timeout: 8000 }).catch(() => undefined);
    ok(/fog(\+|%20)and(\+|%20)rain/.test(await box(page).inputValue()), 'with words selected, the extension says which when the key is pressed, and they are searched in a new BROWSER tab');
    await context.close();
  } finally {
    net.close();
  }
}

async function extension(browser) {
  const ID = readFileSync(join(__dirname, '..', 'app/lib/seeing/own-eye.ts'), 'utf8').match(/EXTENSION_ID = '([a-p]{32})'/)[1];
  const { context, page } = await open(browser, { as: ANN });
  await context.addInitScript(() => {
    if (window.top !== window) return;
    const kept = () => JSON.parse(sessionStorage.getItem('pretend') ?? '{"version":null}');
    window.chrome = window.chrome ?? {};
    window.chrome.runtime = {
      sendMessage: (id, message, answer) => {
        const it = kept();
        window.toldIt = [...(window.toldIt ?? []), [id, message.see]];
        if (it.version === null) return setTimeout(() => answer(undefined), 5);
        if (message.see === 'ping') return setTimeout(() => answer({ see: 'pong', version: it.version }), 5);
        if (message.see === 'settings') {
          const settings = message.settings ?? it.settings ?? { lens: 'standard', wear: true };
          sessionStorage.setItem('pretend', JSON.stringify({ ...it, settings }));
          return setTimeout(() => answer({ see: 'settings', settings }), 5);
        }
        if (message.see === 'reload') {
          // As the browser does: what is in the folder now is what it is.
          void navigator.storage.getDirectory().then(async (root) => {
            const manifest = JSON.parse(await (await (await (await root.getDirectoryHandle('picked')).getFileHandle('manifest.json')).getFile()).text());
            sessionStorage.setItem('pretend', JSON.stringify({ ...it, version: manifest.version }));
          });
          if (it.deaf) return setTimeout(() => answer(undefined), 5);
        }
        return setTimeout(() => answer({ ok: true }), 5);
      },
    };
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(window.pickThis ?? 'picked');
  });
  const pretend = (it) => page.evaluate((what) => sessionStorage.setItem('pretend', JSON.stringify(what)), it);
  const put = (folder, files) => page.evaluate(async ([name, holds]) => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(name, { create: true });
    for (const [file, text] of Object.entries(holds)) {
      const writing = await (await dir.getFileHandle(file, { create: true })).createWritable();
      await writing.write(text);
      await writing.close();
    }
  }, [folder, files]);
  const take = (folder) => page.evaluate(async (name) => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(name);
    const out = {};
    for await (const [file, handle] of dir.entries()) out[file] = await (await handle.getFile()).text();
    return out;
  }, folder);
  const source = (file) => readFileSync(join(__dirname, '..', 'extension', file), 'utf8').replace(/\r\n/g, '\n');
  const oldManifest = source('manifest.json').replace(/"version": "[^"]+"/, '"version": "0.1.0"');
  const version = JSON.parse(source('manifest.json')).version;
  const panel = page.locator('[data-extension]');
  const kind = (which) => page.locator(`[data-extension="${which}"]`).waitFor({ timeout: 15000 });

  await page.goto(`${BASE}/browser`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-seeing-tabs]').waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: /SIDE PANEL/ }).first().click();
  await page.getByRole('button', { name: 'Profile settings' }).click();
  await page.getByRole('menuitem', { name: /\[ EXTENSION \]/ }).click();
  await kind('missing');
  const missing = await panel.innerText();
  // The drive's browser may be Chrome or Edge (findChrome takes whichever is installed): the window names that browser's own page.
  ok(/GET IT FIRST/.test(missing) && /(chrome|edge):\/\/extensions/.test(missing) && !/OPENS PAGES IN/.test(missing), 'without it, the window gets it first, and has no settings');
  const download = await page.request.get(`${BASE}/api/extension/zip`);
  ok(download.status() === 200 && /debaser-extension-\d/.test(download.headers()['content-disposition']) && (await download.body()).subarray(0, 2).toString() === 'PK', 'the download is there');
  ok((await page.request.get(`${BASE}/api/extension/file/..%2fpackage.json`)).status() === 404 && (await page.request.get(`${BASE}/api/extension/file/package.json`)).status() === 404, 'and nothing but its own files');
  ok(/text\/plain/.test((await page.request.get(`${BASE}/api/extension/file/worker.js`)).headers()['content-type']), 'which are words here, not scripts');

  // (2026-11-27, Luke: "need the extension to be easier to download and update") The first time, with no download: written into a folder
  // the reader picks, refused when it holds anything of theirs.
  const builtFiles = (await (await page.request.get(`${BASE}/api/extension/list`)).json()).files.map((each) => each.name);
  await put('mine', { 'notes.txt': 'mine' });
  await put('fresh', {});
  await page.evaluate(() => (window.pickThis = 'mine'));
  await page.getByRole('button', { name: '[ CHOOSE AN EMPTY FOLDER ]' }).click();
  await page.waitForFunction(() => /ISN'T EMPTY/.test(document.querySelector('[data-extension]')?.textContent ?? ''));
  ok(JSON.stringify(await take('mine')) === JSON.stringify({ 'notes.txt': 'mine' }), "a folder with the reader's own things in it is refused, and nothing is written there");
  await page.evaluate(() => (window.pickThis = 'fresh'));
  await page.getByRole('button', { name: '[ CHOOSE AN EMPTY FOLDER ]' }).click();
  await page.waitForFunction(() => /WRITTEN INTO THE FOLDER fresh/.test(document.querySelector('[data-extension]')?.textContent ?? ''));
  const written = await take('fresh');
  // (Its icons are pictures: here they are only counted; check-see-extension holds them byte for byte.)
  ok(Object.keys(written).sort().join() === [...builtFiles].sort().join() && builtFiles.every((file) => (file.endsWith('.png') ? written[file].length > 0 : written[file] === source(file))), 'an empty folder gets the extension written into it whole: nothing to download or unzip');
  const loadSteps = await panel.innerText();
  ok(/CHOOSE THE FOLDER fresh/.test(loadSteps) && /COPY (chrome|edge):\/\/extensions/.test(loadSteps) && /Load unpacked/.test(loadSteps), 'then which folder to load, with the extensions page to paste and the button by its name');
  // Forgotten again, so the old copy below starts with no folder chosen.
  await page.evaluate(() => new Promise((done) => {
    const open = indexedDB.open('debaser-extension', 1);
    open.onsuccess = () => {
      const transaction = open.result.transaction('folder', 'readwrite');
      transaction.objectStore('folder').delete('it');
      transaction.oncomplete = () => { open.result.close(); done(); };
    };
  }));

  // OWN EYE without it.
  await page.getByRole('button', { name: 'Close EXTENSION' }).click().catch(() => page.locator('[data-dock-window="extension"]').getByRole('button', { name: /close/i }).first().click());
  await go(page, 'https://example.com/');
  await page.waitForTimeout(800);
  // (The eye switch's GET OWN EYE key went with decision 79: PLAIN TAB's panel has the key now.)
  await pickWay(page, 'tab');
  await page.locator('[data-seeing-way-tab-get]').click();
  await kind('missing');
  ok(true, "PLAIN TAB's GET THE EXTENSION opens the window that gets it");
  await pickWay(page, 'auto');

  // An old one, by its own folder.
  await put('picked', { 'manifest.json': oldManifest, 'worker.js': 'old', 'mine.txt': 'mine' });
  await put('other', { 'manifest.json': '{"key":"AAAA"}' });
  await pretend({ version: '0.1.0', deaf: false });
  await page.waitForTimeout(800);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await kind('old');
  const oldText = await panel.innerText();
  ok(/UPDATE IT FIRST/.test(oldText) && oldText.includes('YOU HAVE 0.1.0') && oldText.includes(version) && !/WEARS/.test(oldText), 'with an old one, it updates it first');
  await page.screenshot({ path: join(OUT, 'extension-old.png') });
  await page.evaluate(() => (window.pickThis = 'other'));
  await page.getByRole('button', { name: 'CHOOSE ITS FOLDER' }).click();
  await page.waitForFunction(() => /ISN'T THE EXTENSION'S FOLDER/.test(document.querySelector('[data-extension]')?.textContent ?? ''));
  ok(Object.keys(await take('other')).length === 1, "a folder that isn't its own is not written to");
  // The window asks for `lens.js?v=<fingerprint>`, so the address is matched with its question.
  await page.route(/\/api\/extension\/file\/lens\.js(\?|$)/, (route) => route.fulfill({ status: 200, body: 'tampered' }));
  await page.evaluate(() => (window.pickThis = 'picked'));
  await page.getByRole('button', { name: 'CHOOSE ITS FOLDER' }).click();
  await page.waitForFunction(() => /lens\.js IS NOT WHAT IT SHOULD BE/.test(document.querySelector('[data-extension]')?.textContent ?? ''));
  ok((await take('picked'))['worker.js'] === 'old', 'a file that is not what the build made: nothing is written');
  await page.unroute(/\/api\/extension\/file\/lens\.js(\?|$)/);
  await page.getByRole('button', { name: 'UPDATE', exact: true }).click();
  await kind('current');
  const now = await take('picked');
  ok(now['manifest.json'] === source('manifest.json') && now['worker.js'] === source('worker.js') && now['mine.txt'] === 'mine', 'the new one is written into its folder, and nothing else touched');
  await page.waitForFunction((to) => document.querySelector('[data-extension]')?.textContent.includes(`UPDATED TO ${to}`), version);
  ok(/OPENS PAGES IN/.test(await panel.innerText()), 'and then there are settings');
  await page.getByRole('button', { name: '[ READER ]' }).last().click();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem('pretend')).settings?.lens === 'reader');
  ok(true, 'which it is told');
  await page.screenshot({ path: join(OUT, 'extension-current.png') });

  // By itself, the next time there is a newer one: the folder already chosen, and nothing pressed.
  await put('picked', { 'manifest.json': oldManifest, 'worker.js': 'old' });
  await pretend({ version: '0.1.0' });
  // The next release is one this session has not written yet: a version it wrote already is only said, never written again by itself
  // (extension-store.ts, `writtenBefore`), so the mark of the one written above is taken away.
  await page.evaluate(() => sessionStorage.removeItem('debaser-extension-written-v1'));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction((to) => JSON.parse(sessionStorage.getItem('pretend')).version === to, version, { timeout: 60000 });
  ok((await take('picked'))['worker.js'] === source('worker.js'), 'by itself, on another page, with nothing pressed, when the browser already lets the site write there');

  // One too old to know the word.
  await put('picked', { 'manifest.json': oldManifest });
  await pretend({ version: '0.1.0', deaf: true });
  const told = await page.evaluate(() => window.toldIt ?? []);
  ok(told.length > 0 && told.every(([id]) => id === ID), 'only the one extension is ever spoken to');
  await context.close();
}

/** Search, on pretend engines the fixture answers for: no real one is asked. */
async function search(browser) {
  const net = await fixture();
  try {
    const one = `https://one${Date.now()}.seeing-fixture.org`;
    const choices = { chosen: 'own-one', off: ['google'], order: ['own-one', 'own-two', 'own-three', 'bing'], all: ['own-one', 'own-two', 'own-three'], own: ['one', 'two', 'three'].map((name) => ({ id: `own-${name}`, name: `Pretend ${name}`, address: `${one.replace('one', name)}/next?q=%s` })) };
    const { context, page } = await open(browser, { as: ANN, storage: { 'debaser-seeing-search-v1': JSON.stringify(choices) } });
    await context.route(/google\.com|bing\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: 'pretend' }));
    await page.goto(`${BASE}/browser`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-seeing-tabs]').waitFor({ timeout: 60000 });
    const says = () => page.locator('[data-seeing-says]').innerText();
    ok(/Pretend one/.test(await page.locator('[data-seeing-engines]').innerText()), 'a new tab has the list under its box');
    ok((await page.locator('[data-seeing-engines] button[title="Up"]').count()) === 0 && !/\bGoogle\b/.test(await page.locator('[data-seeing-engines]').innerText()), 'for reading: no keys to move, and one that is off not listed');
    await page.locator('[data-seeing-engines]').getByRole('button', { name: '[ ARRANGE ]' }).click();
    const arrows = await page.locator('[data-seeing-engines] ul').first().evaluate((list) => {
      const rows = [...list.querySelectorAll('li')];
      const key = (row, word) => row.querySelector(`button[title="${word}"]`);
      return [key(rows[0], 'Up').disabled, key(rows[0], 'Down').disabled, key(rows[rows.length - 1], 'Down').disabled, key(rows[rows.length - 1], 'Up').disabled];
    });
    ok(arrows.join() === 'true,false,true,false', `the first engine of a group can't go up, nor the last down (${arrows})`);
    await box(page).fill('fog & "horns"');
    ok((await says()) === 'SEARCH PRETEND ONE FOR fog & "horns"', 'the line under the box says it will search');
    await box(page).fill('example.com');
    ok((await says()) === 'GO TO https://example.com/', 'or that it will go there');
    await box(page).fill('javascript:alert(1)');
    ok(/ONLY HTTP/.test(await says()), 'or that it will do neither');
    await box(page).fill('fog & "horns"');
    await box(page).press('Enter');
    await say(page, 'DOCUMENT RECONSTRUCTED');
    ok((await box(page).inputValue()) === `${one}/next?q=fog%20%26%20%22horns%22`, 'words go to the engine that is chosen, whole');
    ok(net.asked.some((each) => each.path === '/next?q=fog%20%26%20%22horns%22'), 'through the server, as any page');
    await page.locator('[data-seeing-ask]').getByRole('button', { name: 'Pretend two' }).click();
    await page.waitForFunction(() => document.querySelector('[data-seeing-address]').value.includes('two'));
    ok((await box(page).inputValue()).endsWith('/next?q=fog%20%26%20%22horns%22') && !/Google/.test(await page.locator('[data-seeing-ask]').innerText()), 'a results page offers the same words of the others that are on');
    const [outside] = await Promise.all([context.waitForEvent('page'), page.locator('[data-seeing-ask]').getByRole('button', { name: 'Bing ↗' }).click()]);
    ok(/bing\.com\/search\?q=fog%20%26%20%22horns%22/.test(outside.url()) || (await outside.waitForURL(/bing\.com/).then(() => true)), 'one that turns servers away opens in a tab of its own');
    ok(await outside.evaluate(() => window.opener === null), 'which knows nothing of this one');
    await outside.close();
    // Words selected on a page.
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await page.waitForTimeout(600);
    const inner = () => page.frames().filter((each) => each.parentFrame()?.parentFrame() === page.mainFrame()).at(-1);
    const spot = await inner().evaluate(() => document.querySelector('h1').getBoundingClientRect().toJSON());
    const outer = await page.locator('[data-seeing-frame]').first().boundingBox();
    await page.mouse.click(outer.x + spot.x + 12, outer.y + spot.y + 12, { clickCount: 2, delay: 40 });
    await page.waitForTimeout(400);
    await key(page, '[ SEARCH THIS ]').click();
    await page.waitForFunction(() => document.querySelector('[data-seeing-address]').value.endsWith('/next?q=Next'));
    ok((await page.locator('[data-seeing-tabs] [role=tab]').count()) === 2, 'SEARCH THIS takes a selection, in a new tab');
    // ALL.
    await key(page, 'New tab').click();
    await box(page).fill('fog horns');
    // ALL is first in the engine list now (the coordinator's default, 2026-12-01), named in full; the row has no ALL of its own.
    ok((await page.locator('[data-seeing-toolbar]').getByRole('button', { name: /^\[ ALL/ }).count()) === 0, 'no ALL on the address row');
    await page.locator('[data-seeing-toolbar] button[title="Search engines"]').click();
    const allKey = page.locator('[data-seeing-engines] [data-seeing-all]');
    ok((await allKey.innerText()) === '[ ALL THREE ]' && !(await allKey.isDisabled()), `ALL is the engine list's first key, named in full (${await allKey.innerText()})`);
    await allKey.click();
    ok((await page.locator('[data-seeing-engines]').count()) === 0 || !(await page.locator('[data-seeing-engines]').isVisible()), 'and pressing it shuts the list');
    await page.waitForFunction(() => document.querySelectorAll('[data-seeing-tabs] [role=tab]').length === 5);
    ok((await box(page).inputValue()).startsWith(one), 'ALL asks three, a tab each, the first in front');
    // Shortcuts, the list, and one of your own.
    await box(page).fill('m old films');
    ok(/SEARCH MEDIA FOR old films/.test(await says()), 'letters first ask that engine once');
    await box(page).fill('!');
    await box(page).press('Enter');
    const list = page.locator('section[data-seeing-engines]');
    await list.waitFor();
    await list.getByLabel('Name of your engine').fill('Mine');
    await list.getByLabel('Address of your engine').fill('https://192.168.0.154/?q=%s');
    await list.getByRole('button', { name: '[ ADD ]' }).click();
    ok(/THAT ISN'T A SITE OUTSIDE/.test(await list.innerText()), 'an engine inside the house is refused');
    await list.getByLabel('Address of your engine').fill('https://mine.example.com/?q=%s');
    ok(/THAT ISN'T/.test(await list.innerText()) && (await list.getByRole('button', { name: '[ ADD ]' }).click(), true), 'one outside is asked for');
    await list.getByRole('button', { name: 'Mine', exact: true }).click();
    await page.screenshot({ path: join(OUT, 'engines.png') });
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll');
    await list.getByRole('button', { name: 'Close search engines', exact: true }).click();
    await page.getByRole('button', { name: '[ MINE ▾ ]' }).waitFor();
    ok(true, 'and is the one in front');
    await page.getByRole('button', { name: '[ MINE ▾ ]' }).click();
    await list.waitFor();
    await page.keyboard.press('Escape');
    await list.waitFor({ state: 'detached' });
    ok(true, 'Escape puts the list away');
    await context.close();
  } finally {
    net.close();
  }
}

// New pages open in your theme (Luke, 2026-11-28: "Every new page (Recommended)", "Everybody, with a switch (Recommended)").
async function newpages(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN, newPages: null });
    await machine(page);
    // NEW PAGES sits in the lens list (decision 78): opened first, so the key can be counted and pressed.
    const toggle = (words) => ({
      count: async () => (await lensList(page)).getByRole('button', { name: `[ NEW PAGES: ${words} ]`, exact: true }).count(),
      click: async () => pressLens(page, { name: `[ NEW PAGES: ${words} ]`, exact: true }),
      waitFor: async () => (await lensList(page)).getByRole('button', { name: `[ NEW PAGES: ${words} ]`, exact: true }).waitFor(),
    });
    const lensSaid = async (name) => {
      await page.waitForFunction((text) => new RegExp(`DOCUMENT RECONSTRUCTED.* · LENS: ${text}( · |$)`).test(document.querySelector('[data-seeing-status]')?.textContent ?? ''), name, { timeout: 15000 });
      return true;
    };
    const site = (letter) => `https://${letter}${Date.now()}.seeing-fixture.org`;
    const first = site('n');
    ok((await toggle('YOUR THEME').count()) === 1, 'a first visit: [ NEW PAGES: YOUR THEME ]');
    await go(page, `${first}/next`);
    ok(await lensSaid('DYE'), 'a new page opens dyed in your theme');
    await pressLens(page, { name: '[ STANDARD ]', exact: true });
    ok(await lensSaid('STANDARD'), 'STANDARD is one press away');
    await go(page, `${site('o')}/next`);
    ok(await lensSaid('DYE'), 'another site still opens in your theme');
    await go(page, `${first}/b`);
    ok(await lensSaid('STANDARD'), 'and the site STANDARD was pressed on is remembered in it');
    await toggle('YOUR THEME').click();
    await toggle('STANDARD').waitFor();
    ok((await page.evaluate(() => localStorage.getItem('debaser-seeing-new-pages-v1'))) === 'standard', 'the switch is kept in this browser');
    await go(page, `${site('p')}/next`);
    ok(await lensSaid('STANDARD'), 'switched off, a new page opens as its makers made it');
    await machine(page);
    ok((await toggle('STANDARD').count()) === 1, 'and stays switched off when BROWSER is opened again');
    await context.close();
  } finally {
    net.close();
  }
}

/** WAY without the extension (decision 79): AUTOMATIC asks the house, a sign-in page is a tab, and a house shut to the account is a tab too. */
async function ways(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN });
    await machine(page);
    const site = (letter) => `https://${letter}${Date.now()}.seeing-fixture.org`;
    const asked = [];
    page.on('request', (request) => {
      if (request.url().endsWith('/api/see/open')) asked.push(request.url());
    });
    await go(page, `${site('w')}/next`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    let way = await wayOf(page);
    ok(way.picked === 'auto' && way.showing === 'house' && way.why === 'no-extension' && /NOW: FROM THE HOUSE \(AUTOMATIC: THERE IS NO DEBASER EXTENSION IN THIS BROWSER\)/.test(way.line), `no extension: AUTOMATIC asks the house, and says why (${JSON.stringify(way)})`);
    await pickWay(page, 'inside');
    await say(page, 'DOCUMENT RECONSTRUCTED');
    way = await wayOf(page);
    ok(way.picked === 'inside' && way.showing === 'house' && way.why === 'no-extension', `INSIDE DEBASER picked with no extension: still the house, and the list says why (${JSON.stringify(way)})`);
    await pickWay(page, 'auto');
    const before = asked.length;
    await go(page, 'https://accounts.google.com/signin');
    await page.locator('[data-seeing-way-tab]').waitFor({ timeout: 8000 });
    const panel = page.locator('[data-seeing-way-tab]');
    ok((await panel.getAttribute('data-seeing-way-tab')) === 'sign-in' && /A SIGN-IN, BANK OR PAYMENT PAGE IS NEVER SHOWN INSIDE ANYTHING/.test(await panel.innerText()) && (await page.locator('[data-seeing-way-tab-house]').count()) === 0 && (await page.locator('[data-seeing-way-tab-open]').getAttribute('href')) === 'https://accounts.google.com/signin' && (await page.locator('[data-seeing-way-tab-get]').count()) === 1, 'a sign-in page with no extension: the tab key (a plain link) and GET THE EXTENSION, never the house');
    ok(asked.length === before, 'and nothing is asked of the server for it');
    // The house shut to this account (THE MACHINE HAS NO EYE YET, as every account but the owner's is told): said once, then PLAIN TAB.
    await page.route('**/api/see/open', (route) => route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: 'THE MACHINE HAS NO EYE YET' }) }));
    await go(page, `${site('x')}/next`);
    await page.locator('[data-seeing-way-tab="no-extension"]').waitFor({ timeout: 15000 });
    ok(/ONCE THE DEBASER EXTENSION IS IN IT/.test(await panel.innerText()) && (await page.locator('[data-seeing-way-tab-house]').count()) === 0 && /PLAIN TAB/.test(await page.locator('[data-seeing-status]').innerText()), 'the house shut to the account: the page becomes the PLAIN TAB key with GET THE EXTENSION, not a refusal');
    way = await wayOf(page);
    ok(way.keys === 'auto real inside tab' && way.showing === 'tab', `and FROM THE HOUSE leaves the list (${JSON.stringify(way)})`);
    const shut = asked.length;
    await go(page, `${site('y')}/next`);
    await page.locator('[data-seeing-way-tab="no-extension"]').waitFor({ timeout: 8000 });
    await page.waitForTimeout(800);
    ok(asked.length === shut, 'the next page asks the shut house nothing: straight to the tab key');
    await page.unroute('**/api/see/open');
    await context.close();
  } finally {
    net.close();
  }
}

// REAL PAGE (extension 0.9.0, decision 81), the site's side: AUTOMATIC takes it when the extension has it; a page pressed for is sent at once
// and one only open when BROWSER loads waits for a press; the extension's no is said; and back from a trip, its pages are in HISTORY (own,
// on the account), the tab is at the last of them and the way the bar asked for shows it. The extension's side: scripts/drive-see-real.cjs.
async function real(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN });
    const version = JSON.parse(readFileSync(join(__dirname, '..', 'extension', 'manifest.json'), 'utf8')).version;
    await context.addInitScript(() => {
      if (window.top !== window) return;
      const kept = () => JSON.parse(sessionStorage.getItem('pretend') ?? '{"version":null,"sites":[]}');
      window.chrome = window.chrome ?? {};
      window.chrome.runtime = {
        connect: () => ({ onMessage: { addListener: () => undefined }, onDisconnect: { addListener: () => undefined }, postMessage: () => undefined, disconnect: () => undefined }),
        sendMessage: (id, message, answer) => {
          const it = kept();
          window.toldIt = [...(window.toldIt ?? []), message];
          if (it.version === null) return setTimeout(() => answer(undefined), 5);
          if (message.see === 'ping') return setTimeout(() => answer({ see: 'pong', version: it.version }), 5);
          if (message.see === 'has') {
            const site = new URL(message.address).hostname.replace(/^www\./, '').split('.').slice(-2).join('.');
            return setTimeout(() => answer({ on: it.sites.includes(site), site, named: it.sites.includes(site) }), 5);
          }
          if (message.see === 'settings') return setTimeout(() => answer({ see: 'settings', settings: { lens: 'standard', wear: true } }), 5);
          if (message.see === 'real') return setTimeout(() => answer(it.real === 'ok' ? { see: 'real', ok: true } : { see: 'real', ok: false, why: it.real }), 5);
          // SIGN-IN COPY (0.9.2): how many, never what, as the extension answers.
          if (message.see === 'signin') return setTimeout(() => answer({ see: 'signin', copied: it.copied ?? 0, on: true }), 5);
          if (message.see === 'back') {
            // Handed back once, then forgotten, as the extension does.
            sessionStorage.setItem('pretend', JSON.stringify({ ...it, trip: null }));
            return setTimeout(() => answer({ see: 'back', trip: it.trip ?? null }), 5);
          }
          return setTimeout(() => answer({ ok: true }), 5);
        },
      };
    });
    const pretend = (it) => page.evaluate((what) => sessionStorage.setItem('pretend', JSON.stringify(what)), it);
    const sent = async () => (await page.evaluate(() => window.toldIt ?? [])).filter((each) => each.see === 'real');
    const asked = async (see) => (await page.evaluate(() => window.toldIt ?? [])).filter((each) => each.see === see).length;
    const panel = page.locator('[data-seeing-way-real]');
    const SITE_R = `https://r${Date.now()}.seeing-fixture.org`;
    const fresh = async () => {
      await page.goto(`${BASE}/browser`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-seeing-tabs]').waitFor({ timeout: 60000 });
      await page.waitForTimeout(1200);
    };
    await machine(page);
    await pretend({ version, sites: ['seeing-fixture.org'], real: 'ok' });
    await fresh();
    await go(page, `${SITE_R}/a`);
    // (Luke, 2026-11-29: "by defauly it needs to open "inside debaser"", decision 83.)
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE_R}/a`, { timeout: 10000 });
    let way = await wayOf(page);
    ok(way.picked === 'auto' && way.showing === 'inside' && way.why === 'best' && (await sent()).length === 0, `with extension ${version}, AUTOMATIC is INSIDE DEBASER: the page in BROWSER's own frame, nothing sent off (${JSON.stringify(way)})`);
    // SIGN-IN COPY (decision 84): asked for, with the address alone, before the page is shown; nothing copied, nothing said.
    const signins = async () => (await page.evaluate(() => window.toldIt ?? [])).filter((each) => each.see === 'signin');
    let copyAsks = await signins();
    ok(copyAsks.length >= 1 && copyAsks.every((each) => Object.keys(each).sort().join(' ') === 'address see') && copyAsks.at(-1).address === `${SITE_R}/a` && (await page.locator('[data-seeing-copy-said]').count()) === 0, `BROWSER asks the extension to copy the sign-in before it shows the page, with the address alone; none copied, nothing said (${JSON.stringify(copyAsks.at(-1))})`);
    await pretend({ version, sites: ['seeing-fixture.org'], real: 'ok', copied: 3 });
    await go(page, `${SITE_R}/c`);
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE_R}/c`, { timeout: 10000 });
    const saidOnce = page.locator('[data-seeing-copy-said]');
    ok((await saidOnce.count()) === 1 && /A COPY OF YOUR SEEING-FIXTURE\.ORG SIGN-IN FROM THIS BROWSER, KEPT FOR DEBASER\.SITE ALONE/.test(await saidOnce.innerText()) && (await saidOnce.locator('[data-seeing-copy-sites]').count()) === 1, 'the first page shown with a copy says so in plain words, with a key to the SITES page');
    await go(page, `${SITE_R}/d`);
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE_R}/d`, { timeout: 10000 });
    copyAsks = await signins();
    ok((await saidOnce.count()) === 0 && copyAsks.at(-1)?.address === `${SITE_R}/d` && (await page.evaluate(() => localStorage.getItem('debaser-seeing-copy-said-v1'))) !== null, 'said once: the next page is signed in the same way and says nothing, remembered in this browser');
    await pretend({ version, sites: ['seeing-fixture.org'], real: 'ok' });
    await pickWay(page, 'real');
    // Picked on a page already open, it waits for a press (nothing leaves by itself); GO again sends it.
    await page.locator('[data-seeing-way-real="waiting"]').waitFor({ timeout: 10000 });
    ok((await sent()).length === 0, 'REAL PAGE picked for the site: the page already open waits for a press, nothing sent');
    await go(page, `${SITE_R}/a`);
    await page.locator('[data-seeing-way-real="going"]').waitFor({ timeout: 10000 });
    way = await wayOf(page);
    let told = await sent();
    ok(way.picked === 'real' && way.showing === 'real' && told.length === 1 && told[0].address === `${SITE_R}/a` && told[0].house === true && told[0].lens === 'standard', `REAL PAGE picked: this tab is sent to the page itself, with its address, the house allowed and the lens (${JSON.stringify({ way, told })})`);
    ok((await page.locator('[data-seeing-own-frame]').count()) === 0 && /REAL PAGE: THE SITE ITSELF IN THIS TAB/.test(await status(page)), 'nothing is framed meanwhile, and the status line says REAL PAGE');

    // Open when BROWSER loads (a reload, or back): it waits for a press, nothing leaves by itself.
    await fresh();
    await page.locator('[data-seeing-way-real="waiting"]').waitFor({ timeout: 10000 });
    ok((await sent()).length === 0 && /OPEN THE REAL PAGE/.test(await panel.innerText()) && (await page.locator('[data-seeing-way-real-house]').count()) === 1, 'a page only open when BROWSER loads waits with [ OPEN THE REAL PAGE ], INSIDE DEBASER and FROM THE HOUSE; nothing is sent');
    await pretend({ version, sites: ['seeing-fixture.org'], real: 'not-allowed' });
    await page.locator('[data-seeing-way-real-open]').click();
    await page.locator('[data-seeing-way-real="not-allowed"]').waitFor({ timeout: 8000 });
    ok((await sent()).length === 1 && /HAS NO LEAVE FOR/.test(await panel.innerText()), "pressed, it is sent; the extension's no (no leave for the site) is said plainly");
    await page.locator('[data-seeing-way-real-inside]').click();
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE_R}/a`, { timeout: 10000 });
    ok(true, '[ INSIDE DEBASER ] shows the page inside BROWSER from the reader\'s own browser instead');

    // A sign-in page on a site the extension has leave for: REAL PAGE still (the bar is never put on it), and never the house.
    await pretend({ version, sites: ['seeing-fixture.org', 'google.com'], real: 'ok' });
    await go(page, 'https://accounts.google.com/signin');
    await page.waitForFunction(() => document.querySelector('[data-seeing-way-real]') !== null, null, { timeout: 10000 });
    told = await sent();
    ok(told.at(-1)?.address === 'https://accounts.google.com/signin' && told.at(-1)?.house === false && (await page.locator('[data-seeing-way-real-house]').count()) === 0, `a sign-in page: sent with the house not allowed, and no FROM THE HOUSE key (${JSON.stringify(told.at(-1))})`);

    // Back from a trip, the bar having asked for INSIDE DEBASER: HISTORY has each page (own, on the account), the tab is at the last.
    // (REAL PAGE stays picked for the site, so the way the bar asked for is what shows it, not AUTOMATIC's INSIDE DEBASER.)
    const at = Date.now();
    await go(page, `${SITE_R}/a`);
    // Away from BROWSER while the trip is put in, as it is when the reader is on the site: an open BROWSER that asks would take it first.
    const away = () => page.goto(`${BASE}/api/extension/list`, { waitUntil: 'domcontentloaded' });
    await away();
    await pretend({ version, sites: ['seeing-fixture.org'], real: 'ok', trip: { pages: [{ href: `${SITE_R}/next`, title: 'Trip page one', at }, { href: `${SITE_R}/a?two`, title: 'Trip page two', at: at + 1000 }], then: 'inside' } });
    await fresh();
    await page.waitForFunction((src) => document.querySelector('[data-seeing-own-frame]')?.getAttribute('src') === src, `${SITE_R}/a?two`, { timeout: 15000 });
    const rows = () => page.evaluate((host) => Object.keys(localStorage).filter((each) => each.startsWith('debaser-seeing-history-v1:')).flatMap((each) => JSON.parse(localStorage.getItem(each) ?? '[]')).filter((row) => row.address.startsWith(host)).map((row) => `${row.address}|${row.title}|${row.own === true && row.told === true}`), SITE_R);
    const trip = await rows();
    ok(trip.includes(`${SITE_R}/next|Trip page one|true`) && trip.includes(`${SITE_R}/a?two|Trip page two|true`) && (await box(page).inputValue()) === `${SITE_R}/a?two`, `back with then INSIDE DEBASER: both pages in HISTORY as OWN EYE's (address and title), the box and the frame at the last (${JSON.stringify(trip)})`);
    ok((await asked('back')) === 1 && (await sent()).length === 0, 'the trip is asked for once on load, and the page is not sent off again');
    await fresh();
    ok((await rows()).length === trip.length, 'a reload adds nothing: the extension forgot the trip as it handed it back');

    // The bar asking for FROM THE HOUSE on the way back.
    await away();
    await pretend({ version, sites: ['seeing-fixture.org'], real: 'ok', trip: { pages: [{ href: `${SITE_R}/next`, title: 'Trip page three', at: at + 2000 }], then: 'house' } });
    await fresh();
    await say(page, 'DOCUMENT RECONSTRUCTED').catch(async () => {
      throw new Error(`back with then FROM THE HOUSE: not shown from the house (status "${await status(page)}", box "${await box(page).inputValue()}", real panel ${await page.locator('[data-seeing-way-real]').getAttribute('data-seeing-way-real').catch(() => 'none')})`);
    });
    ok((await page.locator('[data-seeing-own-frame]').count()) === 0 && (await box(page).inputValue()) === `${SITE_R}/next`, 'back with then FROM THE HOUSE: the last page from the house, in the same tab');
    await context.close();
  } finally {
    net.close();
  }
}

// The page's room (decision 80): the title in the tabs row, the tools on the address row with MORE, the notice laid over the page, and FULL
// PAGE, which puts away everything but the address row until Escape, the dotted strip or the key brings it back.
// BROWSER's tools in three ways in (SPEC-browser-hooked-in.md stage 5; the coordinator's conditions): every tool is in a way and each way's
// count is what it holds; an empty way can't be opened; what is left on is one chip on the row, turned off from it; the keyboard
// way through; never a way and the MEDIA tray open together; the row on one line at 1366 in the worst case (option A); FEED, READ IT and OPEN SOURCE pressed in GO.
// (The other tools are pressed through their ways in the phases they belong to: key() and tool() open a tool's way first.)
async function toolways(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN, width: 1366, height: 768 });
    await context.route(/^https:\/\/[^/]*seeing-fixture\.org\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Its own site</title>' }));
    await machine(page);
    const row = page.locator('[data-seeing-keyrow]');
    const tool = (name) => inWay(page, page.locator('[data-seeing-keyrow]').getByRole('button', { name, exact: true, includeHidden: true }));
    const wayOf = (id) => page.locator(`[data-seeing-way-key="${id}"]`);
    // The open way's tools as laid out, top to bottom.
    const laidOut = () => page.evaluate(() => [...document.querySelectorAll('[data-seeing-keyrow] :is(button, a)')].filter((el) => el.getClientRects().length > 0).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((el) => ({ name: el.textContent.trim(), way: el.getAttribute('data-seeing-way'), words: el.getAttribute('data-explain'), mid: el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2, right: el.getBoundingClientRect().right })));
    const sweep = async (where) => {
      const loose = await page.evaluate(() => [...document.querySelectorAll('[data-seeing-keyrow] :is(button, a, select, input)')].filter((el) => el.closest('[data-seeing-way]') === null).map((el) => el.textContent.trim() || el.tagName));
      ok(loose.length === 0, `${where}: every tool is in a way (loose: ${loose.join(' ') || 'none'})`);
      const said = [];
      for (const id of ['page', 'mark', 'go']) {
        const label = await wayOf(id).innerText();
        const count = Number(/\((\d+)\)/.exec(label)[1]);
        if (count === 0) {
          ok(await wayOf(id).isDisabled(), `${where}: ${label} is greyed and can't be opened`);
          continue;
        }
        await wayOf(id).click();
        const keys = await laidOut();
        const words = await page.evaluate(() => [...document.querySelectorAll('[data-seeing-way-words]')].filter((el) => el.getClientRects().length > 0).map((el) => { const box = el.getBoundingClientRect(); return { text: el.textContent.trim(), top: box.top, bottom: box.bottom, left: box.left }; }));
        // Beside it: on the key's own line (across its middle) and to its right, not only somewhere in the panel.
        const beside = (each) => words.some((line) => line.text === each.words && line.top <= each.mid && line.bottom >= each.mid && line.left >= each.right);
        ok(keys.length === count && keys.every((each) => each.way === id) && keys.every(beside), `${where}: ${label} holds its ${count}, each with its words beside it: ${keys.map((each) => each.name).join(' ')}`);
        said.push(...keys.map((each) => each.name));
        await page.keyboard.press('Escape');
      }
      return said;
    };

    // A new tab: only SCAN, under GO; PAGE and MARK greyed.
    ok((await sweep('a new tab')).join(' ') === '[ SCAN ]', 'a new tab has SCAN alone');
    // A page: every way, the row on one line at 1366 even with tools left on, and the off keys.
    const site = `https://w${Date.now()}.seeing-fixture.org`;
    await go(page, `${site}/next`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    const onPage = await sweep('a page');
    ok(['[ SEAM ]', '[ LOUPE ]', '[ ERASE ]', '[ SCRIPTS OFF ]', '[ KEEP PAGE ]', '[ NOTES 0 ]', '[ GRAFFITI ]', '[ GOOD ]', '[ SONIFY ]', '[ SCAN ]', '[ OPEN SOURCE ↗ ]'].every((name) => onPage.includes(name)), `the page's tools are all in their ways (${onPage.join(' ')})`);
    // The row at 1366 (option A, the coordinator's default): one line, nothing cut or covered, the address box giving way to no less
    // than 150 px. Measured with nothing on (about 280), and in the worst case: the longest MEDIA key (the tray's most, 40, with its
    // picture and its NEW mark) and three tools on across two ways.
    const rowFits = () => page.evaluate(() => {
      const line = document.querySelector('[data-seeing-address]').closest('form').parentElement;
      const middle = (el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
      const keys = [...line.querySelectorAll('[data-seeing-media-key], [data-seeing-way-key], [data-seeing-way-on], [data-seeing-full-key], [data-seeing-lens-key]')];
      // What each thing on the row takes, said when it does not fit (the row's width, then each piece: its text or tag, and its width).
      const width = (el) => Math.round(el.getBoundingClientRect().width);
      const said = (el) => `${(el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 24)}=${width(el)}`;
      const widths = [`row=${width(line)}`, ...[...line.children].filter((el) => el.getClientRects().length > 0).map((el) => (el.tagName === 'FORM' ? `form=${width(el)}(${[...el.children].map(said).join(',')})` : said(el)))].join(' ');
      // Cut or covered: a key whose text is wider than its box, or two pieces of the row over each other.
      const pieces = [...line.querySelectorAll('[data-seeing-address], [data-seeing-media-key], [data-seeing-way-key], [data-seeing-way-on], [data-seeing-full-key], [data-seeing-lens-key], [data-seeing-toolbar] button[title="Search engines"]')].filter((el) => el.getClientRects().length > 0);
      const cut = pieces.filter((el) => el.tagName !== 'INPUT' && el.scrollWidth > el.clientWidth + 1).map(said);
      const over = [];
      pieces.forEach((a, i) => pieces.slice(i + 1).forEach((b) => { const x = a.getBoundingClientRect(); const y = b.getBoundingClientRect(); if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1 && !a.contains(b) && !b.contains(a)) over.push(`${said(a)}/${said(b)}`); }));
      const single = Math.round(document.querySelector('[data-seeing-way-key]').getBoundingClientRect().height);
      return { keys: keys.length, oneLine: keys.every((el) => Math.abs(middle(el) - middle(keys[0])) < 4), inside: keys.every((el) => el.getBoundingClientRect().right <= innerWidth && el.getBoundingClientRect().left >= 0), tall: Math.round(line.getBoundingClientRect().height), single, address: width(document.querySelector('[data-seeing-address]')), media: (document.querySelector('[data-seeing-media-key]')?.innerText ?? '').replace(/\s+/g, ' ').trim(), picture: document.querySelector('[data-seeing-media-key-picture]') !== null, cut, over, widths };
    });
    const bare = await rowFits();
    ok(bare.oneLine && bare.inside && bare.tall <= bare.single + 12 && bare.cut.length === 0 && bare.over.length === 0 && bare.address >= 150, `at 1366 with nothing on: one line, nothing cut or covered, the address box ${bare.address} px (${JSON.stringify(bare)})`);

    // One on: [ ✕ GRAFFITI ], one press = off.
    await wayOf('mark').click();
    await row.getByRole('button', { name: '[ GRAFFITI ]', exact: true }).click();
    await page.keyboard.press('Escape');
    const one = page.locator('[data-seeing-way-on="one"]');
    ok((await page.locator('[data-seeing-way-on]').count()) === 1 && (await one.innerText()) === '[ ✕ GRAFFITI ]', `one tool on: one chip that names it (${await page.locator('[data-seeing-way-on]').allInnerTexts()})`);
    await one.click();
    ok((await tool('[ GRAFFITI ]').getAttribute('aria-pressed')) === 'false' && (await page.locator('[data-seeing-way-on]').count()) === 0, 'its chip turns GRAFFITI off in one press, and the chip goes');

    // The worst case: the longest MEDIA key and three on across two ways.
    await go(page, `${site}/forty`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await page.waitForFunction(() => /MEDIA \(40\)/.test(document.querySelector('[data-seeing-media-key]')?.textContent ?? ''), null, { timeout: 30000 });
    await wayOf('page').click();
    await row.getByRole('button', { name: '[ ERASE ]', exact: true }).click();
    await row.getByRole('button', { name: '[ LOUPE ]', exact: true }).click();
    await page.keyboard.press('Escape');
    await wayOf('mark').click();
    await row.getByRole('button', { name: '[ GRAFFITI ]', exact: true }).click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const many = page.locator('[data-seeing-way-on="many"]');
    ok((await page.locator('[data-seeing-way-on]').count()) === 1 && (await many.innerText()) === '[ ✕ 3 ON ▾ ]', `three on: one chip with the true count (${await page.locator('[data-seeing-way-on]').allInnerTexts()})`);
    // A page the server's eye shows gives its finds the house's pictures only (a page's own; none for a player it frames), so the key's
    // picture is laid in as the key draws it (24 by 16, the same classes) when this page gave it none: the row is measured with it.
    const lay = (what) => page.evaluate((add) => { const key = document.querySelector('[data-seeing-media-key]'); if (add === 'picture' && key.querySelector('[data-seeing-media-key-picture]') === null) { const pic = document.createElement('img'); pic.setAttribute('width', '24'); pic.setAttribute('height', '16'); pic.className = 'block h-4 w-6 border border-ink-plate object-cover'; pic.setAttribute('data-seeing-media-key-picture', ''); pic.setAttribute('data-laid', ''); key.prepend(pic); } if (add === 'new') { const mark = document.createElement('span'); mark.className = 'bg-sun px-0.5 text-ink-plate'; mark.textContent = '+40 NEW'; mark.setAttribute('data-laid', ''); key.append(mark); } if (add === 'away') key.querySelectorAll('[data-laid]').forEach((el) => el.remove()); }, what);
    await lay('picture');
    const worst = await rowFits();
    ok(/MEDIA \(40\)/.test(worst.media) && worst.picture && worst.oneLine && worst.inside && worst.tall <= worst.single + 12 && worst.cut.length === 0 && worst.over.length === 0, `at 1366, worst case (${worst.media}, its picture, three on): one line, nothing cut or covered (${JSON.stringify(worst)})`);
    ok(worst.address >= 150, `and the address box gives way to ${worst.address} px, no less than 150`);
    // With the NEW mark at its longest too (finds that come after the page, as OWN EYE's can: up to the tray's 40): the rare case, held to
    // its own floor of 110 (the coordinator, 2026-12-01: option 1, 120 measured; the mark keeps its word, the MEDIA key never shrinks).
    await lay('new');
    const withNew = await rowFits();
    ok(withNew.oneLine && withNew.inside && withNew.tall <= withNew.single + 12 && withNew.cut.length === 0 && withNew.over.length === 0 && withNew.address >= 110, `with +40 NEW on the MEDIA key as well: one line, nothing cut or covered, the address box ${withNew.address} px, no less than 110 (${JSON.stringify(withNew)})`);
    await lay('away');
    // The chip by the keyboard: Enter opens the ones that are on, first, the focus on the first of them; Escape gives it back to the chip.
    await many.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const onFirst = (await laidOut()).map((each) => each.name);
    const focusedName = await page.evaluate(() => document.activeElement?.textContent.trim());
    ok((await row.getAttribute('data-open-way')) === 'on' && onFirst.join(' ') === '[ LOUPE ] [ ERASE ] [ GRAFFITI ]' && focusedName === onFirst[0], `the chip opens the three that are on and only them, the focus on the first (${onFirst.join(' ')}; focus ${focusedName})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    ok((await row.getAttribute('data-open-way')) === null && (await page.evaluate(() => document.activeElement?.getAttribute('data-seeing-way-on'))) === 'many', 'Escape shuts it and the focus is back on the chip');
    // Each turned off from the panel, one press each; the count follows; the chip goes with the last.
    await many.click();
    const counts = [];
    for (const name of ['[ ERASE ]', '[ LOUPE ]', '[ GRAFFITI ]']) {
      await row.getByRole('button', { name, exact: true }).click();
      await page.waitForTimeout(150);
      ok((await tool(name).getAttribute('aria-pressed')) === 'false', `${name} off in one press from the chip's panel`);
      counts.push((await page.locator('[data-seeing-way-on]').allInnerTexts()).join(' ') || 'none');
    }
    ok(counts.join(' | ') === '[ ✕ 2 ON ▴ ] | [ ✕ GRAFFITI ] | none', `the chip always says the true number on, and goes with the last (${counts.join(' | ')})`);
    await page.keyboard.press('Escape');
    await go(page, `${site}/next`);
    await say(page, 'DOCUMENT RECONSTRUCTED');

    // The keyboard: Enter opens a way at its first tool, the arrows move, Escape shuts it and gives the focus back; Tab goes on to the next way.
    await wayOf('page').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const focused = () => page.evaluate(() => ({ way: document.activeElement?.getAttribute('data-seeing-way'), key: document.activeElement?.getAttribute('data-seeing-way-key'), name: document.activeElement?.textContent.trim() }));
    const at1 = await focused();
    await page.keyboard.press('ArrowDown');
    const at2 = await focused();
    ok(at1.way === 'page' && at2.way === 'page' && at1.name !== at2.name, `Enter opens PAGE at its first tool, Down moves to the next (${at1.name}, then ${at2.name})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    ok((await row.getAttribute('data-open-way')) === null && (await focused()).key === 'page', 'Escape shuts it and the focus is back on PAGE');
    await page.keyboard.press('Tab');
    ok((await focused()).key === 'mark', 'Tab goes on to MARK');
    const ring = await page.evaluate(() => { const style = getComputedStyle(document.activeElement); return style.outlineStyle !== 'none' || style.boxShadow !== 'none'; });
    ok(ring, 'with a ring to show where the focus is');

    // Never a way and the MEDIA tray open together.
    await wayOf('go').click();
    await page.locator('[data-seeing-media-key]').click();
    ok((await row.getAttribute('data-open-way')) === null && (await page.locator('[data-seeing-media-key]').getAttribute('aria-expanded')) === 'true', 'opening the MEDIA tray puts the way away');
    await wayOf('go').click();
    ok((await row.getAttribute('data-open-way')) === 'go' && (await page.locator('[data-seeing-media-key]').getAttribute('aria-expanded')) === 'false', 'and opening a way shuts the tray');
    await page.keyboard.press('Escape');
    // OPEN SOURCE, pressed in GO: the page on its own site, in a tab of its own (as before).
    const [popup] = await Promise.all([context.waitForEvent('page'), inWay(page, page.locator('[data-seeing-keyrow]').getByRole('link', { name: '[ OPEN SOURCE ↗ ]', exact: true, includeHidden: true })).click()]);
    await popup.waitForLoadState('domcontentloaded').catch(() => undefined);
    ok(popup.url() === `${site}/next`, `OPEN SOURCE, pressed in GO, opens the page on its own site (${popup.url()})`);
    await popup.close();
    // FEED, pressed in GO: the page's own feed, drawn as its list.
    await go(page, `${site}/feedy`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await tool('[ FEED ]').click();
    await page.waitForFunction((at) => document.querySelector('[data-seeing-address]').value === at, `${site}/feed.xml`, { timeout: 30000 });
    ok(true, 'FEED, pressed in GO, opens the page\'s own feed');
    // READ IT, pressed in GO: a book's page goes to the site's own reader.
    // (The made-up internet answers only *.seeing-fixture.org, so this page itself never comes; READ IT is offered from the address alone.)
    await go(page, 'https://openlibrary.org/works/OL45883W');
    await page.locator('[data-seeing-read]').waitFor({ state: 'attached', timeout: 30000 });
    ok((await page.locator('[data-seeing-read]').textContent()).trim() === '[ READ IT ]', 'a book\'s address is offered READ IT, under GO');
    await inWay(page, page.locator('[data-seeing-read]')).click();
    await page.waitForURL(/\/read\//, { timeout: 30000 });
    ok(/\/read\/books(:|%3A)OL45883W/.test(page.url()), `READ IT, pressed in GO, opens the book in the site's reader (${page.url()})`);
    // One look at phone width: no sideways scroll.
    await page.goBack();
    await page.setViewportSize({ width: 390, height: 800 });
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'at 390 wide nothing scrolls sideways');
    await context.close();
  } finally {
    net.close();
  }
}

async function fullpage(browser) {
  const net = await fixture();
  try {
    const { context, page } = await open(browser, { as: ANN });
    await machine(page);
    await go(page, `https://f${Date.now()}.seeing-fixture.org/next`);
    await say(page, 'DOCUMENT RECONSTRUCTED');
    await page.waitForTimeout(600);
    const tall = () => page.evaluate(() => Math.round(document.querySelector('[data-seeing-view]').getBoundingClientRect().height));
    const shown = (selector) => page.evaluate((s) => { const el = document.querySelector(s); return el !== null && el.getClientRects().length > 0; }, selector);
    const h0 = await tall();
    const rows = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const address = box('[data-seeing-address]');
      // The ways' keys are what sits on the address row now (stage 5); a way's tools open in a panel under them.
      const keys = box('[data-seeing-tools-strip]');
      return { titleInTabs: document.querySelector('[data-seeing-tabs] h1')?.innerText ?? '', h1s: document.querySelectorAll('h1').length, sameRow: Math.abs(keys.top + keys.height / 2 - (address.top + address.height / 2)) < 12, says: getComputedStyle(document.querySelector('[data-seeing-says]')).position };
    });
    ok(rows.titleInTabs === 'THE SEEING MACHINE' && rows.h1s === 1, `the title is at the start of the tabs row, the page's one heading (${JSON.stringify(rows)})`);
    ok(rows.sameRow, 'the tools are on the address row');
    ok(rows.says === 'absolute', 'the notice line is laid over the page, taking no line of its own');
    // The page's own height here depends on the notices a fresh test browser is shown (no extension); the scratchpad measure gives Luke's.
    const line = await page.evaluate(() => Math.round(document.querySelector('[data-seeing-address]').closest('form').parentElement.getBoundingClientRect().height));
    ok(line <= 42, `the address row, tools and all, is one line at 1440 wide (${line} px; the page in front ${h0} px with this test browser's notices)`);
    // The ways in (stage 5): PAGE · MARK · GO, each with its count; one open at a time, under the row, over the page, so nothing moves.
    const ways = await page.locator('[data-seeing-way-key]').allInnerTexts();
    ok(ways.length === 3 && /^\[ PAGE \(\d+\) ▾ \]$/.test(ways[0]) && /^\[ MARK \(\d+\) ▾ \]$/.test(ways[1]) && /^\[ GO \(\d+\) ▾ \]$/.test(ways[2]), `three named ways in with counts, in order (${ways.join(' · ')})`);
    ok(!(await shown('[data-seeing-more]')), 'no MORE: nothing is out of sight along the row');
    const showing = () => page.evaluate(() => [...document.querySelectorAll('[data-seeing-keyrow] :is(button, a)')].filter((el) => el.getClientRects().length > 0).map((el) => el.textContent.trim()));
    ok((await showing()).length === 0, 'with every way shut, no tool is shown');
    await page.locator('[data-seeing-way-key="page"]').click();
    const pageKeys = await showing();
    ok(['[ SEAM ]', '[ LOUPE ]', '[ ERASE ]', '[ SCRIPTS OFF ]'].every((name) => pageKeys.includes(name)) && !pageKeys.some((name) => /KEEP PAGE|SONIFY|SCAN|NOTES/.test(name)), `PAGE shows its own tools only (${pageKeys.join(' ')})`);
    ok(new RegExp(`^\\[ PAGE \\(${pageKeys.length}\\) ▴ \\]$`).test(await page.locator('[data-seeing-way-key="page"]').innerText()), 'and its count is how many it shows');
    const laid = await page.evaluate(() => [...document.querySelectorAll('[data-seeing-keyrow] :is(button, a)')].filter((el) => el.getClientRects().length > 0).every((el) => { const b = el.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }));
    ok(laid && (await tall()) === h0, 'laid out whole in the window, and the page did not move');
    await page.locator('[data-seeing-keyrow]').getByRole('button', { name: '[ SEAM ]', exact: true }).click();
    await page.waitForTimeout(200);
    // What is on is said by its own off key after the ways (the coordinator's condition 1, built as a chip), so the ways never move.
    const chip = page.locator('[data-seeing-way-on="one"]');
    ok((await page.locator('[data-seeing-keyrow]').getAttribute('data-open-way')) === 'page' && (await page.locator('[data-seeing-keyrow]').getByRole('button', { name: '[ SEAM ]', exact: true }).getAttribute('aria-pressed')) === 'true' && (await chip.innerText()) === '[ ✕ SEAM ]' && /^\[ PAGE \(\d+\) ▴ \]$/.test(await page.locator('[data-seeing-way-key="page"]').innerText()), 'a tool switched on answers on itself and leaves its way open; the row says it is on, after the ways');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    ok((await page.locator('[data-seeing-keyrow]').getAttribute('data-open-way')) === null && /^\[ PAGE \(\d+\) ▾ \]$/.test(await page.locator('[data-seeing-way-key="page"]').innerText()) && (await chip.innerText()) === '[ ✕ SEAM ]', 'Escape puts the way away, and the row still says SEAM is on');
    await key(page, '[ SEAM ]').click();
    await page.locator('[data-seeing-way-key="mark"]').click();
    ok((await page.locator('[data-seeing-keyrow]').getAttribute('data-open-way')) === 'mark' && (await showing()).includes('[ KEEP PAGE ]') && !(await showing()).includes('[ SEAM ]'), 'one way at a time: MARK takes PAGE\'s place');
    await page.locator('[data-seeing-keyrow]').getByRole('button', { name: '[ KEEP PAGE ]', exact: true }).click();
    await page.waitForTimeout(200);
    ok((await page.locator('[data-seeing-keyrow]').getAttribute('data-open-way')) === null, 'a tool that opens something puts its way away');
    await key(page, '[ KEEP PAGE ]').click();
    await page.locator('[data-seeing-way-key="go"]').click();
    await page.locator('[data-seeing-address]').click();
    await page.waitForTimeout(200);
    ok((await page.locator('[data-seeing-keyrow]').getAttribute('data-open-way')) === null, 'a press outside puts the way away');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll');
    // FULL PAGE.
    await page.locator('[data-seeing-full-key]').click();
    await page.waitForTimeout(300);
    const h1 = await tall();
    const gone = { nav: await shown('nav[aria-label="Modules"]'), tabs: await shown('[data-seeing-tabs]'), tools: await shown('[data-seeing-tools-strip]'), status: await shown('[data-seeing-status]'), address: await shown('[data-seeing-address]'), lens: await shown('[data-seeing-lens-key]'), edge: await shown('[data-seeing-full-edge]') };
    ok(!gone.nav && !gone.tabs && !gone.tools && !gone.status && gone.address && gone.lens && gone.edge, `FULL PAGE leaves the address row, the lens key and the strip along the top (${JSON.stringify(gone)})`);
    ok(h1 - h0 >= 60, `FULL PAGE: the page in front is ${h1} px tall (${h1 - h0} more)`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    ok((await shown('[data-seeing-tabs]')) && (await shown('nav[aria-label="Modules"]')) && (await tall()) === h0, 'Escape brings it all back');
    await page.locator('[data-seeing-full-key]').click();
    await page.locator('[data-seeing-full-edge]').click();
    await page.waitForTimeout(300);
    ok((await shown('[data-seeing-tabs]')) && (await tall()) === h0, 'the dotted strip along the top brings it all back');
    await page.locator('[data-seeing-full-key]').click();
    await page.locator('[data-seeing-lens-key]').click();
    await page.locator('[data-seeing-lens-list]').waitFor({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    ok((await page.locator('[data-seeing-lens-list]').count()) === 0 && !(await shown('[data-seeing-tabs]')), 'Escape shuts the lens list first, and FULL PAGE stays');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    ok(await shown('[data-seeing-tabs]'), 'the next Escape brings the bars back');
    await page.locator('[data-seeing-full-key]').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-seeing-tabs]', { timeout: 60000 });
    await page.waitForTimeout(800);
    ok((await shown('[data-seeing-tabs]')) && (await page.evaluate(() => !document.documentElement.hasAttribute('data-seeing-full'))), 'FULL PAGE is not remembered: a reload shows everything');
    await page.getByRole('button', { name: 'New tab', exact: true }).click();
    await page.waitForTimeout(300);
    ok((await page.locator('[data-seeing-full-key]').count()) === 0, 'and a tab with no page has no FULL PAGE key');
    await context.close();
    const narrow = await open(browser, { as: ANN, width: 390, height: 844 });
    await machine(narrow.page);
    await go(narrow.page, `https://n${Date.now()}.seeing-fixture.org/next`);
    await say(narrow.page, 'DOCUMENT RECONSTRUCTED');
    const wide = await narrow.page.evaluate(() => document.documentElement.scrollWidth);
    ok(wide <= 390, `at 390 wide nothing scrolls sideways (${wide})`);
    await narrow.context.close();
  } finally {
    net.close();
  }
}

// FROM YOUR BROWSING (SPEC-browser-hooked-in.md stage 4): on MEDIA's front feed and in FOR YOU, for the signed-in person only, while their switch is
// on; only what the room plays, each saying why; the title opens it in BROWSER, the room key sends it, NOT FOR ME takes it away.
async function browsing(browser) {
  const VIDEO = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
  const at = Date.now();
  const rows = [[VIDEO, 'Big Buck Bunny - YouTube'], ['https://www.youtube.com/results?search_query=fog', 'fog - YouTube'], ['https://en.wikipedia.org/wiki/Comics', 'Comics']].map(([address, title], i) => ({ address, title, at: at - i * 60000, from: null }));
  const storage = { [`debaser-seeing-history-v1:${ANN.id}`]: JSON.stringify(rows) };
  const still = (context) => context.route(/^https:\/\/i\.ytimg\.com\//, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGM4IScnd0KOQQ5MAwAcfgQRJw0IOAAAAABJRU5ErkJggg==', 'base64') }));
  // R1201-19: on MEDIA they are cards among the feed (data-feed-lane="browsed"), not a row above it.
  const lane = (page) => page.locator('[data-feed-lane="browsed"]');
  const none = async (page, where) => {
    await page.locator('[data-top-row]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(2500);
    return (await lane(page).count()) === 0;
  };

  const { context, page } = await open(browser, { as: ANN, width: 1600, height: 1000, storage });
  await still(context);
  await page.goto(`${BASE}/media`);
  await lane(page).waitFor({ timeout: 60000 });
  const cards = page.locator('[data-browsed-card]');
  ok((await cards.count()) === 1 && (await cards.first().getAttribute('data-browsed-card')) === 'video', `MEDIA has FROM YOUR BROWSING, with the one video the room plays: not the search page, not the ordinary page (${await cards.count()})`);
  const card = cards.first();
  ok(/^Big Buck Bunny$/m.test(await card.innerText()), "its title, without the site's name");
  // On MEDIA the why stands where a feed card's maker stands; the card carries it too.
  const why = await card.locator('[data-why]').innerText();
  ok(why === (await card.getAttribute('data-feed-why')), 'the why drawn is the why carried');
  ok(/YOU WATCHED THIS ON \d{1,2} [A-Z]{3}/.test(why) && /FROM YOUR BROWSING/.test(await card.locator('[data-fold-mark]').innerText()), `and says why it is there, marked in words (${why})`);
  ok(/^https:\/\/i\.ytimg\.com\/vi\/aqz-KE-bpKQ\//.test((await card.locator('img').getAttribute('src')) ?? ''), 'with its picture');
  const room = card.locator('[data-browsed-room]');
  ok((await room.innerText()).trim() === '[ + QUEUE ]', 'the room key starts on + QUEUE, as the tray does');
  await room.click();
  await card.locator('[data-browsed-said]').waitFor({ timeout: 15000 });
  const said = await card.locator('[data-browsed-said]').innerText();
  ok(/QUEUE ✓|ON YOUR LIST/.test(said), `one press queues it, and the card says so (${said})`);
  await page.screenshot({ path: join(OUT, 'browsing.png') });
  // NOT FOR ME takes it away at once, and it stays away.
  await card.getByRole('button', { name: /^Picks: more or less like/ }).click();
  await page.getByRole('menuitemcheckbox', { name: /NOT FOR ME/ }).click();
  await lane(page).waitFor({ state: 'detached', timeout: 10000 });
  ok(true, 'NOT FOR ME takes the card away');
  await page.reload();
  ok(await none(page, 'media'), 'and it is still away after a reload');
  await context.close();

  // The title opens it in BROWSER, inside the site.
  const opened = await open(browser, { as: ANN, width: 1600, height: 1000, storage });
  await still(opened.context);
  await opened.page.goto(`${BASE}/media`);
  await lane(opened.page).waitFor({ timeout: 60000 });
  await opened.page.locator('[data-browsed-card]').first().getByRole('button', { name: /^Open .* in BROWSER$/ }).click();
  await opened.page.waitForURL(/\/browser/, { timeout: 30000 });
  await opened.page.locator('[data-seeing-address]').waitFor({ timeout: 30000 });
  ok(opened.context.pages().length === 1 && (await opened.page.locator('[data-seeing-address]').inputValue()).includes('aqz-KE-bpKQ'), 'the title opens it in BROWSER, in the same tab');
  // DISCOVER's FOR YOU has it too.
  await opened.page.goto(`${BASE}/discover`);
  await opened.page.locator('[data-for-you-lane="from-your-browsing"]').waitFor({ timeout: 60000 });
  const pick = opened.page.locator('[data-for-you-lane="from-your-browsing"] li').first();
  ok((await pick.getAttribute('data-browsed-card')) === 'video' && (await pick.evaluate((row) => row.matches('.media-card[data-view="grid"]'))) && (await pick.locator('[data-browsed-room]').count()) === 1, "FOR YOU on DISCOVER has the lane too, in MEDIA's own card with its room key");
  await opened.context.close();

  // Switched off in HISTORY: nothing.
  const off = await open(browser, { as: ANN, width: 1600, height: 1000, storage: { ...storage, 'debaser.history.mock-browser-off.v1': '1' } });
  await off.page.goto(`${BASE}/media`);
  ok(await none(off.page, 'media'), 'with the switch off there is no lane');
  await off.context.close();
  // Signed out: nothing.
  const out = await open(browser, { as: null, width: 1600, height: 1000, storage });
  await out.page.goto(`${BASE}/media`);
  ok(await none(out.page, 'media'), 'signed out there is no lane');
  await out.context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, // The frames in their own processes are how a real browser keeps them apart; this tool can't look inside them there.
    args: ['--use-angle=swiftshader', '--disable-features=IsolateSandboxedIframes'] });
  try {
    for (const [name, run] of [['shell', shell], ['frame', frame], ['eye', eye], ['newpages', newpages], ['ways', ways], ['real', real], ['fullpage', fullpage], ['toolways', toolways], ['lenses', lenses], ['roomkeys', roomkeys], ['slowroom', slowroom], ['slowmedia', slowmedia], ['browsing', browsing], ['extension', extension], ['owneye', ownEyeFirst], ['search', search], ['themes', themes]]) {
      if (ONLY !== '' && !ONLY.split(',').includes(name)) continue;
      // Only on a server whose mock stores are slowed (NEXT_PUBLIC_MOCK_DELAY_MS=20000), so only when named.
      if ((name === 'slowroom' || name === 'slowmedia') && !ONLY.split(',').includes(name)) continue;
      console.log(`\n=== ${name} ===`);
      await run(browser);
    }
    console.log(`\n${passed} passed`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
