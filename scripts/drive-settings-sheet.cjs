/*
 * SETTINGSUI (Luke, 2026-11-17). On a LOCAL mock dev server only (core.md, "Test locally"): no sign-in, no database; the live
 * database is blocked and the run fails if anything asked it.
 *
 *   node scripts/drive-settings-sheet.cjs --base http://localhost:<port> [--out Temp/browse/settings-sheet] [--theme dark]
 *
 *   1. Each background's settings window (AQUARIUM, SAND, FLUID, STARFIELD, STARFIELDPLUS, MYSTIFY, CYCLICAL OMEGA), opened from its key on the
 *      background, on a 1366 x 768 and a 1920 x 1080 screen: nothing in it scrolls ("ideally i dont want any scrolling to be
 *      necessary to see all the settings"), every section is inside the window, the last key of every column sits whole inside
 *      it (2026-12-01: a 4px cut of [ PHOTO ] got past the section rule), the head is on the window's title line beside
 *      [ 50% ] and nothing is over the sheet (R1201-10, Luke: "Numbers on title line"): the title line stays one line, nothing
 *      on it runs out of the window, the window's name is not cut, and [ THEME ] is there, or (STARFIELDPLUS, `numbersOnTitle`)
 *      atop the first column with the meters as numbers only. The window is on the screen and clear of the music bar, and no
 *      words in it are under 13px.
 *   2. PREFERENCES, reopened from a layout saved under its old name at the old 384 x 620: it opens taller ("make sure the
 *      prefereances window that shows the site themes ect is taller by default"), within the screen and above the music bar,
 *      its content scrolls inside with nothing cut off, and Tab reaches every control (R1201-34: TIGERBREAD CRUMB's open
 *      family made "the THEME list whole without scrolling" impossible at 768 for everyone).
 *   3. RESET apart from THEME (item 3, Luke: "the "theme" button ... should be a toggle separate to the "reset" button, the
 *      reset button resets according to wether theme is on or off"), each background, under OVERDRIVE EMBER (a theme that
 *      sets and nudges knobs): with THEME on, knobs moved then RESET give back the theme's tuned look and THEME stays on;
 *      with THEME off, knobs moved then RESET give back the plain defaults and THEME stays off.
 *   `--signed-in` runs 1 signed in, as a made-up account in the browser's mock store (nothing reaches the database; R1201-10
 *   re-measure, coordinator 2026-12-04: "as a guest and signed in"); 2 and 3 are a guest's and are left out.
 *   `--only resets` runs just 3, `--only windows` just 1 and 2 (for a second theme: `--theme marmalade-nectarine`, the longest
 *   name on the title line). 1 measures each window after its meters have filled (their strips widen over the first
 *   half-minute, so the title line is fullest then), three windows at a time; `--settle 600` measures at once.
 *   `--of cyclical` runs one background's window at each size (and not PREFERENCES). CYCLICAL OMEGA's corner label must be
 *   under its settings window wherever the two meet; `--plant label` lifts it back over, to show that red.
 * A picture of each in --out, for reading.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3330');
const OUT = opt('--out', join('Temp', 'browse', 'settings-sheet'));
const THEME = opt('--theme', 'dark');
/** What the address says besides (`--with picker=1`: with that piece on for the tab). */
const WITH = opt('--with', '');
const SIGNED_IN = args.includes('--signed-in');
/** The made-up account a --signed-in run is signed in as (the mock store's shape, mock-auth.ts; hidden like the test accounts). */
const MOCK_ACCOUNT = JSON.stringify({
  users: [{ id: 'settings-drive', email: 'settings-drive', displayName: 'SETTINGS DRIVE', createdAt: '2026-12-04T00:00:00.000Z', salt: '', secretHash: '', hidden: true }],
  sessionUserId: 'settings-drive',
  bannedIds: [],
});
// How long to let a background run before measuring: its meters' strips widen as they fill (about half a minute), and the
// title line is at its fullest only then.
const SETTLE = Number(opt('--settle', '33000'));
// How many settings windows are open and settling at once (each in its own browser tab).
const AT_ONCE = 3;
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SCREENS = [
  { w: 1366, h: 768 },
  { w: 1920, h: 1080 },
];
const BACKGROUNDS = ['aquarium', 'sand', 'fluid', 'starfield', 'starfieldplus', 'mystify', 'cyclical'];
// The backgrounds whose meters are numbers only on the title line, with [ THEME ] atop the first column (`numbersOnTitle`
// in knobs.ts), read from their defs as written: a def file that says `numbersOnTitle: true` names its background by its
// first `id: '...'`.
const NUMBERS = (() => {
  const { readdirSync, readFileSync } = require('node:fs');
  const found = new Set();
  const dir = join(__dirname, '..', 'app', 'lib', 'backdrops');
  for (const file of readdirSync(dir, { recursive: true }).filter((name) => String(name).endsWith('.ts'))) {
    const text = readFileSync(join(dir, String(file)), 'utf8');
    const id = /^\s*id:\s*'([a-z]+)'/m.exec(text);
    if (/^\s*numbersOnTitle:\s*true/m.test(text) && id !== null) found.add(id[1]);
  }
  return found;
})();
// The check's guest room (Temp/check-settings-sheet.cjs), read from it so the two can't drift: TOP, the guest strip's foot
// on 1366 x 768, and SHORT_ON_SMALL, the windows known not to fit it whole (card R1201-10), each with its listed height.
const CHECK = (() => {
  const text = require('node:fs').readFileSync(join(__dirname, '..', 'Temp', 'check-settings-sheet.cjs'), 'utf8');
  const top = /^const TOP = (\d+(?:\.\d+)?);/m.exec(text);
  const list = /^const SHORT_ON_SMALL = \{([^}]*)\};/m.exec(text);
  assert.ok(top !== null && list !== null, 'the check file still says TOP and SHORT_ON_SMALL');
  const short = Object.fromEntries([...list[1].matchAll(/([a-z]+):\s*(\d+(?:\.\d+)?)/g)].map((m) => [m[1], Number(m[2])]));
  return { top: Number(top[1]), short };
})();
/** A window's title line on one line, as measured with only its name and keys on it (31px at the default type, 2026-12-01). */
const TITLE_ONE_LINE = 36;
let passed = 0;
let live = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

