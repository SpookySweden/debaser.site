/*
 * MEDIA's LENGTH, DATE and LICENCE filters in a browser (docs/lanes/filters-length-date.md), on mock data only: the
 * search route is answered here with made-up rows, and nothing outside this machine is reached.
 *   node Temp/run-mock-drive.cjs scripts/drive-media-attributes.cjs
 *
 *   1. a search with all four: the route is asked with them, and held rows are only those that fit or do not say
 *   2. a row that does not say is marked UNKNOWN; the chips, READ AS and the keys show the filters
 *   3. the LENGTH and LICENCE keys and SET DATES write the address; a chip takes one out
 *   4. since after until says nothing can match
 *   5. an old link has no chips of theirs and no marks; the stream (no words) is held too; 390 wide never scrolls sideways
 *   6. pages the filter empties, with more to fetch: two more read by themselves, then plain words and LOAD MORE; no
 *      word is seeded (the page, the phone and the MEDIA window)
 *   7. RECOMMENDED / DISCOVER (a made-up map): a LENGTH key narrows the list at once
 *   8. the MEDIA window holds its tagged rows to the filter
 *   9. SHELVES with a filter on (a held grid) and off
 * `--shots` keeps pictures in Temp/filters/.
 */
const { mkdirSync } = require('node:fs');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = args.includes('--shots') ? 'Temp/filters' : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

const CC = 'https://creativecommons.org/';
const row = (n, extra) => {
  const id = `made-up-${n}`;
  return { id: `internet_archive:${id}`, platform: 'internet_archive', externalId: id, kind: 'video', url: `https://archive.org/details/${id}`, canonicalUrl: `https://archive.org/details/${id}`, title: `MADE UP ${n}`, publishedAt: '2005-05-05T12:00:00.000Z', fetchedAt: '2026-12-01T00:00:00.000Z', alsoOn: [], ...extra };
};
const ROWS = [
  row('FITS', { durationSeconds: 60, licenseUrl: `${CC}licenses/by/4.0/` }),
  row('LONG', { durationSeconds: 5000, licenseUrl: `${CC}licenses/by/4.0/` }),
  row('LATE', { durationSeconds: 60, licenseUrl: `${CC}licenses/by/4.0/`, publishedAt: '2020-01-01T12:00:00.000Z' }),
  row('SILENT', {}),
];

