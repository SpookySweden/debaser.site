/*
 * MEDIA FILTERS (L2-FILTERS-1, piece 3, 2026-12-18), on a local dev server with mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-filters.cjs [--shots] [--themes default,signal,dark,fresh]
 *   1. signed out: OPTIONS then FILTERS open four groups CONTENT / SOURCE / ORDER / PERSONAL in order; ATTRIBUTES greyed as LATER (disabled);
 *      no ORIGIN row and no dim line; a group folds and stays folded after a reload; a filter key writes the address (type=video);
 *      count badges appear on keys; the SOURCE box narrows the list, says so when nothing is called that, and clears;
 *   2. signed in with the browser switch ON and two watched videos: ORIGIN keys ALL / FROM YOUR BROWSING / KEPT IN BROWSER / MEDIA SOURCES with counts;
 *      FROM YOUR BROWSING shows the browsed cards in the results, `origin=browsing` in the address, a search narrows them by title, and a word
 *      that matches nothing says so with an ALL ORIGINS key; MEDIA SOURCES folds no browsed card in; a reload keeps the choice;
 *   3. signed in with the switch OFF: the dim line BROWSER SUGGESTIONS ARE OFF and a key to HISTORY's switch, and no ORIGIN keys;
 *   4. NOTHING IS TURNED ON with its ALL SOURCES key for an impossible source and kind, SOURCE highlighted;
 *   5. 390 wide: the panel open does not scroll sideways.
 * `--shots` keeps pictures in Temp/l2/shots/ (filters-<theme>-<state>.png).
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'default').split(',');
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
(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    console.log(`${theme}:`);

    // 1. signed out
    {
      const session = await open({ size: [1440, 1000], reducedMotion: true });
      const { page } = session;
      await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: PICTURE }).catch(() => {}) : route.abort().catch(() => {})));
      await page.addInitScript((id) => {
        try {
          if (id !== 'fresh' && localStorage.getItem('debaser.site.theme.v3') === null) localStorage.setItem('debaser.site.theme.v3', id);
        } catch {}
      }, theme);
      await visit(page, `${BASE}/media`);
      await openFilters(page);
      const groups = await page.$$eval('[data-filter-group]', (nodes) => nodes.map((n) => n.getAttribute('data-filter-group')));
      check(JSON.stringify(groups) === JSON.stringify(['content', 'source', 'order', 'personal']), `four groups in order (${groups.join(',')})`);
      const later = await page.$$eval('[data-attributes-later] button', (nodes) => nodes.map((n) => ({ t: n.textContent, d: n.disabled })));
      check(later.length === 3 && later.every((b) => b.d && b.t.includes('LATER')), 'ATTRIBUTES: LENGTH, DATE, LICENCE are disabled and say LATER');
      check((await page.$('[data-origin]')) === null && (await page.$('[data-origin-off]')) === null, 'signed out: no ORIGIN row, no dim line');
      check((await page.$$eval('[data-picks]', (n) => n.length)) >= 2, 'PICKS in PERSONAL');
      const badges = await page.$$eval('#media-group-content button[aria-label^="Type:"]', (n) => n.map((b) => b.textContent));
      console.log(`  -- kind keys: ${badges.join(' ')}`);
      check(badges.some((t) => /\d/.test(t)), 'count badges show on the kind keys');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-signedout.png`) });
      // a group folds, and stays folded after a reload
      await page.click('[data-group-key="source"]');
      check(await page.$eval('#media-group-source', (n) => n.hidden), 'SOURCE folds');
      await visit(page, `${BASE}/media`);
      await openFilters(page);
      check(await page.$eval('#media-group-source', (n) => n.hidden), 'SOURCE stays folded after a reload');
      await page.click('[data-group-key="source"]');
      check(!(await page.$eval('#media-group-source', (n) => n.hidden)), 'SOURCE opens again');
      // a filter key writes the address
      await page.click('#media-group-content button[aria-label="Type: VIDEO"]');
      await page.waitForTimeout(800);
      check(new URL(page.url()).searchParams.get('type') === 'video', 'a kind key writes type=video in the address');
      // the source box
      const before = await page.$$eval('#media-group-source button[aria-label^="Source:"]', (n) => n.length);
      await page.fill('[data-source-find]', 'tube');
      await page.waitForTimeout(300);
      const after = await page.$$eval('#media-group-source button[aria-label^="Source:"]', (n) => n.map((b) => b.getAttribute('aria-label')));
      check(after.length > 0 && after.length < before && after.every((l) => /tube/i.test(l) || /stream art/i.test(l)), `typing "tube" narrows ${before} sources to ${after.length}`);
      await page.fill('[data-source-find]', 'zzzzzz');
      await page.waitForTimeout(300);
      check((await page.$('[data-source-none]')) !== null, 'a word no source has says so');
      await page.click('[data-source-find-clear]');
      check((await page.$$eval('#media-group-source button[aria-label^="Source:"]', (n) => n.length)) === before, 'EMPTY THE BOX brings the whole list back');
      await close(session);
    }

    // 2 and 3. signed in, switch on and off
    for (const on of [true, false]) {
      const session = await open({ size: [1440, 1000], reducedMotion: true });
      const { page } = session;
      await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: PICTURE }).catch(() => {}) : route.abort().catch(() => {})));
      await page.addInitScript(
        ({ id, source, isOn }) => {
          if (window.top !== window || sessionStorage.getItem('filters.seeded') !== null) return;
          sessionStorage.setItem('filters.seeded', '1');
          try {
            if (id !== 'fresh') localStorage.setItem('debaser.site.theme.v3', id);
          } catch {}
          // eslint-disable-next-line no-new-func
          new Function('on', `(${source})(on)`)(isOn);
        },
        { id: theme, source: seedAnn.toString(), isOn: on },
      );
      console.log(`  signed in, switch ${on ? 'ON' : 'OFF'}:`);
      await visit(page, `${BASE}/media`, 6000);
      await openFilters(page);
      if (!on) {
        check((await page.$('[data-origin]')) === null, 'no ORIGIN keys');
        const line = await page.$eval('[data-origin-off]', (n) => n.textContent).catch(() => null);
        check(line === 'BROWSER SUGGESTIONS ARE OFF', `the dim line says so (${line})`);
        check((await page.$('[data-origin-switch]')) !== null, 'a key to HISTORY\'s switch');
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-off.png`) });
        await close(session);
        continue;
      }
      await page.waitForSelector('[data-origin]', { timeout: 30000 }).catch(() => {});
      const keys = await page.$$eval('[data-origin]', (n) => n.map((b) => b.textContent));
      console.log(`  -- origin keys: ${keys.join(' | ')}`);
      check(keys.length === 4 && /ALL/.test(keys[0]) && /FROM YOUR BROWSING/.test(keys[1]) && /KEPT IN BROWSER/.test(keys[2]) && /MEDIA SOURCES/.test(keys[3]), 'four ORIGIN keys in order');
      check(/\b2\b/.test(keys[1]), 'FROM YOUR BROWSING counts its two videos');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-on.png`) });
      await page.click('[data-origin="browsing"]');
      await page.waitForTimeout(800);
      check(new URL(page.url()).searchParams.get('origin') === 'browsing', 'origin=browsing in the address');
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 2, 'the two browsed cards stand in the results');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-browsing.png`) });
      // inside a search, by title
      await page.fill('#web-search', 'bunny');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1500);
      check((await page.$$eval('[data-origin-list] [data-browsed-card]', (n) => n.length)) === 1, 'a search for "bunny" finds the one browsed card by its title');
      check(new URL(page.url()).searchParams.get('origin') === 'browsing' && new URL(page.url()).searchParams.get('q') === 'bunny', 'the address holds the words and the origin together');
      await page.fill('#web-search', 'qqqzzz');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(1500);
      const none = await page.$eval('[data-origin-line]', (n) => n.textContent).catch(() => null);
      check(none !== null && /NOTHING FROM YOUR BROWSING/.test(none), `no match says so (${none})`);
      await page.click('[data-origin-all]');
      await page.waitForTimeout(600);
      check((await page.$('[data-origin-list]')) === null && new URL(page.url()).searchParams.get('origin') === null, 'ALL ORIGINS goes back and takes origin out of the address');
      // MEDIA SOURCES: no browsed card among the feed
      await page.fill('#web-search', '');
      await visit(page, `${BASE}/media?origin=media`, 6000);
      check((await page.$$eval('[data-browsed-card]', (n) => n.length)) === 0, 'MEDIA SOURCES folds no browsed card in');
      await visit(page, `${BASE}/media?origin=browsing`, 6000);
      check((await page.$('[data-origin-list="browsing"]')) !== null, 'a link with origin=browsing opens on it');
      await close(session);
    }

    // 4. nothing is turned on
    {
      const session = await open({ size: [1440, 1000], reducedMotion: true });
      const { page } = session;
      await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
      let hit = null;
      for (const q of ['in=books&type=video', 'in=anna&type=audio', 'in=vimeo&type=text', 'in=twitch&type=audio']) {
        await visit(page, `${BASE}/media?${q}`, 2500);
        if ((await page.$('[data-needs-attention]')) !== null) {
          hit = q;
          break;
        }
      }
      console.log(`  -- nothing-on address: ${hit}`);
      check(hit !== null, 'an impossible source and kind says NOTHING IS TURNED ON and marks the SOURCE group');
      if (hit !== null) {
        const words = await page.$eval('body', (n) => n.innerText.includes('NOTHING IS TURNED ON'));
        check(words, 'the words NOTHING IS TURNED ON');
        const all = await page.$$eval('button', (n) => n.some((b) => /ALL SOURCES/.test(b.textContent ?? '') && b.getClientRects().length > 0));
        check(all, 'a VISIBLE ALL SOURCES key');
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-nothing.png`) });
      }
      await close(session);
    }

    // 5. phone width
    {
      const session = await open({ size: [390, 844], reducedMotion: true });
      const { page } = session;
      await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
      await visit(page, `${BASE}/media`, 3000);
      await openFilters(page);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(wide <= 1, `390 wide: FILTERS open, no sideways scroll (${wide}px over)`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-390.png`), fullPage: false });
      await close(session);
    }
    // 6. R1206-15: the MEDIA window's search box at 390 keeps a usable width (it wraps to its own line, never squeezed)
    {
      const session = await open({ size: [390, 844], reducedMotion: true });
      const { page } = session;
      await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
      await visit(page, `${BASE}/forum?mediawin=1`, 4000);
      await page.waitForSelector('[data-media-window-search]', { timeout: 30000 }).catch(() => {});
      const box = await page.$eval('[data-media-window-search] input', (n) => Math.round(n.getBoundingClientRect().width)).catch(() => -1);
      console.log(`  -- window search box: ${box}px wide at 390`);
      check(box >= 150, 'the MEDIA window search box is at least 150px wide at 390 (not squeezed)');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(over <= 1, `the MEDIA window at 390: no sideways scroll (${over}px over)`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `filters-${theme}-window-390.png`) });
      await close(session);
    }
  }
  console.log(failed === 0 ? 'all held' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
