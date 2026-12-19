/*
 * CONTAINED (2026-12-19; Luke: "the site is crashing currently after a few seconds on it"): a piece of the page that throws is
 * taken away by itself and written down, and the rest of the site stays up. In a real browser, signed in on mock data, with
 * CYCLICAL OMEGA as the background.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-contained.cjs [--only a,b] [--shots Temp/browse/contained]   the dev server
 *   node Temp/run-mock-drive.cjs scripts/drive-contained.cjs --built [the same]                            the built site
 *
 * The site's code has no hook for this. A JavaScript file is changed on its way to the browser, so one piece throws when the
 * drive says so (`plantIn`), or the file is answered 404. Held here:
 *   a. OMEGA's corner words throw: the board, the bar, the dock and the moving sky stay, the words go, one line is written
 *      down with nothing private in it, they are tried again once after 10 seconds, and then stay away;
 *   b. the dock throws in an effect, once: it goes, and is back by itself after 10 seconds;
 *   c. the key on the sky falls into an endless update loop: the key goes, the rest stays;
 *   d. a late piece is gone (404, as after an update): MEDIA's window goes, the page does not reload by itself;
 *   e. the page area itself throws: the site's own plate, with the bar and the dock still there, and RELOAD works;
 *   f. a provider round everything throws: the last-resort plate, in the site's own type;
 *   g. the page's own late piece is gone: one reload by itself, never a second;
 *   s. the sky's own thread fails: the sky is drawn on the page instead, as before, and now that is written down too;
 *   h. nothing planted: nothing is written down, and the frame of the page is printed (to compare with another run);
 *   r. the route: 204 for this site's page, refused for anybody else.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = 3362;
const BASE = opt('--base', `http://localhost:${PORT}`);
const ONLY = args.includes('--only') ? new Set(opt('--only', '').split(',')) : null;
const SHOTS = opt('--shots', null);
/** The wrapper's own switch, handed on: in development Next lays an error screen of its own over a site that fell whole. */
const BUILT = args.includes('--built');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
setTimeout(() => {
  console.error('drive-contained: stopped at its 12-minute limit');
  process.exit(3);
}, 12 * 60_000).unref();

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
  return ok;
};
/** Asks again until the answer is the one wanted, or the time is up; the last answer either way. */
async function until(ask, wanted, ms = 10_000) {
  const end = Date.now() + ms;
  for (;;) {
    const answer = await ask();
    if (wanted(answer) || Date.now() > end) return answer;
    await sleep(100);
  }
}

/** What a reader might have typed, and what names a person: none of it may ever be written down. */
const PRIVATE = { typed: 'SECRETWORDS', id: '3f2b1c9a-0d4e-4f6a-8b2c-7d9e0f1a2b3c', mail: 'somebody@example.com', name: 'CONTAINEDREADER' };
const holdsPrivate = (text) => Object.values(PRIVATE).filter((word) => text.toLowerCase().includes(word.toLowerCase()));

/* The faults ------------------------------------------------------------------------------------------------------------- */

