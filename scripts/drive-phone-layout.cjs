// What a phone gets by default: THE DISC on AUTOMATIC since 2027-01-01 (docs/disc.md), /m with OLDER PHONE VIEW (R1201-18; Luke, 2026-12-01: "make the phone view on mobile devices default, they can still acess
// desktop view through browser settings, make it an option in preferances too tho"), against a LOCAL dev server only
// (mock data sources, mock sign-in):
//   node Temp/run-mock-drive.cjs scripts/drive-phone-layout.cjs [--only=<section>]   (or give a running server's address)
// Never point it at the live site.
//
// What it drives, in a real browser at 390x700 with touch:
// 1. The browser's own report: a phone (phone user agent, Sec-CH-UA-Mobile ?1) lands on HOME from `/`; "Desktop site"
//    (a desktop user agent and ?0, as Chrome sends with the box ticked) keeps the desktop, even after an old saved
//    `phone`; a saved PHONE (`phone-always`) sends even a desktop user agent to the older HOME at /m.
// 2. Google's sign-in coming back, both shapes (the live site's client is Supabase's default, the implicit flow:
//    `/account#access_token=...`; PKCE's `?code=` is driven too): a phone lands on /m/account with the `#` or `?` kept.
//    Signed in (mock), the account card shows and no warning. Not signed in after a return, or a return carrying
//    Google's error: the screen says the sign-in did not finish, in plain words, with TRY ON THE DESKTOP PAGE (this visit
//    only: `/account?layout=desktop`, nothing saved) and USE THE DESKTOP SITE (saved). Both keys are pressed.
// 3. PHONE VIEW on the desktop title bar (touch screens): from a saved DESKTOP on a phone it takes the cookie away
//    (AUTOMATIC) and opens HOME; on a browser that does not report a phone it saves PHONE.
// 4. DESKTOP on the phone's top line (MEDIA with a search): the desktop MEDIA on the same search, DESKTOP saved, its words
//    saying the way back; then the round trip, PHONE VIEW on that phone's desktop title bar back to HOME. And LAYOUT in
//    the phone's SETTINGS: three choices, the one that is on said in words, each pressed and saved.
// 5. LAYOUT in the desktop's PREFERENCES (R1201-18 commit 3), a computer at 1366x768 with PREFERENCES open: one line
//    under BACKGROUND and above CURSOR, the height it adds (measured with it and with it taken out), the one on marked;
//    PHONE VIEW opens HOME and saves PHONE, back on /forum DESKTOP VIEW saves DESKTOP and AUTOMATIC takes the cookie away.
// 6. A computer on a phone address (R1205-28): sent to the desktop page showing the same thing; a phone, the ANDROID app's
//    web view and a saved PHONE stay; the LAYOUT switch still answers a computer (`--only=computer`).
// 7. A shared window link (R1201-18's last piece, the coordinator 2026-12-06): a phone opening `/forum?letter=<id>` (with
//    a junk word) follows the proxy's 307 to `/m/letters/<id>`, the junk word dropped, on a phone screen; WhatsApp's link
//    preview fetcher asking the same address gets the desktop page itself (200, with its title), no forward
//    (`--only=window`). The letter id is a made-up one: mock letters live in the page's memory, so the letter's screen
//    says this browser cannot see it, which is still the letter's own phone screen.
const path = require('node:path');
const fs = require('node:fs');
const { open, goto, close } = require('./browser.cjs');

// The server: `--base <url>` (Temp/run-mock-drive.cjs starts one and passes it) or the first argument.
const baseAt = process.argv.indexOf('--base');
const base = (baseAt !== -1 ? process.argv[baseAt + 1] : process.argv[2]?.startsWith('http') ? process.argv[2] : null) || '';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-layout: local dev servers only');
  process.exit(2);
}
// A hard limit of its own (coordinator, 2026-12-06: a run hung for hours holding a lane): at 10 minutes every open browser
// is closed and the drive exits non-zero.
const openSessions = new Set();
setTimeout(async () => {
  console.log('FAIL  drive-phone-layout: stopped at its 10-minute limit');
  await Promise.race([Promise.all([...openSessions].map((s) => close(s).catch(() => null))), new Promise((r) => setTimeout(r, 10000))]);
  process.exit(3);
}, 10 * 60 * 1000).unref();
const outDir = path.join(__dirname, '..', 'Temp', 'drive-phone-layout');
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PHONE = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 'sec-ch-ua-mobile': '?1' };
// Chrome on the same phone with "Desktop site" ticked: a desktop user agent, and the hint turned to ?0.
const DESKTOP_SITE = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'sec-ch-ua-mobile': '?0' };