async function open(browser, screen, seed) {
  const context = await browser.newContext({ viewport: { width: screen.w, height: screen.h } });
  await context.route(/supabase\.(co|in)\//, (route) => {
    live += 1;
    return route.abort();
  });
  await context.addInitScript((s) => {
    if (sessionStorage.getItem('settings-sheet.seeded') !== null) return;
    sessionStorage.setItem('settings-sheet.seeded', '1');
    for (const [key, value] of Object.entries(JSON.parse(s))) localStorage.setItem(key, value);
  }, JSON.stringify(seed));
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  await page.goto(`${BASE}/forum${WITH === '' ? '' : `?${WITH}`}`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-backdrop-key]').first().waitFor({ state: 'attached', timeout: 120000 });
  // The key is on the page before React listens to it, and a press before then is lost: 0.5 to 2 s here, on `main` and off it, longer on GitHub's
  // Windows computers (2026-12-22: the RESET part, which presses once, went red by that alone). So: till React has taken the key.
  const from = Date.now();
  await page.waitForFunction(() => { const key = document.querySelector('[data-backdrop-key]'); return key !== null && Object.keys(key).some((name) => name.startsWith('__reactProps')); }, null, { timeout: 120000 });
  if (Date.now() - from > 1200) console.log(`  ..  the page listened ${((Date.now() - from) / 1000).toFixed(1)} s after its key was there`);
  await sleep(1200);
  return { context, page };
}

