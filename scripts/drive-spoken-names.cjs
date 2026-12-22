/*
 * R1130-59, "every key has a spoken name" (the visitor test, 2026-11-30: many buttons with no accessible name) and the
 * keyboard's ring. Driven on a LOCAL mock dev server only (sign-in mock, Supabase address empty; live hosts blocked and counted).
 *
 *   1. NAMES: on the board and each page and window a reader reaches, every control the browser's own accessibility tree holds
 *      (Chromium's, read through the DevTools protocol, so the name is the one a screen reader is given) with an empty name is
 *      listed with what it is in the page. The run fails while any is left.
 *   2. RINGS (in the starting look, TIGERBREAD CRUMB on LIQUID GLASS, and under ORIGINAL): a top-bar module key and a
 *      PREFERENCES THEME row reached by Tab wear the house ring (2px dotted, the theme's focus-ring), not the browser's; an open
 *      key on glass keeps its fill ring and the halo; the reply box shows its focus.
 *   3. PICTURE (--picture): the top bar with the keyboard on a module key in CRUMB, as it is, and with the old rule put back in
 *      the page (the browser's own ring), for Luke.
 *
 *   node scripts/drive-spoken-names.cjs [--only names,rings,picture] [--picture]
 *       starts its own mock dev server and stops it after, so heavy-step can send it to a worker
 *   node scripts/drive-spoken-names.cjs --base http://localhost:<port> ...   a mock dev server already up
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { findChrome } = require('./browser.cjs');

const ROOT = resolve(__dirname, '..');
const PORT = 3365; // not drive-history-visits' 3353
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const OWN_SERVER = !args.includes('--base');
if (!OWN_SERVER) {
  const host = new URL(opt('--base', 'http://localhost')).hostname;
  if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(host)) {
    console.error(`refusing --base ${host}: this drive signs in and types, so it runs on a local mock server only`);
    process.exit(2);
  }
}
const BASE = opt('--base', `http://localhost:${PORT}`);
const OUT = opt('--out', join('Temp', 'browse', 'spoken-names'));
const ONLY = opt('--only', null);
/** --spot <words>: only the pages and windows whose name has these words (the first one is always the instrument's proof, so it is kept). */
const SPOT = opt('--spot', null);
const want = (name) => ONLY === null || ONLY.split(',').includes(name);
const PICTURE = args.includes('--picture') || (ONLY !== null && want('picture'));
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Every data-source switch the app reads, set to mock, with the Supabase address and key empty (Next keeps an empty name). */
function mockEnv() {
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS';
  for (const name of switches.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  return env;
}

async function startServer() {
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: 'ignore', windowsHide: true });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return server;
    } catch {
      /* not up yet */
    }
    await sleep(2000);
  }
  stopServer(server);
  throw new Error(`its own dev server never answered on ${BASE}`);
}

function stopServer(server) {
  if (server === null || server.pid === undefined) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}

let passed = 0;
let failed = 0;
let live = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const ME = { id: 'names-me', name: 'NAMEREADER' };

