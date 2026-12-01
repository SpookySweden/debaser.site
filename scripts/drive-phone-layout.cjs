// Phone view by default (R1201-18; Luke, 2026-12-01: "make the phone view on mobile devices default, they can still acess
// desktop view through browser settings, make it an option in preferances too tho"), against a LOCAL dev server only
// (mock data sources, mock sign-in):
//   node scripts/drive-phone-layout.cjs http://localhost:3371
// Never point it at the live site.
//
// What it drives, in a real browser at 390x700 with touch:
// 1. The browser's own report: a phone (phone user agent, Sec-CH-UA-Mobile ?1) lands on HOME from `/`; "Desktop site"
//    (a desktop user agent and ?0, as Chrome sends with the box ticked) keeps the desktop, even after an old saved
//    `phone`; a saved PHONE (`phone-always`) sends even a desktop user agent to HOME.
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
const path = require('node:path');
const fs = require('node:fs');
const { open, goto, close } = require('./browser.cjs');

const base = process.argv[2] || 'http://localhost:3371';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-layout: local dev servers only');
  process.exit(2);
}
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
  await session.context.setExtraHTTPHeaders(headers);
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
const isPhoneScreen = (page) => page.evaluate(() => document.querySelector('main.phone-screen, [data-phone-home]') !== null);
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
    { name: 'a phone, AUTOMATIC (no cookie): / lands on HOME', headers: PHONE, cookie: null, phone: true },
    { name: 'a phone with "Desktop site" ticked: / stays on the desktop', headers: DESKTOP_SITE, cookie: null, phone: false },
    { name: 'an old saved "phone" with "Desktop site" ticked: the desktop (nobody stuck)', headers: DESKTOP_SITE, cookie: 'phone', phone: false },
    { name: 'an old saved "phone" without the box: HOME (it is AUTOMATIC now)', headers: PHONE, cookie: 'phone', phone: true },
    { name: 'a phone with DESKTOP saved: the desktop', headers: PHONE, cookie: 'desktop', phone: false },
    { name: 'PHONE saved (phone-always) with "Desktop site" ticked: HOME', headers: DESKTOP_SITE, cookie: 'phone-always', phone: true },
  ];
  for (const one of cases) {
    const session = await phoneSession(one.headers, one.cookie);
    try {
      await goto(session.page, `${base}/`, { settle: 1500 });
      const at = where(session.page);
      const onPhone = at.path.startsWith('/m') && (await isPhoneScreen(session.page));
      ok(one.name, onPhone === one.phone, `at ${at.path}; sent ${session.sent}`);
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
      ok(`sign-in return, ${shape.name}, signed in: lands on /m/account, return kept`, at.path === '/m/account' && shape.keeps(at), `${at.path}${at.search}${at.hash.slice(0, 20)}; mock sign-in ${signedIn}; sent ${session.sent}`);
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
      ok(`sign-in that did not finish, ${shape.name}: lands on /m/account`, at.path === '/m/account' && shape.keeps(at), `${at.path}${at.search.slice(0, 30)}${at.hash.slice(0, 20)}`);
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
        ok('...and the next front door is the phone again (nothing was saved)', where(session.page).path === '/m', where(session.page).path);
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
    { name: 'a phone with DESKTOP saved', headers: PHONE, cookie: 'desktop', expect: null },
    { name: 'a touch browser that does not report a phone ("Desktop site", a tablet)', headers: DESKTOP_SITE, cookie: null, expect: 'phone-always' },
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
      ok(`PHONE VIEW for ${run.name}: opens HOME and saves ${run.expect === null ? 'AUTOMATIC (no cookie)' : 'PHONE'}`, where(session.page).path === '/m' && cookie === run.expect, `${where(session.page).path}; cookie ${cookie}`);
      await goto(session.page, `${base}/`, { settle: 1500 });
      ok(`...and / goes on to HOME after it (${run.name})`, where(session.page).path === '/m', where(session.page).path);
    } finally {
      await close(session);
    }
  }
}