/** The window's box, its scrolling body, the music bar's top, and (for the settings) every section's box. */
const measure = (page, selector) =>
  page.evaluate((sel) => {
    const win = document.querySelector(sel);
    const body = win.querySelector('.overflow-y-auto');
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    };
    const reach = Number.parseFloat(document.documentElement.style.getPropertyValue('--music-top'));
    return {
      win: box(win),
      body: box(body),
      scrollH: body.scrollHeight,
      clientH: body.clientHeight,
      musicTop: innerHeight - (Number.isFinite(reach) ? reach : 0),
      sections: [...win.querySelectorAll('section')].map((s) => ({ name: s.getAttribute('aria-label') ?? s.querySelector('span')?.textContent ?? '?', ...box(s) })),
      // The head ([ THEME ], the theme's name, the meters) on the title line (R1201-10), and nothing over the sheet.
      title: (() => {
        const head = win.querySelector('[data-backdrop-head="title"]');
        const line = head?.closest('.title-window') ?? null;
        const name = line?.querySelector(':scope > span.truncate') ?? null;
        const meters = [...(head?.querySelectorAll('[data-backdrop-meters] > span') ?? [])];
        return {
          head: head !== null,
          height: line === null ? 0 : line.getBoundingClientRect().height,
          overflows: line === null ? false : line.scrollWidth > line.clientWidth + 1 || head.getBoundingClientRect().right > win.getBoundingClientRect().right,
          nameCut: name === null ? true : name.scrollWidth > name.clientWidth + 1,
          name: name?.textContent ?? '',
          theme: head?.querySelector('[data-backdrop-knob="theme"]') !== null && head !== null,
          meters: meters.length,
          graphs: meters.filter((meter) => meter.children.length > 2).length,
          text: (head?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        };
      })(),
      overSheet: win.querySelector('[data-backdrop-head="sheet"]') !== null,
      firstOfColumnOne: win.querySelector('[data-backdrop-column] > *')?.getAttribute('data-backdrop-section') ?? null,
      sheetTheme: win.querySelector('[data-backdrop-sheet] [data-backdrop-knob="theme"]') !== null,
      // CYCLICAL OMEGA's [ THEME ] is in its top bar, with the looks (OMEGA SETTINGS, 2026-12-11).
      barTheme: win.querySelector('[data-omega-bar] [data-backdrop-knob="theme"]') !== null,
      columns: Number(win.querySelector('[data-backdrop-sheet]')?.dataset.backdropSheet ?? 0),
      // The foot of the last key in every column, and the window's inner foot (its body, inside its frame).
      lastKeys: [...win.querySelectorAll('[data-backdrop-column]')].map((column) => {
        const keys = column.querySelectorAll('button, input, select');
        const last = keys[keys.length - 1];
        return last === undefined ? null : { name: (last.getAttribute('aria-label') ?? last.textContent ?? '?').trim().slice(0, 40), bottom: last.getBoundingClientRect().bottom };
      }),
      inner: Math.min(body.getBoundingClientRect().bottom, win.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(win).borderBottomWidth || '0')),
      // The smallest type any words in the window are set in (docs/design.md: nothing below 13px).
      smallest: Math.min(
        ...[...win.querySelectorAll('*')]
          .filter((el) => [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== ''))
          .map((el) => Number.parseFloat(getComputedStyle(el).fontSize)),
      ),
    };
  }, selector);

// Windows are opened one after another (three loading at once timed out on a dev server); only their settling overlaps.
let opening = Promise.resolve();
const oneAtATime = (step) => {
  const turn = opening.then(step);
  opening = turn.catch(() => {});
  return turn;
};