/** Runs in the page before its own scripts, once per context: a signed-in reader past the first-visit windows. */
function seed({ me, look, windows, guest }) {
  if (window.localStorage.getItem('names-seeded') !== null) return;
  window.localStorage.setItem('names-seeded', '1');
  const now = Date.now();
  const at = (minutes) => new Date(now - minutes * 60000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const today = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  window.localStorage.setItem('debaser.desk.opened-day.v1', `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`);
  const user = { id: me.id, email: `${me.id}@debaser.site`, displayName: me.name, createdAt: at(1000), salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: guest ? null : me.id, bannedIds: [] }));
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: { userId: me.id, displayName: me.name, bio: '', tags: [], comments: [], updatedAt: at(1), privacySeen: true } } }));
  // A board with posts on it (the mock board starts empty): five with tags and replies, one by this reader.
  const post = (n) => ({
    id: `names-post-${n}`,
    title: `Names post ${n}`,
    body: `Words of post ${n}, with a mention of the lore.`,
    author: n === 1 ? { id: me.id, displayName: me.name } : { id: `names-user-${n}`, displayName: `POSTER${n}` },
    createdAt: at(10 + n),
    anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' },
    tags: [{ id: `tag-${n}`, label: `topic${n}`, kind: 'user', colour: 'sun' }],
    comments: [1, 2].map((k) => ({ id: `names-post-${n}-r${k}`, threadId: `names-post-${n}`, body: `reply ${k} to post ${n}`, author: { id: `names-replier-${k}`, displayName: `REPLIER${k}` }, createdAt: at(8 + n - k), tags: [] })),
    origin: 'user',
  });
  window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, threads: [1, 2, 3, 4, 5].map(post), pins: [] }));
  if (look) {
    window.localStorage.setItem('debaser.site.theme.v3', look.theme);
    window.localStorage.setItem('debaser.site.constitution.v2', look.constitution);
  }
  if (windows.length) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = w / h;
    const bucket = ratio < 1.45 ? 'tall' : ratio < 1.95 ? 'standard' : 'wide';
    const entries = Object.fromEntries(windows.map((id, index) => [id, { rect: { x: w - 392 - index * 24, y: 60 + index * 24, w: 384, h: 620 }, group: null, open: true, restore: null }]));
    const layouts = { [bucket]: { screen: { w, h }, windows: entries, order: windows } };
    window.localStorage.setItem('debaser.windows.guest.v1', JSON.stringify(layouts));
    window.localStorage.setItem('debaser.windows.mock.v1', JSON.stringify({ [me.id]: layouts }));
  }
}

async function newContext(browser, { look = null, windows = [], guest = false, scale = 1 } = {}) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: scale });
  await context.route(/supabase\.(co|in)\/|debaser-site\.vercel\.app|api\.debaser\.site/, (route) => {
    live += 1;
    return route.abort();
  });
  await context.addInitScript(seed, { me: ME, look, windows, guest });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  return { context, page };
}

async function ready(page) {
  await page.locator('[data-backdrop-key]').first().waitFor({ state: 'attached', timeout: 180000 });
  await sleep(2500);
}

const ROLES = new Set(['button', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'checkbox', 'radio', 'switch', 'combobox', 'textbox', 'searchbox', 'slider', 'spinbutton', 'listbox', 'option', 'treeitem']);

/** The controls on the page Chromium would announce with no name, each with a short description of its element. */
async function unnamed(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const found = [];
  for (const node of nodes) {
    if (node.ignored) continue;
    const role = node.role?.value;
    if (!ROLES.has(role)) continue;
    const name = (node.name?.value ?? '').trim();
    if (name !== '') continue;
    let what = '(no element)';
    if (node.backendDOMNodeId !== undefined) {
      try {
        const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: node.backendDOMNodeId });
        const { result } = await cdp.send('Runtime.callFunctionOn', {
          objectId: object.objectId,
          returnByValue: true,
          functionDeclaration: `function () {
            const el = this;
            const data = [...el.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'id' || a.name === 'type').map((a) => a.name + '=' + a.value.slice(0, 30)).join(' ');
            let owner = el.closest('[data-dock-window], [data-window], aside, section, header, nav, form');
            const where = owner ? (owner.getAttribute('data-dock-window') || owner.getAttribute('data-window') || owner.getAttribute('aria-label') || owner.tagName.toLowerCase()) : '';
            const rect = el.getBoundingClientRect();
            return el.tagName.toLowerCase() + ' ' + data + ' class="' + (el.getAttribute('class') || '').slice(0, 60) + '" in ' + where + ' at ' + Math.round(rect.x) + ',' + Math.round(rect.y) + ' ' + Math.round(rect.width) + 'x' + Math.round(rect.height);
          }`,
        });
        what = result.value;
      } catch {
        /* the node went away */
      }
    }
    found.push(`${role}: ${what}`);
  }
  await cdp.detach();
  return found;
}

/**
 * The keyboard walk (l2-names-1): Tab through the page and list every element the keyboard reaches that shows NO ring (no outline and no
 * shadow while it is focus-visible), each with what it is. Only for the spots marked `walk`: this week's pieces.
 */
