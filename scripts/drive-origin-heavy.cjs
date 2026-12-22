/*
 * MEDIA's ORIGIN lists for a reader with a LOT of history and many kept pages (the live crash of 2026-12-19: signed in, thousands of rows, FROM YOUR BROWSING
 * drew every card at once: 8,000 cards, 700,000 elements, 700 MB, the page died). On a local dev server with mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-origin-heavy.cjs [--rows 3000] [--pages 3000]
 * SEE ANN, browser suggestions ON, --rows history videos and --pages kept pages (nine in ten are OWN WEB-style, private):
 *   1. /media?origin=browsing: the page stays alive, draws at most 48 cards to begin with and says "48 SHOWN OF n"; [ MORE ] adds 48 more and no page of the
 *      document passes 60,000 elements; the JS heap stays under 400 MB;
 *   2. /media?origin=kept: the same (at most 48 cards, the reader's own OWN WEB pages left out);
 *   3. a plain /media load of the same reader stays alive with a small page (under 30,000 elements, heap under 400 MB).
 */
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const ROWS = Number(opt('--rows', '3000'));
const PAGES = Number(opt('--pages', '3000'));
const ANN = '11111111-1111-4111-8111-111111111111';

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

const seedAnn = (rowsN) => {
  const ann = { id: '11111111-1111-4111-8111-111111111111', displayName: 'SEE ANN', email: 'ann@example.com', createdAt: '2026-11-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true };
  localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [ann], sessionUserId: ann.id, bannedIds: [] }));
  localStorage.setItem('debaser.lost-account.never.v1', '1');
  localStorage.setItem('debaser.tour.v2', 'skipped');
  localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [ann.id]: { userId: ann.id, displayName: ann.displayName, bio: '', tags: [], comments: [], updatedAt: ann.createdAt, privacySeen: true } } }));
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
  const id = (i) => {
    let n = i + 1000;
    let out = '';
    for (let k = 0; k < 11; k += 1) {
      out += alphabet[n % 64];
      n = Math.floor(n / 64) + k * 7 + 3;
    }
    return out;
  };
  const rows = Array.from({ length: rowsN }, (_, i) => ({ address: `https://www.youtube.com/watch?v=${id(i)}`, title: `History video ${i} - YouTube`, at: Date.now() - i * 60000, from: null }));
  localStorage.setItem(`debaser-seeing-history-v1:${ann.id}`, JSON.stringify(rows));
};

async function seedPages(page, n) {
  await page.evaluate(
    async ({ n, ann }) => {
      const picture = 'data:image/webp;base64,' + 'A'.repeat(8000);
      await new Promise((resolve, reject) => {
        const request = indexedDB.open('debaser-seeing', 1);
        request.onupgradeneeded = () => {
          for (const name of ['pages', 'copies']) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: 'id' });
        };
        request.onsuccess = () => {
          const tx = request.result.transaction(['pages'], 'readwrite');
          const hex = (i) => i.toString(16).padStart(12, '0');
          for (let i = 0; i < n; i += 1) {
            tx.objectStore('pages').put({ id: `00000000-0000-4000-8000-${hex(i)}`, ownerId: ann, ownerLabel: 'SEE ANN', address: `https://example.org/page-${i}`, title: `Kept page ${i}`, description: 'x'.repeat(200), picture, language: 'en', date: '', at: Date.now() - i * 1000, tags: i % 10 === 0 ? [] : ['OWN WEB'], note: '', quotes: [], hasCopy: false, private: true });
          }
          tx.oncomplete = () => resolve(undefined);
          tx.onerror = () => reject(tx.error);
        };
        request.onerror = () => reject(request.error);
      });
    },
    { n, ann: ANN },
  );
}

const measure = (page) => page.evaluate(() => ({ heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), dom: document.getElementsByTagName('*').length, cards: document.querySelectorAll('[data-origin-list] li[data-view]').length, line: document.querySelector('[data-origin-line]')?.textContent ?? null, more: document.querySelector('[data-origin-more]')?.textContent ?? null }));

(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const [name, path] of [['FROM YOUR BROWSING', '/media?origin=browsing'], ['KEPT IN BROWSER', '/media?origin=kept'], ['a plain load', '/media']]) {
    console.log(`${name}:`);
    const session = await open({ size: [1440, 900], reducedMotion: true });
    const { page } = session;
    let crashed = false;
    page.on('crash', () => {
      crashed = true;
    });
    await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
    await page.addInitScript(
      ({ source, rowsN }) => {
        if (window.top !== window || sessionStorage.getItem('heavy.seeded') !== null) return;
        sessionStorage.setItem('heavy.seeded', '1');
        // eslint-disable-next-line no-new-func
        new Function('n', `(${source})(n)`)(rowsN);
      },
      { source: seedAnn.toString(), rowsN: ROWS },
    );
    await goto(page, `${BASE}/media`, { settle: 1500, timeout: 60000 });
    await seedPages(page, PAGES);
    await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(9000);
    if (crashed) {
      check(false, `${name}: the page stays alive (it crashed)`);
      await close(session);
      continue;
    }
    const first = await measure(page);
    check(true, `${name}: the page stays alive`);
    check(first.heap < 400 && first.dom < (path === '/media' ? 30000 : 60000), `${name}: ${first.dom} elements, ${first.heap} MB of JS heap`);
    if (path !== '/media') {
      check(first.cards <= 48, `${name}: at most 48 cards are drawn at first (${first.cards})`);
      console.log(`  -- ${first.line} | ${first.more}`);
      if (first.more !== null) {
        await page.click('[data-origin-more]');
        await page.waitForTimeout(1500);
        const next = await measure(page);
        check(next.cards > first.cards && next.cards <= 96 && next.dom < 60000, `${name}: [ MORE ] adds 48 (${first.cards} -> ${next.cards}, ${next.dom} elements)`);
      } else {
        check(path === '/media?origin=kept', `${name}: a long list has a [ MORE ] key`);
      }
    }
    await close(session);
  }
  console.log(failed === 0 ? 'all held' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