async function settings(browser, screen, id) {
  const selector = '[data-dock-window="aquarium"]';
  const { context, page } = await oneAtATime(async () => {
    const opened = await open(browser, screen, { 'debaser.site.backdrop.v3': id, 'debaser.site.theme.v3': THEME, ...(SIGNED_IN ? { 'debaser.auth.mock.v1': MOCK_ACCOUNT } : {}) });
    await opened.page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    // A press before the page has hydrated (or while a dev server compiles the window) opens nothing: one second press
    // after 15 s, said in the output, so a slow first compile is not read as the code (coordinator, 2026-12-01).
    await opened.page.locator(selector).waitFor({ timeout: 15000 }).catch(async () => {
      if ((await opened.page.locator(selector).count()) > 0) return; // opened just now: a second press would close it
      console.log(`  ..  ${id.toUpperCase()} at ${screen.w} x ${screen.h}: the window did not open in 15 s; pressed its key a second time`);
      await opened.page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await opened.page.locator(selector).waitFor({ timeout: 15000 });
    });
    return opened;
  });
  await sleep(SETTLE);
  // Signed in for real: the guest strip (GuestPrompt.tsx, drawn only while nobody is signed in) is gone.
  if (SIGNED_IN) assert.equal(await page.locator('[data-top-bar]').count(), 0, `${id.toUpperCase()} at ${screen.w} x ${screen.h}: signed in (no guest strip)`);
  const m = await measure(page, selector);
  await page.screenshot({ path: join(OUT, `${id}-${screen.w}x${screen.h}-${THEME}.png`) });
  const where = `${id.toUpperCase()} at ${screen.w} x ${screen.h}${SIGNED_IN ? ', signed in' : ''}`;
  // The last key of every column whole inside the window (first: a head taller than counted shows as a cut or a scroll).
  const cut = m.lastKeys.filter((key) => key === null || key.bottom > m.inner + 0.5);
  const listed = screen.h < 1000 ? CHECK.short[id] : undefined;
  if (listed !== undefined) {
    // Known short for a guest on 1366 x 768 (the check's SHORT_ON_SMALL, card R1201-10): never counted or printed as passed,
    // and it may not grow. What it needs is the window's height plus what its body scrolls.
    const win = m.win.bottom - m.win.top;
    const needs = Math.round(win + Math.max(0, m.scrollH - m.clientH));
    assert.ok(needs <= listed, `${where}: the known short window has not grown past its listed ${listed} (it needs ${needs})`);
    console.log(`  KNOWN SHORT ON 1366 FOR GUESTS (R1201-10): ${id.toUpperCase()} ${needs} in ${Math.round(win)} (listed at ${listed}; scrolls ${Math.max(0, m.scrollH - m.clientH)}px)`);
  } else {
    assert.equal(cut.length, 0, `${where}: the last key of every column is whole inside the window (cut: ${cut.map((key) => `${key?.name}, its foot ${key?.bottom}`).join('; ')}; the window's ${m.inner})`);
    assert.ok(m.scrollH <= m.clientH + 1, `${where}: nothing scrolls (holds ${m.scrollH}px in ${m.clientH}px)`);
  }
  assert.ok(m.win.left >= 0 && m.win.right <= screen.w && m.win.top >= 0, `${where}: the window is on the screen ${JSON.stringify(m.win)}`);
  assert.ok(m.win.bottom <= m.musicTop, `${where}: its foot (${m.win.bottom}) clear of the music bar (${m.musicTop})`);
  assert.ok(m.sections.length >= 3, `${where}: its sections are on one sheet (${m.sections.length})`);
  if (id === 'cyclical') {
    if (opt('--plant', '') === 'label') await page.addStyleTag({ content: '[data-cyclical-readout] { z-index: 99 !important; }' });
    // What shows at the middle of the part of OMEGA's corner label the window reaches (the label takes no click: made to, for
    // this one reading).
    const label = await page.evaluate((sel) => {
      const el = document.querySelector('[data-cyclical-readout]');
      if (el === null) return 'no label';
      const a = el.getBoundingClientRect();
      const win = document.querySelector(sel);
      const b = win.getBoundingClientRect();
      const [l, t, r, f] = [Math.max(a.left, b.left), Math.max(a.top, b.top), Math.min(a.right, b.right), Math.min(a.bottom, b.bottom)];
      if (r <= l || f <= t) return 'clear of it';
      el.style.pointerEvents = 'auto';
      const top = document.elementFromPoint((l + r) / 2, (t + f) / 2);
      el.style.pointerEvents = '';
      return el.contains(top) ? 'over it' : win.contains(top) ? 'under it' : `neither shows (${top?.tagName})`;
    }, selector);
    console.log(`  ..  ${where}: the corner label is ${label}`);
    // OMEGA's help strip (OMEGA SETTINGS, 2026-12-11): pointing at or focusing any setting, in either flight mode, shows its name and
    // sentence whole on the strip's one line, not cut with dots, and the strip's foot keys stay on screen.
    const probe = () => page.evaluate((sel) => {
      const win = document.querySelector(sel);
      const cut = [];
      let rows = 0;
      for (const row of win.querySelectorAll('[data-omega-row]')) {
        const el = row.querySelector('button, input');
        if (el === null) continue;
        el.focus();
        rows += 1;
        const span = win.querySelector('[data-omega-help] > span');
        const keys = win.querySelector('[data-omega-foot-keys]');
        if (span.scrollWidth > span.clientWidth + 1 || keys.getBoundingClientRect().right > win.getBoundingClientRect().right) cut.push(row.getAttribute('data-omega-row'));
      }
      return { rows, cut };
    }, selector);
    const drifting = await probe();
    await page.evaluate(() => document.querySelector('[data-backdrop-knob="mode-rush"]').click());
    await sleep(400);
    const rushing = await probe();
    // RUSH draws the most rows (its own sliders and keys): the tallest the sheet gets, and it must not scroll either.
    const rushScroll = await page.evaluate((sel) => { const body = document.querySelector(sel).querySelector('.overflow-y-auto'); return body.scrollHeight - body.clientHeight; }, selector);
    assert.ok(rushScroll <= 1, `${where}: nothing scrolls in RUSH, the tallest the sheet gets (${rushScroll}px over)`);
    assert.deepEqual([...drifting.cut, ...rushing.cut], [], `${where}: every setting's sentence is whole on the help strip (cut: ${[...drifting.cut, ...rushing.cut].join(', ')})`);
    assert.ok(drifting.rows >= 40 && rushing.rows > drifting.rows, `${where}: the help strip was tried on every row (${drifting.rows} drifting, ${rushing.rows} rushing)`);
    console.log(`  ..  ${where}: help strip whole on ${drifting.rows} rows drifting and ${rushing.rows} rushing`);
    // SAVED SETTINGS: SAVE twice, the list opens, the pencil opens an entry, and none of it scrolls the sheet or wraps the top bar.
    const bar = () => page.evaluate((sel) => { const w = document.querySelector(sel); const body = w.querySelector('.overflow-y-auto'); const bar = w.querySelector('[data-omega-bar]'); return { over: body.scrollHeight - body.clientHeight, barH: Math.round(bar.getBoundingClientRect().height) }; }, selector);
    const before = await bar();
    await page.evaluate(() => { document.querySelector('[data-backdrop-knob="mode-drift"]').click(); });
    await sleep(200);
    await page.evaluate(() => { const save = document.querySelector('[data-backdrop-save]'); save.click(); });
    await sleep(200);
    await page.evaluate(() => { document.querySelector('[data-backdrop-knob="mode-rush"]').click(); });
    await sleep(200);
    await page.evaluate(() => { document.querySelector('[data-backdrop-save]').click(); });
    await sleep(300);
    const listed = await page.evaluate(() => [...document.querySelectorAll('[data-omega-saved]')].map((e) => e.querySelector('[data-backdrop-saved]').textContent.trim()));
    assert.deepEqual(listed, ['[ SETTING (1) ]', '[ SETTING (2) ]'], `${where}: SAVE twice lists SETTING (1) and SETTING (2) (${listed})`);
    await page.evaluate(() => document.querySelector('[data-backdrop-saved-edit="0"]').click());
    await sleep(300);
    const open = await bar();
    assert.ok(open.over <= 1, `${where}: the list and a pencil open scroll nothing (${open.over}px over)`);
    assert.equal(open.barH, before.barH, `${where}: the top bar keeps its height with the list open (${before.barH} -> ${open.barH})`);
    const inside = await page.evaluate((sel) => { const w = document.querySelector(sel).getBoundingClientRect(); const l = document.querySelector('[data-omega-saved-list]').getBoundingClientRect(); return l.left >= w.left && l.right <= w.right && l.bottom <= w.bottom; }, selector);
    assert.ok(inside, `${where}: the list drops inside the window`);
    // Pressing SETTING (1) (saved while drifting) puts DRIFT back; it is filled while the settings match.
    await page.evaluate(() => document.querySelector('[data-backdrop-saved="0"]').click());
    await sleep(300);
    const applied = await page.evaluate(() => ({ drift: document.querySelector('[data-backdrop-knob="mode-drift"]').getAttribute('aria-pressed') ?? document.querySelector('[data-backdrop-knob="mode-drift"]').className, on: document.querySelector('[data-backdrop-saved="0"]').getAttribute('aria-pressed') }));
    assert.equal(applied.on, 'true', `${where}: the pressed entry is filled while the settings match it`);
    // Delete asks twice, then the entry is gone.
    const del = '[data-backdrop-saved-delete="0"]';
    await page.evaluate((d) => document.querySelector(d).click(), del);
    await sleep(200);
    await page.evaluate((d) => document.querySelector(d).click(), del);
    await sleep(300);
    const left = await page.evaluate(() => document.querySelectorAll('[data-omega-saved]').length);
    assert.equal(left, 1, `${where}: DELETE (pressed twice) takes the entry out of the list`);
    await page.evaluate(() => document.querySelector('[data-backdrop-saved-list]').click());
    await sleep(200);
    console.log(`  ..  ${where}: saved settings: save, list, pencil, press, delete work; nothing scrolls; the top bar stays ${before.barH}px`);
    assert.ok(label === (screen.w === 1366 ? 'under it' : label === 'under it' ? label : 'clear of it'), `${where}: the corner label never lies over the window (${label})`);
  }
  // The head on the title line (R1201-10): one line, inside the window, the window's name whole; nothing over the sheet.
  const t = m.title;
  assert.ok(t.head, `${where}: the head is on the title line`);
  assert.ok(!m.overSheet, `${where}: and nothing is over the sheet`);
  assert.ok(t.height <= TITLE_ONE_LINE, `${where}: the title line stays one line (${t.height}px; ${t.text})`);
  assert.ok(!t.overflows, `${where}: nothing on the title line runs out of the window (${t.text})`);
  assert.ok(!t.nameCut, `${where}: the window's name "${t.name}" is whole on the title line`);
  assert.ok(t.meters > 0, `${where}: the meters are on the title line (${t.text})`);
  if (NUMBERS.has(id)) {
    assert.equal(t.graphs, 0, `${where}: its meters are numbers only (${t.graphs} with graphs)`);
    if (id === 'cyclical') assert.ok(!t.theme && m.barTheme && !m.sheetTheme, `${where}: [ THEME ] in the top bar with the looks, not on the title line nor in a column`);
    else assert.ok(!t.theme && m.sheetTheme && m.firstOfColumnOne === 'theme', `${where}: [ THEME ] atop the first column, not on the title line (first: ${m.firstOfColumnOne})`);
  } else {
    assert.equal(t.graphs, t.meters, `${where}: each meter with its graph (${t.graphs} of ${t.meters})`);
    assert.ok(t.theme && !m.sheetTheme, `${where}: [ THEME ] on the title line, beside [ 50% ]`);
  }
  console.log(`  ..  ${where}: title line ${Math.round(t.height)}px: ${t.name} | ${t.text}`);
  assert.ok(m.smallest >= 13, `${where}: no words under 13px (smallest ${m.smallest}px)`);
  // A known short window's lower sections run past its foot: that is the shortness its own line names, not a pass or a fail.
  for (const s of m.sections) if (listed === undefined || s.right > m.body.right + 1) assert.ok(s.bottom <= m.body.bottom + 1 && s.right <= m.body.right + 1, `${where}: ${s.name} is inside the window`);
  if (listed === undefined) pass(`${where}: ${m.sections.length} sections, ${Math.round(m.win.right - m.win.left)} x ${Math.round(m.win.bottom - m.win.top)}, nothing scrolls`);
  await context.close();
}

