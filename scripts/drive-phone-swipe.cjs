/*
 * The edge swipe back on the phone (R1205-28 push 2; Luke, 2026-12-05: "Phone swipe + desktop links"), against a LOCAL
 * mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-phone-swipe.cjs [--only <n>]
 * Real touches (Chrome's own touch input through CDP) at 390x700, a phone user agent set in the browser itself.
 *  1. A thumb from the left edge across most of the screen on /m/settings: the screen follows it, then it goes back (/m).
 *  2. A short drag from the edge: nothing happens, the screen settles back, nothing scrolls sideways.
 *  3. A drag that starts away from the edge: nothing happens.
 *  4. A drag from the edge that goes more down than across: a scroll, nothing else.
 *  5. On a sideways scroller (FORUM's chip rows): the row is left to scroll, the screen does not go back.
 *  6. With a sheet open (FORUM's NEW POST): nothing happens; the sheet stays open.
 *  7. Reduced motion: nothing slides while the thumb moves, and it still goes back.
 * Hard limit 8 minutes; every browser is closed on the way out.
 */
const { open, goto, close } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const base = at === -1 ? '' : process.argv[at + 1];
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-swipe: local dev servers only (--base, or through Temp/run-mock-drive.cjs)');
  process.exit(2);
}
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt === -1 ? null : Number(process.argv[onlyAt + 1]);
const runs = (n) => only === null || only === n;

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sessions = new Set();
setTimeout(async () => {
  console.log('FAIL  drive-phone-swipe: stopped at its 8-minute limit');
  await Promise.race([Promise.all([...sessions].map((s) => close(s).catch(() => null))), sleep(10000)]);
  process.exit(3);
}, 8 * 60 * 1000).unref();

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

async function phone({ reducedMotion = false } = {}) {
  const session = await open({ size: [390, 700], mobile: true, reducedMotion });
  sessions.add(session);
  await session.context.setExtraHTTPHeaders({ 'user-agent': UA, 'sec-ch-ua-mobile': '?1' });
  await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  session.cdp = await session.context.newCDPSession(session.page);
  await session.cdp.send('Network.setUserAgentOverride', { userAgent: UA, userAgentMetadata: { brands: [{ brand: 'Chromium', version: '131' }], fullVersion: '131.0.0.0', platform: 'Android', platformVersion: '14.0.0', architecture: '', model: 'Pixel 8', mobile: true } });
  return session;
}

const path = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search;
};
/** The screen's own state: its transform, whether it is mid-swipe, and the swipe's mark. */
const screenState = (page) =>
  page.evaluate(() => {
    const main = document.querySelector('main.phone-screen');
    return main === null ? null : { transform: main.style.transform, swiping: main.classList.contains('phone-swiping'), mark: main.getAttribute('data-edge-swipe') };
  });

/**
 * A thumb from `from` to `to` in `steps` moves over `ms`; `mid` runs halfway (the thumb still down) and its answer is kept.
 */
