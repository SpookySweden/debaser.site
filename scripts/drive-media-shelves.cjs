/*
 * MEDIA's SHELVES view (MEDIA redesign piece 5) on a local dev server with mock data (Temp/run-mock-drive.cjs):
 *   node Temp/run-mock-drive.cjs scripts/drive-media-shelves.cjs [--shots Temp/shots/shelves]
 * Luke's own setup (the installed Edge app at about 80%: a page 2400 x 1290 at device scale 0.8, signed in, theme SIGNAL),
 * then a phone 390 wide:
 *   1. /media?view=shelves draws one big pick (a LARGE card) and named rows of GRID cards, every card once on the page;
 *   2. the rows scroll sideways inside themselves and the page never does; the keys stand at one height along a row;
 *   3. by keyboard alone (desktop): Tab reaches a row as one stop, the arrows go along it and scroll it, DOWN goes to the next
 *      row, Enter goes into a card's keys and Esc comes back, Tab goes on to the next row;
 *   4. the ► key scrolls its row; NEXT PICK changes only the big card;
 *   5. signed out: SIGN IN FOR PICKED FOR YOU and a NEW HERE row, no PICKED FOR YOU.
 * Pictures from outside sites are answered here with a plain grey stand-in, so nothing outside is asked.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const SHOTS = opt('--shots', null);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const stand = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#778"/></svg>`;

/** The mock's hidden test person, signed in through this browser's own storage, with a little history (drive-media-feed.cjs). */
function seed({ signedIn, now }) {
  try {
    window.localStorage.setItem('debaser.site.theme.v3', 'signal');
    window.localStorage.setItem('debaser.lost-account.never.v1', '1');
    window.localStorage.setItem('debaser.tour.v2', 'skipped');
    window.localStorage.removeItem('debaser.media.view.v1');
    if (!signedIn) return;
    const person = 'mock-test-account';
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }));
    const at = (days) => new Date(now - days * 86_400_000).toISOString();
    window.localStorage.setItem(
      'debaser.history.mock.v1',
      JSON.stringify([
        { kind: 'media', ref: 'internet_archive:principlesofscientificmanagement_2610_librivox', title: 'The Principles of Scientific Management', maker: 'Mock Creator', words: ['management', 'audiobook'], action: 'played', firstAt: at(1), lastAt: at(1) },
        { kind: 'media', ref: 'youtube:drive-quantum', title: 'Why quantum mechanics is strange', maker: 'Mock Channel', words: [], action: 'finished', firstAt: at(3), lastAt: at(2) },
      ]),
    );
  } catch {}
}

const read = (page) =>
  page.evaluate(() => {
    const pane = document.querySelector('[data-scroll-pane="page"]');
    const strips = [...document.querySelectorAll('[data-shelf-row]')];
    const ids = [...document.querySelectorAll('[data-shelves] p[id^="web-row-"]')].map((p) => p.id);
    const keyTops = (strip) =>
      [...strip.querySelectorAll(':scope > li')]
        .map((li) => li.querySelector('[data-row-keys]'))
        .filter((keys) => keys !== null && keys.getBoundingClientRect().width > 0)
        .map((keys) => Math.round(keys.getBoundingClientRect().top));
    return {
      address: window.location.search,
      billboard: document.querySelectorAll('[data-shelf-billboard] li[data-view="large"]').length,
      kicker: document.querySelector('[data-billboard-kicker]')?.textContent ?? '',
      pickTitle: document.querySelector('[data-shelf-billboard] [data-card-title]')?.textContent ?? '',
      titles: [...document.querySelectorAll('[data-shelf] h2')].map((h) => h.textContent),
      cards: strips.map((strip) => strip.querySelectorAll(':scope > li').length),
      gridCards: strips.every((strip) => [...strip.querySelectorAll(':scope > li[data-view]')].every((li) => li.getAttribute('data-view') === 'grid')),
      stripsScroll: strips.map((strip) => getComputedStyle(strip).overflowX),
      wider: strips.filter((strip) => strip.scrollWidth > strip.clientWidth + 1).length,
      oneLine: strips.every((strip) => new Set([...strip.querySelectorAll(':scope > li')].map((li) => Math.round(li.getBoundingClientRect().top))).size <= 1),
      keysLevel: strips.every((strip) => {
        const tops = keyTops(strip);
        return tops.every((top) => Math.abs(top - tops[0]) <= 1);
      }),
      twice: ids.filter((id, at) => ids.indexOf(id) !== at),
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1 || (pane !== null && pane.scrollWidth > pane.clientWidth + 1),
      signIn: document.querySelector('[data-shelves-sign-in]') !== null,
      errors: [...document.querySelectorAll('[data-error-boundary], [data-crash]')].length,
    };
  });

