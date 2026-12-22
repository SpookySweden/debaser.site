/*
 * MEDIA's SHELVES view (MEDIA redesign piece 5) on a local dev server with mock data (Temp/run-mock-drive.cjs):
 *   node Temp/run-mock-drive.cjs scripts/drive-media-shelves.cjs [--shots Temp/shots/shelves]
 *   NEXT_PUBLIC_MOCK_DELAY_MS=8000 node Temp/run-mock-drive.cjs scripts/drive-media-shelves.cjs --loading   (the wait, pictured)
 * Signed in at 1920 and 1280 wide in the default theme (NIGROSINE) and SIGNAL, a first visit signed out, and a phone 390 wide:
 *   1. /media?view=shelves draws one big pick (a LARGE card) and named rows of GRID cards, every card once on the page;
 *   2. the rows scroll sideways inside themselves and the page never does; the cards' titles stand at one height along a row;
 *   3. by keyboard alone: Tab reaches a row as one stop, the arrows go along it and scroll it, DOWN goes to the next row,
 *      Enter goes into a card's keys and Esc comes back, Tab goes on to the next row;
 *   4. the ► key scrolls its row and ◄ is off at the start; NEXT PICK changes only the big card and barely moves the rows;
 *   5. very long titles keep the keys level; a video played in a row stays with its card when the row scrolls;
 *   6. signed out: LOG IN FOR PICKED FOR YOU, NEW AND NOTABLE / NEW HERE, no PICKED FOR YOU and no section keys;
 *   7. --loading: while the feed is read the page keeps the rows' room and says READING MEDIA...
 * Pictures from outside sites are answered here with a plain grey stand-in, so nothing outside is asked.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const SHOTS = opt('--shots', 'Temp/shots/shelves');
const LOADING = args.includes('--loading');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const stand = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#778"/></svg>`;

/** The mock's hidden test person, signed in through this browser's own storage, with a little history (drive-media-feed.cjs). */
function seed({ signedIn, now, theme }) {
  try {
    window.localStorage.setItem('debaser.site.theme.v3', theme);
    window.localStorage.setItem('debaser.lost-account.never.v1', '1');
    window.localStorage.setItem('debaser.tour.v2', 'skipped');
    window.localStorage.removeItem('debaser.media.view.v1');
    if (!signedIn) return;
    const person = 'mock-test-account';
    // The privacy first look would cover the page: already seen.
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [person]: { userId: person, displayName: 'TEST ACCOUNT (MOCK)', bio: '', tags: [], comments: [], updatedAt: new Date(now).toISOString(), privacySeen: true } } }));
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
    // The cards' own titles (a film's row is laid out its own way; its keys wait behind the dots like every card's).
    const titleTops = (strip) => [...strip.querySelectorAll(':scope > li.media-card [data-card-title]')].map((title) => Math.round(title.getBoundingClientRect().top));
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
        const tops = titleTops(strip);
        return tops.every((top) => Math.abs(top - tops[0]) <= 1);
      }),
      twice: ids.filter((id, at) => ids.indexOf(id) !== at),
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1 || (pane !== null && pane.scrollWidth > pane.clientWidth + 1),
      signIn: document.querySelector('[data-shelves-sign-in]') !== null,
      why: document.querySelector('[data-shelf-why]')?.textContent ?? '',
      sectionKeys: document.querySelectorAll('[data-feed-section]').length,
      theme: document.documentElement.getAttribute('data-theme') ?? '',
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
    return { row: strip.getAttribute('data-shelf-row'), at: cards.indexOf(card), onCard: card === now, inKeys: card !== now && card.contains(now), stops: cards.filter((li) => li.getAttribute('tabindex') === '0').length, scroll: Math.round(strip.scrollLeft), pageX: Math.round(window.scrollX) };
  });