async function phoneSession(headers, cookie = null) {
  const session = await open({ size: [390, 700], mobile: true, reducedMotion: true });
  openSessions.add(session);
  await session.context.setExtraHTTPHeaders(headers);
  // The browser itself takes the user agent and the hint, so the page's own requests (Next's in-page navigation and
  // prefetches) send them too, as a real phone does; extra headers alone left those on the desktop browser's own user
  // agent and ?0, which the /m rule (R1205-28) rightly sends to the desktop page.
  const phone = headers['sec-ch-ua-mobile'] === '?1';
  const cdp = await session.context.newCDPSession(session.page);
  await cdp.send('Network.setUserAgentOverride', {
    userAgent: headers['user-agent'],
    userAgentMetadata: { brands: [{ brand: 'Chromium', version: '131' }], fullVersion: '131.0.0.0', platform: phone ? 'Android' : 'Linux', platformVersion: phone ? '14.0.0' : '', architecture: phone ? '' : 'x86', model: phone ? 'Pixel 8' : '', mobile: phone },
  });
  if (cookie !== null) await session.context.addCookies([{ name: 'debaser-layout', value: cookie, url: base }]);
  // What the browser actually sent for the first page (logged once per session, so a run shows the hint is real).
  session.sent = null;
  session.page.on('request', (request) => {
    if (session.sent === null && request.isNavigationRequest()) {
      void request.allHeaders().then((all) => {
        if (session.sent === null) session.sent = `${all['sec-ch-ua-mobile'] ?? '(no hint)'} ${/Mobile/.test(all['user-agent'] ?? '') ? 'phone UA' : 'desktop UA'}`;
      });
    }
  });
  return session;
}
const where = (page) => {
  const url = new URL(page.url());
  return { path: url.pathname, search: url.search, hash: url.hash };
};
const layoutCookie = async (session) => (await session.context.cookies(base)).find((c) => c.name === 'debaser-layout')?.value ?? null;
const isPhoneScreen = (page) => page.evaluate(() => document.querySelector('main.phone-screen, [data-phone-home], [data-disc]') !== null);
/** Where AUTOMATIC's phone stands for a phone address: the same one on the record. */
const onRecord = (address) => address.replace(/^\/m/, '/m/disc');
const text = (page, selector) => page.evaluate((s) => document.querySelector(s)?.textContent?.replace(/\s+/g, ' ').trim() ?? null, selector);

async function waitFor(page, fn, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await page.evaluate(fn).catch(() => false)) return true;
    await sleep(250);
  }
  return false;
}

/* --- 1. the browser's own report ------------------------------------------------------------------------ */
async function reportRuns() {
  const cases = [
    { name: 'a phone, AUTOMATIC (no cookie): / lands on THE DISC', headers: PHONE, cookie: null, phone: '/m/disc' },
    { name: 'a phone with "Desktop site" ticked: / stays on the desktop', headers: DESKTOP_SITE, cookie: null, phone: false },
    { name: 'an old saved "phone" with "Desktop site" ticked: the desktop (nobody stuck)', headers: DESKTOP_SITE, cookie: 'phone', phone: false },
    { name: 'an old saved "phone" without the box: THE DISC (it is AUTOMATIC now)', headers: PHONE, cookie: 'phone', phone: '/m/disc' },
    { name: 'a phone with DESKTOP saved: the desktop', headers: PHONE, cookie: 'desktop', phone: false },
    { name: 'PHONE saved (phone-always) with "Desktop site" ticked: the older HOME', headers: DESKTOP_SITE, cookie: 'phone-always', phone: '/m' },
  ];
  for (const one of cases) {
    const session = await phoneSession(one.headers, one.cookie);
    try {
      await goto(session.page, `${base}/`, { settle: 1500 });
      const at = where(session.page);
      const onPhone = at.path.startsWith('/m') && (await isPhoneScreen(session.page));
      ok(one.name, one.phone === false ? !onPhone : onPhone && at.path === one.phone, `at ${at.path}; sent ${session.sent}`);
    } finally {
      await close(session);
    }
  }
}