/** A call to one of React's hooks, as both bundles write it: `(0,n.useState)(` built, `(0, __TURBOPACK__...["useState"])(` in development. */
const HOOK = /\(0,\s*([\w$]+)(?:\.|\[")(useState|useRef|useEffect|useLayoutEffect|useMemo|useCallback|useSyncExternalStore|useReducer)(?:"\])?\)\(/g;

/**
 * Where each fault goes: the piece is found by a word only it has, and the fault rides on the nearest hook call of that piece
 * (before the word, or after it where the word stands above the piece). `kind`: thrown while drawing, in an effect, or an
 * endless update loop. `times`: how often (always, when not said).
 */
const FAULTS = {
  words: { word: /"data-cyclical-title"/, kind: 'draw' },
  dock: { word: /"data-dock-settled"/, kind: 'effect', times: 1 },
  key: { word: /"data-backdrop-key"/, kind: 'loop' },
  board: { word: /"data-tour":\s*"board"/, kind: 'draw' },
  library: { word: /LOG IN TO LIKE AND KEEP LISTS\./, kind: 'draw', after: true },
};

/** The file with the fault in it, or null when the piece is not in this file. */
function plantIn(code, name) {
  const { word, after } = FAULTS[name];
  const at = code.search(word);
  if (at < 0) return null;
  const hooks = [...code.matchAll(HOOK)];
  const hook = after ? hooks.find((each) => each.index > at) : hooks.filter((each) => each.index < at).pop();
  if (hook === undefined) throw new Error(`no hook beside ${name}`);
  // `(0,n.useState)(` becomes `(__plant("name",n),n.useState)(`: run as the piece draws, where hooks are allowed.
  return `${code.slice(0, hook.index)}(globalThis.__plant(${JSON.stringify(name)},${hook[1]})${code.slice(hook.index + 2)}`;
}

/** In the page, before its own scripts: the faults, and what the page sends and does. */
function inThePage({ faults, mark }) {
  const armed = {};
  const left = {};
  window.__throws = [];
  window.__arm = (name) => {
    armed[name] = true;
  };
  const due = (name) => armed[name] === true && (left[name] ?? faults[name].times ?? Infinity) > 0;
  const note = (name) => {
    left[name] = (left[name] ?? faults[name].times ?? Infinity) - 1;
    window.__throws.push({ name, at: Math.round(performance.now()) });
  };
  window.__plant = (name, React) => {
    const { kind } = faults[name];
    const [, again] = React.useReducer((n) => n + 1, 0);
    // Once told to, the piece draws itself again, so the fault shows whatever the piece was doing.
    React.useEffect(() => {
      const timer = setInterval(() => {
        if (due(name)) again();
      }, 200);
      return () => clearInterval(timer);
    }, []);
    React.useEffect(() => {
      if (kind !== 'effect' || !due(name)) return;
      note(name);
      throw new Error(`PLANTED ${name} ${mark}`);
    });
    React.useLayoutEffect(() => {
      if (kind !== 'loop' || !due(name)) return;
      try {
        again();
      } catch (error) {
        note(name);
        throw error;
      }
    });
    if (kind === 'draw' && due(name)) {
      note(name);
      throw new Error(`PLANTED ${name} ${mark}`);
    }
  };
  // Whether the sky still moves: the page sends its thread a step only once the last one was drawn.
  window.__skySteps = 0;
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (message, ...rest) {
    if (message !== null && typeof message === 'object' && message.type === 'step') {
      window.__skySteps += 1;
      window.__skyThread = this;
    }
    return post.call(this, message, ...rest);
  };
  // What is written down, as it leaves.
  const beacon = Navigator.prototype.sendBeacon;
  Navigator.prototype.sendBeacon = function (url, body) {
    if (String(url).includes('/api/page-error')) window.__sent(typeof body === 'string' ? body : '(not plain words)');
    return beacon.call(this, url, body);
  };
}

/** The signed-in reader every case is, past the first-visit windows, with CYCLICAL OMEGA behind the site. */
function seed({ name }) {
  if (window.localStorage.getItem('contained-seeded') !== null) return;
  window.localStorage.setItem('contained-seeded', '1');
  const at = new Date(Date.now() - 60_000).toISOString();
  const today = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const me = 'contained-me';
  const put = (key, value) => window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  put('debaser.lost-account.never.v1', '1');
  put('debaser.tour.v2', 'skipped');
  put('debaser.desk.opened-day.v1', `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`);
  put('debaser.site.backdrop.v3', 'cyclical');
  put('debaser.auth.mock.v1', { users: [{ id: me, email: `${me}@debaser.site`, displayName: name, createdAt: at, salt: '', secretHash: '', hidden: true }], sessionUserId: me, bannedIds: [] });
  put('debaser.profile.mock.v1', { version: 1, profiles: { [me]: { userId: me, displayName: name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true } } });
}

/* The page --------------------------------------------------------------------------------------------------------------- */

const LIVE = /supabase\.(co|in)\/|vercel\.app|api\.debaser\.site/;
const SCRIPTS = /\/_next\/static\/chunks\/[^?]*\.js(\?|$)/;
let live = 0;
/** The site's files as it serves them, asked for once a run: a busy development server can take a minute over the big ones. */
const served = new Map();
async function codeOf(route) {
  const address = route.request().url();
  if (!served.has(address)) {
    const answer = await route.fetch({ timeout: 120_000 });
    if (answer.status() !== 200) return null;
    served.set(address, await answer.text());
  }
  return served.get(address);
}

/** One visit in a browser of its own. `missing`: the late file holding this word is answered 404. */
async function visit(browser, { faults = [], missing = null, address = '/forum', routes = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const seen = { sent: [], answers: [], loads: 0, missed: 0, planted: new Set() };
  await context.exposeBinding('__sent', (_source, text) => {
    seen.sent.push(text);
  });
  await context.addInitScript(seed, { name: PRIVATE.name });
  const mark = `at http://localhost/media?q=${PRIVATE.typed}#${PRIVATE.typed} for ${PRIVATE.id} ${PRIVATE.mail}`;
  await context.addInitScript(inThePage, { faults: Object.fromEntries(Object.entries(FAULTS).map(([name, { kind, times }]) => [name, { kind, times }])), mark });
  await context.route(LIVE, (route) => {
    live += 1;
    return route.abort();
  });
  if (faults.length > 0 || missing !== null) {
    const answer = async (route) => {
      let code = await codeOf(route);
      if (code === null) return route.continue();
      if (missing !== null && code.includes(missing)) {
        seen.missed += 1;
        return route.fulfill({ status: 404, contentType: 'text/plain', body: 'gone' });
      }
      for (const name of faults) {
        const changed = plantIn(code, name);
        if (changed === null) continue;
        code = changed;
        seen.planted.add(name);
      }
      return route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', body: code });
    };
    // A file still on its way as its page closes is nobody's fault; any other trouble is left to the browser to say.
    await context.route(SCRIPTS, (route) => answer(route).catch(() => route.continue().catch(() => undefined)));
  }
  if (routes !== null) await routes(context);
  const page = await context.newPage();
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) seen.loads += 1;
  });
  page.on('response', (response) => {
    if (response.url().includes('/api/page-error')) seen.answers.push(response.status());
  });
  await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  return { context, page, seen };
}