const settle = async (page) => {
  await page.waitForFunction(() => document.querySelector('[data-media-loading-cards]') === null, null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(1200);
};
const openFilters = async (page) => {
  if (await page.$('#media-options-panel[hidden]')) await page.click('[data-options-key]');
  if (await page.$('#media-filters-panel[hidden]')) await page.click('[data-filters-key]');
  await page.waitForTimeout(300);
};
const titles = (page) => page.$$eval('li[data-view] p[id^="web-row-"]', (nodes) => nodes.map((n) => n.textContent.trim()).filter((t) => t.startsWith('MADE UP')).sort());
const chips = (page) => page.$$eval('[data-chip]', (nodes) => nodes.map((n) => n.textContent.trim()));
const param = (page, name) => new URL(page.url()).searchParams.get(name);

(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  const session = await open({ size: [1440, 1000], reducedMotion: true });
  const { page } = session;
  const asked = [];
  let hollow = false;
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
  await page.route('**/api/web/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== '/api/web/search') return route.abort().catch(() => {});
    const provider = url.searchParams.get('provider');
    if (provider === 'internet_archive') asked.push(url.searchParams);
    if (hollow && provider === 'internet_archive') {
      // Only the fourth page has a row that fits; every earlier one is all too new.
      const at = Number(url.searchParams.get('cursor') ?? '1');
      const fits = at >= 4;
      const items = fits ? [row('FOUND', { publishedAt: '1980-05-05T12:00:00.000Z' })] : [row(`NEW${at}`, { publishedAt: `2020-01-0${at}T12:00:00.000Z` })];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items, statuses: [], nextCursor: fits ? null : String(at + 1) }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: provider === 'internet_archive' ? ROWS : [], statuses: [], nextCursor: null }) });
  });
  // The tagged catalogue: a made-up map for DISCOVER, and two tagged rows for a search.
  const tagged = (name, seconds) => {
    const { alsoOn, ...item } = row(name, { durationSeconds: seconds, title: `TAGGED ${name}`, licenseUrl: `${CC}licenses/by/4.0/` });
    return { ...item, words: [{ word: 'noise', claude: true, platform: false }] };
  };
  const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/api/tag-station/graph', (route) => route.fulfill(json({ tags: [], items: [tagged('BRIEF', 60), tagged('ENDLESS', 5000)].map((item) => ({ ...item, catalogue: true })), tagged: 10000 })));
  await page.route('**/api/tag-station/more**', (route) => {
    const searched = new URL(route.request().url()).searchParams.has('q');
    return route.fulfill(json({ items: searched ? [tagged('SHORTONE', 60), tagged('LONGONE', 5000)] : [], next: null, files: 1, tags: [] }));
  });
  await page.addInitScript(() => {
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    localStorage.setItem('debaser.tour.v2', 'skipped');
  });
  const visit = async (url) => {
    await goto(page, `${BASE}${url}`, { settle: 3000, timeout: 90000 });
    await settle(page);
  };

  await visit('/media?q=made&in=internet-archive&dur=short&since=2001&until=2010&lic=cc');
  await openFilters(page);
  const sent = asked.at(-1);
  check(sent !== undefined && ['dur', 'since', 'until', 'lic'].map((key) => sent.get(key)).join(',') === 'short,2001,2010,cc', 'the search route is asked with all four');
  check(JSON.stringify(await titles(page)) === JSON.stringify(['MADE UP FITS', 'MADE UP SILENT']), `held rows: the one that fits and the one that does not say (${(await titles(page)).join(', ')})`);
  const marks = await page.$$eval('[data-unknown-mark]', (nodes) => nodes.map((n) => n.textContent));
  check(JSON.stringify(marks) === JSON.stringify(['LENGTH, LICENCE UNKNOWN']), `only the silent row is marked (${marks.join(' | ')})`);
  check(await page.$eval('[data-unknown-mark]', (n) => n.getClientRects().length > 0 && n.getBoundingClientRect().right <= n.closest('li').getBoundingClientRect().right + 1), 'the mark is visible, inside its card');
  const chipsNow = await chips(page);
  check(['LENGTH SHORT ×', 'SINCE 2001 ×', 'UNTIL 2010 ×', 'LICENCE CREATIVE COMMONS ×'].every((c) => chipsNow.includes(c)), `a chip each (${chipsNow.join(', ')})`);
  const readAs = await page.$eval('[data-read-as]', (n) => n.textContent);
  check(readAs.includes('SHORT (UNDER 4 MIN)') && readAs.includes('SINCE 2001') && readAs.includes('CREATIVE COMMONS'), `READ AS (${readAs})`);
  const pressed = await page.$$eval('[data-attribute-key][aria-pressed="true"]', (nodes) => nodes.map((n) => `${n.getAttribute('data-attribute-key')} ${n.textContent}`));
  check(JSON.stringify(pressed) === JSON.stringify(['dur:short SHORT 1', 'lic:cc CREATIVE COMMONS 1']), `the keys in use, counting only the row that says (${pressed.join(' | ')})`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/filters-on.png` });

  await page.click('[data-attribute-key="dur:any"]');
  await settle(page);
  check(param(page, 'dur') === null && param(page, 'lic') === 'cc', 'LENGTH ANY takes dur out of the address, the rest stay');
  check((await titles(page)).includes('MADE UP LONG'), 'and the long one is back');
  await page.click('[data-chip="since"]');
  await settle(page);
  check(param(page, 'since') === null && param(page, 'until') === '2010', 'the SINCE chip takes only since');
  await page.fill('[data-attribute-dates] input[name="since"]', '2015');
  await page.fill('[data-attribute-dates] input[name="until"]', '');
  await page.click('[data-attribute-set]');
  await settle(page);
  check(param(page, 'since') === '2015' && param(page, 'until') === null, 'SET DATES writes since and clears an emptied until');
  check(JSON.stringify(await titles(page)) === JSON.stringify(['MADE UP LATE']), `held to the new date (${(await titles(page)).join(', ')})`);
  await page.click('[data-attribute-key="lic:pd"]');
  await settle(page);
  check(param(page, 'lic') === 'pd', 'a LICENCE key writes lic');

  await visit('/media?q=made&in=internet-archive&since=2010&until=2001');
  const nothing = await page.getByText('NOTHING CAN MATCH: SINCE IS AFTER UNTIL.').count();
  check(nothing === 1 && (await titles(page)).length === 0, 'since after until: said so, no rows');

  await visit('/media?q=made&in=internet-archive');
  check((await chips(page)).every((c) => !/LENGTH|SINCE|UNTIL|LICENCE/.test(c)) && (await page.$('[data-unknown-mark]')) === null && (await titles(page)).length === 4, 'an old link: every row, no marks, no chips of theirs');

  // No words: the saved stream (the mock's own rows), held by the same rule.
  await visit('/media?since=2099');
  check((await page.getByText('NOTHING CAN MATCH: SINCE IS LATER THAN TODAY.').count()) === 1, 'a since in the future says so');
  await visit('/media?type=audio&lic=pd');
  const stream = await page.$$eval('li[data-view]', (nodes) => ({ rows: nodes.length, marked: nodes.filter((n) => n.querySelector('[data-unknown-mark]') !== null).length }));
  check(stream.rows > 0 && stream.marked > 0 && stream.marked < stream.rows, `the stream is held too: ${stream.rows} rows, ${stream.marked} marked unknown`);
  // The mock's two podcast episodes are BY-SA: they say a licence, and it is not public domain.
  const podcasts = await page.$$eval('li[data-view] p[id^="web-row-"]', (nodes) => nodes.map((n) => n.textContent).filter((t) => /real podcast episode/.test(t)));
  check(podcasts.length === 0, `a row that says and does not match is gone from the stream (${podcasts.length} podcast rows)`);

  // Pages the filter empties, with more to fetch. (The dev server's page asks its first page twice, so pages are counted, not asks.)
  const pages = () => [...new Set(asked.map((params) => params.get('cursor') ?? '1'))].join(',');
  hollow = true;
  const waitFor = async (selector) => page.waitForSelector(selector, { timeout: 8000 }).catch(() => null);
  const moreButton = 'button:has-text("LOAD MORE")';
  for (const [url, what] of [['/media?q=made&in=internet-archive&until=1990', 'a search'], ['/media?q=made&in=internet-archive&until=1990&sort=newest', 'a search by date'], ['/media?until=1990', 'no words']]) {
    asked.length = 0;
    await visit(url);
    await page.waitForTimeout(3000);
    const words = new Set(asked.map((params) => params.get('q')));
    check(pages() === '1,2,3' && words.size === 1, `${what}: the first page and two more, one word (pages ${pages()}, ${[...words].join(', ')})`);
    check((await page.getByText('THERE ARE MORE: PRESS LOAD MORE.').count()) === 1 && (await page.getByText(/NOTHING (ELSE )?MATCHES|NOTHING HERE MATCHES|NOTHING TO SHOW/).count()) === 0, `${what}: says there are more, never that nothing matches`);
    const button = await waitFor(moreButton);
    check(button !== null, `${what}: LOAD MORE is offered`);
    if (button !== null) {
      await button.click();
      await page.waitForTimeout(2500);
      check(JSON.stringify(await titles(page)) === JSON.stringify(['MADE UP FOUND']), `${what}: and it reads on (${(await titles(page)).join(', ')})`);
    }
  }

  // The phone's screen and the MEDIA window share the rule.
  asked.length = 0;
  await page.context().addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
  await goto(page, `${BASE}/m/media?q=made&in=internet-archive&until=1990`, { settle: 8000, timeout: 90000 });
  check(pages() === '1,2,3' && (await page.getByText('THERE ARE MORE: PRESS LOAD MORE.').count()) === 1 && (await page.$('.phone-media-load')) !== null, `the phone: two more pages, then the words and LOAD MORE (pages ${pages()})`);
  await page.context().clearCookies({ name: 'debaser-layout' });
  await goto(page, `${BASE}/forum?mediawin=1`, { settle: 5000, timeout: 90000 });
  await waitFor('[data-media-window-search] input');
  await page.waitForTimeout(3000);
  asked.length = 0;
  await page.fill('[data-media-window-search] input', 'made in:internet-archive until:1990');
  await page.press('[data-media-window-search] input', 'Enter');
  await page.waitForTimeout(8000);
  check(pages() === '1,2,3' && (await page.getByText('THERE ARE MORE: PRESS LOAD MORE.').count()) === 1 && (await page.$('[data-media-window-more="list"]')) !== null, `the window: two more pages and no more by itself (pages ${pages()})`);
  hollow = false;

  // The window's tagged rows.
  await page.fill('[data-media-window-search] input', 'made dur:short');
  await page.press('[data-media-window-search] input', 'Enter');
  await waitFor('[data-media-window] [data-catalogue-finds]');
  await page.waitForTimeout(2000);
  const inWindow = await page.$eval('[data-media-window]', (n) => n.textContent);
  check(inWindow.includes('TAGGED SHORTONE') && !inWindow.includes('TAGGED LONGONE'), 'the window: tagged rows are held to LENGTH');

  // DISCOVER narrows at once.
  await visit('/media?list=discover');
  await waitFor('ul[aria-label="Discover"]');
  const listed = () => page.$$eval('ul[aria-label="Discover"] li[data-view] p[id^="web-row-"]', (nodes) => nodes.map((n) => n.textContent.trim()).sort());
  check(JSON.stringify(await listed()) === JSON.stringify(['TAGGED BRIEF', 'TAGGED ENDLESS']), `DISCOVER: both made-up rows (${(await listed()).join(', ')})`);
  await openFilters(page);
  await page.click('[data-attribute-key="dur:short"]');
  await page.waitForTimeout(800);
  check(JSON.stringify(await listed()) === JSON.stringify(['TAGGED BRIEF']), `DISCOVER: SHORT narrows it at once (${(await listed()).join(', ')})`);

  // SHELVES lays out the unfiltered feed only: with a filter on the same rows are held, as a grid.
  await visit('/media?view=shelves&type=audio&lic=pd');
  const filtered = await page.$$eval('li[data-view] p[id^="web-row-"]', (nodes) => nodes.map((n) => n.textContent));
  check((await page.$('[data-shelves]')) === null && filtered.length > 0 && !filtered.some((title) => /real podcast episode/.test(title)), `SHELVES with a filter on: a held grid (${filtered.length} rows)`);
  await visit('/media?view=shelves');
  check((await page.$('[data-shelves]')) !== null && (await page.$('[data-unknown-mark]')) === null, 'SHELVES with it off: the shelves, no marks');

  await page.setViewportSize({ width: 390, height: 800 });
  await visit('/media?q=made&in=internet-archive&dur=short&lic=cc');
  await openFilters(page);
  const over = await page.evaluate(() => {
    const pane = document.querySelector('[data-scroll-pane="page"]');
    return pane.scrollWidth - pane.clientWidth;
  });
  check(over <= 1, `390 wide: no sideways scroll (${over})`);
  await close(session);
  console.log(failed === 0 ? 'ALL PASSED' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})();