/** The tab stops in a scope (or the page): visible, tabindex not -1 (a grid reached by arrows has one stop, not one per card). */
const tabbableIn = (page, selector) =>
  page.evaluate((sel) => {
    const scope = (sel === null ? null : document.querySelector(sel)) ?? document.body;
    return [...scope.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => {
      const rect = el.getBoundingClientRect();
      return el.tabIndex >= 0 && rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    }).length;
  }, selector);

async function ringless(page, spot) {
  const limit = spot.limit ?? 150;
  // Start from the top of the window that is open (or of the page): focus its box, so the first Tab goes to its first key whatever was pressed before.
  // The scope is the spot's own (`spot.scope`), never "the first dock window in the page": a page with a window open would otherwise be walked
  // through the window's keys while its own wait past the press limit.
  const scoped = await page.evaluate((selector) => {
    const scope = (selector === null ? null : document.querySelector(selector)) ?? document.body;
    scope.setAttribute('tabindex', '-1');
    scope.focus({ preventScroll: true });
    scope.removeAttribute('tabindex');
    return selector === null || scope !== document.body;
  }, spot.scope ?? null);
  const tabbableAtStart = await tabbableIn(page, spot.scope ?? null);
  const bare = [];
  const seenKeys = new Set();
  const trail = [];
  let hitExpected = spot.expect === undefined;
  // Why the walk ended, said in every run: 'left the scope' (and where focus went), 'came round' (the keyboard is kept inside and wrapped), or 'LIMIT' (cut short).
  let lastKey = null;
  let ended = 'LIMIT';
  let endedWhere = '';
  for (let press = 0; press < limit; press += 1) {
    await page.keyboard.press('Tab');
    const got = await page.evaluate(({ expect, scopeSelector }) => {
      const el = document.activeElement;
      if (!(el instanceof HTMLElement) || el === document.body) return null;
      // Left the scope: the walk of this spot is over.
      const scope = scopeSelector === null ? null : document.querySelector(scopeSelector);
      if (scope !== null && !scope.contains(el)) {
        const win = el.closest('[data-dock-window]');
        const into = win ? 'another window (' + win.getAttribute('data-dock-window') + ')' : el.closest('nextjs-portal') || !el.closest('main') ? 'a portal outside the page' : 'the page outside its section';
        return { outside: true, into, what: el.tagName.toLowerCase() + ' ' + [...el.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'id').map((a) => a.name + '=' + a.value.slice(0, 20)).join(' ') };
      }
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const data = [...el.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'id').map((a) => a.name + '=' + a.value.slice(0, 24)).join(' ');
      const owner = el.closest('[data-dock-window], [data-window]');
      return {
        // The element's own identity, not its place: a list that scrolls puts each key it focuses at the same spot, which looked like coming round.
        key: (() => { const ids = (window.__walkIds ??= new WeakMap()); if (!ids.has(el)) ids.set(el, (window.__walkN = (window.__walkN ?? 0) + 1)); return 'k' + ids.get(el); })(),
        what: el.tagName.toLowerCase() + ' ' + data + ' "' + (el.textContent || '').trim().slice(0, 24) + '" in ' + (owner?.getAttribute('data-dock-window') ?? 'page'),
        visible: el.matches(':focus-visible'),
        ring: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
        shadow: style.boxShadow !== 'none',
        size: rect.width * rect.height,
        matchesExpect: expect !== null && el.matches(expect),
      };
    }, { expect: spot.expect ?? null, scopeSelector: spot.scope ?? null });
    if (got !== null && got.outside) {
      ended = 'left the scope';
      endedWhere = `into ${got.into}: ${got.what.slice(0, 90)}`;
      break;
    }
    if (got === null) continue;
    if (got.matchesExpect) hitExpected = true;
    // The same element twice in a row is one key with several inner stops (a date field's day, month and year), not the keyboard coming round.
    if (got.key === lastKey) continue;
    lastKey = got.key;
    if (seenKeys.has(got.key)) {
      ended = 'came round to a key it had';
      endedWhere = 'at ' + got.what.slice(0, 110) + ' (key ' + (press + 1) + ')';
      break;
    }
    seenKeys.add(got.key);
    trail.push(got.what);
    if (got.visible && !got.ring && !got.shadow && got.size > 0) bare.push(got.what);
  }
  // Taken at the START and again at the END: what the walk is judged against is what the scope held when it was done (results that arrived meanwhile count).
  const tabbableAtEnd = await tabbableIn(page, spot.scope ?? null);
  return { reached: seenKeys.size, bare, trail, hitExpected, scoped, tabbable: tabbableAtEnd, tabbableAtStart, ended, endedWhere, cut: ended === 'LIMIT', limit };
}