/* --- 4. the DESKTOP key on the phone's top line, and LAYOUT in the phone's SETTINGS (commit 2) ------------- */
async function desktopKeyRuns() {
  // The round trip the coordinator asked for (B): DESKTOP on a phone screen saves DESKTOP for good, its words say the way
  // back, and the desktop title bar's PHONE VIEW is there on that phone and brings it back.
  const session = await phoneSession(PHONE);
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
      await goto(session.page, `${base}/`, { settle: 1500 });
      ok('...and / stays on the desktop after it', where(session.page).path !== '/m', where(session.page).path);
      await goto(session.page, `${base}/forum`, { settle: 3000 });
      const back = await session.page.waitForSelector(`a[href^="/m/switch?to=phone-view"]`, { state: 'visible', timeout: 30000 }).catch(() => null);
      ok('the round trip: PHONE VIEW is on the desktop title bar on that phone', back !== null);
      if (back !== null) {
        await Promise.all([session.page.waitForNavigation({ timeout: 30000 }).catch(() => null), back.click()]);
        await sleep(2000);
        ok('...and PHONE VIEW brings it back to HOME on AUTOMATIC', where(session.page).path === '/m' && (await layoutCookie(session)) === null, `${where(session.page).path}; cookie ${await layoutCookie(session)}`);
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
    for (const [choice, cookie, path] of [['phone', 'phone-always', '/m/settings'], ['auto', null, '/m/settings'], ['desktop', 'desktop', '/forum']]) {
      const key = await settings.page.waitForSelector(`[data-layout-row] a[data-layout-choice="${choice}"]`, { state: 'visible', timeout: 30000 }).catch(() => null);
      if (key === null) {
        ok(`SETTINGS: ${choice} is there`, false);
        continue;
      }
      await Promise.all([settings.page.waitForNavigation({ timeout: 30000 }).catch(() => null), key.click()]);
      await sleep(2000);
      if (path === '/m/settings') await waitFor(settings.page, () => document.querySelector('[data-layout-row] [aria-current="true"]') !== null);
      const saved = await layoutCookie(settings);
      const on = path === '/m/settings' ? await marked() : 'desktop page';
      ok(`SETTINGS: ${choice} saves ${cookie ?? 'no cookie'} and lands on ${path}${path === '/m/settings' ? ', marked' : ''}`, where(settings.page).path === path && saved === cookie && (path !== '/m/settings' || on === `${choice} says ON`), `${where(settings.page).path}; cookie ${saved}; ${on}`);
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
  const h = Math.min(620, Math.round((screen.h - 46) * 0.78));
  const layout = { standard: { screen, windows: { preferences: { rect: { x: screen.w - 392, y: screen.h - 112 - h, w: 384, h }, group: null, open: true, restore: null } }, order: ['preferences'] } };
  const seed = { 'debaser.site.backdrop.v2': 'aquarium', 'debaser.site.theme.v2': 'dark', 'debaser.windows.guest.v1': JSON.stringify(layout) };
  await session.context.addInitScript((s) => {
    for (const [key, value] of Object.entries(JSON.parse(s))) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, JSON.stringify(seed));
  return session;
}
const ROW = '[data-dock-window="preferences"] [data-layout-section]';
const marked = (page) => page.evaluate((row) => document.querySelector(`${row} [aria-current="true"]`)?.getAttribute('data-layout-choice') ?? 'none', ROW);

async function onForumWithRow(page) {
  await goto(page, `${base}/forum`);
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
    ok('the row reads LAYOUT [ AUTO ] [ PHONE ] [ DESKTOP ], each key named in full', m.labels.join(' ') === '[ AUTO ] [ PHONE ] [ DESKTOP ]' && m.names.join(',') === 'AUTOMATIC,PHONE VIEW,DESKTOP VIEW', `${m.labels.join(' ')} / ${m.names.join(',')}`);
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

    ok('back on /forum (the board stays the desktop) the row marks PHONE VIEW', (await onForumWithRow(page)) && (await marked(page)) === 'phone', await marked(page));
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

(async () => {
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7) ?? null;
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