/* --- 2. Google's sign-in coming back ----------------------------------------------------------------------- */
const UNFINISHED = '[data-sign-in-unfinished]';
async function signInMock(page) {
  await goto(page, `${base}/m/account`, { settle: 1500 });
  await page.waitForSelector('form.phone-form', { timeout: 20000 });
  await page.fill('input[autocomplete="username"]', 'ADMIN1212');
  await page.fill('input[autocomplete="current-password"]', 'ADMIN1212');
  await page.click('form.phone-form button[type="submit"]');
  return waitFor(page, () => document.body.textContent.includes('SIGN OUT'), 20000);
}

async function returnRuns() {
  const shapes = [
    { name: '#access_token (the live shape)', address: '/account#access_token=drive-not-a-token&token_type=bearer&expires_in=3600', keeps: (at) => at.hash.includes('access_token=') },
    { name: '?code= (PKCE shape)', address: '/account?code=drive-not-a-code', keeps: (at) => at.search.includes('code=') },
  ];
  // Signed in (mock): the return lands on the account card, no warning.
  for (const shape of shapes) {
    const session = await phoneSession(PHONE);
    try {
      const signedIn = await signInMock(session.page);
      await goto(session.page, `${base}${shape.address}`, { settle: 2500 });
      const at = where(session.page);
      ok(`sign-in return, ${shape.name}, signed in: lands on ACCOUNT on the record, return kept`, at.path === '/m/disc/account' && shape.keeps(at), `${at.path}${at.search}${at.hash.slice(0, 20)}; mock sign-in ${signedIn}; sent ${session.sent}`);
      const card = await waitFor(session.page, () => document.body.textContent.includes('SIGN OUT'));
      const warned = await session.page.$(UNFINISHED);
      ok(`sign-in return, ${shape.name}, signed in: the account card, no warning`, card && warned === null);
    } finally {
      await close(session);
    }
  }
  // Not signed in after a return (the forced failure), and a return carrying Google's own error.
  const failures = [
    ...shapes.map((shape) => ({ ...shape, words: null })),
    { name: 'Google said no (#error)', address: '/account#error=access_denied&error_code=403&error_description=The+user+denied+the+request', keeps: (at) => at.hash.includes('error='), words: 'The user denied the request' },
    { name: 'Google said no (?error)', address: '/account?error=server_error&error_description=Unable+to+exchange+external+code', keeps: (at) => at.search.includes('error='), words: 'Unable to exchange external code' },
  ];
  for (const shape of failures) {
    const session = await phoneSession(PHONE);
    try {
      await goto(session.page, `${base}${shape.address}`, { settle: 2500 });
      const at = where(session.page);
      ok(`sign-in that did not finish, ${shape.name}: lands on ACCOUNT on the record`, at.path === '/m/disc/account' && shape.keeps(at), `${at.path}${at.search.slice(0, 30)}${at.hash.slice(0, 20)}`);
      const shown = await waitFor(session.page, () => document.querySelector('[data-sign-in-unfinished]') !== null, 12000);
      const words = shown ? await text(session.page, UNFINISHED) : null;
      ok(`sign-in that did not finish, ${shape.name}: the screen says so in plain words`, shown && /DIDN.T FINISH/i.test(words ?? '') && (shape.words === null || (words ?? '').includes(shape.words)), words ?? 'no warning on the screen');
      if (!shown) continue;
      const once = await session.page.$(`${UNFINISHED} a[href="/account?layout=desktop"]`);
      const saved = await session.page.$(`${UNFINISHED} a[href^="/m/switch?to=desktop"]`);
      ok(`sign-in that did not finish, ${shape.name}: both ways to the desktop are offered`, once !== null && saved !== null);
      if (shape.name.startsWith('#access_token')) {
        await Promise.all([session.page.waitForNavigation({ timeout: 30000 }).catch(() => null), once.click()]);
        await sleep(2000);
        const there = where(session.page);
        ok('TRY ON THE DESKTOP PAGE opens the desktop /account for this visit, saving nothing', there.path === '/account' && !(await isPhoneScreen(session.page)) && (await layoutCookie(session)) === null, `${there.path}${there.search}; cookie ${await layoutCookie(session)}`);
        await goto(session.page, `${base}/`, { settle: 1500 });
        ok('...and the next front door is the phone again (nothing was saved)', where(session.page).path === '/m/disc', where(session.page).path);
        await goto(session.page, `${base}${shape.address}`, { settle: 2500 });
        await waitFor(session.page, () => document.querySelector('[data-sign-in-unfinished]') !== null, 12000);
        const savedKey = await session.page.$(`${UNFINISHED} a[href^="/m/switch?to=desktop"]`);
        if (savedKey !== null) await Promise.all([session.page.waitForNavigation({ timeout: 30000 }).catch(() => null), savedKey.click()]);
        await sleep(2000);
        ok('USE THE DESKTOP SITE saves DESKTOP and opens the desktop /account', where(session.page).path === '/account' && (await layoutCookie(session)) === 'desktop', `${where(session.page).path}; cookie ${await layoutCookie(session)}`);
      }
      await session.page.screenshot({ path: path.join(outDir, `unfinished-${shape.name.replace(/[^a-z]+/gi, '-')}.png`) });
    } finally {
      await close(session);
    }
  }
}