async function swipe(session, from, to, { steps = 12, ms = 300, mid = null } = {}) {
  const { cdp } = session;
  let seen = null;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
  for (let i = 1; i <= steps; i += 1) {
    const x = from[0] + ((to[0] - from[0]) * i) / steps;
    const y = from[1] + ((to[1] - from[1]) * i) / steps;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await sleep(ms / steps);
    if (mid !== null && i === Math.ceil(steps / 2)) seen = await mid();
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return seen;
}

/** /m, then the screen asked for: one step behind it to go back to. */
async function onScreenAfterHome(session, screen) {
  await goto(session.page, `${base}/m`, { settle: 1500, timeout: 60000 }).catch(() => goto(session.page, `${base}/m`, { settle: 1500, timeout: 60000 }));
  await goto(session.page, `${base}${screen}`, { settle: 2500, timeout: 60000 }).catch(() => goto(session.page, `${base}${screen}`, { settle: 2500, timeout: 60000 }));
  await session.page.waitForSelector('main.phone-screen .phone-back-key', { timeout: 30000 }).catch(() => null);
  // Headless desktop Chrome goes back on a sideways overscroll by itself (Android Chrome does not): off for this drive, or
  // every drag would go back whatever the site did.
  await session.page.addStyleTag({ content: 'html, body { overscroll-behavior-x: none; }' }).catch(() => null);
  const under = await session.page.evaluate(() => {
    const hit = document.elementFromPoint(4, 400);
    const main = document.querySelector('main.phone-screen');
    const modal = document.querySelector('[aria-modal="true"]');
    return `under (4,400): ${hit ? hit.tagName.toLowerCase() + '.' + String(hit.className).slice(0, 40) : 'nothing'}, in the screen ${main !== null && hit !== null && main.contains(hit)}; screen ${main ? Math.round(main.getBoundingClientRect().left) + '..' + Math.round(main.getBoundingClientRect().right) : 'none'}; pop-up ${modal ? modal.getAttribute('aria-label') ?? modal.className : 'none'}`;
  });
  console.log(`  (${screen}) ${under}`);
}
const waitPath = (page, wanted, ms = 6000) => page.waitForURL((url) => url.pathname === wanted, { timeout: ms }).then(() => true).catch(() => false);

(async () => {
  const session = await phone();
  const { page } = session;
  try {
    if (runs(1) || runs(2) || runs(3) || runs(4) || runs(8)) await onScreenAfterHome(session, '/m/settings');

    if (runs(1)) {
      const during = await swipe(session, [4, 400], [320, 410], { mid: () => screenState(page) });
      const back = await waitPath(page, '/m');
      ok('1 a thumb from the left edge: the screen follows it', during !== null && /translateX\(\d+(\.\d+)?px\)/.test(during.transform) && during.swiping && during.mark === 'moving', JSON.stringify(during));
      ok('1 ...and let go past a third, it goes back (/m/settings to /m)', back, path(page));
      await onScreenAfterHome(session, '/m/settings');
    }

    if (runs(2)) {
      await swipe(session, [4, 400], [70, 402], { ms: 600 });
      await sleep(500);
      const after = await screenState(page);
      const wide = await page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`);
      const [sw, iw] = wide.split('/').map(Number);
      ok('2 a short drag from the edge: stays, the screen settles back, nothing scrolls sideways', path(page) === '/m/settings' && after !== null && after.transform === '' && !after.swiping && sw <= iw, `${path(page)} ${JSON.stringify(after)} page ${wide}`);
    }

    if (runs(3)) {
      await swipe(session, [60, 400], [340, 400]);
      await sleep(800);
      const after = await screenState(page);
      ok('3 a drag that starts away from the edge: nothing happens', path(page) === '/m/settings' && after !== null && after.mark === null && after.transform === '', `${path(page)} ${JSON.stringify(after)}`);
    }

    if (runs(4)) {
      const during = await swipe(session, [4, 250], [40, 600], { mid: () => screenState(page) });
      await sleep(800);
      ok('4 a drag from the edge that goes more down than across: a scroll, nothing else', path(page) === '/m/settings' && during !== null && during.mark === null && during.transform === '', `${path(page)} during ${JSON.stringify(during)}`);
    }

    if (runs(8)) {
      // From the review: a second finger mid-swipe once left the screen shifted for good.
      if (path(page) !== '/m/settings') await onScreenAfterHome(session, '/m/settings');
      const { cdp } = session;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 4, y: 400 }] });
      for (let x = 14; x <= 94; x += 10) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 401 }] });
        await sleep(25);
      }
      const during = await screenState(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 94, y: 401 }, { x: 250, y: 300 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(800);
      const after = await screenState(page);
      ok('8 a second finger mid-swipe: the screen settles back and stays', path(page) === '/m/settings' && during !== null && during.mark === 'moving' && after !== null && after.transform === '' && after.mark === null && !after.swiping, `${path(page)} during ${JSON.stringify(during)} after ${JSON.stringify(after)}`);
    }

    if (runs(5) || runs(6)) await onScreenAfterHome(session, '/m/forum');

    if (runs(5)) {
      await page.waitForSelector('[data-phone-forum] .phone-media-chips', { timeout: 30000 }).catch(() => null);
      const row = await page.evaluate(() => {
        const rows = [...document.querySelectorAll('main.phone-screen .phone-media-chips')].filter((r) => r.scrollWidth > r.clientWidth + 1);
        const r = rows[0];
        if (!r) return { found: false, rows: document.querySelectorAll('main.phone-screen .phone-media-chips').length };
        // Halfway along, so a drag to the right scrolls the row back (from its very start it would be an overscroll, which
        // headless desktop Chrome turns into its own back).
        r.setAttribute('data-swipe-row', '');
        r.scrollLeft = Math.floor((r.scrollWidth - r.clientWidth) / 2);
        const box = r.getBoundingClientRect();
        return { found: true, label: r.getAttribute('aria-label'), left: box.left, y: box.top + box.height / 2, scroll: r.scrollLeft };
      });
      if (!row.found) ok('5 a sideways chip row on FORUM to swipe on', false, JSON.stringify(row));
      else {
        const x = Math.min(Math.max(row.left + 2, 2), 22);
        const during = await swipe(session, [x, row.y], [x + 260, row.y + 2], { mid: () => screenState(page) });
        await sleep(800);
        const scrolled = await page.evaluate(() => document.querySelector('[data-swipe-row]')?.scrollLeft ?? null);
        ok(`5 on a sideways scroller (FORUM's ${row.label} row, starts at ${Math.round(row.left)} px): the row scrolls, the screen does not go back`, path(page).startsWith('/m/forum') && during !== null && during.mark === null && during.transform === '' && scrolled !== null && scrolled < row.scroll, `${path(page)}; the row scrolled ${row.scroll} to ${scrolled}; during ${JSON.stringify(during)}`);
      }
    }

    if (runs(6)) {
      if (!path(page).startsWith('/m/forum')) await onScreenAfterHome(session, '/m/forum');
      await page.click('[data-phone-new-post]').catch(() => null);
      const sheet = await page.waitForSelector(".phone-sheet[aria-modal=\"true\"]", { timeout: 15000 }).catch(() => null);
      if (sheet === null) ok('6 FORUM\'s NEW POST sheet opens', false);
      else {
        const during = await swipe(session, [4, 300], [320, 305], { mid: () => screenState(page) });
        await sleep(800);
        // Visible ones only: the loading gate stays in the page, hidden, under /m.
        const still = await page.evaluate(() => [...document.querySelectorAll('.phone-sheet[aria-modal="true"]')].some((each) => each.getClientRects().length > 0));
        ok('6 with a sheet open (NEW POST): nothing happens, the sheet stays open', path(page).startsWith('/m/forum') && still && during !== null && during.mark === null && during.transform === '', `${path(page)} sheet open ${still}; during ${JSON.stringify(during)}`);
      }
    }
    ok('no page errors', session.log.errors.length === 0, session.log.errors.slice(0, 3).join(' | '));
  } finally {
    await close(session);
    sessions.delete(session);
  }

  if (runs(7)) {
    const calm = await phone({ reducedMotion: true });
    try {
      await onScreenAfterHome(calm, '/m/settings');
      const during = await swipe(calm, [4, 400], [320, 410], { mid: () => screenState(calm.page) });
      const back = await waitPath(calm.page, '/m');
      ok('7 reduced motion: nothing slides while the thumb moves', during !== null && during.transform === '' && !during.swiping && during.mark === 'moving', JSON.stringify(during));
      ok('7 ...and it still goes back', back, path(calm.page));
    } finally {
      await close(calm);
      sessions.delete(calm);
    }
  }

  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-swipe: ${results.length - failed}/${results.length} passed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error(error);
  await Promise.all([...sessions].map((s) => close(s).catch(() => null)));
  process.exit(1);
});