async function preferences(browser, screen) {
  const ratio = screen.w / screen.h;
  const bucket = ratio < 1.45 ? 'tall' : ratio < 1.95 ? 'standard' : 'wide';
  // A returning reader's browser: PREFERENCES saved open under its old name, at the old 384 x 620, in the lower corner.
  const saved = { x: screen.w - 392, y: screen.h - 112 - Math.min(620, Math.round((screen.h - 46) * 0.78)), w: 384, h: Math.min(620, Math.round((screen.h - 46) * 0.78)) };
  const layout = { [bucket]: { screen, windows: { preferences: { rect: saved, group: null, open: true, restore: null } }, order: ['preferences'] } };
  const { context, page } = await open(browser, screen, { 'debaser.site.backdrop.v3': 'aquarium', 'debaser.site.theme.v3': THEME, 'debaser.windows.guest.v1': JSON.stringify(layout) });
  const selector = '[data-dock-window="preferences"]';
  await page.locator(selector).waitFor({ timeout: 15000 });
  await sleep(1500);
  const m = await measure(page, selector);
  await page.screenshot({ path: join(OUT, `preferences-${screen.w}x${screen.h}-${THEME}.png`) });
  const where = `PREFERENCES at ${screen.w} x ${screen.h}`;
  const height = m.win.bottom - m.win.top;
  // Taller than the old height by a line, or as tall as the room allows: a tall window starts 8px under the top bar's foot
  // (the guest strip, measured as WindowLayoutHost measures it) and stops 112px above the screen's foot (window-layout.ts).
  const barFoot = await page.evaluate(() => { const bar = document.querySelector('[data-top-bar]'); return bar === null ? 0 : Math.ceil(bar.getBoundingClientRect().bottom); });
  const room = screen.h - 112 - (barFoot + 8);
  // The check sizes every window for a guest strip ending at its TOP: the page's may not end lower (default type dial).
  if (screen.w === 1366 && screen.h === 768) {
    assert.ok(barFoot > 0 && barFoot <= CHECK.top, `${where}: the guest strip ends at ${barFoot}px, within the check's TOP of ${CHECK.top}`);
    pass(`${where}: the guest strip ends at ${barFoot}px, within the check's TOP of ${CHECK.top}`);
  }
  assert.ok(height > saved.h + 30 || height >= room - 1, `${where}: opens taller than the old ${saved.h}px, or fills the ${room}px under the top bar (${Math.round(height)}px)`);
  assert.ok(m.win.top >= 0 && m.win.bottom <= m.musicTop, `${where}: within the screen and above the music bar (${Math.round(m.win.top)} to ${Math.round(m.win.bottom)}, bar at ${m.musicTop})`);
  // R1201-34 (2026-12-01): with TIGERBREAD CRUMB everyone's starting look, its family's three rows stand open above the
  // rest, so the THEME list (and at 1080 BACKGROUND) no longer shows whole without scrolling. The coordinator's rule since:
  // the window fits the screen, its content scrolls inside, nothing is cut off, and the keyboard still reaches every control.
  for (const name of ['THEME', 'BACKGROUND']) assert.ok(m.sections.some((each) => each.name === name), `${where}: has its ${name} list`);
  const fit = await keyboardReach(page, selector);
  assert.ok(!fit.wide, `${where}: nothing runs past the window's side (content ${fit.scrollW}px in ${fit.clientW}px)`);
  assert.deepEqual(fit.missed, [], `${where}: Tab reaches every control, each shown whole inside the window as it is reached`);
  assert.ok(fit.lastWhole, `${where}: scrolled to its foot, the last section ends inside the window`);
  pass(`${where}: ${Math.round(height)}px tall (was ${saved.h}), ${fit.scrolls ? `scrolls inside (${fit.scrollH}px in ${fit.clientH}px)` : 'nothing scrolls'}, Tab reached all ${fit.reached} controls`);
  await context.close();
}