/* --- 3. PHONE VIEW on the desktop title bar -------------------------------------------------------------- */
async function phoneViewRuns() {
  const runs = [
    { name: 'a phone with DESKTOP saved', headers: PHONE, cookie: 'desktop', expect: null, home: '/m/disc' },
    { name: 'a touch browser that does not report a phone ("Desktop site", a tablet)', headers: DESKTOP_SITE, cookie: null, expect: 'phone-always', home: '/m' },
  ];
  for (const run of runs) {
    const session = await phoneSession(run.headers, run.cookie);
    try {
      await goto(session.page, `${base}/forum`, { settle: 3000 });
      const key = await session.page.waitForSelector(`a[href^="/m/switch?to=phone-view"]`, { state: 'visible', timeout: 30000 }).catch(() => null);
      ok(`PHONE VIEW is on the desktop title bar for ${run.name}`, key !== null);
      if (key === null) continue;
      await Promise.all([session.page.waitForNavigation({ timeout: 30000 }).catch(() => null), key.click()]);
      await sleep(2000);
      const cookie = await layoutCookie(session);
      ok(`PHONE VIEW for ${run.name}: opens ${run.home} and saves ${run.expect === null ? 'AUTOMATIC (no cookie)' : 'PHONE'}`, where(session.page).path === run.home && cookie === run.expect, `${where(session.page).path}; cookie ${cookie}`);
      await goto(session.page, `${base}/`, { settle: 1500 });
      ok(`...and / goes on to ${run.home} after it (${run.name})`, where(session.page).path === run.home, where(session.page).path);
    } finally {
      await close(session);
    }
  }
}

