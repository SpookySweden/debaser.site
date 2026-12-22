/*
 * OBSERVATORY in a real browser, on a local mock dev server:
 *   node Temp/run-mock-drive.cjs scripts/drive-observatory.cjs
 *   1. it is the last row in PREFERENCES; pressed, the site wears it, and a reload keeps it; another one pressed, nothing of it is left;
 *   2. MEDIA in each view: every counted result shows one number and every number shown is counted, so none is skipped; GRID's cards
 *      wear the corner ticks; the same page in every other theme has neither;
 *   3. the keyboard's ring is 2px or more, in the theme's ring colour, on a bracket key, a filled key, a field, a title key and a card;
 *   4. in a window 390 wide nothing scrolls sideways (a phone is told the page is 1280 wide, so there it could not fail).
 */
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const THEME_KEY = 'debaser.site.theme.v3';
let failed = 0;
const check = (ok, what, detail = '') => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : ` :: ${detail}`}`);
};

/** What the page shows of the theme's two marks: read from what the browser computed, not from the style sheet. */
const marks = () => {
  const drawn = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const every = [...document.querySelectorAll('[data-media-density] li[data-view]')];
  const rows = every.filter(drawn);
  const numbered = (row) => [...row.querySelectorAll('*')].filter((el) => drawn(el) && getComputedStyle(el, '::before').content.includes('ENTRY NO.') && getComputedStyle(el, '::before').display !== 'none').length;
  const counted = (row) => /media-entry 1/.test(getComputedStyle(row).counterIncrement);
  return {
    views: [...new Set(rows.map((row) => row.dataset.view))].join(),
    rows: rows.length,
    unseenCounted: every.filter((row) => !drawn(row) && row.getClientRects().length > 0 && counted(row)).length,
    unseen: every.filter((row) => !drawn(row)).length,
    numbered: rows.filter((row) => numbered(row) === 1).length,
    wrong: rows.filter((row) => numbered(row) !== (counted(row) ? 1 : 0)).length,
    cards: [...document.querySelectorAll('[data-media-density] .media-card')].filter(drawn).length,
    ticked: [...document.querySelectorAll('[data-media-density] .media-card')].filter((el) => drawn(el) && getComputedStyle(el, '::before').backgroundImage.split('linear-gradient').length === 13).length,
  };
};
const wear = (page, id) =>
  page.evaluate(([key, theme]) => {
    localStorage.setItem(key, theme);
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    // A made-up person in the browser's mock store: PREFERENCES hangs under the side panel's SETTINGS.
    if (!(localStorage.getItem('debaser.auth.mock.v1') ?? '').includes('drive-me')) {
      const user = { id: 'drive-me', email: 'drive-me@debaser.site', displayName: 'DRIVER', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
    }
  }, [THEME_KEY, id]);
const press = (page, words) => page.evaluate((w) => [...document.querySelectorAll('button')].find((b) => b.textContent.includes(w))?.click(), words);
/** MEDIA in one view: opened, and waited for until its rows say they are in it (SHELVES' cards say `grid`). */
const media = async (page, view) => {
  await goto(page, `${BASE}/media?view=${view}`, { settle: 1000 });
  await page.waitForFunction(
    ([asked, says]) => document.querySelectorAll(`[data-media-density] li[data-view="${says}"]`).length > 3 && (document.querySelector('[data-shelves] li[data-view]') !== null) === (asked === 'shelves'),
    [view, view === 'shelves' ? 'grid' : view],
    { timeout: 30000 },
  );
};

/** The declarations two style attributes do not share (--stream-box is a measured height, no theme's). */
const apart = (one, two) => {
  const [a, b] = [one, two].map((style) => (style ?? '').split(';').map((part) => part.trim()).filter((part) => part !== '' && !part.startsWith('--stream-box')));
  return [...a.filter((part) => !b.includes(part)).map((part) => `-${part}`), ...b.filter((part) => !a.includes(part)).map((part) => `+${part}`)].join(' ');
};

(async () => {
  let session = await open({ size: [1280, 900], reducedMotion: true });
  let { page } = session;
  try {
    console.log('1. picked, kept, and gone');
    await goto(page, `${BASE}/forum`, { settle: 2500 });
    await wear(page, 'editorial');
    const themeKey = (label) => page.locator('button', { hasText: `[ ${label} ]` }).last();
    const openPreferences = async () => {
      // Pressed again until it opens: the first press can land before the page is awake.
      for (let attempt = 0; attempt < 12 && (await themeKey('OBSERVATORY').count()) === 0; attempt += 1) {
        await press(page, 'SETTINGS ]');
        await page.waitForTimeout(700);
        await press(page, '[ PREFERENCES ]');
        await page.waitForTimeout(1500);
      }
    };
    await goto(page, `${BASE}/forum`, { settle: 2500 });
    await openPreferences();
    const order = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter((t) => /^\[ (TIGERBREAD|NIGROSINE|SIGNAL|EDITORIAL|OBSERVATORY) \]$/.test(t)));
    check(order.at(-1) === '[ OBSERVATORY ]', 'the last theme in the picker', order.join(' '));
    const look = () => page.evaluate(() => ({ theme: document.documentElement.dataset.theme, paper: getComputedStyle(document.documentElement).getPropertyValue('--color-paper').trim(), style: document.documentElement.getAttribute('style') }));
    const before = await look();
    await themeKey('OBSERVATORY').click();
    const on = await look();
    check(on.theme === 'observatory' && on.paper === '#0b1224', 'pressed, it is worn', JSON.stringify([on.theme, on.paper]));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const kept = await look();
    check(kept.theme === 'observatory' && kept.paper === '#0b1224', 'a reload keeps it');
    await openPreferences();
    await themeKey('EDITORIAL').click();
    const after = await look();
    check(after.theme === 'editorial' && apart(before.style, after.style) === '', 'another pressed: the page is dressed exactly as it was before', apart(before.style, after.style));

    // A new visitor for MEDIA: signed in, the view kept with the account won over the address on the mock server.
    await close(session);
    session = await open({ size: [1280, 900], reducedMotion: true });
    page = session.page;
    console.log('2. the numbers and the ticks');
    await goto(page, `${BASE}/account`, { settle: 500 });
    await page.evaluate(([key]) => localStorage.setItem(key, 'observatory'), [THEME_KEY]);
    for (const view of ['grid', 'shelves', 'large', 'list', 'editorial', 'dense']) {
      await media(page, view);
      const m = await page.evaluate(marks);
      check(m.wrong === 0 && m.unseenCounted === 0 && m.numbered > 3, `${view}: every counted result shows its number, once`, JSON.stringify(m));
      if (view === 'grid' || view === 'shelves') check(m.cards > 0 && m.ticked === m.cards, `${view}: every card is ticked`);
    }
    await page.route('**/api/web/sites', (route) => route.fulfill({ json: { source: 'MARGINALIA', sites: [] } }));
    await goto(page, `${BASE}/media?view=grid&q=mock&web=1`, { settle: 1000 });
    await page.waitForFunction(() => document.querySelector('[data-web-lane="none"]') !== null && document.querySelectorAll('li[data-view]:not([data-site-card])').length > 3, null, { timeout: 30000 });
    const web = await page.evaluate(marks);
    check(web.unseen > 0 && web.unseenCounted === 0 && web.wrong === 0 && web.numbered > 3, 'WEB on and no page found: the cards that only hold its room take no number', JSON.stringify(web));
    await page.unroute('**/api/web/sites');
    await goto(page, `${BASE}/profile/debaser.site`, { settle: 2000 });
    check((await page.evaluate(marks)).numbered === 0, "nothing outside MEDIA's own stream is numbered");
    await media(page, 'grid');
    const others = await page.evaluate((read) => {
      const root = document.documentElement;
      const mine = root.dataset.theme;
      const found = [];
      for (const id of ['tigerbread-crumb', 'tigerbread-toasted', 'tigerbread-charred', 'dark', 'default', 'sherbet-pink', 'sherbet-night', 'sherbet-mint', 'marmalade-peach', 'marmalade-pistachio', 'marmalade-nectarine', 'marmalade-kiwi', 'marmalade-magma', 'marmalade-moss', 'overdrive-ember', 'overdrive-volt', 'overdrive-blaze', 'overdrive-glitch', 'clementine', 'signal', 'editorial']) {
        root.dataset.theme = id;
        const m = new Function(`return (${read})()`)();
        if (m.numbered > 0 || m.ticked > 0 || m.rows < 4) found.push(`${id} ${JSON.stringify(m)}`);
      }
      root.dataset.theme = mine;
      return found;
    }, marks.toString());
    check(others.length === 0, 'neither mark in any of the other 21 themes', others.join('; '));

    console.log("3. the keyboard's ring");
    const ring = async (what, selector) => {
      const got = await page.evaluate((s) => {
        const el = [...document.querySelectorAll(s)].find((each) => each.getClientRects().length > 0 && !each.disabled);
        if (el === undefined) return null;
        el.focus({ focusVisible: true });
        const style = getComputedStyle(el);
        const probe = document.createElement('i');
        probe.style.color = 'var(--color-focus-ring)';
        document.body.append(probe);
        const wants = getComputedStyle(probe).color;
        probe.style.color = 'var(--color-focus-ring-accent)';
        const accent = getComputedStyle(probe).color;
        probe.remove();
        return { width: parseFloat(style.outlineWidth), style: style.outlineStyle, colour: style.outlineColor, right: style.outlineColor === wants || style.outlineColor === accent };
      }, selector);
      check(got !== null && got.width >= 2 && got.style !== 'none' && got.right, `${what} is ringed`, JSON.stringify(got));
    };
    await page.keyboard.press('Tab');
    await ring('a bracket key', 'main .key:not(.key-fill)');
    await ring('a filled key', 'main .key-fill');
    await ring('a field', 'main input[placeholder]');
    await ring('a window key', 'button[aria-label="Fill window"]');
    await ring("a card's three dots", '[data-card-dots]');
    await ring('a dock key', '[data-dock] button, nav button.frame, button[aria-label^="PLAYER"]');
  } finally {
    await close(session);
  }

  console.log('4. at 390 wide');
  const phone = await open({ size: [390, 844], reducedMotion: true });
  try {
    await goto(phone.page, `${BASE}/forum`, { settle: 1000 });
    await wear(phone.page, 'observatory');
    for (const route of ['/forum', '/media?view=grid', '/media?view=dense', '/media?view=shelves', '/account']) {
      await goto(phone.page, `${BASE}${route}`, { settle: 2500 });
      const wide = await phone.page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      check(wide[1] === 390 && wide[0] <= 391, `${route} does not scroll sideways`, wide.join(' in '));
    }
  } finally {
    await close(phone);
  }
  console.log(failed === 0 ? 'OBSERVATORY: every claim holds' : `OBSERVATORY: ${failed} claim(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('FAILED:', error.message);
  process.exit(1);
});