/**
 * Tab from the window's first control to its last: each control focused in turn must sit whole inside the scrolling body
 * once the browser has scrolled it into view, and every visible control must be reached. Also: no sideways overflow, and the
 * body scrolled to its foot shows the last section's foot.
 */
async function keyboardReach(page, selector) {
  const tabbable = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  const all = await page.evaluate(([sel, q]) => {
    const body = document.querySelector(sel).querySelector('.overflow-y-auto');
    const list = [...body.querySelectorAll(q)].filter((el) => el.offsetParent !== null && el.getAttribute('tabindex') !== '-1');
    list.forEach((el, i) => el.setAttribute('data-reach', String(i)));
    list[0]?.focus();
    return list.length;
  }, [selector, tabbable]);
  const seen = new Set();
  const cut = [];
  for (let step = 0; step < all + 5; step += 1) {
    const now = await page.evaluate((sel) => {
      const el = document.activeElement;
      const body = document.querySelector(sel).querySelector('.overflow-y-auto');
      if (el === null || !body.contains(el)) return null;
      const r = el.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      return { at: el.getAttribute('data-reach'), name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40), whole: r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.right <= b.right + 1 };
    }, selector);
    if (now === null) break;
    if (now.at !== null) {
      seen.add(now.at);
      if (!now.whole) cut.push(`${now.name} (shown cut as it was reached)`);
    }
    await page.keyboard.press('Tab');
  }
  const missed = [...cut];
  const names = await page.evaluate(() => [...document.querySelectorAll('[data-reach]')].map((el) => [el.getAttribute('data-reach'), (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)]));
  for (const [at, name] of names) if (!seen.has(at)) missed.push(`${name} (never reached)`);
  const rest = await page.evaluate((sel) => {
    const body = document.querySelector(sel).querySelector('.overflow-y-auto');
    body.scrollTop = body.scrollHeight;
    const sections = [...body.querySelectorAll('section')].filter((s) => s.offsetParent !== null);
    const last = sections[sections.length - 1];
    const b = body.getBoundingClientRect();
    return { scrollH: body.scrollHeight, clientH: body.clientHeight, scrollW: body.scrollWidth, clientW: body.clientWidth, lastWhole: last === undefined || last.getBoundingClientRect().bottom <= b.bottom + 1 };
  }, selector);
  return { ...rest, wide: rest.scrollW > rest.clientW + 1, scrolls: rest.scrollH > rest.clientH + 1, missed, reached: seen.size };
}