/* --- 4. the DESKTOP key on the phone's top line, and LAYOUT in the phone's SETTINGS (commit 2) ------------- */
async function desktopKeyRuns() {
  // The round trip the coordinator asked for (B): DESKTOP on a phone screen saves DESKTOP for good, its words say the way
  // back, and the desktop title bar's PHONE VIEW is there on that phone and brings it back.
  const session = await phoneSession(PHONE, 'phone-always'); // DESKTOP is a key of the older layout's top line
  try {
    // A cold dev server can take longer than one load's wait to make MEDIA with a search the first time: one more try.
    await goto(session.page, `${base}/m/media?q=moon`, { settle: 3000 }).catch(() => goto(session.page, `${base}/m/media?q=moon`, { settle: 3000 }));
    const key = await session.page.waitForSelector('header.phone-top-line a[data-desktop-key]', { state: 'visible', timeout: 30000 }).catch(() => null);
    ok('DESKTOP is on the phone top line', key !== null);
    const widths = await session.page.evaluate(() => {
      const line = document.querySelector('header.phone-top-line');
      return `page ${document.documentElement.scrollWidth}/${window.innerWidth}, top line ${line ? line.scrollWidth : -1}/${line ? line.clientWidth : -1}`;
    });
    const [pw, vw, lw, lc] = widths.match(/\d+/g).map(Number);
    ok('390 wide: no sideways scroll, the top line fits with DESKTOP in it', pw <= vw && lw <= lc, widths);
    if (key !== null) {
      const words = (await key.getAttribute('data-explain')) ?? '';
      ok('DESKTOP\'s words say the way back (PHONE VIEW in the title bar, or LAYOUT in PREFERENCES)', /PHONE VIEW in the title bar/.test(words) && /LAYOUT in PREFERENCES/.test(words), words);
      await Promise.all([session.page.waitForNavigation({ timeout: 30000 }).catch(() => null), key.click()]);
      await sleep(2000);
      const at = where(session.page);
      ok('DESKTOP on MEDIA opens the desktop MEDIA with the same search, and saves DESKTOP', at.path === '/media' && at.search === '?q=moon' && (await layoutCookie(session)) === 'desktop', `${at.path}${at.search}; cookie ${await layoutCookie(session)}`);
      // The desktop board's first build on a cold mock server can take longer than goto's 20 seconds (seen on the PC).
      await goto(session.page, `${base}/`, { settle: 1500, timeout: 60000 }).catch(() => goto(session.page, `${base}/`, { settle: 1500, timeout: 60000 }));
      ok('...and / stays on the desktop after it', where(session.page).path !== '/m', where(session.page).path);
      await goto(session.page, `${base}/forum`, { settle: 3000 });
      const back = await session.page.waitForSelector(`a[href^="/m/switch?to=phone-view"]`, { state: 'visible', timeout: 30000 }).catch(() => null);
      ok('the round trip: PHONE VIEW is on the desktop title bar on that phone', back !== null);
      if (back !== null) {
        await Promise.all([session.page.waitForNavigation({ timeout: 30000 }).catch(() => null), back.click()]);
        await sleep(2000);
        ok('...and PHONE VIEW brings it back to AUTOMATIC, which is THE DISC', where(session.page).path === '/m/disc' && (await layoutCookie(session)) === null, `${where(session.page).path}; cookie ${await layoutCookie(session)}`);
      }
    }
  } finally {
    await close(session);
  }

  // LAYOUT in the phone's SETTINGS: the three choices, the one that is on said in words, each one pressed.
  const settings = await phoneSession(PHONE);
  try {
    const marked = async () => settings.page.evaluate(() => {
      const on = document.querySelector('[data-layout-row] [aria-current="true"]');
      return on ? `${on.getAttribute('data-layout-choice')} ${/ - ON$/.test(on.querySelector('span')?.textContent?.trim() ?? '') ? 'says ON' : 'no word'}` : null;
    });
    await goto(settings.page, `${base}/m/settings`, { settle: 3000 });
    const count = await settings.page.evaluate(() => document.querySelectorAll('[data-layout-row] [data-layout-choice]').length);
    ok('SETTINGS: LAYOUT has its three choices, AUTOMATIC on and said in words', count === 3 && (await waitFor(settings.page, () => document.querySelector('[data-layout-row] [aria-current="true"]') !== null)) && (await marked()) === 'auto says ON', `${count} choices; on: ${await marked()}`);
    for (const [choice, cookie, path] of [['phone', 'phone-always', '/m/settings'], ['auto', null, onRecord('/m/settings')], ['desktop', 'desktop', '/forum']]) {
      const key = await settings.page.waitForSelector(`[data-layout-row] a[data-layout-choice="${choice}"]`, { state: 'visible', timeout: 30000 }).catch(() => null);
      if (key === null) {
        ok(`SETTINGS: ${choice} is there`, false);
        continue;
      }
      await Promise.all([settings.page.waitForNavigation({ timeout: 30000 }).catch(() => null), key.click()]);
      await sleep(2000);
      if (path !== '/forum') await waitFor(settings.page, () => document.querySelector('[data-layout-row] [aria-current="true"]') !== null);
      const saved = await layoutCookie(settings);
      const on = path !== '/forum' ? await marked() : 'desktop page';
      ok(`SETTINGS: ${choice} saves ${cookie ?? 'no cookie'} and lands on ${path}${path !== '/forum' ? ', marked' : ''}`, where(settings.page).path === path && saved === cookie && (path === '/forum' || on === `${choice} says ON`), `${where(settings.page).path}; cookie ${saved}; ${on}`);
    }
  } finally {
    await close(settings);
  }
}

