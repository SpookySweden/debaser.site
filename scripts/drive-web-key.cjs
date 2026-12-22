/*
 * WEB, the key on MEDIA's search box, in a real browser on mock data; every answer is made up here and nothing outside is asked:
 *   node Temp/run-mock-drive.cjs scripts/drive-web-key.cjs [--shots docs/lanes/web-key]
 *   1. off by default: a search asks the web nothing; pressed, it asks once, with the words alone, and MEDIA's search is not asked again
 *   2. the row holds its room: no MEDIA card moves when the web answers, finds nothing, is busy, fails or takes its time
 *   3. a SITE card is as tall and as wide as a MEDIA card; www and SITE stand where the picture would; markup shows as words; no queue key
 *   4. no page found is fetched until one is opened; OPEN IN BROWSER goes to BROWSER in the same tab with that address
 *   5. the address says web=1, coming back asks nothing again, the chip and RESET FILTERS switch it off, and off it asks nothing
 *   6. a filter no web page can answer asks nothing and says so; every view, both themes and 390 wide hold together
 *   7. an address that was refused stays refused: the box cleared, MEDIA left and come back to, its words never go out
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const SHOTS = opt('--shots', null);
const ONLY = opt('--only', null);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const say = (where) => (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${where}: ${what}`);
};

// The second one's address is longer than the 300 characters the history keeps.
const SITES = Array.from({ length: 14 }, (_, n) => ({
  address: n === 0 ? 'https://synth.museum/moog?a=1' : n === 1 ? `https://site1.org/page?${'long'.repeat(100)}` : `https://site${n}.org/page`,
  site: n === 0 ? 'synth.museum' : `site${n}.org`,
  title: n === 0 ? 'The Moog <img src=x onerror="window.stolen=1">, a history' : n === 1 ? 'A very long title about modular synthesisers and the people who built them in their garages, with much more to say than two lines hold' : `Synth page ${n}`,
  says: n === 2 ? '' : 'What the page says about itself, in a sentence or two, as the web search gave it.',
}));
const ANSWERS = { found: { source: 'MARGINALIA', sites: SITES }, few: { source: 'WIBY', sites: SITES.slice(0, 1) }, none: { source: 'MARGINALIA', sites: [] }, busy: { problem: 'busy' }, slow: { problem: 'slow' }, minute: { problem: 'minute' } };

function mediaPage(url) {
  const provider = url.searchParams.get('provider') ?? 'youtube';
  const items = Array.from({ length: 4 }, (_, n) => ({ id: `${provider}:drive-${n}`, platform: provider, externalId: `drive-${n}`, kind: provider === 'openverse' ? 'image' : 'video', url: `https://example.test/${provider}/${n}`, canonicalUrl: `https://example.test/${provider}/${n}`, title: `Media ${provider} ${n}`, creator: `Drive ${provider}`, publishedAt: new Date(Date.UTC(2026, 10, 1) - n * 3_600_000).toISOString(), fetchedAt: '2026-11-01T00:00:00.000Z' }));
  return { items, nextCursor: null, statuses: [] };
}

function seed({ signedIn, theme, view }) {
  try {
    const put = (key, value) => window.localStorage.setItem(key, value);
    put('debaser.site.theme.v3', theme);
    put('debaser.lost-account.never.v1', '1');
    put('debaser.tour.v2', 'skipped');
    if (view) put('debaser.media.view.v1', view);
    if (!signedIn) return;
    const id = 'mock-test-account';
    put('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [id]: { userId: id, displayName: 'TEST ACCOUNT (MOCK)', bio: '', tags: [], comments: [], updatedAt: new Date().toISOString(), privacySeen: true } } }));
    put('debaser.auth.mock.v1', JSON.stringify({ users: [{ id, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: id, bannedIds: [] }));
  } catch {}
}

/** A page of its own: what the web search answers, and everything the page asked for. */
async function open(browser, { size = [1440, 1000], theme = 'dark', signedIn = true, view = null, scale = SHOTS ? 2 : 1, mobile = false } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, isMobile: mobile, hasTouch: mobile });
  await context.addInitScript(seed, { signedIn, theme, view });
  const log = { web: [], media: 0, outside: [], pages: 0, answer: 'found' };
  context.on('page', () => (log.pages += 1));
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname !== 'localhost') {
      log.outside.push(url.href);
      return route.abort().catch(() => {});
    }
    if (url.pathname === '/api/web/sites') {
      log.web.push({ method: request.method(), search: url.search, body: request.postData(), auth: request.headers().authorization ?? null });
      const { answer } = log;
      await log.held;
      if (answer === 'down') return route.abort().catch(() => {});
      return route.fulfill({ status: answer === 'minute' ? 429 : 200, json: ANSWERS[answer] }).catch(() => {});
    }
    if (url.pathname === '/api/web/search') {
      log.media += 1;
      return route.fulfill({ json: mediaPage(url) }).catch(() => {});
    }
    if (url.pathname === '/api/web/peertube-hosts') return route.fulfill({ json: { hosts: [] } });
    if (url.pathname.startsWith('/api/web/')) return route.fulfill({ json: { items: [] } });
    return route.continue().catch(() => {});
  });
  /** Holds the web's answer until `letGo`, so a slow machine never decides what is on the page meanwhile. */
  log.hold = () => (log.held = new Promise((done) => (log.letGo = done)));
  const page = await context.newPage();
  log.pages = 0;
  page.setDefaultTimeout(45_000);
  return { context, page, log };
}
const settled = (page) => page.waitForFunction(() => [...document.querySelectorAll('p[role="status"]')].some((p) => p.textContent === 'EVERY SOURCE HAS ANSWERED.'));
const lane = (page, state) => page.waitForSelector(`[data-web-lane="${state}"]`);
/** Where MEDIA's own first cards stand, against the top of what scrolls. */
const mediaTops = (page) => page.evaluate(() => [...document.querySelectorAll('ul[aria-label^="Results"] > li')].slice(0, 6).map((li) => Math.round(li.getBoundingClientRect().top)));
const same = (a, b) => a.length > 0 && a.length === b.length && a.every((top, n) => Math.abs(top - b[n]) <= 1);
const fits = (page) => page.evaluate(() => { const pane = document.querySelector('[data-scroll-pane="page"]'); return document.documentElement.scrollWidth <= window.innerWidth + 1 && (pane === null || pane.scrollWidth <= pane.clientWidth + 1); });
/** Everything in each SITE picture stands inside it. */
const whole = (page) => page.evaluate(() => [...document.querySelectorAll('[data-web-lane] [data-card-thumb]')].every((thumb) => { const t = thumb.getBoundingClientRect(); return [...thumb.querySelectorAll('[data-site-mark], [data-site-label], [data-site-open]')].every((part) => { const p = part.getBoundingClientRect(); return p.top >= t.top && p.bottom <= t.bottom && p.left >= t.left && p.right <= t.right; }); }));
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 82 }); };