let ringProbeDone = false;
let walksRan = 0;

const PAGES = [
  { name: 'board', path: '/forum' },
  { name: 'board as a visitor', path: '/forum', guest: true },
  { name: 'board, a post open with its reply box', path: '/forum', press: 'article summary', then: '[data-post-reply]' },
  { name: 'own profile', path: `/profile/${ME.id}` },
  { name: 'stream', path: '/stream' },
  { name: 'discover', path: '/discover' },
  { name: 'docs', path: '/docs' },
  { name: 'beat box', path: '/beatbox' },
  { name: 'animate', path: '/animate' },
  { name: 'board + PREFERENCES', path: '/forum', windows: ['preferences'] },
  { name: 'board + MODULOS', path: '/forum', press: '[data-tour="modulos"]' },
  { name: 'arcade', path: '/forum?arcade=1' },
  { name: 'music', path: '/forum?music=1' },
  { name: 'media', path: '/media' },
  { name: 'files', path: '/files' },
  { name: 'lore', path: '/lore' },
  { name: 'people', path: '/users' },
  { name: 'comms', path: '/comms' },
  // This week's pieces (l2-names-1): each reached the way a reader reaches it, with its keys on the page.
  { name: 'media: the feed strip (sections, THE FEED ASSUMES)', walk: true, scope: 'section[aria-label="Media stream"]', expect: '[data-feed-section]', path: '/media', steps: [{ wait: '[data-feed-sections]' }] },
  { name: 'media: the feed strip with the dock MEDIA window also open', walk: true, scope: 'section[aria-label="Media stream"]', expect: '[data-feed-section]', path: '/media', steps: [{ eval: "document.querySelector('[data-dock-key][aria-label^=\"MEDIA\"]')?.click()" }, { wait: '[data-dock-window="media-medium"] [data-media-card]' }, { wait: '[data-feed-sections]' }] },
  { name: 'media: FILTERS open (ORIGIN keys, [ MORE ])', walk: true, scope: '#media-filters-panel', expect: '[data-origin]', path: '/media', steps: [{ click: '[aria-controls="media-options-panel"]' }, { click: '[data-filters-key]' }, { wait: '#media-filters-panel:not([hidden]) [data-origin]' }] },
  { name: 'dock MEDIA window with its cards', walk: true, scope: '[data-dock-window="media-medium"]', expect: '[data-media-card-title-key]', path: '/forum', steps: [{ eval: "document.querySelector('[data-dock-key][aria-label^=\"MEDIA\"]')?.click()" }, { wait: '[data-dock-window="media-medium"] [data-media-card]' }] },
  { name: 'dock MEDIA window, a card menu open', path: '/forum', steps: [{ eval: "document.querySelector('[data-dock-key][aria-label^=\"MEDIA\"]')?.click()" }, { wait: '[data-dock-window="media-medium"] [data-media-card]' }, { eval: "document.querySelector('[data-dock-window=\"media-medium\"] [data-media-card-menu-key]')?.click()" }] },
  { name: 'QUEUE window: search, results, ADVANCED open, chips', walk: true, scope: '[data-dock-window]:has(#stream-queue-search)', expect: '#stream-queue-search', path: '/forum', steps: [{ eval: "document.querySelector('[data-stream-bar-swap=\"stream\"]')?.click()" }, { waitAttached: '[data-bar-queue]' }, { eval: "document.querySelector('[data-bar-queue]')?.click()" }, { wait: '#stream-queue-search' }, { fill: ['#stream-queue-search', 'mock'] }, { key: 'Enter' }, { wait: 'ul[aria-label="Results"] > li' }, { click: '[data-queue-advanced-key]' }] },
  { name: 'HISTORY with BRING IN open', walk: true, scope: '[data-dock-window]:has([data-history-log])', expect: '[data-history-bring]', path: '/forum?history=1', steps: [{ wait: '[data-history-log]' }, { click: '[data-history-bring]' }] },
];