/** What stands on the page now. */
const now = (page) =>
  page
    .evaluate(() => {
      const has = (selector) => document.querySelector(selector) !== null;
      const plate = document.querySelector('[data-page-stopped]');
      return {
        builtIn: /This page couldn.t load/.test(document.body?.innerText ?? ''),
        board: has('[data-tour="board"]'),
        bar: has('[data-tour="music"]'),
        dock: has('[data-dock-settled]'),
        sky: has('[data-backdrop-scene="cyclical"] canvas'),
        words: has('[data-cyclical-readout]'),
        key: has('[data-backdrop-key]'),
        media: has('[data-dock-window="media-medium"]'),
        plate: plate === null ? null : (plate.textContent ?? '').replace(/\s+/g, ' ').trim(),
        steps: window.__skySteps ?? 0,
        throws: window.__throws ?? [],
      };
    })
    // A page on its way out (a reload) has no answer.
    .catch(() => ({ builtIn: false, plate: null, steps: 0, throws: [] }));

const short = (state) => JSON.stringify({ ...state, throws: state.throws.length });

/** The whole site is up: the board, the bar, the dock, the moving sky and its corner words. */
async function ready(page) {
  const state = await until(() => now(page), (s) => s.board && s.bar && s.dock && s.sky && s.words && s.key && s.steps > 3, 120_000);
  check(state.board && state.bar && state.dock && state.sky && state.words && state.key && state.steps > 3, 'before: the board, the bar, the dock, the moving sky, its words and its key are up', short(state));
  return state;
}