/** Everything the sheet says a knob is: each slider's place, each key's pressed state, each written value. */
const knobState = (page) =>
  page.evaluate(() => {
    const win = document.querySelector('[data-dock-window="aquarium"]');
    const state = {};
    for (const el of win.querySelectorAll('input[type="range"][data-backdrop-knob]')) state[`slider ${el.dataset.backdropKnob}`] = el.value;
    for (const el of win.querySelectorAll('button[data-backdrop-knob][aria-pressed]')) state[`key ${el.dataset.backdropKnob}`] = el.getAttribute('aria-pressed');
    for (const el of win.querySelectorAll('[data-backdrop-value]')) state[`value ${el.dataset.backdropValue}`] = el.textContent;
    return state;
  });

const themeKey = (page) => page.locator('[data-dock-window="aquarium"] [data-backdrop-knob="theme"]');

/** Moves knobs away from where they are: the first slider that moves to its far end, and the first switch flipped. */
async function moveKnobs(page) {
  const slider = page.locator('[data-dock-window="aquarium"] input[type="range"][data-backdrop-knob]:not([disabled])').first();
  await slider.focus();
  const start = await slider.inputValue();
  await page.keyboard.press('End');
  if ((await slider.inputValue()) === start) await page.keyboard.press('Home');
  const flip = page.locator('[data-dock-window="aquarium"] [role="group"] > button[data-backdrop-knob][aria-pressed]:not([data-backdrop-knob="theme"])').first();
  if ((await flip.count()) > 0) await flip.click();
  await sleep(200);
}