async function names(browser) {
  console.log('NAMES');
  let total = 0;
  const seen = new Set();
  const chosen = PAGES.filter((one) => SPOT === null || SPOT.split('|').some((word) => one.name.includes(word)));
  check(chosen.length > 0, SPOT === null ? 'there are pages to walk' : `--spot "${SPOT}" matches at least one page`);
  for (const spot of chosen) {
    const { context, page } = await newContext(browser, { windows: spot.windows ?? [], guest: spot.guest === true });
    try {
      const response = await page.goto(`${BASE}${spot.path}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
      if (!response || response.status() >= 400) {
        console.log(`  ..  ${spot.name}: ${spot.path} answered ${response?.status()}; skipped`);
        continue;
      }
      await ready(page);
      if (spot.press) {
        await page.locator(spot.press).first().click();
        await sleep(1200);
      }
      // A step that never found its page is a FAILURE for the spot: judging whatever page is up instead would go green on the wrong page.
      const stuck = [];
      for (const step of spot.steps ?? []) {
        if (step.click) await page.locator(step.click).first().click();
        else if (step.eval) await page.evaluate(step.eval);
        else if (step.fill) await page.fill(step.fill[0], step.fill[1]);
        else if (step.key) await page.keyboard.press(step.key);
        else if (step.wait) await page.locator(step.wait).first().waitFor({ timeout: 90000 }).catch(() => stuck.push(step.wait));
        else if (step.waitAttached) await page.locator(step.waitAttached).first().waitFor({ state: 'attached', timeout: 60000 }).catch(() => stuck.push(step.waitAttached));
        await sleep(900);
      }
      if (spot.then) {
        await page.locator(spot.then).first().click();
        await sleep(1200);
      }
      // The instrument proved on the first page: a key with no words at all must be listed, or a clean run means nothing.
      if (spot === PAGES[0]) {
        await page.evaluate(() => {
          const probe = document.createElement('button');
          probe.type = 'button';
          probe.setAttribute('data-names-probe', '');
          document.body.append(probe);
        });
        const probed = await unnamed(page);
        check(probed.some((line) => line.includes('data-names-probe')), 'the instrument hears a key with no name (a probe key put in the page)', `${probed.length} listed with it`);
        await page.evaluate(() => document.querySelector('[data-names-probe]')?.remove());
      }
      const list = await unnamed(page);
      const fresh = list.filter((line) => !seen.has(line.replace(/ at \d+,\d+ \d+x\d+$/, '')));
      for (const line of list) seen.add(line.replace(/ at \d+,\d+ \d+x\d+$/, ''));
      if (stuck.length > 0) {
        check(false, `${spot.name}: its page was reached (steps in order)`, `never saw ${stuck.join(', ')}`);
        continue;
      }
      if (spot.walk && !ringProbeDone) {
        ringProbeDone = true;
        // The instrument proved: a key made ringless on purpose, first in the page, must be listed, or a clean walk means nothing.
        await page.evaluate((scopeSelector) => {
          const probe = document.createElement('button');
          probe.type = 'button';
          probe.textContent = 'RING PROBE';
          probe.setAttribute('data-ring-probe', '');
          probe.style.cssText = 'outline:none !important;box-shadow:none !important;position:fixed;left:0;top:0;z-index:99999';
          // First inside the spot's own scope (its window, or its part of the page).
          (document.querySelector(scopeSelector) ?? document.body).prepend(probe);
        }, spot.scope ?? null);
        const probed = await ringless(page, spot);
        if (args.includes('--verbose')) console.log('         probe walk reached: ' + probed.trail.join(' | '));
        check(probed.bare.some((line) => line.includes('data-ring-probe')), 'the keyboard walk lists a key with no ring (a probe key put in the page)', `${probed.bare.length} listed`);
        await page.evaluate(() => document.querySelector('[data-ring-probe]')?.remove());
      }
      if (spot.walk) {
        walksRan += 1;
        const walked = await ringless(page, spot);
        check(walked.scoped && !walked.cut && walked.bare.length === 0 && walked.reached > 3 && walked.hitExpected && walked.reached >= walked.tabbable - 2, `${spot.name}: the keyboard reaches ${walked.reached} keys (including its own ${spot.expect}) and each shows a ring`, !walked.scoped ? `its scope ${spot.scope} is not on the page` : walked.cut ? `CUT by the ${walked.limit}-press limit with ${walked.tabbable} tabbable in the scope: raise this spot's limit` : walked.reached < walked.tabbable - 2 ? `reached only ${walked.reached} of ${walked.tabbable} tabbable (ended: ${walked.ended} ${walked.endedWhere}): the keyboard cannot get to the rest` : walked.bare.length ? `${walked.bare.length} bare` : walked.hitExpected ? '' : `never reached ${spot.expect}`);
        console.log(`         walk: ${walked.reached} keys of ${walked.tabbable} tabbable${walked.tabbableAtStart !== walked.tabbable ? ' (' + walked.tabbableAtStart + ' when it began)' : ''}; ended: ${walked.ended}${walked.endedWhere ? ' ' + walked.endedWhere : ''}; first: ${walked.trail.slice(0, 2).join(' | ').slice(0, 140)}; last: ${walked.trail.slice(-1).join('').slice(0, 100)}`);
        for (const line of walked.bare) console.log(`         bare: ${line}`);
      }
      total += fresh.length;
      check(fresh.length === 0, `${spot.name}: every control has a spoken name`, fresh.length ? `${fresh.length} without` : '');
      for (const line of fresh) console.log(`         ${line}`);
    } finally {
      await context.close();
    }
  }
  // The keyboard walk's instrument is proved before the first walk that runs, whichever spots --spot chose; a walk with no proof is a failure.
  check(walksRan === 0 || ringProbeDone, 'the keyboard walk was proved to hear a ringless key before it ran');
  // A walk spot chosen but no walk run (its page never came, it was skipped): that is a failure, not a quiet pass.
  check(chosen.every((one) => !one.walk) || walksRan > 0, `a walk spot was chosen and a walk ran (${walksRan} walks ran)`);
  console.log(`  unnamed controls, each counted once: ${total}`);
}