const PARTS = {
  async key(browser) {
    const check = say('the key');
    const { context, page, log } = await open(browser);
    await page.goto(`${BASE}/media?q=moog`);
    await settled(page);
    check(log.web.length === 0 && (await page.locator('[data-web-lane]').count()) === 0, 'off by default: a search asks the web nothing');
    check((await page.locator('[data-web-key]').getAttribute('aria-pressed')) === 'false' && (await page.locator('[data-chip="web"]').count()) === 0, 'the key is up and there is no chip');
    const media = log.media;
    log.hold();
    await page.locator('[data-web-key]').click();
    await lane(page, 'asking');
    const before = await mediaTops(page);
    log.letGo();
    await lane(page, 'found');
    check(log.web.length === 1 && log.web[0].method === 'POST' && log.web[0].search === '' && log.web[0].body === '{"q":"moog"}' && log.web[0].auth === null, `pressed: one question, the words alone (${log.web.length}: ${log.web[0]?.body})`);
    check(log.media === media, 'MEDIA\'s own search is not asked again');
    check(new URL(page.url()).searchParams.get('web') === '1', `the address says web=1 (${new URL(page.url()).search})`);
    check(same(before, await mediaTops(page)), 'no MEDIA card moved when the web answered');
    const facts = await page.evaluate(() => {
      const box = (li) => li.getBoundingClientRect();
      const sites = [...document.querySelectorAll('[data-web-lane] li')];
      const media = [...document.querySelectorAll('ul[aria-label^="Results"] > li')];
      const first = sites[0];
      return { sites: sites.map((li) => [Math.round(box(li).width), Math.round(box(li).height)].join('x')), media: media.map((li) => [Math.round(box(li).width), Math.round(box(li).height)].join('x')), mark: first.querySelector('[data-site-mark]').textContent, label: first.querySelector('[data-site-label]').textContent, title: first.querySelector('[data-card-title]').textContent, words: first.querySelector('[data-card-words]').textContent, imgs: first.querySelectorAll('img').length, stolen: window.stolen ?? null, queue: document.querySelectorAll('[data-web-lane] [data-queue-hover]').length };
    });
    check(new Set([...facts.sites, ...facts.media]).size === 1, `every SITE card is the size of every MEDIA card (${[...new Set(facts.sites)]} against ${[...new Set(facts.media)]})`);
    check(facts.mark === 'www' && facts.label === 'SITE' && facts.words.includes('synth.museum'), `www, SITE and the site's name (${facts.mark} / ${facts.label} / ${facts.words})`);
    check(facts.title === SITES[0].title && facts.imgs === 0 && facts.stolen === null, 'markup in a title is shown as words, never run');
    check(facts.queue === 0 && (await whole(page)), 'no queue key, and OPEN IN BROWSER stands whole inside the picture');
    await shot(page, 'web-on-1440-dark');
    await page.locator('[data-web-lane] [data-card-dots]').first().click();
    const menu = await page.locator('[data-web-lane] [data-row-more]').innerText();
    check(menu.includes('OPEN IN BROWSER') && menu.includes('⋯') && menu.includes(SITES[0].address) && !/QUEUE/.test(menu), 'the dots open its keys, what it says and its address, and no queue');
    check(await page.evaluate(() => { const box = document.querySelector('[data-web-lane] [data-site-address]').getBoundingClientRect(); return [0.02, 0.3, 0.5].every((part) => document.elementFromPoint(box.left + box.width * part, box.top + box.height / 2)?.hasAttribute('data-site-address')); }), 'nothing of the card shows through the open menu');
    await shot(page, 'web-dots-1440-dark');
    await page.locator('[data-web-lane] [data-row-more] [data-feedback-key] button').first().click();
    await page.locator('[data-feedback-menu] >> text=NOT FOR ME').click();
    await page.waitForFunction(() => !document.querySelector('[data-web-lane]').textContent.includes('synth.museum'));
    check(same(before, await mediaTops(page)), 'NOT FOR ME takes the page out and nothing under it moves');
    await page.locator('[data-web-all]').click();
    check((await page.locator('[data-web-lane] li').count()) === 13 && log.web.length === 1, 'SHOW ALL lays out the rest and asks nothing more');
    check(!log.outside.some((url) => /synth\.museum|site\d+\.org/.test(url)), 'no page that was found has been fetched');
    await context.close();
  },
  async open(browser) {
    const check = say('opening');
    const { context, page, log } = await open(browser);
    await page.goto(`${BASE}/media?q=moog&web=1`);
    await lane(page, 'found');
    await settled(page);
    check(log.web.length === 1, `an address with web=1 opens with WEB on (${log.web.length} asked)`);
    await page.locator('[data-web-lane] [data-site-open]').first().click();
    await page.waitForURL(/\/browser/, { timeout: 60_000 });
    const address = await page.waitForFunction((want) => [...document.querySelectorAll('[data-seeing-address], input')].some((box) => box.value === want), SITES[0].address, { timeout: 30_000 }).then(() => true, () => false);
    check(address, 'OPEN IN BROWSER: BROWSER has that page\'s address');
    check(log.pages === 0, 'in the same tab');
    await shot(page, 'web-opened-in-browser-1440-dark');
    const media = log.media;
    await page.goBack();
    await lane(page, 'found');
    await page.waitForTimeout(500);
    check(log.web.length === 1 && log.media === media, `coming back shows it as it was, with nothing asked (${log.web.length})`);
    // NOT FOR ME is kept: said here, the page is still gone after a reload.
    await page.locator('[data-web-lane] [data-card-dots]').first().click();
    await page.locator('[data-web-lane] [data-row-more] [data-feedback-key] button').first().click();
    await page.locator('[data-feedback-menu] >> text=NOT FOR ME').click();
    await page.waitForFunction(() => !document.querySelector('[data-web-lane]').textContent.includes('synth.museum'));
    await page.waitForTimeout(300);
    await page.reload();
    await lane(page, 'found');
    const gone = await page.waitForFunction(() => !document.querySelector('[data-web-lane="found"]').textContent.includes('synth.museum'), null, { timeout: 8000 }).then(() => true, () => false);
    check(gone, 'NOT FOR ME is remembered: the page stays away after a reload');
    // The same for an address longer than the history keeps (it is first now).
    await page.locator('[data-web-lane] [data-card-dots]').first().click();
    await page.locator('[data-web-lane] [data-row-more] [data-feedback-key] button').first().click();
    await page.locator('[data-feedback-menu] >> text=NOT FOR ME').click();
    await page.waitForFunction(() => !document.querySelector('[data-web-lane]').textContent.includes('site1.org'));
    await page.waitForTimeout(300);
    await page.reload();
    await lane(page, 'found');
    const longGone = await page.waitForFunction(() => { const row = document.querySelector('[data-web-lane="found"]').textContent; return row.includes('site2.org') && !row.includes('site1.org'); }, null, { timeout: 8000 }).then(() => true, () => false);
    check(longGone, 'NOT FOR ME is remembered for an address over 300 characters too');
    log.web.length = 1;
    await page.locator('[data-chip="web"]').click();
    await page.waitForSelector('[data-web-lane]', { state: 'detached' });
    check(!new URL(page.url()).searchParams.has('web') && new URL(page.url()).searchParams.get('q') === 'moog', `the chip takes WEB off and keeps the words (${new URL(page.url()).search})`);
    await page.fill('#web-search', 'theremin');
    await page.keyboard.press('Enter');
    await settled(page);
    await page.waitForTimeout(400);
    check(log.web.length === 1, 'off, a new search asks the web nothing');
    await page.locator('[data-web-key]').click();
    await lane(page, 'found');
    await page.fill('#web-search', 'ondes martenot');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('[data-web-lane="found"]') !== null && location.search.includes('ondes'));
    await page.waitForTimeout(400);
    check(log.web.at(-1).body === '{"q":"ondes martenot"}' && new URL(page.url()).searchParams.get('web') === '1', 'on, a new search asks for its own words and the address keeps web=1');
    const asked = log.web.length;
    // Not `looksLikeLink`'s kind of link, so MEDIA takes it for words: the web must not.
    await page.fill('#web-search', 'myserver.private.net/reset?token=abc123');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-web-line]');
    await page.waitForTimeout(400);
    check(log.web.length === asked && (await page.locator('[data-web-line]').innerText()).includes('NOT AN ADDRESS'), 'a pasted address is never sent, and it says so');
    await page.fill('#web-search', 'moog type:video');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('[data-web-line]')?.textContent.includes('WHAT KIND'));
    await page.waitForTimeout(400);
    check(log.web.length === asked && (await page.locator('[data-web-line]').innerText()).includes('WHAT KIND'), 'a filter no web page can answer: not asked, and it says so');
    await page.fill('#web-search', 'moog dur:short');
    await page.keyboard.press('Enter');
    const byLength = await page.waitForFunction(() => document.querySelector('[data-web-line]')?.textContent.includes('LENGTH'), null, { timeout: 8000 }).then(() => true, () => false);
    await page.waitForTimeout(400);
    check(byLength && log.web.length === asked, `under a LENGTH filter the web is not asked, and it says so (${log.web.length - asked})`);
    log.web.length = asked;
    await page.locator('[data-chips-clear]').click();
    await page.waitForSelector('[data-web-line]', { state: 'detached' });
    await page.waitForTimeout(400);
    check(log.web.length === asked && (await page.locator('[data-web-key]').getAttribute('aria-pressed')) === 'false' && (await page.inputValue('#web-search')) === 'moog', 'CLEAR ALL takes WEB off with the rest, the words kept');
    await page.locator('[data-web-key]').click();
    await lane(page, 'found');
    await page.locator('[data-reset-filters]').click();
    await page.waitForSelector('[data-web-lane]', { state: 'detached' });
    check((await page.locator('[data-web-key]').getAttribute('aria-pressed')) === 'false', 'RESET FILTERS takes it off too');
    await context.close();
  },
  async back(browser) {
    const check = say('coming back');
    const { context, page, log } = await open(browser);
    const go = async (path) => {
      await page.evaluate((href) => document.querySelector(`a[href="${href}"]`).click(), path);
      await page.waitForURL((url) => url.pathname === path, { timeout: 90_000 });
    };
    await page.goto(`${BASE}/media?web=1`);
    await page.waitForSelector('[data-web-line]');
    for (const typed of ['site.net/reset?token=abc', 'reset?token=abc123']) {
      await page.fill('#web-search', typed);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('[data-web-line]')?.textContent.includes('NOT AN ADDRESS'), null, { timeout: 15_000 }).catch(() => {});
      await settled(page);
      await page.waitForTimeout(400);
      check(log.web.length === 0, `${typed}: searched, the web is not asked (${log.web.map((each) => each.body)})`);
      await page.fill('#web-search', '');
      await go('/forum');
      await page.waitForTimeout(400);
      await go('/media');
      await page.waitForSelector('[data-web-key][aria-pressed="true"]');
      await page.waitForTimeout(1200);
      const box = await page.inputValue('#web-search');
      const kept = (await mediaTops(page)).length > 0;
      check(box === '' && kept, `${typed}: come back to, the box is empty and the search is still on the screen`);
      check(log.web.length === 0, `${typed}: cleared, left and come back to, still not asked (${log.web.map((each) => each.body)})`);
      await page.locator('[data-web-key]').click();
      await page.locator('[data-web-key]').click();
      await page.waitForTimeout(600);
      check(log.web.length === 0, `${typed}: WEB pressed off and on, still not asked (${log.web.length})`);
      log.web.length = 0;
    }
    // The other way round: words searched still go out once the box has been cleared.
    await page.fill('#web-search', 'who made the moog?');
    await page.keyboard.press('Enter');
    await lane(page, 'found');
    check(log.web.length === 1 && log.web[0].body === '{"q":"who made the moog"}', `a question is asked (${log.web[0]?.body})`);
    await context.close();
  },
  async outcomes(browser) {
    const words = { none: 'NO WEB PAGES FOUND FOR "MOOG"', busy: 'IS BUSY', slow: 'TOOK TOO LONG', minute: 'TOO MANY WEB SEARCHES', down: 'DID NOT ANSWER' };
    const states = { none: 'none', busy: 'busy', slow: 'slow', minute: 'minute', down: 'failed' };
    const check = say('outcomes');
    const { context, page, log } = await open(browser);
    log.answer = 'none';
    log.hold();
    await page.goto(`${BASE}/media?q=moog&web=1`);
    await settled(page);
    check((await page.locator('[data-web-lane="asking"]').count()) === 1 && (await mediaTops(page)).length > 0, 'MEDIA\'s results are all there while the web is still being asked');
    await page.waitForFunction(() => document.querySelector('[data-web-says]')?.textContent.includes('STILL ASKING'));
    check(true, 'a slow one says STILL ASKING THE WEB');
    const before = await mediaTops(page);
    await shot(page, 'web-asking-1440-dark');
    log.letGo();
    await lane(page, 'none');
    check(same(before, await mediaTops(page)) && (await page.locator('[data-web-says]').innerText()).includes(words.none), 'nothing found: said in its own words, no card moved');
    for (const how of ['busy', 'slow', 'minute', 'down']) {
      log.answer = how;
      await page.locator('[data-web-key]').click();
      await page.waitForSelector('[data-web-lane]', { state: 'detached' });
      await page.fill('#web-search', how === 'busy' ? 'moog one' : `moog ${how}`);
      await page.keyboard.press('Enter');
      await settled(page);
      await page.locator('[data-web-key]').click();
      await lane(page, states[how]);
      const said = await page.locator('[data-web-says]').innerText();
      check(said.includes(words[how]) && said.includes('TRY AGAIN') && (await mediaTops(page)).length > 0, `${how}: ${said.split('\n')[0]}`);
      if (how === 'busy') await shot(page, 'web-busy-1440-dark');
    }
    const failedAt = log.web.length;
    await page.locator('form[role="search"] button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('[data-web-lane="failed"]') !== null);
    await page.waitForTimeout(600);
    check(log.web.length === failedAt + 1, 'SEARCH pressed again asks a failed web search again, once');
    await settled(page);
    const still = await mediaTops(page);
    log.answer = 'few';
    await page.locator('[data-web-retry]').click();
    await lane(page, 'found');
    check((await page.locator('[data-web-lane] li').count()) === 1 && same(still, await mediaTops(page)), 'TRY AGAIN asks again; one page found keeps the row\'s height');
    await context.close();
  },
  async views(browser) {
    const check = say('views');
    await Promise.all(
      [
        { name: 'signal grid 1920, signed out', theme: 'signal', size: [1920, 1080], signedIn: false, shot: 'web-on-1920-signal' },
        { name: 'list', view: 'list', shot: 'web-list-1440-dark' },
        { name: 'dense', view: 'dense' },
        { name: 'large', view: 'large' },
        { name: 'editorial', view: 'editorial' },
        { name: 'shelves 1280', view: 'shelves', size: [1280, 800] },
        { name: 'a narrow window, 760 wide', size: [760, 900], shot: 'web-on-760-dark' },
        { name: '390 wide', size: [390, 844], mobile: true, shot: 'web-on-390-dark' },
      ].map(async (setup) => {
        const { context, page, log } = await open(browser, setup);
        log.hold();
        await page.goto(`${BASE}/media?q=moog&web=1${setup.view ? `&view=${setup.view}` : ''}`);
        await settled(page);
        const asking = (await page.locator('[data-web-lane="asking"]').count()) === 1;
        await page.waitForTimeout(300);
        const before = await mediaTops(page);
        log.letGo();
        await lane(page, 'found');
        await page.waitForTimeout(300);
        const after = await mediaTops(page);
        check(asking && same(before, after), `${setup.name}: nothing moves when the web answers (${before[0]} then ${after[0]})`);
        check(await fits(page), `${setup.name}: no sideways scroll`);
        check(await whole(page), `${setup.name}: www, SITE and the key stand whole in the picture`);
        if (setup.signedIn === false) {
          await page.locator('[data-web-lane] [data-card-dots]').first().click();
          check((await page.locator('[data-web-lane] [data-row-more]').innerText()).includes('OPEN IN BROWSER'), 'signed out, the dots still open');
          await page.locator('[data-web-lane] [data-card-dots]').first().click();
        }
        if (setup.shot) await shot(page, setup.shot);
        await context.close();
      }),
    );
  },
  async lists(browser) {
    const check = say('other lists');
    const { context, page, log } = await open(browser);
    await page.goto(`${BASE}/media?home=later&web=1`);
    await page.waitForSelector('[data-web-line]');
    check((await page.locator('[data-web-line]').innerText()).includes('NOT FOR THIS LIST') && log.web.length === 0, 'on WATCH LATER the key says why nothing shows, and asks nothing');
    await context.close();
  },
  async keyboard(browser) {
    const check = say('keyboard');
    const { context, page } = await open(browser);
    await page.goto(`${BASE}/media?q=moog&web=1`);
    await lane(page, 'found');
    await settled(page);
    await page.waitForTimeout(500);
    await page.locator('[data-web-lane] li').first().focus();
    await page.keyboard.press('ArrowRight');
    check(await page.evaluate(() => document.activeElement === document.querySelectorAll('[data-web-lane] li')[1]), 'the arrows move from one SITE card to the next');
    await page.keyboard.press('Enter');
    check(await page.evaluate(() => document.activeElement?.hasAttribute('data-site-open')), 'Enter goes to OPEN IN BROWSER');
    await page.keyboard.press('Escape');
    check(await page.evaluate(() => document.activeElement === document.querySelectorAll('[data-web-lane] li')[1]), 'Esc comes back to the card');
    await context.close();
  },
};

(async () => {
  // Built on its first asking: done once here, outside every limit.
  await Promise.all(['/media', '/browser'].map((path) => fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text())));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || findChrome(), headless: true });
  const parts = Object.entries(PARTS).filter(([name]) => ONLY === null || ONLY.split(',').includes(name));
  // Two at a time: each has a page of its own and shares nothing.
  const next = async () => {
    for (let part = parts.shift(); part; part = parts.shift()) {
      const [name, run] = part;
      await run(browser).catch((error) => say(name)(false, `stopped: ${String(error.message).split('\n')[0]}`));
    }
  };
  await Promise.all([next(), next()]);
  await browser.close();
  console.log(failed === 0 ? 'ok: WEB key, every claim holds' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})();
