/*
 * The asleep page (R1205-27; Luke's Q14, 2026-12-05: "Yes, with the pings (Recommended)"), against a LOCAL mock dev
 * server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-phone-asleep.cjs
 * A phone (390x700, a phone user agent set in the browser itself):
 *  1. Inside the DEBASER Android app (its bridge faked on the page): a phone page registers no worker.
 *  2. A phone page in a browser registers the site's worker (/sw.js, for the whole site) and it keeps /asleep.
 *  3. The site unreachable (the browser offline): opening a phone page shows the asleep page at that address, saying the
 *     PHONE is offline (not SERVER), when the site last answered, TRY AGAIN, in the reader's theme colours, nothing
 *     sideways at 390.
 *  4. TRY AGAIN while still unreachable: it stays, the key comes back.
 *  5. The connection back: the page opens the address asked for by itself, no tap.
 *  6. The page as SERVER off shows it (the phone online): DEBASER_OS IS ASLEEP and the switched-off line.
 *  7. A site that takes the call and never answers: the ask is given up on after 10 s and TRY AGAIN comes back.
 *  8. /asleep opened straight while the site is up: TRY AGAIN opens /m (no reload loop).
 * What the worker does with each kind of answer (a 530, a 404, data requests) is Temp/check-asleep-sw.cjs. The worker
 * and its store are removed from the drive's browser profile on the way out. Hard limit 8 minutes.
 */
const { open, goto, close } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const base = at === -1 ? '' : process.argv[at + 1];
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-asleep: local dev servers only (--base, or through Temp/run-mock-drive.cjs)');
  process.exit(2);
}

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sessions = new Set();
setTimeout(async () => {
  console.log('FAIL  drive-phone-asleep: stopped at its 8-minute limit');
  await Promise.race([Promise.all([...sessions].map((s) => close(s).catch(() => null))), sleep(10000)]);
  process.exit(3);
}, 8 * 60 * 1000).unref();

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

async function phone() {
  const session = await open({ size: [390, 700], mobile: true });
  sessions.add(session);
  await session.context.setExtraHTTPHeaders({ 'user-agent': UA, 'sec-ch-ua-mobile': '?1' });
  await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  session.cdp = await session.context.newCDPSession(session.page);
  await session.cdp.send('Network.setUserAgentOverride', { userAgent: UA, userAgentMetadata: { brands: [{ brand: 'Chromium', version: '131' }], fullVersion: '131.0.0.0', platform: 'Android', platformVersion: '14.0.0', architecture: '', model: 'Pixel 8', mobile: true } });
  return session;
}

/** Every worker and asleep store of this site gone from the profile (the profile is shared by the drives). */
const forget = (page) =>
  page.evaluate(async () => {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const name of await caches.keys()) if (name.startsWith('debaser-asleep-')) await caches.delete(name);
    return (await navigator.serviceWorker.getRegistrations()).length;
  });