/* --- 5. LAYOUT in the desktop's PREFERENCES --------------------------------------------------------------- */
// A computer at 1366 x 768 with PREFERENCES saved open, as FRONTEND's drive-settings-sheet.cjs opens it (read, not run).
async function preferencesSession() {
  const screen = { w: 1366, h: 768 };
  const session = await open({ size: [screen.w, screen.h], reducedMotion: true });
  openSessions.add(session);
  const h =Math.min(620, Math.round((screen.h - 46) * 0.78));
  const layout = { standard: { screen, windows: { preferences: { rect: { x: screen.w - 392, y: screen.h - 112 - h, w: 384, h }, group: null, open: true, restore: null } }, order: ['preferences'] } };
  const seed = { 'debaser.site.backdrop.v2': 'aquarium', 'debaser.site.theme.v2': 'dark', 'debaser.windows.guest.v1': JSON.stringify(layout) };
  await session.context.addInitScript((s) => {
    for (const [key, value] of Object.entries(JSON.parse(s))) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, JSON.stringify(seed));
  return session;
}
const ROW = '[data-dock-window="preferences"] [data-layout-section]';
const marked = (page) => page.evaluate((row) => document.querySelector(`${row} [aria-current="true"]`)?.getAttribute('data-layout-choice') ?? 'none', ROW);

async function onForumWithRow(page, search = '') {
  await goto(page, `${base}/forum${search}`);
  return waitFor(page, () => document.querySelector('[data-dock-window="preferences"] [data-layout-section] [aria-current="true"]') !== null, 60000);
}

async function pressAndLand(session, choice, landing) {
  const { page } = session;
  await Promise.all([page.waitForURL((url) => url.pathname === landing, { timeout: 60000 }).catch(() => null), page.click(`${ROW} a[data-layout-choice="${choice}"]`)]);
  await sleep(500);
  return { at: where(page).path, cookie: await layoutCookie(session) };
}

async function preferencesRuns() {
  const session = await preferencesSession();
  const { page } = session;
  try {
    const ready = await onForumWithRow(page);
    ok('PREFERENCES has the LAYOUT row, one key marked once the page is in the browser', ready);
    if (!ready) return;
    ok('with no choice saved, AUTOMATIC is the one marked', (await marked(page)) === 'auto', await marked(page));
    const m = await page.evaluate((row) => {
      const win = document.querySelector('[data-dock-window="preferences"]');
      const body = win.querySelector('.overflow-y-auto');
      const section = document.querySelector(row);
      const box = (el) => el.getBoundingClientRect();
      const named = (name) => [...win.querySelectorAll('section')].find((s) => s.querySelector('span')?.textContent?.trim() === name) ?? null;
      const keys = [...section.querySelectorAll('a[data-layout-choice]')];
      const word = section.querySelector('span');
      const margin = Number.parseFloat(getComputedStyle(section).marginTop) || 0;
      const after = body.scrollHeight;
      const tops = [word, ...keys].map((el) => Math.round(box(el).top));
      const background = named('BACKGROUND');
      const cursor = named('CURSOR');
      const out = {
        window: Math.round(box(win).height),
        bodyView: body.clientHeight,
        after,
        row: Math.round(box(section).height),
        margin,
        tops,
        labels: keys.map((k) => k.textContent.replace(/\s+/g, ' ').trim()),
        names: keys.map((k) => k.getAttribute('aria-label')),
        widths: `row ${Math.round(section.clientWidth)}px, word and keys ${Math.round([word, ...keys].reduce((sum, el) => sum + box(el).width, 0))}px`,
        belowBackground: background !== null && box(section).top >= box(background).bottom - 1,
        aboveCursor: cursor !== null && box(section).bottom <= box(cursor).top + 1,
        insideWidth: keys.every((k) => box(k).right <= box(section).right + 1),
        why: keys.map((k) => k.getAttribute('data-explain-why') ?? ''),
      };
      section.remove();
      out.before = body.scrollHeight;
      return out;
    }, ROW);
    const added = m.after - m.before;
    console.log(`      PREFERENCES at 1366 x 768: window ${m.window}px, its body shows ${m.bodyView}px; contents ${m.before}px before the row, ${m.after}px after (+${added}px: the row ${m.row}px and its ${m.margin}px margin); ${m.widths}`);
    ok('the row reads LAYOUT [ AUTO ] [ PHONE ] [ DESKTOP ], each key named in full', m.labels.join(' ') === '[ AUTO ] [ PHONE ] [ DESKTOP ]' && m.names.join(',') === 'AUTOMATIC,OLDER PHONE VIEW,DESKTOP VIEW', `${m.labels.join(' ')} / ${m.names.join(',')}`);
    ok('one line: the word and the three keys share a top, inside the window', Math.max(...m.tops) - Math.min(...m.tops) <= 4 && m.insideWidth, m.tops.join(','));
    ok('directly under BACKGROUND and above CURSOR', m.belowBackground && m.aboveCursor);
    ok('PREFERENCES grows by no more than 36px', added > 0 && added <= 36, `+${added}px`);
    ok('every key says it is kept in this browser only', m.why.every((w) => /Kept in this browser only/.test(w)));
    // The measure took the row out to read the height without it: the page again, with the row back.
    await onForumWithRow(page);

    const toPhone = await pressAndLand(session, 'phone', '/m');
    ok('PHONE VIEW opens the phone HOME and saves PHONE', toPhone.at === '/m' && toPhone.cookie === 'phone-always', JSON.stringify(toPhone));
    await page.reload();
    ok('on the computer the saved PHONE now keeps the phone view (/ lands on HOME)', (await (async () => { await goto(page, `${base}/`); return where(page).path; })()) === '/m', where(page).path);

    // With PHONE saved, /forum itself goes to /m/forum since step 8a: one visit on the desktop (?layout=desktop, nothing saved).
    ok('back on the desktop /forum (one visit, ?layout=desktop) the row marks PHONE VIEW', (await onForumWithRow(page, '?layout=desktop')) && (await marked(page)) === 'phone', await marked(page));
    const toDesktop = await pressAndLand(session, 'desktop', '/forum');
    ok('DESKTOP VIEW stays on /forum and saves DESKTOP', toDesktop.at === '/forum' && toDesktop.cookie === 'desktop', JSON.stringify(toDesktop));
    await waitFor(page, () => document.querySelector('[data-dock-window="preferences"] [data-layout-section] [aria-current="true"]') !== null, 60000);
    ok('and DESKTOP VIEW is the one marked', (await marked(page)) === 'desktop', await marked(page));
    const toAuto = await pressAndLand(session, 'auto', '/forum');
    ok('AUTOMATIC stays on /forum and takes the cookie away', toAuto.at === '/forum' && toAuto.cookie === null, JSON.stringify(toAuto));
    await waitFor(page, () => document.querySelector('[data-dock-window="preferences"] [data-layout-section] [aria-current="true"]') !== null, 60000);
    ok('and AUTOMATIC is the one marked', (await marked(page)) === 'auto', await marked(page));
    await page.screenshot({ path: path.join(outDir, 'preferences-layout-1366.png') });
    const errors = session.log.errors.filter((e) => !/supabase|Failed to fetch/i.test(String(e)));
    ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  } finally {
    await close(session);
  }
}

/**
 * 6. A computer on a phone address (R1205-28 push 1): asked as the server sees it (no browser needed for the answer).
 * A computer asking /m, /m/forum?view=gallery or /m/thread/<id> is sent (307) to the desktop page showing the same thing;
 * a phone, the ANDROID app's own web view (its exact user agent: Android, Mobile and "wv"; ANDROID APP lane, 2026-12-06)
 * and a computer with PHONE saved are not; the LAYOUT switch (/m/switch) is reached by a computer and saves its choice.
 */
const ANDROID_APP = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36' };
const COMPUTER = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'sec-ch-ua-mobile': '?0' };

