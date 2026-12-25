/*
 * MEDIA FILTERS (L2-FILTERS-1, piece 3, 2026-12-18), on a local dev server with mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-filters.cjs [--shots] [--themes default,signal,dark,fresh]
 *   1. signed out: OPTIONS then FILTERS open four groups CONTENT / SOURCE / ORDER / PERSONAL in order; ATTRIBUTES at full strength (no opacity: the
 *      4.5:1 rule) and disabled, the ATTRIBUTES keys pressable; no ORIGIN row and no dim line; a group folds and stays folded after a reload; a kind key writes the
 *      address; count badges show only while the page's own list is the one drawn (none in the ranked feed, some under type=video); the SOURCE box
 *      narrows, says so when nothing is called that, and has no CLEAR key; the ORDER group holds the order keys, and pressing one moves nothing above it;
 *   2. signed in, switch ON, two watched videos: ORIGIN keys with counts (ALL has none); FROM YOUR BROWSING shows the cards in the results, in the
 *      address; a search narrows them by title; WHAT KIND narrows them too (video keeps, audio says nothing); a creator is said to be unanswerable;
 *      a pasted link is not replaced; the top ALL key is not lit while an origin is, SHOWING says it, and ALL puts it back and takes it out of the address;
 *      coming back to plain /media (FORUM then the MEDIA key) keeps ORIGIN; MEDIA SOURCES folds no browsed card into the feed while ALL does;
 *   3. signed in, switch OFF: the dim line and a key to HISTORY's switch, and no ORIGIN keys;
 *   4. NOTHING IS TURNED ON with keys that each change the box (in:books type:video; is:live type:audio), the SOURCE group and the shut keys outlined;
 *   5. 390 wide, in the theme, signed out and signed in with FROM YOUR BROWSING open: the page's own scroll pane (not the document) does not scroll sideways
 *      (the cards are taken out of the measure: a card's date is 44px over at 390, SCAN's, listed in the hand-over; the figure with them is printed);
 *   6. the dock MEDIA window's search box at 390 is at least 150px wide, and the window's own scrolling body does not scroll sideways.
 *   7. (first theme only) a reader who has searched before (RECENT seeded) sees nothing above the pressed key move, at 1440 and 1280, with the pane at its top:
 *      [ + FILTERS ] then [ - FILTERS ]; PRESETS VIDEO then ALL; WHAT KIND VIDEO then ALL; [ KINO ] then ALL; NEWEST FIRST then BEST MATCH (the key and the top row within 1px);
 *   8. (first theme only) KEPT IN BROWSER with seeded pages: one KEEP PAGE page (private, no copy) and one OWN WEB page for SEE ANN: it reads 1 and draws exactly one card;
 *   9. (first theme only) coming back to a long FROM YOUR BROWSING list keeps the scroll place (a slow read does not lose it);
 *  10. (first theme only) FILTERS, VIEW or ORDER left open when OPTIONS folds keeps its own key (and no other); folded, that key goes too.
 * `--shots` keeps pictures in Temp/l2/shots/ (filters-<theme>-<state>.png).
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'default').split(',');
/** `--only-scroll`: step 9 alone (the plant runner slows the browsing read, which would disturb the other steps' timings). */
const ONLY9 = args.includes('--only-scroll');
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="100%" height="100%" fill="#557"/></svg>`;

const seedAnn = (on) => {
  const ann = { id: '11111111-1111-4111-8111-111111111111', displayName: 'SEE ANN', email: 'ann@example.com', createdAt: '2026-11-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true };
  localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [ann], sessionUserId: ann.id, bannedIds: [] }));
  localStorage.setItem('debaser.lost-account.never.v1', '1');
  localStorage.setItem('debaser.tour.v2', 'skipped');
  localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [ann.id]: { userId: ann.id, displayName: ann.displayName, bio: '', tags: [], comments: [], updatedAt: ann.createdAt, privacySeen: true } } }));
  const videos = [
    ['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'Big Buck Bunny - YouTube'],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'A made-up lighthouse documentary - YouTube'],
  ];
  localStorage.setItem(`debaser-seeing-history-v1:${ann.id}`, JSON.stringify(videos.map(([address, title], i) => ({ address, title, at: Date.now() - i * 60000, from: null }))));
  if (!on) localStorage.setItem('debaser.history.mock-browser-off.v1', '1');
};

const visit = async (page, url, settle = 3000) => {
  await goto(page, url, { settle, timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('[data-media-loading-cards]') === null, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(600);
};
const openFilters = async (page) => {
  if (await page.$('#media-options-panel[hidden]')) await page.click('[data-options-key]');
  if (await page.$('#media-filters-panel[hidden]')) await page.click('[data-filters-key]');
  await page.waitForTimeout(300);
};
const routeOutside = (page, withPictures) =>
  page.route((url) => url.hostname !== 'localhost', (route) => (withPictures && route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: PICTURE }).catch(() => {}) : route.abort().catch(() => {})));
const themeScript = (id) => {
  try {
    if (id !== 'fresh' && localStorage.getItem('debaser.site.theme.v3') === null) localStorage.setItem('debaser.site.theme.v3', id);
  } catch {}
};
const signedInSession = async (theme, isOn, size = [1440, 1000]) => {
  const session = await open({ size, reducedMotion: true });
  const { page } = session;
  await routeOutside(page, true);
  await page.addInitScript(
    ({ id, source, on }) => {
      if (window.top !== window || sessionStorage.getItem('filters.seeded') !== null) return;
      sessionStorage.setItem('filters.seeded', '1');
      try {
        if (id !== 'fresh') localStorage.setItem('debaser.site.theme.v3', id);
      } catch {}
      // eslint-disable-next-line no-new-func
      new Function('on', `(${source})(on)`)(on);
    },
    { id: theme, source: seedAnn.toString(), on: isOn },
  );
  return session;
};
/** The page's own scroll pane: /media scrolls inside it, so sideways scroll shows there and not on the document. */
const paneOver = (page) =>
  page.evaluate(() => {
    const pane = document.querySelector('[data-scroll-pane="page"]');
    return { pane: pane === null ? null : pane.scrollWidth - pane.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
/** The pane's own sideways overflow with the cards taken out (they are SCAN's): everything else this piece draws, the panel, the origin line, the nothing-on keys. */
const paneOverNoCards = async (page) => {
  await page.addStyleTag({ content: 'li[data-view], [data-origin-list] ul { display: none !important; }', id: 'drive-no-cards' }).catch(() => {});
  const over = await page.evaluate(() => {
    const pane = document.querySelector('[data-scroll-pane="page"]');
    return pane === null ? null : pane.scrollWidth - pane.clientWidth;
  });
  await page.evaluate(() => document.getElementById('drive-no-cards')?.remove());
  return over;
};
/** The FILTERS panel's own elements that reach past the page pane's right edge (the panel is what this piece draws; the cards below it are SCAN's). */
const panelOver = (page) =>
  page.evaluate(() => {
    const pane = document.querySelector('[data-scroll-pane="page"]');
    const edge = pane.getBoundingClientRect().right;
    return [...document.querySelectorAll('[data-filter-panel] *')].filter((n) => n.getClientRects().length > 0 && n.getBoundingClientRect().right > edge + 1).length;
  });
const urlParam = (page, name) => new URL(page.url()).searchParams.get(name);

(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    console.log(`${theme}:`);

    // 1. signed out
    if (!ONLY9) {
      const session = await open({ size: [1440, 1000], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, true);
      await page.addInitScript(themeScript, theme);
      await visit(page, `${BASE}/media`);
      await openFilters(page);
      const groups = await page.$$eval('[data-filter-group]', (nodes) => nodes.map((n) => n.getAttribute('data-filter-group')));
      check(JSON.stringify(groups) === JSON.stringify(['content', 'source', 'order', 'personal']), `four groups in order (${groups.join(',')})`);
      const attributes = await page.$$eval('[data-attributes] button', (nodes) => nodes.map((n) => ({ t: n.textContent, d: n.disabled })));
      check(attributes.length === 9 && attributes.every((k) => !k.d && !k.t.includes('LATER')), `ATTRIBUTES: the LENGTH, DATE and LICENCE keys can be pressed (${attributes.length})`);
      check((await page.$('[data-origin]')) === null && (await page.$('[data-origin-off]')) === null, 'signed out: no ORIGIN row, no dim line');
      check((await page.$$eval('[data-picks]', (n) => n.length)) >= 2, 'PICKS in PERSONAL');
      const feedBadges = await page.$$eval('#media-group-content button[aria-label^="Type:"]', (n) => n.map((b) => b.textContent));
      check(feedBadges.every((t) => !/\d/.test(t)), `the ranked feed is not the list the badges count: no numbers on the kind keys (${feedBadges.join(' ')})`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-signedout.png`) });
      // a group folds, and stays folded after a reload
      await page.click('[data-group-key="source"]');
      check(await page.$eval('#media-group-source', (n) => n.hidden), 'SOURCE folds');
      await visit(page, `${BASE}/media`);
      await openFilters(page);
      check(await page.$eval('#media-group-source', (n) => n.hidden), 'SOURCE stays folded after a reload');
      await page.click('[data-group-key="source"]');
      check(!(await page.$eval('#media-group-source', (n) => n.hidden)), 'SOURCE opens again');
      // the ORDER press moves nothing above it: from plain /media (no SHOWING line yet), with CONTENT and SOURCE folded so the keys are in view
      await page.click('[data-group-key="content"]');
      await page.click('[data-group-key="source"]');
      await page.waitForTimeout(300);
      const pressTop = () => page.$eval('#media-group-order button[aria-label="Order: NEWEST FIRST"]', (n) => Math.round(n.getBoundingClientRect().top));
      const orderTop = () => page.$eval('[data-group-key="order"]', (n) => Math.round(n.getBoundingClientRect().top));
      const [pressBefore, headBefore] = [await pressTop(), await orderTop()];
      await page.click('#media-group-order button[aria-label="Order: NEWEST FIRST"]');
      await page.waitForTimeout(900);
      const [pressAfter, headAfter] = [await pressTop(), await orderTop()];
      check(pressBefore === pressAfter && headBefore === headAfter, `pressing an order key moves nothing above it (key ${pressBefore} -> ${pressAfter}, heading ${headBefore} -> ${headAfter})`);
      check(urlParam(page, 'sort') === 'date', 'and it writes the order in the address');
      await page.click('#media-group-order button[aria-label="Order: BEST MATCH"]');
      await page.waitForTimeout(900);
      check((await pressTop()) === pressBefore, 'putting the order back moves nothing either');
      await page.click('[data-group-key="content"]');
      await page.click('[data-group-key="source"]');
      await page.waitForTimeout(300);
      // a filter key writes the address; the page then draws its own list, and the kind keys carry numbers
      await page.click('#media-group-content button[aria-label="Type: VIDEO"]');
      await page.waitForTimeout(1500);
      check(urlParam(page, 'type') === 'video', 'a kind key writes type=video in the address');
      const withBadges = await page.$$eval('#media-group-content button[aria-label^="Type:"]', (n) => n.map((b) => b.textContent));
      console.log(`  -- kind keys under type=video: ${withBadges.join(' ')}`);
      check(withBadges.some((t) => /\d/.test(t)), 'under a filter the page draws its own list, and the kind keys carry numbers');
      // the source box
      const before = await page.$$eval('#media-group-source button[aria-label^="Source:"]', (n) => n.length);
      await page.fill('[data-source-find]', 'tube');
      await page.waitForTimeout(300);
      const after = await page.$$eval('#media-group-source button[aria-label^="Source:"]', (n) => n.map((b) => b.getAttribute('aria-label')));
      check(after.length > 0 && after.length < before && after.every((l) => /tube/i.test(l) || /stream art/i.test(l)), `typing "tube" narrows ${before} sources to ${after.length}`);
      await page.fill('[data-source-find]', 'zzzzzz');
      await page.waitForTimeout(300);
      check((await page.$('[data-source-none]')) !== null, 'a word no source has says so');
      check((await page.$('[data-source-find-clear]')) === null, 'no CLEAR key on MEDIA (Luke, 2026-11-14)');
      await page.fill('[data-source-find]', '');
      await page.waitForTimeout(300);
      check((await page.$$eval('#media-group-source button[aria-label^="Source:"]', (n) => n.length)) === before, 'an empty box brings the whole list back');
      // the ORDER group holds the four keys
      const orderKeys = await page.$$eval('#media-group-order button[aria-label^="Order:"]', (n) => n.length);
      check(orderKeys === 4, `the ORDER group holds the four order keys (${orderKeys})`);
      await close(session);
    }

    // 2 and 3. signed in, switch on and off
    for (const on of ONLY9 ? [] : [true, false]) {
      const session = await signedInSession(theme, on);
      const { page } = session;
      console.log(`  signed in, switch ${on ? 'ON' : 'OFF'}:`);
      await visit(page, `${BASE}/media`, 6000);
      await openFilters(page);
      if (!on) {
        check((await page.$('[data-origin]')) === null, 'no ORIGIN keys');
        const line = await page.$eval('[data-origin-off]', (n) => n.textContent).catch(() => null);
        check(line === 'BROWSER SUGGESTIONS ARE OFF', `the dim line says so (${line})`);
        check((await page.$('[data-origin-switch]')) !== null, "a key to HISTORY's switch");
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-off.png`) });
        await close(session);
        continue;
      }
      await page.waitForSelector('[data-origin]', { timeout: 30000 }).catch(() => {});
      const keys = await page.$$eval('[data-origin]', (n) => n.map((b) => b.textContent));
      console.log(`  -- origin keys: ${keys.join(' | ')}`);
      check(keys.length === 4 && /ALL/.test(keys[0]) && /FROM YOUR BROWSING/.test(keys[1]) && /KEPT IN BROWSER/.test(keys[2]) && /MEDIA SOURCES/.test(keys[3]), 'four ORIGIN keys in order');
      check(!/\d/.test(keys[0]), 'ALL has no number (it lists no sum)');
      check(/\b2\b/.test(keys[1]), 'FROM YOUR BROWSING counts its two videos');
      // ALL folds a browsed card into the feed; MEDIA SOURCES folds none (the same page, so the second is not just "nothing was ever folded")
      await page.waitForFunction(() => document.querySelectorAll('[data-browsed-card]').length > 0, null, { timeout: 30000 }).catch(() => {});
      const folded = await page.$$eval('[data-browsed-card]', (n) => n.length);
      check(folded > 0, `ALL folds browsed cards into the feed (${folded})`);
      await page.click('[data-origin="media"]');
      await page.waitForTimeout(800);
      check((await page.$$eval('[data-browsed-card]', (n) => n.length)) === 0, 'MEDIA SOURCES then folds none, on the same page');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-on.png`) });
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(800);
      check(urlParam(page, 'origin') === 'browsing', 'origin=browsing in the address');
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 2, 'the two browsed cards stand in the results');
      check(!(await page.$eval('[data-all-key]', (n) => n.getAttribute('aria-pressed') === 'true')), 'the top ALL key is not lit while an origin is chosen');
      check((await page.$eval('[data-filters-summary]', (n) => n.textContent)).includes('FROM YOUR BROWSING'), 'SHOWING says the origin');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-browsing.png`) });
      // WHAT KIND narrows them
      await page.click('#media-group-content button[aria-label="Type: AUDIO"]');
      await page.waitForTimeout(1200);
      const audioLine = await page.$eval('[data-origin-line]', (n) => n.textContent).catch(() => null);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 0 && /NOTHING FROM YOUR BROWSING/.test(audioLine ?? ''), `the kind chosen narrows them: audio keeps none (${audioLine})`);
      await page.click('#media-group-content button[aria-label="Type: VIDEO"]');
      await page.waitForTimeout(1200);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 2, 'video keeps both');
      // a creator cannot be answered by a card
      await page.fill('#web-search', 'from:prelinger');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1500);
      const creatorLine = await page.$eval('[data-origin-line]', (n) => n.textContent).catch(() => null);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 0 && /CREATOR/.test(creatorLine ?? ''), `a creator is said to be unanswerable, no card claimed (${creatorLine})`);
      // a pasted link keeps its own result
      await page.fill('#web-search', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1500);
      check((await page.$('[data-origin-list]')) === null, 'a pasted link is not replaced by the browsed cards');
      // inside a search, by title
      await page.fill('#web-search', 'bunny type:video');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1500);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 1, 'a search for "bunny" finds the one browsed card by its title');
      check(urlParam(page, 'origin') === 'browsing' && urlParam(page, 'q') === 'bunny', 'the address holds the words and the origin together');
      // coming back to plain /media keeps ORIGIN (the top bar's MEDIA key, M14; a search that has answered is kept, so the stream with a kind, no words)
      await page.fill('#web-search', 'type:video');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(2500);
      await page.evaluate(() => document.querySelector('a[href="/forum"]')?.click());
      await page.waitForURL(/\/forum/, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1200);
      await page.evaluate(() => document.querySelector('a[href="/media"]')?.click());
      await page.waitForURL(/\/media/, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(2500);
      check(urlParam(page, 'origin') === 'browsing' && (await page.$('[data-origin-list="browsing"]')) !== null, `returning to MEDIA keeps ORIGIN (${page.url()}; box "${await page.$eval('#web-search', (n) => n.value).catch(() => '?')}")`);
      // ALL puts it back and takes it out of the address
      await page.click('[data-all-key]');
      await page.waitForTimeout(1200);
      check((await page.$('[data-origin-list]')) === null && urlParam(page, 'origin') === null, 'ALL takes ORIGIN out of the list and the address');
      // RESET does too
      await openFilters(page);
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(800);
      await page.click('[data-reset-filters]');
      await page.waitForTimeout(1200);
      check((await page.$('[data-origin-list]')) === null && urlParam(page, 'origin') === null, 'RESET FILTERS takes ORIGIN out too');
      // a pick, then an ORIGIN key: the key leaves the pick (it never only lights over a list it does not apply to)
      await page.click('[data-picks="RECOMMENDED"]');
      await page.waitForTimeout(1200);
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(1500);
      check((await page.$('[data-origin-list="browsing"]')) !== null && urlParam(page, 'list') === null, 'an ORIGIN key pressed under RECOMMENDED leaves it and shows the browsing list');
      check(!(await page.$eval('[data-picks="RECOMMENDED"]', (n) => n.getAttribute('aria-pressed') === 'true')), 'and RECOMMENDED is no longer lit');
      // the other way round: a pick takes ORIGIN off
      await page.click('[data-picks="DISCOVER"]');
      await page.waitForTimeout(1000);
      check((await page.$('[data-origin-list]')) === null && urlParam(page, 'origin') === null && !(await page.$eval('[data-origin="browsing"]', (n) => n.getAttribute('aria-pressed') === 'true')), 'a pick takes ORIGIN off, and no ORIGIN key stays lit');
      // PRESETS ALL and KINO clear ORIGIN
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(1200);
      await page.click('#media-filters-panel [data-quick-picks] button[aria-label="Preset: everything"]');
      await page.waitForTimeout(1500);
      check((await page.$('[data-origin-list]')) === null && urlParam(page, 'origin') === null, 'the PRESETS ALL key takes ORIGIN off');
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(1200);
      await page.click('#media-filters-panel [data-quick-picks] button[aria-label="Preset: videos from every source"]');
      await page.waitForTimeout(1200);
      check((await page.$('[data-origin-list="browsing"]')) !== null, 'a kind preset keeps ORIGIN and narrows it');
      await page.click('[data-all-key]');
      await page.waitForTimeout(1200);
      // WHERE FROM keeps the cards from that source (the browsed videos are YouTube's)
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(1200);
      await page.click('#media-group-source button[aria-label="Source: YOUTUBE"]');
      await page.waitForTimeout(1500);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 2, 'WHERE FROM: YOUTUBE keeps the two YouTube videos');
      await page.click('#media-group-source button[aria-label="Source: INTERNET ARCHIVE"]');
      await page.waitForTimeout(1500);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 0, 'WHERE FROM: INTERNET ARCHIVE keeps none of them');
      await page.click('[data-reset-filters]');
      await page.waitForTimeout(1200);
      // a pasted link has its own result: no ORIGIN row, no origin in SHOWING
      await page.fill('#web-search', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1500);
      check((await page.$('[data-origin]')) === null, 'a pasted link offers no ORIGIN keys over its own result');
      await page.fill('#web-search', '');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1000);
      // a link with origin=browsing opens on it
      await visit(page, `${BASE}/media?origin=browsing`, 6000);
      check((await page.$('[data-origin-list="browsing"]')) !== null, 'a link with origin=browsing opens on it');
      await close(session);
    }

    // 4. nothing is turned on
    if (!ONLY9) {
      const session = await open({ size: [1440, 1000], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, false);
      await page.addInitScript(themeScript, theme);
      await visit(page, `${BASE}/media?in=books&type=video`, 3500);
      const words = await page.$eval('body', (n) => n.innerText.includes('NOTHING IS TURNED ON'));
      check(words, 'an impossible source and kind says NOTHING IS TURNED ON');
      const visible = (sel) => page.$$eval(sel, (n) => n.some((b) => b.getClientRects().length > 0));
      check((await visible('[data-nothing-on-sources]')) && (await visible('[data-nothing-on-kinds]')), 'visible keys for the source and the kind');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-nothing.png`) });
      const kindKey = await page.$('[data-nothing-on-kinds]');
      if (kindKey !== null) {
        await kindKey.click();
        await page.waitForTimeout(1500);
        check(urlParam(page, 'type') === null, 'its ALL KINDS key changes the box (type= is gone)');
      }
      await visit(page, `${BASE}/media?live=1&type=audio`, 3500);
      const liveKey = await page.$('[data-nothing-on-live]');
      check(liveKey !== null, 'ON NOW with a kind that is not video offers [ ON NOW OFF ], not a key that does nothing');
      check((await page.$('[data-nothing-on-sources]')) === null, 'and no ALL SOURCES key while the source is already ALL');
      if (liveKey !== null) {
        await liveKey.click();
        await page.waitForTimeout(1500);
        check(urlParam(page, 'live') === null, 'ON NOW OFF takes is:live out of the box');
      }
      await close(session);
    }

    // 5. phone width, in the theme: the page's own pane, signed out and signed in with the browsing list open
    if (!ONLY9) {
      const session = await open({ size: [390, 844], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, false);
      await page.addInitScript(themeScript, theme);
      await visit(page, `${BASE}/media`, 3000);
      await openFilters(page);
      const out = await paneOver(page);
      const panelPast = await panelOver(page);
      const bare = await paneOverNoCards(page);
      check(bare !== null && bare <= 1 && panelPast === 0, `390 wide, FILTERS open: the page pane does not scroll sideways without the cards (${bare}px over) and nothing of the panel reaches past it (${panelPast}); with the cards it reads ${out.pane}px, document ${out.doc}`);
      if (out.pane > 1) {
        const wide = await page.evaluate(() => {
          const pane = document.querySelector('[data-scroll-pane="page"]');
          const edge = pane.getBoundingClientRect().right;
          return [...pane.querySelectorAll('*')]
            .filter((n) => n.getClientRects().length > 0 && n.getBoundingClientRect().right > edge + 1)
            .slice(0, 8)
            .map((n) => `${n.tagName.toLowerCase()}${n.id ? '#' + n.id : ''}[${(n.getAttribute('data-group-key') ?? n.getAttribute('data-filter-row') ?? n.getAttribute('aria-label') ?? '').slice(0, 24)}] +${Math.round(n.getBoundingClientRect().right - edge)}`);
        });
        console.log('  -- wider than the pane:', wide.join(' | '));
      }
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-390.png`), fullPage: false });
      await close(session);
      const inn = await signedInSession(theme, true, [390, 844]);
      await visit(inn.page, `${BASE}/media?origin=browsing`, 6000);
      await openFilters(inn.page);
      const over = await paneOver(inn.page);
      const innPast = await panelOver(inn.page);
      const innBare = await paneOverNoCards(inn.page);
      check(innBare !== null && innBare <= 1 && innPast === 0 && (await inn.page.$('[data-origin-list="browsing"]')) !== null, `390 wide, signed in, FROM YOUR BROWSING open: the pane does not scroll sideways without the cards (${innBare}px over), the panel stays inside (${innPast}); with the cards ${over.pane}px`);
      if (SHOTS) await inn.page.screenshot({ path: join(SHOTS, `filters-${theme}-390-signedin.png`), fullPage: false });
      await close(inn);
    }

    // 6. R1206-15: the MEDIA window's search box at 390 keeps a usable width (it wraps to its own line, never squeezed)
    if (!ONLY9) {
      const session = await open({ size: [390, 844], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, false);
      await page.addInitScript(themeScript, theme);
      await visit(page, `${BASE}/forum?mediawin=1`, 4000);
      await page.waitForSelector('[data-media-window-search]', { timeout: 30000 }).catch(() => {});
      const box = await page.$eval('[data-media-window-search] input', (n) => Math.round(n.getBoundingClientRect().width)).catch(() => -1);
      console.log(`  -- window search box: ${box}px wide at 390`);
      check(box >= 150, 'the MEDIA window search box is at least 150px wide at 390 (not squeezed)');
      // The window is position:fixed with its own scrolling body, so the document cannot show its sideways scroll: measure the window itself.
      // Its body (the cards, SCAN's) by its own scroll; the search row and keys above it by whether anything reaches past the window's right edge.
      const windowOver = await page.evaluate(() => {
        const win = document.querySelector('[data-media-window]');
        const body = document.querySelector('[data-media-window-scroll]');
        if (win === null) return null;
        const edge = win.getBoundingClientRect().right;
        const past = [...win.querySelectorAll('*')].filter((n) => (body === null || !body.contains(n)) && n.getClientRects().length > 0 && n.getBoundingClientRect().right > edge + 1).length;
        return { past, body: body === null ? 0 : body.scrollWidth - body.clientWidth, win: win.scrollWidth - win.clientWidth };
      });
      check(windowOver !== null && windowOver.past === 0 && windowOver.win <= 1, `the MEDIA window at 390: nothing in its search row reaches past it, and it does not scroll sideways (past ${windowOver?.past}, window ${windowOver?.win}px; its card body reads ${windowOver?.body}px)`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-window-390.png`) });
      await close(session);
    }
  }
  // 7, 8 and 9: once, in the first theme
  {
    const theme = THEMES[0];
    // 7. nothing above the pressed key moves, for a reader with RECENT searches
    for (const [width, height] of ONLY9 ? [] : [[1440, 1000], [1280, 800]]) {
      console.log(`recent, ${width}:`);
      const session = await open({ size: [width, height], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, true);
      await page.addInitScript(
        ({ id }) => {
          try {
            if (id !== 'fresh' && localStorage.getItem('debaser.site.theme.v3') === null) localStorage.setItem('debaser.site.theme.v3', id);
            localStorage.setItem('debaser.media.recent-searches.v1', JSON.stringify(['cats in:youtube', 'trains']));
          } catch {}
        },
        { id: theme },
      );
      await visit(page, `${BASE}/media`, 4000);
      const tops = (sel) => page.evaluate((selector) => ({ key: Math.round(document.querySelector(selector).getBoundingClientRect().top), row: Math.round(document.querySelector('[data-top-row]').getBoundingClientRect().top) }), sel);
      const pair = async (name, first, second) => {
        const a = await tops(first);
        await page.click(first);
        await page.waitForTimeout(1300);
        const b = await tops(first);
        const c = await tops(second);
        await page.click(second);
        await page.waitForTimeout(1300);
        const d = await tops(second);
        const moved = [Math.abs(a.key - b.key), Math.abs(a.row - b.row), Math.abs(c.key - d.key), Math.abs(c.row - d.row)];
        check(moved.every((n) => n <= 1), `${width}: ${name}: the key and the top row stay put (${moved.join('/')}px)`);
      };
      if (SHOTS && width === 1440) await page.screenshot({ path: join(SHOTS, `filters-${theme}-recent-shut.png`) });
      // the FILTERS key, from OPTIONS open and FILTERS shut
      await page.click('[data-options-key]');
      await page.waitForTimeout(400);
      await pair('[ + FILTERS ] then [ - FILTERS ]', '[data-filters-key]', '[data-filters-key]');
      await page.click('[data-filters-key]');
      await page.waitForTimeout(500);
      await pair('PRESETS VIDEO then ALL', '#media-filters-panel [data-quick-picks] button[aria-label="Preset: videos from every source"]', '#media-filters-panel [data-quick-picks] button[aria-label="Preset: everything"]');
      await pair('WHAT KIND VIDEO then ALL', '#media-group-content button[aria-label="Type: VIDEO"]', '#media-group-content button[aria-label="Type: ALL"]');
      await pair('[ KINO ] then ALL', '[data-top-row] button[data-kino-key]', '[data-all-key]');
      await page.click('[data-group-key="content"]');
      await page.click('[data-group-key="source"]');
      await page.waitForTimeout(400);
      await pair('NEWEST FIRST then BEST MATCH', '#media-group-order button[aria-label="Order: NEWEST FIRST"]', '#media-group-order button[aria-label="Order: BEST MATCH"]');
      if (SHOTS && width === 1440) await page.screenshot({ path: join(SHOTS, `filters-${theme}-recent.png`) });
      await close(session);
    }

    // 8. KEPT IN BROWSER: seeded pages in the mock store
    if (!ONLY9) {
      console.log('kept pages:');
      const session = await signedInSession(theme, true);
      const { page } = session;
      await visit(page, `${BASE}/media`, 5000);
      await page.evaluate(async () => {
        const ann = '11111111-1111-4111-8111-111111111111';
        const row = (id, address, title, tags, at) => ({ id, ownerId: ann, ownerLabel: 'SEE ANN', address, title, description: '', picture: null, language: 'en', date: '', at, tags, note: '', quotes: [], hasCopy: false, private: true });
        const rows = [row('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'https://example.org/kept-on-purpose', 'A page kept on purpose', [], Date.now() - 1000), row('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'https://example.org/own-web-page', 'An OWN WEB page', ['OWN WEB'], Date.now() - 2000)];
        await new Promise((resolve, reject) => {
          const request = indexedDB.open('debaser-seeing', 1);
          request.onupgradeneeded = () => {
            for (const name of ['pages', 'copies']) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: 'id' });
          };
          request.onsuccess = () => {
            const tx = request.result.transaction(['pages'], 'readwrite');
            for (const one of rows) tx.objectStore('pages').put(one);
            tx.oncomplete = () => resolve(undefined);
            tx.onerror = () => reject(tx.error);
          };
          request.onerror = () => reject(request.error);
        });
      });
      await visit(page, `${BASE}/media`, 5000);
      await openFilters(page);
      await page.waitForSelector('[data-origin="kept"]', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const keptKey = await page.$eval('[data-origin="kept"]', (n) => n.textContent).catch(() => null);
      check(/\b1\b/.test(keptKey ?? ''), `KEPT IN BROWSER reads 1, the page kept on purpose, not the OWN WEB one (${keptKey})`);
      await page.click('[data-origin="kept"]');
      await page.waitForTimeout(1200);
      const cards = await page.$$eval('[data-origin-list="kept"] [data-kept-card]', (n) => n.length);
      check(cards === 1, `and it draws exactly one card (${cards})`);
      await close(session);
    }

    // 9. the place on a long list is kept on the way back
    {
      console.log('scroll place:');
      const session = await open({ size: [1440, 700], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, true);
      await page.addInitScript(
        ({ id, source }) => {
          if (window.top !== window || sessionStorage.getItem('filters.seeded') !== null) return;
          sessionStorage.setItem('filters.seeded', '1');
          try {
            if (id !== 'fresh') localStorage.setItem('debaser.site.theme.v3', id);
          } catch {}
          // eslint-disable-next-line no-new-func
          new Function('on', `(${source})(on)`)(true);
          const ann = '11111111-1111-4111-8111-111111111111';
          const alphabet = 'abcdefghijklmnopqrstuvwxyz';
          const rows = Array.from({ length: 40 }, (_, i) => ({ address: `https://www.youtube.com/watch?v=${alphabet[i % 26]}${alphabet[(i * 7) % 26]}${String(i).padStart(2, '0')}abcdefg`.slice(0, 43), title: `Scroll video ${i} - YouTube`, at: Date.now() - i * 60000, from: null }));
          localStorage.setItem(`debaser-seeing-history-v1:${ann}`, JSON.stringify(rows));
        },
        { id: theme, source: seedAnn.toString() },
      );
      await visit(page, `${BASE}/media?origin=browsing`, 7000);
      await page.waitForSelector('[data-origin-list="browsing"] [data-browsed-card]', { timeout: 30000 }).catch(() => {});
      const count = await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length);
      const paneTop = () => page.evaluate(() => document.querySelector('[data-scroll-pane="page"]').scrollTop);
      await page.evaluate(() => {
        const pane = document.querySelector('[data-scroll-pane="page"]');
        pane.scrollTop = Math.min(900, pane.scrollHeight - pane.clientHeight);
      });
      await page.waitForTimeout(600);
      const was = await paneTop();
      await page.evaluate(() => document.querySelector('a[href="/forum"]')?.click());
      await page.waitForURL(/\/forum/, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1200);
      await page.evaluate(() => document.querySelector('a[href="/media"]')?.click());
      await page.waitForURL(/\/media/, { timeout: 30000 }).catch(() => {});
      await page.waitForSelector('[data-origin-list="browsing"] [data-browsed-card]', { timeout: 30000 }).catch(() => {});
      const trail = [];
      for (const ms of [300, 700, 1500, 2500]) {
        await page.waitForTimeout(ms);
        trail.push(await paneTop());
      }
      console.log(`  -- after the return: ${page.url()} cards ${await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)} scroll over time ${trail.join(' ')}`);
      const now = await paneTop();
      check(count >= 12 && was > 200, `the browsing list is long enough to scroll (${count} cards, scrolled to ${was})`);
      check(Math.abs(now - was) <= 12, `coming back puts the scroll place back (was ${was}, now ${now})`);
      await close(session);
    }

    // 10. an open panel keeps its own key (Luke, 2026-12-23: "i think the filter button should stay", "only if engaged")
    if (!ONLY9) {
      console.log('open panel, OPTIONS folded:');
      const session = await open({ size: [1440, 1000], reducedMotion: true });
      const { page } = session;
      await routeOutside(page, true);
      await page.addInitScript(themeScript, theme);
      await visit(page, `${BASE}/media`, 4000);
      const KEYS = [
        ['FILTERS', '[data-filters-key]', '#media-filters-panel'],
        ['VIEW', '[data-view-toggle]', '#media-view-panel'],
        ['ORDER', '[data-order-toggle]', '#media-order-panel'],
      ];
      const drawn = (sel) => page.$$eval(sel, (nodes) => nodes.some((n) => n.getClientRects().length > 0));
      const press = async (sel) => {
        await page.click(sel);
        await page.waitForTimeout(300);
      };
      const keysDrawn = async () => {
        const names = [];
        for (const [name, key] of KEYS) if (await drawn(key)) names.push(name);
        return names.join(',') || 'none';
      };
      // A key that is not drawn cannot be pressed: it is reached through OPTIONS, so one miss does not stop the step.
      const fold = async (key) => {
        const through = !(await drawn(key));
        if (through) await press('[data-options-key]');
        await press(key);
        if (through) await press('[data-options-key]');
      };
      check(!(await drawn('#media-options-panel')), `nothing open, OPTIONS folded: no second row (keys drawn: ${await keysDrawn()})`);
      for (const [name, key, panel] of KEYS) {
        await press('[data-options-key]');
        await press(key);
        await press('[data-options-key]');
        const shown = await keysDrawn();
        check((await drawn(panel)) && shown === name && (await page.$eval(key, (n) => n.getAttribute('aria-expanded') === 'true')), `${name} open, OPTIONS folded: the panel stays and only its own key stays with it (keys drawn: ${shown})`);
        if (SHOTS && name === 'FILTERS') await page.screenshot({ path: join(SHOTS, `filters-${theme}-key-kept.png`) });
        await fold(key);
        check(!(await drawn(panel)) && !(await drawn('#media-options-panel')), `${name} folded: its key goes with OPTIONS (keys drawn: ${await keysDrawn()})`);
      }
      await press('[data-options-key]');
      for (const [, key] of KEYS) await press(key);
      await press('[data-options-key]');
      check((await keysDrawn()) === 'FILTERS,VIEW,ORDER', `all three open, OPTIONS folded: all three keys stay (${await keysDrawn()})`);
      await visit(page, `${BASE}/media`, 4000);
      check((await keysDrawn()) === 'FILTERS,VIEW,ORDER', `and after a reload (${await keysDrawn()})`);
      for (const [, key] of KEYS) await fold(key);
      check(!(await drawn('#media-options-panel')), `all folded: the second row is gone (keys drawn: ${await keysDrawn()})`);
      // SHAPE BY KIND is in the same row and has no panel of its own: it goes with OPTIONS, whatever is open.
      await visit(page, `${BASE}/media?q=type:audio&view=grid`, 4000);
      await press('[data-options-key]');
      check(await drawn('[data-shapes-key]'), 'one kind searched, OPTIONS open: SHAPE BY KIND is there');
      await press('[data-filters-key]');
      await press('[data-options-key]');
      check(!(await drawn('[data-shapes-key]')), 'OPTIONS folded with FILTERS open: SHAPE BY KIND goes');
      await close(session);
    }
  }
  console.log(failed === 0 ? 'all held' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