/** Offline as a phone with no signal: the browser's network, and the extra channel the phone user agent is set through (that channel's own network settings would otherwise keep navigator.onLine true). */
const offline = async (session, on) => {
  await session.context.setOffline(on);
  await session.cdp.send('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
};
const load = (page, where) => goto(page, `${base}${where}`, { settle: 2000, timeout: 60000 }).catch(() => goto(page, `${base}${where}`, { settle: 2000, timeout: 60000 }));

(async () => {
  const session = await phone();
  const { page, context } = session;
  try {
    // A clean start: whatever an earlier run left in the shared profile goes first.
    await load(page, '/m/settings');
    await forget(page);

    /* 1. Inside the Android app: no worker. */
    {
      const bridge = await context.newPage();
      await bridge.addInitScript(() => {
        window.debaserShell = { postMessage: () => undefined };
      });
      await load(bridge, '/m/settings');
      await sleep(6000);
      const regs = await bridge.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map((r) => r.active?.scriptURL ?? r.installing?.scriptURL ?? r.waiting?.scriptURL ?? '?'));
      ok('1 inside the DEBASER app (bridge on the page): a phone page registers no worker', regs.length === 0, JSON.stringify(regs));
      await bridge.close();
    }

    /* 2. In a browser: the site's worker, for the whole site, and the asleep page kept. */
    await load(page, '/m/settings');
    const kept = await page.evaluate(async () => {
      const ready = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 20000))]);
      if (ready === null) return { worker: null };
      let page = false;
      for (let i = 0; i < 40 && !page; i += 1) {
        page = !!(await (await caches.open('debaser-asleep-v1')).match('/asleep'));
        if (!page) await new Promise((r) => setTimeout(r, 500));
      }
      return { worker: ready.active?.scriptURL ?? null, scope: ready.scope, page };
    });
    ok('2 a phone page registers the site\'s worker (/sw.js) for the whole site', kept.worker !== null && new URL(kept.worker).pathname === '/sw.js' && new URL(kept.scope).pathname === '/', JSON.stringify(kept));
    ok('2 ...and it keeps the asleep page', kept.page === true);
    // One more page so the worker controls this tab and notes "last answered".
    await load(page, '/m/settings');
    const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);

    /* 3. The site unreachable. */
    await offline(session, true);
    let asleep = null;
    try {
      await page.goto(`${base}/m/forum`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForSelector('[data-asleep]', { timeout: 10000 });
      await sleep(1000);
      asleep = await page.evaluate(() => {
        const css = (el, p) => getComputedStyle(el).getPropertyValue(p).trim();
        const root = document.documentElement;
        const last = document.getElementById('last');
        return {
          title: document.querySelector('h1')?.textContent,
          why: root.getAttribute('data-asleep-why'),
          line: document.getElementById('why')?.textContent,
          key: document.getElementById('again')?.textContent,
          last: last && !last.hidden ? last.textContent : null,
          theme: root.getAttribute('data-theme'),
          paper: css(root, '--color-paper'),
          background: getComputedStyle(document.body).backgroundColor,
          wide: `${root.scrollWidth}/${window.innerWidth}`,
          url: location.pathname,
          online: navigator.onLine,
        };
      });
    } catch (error) {
      console.log(`      asleep: ${error.message.split('\n')[0]}`);
    }
    ok('3 site unreachable: a phone page shows the asleep page at the address asked for', asleep !== null && asleep.url === '/m/forum', `${JSON.stringify(asleep)} (controlled before: ${controlled})`);
    ok('3 ...saying this PHONE is offline, not SERVER', asleep !== null && asleep.why === 'offline' && asleep.title === 'THIS PHONE IS OFFLINE' && /BACK ONLINE/.test(asleep.line ?? ''), asleep ? `${asleep.title} / ${asleep.line}` : '');
    ok('3 ...says when the site last answered, and has TRY AGAIN', asleep !== null && /^IT LAST ANSWERED .+\.$/.test(asleep.last ?? '') && asleep.key === '[ TRY AGAIN ]', asleep ? `${asleep.last} / ${asleep.key}` : '');
    const toRgb = async (colour) => page.evaluate((c) => {
      const probe = document.createElement('i');
      probe.style.color = c;
      document.body.appendChild(probe);
      const rgb = getComputedStyle(probe).color;
      probe.remove();
      return rgb;
    }, colour);
    const paperRgb = asleep ? await toRgb(asleep.paper) : null;
    ok('3 ...in the reader\'s theme colours (the boot script ran: a theme set, the field is its paper)', asleep !== null && !!asleep.theme && paperRgb === asleep.background, asleep ? `${asleep.theme} paper ${asleep.paper}=${paperRgb} body ${asleep.background}` : '');
    const [sw, iw] = (asleep?.wide ?? '1/0').split('/').map(Number);
    ok('3 ...nothing sideways at 390', asleep !== null && sw <= iw, asleep?.wide);

    /* 4. TRY AGAIN, still unreachable. */
    let still = null;
    if (asleep !== null) {
      await page.click('#again');
      await sleep(3000);
      still = await page.evaluate(() => ({ asleep: !!document.querySelector('[data-asleep]'), key: document.getElementById('again')?.textContent, disabled: document.getElementById('again')?.disabled }));
    }
    ok('4 TRY AGAIN while still unreachable: the page stays, the key comes back', still !== null && still.asleep && still.key === '[ TRY AGAIN ]' && still.disabled === false, JSON.stringify(still));

    /* 5. The connection back: no tap, the page asks at once and opens FORUM. */
    await offline(session, false);
    let back = null;
    if (asleep !== null) {
      back = await page.waitForSelector('[data-phone-forum]', { timeout: 30000 }).then(() => true).catch(() => false);
    }
    ok('5 the connection back: the page opens the address asked for (FORUM) by itself, no tap', back === true, new URL(page.url()).pathname);

    /* 6. As SERVER off shows it: the phone online, the kept page. */
    let off = null;
    try {
      await load(page, '/asleep');
      off = await page.evaluate(() => ({ title: document.querySelector('h1')?.textContent, why: document.documentElement.getAttribute('data-asleep-why'), line: document.getElementById('why')?.textContent }));
    } catch (error) {
      console.log(`      server off: ${error.message.split('\n')[0]}`);
    }
    ok('6 the phone online (SERVER off): DEBASER_OS IS ASLEEP and the switched-off line', off !== null && off.why === 'asleep' && off.title === 'DEBASER_OS IS ASLEEP' && /SWITCHED OFF/.test(off.line ?? ''), JSON.stringify(off));

    /* 7. A site that takes the call and never answers: the ask is given up on (10 s), the key comes back. */
    let stuck = null;
    if (off !== null) {
      await page.evaluate(() => {
        window.__realFetch = window.fetch;
        window.fetch = (url, options) => new Promise((resolve, reject) => {
          options?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        });
      });
      await page.click('#again');
      const asking = await page.evaluate(() => document.getElementById('again')?.textContent);
      await sleep(12000);
      stuck = await page.evaluate(() => ({ key: document.getElementById('again')?.textContent, disabled: document.getElementById('again')?.disabled }));
      stuck.asking = asking;
      await page.evaluate(() => { window.fetch = window.__realFetch; });
    }
    ok('7 a site that never answers: given up on after 10 s, TRY AGAIN back', stuck !== null && stuck.asking === '[ ASKING... ]' && stuck.key === '[ TRY AGAIN ]' && stuck.disabled === false, JSON.stringify(stuck));

    /* 8. /asleep opened straight with the site up: TRY AGAIN goes to the phone's front page, not round in a loop. */
    let front = null;
    if (off !== null) {
      await page.click('#again');
      front = await page.waitForURL((u) => new URL(u).pathname === '/m', { timeout: 30000 }).then(() => new URL(page.url()).pathname).catch(() => new URL(page.url()).pathname);
    }
    ok('8 /asleep opened straight, site up: TRY AGAIN opens /m', front === '/m', String(front));
    ok('no page errors', session.log.errors.length === 0, session.log.errors.slice(0, 3).join(' | '));
  } finally {
    await offline(session, false).catch(() => null);
    const left = await load(page, '/m/settings').then(() => forget(page)).catch(() => -1);
    console.log(`  (workers left in the drive profile: ${left})`);
    await close(session);
    sessions.delete(session);
  }

  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-asleep: ${results.length - failed}/${results.length} passed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error(error);
  await Promise.all([...sessions].map((s) => close(s).catch(() => null)));
  process.exit(1);
});