async function computerRuns() {
  const asks = async (address, headers) => {
    const response = await fetch(`${base}${address}`, { redirect: 'manual', headers });
    const location = response.headers.get('location');
    return { status: response.status, to: location === null ? null : (() => { const at = new URL(location, base); return at.pathname + at.search + at.hash; })(), set: response.headers.get('set-cookie') ?? '' };
  };
  const home = await asks('/m', COMPUTER);
  const board = await asks('/m/forum?view=gallery', COMPUTER);
  const post = await asks('/m/thread/phone-post-1', COMPUTER);
  ok('6 a computer on /m, /m/forum?view=gallery and /m/thread/<id> is sent to the desktop page showing the same thing', home.status === 307 && home.to === '/forum' && board.status === 307 && board.to === '/forum?view=gallery' && post.status === 307 && post.to === '/forum#thread-phone-post-1', JSON.stringify({ home, board, post }));
  const phone = await asks('/m/forum', PHONE);
  const app = await asks('/m/forum', ANDROID_APP);
  const appHome = await asks('/m', ANDROID_APP);
  // A phone user agent with the hint saying ?0: what Chrome sends when it re-asks a forwarded request (seen in this drive).
  const mixed = await asks('/m/forum', { ...PHONE, 'sec-ch-ua-mobile': '?0' });
  ok('6 a phone and the ANDROID app\'s own web view on /m are sent to the record\'s same page; a phone whose hint says ?0 stays', phone.to === '/m/disc/forum' && app.to === '/m/disc/forum' && appHome.to === '/m/disc' && mixed.status === 200, JSON.stringify({ phone: phone.to, app: app.to, appHome: appHome.to, phoneUaHintSaysNo: mixed.status }));
  const again = await asks('/m/disc/forum', PHONE);
  const computerThere = await asks('/m/disc/forum', COMPUTER);
  ok('6 the record itself is never forwarded, a phone\'s or a computer\'s', again.status === 200 && computerThere.status === 200, JSON.stringify({ phone: again.status, computer: computerThere.status }));
  const saved = await asks('/m/forum', { ...COMPUTER, cookie: 'debaser-layout=phone-always' });
  const savedDesktopPhone = await asks('/m/forum', { ...PHONE, cookie: 'debaser-layout=desktop' });
  ok('6 a computer with PHONE saved stays; a phone with DESKTOP saved that opens /m itself stays', saved.status === 200 && savedDesktopPhone.status === 200, JSON.stringify({ saved: saved.status, savedDesktopPhone: savedDesktopPhone.status }));
  const toPhone = await asks('/m/switch?to=phone-view&next=%2Fm', COMPUTER);
  const toDesktop = await asks('/m/switch?to=desktop&next=%2Fforum', COMPUTER);
  ok('6 the LAYOUT switch is reached by a computer: PHONE VIEW saves PHONE and goes to /m, DESKTOP VIEW saves DESKTOP', toPhone.to === '/m' && /debaser-layout=phone-always/.test(toPhone.set) && toDesktop.to === '/forum' && /debaser-layout=desktop/.test(toDesktop.set), JSON.stringify({ toPhone, toDesktop }));
}