const shot = async (page, name) => {
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.png`) });
};

/** The rest of the site is still there, and the sky still moves. */
async function theRestStays(page, state, { but = [], without = [] } = {}) {
  check(!state.builtIn, "Next's own \"This page couldn't load\" is not on the screen", state.builtIn ? 'THE WHOLE PAGE WAS REPLACED' : '');
  for (const piece of ['board', 'bar', 'dock', 'sky']) if (!but.includes(piece)) check(state[piece] === true, `the ${piece} stays`);
  for (const piece of without) check(state[piece] === false && !state.builtIn, `only the faulty piece is gone (${piece})`);
  const moved = await until(() => now(page), (s) => s.steps > state.steps + 3, 8000);
  check(moved.steps > state.steps + 3, 'and the sky still moves', `${state.steps} steps, then ${moved.steps}`);
}

const KEYS = ['piece', 'message', 'stack', 'where', 'path', 'after', 'signedIn', 'sky', 'browser', 'window'];

/** One line was sent, it is about this piece, it has the shape the route takes, and nothing private is in it. */
async function oneRightLine(seen, piece, words, { path = '/forum', sky = 'cyclical', lines = 1 } = {}) {
  await until(() => seen.sent.length, (n) => n >= lines, 5000);
  if (!check(seen.sent.length === lines, `${lines === 1 ? 'one line was' : `${lines} lines were`} written down`, `${seen.sent.length} sent${seen.sent.length > 0 ? ` :: ${seen.sent.map((text) => text.slice(0, 160)).join(' || ')}` : ''}`)) return;
  const text = seen.sent[seen.sent.length - 1];
  let line = {};
  try {
    line = JSON.parse(text);
  } catch {
    // Checked just below: it has none of the keys.
  }
  check(line.piece === piece && words.test(line.message ?? ''), `it says what broke: ${piece}`, `${line.piece} :: ${line.message}`);
  check(Object.keys(line).sort().join() === [...KEYS].sort().join(), 'it has the fields it should and no others', Object.keys(line).join());
  const fits =
    typeof line.after === 'number' && line.after >= 0 && line.signedIn === true && line.sky === sky && /^[A-Z][a-z]+ \d+$/.test(line.browser ?? '') && line.window === '1440x900' && line.path === path;
  check(fits, 'with the page, the seconds since it loaded, signed in yes, the background, the browser and the window', JSON.stringify({ path: line.path, after: line.after, signedIn: line.signedIn, sky: line.sky, browser: line.browser, window: line.window }));
  check((line.message ?? '').length <= 300 && (line.stack ?? '').length <= 1500 && (line.where ?? '').length <= 800 && text.length < 8000, 'and it is short', `${text.length} characters`);
  check(holdsPrivate(text).length === 0, 'nothing typed, no name, id or address in it', holdsPrivate(text).join());
  check(seen.answers.every((status) => status === 204), 'the route answered 204', seen.answers.join() || 'its answer was not seen');
}

const step = async (name, what, run) => {
  if (ONLY !== null && !ONLY.has(name)) return;
  console.log(`${name}. ${what}`);
  try {
    await run();
  } catch (error) {
    check(false, `the case ran to its end`, String(error?.message ?? error).split('\n')[0]);
  }
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  console.log(`browser ${browser.version()}`);
  try {
    await step('a', "OMEGA's corner words throw while drawing, 3 seconds after the page is up", async () => {
      // The address carries what must never be written down.
      const { context, page, seen } = await visit(browser, { faults: ['words'], address: `/forum?drive=${PRIVATE.typed}#${PRIVATE.typed}` });
      await ready(page);
      check(seen.planted.has('words'), 'the fault is in the file the browser got');
      await sleep(3000);
      await page.evaluate(() => window.__arm('words'));
      const after = await until(() => now(page), (s) => s.builtIn || s.words === false);
      await shot(page, 'a-words-gone');
      await theRestStays(page, after, { without: ['words'] });
      await oneRightLine(seen, "OMEGA's corner words", /^Error: PLANTED words/);
      if (!after.builtIn) {
        const at = (s) => s.throws.map((each) => each.at);
        const again = await until(() => now(page), (s) => at(s).some((t) => t - at(s)[0] > 5000), 16_000);
        const gap = at(again).find((t) => t - at(again)[0] > 5000) - at(again)[0];
        check(gap > 9000 && gap < 14_000, 'it is tried again after about 10 seconds', `${gap} ms`);
        await sleep(11_500);
        const later = await now(page);
        check(later.words === false && at(later).every((t) => t - at(later)[0] < gap + 1500), 'thrown again, it stays away: there is no third try', `${at(later).length} throws, the last ${at(later).pop() - at(later)[0]} ms after the first`);
        check(seen.sent.length === 1, 'and the same fault is not written down twice', `${seen.sent.length} lines`);
      }
      await context.close();
    });

    await step('b', 'the dock throws in an effect, once', async () => {
      const { context, page, seen } = await visit(browser, { faults: ['dock'] });
      await ready(page);
      await page.evaluate(() => window.__arm('dock'));
      const after = await until(() => now(page), (s) => s.builtIn || s.dock === false);
      await theRestStays(page, after, { but: ['dock'], without: ['dock'] });
      await oneRightLine(seen, 'the dock', /^Error: PLANTED dock/);
      const back = await until(() => now(page), (s) => s.dock === true, 15_000);
      check(back.dock === true && back.board === true, 'and it is back by itself after 10 seconds', short(back));
      await context.close();
    });

    await step('c', 'the key on the sky falls into an endless update loop', async () => {
      const { context, page, seen } = await visit(browser, { faults: ['key'] });
      await ready(page);
      await page.evaluate(() => window.__arm('key'));
      const after = await until(() => now(page), (s) => s.builtIn || s.key === false);
      await theRestStays(page, after, { without: ['key'] });
      await oneRightLine(seen, 'the key on the sky', /Maximum update depth exceeded|Minified React error #185/);
      await context.close();
    });

    await step('d', "a late piece is gone: MEDIA's title view answers 404", async () => {
      const film = { id: 'media:tmdb-movie-348', platform: 'kino', externalId: 'movie-348', kind: 'video', url: 'https://www.themoviedb.org/movie/348', canonicalUrl: 'https://www.themoviedb.org/movie/348', title: 'Contained Film', creator: 'Drive Maker', publishedAt: '2026-11-20T00:00:00.000Z', fetchedAt: '2026-11-20T00:00:00.000Z', description: 'A drive film.', media: { type: 'movie', tmdbId: 348, copies: [], details: { title: 'Contained Film', date: '1979-05-25', runtimeMinutes: 117, genres: ['Horror'] } } };
      const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      const { context, page, seen } = await visit(browser, {
        missing: 'data-media-window-title-scroll',
        routes: async (to) => {
          await to.route('**/api/web/search?*', (route) => {
            const asked = new URL(route.request().url()).searchParams;
            if (!(asked.get('q') ?? '').toLowerCase().includes('contained')) return route.continue();
            return json(route, { items: asked.get('provider') === 'kino' ? [film] : [], statuses: [], nextCursor: null });
          });
          await to.route('**/api/web/kino/sources?*', (route) => json(route, { sources: {} }));
        },
      });
      await ready(page);
      const win = '[data-dock-window="media-medium"]';
      const card = `${win} [data-media-card="${film.id}"]`;
      await page.click('[data-dock-key][aria-label^="MEDIA"]');
      await page.waitForSelector(`${win} [data-media-window-search] input`, { timeout: 30_000 });
      await page.fill(`${win} [data-media-window-search] input`, 'in:kino contained');
      await page.press(`${win} [data-media-window-search] input`, 'Enter');
      await page.waitForSelector(card, { timeout: 60_000 });
      check(seen.missed === 0, 'the late piece is not asked for before it is needed');
      await page.click(`${card} [data-media-card-press]`);
      const after = await until(() => now(page), (s) => s.builtIn || s.media === false, 20_000);
      check(seen.missed > 0, 'its file was asked for and answered 404', `${seen.missed}`);
      await theRestStays(page, after, { without: ['media'] });
      await oneRightLine(seen, 'the MEDIA window', /^ChunkLoadError: Failed to load chunk/);
      await sleep(1500);
      check(seen.loads === 1, 'the page did not reload by itself (music may be playing)', `${seen.loads} loads`);
      await context.close();
    });

    await step('e', 'the page area itself throws', async () => {
      const { context, page, seen } = await visit(browser, { faults: ['board'] });
      await ready(page);
      await page.evaluate(() => window.__arm('board'));
      const after = await until(() => now(page), (s) => s.builtIn || s.plate !== null);
      await shot(page, 'e-the-page-stopped');
      await theRestStays(page, after, { but: ['board'], without: ['board'] });
      check(/^THIS PAGE STOPPED\./.test(after.plate ?? '') && /WRITTEN DOWN FOR REPAIR/.test(after.plate ?? '') && /\[ RELOAD \]/.test(after.plate ?? ''), "the site's own plate says so", String(after.plate));
      check((after.plate ?? '').includes('PLANTED board') && holdsPrivate(after.plate ?? '').length === 0, 'with one line of what broke, and nothing private in it', String(after.plate));
      await oneRightLine(seen, 'the page', /^Error: PLANTED board/);
      if (after.plate !== null) {
        await page.click('[data-page-stopped] button');
        const back = await until(() => now(page), (s) => s.board === true && s.plate === null, 60_000);
        check(back.board === true && seen.loads === 2, 'RELOAD brings the page back', `${seen.loads} loads`);
      }
      await context.close();
    });

    await step('f', 'a provider round everything throws', async () => {
      const { context, page, seen } = await visit(browser, { faults: ['library'] });
      await ready(page);
      await page.evaluate(() => window.__arm('library'));
      const after = await until(() => now(page), (s) => s.builtIn || s.plate !== null);
      await until(() => page.evaluate(() => document.fonts.status).catch(() => ''), (s) => s === 'loaded', 5000);
      await shot(page, 'f-the-last-resort');
      check(!after.builtIn, "Next's own \"This page couldn't load\" is not on the screen", after.builtIn ? 'THE WHOLE PAGE WAS REPLACED' : '');
      check(/^THIS PAGE STOPPED\./.test(after.plate ?? '') && /\[ RELOAD \]/.test(after.plate ?? ''), 'the last-resort plate says so', String(after.plate));
      const look = await page.evaluate(() => {
        const plate = document.querySelector('[data-page-stopped]');
        if (plate === null) return null;
        const words = plate.querySelector('p');
        const box = plate.getBoundingClientRect();
        return { face: getComputedStyle(words).fontFamily, ink: getComputedStyle(words).color, ground: getComputedStyle(document.body).backgroundColor, wide: Math.round(box.width), tall: Math.round(box.height), theme: document.documentElement.dataset.theme ?? null };
      });
      check(look !== null && /Plex/i.test(look.face) && look.tall > 60, "in the site's own type and stylesheet", JSON.stringify(look));
      // That screen of development's reports the fault to the window once more, and no mouse gets past it to the key.
      await oneRightLine(seen, 'the whole site', /^Error: PLANTED library/, { lines: BUILT ? 1 : 2 });
      if (after.plate !== null) {
        if (BUILT) await page.click('[data-page-stopped] button');
        else await page.evaluate(() => document.querySelector('[data-page-stopped] button').click());
        const back = await until(() => now(page), (s) => s.board === true && s.bar === true, 60_000);
        check(back.board === true && back.bar === true, 'RELOAD brings the site back', short(back));
      }
      await context.close();
    });

    await step('g', "the page's own late piece is gone: /beatbox", async () => {
      const { context, page, seen } = await visit(browser, { missing: 'bb-canvas', address: '/beatbox' });
      const after = await until(() => now(page), (s) => s.builtIn || (s.plate !== null && seen.loads >= 2), 60_000);
      await shot(page, 'g-a-missing-piece');
      check(seen.missed > 0, 'its file was asked for and answered 404', `${seen.missed}`);
      check(!after.builtIn && /^THIS PAGE STOPPED\./.test(after.plate ?? ''), "after the second failure the site's own plate stands", String(after.plate));
      await sleep(5000);
      check(seen.loads === 2, 'the page reloaded by itself once, and not twice', `${seen.loads} loads`);
      await oneRightLine(seen, 'the page', /^ChunkLoadError: Failed to load chunk/, { path: '/beatbox', lines: 2 });
      await context.close();
    });

    await step('s', "the sky's own thread says it can't go on", async () => {
      const { context, page, seen } = await visit(browser);
      await ready(page);
      await page.evaluate((words) => window.__skyThread.dispatchEvent(new MessageEvent('message', { data: { type: 'failed', message: words } })), `PLANTED thread for ${PRIVATE.id}`);
      await oneRightLine(seen, "the sky's thread", /^PLANTED thread for <id>$/);
      // On the page now, not the thread: the picture itself has to change.
      const picture = () => page.evaluate(() => document.querySelector('[data-backdrop-scene="cyclical"] canvas')?.toDataURL() ?? '').catch(() => '');
      const first = await until(picture, (data) => data.length > 2000, 20_000);
      const second = await until(picture, (data) => data.length > 2000 && data !== first, 20_000);
      check(first.length > 2000 && second !== first, 'and the sky goes on, drawn on the page', `${first.length} then ${second.length} characters of picture`);
      const after = await now(page);
      check(!after.builtIn && after.board && after.bar && after.dock && after.words, 'with the whole site still up', short(after));
      // Told, not judged (it depends on the machine): how long the page stands still now that it draws this sky by itself.
      const stall = await page.evaluate(
        () =>
          new Promise((done) => {
            const started = performance.now();
            let last = started;
            let longest = 0;
            let frames = 0;
            const tick = (time) => {
              longest = Math.max(longest, time - last);
              last = time;
              frames += 1;
              if (time - started < 5000) requestAnimationFrame(tick);
              else done({ longest: Math.round(longest), frames });
            };
            requestAnimationFrame(tick);
          }),
      );
      console.log(`  told  drawing this sky on the page: ${stall.frames} frames in 5 seconds, the longest standstill ${stall.longest} ms`);
      await context.close();
    });

    await step('h', 'nothing planted: nothing is written down', async () => {
      const { context, page, seen } = await visit(browser);
      await ready(page);
      for (const key of ['MEDIA', 'FORUM', 'ACCOUNT']) {
        await page.click(`[data-dock-key][aria-label^="${key}"]`).catch(() => undefined);
        await sleep(1500);
      }
      await sleep(6000);
      const after = await now(page);
      await shot(page, 'h-nothing-planted');
      check(!after.builtIn && after.board && after.bar && after.dock && after.sky && after.words && after.plate === null, 'everything is still up', short(after));
      check(seen.sent.length === 0, 'and nothing was written down', seen.sent.map((text) => text.slice(0, 300)).join(' || '));
      // The frame of the page: what stands directly in <body>, in order, for a look beside another commit's run.
      const frame = await page.evaluate(() => [...document.body.children].filter((node) => node.tagName !== 'NEXTJS-PORTAL' && node.tagName !== 'SCRIPT').map((node) => `${node.tagName.toLowerCase()}${[...node.attributes].filter((each) => each.name.startsWith('data-')).map((each) => `[${each.name}]`).join('')}`));
      console.log(`  frame ${frame.length}: ${frame.join(' ')}`);
      const files = await page.evaluate(() => ({ styles: [...document.querySelectorAll('link[rel="stylesheet"]')].map((node) => new URL(node.href).pathname.split('/').pop()), scripts: new Set([...document.scripts].map((node) => node.src).filter(Boolean)).size }));
      console.log(`  files ${files.scripts} scripts, ${files.styles.length} stylesheets: ${files.styles.join(' ')}`);
      await context.close();
    });

    await step('r', 'the route', async () => {
      const { context, page } = await visit(browser);
      const line = { piece: 'the drive', message: 'Error: from the drive', stack: '', where: '', path: '/forum', after: 1, signedIn: null, sky: 'tile', browser: 'Chrome 1', window: '1x1' };
      const ask = (method, body) => page.evaluate(([m, b]) => fetch('/api/page-error', { method: m, body: b ?? undefined }).then((answer) => answer.status), [method, body]);
      const right = await ask('POST', JSON.stringify(line));
      check(right === 204, "a line from this site's page: 204", String(right));
      const odd = await ask('POST', 'not a line');
      check(odd === 204, 'something that is not a line, from this site: 204 too, so a page is never disturbed', String(odd));
      const read = await ask('GET', null);
      check(read === 405, 'it can only be posted to', String(read));
      const stranger = await fetch(`${BASE}/api/page-error`, { method: 'POST', body: JSON.stringify(line) }).then((answer) => answer.status);
      check(stranger === 403, 'anybody who is not a page of this site is refused', String(stranger));
      await context.close();
    });
  } catch (error) {
    failed += 1;
    console.log(`  FAIL the run stopped: ${String(error?.message ?? error).split('\n')[0]}`);
  } finally {
    await browser.close();
  }
  check(live === 0, 'nothing reached the live site', `${live} requests`);
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