/** Where the keyboard is: which row and which card of it, or what else. */
const focusAt = (page) =>
  page.evaluate(() => {
    const now = document.activeElement;
    const strip = now?.closest('[data-shelf-row]');
    if (!strip) return { where: now?.tagName ?? 'none', text: (now?.textContent ?? '').trim().slice(0, 30) };
    const cards = [...strip.querySelectorAll(':scope > li')];
    const card = cards.find((li) => li === now || li.contains(now));
    return { row: strip.getAttribute('data-shelf-row'), at: cards.indexOf(card), onCard: card === now, inKeys: card !== now && now.closest('[data-row-keys]') !== null, stops: cards.filter((li) => li.getAttribute('tabindex') === '0').length, scroll: Math.round(strip.scrollLeft), pageX: Math.round(window.scrollX) };
  });

(async () => {
  // The page is built on its first asking, which a busy machine can take minutes over: asked once here, outside every limit.
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  const setups = [
    { name: 'luke', size: [2400, 1290], scale: 0.8, mobile: false, signedIn: true },
    { name: '390', size: [390, 844], scale: 1, mobile: true, signedIn: true },
    { name: 'signed-out', size: [1440, 900], scale: 1, mobile: false, signedIn: false },
  ];
  for (const setup of setups) {
    console.log(`${setup.name} ${setup.size.join('x')} at ${setup.scale}${setup.signedIn ? ', signed in' : ', signed out'}, SIGNAL`);
    const session = await open({ size: setup.size, scale: setup.scale, mobile: setup.mobile });
    const { page } = session;
    await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: stand }).catch(() => {}) : route.abort().catch(() => {})));
    await page.addInitScript(seed, { signedIn: setup.signedIn, now: Date.now() });
    await goto(page, `${BASE}/media?view=shelves`, { settle: 1500, timeout: 120_000 });
    await page.waitForSelector('[data-shelf-row] > li', { timeout: 90_000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const facts = await read(page);
    console.log(`    rows: ${facts.titles.map((title, at) => `${title} (${facts.cards[at]})`).join(' / ') || 'none'}`);
    console.log(`    big pick: ${facts.kicker} / ${facts.pickTitle}`);
    check(new URLSearchParams(facts.address).get('view') === 'shelves', `the address keeps view=shelves (${facts.address || 'plain'})`);
    check(facts.billboard === 1, 'one big pick, drawn as a LARGE card');
    check(facts.titles.length >= 2, `named rows under it (${facts.titles.length})`);
    check(facts.gridCards && facts.cards.every((n) => n > 0), "the rows' cards are GRID cards, no row empty");
    check(facts.twice.length === 0, `every card once on the page${facts.twice.length ? ` (twice: ${facts.twice.join(', ')})` : ''}`);
    check(facts.oneLine && facts.stripsScroll.every((value) => value === 'auto'), 'each row is one line that scrolls sideways inside itself');
    check(facts.wider > 0, `at least one row holds more than it shows (${facts.wider} of ${facts.titles.length})`);
    check(!facts.sideways, 'the page itself never scrolls sideways');
    check(facts.keysLevel, 'the keys stand at one height along each row');
    if (setup.signedIn) check(facts.titles[0] === 'PICKED FOR YOU' && !facts.signIn, `signed in with a history: PICKED FOR YOU leads (${facts.titles[0]})`);
    else check(facts.signIn && facts.titles.includes('NEW HERE') && !facts.titles.includes('PICKED FOR YOU'), 'signed out: SIGN IN FOR PICKED FOR YOU, a NEW HERE row and no PICKED FOR YOU');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}.png`) });

    if (setup.name === 'luke') {
      // 3. The keyboard alone, from the big pick's NEXT PICK key.
      await page.locator('[data-next-pick]').focus();
      let at = await focusAt(page);
      for (let presses = 0; presses < 12 && at.row === undefined; presses += 1) {
        await page.keyboard.press('Tab');
        at = await focusAt(page);
      }
      const firstRow = at.row;
      check(at.row !== undefined && at.onCard && at.at === 0, `Tab reaches the first row's first card (${JSON.stringify(at)})`);
      check(at.stops === 1, `the row is one Tab stop (${at.stops})`);
      await page.keyboard.press('ArrowRight');
      at = await focusAt(page);
      check(at.row === firstRow && at.at === 1, `RIGHT goes to the next card (${at.at})`);
      for (let presses = 0; presses < 14 && at.scroll === 0; presses += 1) {
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(120);
        at = await focusAt(page);
      }
      check(at.scroll > 0 && at.pageX === 0, `the arrows scroll the row along, not the page (row at ${at.scroll}px, page at ${at.pageX}px)`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, 'shelves-luke-keys.png') });
      await page.keyboard.press('ArrowDown');
      at = await focusAt(page);
      check(at.row !== undefined && at.row !== firstRow && at.onCard, `DOWN goes to the next row (${at.row})`);
      const secondRow = at.row;
      await page.keyboard.press('Enter');
      at = await focusAt(page);
      check(at.inKeys, `Enter goes into the card's keys (${JSON.stringify(at)})`);
      await page.keyboard.press('Escape');
      at = await focusAt(page);
      check(at.onCard && at.row === secondRow, 'Esc comes back to the card');
      await page.keyboard.press('ArrowUp');
      at = await focusAt(page);
      check(at.row === firstRow, `UP goes back to the first row (${at.row})`);
      let next = await focusAt(page);
      for (let presses = 0; presses < 4 && (next.row === undefined || next.row === firstRow); presses += 1) {
        await page.keyboard.press('Tab');
        next = await focusAt(page);
      }
      check(next.row !== undefined && next.row !== firstRow && next.onCard, `Tab goes on to the next row, not along this one (${next.row})`);

      // 4. The pointer's keys.
      const scrollable = page.locator('[data-shelf]').filter({ has: page.locator('[data-shelf-row]') });
      const target = await page.evaluate(() => [...document.querySelectorAll('[data-shelf]')].findIndex((shelf) => {
        const strip = shelf.querySelector('[data-shelf-row]');
        return strip !== null && strip.scrollWidth > strip.clientWidth + 1;
      }));
      if (target >= 0) {
        const shelf = scrollable.nth(target);
        await shelf.locator('[data-shelf-row]').evaluate((strip) => strip.scrollTo({ left: 0 }));
        await shelf.locator('[data-shelf-on]').click();
        await page.waitForTimeout(900);
        const moved = await shelf.locator('[data-shelf-row]').evaluate((strip) => Math.round(strip.scrollLeft));
        check(moved > 0, `the ► key scrolls its row (${moved}px)`);
      }
      const before = await read(page);
      await page.locator('[data-next-pick]').click();
      await page.waitForTimeout(500);
      const after = await read(page);
      check(after.pickTitle !== before.pickTitle && /^TOP PICK 2 OF/.test(after.kicker), `NEXT PICK shows the next big pick (${after.kicker})`);
      check(JSON.stringify(after.titles) === JSON.stringify(before.titles) && JSON.stringify(after.cards) === JSON.stringify(before.cards), 'the rows stay as they were');
    }
    const errors = session.log.errors.filter((line) => !/ResizeObserver/.test(line));
    check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
    await close(session);
  }
  console.log(failed === 0 ? 'ok: MEDIA shelves' : `FAILED: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
})();