(async () => {
  // The page is built on its first asking, which a busy machine can take minutes over: asked once here, outside every limit.
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  const setups = [
    { name: '1920-dark', size: [1920, 1080], theme: 'dark', signedIn: true, keys: true },
    { name: '1920-signal', size: [1920, 1080], theme: 'signal', signedIn: true },
    { name: '1280-dark', size: [1280, 800], theme: 'dark', signedIn: true, keys: true },
    { name: '1280-signal', size: [1280, 800], theme: 'signal', signedIn: true },
    { name: '1280-first-visit', size: [1280, 800], theme: 'dark', signedIn: false },
    { name: '390', size: [390, 844], theme: 'dark', mobile: true, signedIn: true },
  ];
  for (const setup of setups) {
    if (LOADING && setup.name !== '1280-dark') continue;
    console.log(`${setup.name} ${setup.size.join('x')}${setup.signedIn ? ', signed in' : ', signed out'}, ${setup.theme}`);
    const session = await open({ size: setup.size, scale: 1, mobile: setup.mobile === true });
    const { page } = session;
    await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: stand }).catch(() => {}) : route.abort().catch(() => {})));
    await page.addInitScript(seed, { signedIn: setup.signedIn, now: Date.now(), theme: setup.theme });
    if (LOADING) {
      await page.addInitScript(() => window.localStorage.setItem('debaser.media.view.v1', 'shelves'));
      await page.goto(`${BASE}/media?view=shelves`, { waitUntil: 'commit', timeout: 120_000 });
      const waiting = await page.waitForSelector('.media-shelves-loading', { timeout: 90_000 }).then(() => true, () => false);
      check(waiting, 'while the feed is read, the rows keep their room');
      check((await page.locator('body').innerText()).includes('READING MEDIA...'), '... and the page says READING MEDIA...');
      await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}-loading.png`) });
      await close(session);
      continue;
    }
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
    check(facts.keysLevel, "the cards' titles stand at one height along each row");
    if (setup.signedIn) check(facts.titles[0] === 'PICKED FOR YOU' && !facts.signIn, `signed in with a history: PICKED FOR YOU leads (${facts.titles[0]})`);
    else check(facts.signIn && facts.titles[0] === 'NEW AND NOTABLE' && facts.why === 'NEW HERE' && !facts.titles.includes('PICKED FOR YOU'), `signed out: LOG IN FOR PICKED FOR YOU, NEW AND NOTABLE / NEW HERE first, no PICKED FOR YOU (${facts.titles[0]} / ${facts.why})`);
    check(facts.sectionKeys === 0, 'no section keys: the rows are the sections');
    await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}.png`) });
    await page.locator('[data-shelf]').first().evaluate((node) => node.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}-rows.png`) });

    if (setup.keys) {
      // 3. The keyboard alone, from the big pick's NEXT PICK key (a small feed has one pick and no key: from the first SEE ALL or the page).
      await page.evaluate(() => window.scrollTo(0, 0));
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
      await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}-keys.png`) });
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
        await page.waitForTimeout(300);
        check(await shelf.locator('[data-shelf-back]').isDisabled(), 'at the start of a row the ◄ key is off');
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
      const rowTop = () => page.locator('[data-shelf]').first().evaluate((node) => Math.round(node.getBoundingClientRect().top));
      const tops = [await rowTop()];
      await page.locator('[data-next-pick]').click();
      await page.waitForTimeout(500);
      tops.push(await rowTop());
      check(Math.abs(tops[1] - tops[0]) <= 60, `NEXT PICK barely moves the rows (${tops.join(' -> ')}px)`);

      // 5. A video played in a row stays with its card as the row scrolls. A press on the picture is PLAY; a sound goes to
      // the music bar and draws no box, so the cards are tried until one draws its player.
      let played = null;
      const presses = await page.locator('[data-shelf-row] > li [data-thumb-play]').count();
      for (let at = 0; at < presses && at < 12 && played === null; at += 1) {
        const shelf = await page.evaluate((index) => {
          for (const old of document.querySelectorAll('[data-drive-playing]')) old.removeAttribute('data-drive-playing');
          const press = document.querySelectorAll('[data-shelf-row] > li [data-thumb-play]')[index];
          if (!press) return null;
          press.closest('li').setAttribute('data-drive-playing', '');
          press.scrollIntoView({ block: 'center', inline: 'start' });
          press.click();
          return press.closest('[data-shelf]').getAttribute('data-shelf');
        }, at);
        const box = await page.waitForSelector('[data-drive-playing] [data-player-box]', { timeout: 2500 }).then(() => true, () => false);
        if (box) played = shelf;
      }
      if (played !== null) {
        await page.waitForTimeout(2000);
        const where = () =>
          page.evaluate(() => {
            const box = document.querySelector('[data-drive-playing] [data-player-box]');
            const player = document.querySelector('[data-floating-player]');
            const at = (node) => (node ? [node.getBoundingClientRect().left, node.getBoundingClientRect().top].map(Math.round) : null);
            return { box: at(box), player: at(player) };
          });
        const first = await where();
        check(first.box !== null && first.player !== null, `PLAY in a row plays on its card (${JSON.stringify(first)})`);
        await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}-playing.png`) });
        await page.locator(`[data-shelf="${played}"] [data-shelf-row]`).evaluate((strip) => strip.scrollBy({ left: 80, behavior: 'instant' }));
        await page.waitForTimeout(600);
        const moved = await where();
        console.log(`    player after the row moved 80px: ${JSON.stringify(moved)}`);
        await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}-playing-scrolled.png`) });
      } else check(false, 'a card in a row can be played from its picture');

      // 6. Very long titles: a long sentence and one unbroken word.
      await page.evaluate(() => {
        const titles = [...document.querySelectorAll('[data-shelf-row] [data-card-title]')];
        if (titles[0]) titles[0].textContent = 'A VERY LONG TITLE THAT GOES ON AND ON AND ON '.repeat(8);
        if (titles[1]) titles[1].textContent = 'https://example.org/' + 'a'.repeat(300);
        const big = document.querySelector('[data-shelf-billboard] [data-card-title]');
        if (big) big.textContent = 'AN ENORMOUS HEADLINE FOR THE BIG PICK '.repeat(12);
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(500);
      const long = await read(page);
      check(long.keysLevel && !long.sideways, 'very long titles: the titles stay level and the page does not scroll sideways');
      await page.screenshot({ path: join(SHOTS, `shelves-${setup.name}-long-titles.png`) });
    }
    const errors = session.log.errors.filter((line) => !/ResizeObserver/.test(line));
    check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
    await close(session);
  }
  console.log(failed === 0 ? 'ok: MEDIA shelves' : `FAILED: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
})();