async function resets(browser, id) {
  const screen = { w: 1366, h: 768 };
  const { context, page } = await open(browser, screen, { 'debaser.site.backdrop.v3': id, 'debaser.site.theme.v3': 'overdrive-ember' });
  await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  await page.locator('[data-dock-window="aquarium"]').waitFor({ timeout: 15000 });
  await sleep(500);
  const where = `${id.toUpperCase()} RESET`;
  const reset = page.locator('[data-dock-window="aquarium"] [data-backdrop-look="reset"]');

  // THEME on, as it comes: the theme's tuned look.
  assert.equal(await themeKey(page).getAttribute('aria-pressed'), 'true', `${where}: THEME is on as it comes`);
  assert.equal((await themeKey(page).textContent()).trim(), '[ THEME: ON ]', `${where}: and says so`);
  const tuned = await knobState(page);
  await moveKnobs(page);
  assert.notDeepEqual(await knobState(page), tuned, `${where}: the knobs moved (the test means something)`);
  await reset.click();
  await sleep(200);
  assert.equal(await themeKey(page).getAttribute('aria-pressed'), 'true', `${where}: with THEME on, RESET leaves it on`);
  assert.deepEqual(await knobState(page), tuned, `${where}: and gives back the theme's tuned look`);
  await page.screenshot({ path: join(OUT, `reset-${id}-theme-on.png`) });

  // THEME off: the background's own plain defaults.
  await themeKey(page).click();
  await sleep(200);
  assert.equal((await themeKey(page).textContent()).trim(), '[ THEME: OFF ]', `${where}: THEME switched off says so`);
  // THEME off says YOUR OWN SETTINGS where the theme's name was: the title line still one line, the window's name whole.
  const line = await page.evaluate(() => {
    const title = document.querySelector('[data-dock-window="aquarium"] .title-window');
    const name = title?.querySelector(':scope > span.truncate');
    return { height: title?.getBoundingClientRect().height ?? 0, cut: name === null || name === undefined || name.scrollWidth > name.clientWidth + 1, over: title === null || title.scrollWidth > title.clientWidth + 1 };
  });
  assert.ok(line.height <= TITLE_ONE_LINE && !line.cut && !line.over, `${where}: with THEME off the title line is still one line, the name whole (${JSON.stringify(line)})`);
  const plain = await knobState(page);
  await moveKnobs(page);
  assert.notDeepEqual(await knobState(page), plain, `${where}: the knobs moved again`);
  await reset.click();
  await sleep(200);
  assert.equal(await themeKey(page).getAttribute('aria-pressed'), 'false', `${where}: with THEME off, RESET leaves it off`);
  assert.deepEqual(await knobState(page), plain, `${where}: and gives back the plain defaults`);
  await page.screenshot({ path: join(OUT, `reset-${id}-theme-off.png`) });
  pass(`${where}: THEME on gives the tuned look back, THEME off the plain defaults; THEME never flipped`);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--no-first-run'] });
  let failed = 0;
  const run = async (what, step) => {
    try {
      await step();
    } catch (error) {
      failed += 1;
      console.log(`  FAIL ${what}: ${error.message.split('\n')[0]}`);
    }
  };
  const of = opt('--of', '');
  const ids = of === '' ? BACKGROUNDS : BACKGROUNDS.filter((id) => id === of);
  const only = of === '' ? opt('--only', '') : 'windows';
  console.log(`numbers only on the title line, as the defs say: ${JSON.stringify([...NUMBERS])}`);
  if (only !== 'resets') {
    for (const screen of SCREENS) {
      console.log(`${screen.w} x ${screen.h}, ${THEME}`);
      for (let n = 0; n < ids.length; n += AT_ONCE) {
        await Promise.all(ids.slice(n, n + AT_ONCE).map((id) => run(`${id} ${screen.w}`, () => settings(browser, screen, id))));
      }
      if (!SIGNED_IN && of === '') await run(`preferences ${screen.w}`, () => preferences(browser, screen));
    }
  }
  if (only !== 'windows' && !SIGNED_IN) {
    console.log('RESET apart from THEME, under OVERDRIVE EMBER');
    for (const id of BACKGROUNDS) {
      await run(`${id} reset`, () => resets(browser, id));
      // (One that failed leaves its page open, its background running and slowing the next.)
      for (const left of browser.contexts()) await left.close();
    }
  }
  await browser.close();
  if (live > 0) {
    console.log(`  FAIL the live database was asked ${live} times`);
    failed += 1;
  }
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