/** What the element the keyboard is on wears. */
const worn = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    return { text: (el.textContent || '').trim().slice(0, 24), outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, shadow: style.boxShadow, background: style.backgroundColor, ring: getComputedStyle(document.documentElement).getPropertyValue('--color-focus-ring').trim() };
  });

/** Presses Tab until the keyboard is on an element matching `selector` (at most `limit` presses). */
async function tabTo(page, selector, limit = 80) {
  for (let press = 0; press < limit; press += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return true;
  }
  return false;
}

const hex = (rgb) => {
  const m = rgb.match(/\d+/g);
  return m ? `#${m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : rgb;
};

async function rings(browser) {
  console.log('RINGS');
  for (const constitution of ['glass', 'original']) {
    const look = { theme: 'tigerbread-crumb', constitution };
    const { context, page } = await newContext(browser, { look, windows: ['preferences'] });
    try {
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
      await ready(page);
      // Start from the top of the page: a click at the foot now lands in the bars (their keys come before the top bar when Tab wraps round).
      await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); });
      const onModule = await tabTo(page, '.module-key');
      const moduleKey = await worn(page);
      check(onModule && /2px dotted/.test(moduleKey.outline) && hex(moduleKey.outline.replace(/^.*dotted /, '')) === moduleKey.ring.toLowerCase(), `${constitution}: a top-bar module key on the keyboard wears the house ring`, `${moduleKey.text}: ${moduleKey.outline} (focus-ring ${moduleKey.ring})`);
      if (constitution === 'glass') check(moduleKey.shadow !== 'none', 'glass: and the halo', moduleKey.shadow.slice(0, 60));
      const onTheme = await tabTo(page, '[data-dock-window="preferences"] [data-theme-section] button', 200);
      const themeRow = await worn(page);
      check(onTheme && /2px dotted/.test(themeRow.outline), `${constitution}: a PREFERENCES THEME row on the keyboard wears the house ring`, `${themeRow.text}: ${themeRow.outline}`);
      // MODULOS is a key that opens a window (aria-expanded): open it, put the keyboard back on it.
      const modulos = page.locator('[data-tour="modulos"]');
      await modulos.click();
      await sleep(800);
      await modulos.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const open = await worn(page);
      const shadows = (open.shadow.match(/rgb/g) ?? []).length;
      if (constitution === 'glass') check(shadows >= 2, 'glass: an open key on the keyboard keeps its fill ring and the halo', `${open.text}: ${open.shadow.slice(0, 90)}`);
      else check(shadows >= 1, 'original: an open key keeps its fill ring', `${open.text}: ${open.shadow.slice(0, 60)}`);
    } finally {
      await context.close();
    }
  }
  // The reply box: a post's own page has CommentComposer.
  const { context, page } = await newContext(browser, { look: { theme: 'tigerbread-crumb', constitution: 'original' } });
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await ready(page);
    // A post opens in place (its <summary>); its [ REPLY ] builds the box.
    await page.locator('article summary').first().click();
    await page.locator('[data-post-reply]').first().click({ timeout: 30000 });
    await sleep(800);
    const box = page.locator('textarea[aria-label="Comment body"]').first();
    if ((await box.count()) === 0) {
      check(false, 'original: the reply box shows where you are typing', 'no reply box after [ REPLY ]');
    } else {
      const before = await box.evaluate((el) => getComputedStyle(el).backgroundColor);
      await box.focus();
      await sleep(200);
      const typing = await worn(page);
      check(/2px dotted/.test(typing.outline) && typing.background !== before, 'original: the reply box shows where you are typing', `${typing.outline}; ${before} -> ${typing.background}`);
    }
  } finally {
    await context.close();
  }
}

async function picture(browser) {
  console.log('PICTURE');
  const { context, page } = await newContext(browser, { look: { theme: 'tigerbread-crumb', constitution: 'glass' }, scale: 3 });
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await ready(page);
    await page.locator('body').click({ position: { x: 5, y: 760 } });
    await tabTo(page, '.module-key');
    await tabTo(page, '.module-key');
    const box = await page.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      return { x: Math.max(0, r.x - 120), y: Math.max(0, r.y - 14), width: r.width + 240, height: r.height + 28 };
    });
    await page.screenshot({ path: join(OUT, 'key-ring-after-crumb.png'), clip: box });
    // The old rule put back: no house ring on a key, so the browser draws its own.
    await page.addStyleTag({ content: '.key:focus-visible { outline: revert !important; outline-offset: revert !important; }' });
    await sleep(300);
    await page.screenshot({ path: join(OUT, 'key-ring-before-crumb.png'), clip: box });
    console.log(`  saved ${join(OUT, 'key-ring-after-crumb.png')} and key-ring-before-crumb.png`);
  } finally {
    await context.close();
  }
}

(async () => {
  const server = OWN_SERVER ? await startServer() : null;
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader'] });
  try {
    if (want('names')) await names(browser);
    if (want('rings')) await rings(browser);
    if (PICTURE) await picture(browser);
  } finally {
    await browser.close();
    stopServer(server);
  }
  console.log(`\n${passed} passed, ${failed} failed; live hosts asked: ${live} (blocked)`);
  process.exitCode = failed > 0 ? 1 : 0;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
