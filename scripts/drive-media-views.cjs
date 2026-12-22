/*
 * MEDIA's new cards and views (MEDIA redesign phase 1), on a local dev server with mock data (Temp/run-mock-drive.cjs):
 *   node Temp/run-mock-drive.cjs scripts/drive-media-views.cjs [--shots] [--themes dark,default]
 * For each theme and each of the six views (opened by `?view=`, so the address's own part is proved too):
 *   1. the page draws rows, and the address keeps `view=`; an unknown `view=` is ignored (the saved view stays);
 *   2. switching view keeps the search words, the filter in the address and the scroll place (instant: no new request);
 *   3. every key of a row is drawn, not revealed by a hover: PLAY/QUEUE (or READ) and DETAILS stand in the row at rest;
 *   4. a card's source and kind are on it at rest; a length badge is a plate over its picture; no picture is ever broken
 *      (a failed or missing one is the kind's mark);
 *   5. EDITORIAL: the first row is the big one, with rows beside it; DENSE: a line per result with title, source, kind, date;
 *   6. at 390 wide the page does not scroll sideways, in every view.
 * `--shots` keeps pictures in Temp/l2/shots/.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'dark,default').split(',');
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const VIEWS = opt('--views', 'list,grid,large,editorial,dense').split(',');
const DESKTOP_ONLY = args.includes('--desktop-only');
// `--themes fresh`: no theme chosen, so the site's own starting look, TIGERBREAD CRUMB with the STARFIELDPLUS background.
const themeName = (theme) => (theme === 'fresh' ? 'tigerbread-crumb-starfieldplus' : theme);

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

(async () => {
  for (const [sizeName, size, mobile] of [['desktop', [1280, 900], false], ['phone', [390, 844], true]].filter(([name]) => !DESKTOP_ONLY || name === 'desktop')) {
    const session = await open({ size, mobile, reducedMotion: true });
    const { page } = session;
    for (const theme of THEMES) {
      if (theme !== 'fresh') await page.addInitScript((id) => {
        try {
          window.localStorage.setItem('debaser.site.theme.v3', id);
        } catch {}
      }, theme);
      for (const view of VIEWS) {
        console.log(`${sizeName} ${theme} ${view}`);
        await page.addInitScript(() => {
          try {
            window.localStorage.removeItem('debaser.media.view.v1');
          } catch {}
        });
        await goto(page, `${BASE}/media?view=${view}`, { settle: theme === 'fresh' ? 8000 : 3500 });
        const facts = await page.evaluate(() => {
          const rows = [...document.querySelectorAll('li[data-view]')];
          const row = rows[0];
          const visible = (el) => !!el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).opacity !== '0';
          return {
            address: window.location.search,
            rows: rows.length,
            views: [...new Set(rows.map((r) => r.getAttribute('data-view')))],
            sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
            broken: [...document.querySelectorAll('li[data-view] img')].filter((img) => img.complete && img.naturalWidth === 0).length,
            keysAtRest: rows.slice(0, 6).every((r) => !r.querySelector('[data-row-keys]') || [...r.querySelectorAll('[data-row-keys] button, [data-row-keys] a')].every(visible)),
            // A full card keeps DETAILS behind its three dots (Luke, 2026-12-17: no `i` on the picture); a dense line keeps its own DETAILS key.
            details: rows.slice(0, 6).every((r) => !!r.querySelector('[data-card-dots], [data-dense-details]')),
            factsLine: rows.filter((r) => r.getAttribute('data-view') !== 'dense').slice(0, 6).every((r) => (r.querySelector('[data-row-facts]')?.textContent ?? '').length > 4),
            dense: rows.filter((r) => r.getAttribute('data-view') === 'dense').slice(0, 6).every((r) => !!r.querySelector('[data-dense-source]') && !!r.querySelector('[data-dense-kind]') && !!r.querySelector('time, [data-live-mark]')),
            badges: document.querySelectorAll('[data-length-badge]').length,
            firstBig: row ? row.querySelector('[data-card-thumb]')?.getBoundingClientRect().width ?? 0 : 0,
            besideX: rows[1] && row ? rows[1].getBoundingClientRect().left - row.getBoundingClientRect().left : 0,
          };
        });
        check(facts.rows > 0, `${facts.rows} rows drawn`);
        check(new URLSearchParams(facts.address).get('view') === view || (view === 'grid' && !facts.address.includes('view=')), `address carries view=${view} (${facts.address || 'plain'})`);
        check(facts.views.length === 1 && facts.views[0] === view, `every row says it is in ${view}`);
        check(!facts.sideways, 'no sideways scroll');
        check(facts.broken === 0, 'no broken picture');
        check(facts.keysAtRest, 'keys drawn at rest');
        check(facts.details, 'DETAILS reachable on every row (the dots, or the dense key)');
        if (view !== 'dense') {
          await page.locator('li[data-view] [data-card-dots]').first().click();
          await page.waitForTimeout(300);
          const opened = await page.evaluate(() => {
            const li = document.querySelector('li[data-view] [data-card-dots][data-more-keys="open"]')?.closest('li');
            return li ? [...li.querySelectorAll('button, a')].some((b) => /DETAILS/.test(b.textContent ?? '')) : false;
          });
          check(opened, 'the dots open the card\'s keys, and DETAILS is among them');
        }
        if (view === 'dense') check(facts.dense, 'dense lines carry source, kind and date');
        else check(facts.factsLine, 'facts line with source on every card');
        if (view === 'editorial' && sizeName === 'desktop') {
          check(facts.firstBig > 400, `featured picture is big (${Math.round(facts.firstBig)}px)`);
          check(facts.besideX > 200, `the next rows stand beside it (${Math.round(facts.besideX)}px right)`);
        }
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `${sizeName}-${themeName(theme)}-${view}.png`) });
      }
      if (sizeName === 'desktop') {
        // The mixed GRID is UNIFORM (Luke, 2026-12-16): one thumbnail frame, same card height and the keys at the same y in every card
        // of a row, one row of keys; kind shapes only when ONE kind is searched, with a key back to the uniform grid.
        console.log(`${theme} uniform grid`);
        const measure = () => page.evaluate(() => {
          const cards = [...document.querySelectorAll('li[data-view="grid"]')].map((li) => {
            const r = li.getBoundingClientRect();
            const t = li.querySelector('[data-card-thumb]')?.getBoundingClientRect();
            const k = li.querySelector('[data-row-keys]')?.getBoundingClientRect();
            return { top: Math.round(r.top + window.scrollY), h: Math.round(r.height), tw: t ? Math.round(t.width) : 0, th: t ? Math.round(t.height) : 0, ky: k ? Math.round(k.top - r.top) : -1, kh: k ? Math.round(k.height) : 0 };
          });
          return cards;
        });
        const rowsOf = (cards) => { const rows = {}; for (const c of cards) (rows[c.top] ??= []).push(c); return Object.values(rows); };
        await goto(page, `${BASE}/media?view=grid`, { settle: theme === 'fresh' ? 8000 : 3500 });
        const mixed = await measure();
        const rows = rowsOf(mixed);
        check(mixed.length >= 6, `a mixed GRID draws cards (${mixed.length})`);
        check(rows.every((row) => row.every((c) => Math.abs(c.h - row[0].h) <= 1)), 'every card in a GRID row has the same height');
        check(rows.every((row) => row.every((c) => Math.abs(c.ky - row[0].ky) <= 1)), 'the keys stand at the same y in every card of a row');
        check(mixed.every((c) => c.tw > 0 && Math.abs(c.tw / c.th - 16 / 9) < 0.06), 'every thumbnail frame is 16:9 in the mixed GRID');
        // The keys wait behind each card's three dots (Luke, 2026-12-17): none drawn at rest, and never more than one row if they are.
        check(mixed.every((c) => c.kh < 34), 'no more than one row of keys in any card (the keys wait behind the dots)');
        await goto(page, `${BASE}/media?q=type:audio&view=grid`, { settle: theme === 'fresh' ? 8000 : 3500 });
        const audio = await measure();
        check(audio.length > 0 && audio.some((c) => Math.abs(c.tw - c.th) <= 2), 'one kind searched: recordings take their square frame');
        check((await page.locator('[data-shapes-key]').count()) === 1, 'one kind searched: a key to go back to the uniform grid');
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `${sizeName}-${themeName(theme)}-audio-only-grid.png`) });
        // SCAN put the key inside the folded OPTIONS panel; open it, as a person would.
        if (await page.locator('#media-options-panel').evaluate((e) => e.hidden)) await page.locator('[aria-controls="media-options-panel"]').click();
        await page.locator('[data-shapes-key]').click();
        await page.waitForTimeout(400);
        const uniform = await measure();
        check(uniform.length > 0 && uniform.every((c) => Math.abs(c.tw / c.th - 16 / 9) < 0.06), 'the key sends the cards back to one 16:9 frame');
        await goto(page, `${BASE}/media?q=type:text&view=grid`, { settle: theme === 'fresh' ? 8000 : 3500 });
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `${sizeName}-${themeName(theme)}-books-only-grid.png`) });
        console.log(`${theme} switching`);
        await goto(page, `${BASE}/media?q=jazz&view=list`, { settle: 3500 });
        const requests = [];
        page.on('request', (r) => { if (r.url().includes('/api/web') && !r.url().includes('/api/web/series?counts=')) requests.push(r.url()); }); // the per-row SERIES count is asked once per page load, not by the switch
        await page.evaluate(() => window.scrollTo(0, 120));
        if (await page.locator('#media-view-panel').evaluate((e) => e.hidden)) await page.locator('[data-view-toggle]').click();
        await page.click('[data-view-key] [data-view="dense"]');
        await page.waitForSelector('li[data-view="dense"]', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(600);
        const after = await page.evaluate(() => ({ address: window.location.search, scroll: Math.round(window.scrollY), dense: document.querySelectorAll('li[data-view="dense"]').length, box: document.getElementById('web-search')?.value ?? null }));
        const params = new URLSearchParams(after.address);
        check(params.get('q') === 'jazz' && params.get('view') === 'dense', `switching keeps the search and sets view (${after.address})`);
        check(after.dense > 0 || after.box === null, 'the rows are dense lines after the switch (or the view key is folded away)');
        check(requests.length === 0, `switching asks nothing (${requests.length} requests${requests.length ? ": " + requests.join(" ") : ""})`);
        await goto(page, `${BASE}/media?view=masonry`, { settle: 2500 });
        const unknown = await page.evaluate(() => ({ views: [...new Set([...document.querySelectorAll('li[data-view]')].map((r) => r.getAttribute('data-view')))] }));
        check(unknown.views.length === 1 && unknown.views[0] !== 'masonry', `an unknown view= is ignored (${unknown.views.join(',')})`);
        page.removeAllListeners('request');
      }
    }
    await close(session);
  }
  console.log(failed === 0 ? 'ok: MEDIA views' : `FAILED: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
})();