/* --- 7. a shared window link ------------------------------------------------------------------------------ */
const WHATSAPP = { 'user-agent': 'WhatsApp/2.23.20.0 A' };
async function windowRuns() {
  const LETTER = 'drive-letter-1';
  const session = await phoneSession(PHONE);
  try {
    await goto(session.page, `${base}/forum?letter=${LETTER}&utm_source=whatsapp`, { settle: 1500 });
    const landed = await waitFor(session.page, () => location.pathname.startsWith('/m/disc/letters/') && document.querySelector('[data-disc]') !== null, 30000);
    const at = where(session.page);
    ok('7 a phone opening a shared letter link (/forum?letter=<id>&utm_source=x) lands on /m/disc/letters/<id>, the junk word dropped, on the record', landed && at.path === `/m/disc/letters/${LETTER}` && at.search === '', `at ${at.path}${at.search}; sent ${session.sent}`);
  } finally {
    await close(session);
  }
  const response = await fetch(`${base}/forum?letter=${LETTER}`, { redirect: 'manual', headers: WHATSAPP });
  const html = response.status === 200 ? await response.text() : '';
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null;
  // The desktop page itself, not a phone screen (the site sets no share picture today: the card shows the title).
  const desktop = html.length > 0 && !html.includes('phone-screen');
  ok('7 WhatsApp\'s link preview fetcher on the same address gets the desktop page (200, with its title), never a forward', response.status === 200 && response.headers.get('location') === null && title !== null && desktop, JSON.stringify({ status: response.status, location: response.headers.get('location'), title, desktop }));
}

(async () => {
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7) ?? null;
  if (only === null || only === 'window') await windowRuns();
  if (only === null || only === 'computer') await computerRuns();
  if (only === null || only === 'report') await reportRuns();
  if (only === null || only === 'return') await returnRuns();
  if (only === null || only === 'phone-view') await phoneViewRuns();
  if (only === null || only === 'desktop-key') await desktopKeyRuns();
  if (only === null || only === 'preferences') await preferencesRuns();
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-layout: ${results.length - failed}/${results.length} passed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
