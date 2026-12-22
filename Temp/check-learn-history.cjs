/*
 * LEARN FROM BROUGHT-IN HISTORY (SPEC-bring-your-history.md, step 4): with the key on, MEDIA's suggestions and UP NEXT learn
 * from what was brought in; with it off or unreadable, paused, or under a site rule, they do not. What is brought in never
 * drowns what is played here, is never searched for, and a huge import stays quick. Offline: the real modules, transpiled
 * here, with stand-ins for what reads the account. Prints the before-and-after table of a made-up person.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

/** Each file transpiled once, however many made-up sites load it. */
const built = new Map();
function compiled(full) {
  let out = built.get(full);
  if (out === undefined) {
    out = ts.transpileModule(fs.readFileSync(full, 'utf8'), { fileName: full, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    built.set(full, out);
  }
  return out;
}

/** Loads a TypeScript module of the site's: `stubs` stand in by the exact words of an import, other relative ones are loaded the same way. */
function load(file, stubs, kept) {
  const full = path.join(ROOT, file);
  if (kept.has(full)) return kept.get(full).exports;
  const outputText = compiled(full);
  const module = { exports: {} };
  kept.set(full, module);
  const need = (name) => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    if (!name.startsWith('.')) return require(name);
    const base = path.join(path.dirname(full), name);
    const found = [`${base}.ts`, path.join(base, 'index.ts')].find((one) => fs.existsSync(one));
    assert.ok(found, `no file for ${name} from ${file}`);
    return load(path.relative(ROOT, found), stubs, kept);
  };
  new Function('module', 'exports', 'require', outputText)(module, module.exports, need);
  return module.exports;
}

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

/* --- a browser, as far as the modules need one --------------------------------------------------- */

const store = new Map();
let storageRefuses = false;
const windowListeners = new Map();
const tell = (type, event) => windowListeners.forEach((of, listener) => of === type && listener(event));
global.window = {
  localStorage: {
    getItem: (key) => {
      if (storageRefuses) throw new Error('refused');
      return store.has(key) ? store.get(key) : null;
    },
    setItem: (key, value) => void store.set(key, String(value)),
    removeItem: (key) => void store.delete(key),
  },
  setTimeout: (run, ms) => setTimeout(run, ms),
  clearTimeout: (timer) => clearTimeout(timer),
  addEventListener: (type, listener) => windowListeners.set(listener, type),
  removeEventListener: (type, listener) => windowListeners.delete(listener),
};

/** The site with `source` 'mock' or 'supabase': its modules, and the handles a check turns. */
function site({ source = 'mock', db = null } = {}) {
  const state = { paused: false, pauseFails: false, signedIn: true, onSite: [], playListeners: new Set() };
  const plays = {
    readPlaysPaused: async () => {
      if (state.pauseFails) throw new Error('unreadable');
      return state.paused;
    },
    signedInForHistory: async () => state.signedIn,
    historyKeptInBrowser: async () => source === 'mock',
    subscribePlays: (listener) => {
      state.playListeners.add(listener);
      return () => state.playListeners.delete(listener);
    },
    readPlays: async () => state.onSite,
  };
  const stubs = {
    '../plays': plays,
    '../history/plays': plays,
    '../repository': { HISTORY_DATA_SOURCE: source },
    '../../supabase/client': { getSupabaseBrowserClient: () => db },
    '../../recommender/history': { readPaused: async () => state.paused },
    '../audio/barrs': { barredSrcs: () => new Set() },
    '../audio/repository': { getMusicRepository: () => ({ listLikes: async () => ({ items: [] }), listTracks: async () => [] }) },
    '../recommender/history': { readBrowserSuggests: async () => false },
    '../seeing/account': { accountHistory: async () => null, ON_THE_ACCOUNT: false },
    '../seeing/history': { rowsFrom: () => [] },
    './tab-watches': { readTabWatches: async () => [] },
  };
  const kept = new Map();
  const of = (file) => load(file, stubs, kept);
  return {
    state,
    client: of('app/lib/history/visits/client.ts'),
    suggest: of('app/lib/history/visits/suggest.ts'),
    taste: of('app/lib/watch/up-next-taste.ts'),
    learned: of('app/lib/watch/up-next-learned.ts'),
    books: of('app/lib/watch/up-next-books.ts'),
  };
}

/**
 * MEDIA's two feed hooks, the real ones (`use-ranked-feed.ts` over `use-feed-signals.ts`), run in a stand-in for React with
 * stand-ins for every read, counting how often the profile is made. `change()` is the key, PAUSE, a rule or [ X ].
 */
function rankedFeed() {
  const cells = [];
  let at = 0;
  let dirty = false;
  let queued = [];
  const differs = (a, b) => a === undefined || b === undefined || a.length !== b.length || a.some((one, i) => !Object.is(one, b[i]));
  const react = {
    useState(first) {
      const here = at++;
      if (!(here in cells)) cells[here] = { value: typeof first === 'function' ? first() : first };
      const cell = cells[here];
      cell.set ??= (next) => {
        const value = typeof next === 'function' ? next(cell.value) : next;
        if (!Object.is(value, cell.value)) dirty = true;
        cell.value = value;
      };
      return [cell.value, cell.set];
    },
    useMemo(make, deps) {
      const here = at++;
      if (!(here in cells) || differs(cells[here].deps, deps)) cells[here] = { deps, value: make() };
      return cells[here].value;
    },
    useRef(first) {
      const here = at++;
      cells[here] ??= { current: first };
      return cells[here];
    },
    useEffect(run, deps) {
      const here = at++;
      if (!(here in cells) || differs(cells[here].deps, deps)) {
        const before = cells[here];
        cells[here] = { deps };
        queued.push(() => {
          before?.clean?.();
          cells[here].clean = run();
        });
      }
    },
    useSyncExternalStore: (subscribe, read) => read(),
  };
  const listeners = new Set();
  let built = 0;
  const item = { id: 'youtube:row00000001', platform: 'youtube', externalId: 'row00000001', kind: 'video', title: 'A row', creator: 'Someone', alsoOn: [] };
  const list = async () => [];
  const keptModules = new Map();
  const signalsHooks = load(
    'app/lib/web/use-feed-signals.ts',
    {
      react,
      '../audio/repository': { getMusicRepository: () => ({ forYou: list }) },
      '../history/visits/suggest': { subscribeBroughtChanges: (listener) => (listeners.add(listener), () => listeners.delete(listener)) },
      '../kept/kept': { keptAccountOf: (user) => user ?? 'guest', keptSessionAccount: () => null, readKept: async () => null, writeKept: async () => false },
      '../letters/repository': { getLettersRepository: () => ({ listOf: list, items: list }) },
      '../recommendations/repository': { getRecommendationsRepository: () => ({ list, items: list }) },
      '../supabase/client': { getSupabaseBrowserClient: () => null },
      '../tag-station/presets': { getPresetStore: () => ({ list }), withPreset: (recipe) => recipe },
      '../tag-station/recipe': { EMPTY_RECIPE: { must: [], any: [] } },
      '../watch/repository': { WATCH_DATA_SOURCE: 'mock' },
      '../watch/up-next-learned': { readLearned: async () => ({ lessons: [], seen: new Set(), follows: new Map() }) },
      '../watch/up-next-taste': { feedLean: () => () => 0, thumbLessons: () => [] },
      '../watch/up-next-thumbs': { readThumbs: list },
      './recommendations': { getRecommendationStore: () => ({ feed: list, mine: list }) },
      './paging': { MAX_PAGE_SIZE: 100 },
      './repository': { getWebRepository: () => ({ listPool: async () => [item], itemWords: async () => new Map(), listItems: async () => ({ items: [], nextCursor: null }) }) },
    },
    keptModules,
  );
  const stable = { live: [], lanes: { discover: null, people: null }, browsed: { cards: null }, pages: [], hidden: new Set(), auth: { user: { id: 'me' }, status: 'signed-in' } };
  const { useRankedFeed } = load(
    'app/lib/web/use-ranked-feed.ts',
    {
      react,
      './use-feed-signals': signalsHooks,
      './use-brief': { useBrief: () => null },
      './use-feed-lanes': { useFeedLanes: () => stable.lanes },
      './use-live-lane': { useLiveLane: () => stable.live },
      './feed-mix': { readingOpens: () => ({}) },
      './feed-profile': { buildProfile: ({ learned }) => ((built += 1), { lean: learned?.lean }), strongestSpelled: () => [] },
      './feed-rank': { BLOCK_SIZE: 12, rankFeed: ({ pool }) => pool.map((one) => ({ item: one, block: 0 })), rolesFor: () => [], sameKeyOf: (one) => one.id },
      './curated-hidden': { useCuratedHidden: () => stable.hidden },
      './passed-over': { noteFirstBlock: () => undefined, readResting: () => new Set() },
      './first-pictures': { keepFirstPictures: async () => undefined },
      './use-hidden-short': { hiddenShortNow: () => false },
      './shorts-client': { shortsVersion: () => 0, subscribeShorts: () => () => undefined },
      './feed-fold': { BROWSED_IN_ALL: 4, feedKeys: () => new Set(), foldFeed: (rows) => rows, linkKey: (link) => link, notInFeed: (cards) => cards },
      './web-filters': { authorsOf: () => [] },
      '../recommender/engine': { keyOf: (kind, ref) => `${kind}:${ref}` },
      '../seeing/pages': { keptAddress: (one) => one },
      '../seeing/pages-store': { keptPages: () => stable.pages, keptPagesOnServer: () => stable.pages, openKeptPagesOf: async () => undefined, subscribeToKeptPages: () => () => undefined },
      '../../components/AuthProvider': { useAuth: () => stable.auth },
      '../../components/use-browsed': { useBrowsed: () => stable.browsed },
    },
    keptModules,
  );
  const input = { on: true, hasRows: true, history: [], historyUsed: [], historyNow: Date.now(), taste: {}, savedTaste: {}, youtube: { items: [], signals: {} }, notForMe: new Set(), openedAt: Date.now(), focus: () => undefined };
  let result;
  return {
    built: () => built,
    result: () => result,
    change: () => listeners.forEach((listener) => listener()),
    /** Draws until nothing more changes, the reads answering between draws. */
    async settle() {
      for (let draws = 0; draws < 60; draws += 1) {
        at = 0;
        dirty = false;
        result = useRankedFeed(input);
        const run = queued;
        queued = [];
        run.forEach((effect) => effect());
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (!dirty) return;
      }
      throw new Error('the feed never stopped drawing again');
    },
  };
}

const DAY = 86_400_000;
const NOW = Date.now();
const ago = (days) => NOW - days * DAY;
const video = (id) => `https://www.youtube.com/watch?v=${id}`;
const id = (prefix, n) => `${prefix}${String(n).padStart(11 - prefix.length, '0')}`;
const watched = (n, prefix, title, maker, days = 1) => Array.from({ length: n }, (_, i) => ({ source: 'youtube', address: video(id(prefix, i)), title: `${title} ${i}`, maker, at: ago(days) + i }));
const page = (address, title, days = 1) => ({ source: 'browser', address, title, maker: '', at: ago(days) });
const play = (ref, title, maker, more = {}) => ({ kind: 'video', ref, title, maker, how: 'yourself', playedAt: new Date(ago(0.01)).toISOString(), stoppedAt: null, leftAtSeconds: 600, lengthSeconds: 600, ...more });

const MOCK_STATE = 'debaser.visits.mock.v1';
const keep = (lines, rules = []) =>
  store.set(
    MOCK_STATE,
    JSON.stringify({
      visits: lines.map((line, i) => ({ id: String(i + 1), source: line.source, browser: '', address: line.address, site: new URL(line.address).hostname.replace(/^www\./, ''), title: line.title, maker: line.maker, visitedAt: new Date(line.at).toISOString(), dayOnly: false })),
      rules,
      next: lines.length + 1,
    }),
  );
const reset = () => {
  store.clear();
  storageRefuses = false;
};

(async () => {
  const { taste, books } = site();
  const { learn, formatTaste, leanOf, feedLean, BROUGHT_MAKER_MOST, BROUGHT_MAKERS_KEPT, BROUGHT_WORDS_KEPT } = taste;

  await check('a brought-in watch teaches for its channel and title words, and counts as seen', () => {
    const got = learn({ plays: [], brought: watched(3, 'oak', 'Dovetail joinery', 'Oak Iron'), now: NOW });
    const lean = leanOf(formatTaste(got.lessons, 'video'));
    assert.ok(lean({ title: 'Joinery again', maker: 'Oak Iron' }) > lean({ title: 'Nothing alike', maker: 'Somebody' }));
    assert.ok(got.seen.has(`youtube:${id('oak', 0)}`), 'never offered as new');
    const music = learn({ plays: [], brought: [{ source: 'youtube-music', address: video('abcdefghijk'), title: 'Tide', maker: 'Ann Harbour - Topic', at: ago(1) }], now: NOW });
    assert.ok(leanOf(formatTaste(music.lessons, 'music'))({ title: 'Other', maker: 'Ann Harbour' }) > 0);
    assert.equal(leanOf(formatTaste(music.lessons, 'video'))({ title: 'Other', maker: 'Ann Harbour' }), 0, 'music teaches music only');
  });

  await check('any number of brought-in watches of one channel count for less than one thing finished here, and a skip takes it back', () => {
    const brought = watched(5000, 'oak', 'Dovetail', 'Oak Iron');
    const got = learn({ plays: [play(video('jazz0000001'), 'Night session', 'Blue Room')], brought, now: NOW });
    const of = formatTaste(got.lessons, 'video');
    assert.ok(of.makers['oak iron'] <= BROUGHT_MAKER_MOST, `held: ${of.makers['oak iron']}`);
    assert.ok(of.makers['blue room'] > of.makers['oak iron'], 'what is finished here today outweighs a whole import');
    const skipped = learn({ plays: [play(video('oak00000099'), 'Dovetail', 'Oak Iron', { leftAtSeconds: 3 })], brought, now: NOW });
    assert.ok(formatTaste(skipped.lessons, 'video').makers['oak iron'] <= 0.05, 'a skip today cancels what was brought in');
  });

  await check('old watches count less: half as much after three months', () => {
    const at = (days) => formatTaste(learn({ plays: [], brought: watched(1, 'old', 'Kiln', 'Potter', days), now: NOW }).lessons, 'video').makers.potter;
    assert.ok(at(1) > at(90) && at(90) > at(720));
    const big = learn({ plays: [], brought: [...watched(900, 'new', 'Kiln', 'Lately', 5), ...watched(900, 'was', 'Loom', 'Long Ago', 360)], now: NOW });
    const { makers } = formatTaste(big.lessons, 'video');
    assert.ok(makers.lately > 2 * makers['long ago'], `${makers.lately} against ${makers['long ago']}: age still counts in a big import`);
  });

  await check('a word taught by watches and by pages together still counts for less than one thing played here', () => {
    const got = learn({ plays: [], brought: [...watched(900, 'neb', 'Nebula', 'Sky'), ...Array.from({ length: 900 }, (_, i) => page(`https://example.org/${i}`, 'Nebula'))], now: NOW });
    assert.ok(formatTaste(got.lessons, 'video').words.nebula < 1, `${formatTaste(got.lessons, 'video').words.nebula}`);
    assert.ok(got.elsewhere.has(`youtube:${id('neb', 0)}`), 'FOR YOU is told what was watched elsewhere');
    assert.equal(learn({ plays: [play(video('jazz0000001'), 'Jazz', 'Blue Room')], now: NOW }).elsewhere.size, 0, 'and only that');
  });

  await check('a page from another site teaches its title words only: no maker, no site name, never a book or a search', () => {
    const got = learn({ plays: [], brought: [page('https://en.wikipedia.org/wiki/Nebula', 'Nebula formation - Wikipedia')], now: NOW });
    assert.ok(got.lessons.length > 0 && got.lessons.every((one) => one.maker === ''), 'a site is never a maker');
    assert.deepEqual(got.lessons.map((one) => one.title).sort(), ['formation', 'nebula']);
    for (const format of ['video', 'music']) assert.ok(formatTaste(got.lessons, format).words.nebula > 0, format);
    assert.deepEqual(formatTaste(got.lessons, 'book').words, {}, 'book words are searched for, so none from a page');
    assert.ok(feedLean(got.lessons)({ platform: 'arxiv', kind: 'text', title: 'Nebula survey' }) > 0, "MEDIA's articles are ordered by it");
  });

  await check('nothing brought in ever reaches the BOOKS search words', () => {
    const got = learn({ plays: [], brought: [...watched(50, 'aud', 'Gothic audiobook dracula', 'Narrator'), page('https://example.org/a', 'Gothic cathedrals')], now: NOW });
    const words = Object.entries(formatTaste(got.lessons, 'book').words).filter(([, weight]) => weight > 0);
    assert.deepEqual(words, []);
    assert.ok(books.bookQueries({ ref: 'edition:1', title: 'Emma', author: 'Austen' }, words.map(([word]) => word)).every((asked) => !/gothic/i.test(asked.query)));
  });

  await check('a huge import is a few hundred lessons, quick', () => {
    const lines = [];
    for (let i = 0; i < 50_000; i += 1) lines.push({ source: 'youtube', address: video(id('h', i)), title: `title${'abcdefghij'[i % 10]}word ${'klmnopqrst'[Math.floor(i / 10) % 10]}thing part${'x'.repeat(1 + (i % 40))}`, maker: `Channel ${i % 900}`, at: ago(i % 400) });
    const began = performance.now();
    const got = learn({ plays: [], brought: lines.slice(0, 3000), now: NOW });
    const lean = feedLean(got.lessons);
    for (let i = 0; i < 1000; i += 1) lean({ platform: 'youtube', kind: 'video', title: `Row ${i} titleaword`, creator: `Channel ${i}` });
    const took = performance.now() - began;
    console.log(`      3,000 lines into taste and 1,000 rows weighed: ${took.toFixed(0)} ms, ${got.lessons.length} lessons`);
    assert.ok(got.lessons.length <= 2 * (BROUGHT_MAKERS_KEPT + BROUGHT_WORDS_KEPT));
    assert.ok(inTime(took < 1500), `${took} ms`);
  });

  const line = watched(1, 'mine', 'Glassblowing', 'Hot Shop')[0];
  const heard = async (at) => (await at.learned.readLearnedChecked('me')).learned;
  const hears = async (at) => (await heard(at)).lessons.some((one) => one.maker === 'hot shop');

  await check('mock site: on by default, off when switched off, off when the switch cannot be read', async () => {
    reset();
    const at = site();
    keep([line]);
    assert.equal(await hears(at), true);
    await at.client.setLearn(false);
    assert.equal(await hears(at), false);
    assert.equal((await heard(at)).seen.size, 0, 'nothing at all is kept from it');
    await at.client.setLearn(true);
    assert.equal(await hears(at), true);
    storageRefuses = true;
    assert.equal(await at.client.readLearn(), false);
    assert.equal(await hears(at), false);
    storageRefuses = false;
  });

  await check('PAUSE, or a PAUSE that cannot be read, stops it', async () => {
    reset();
    const at = site();
    keep([line]);
    at.state.paused = true;
    assert.equal(await hears(at), false);
    at.state.paused = false;
    at.state.pauseFails = true;
    assert.equal(await hears(at), false);
  });

  await check("DON'T LEARN, FORGET and [ X ] are obeyed", async () => {
    reset();
    const at = site();
    keep([line], [{ site: 'youtube.com', rule: 'dont-learn' }]);
    assert.equal(await hears(at), false, "DON'T LEARN");
    keep([{ ...line, address: 'https://music.youtube.com/watch?v=abcdefghijk' }], [{ site: 'youtube.com', rule: 'dont-learn' }]);
    assert.equal(await hears(at), false, 'and the sites under it');
    keep([line]);
    await at.client.ruleSite('youtube.com', 'forget');
    assert.equal(await hears(at), false, 'FORGET');
    reset();
    keep([line]);
    await at.client.removeVisit('1');
    assert.equal(await hears(at), false, '[ X ]');
  });

  await check('only the newest 3,000 lines are read, and a visitor reads none', async () => {
    reset();
    const at = site({ source: 'mock' });
    keep(watched(3500, 'n', 'Loom', 'Weaver'));
    assert.equal((await at.suggest.readBrought()).lines.length, at.suggest.BROUGHT_MOST);
    const signedOut = site({ source: 'supabase', db: {} });
    signedOut.state.signedIn = false;
    assert.deepEqual(await signedOut.suggest.readBrought(), { lines: [], failed: false });
  });

  /* --- the account's tables, stood in for --- */
  const account = (tables) => {
    const asked = [];
    const answer = (table) => {
      const found = tables[table] ?? { data: [], error: null };
      return found === 'never' ? new Promise(() => undefined) : Promise.resolve(found);
    };
    const query = (table) => {
      const chain = {
        select: (columns) => (asked.push(`${table}:${columns}`), chain),
        order: () => chain,
        range: (from) => (from === 0 ? answer(table) : Promise.resolve({ data: [], error: null })),
        maybeSingle: () => answer(table),
        then: (yes, no) => answer(table).then(yes, no),
      };
      return chain;
    };
    return { asked, db: { from: query, auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) } } };
  };
  const row = { id: 1, source: 'youtube', browser: '', address: line.address, site: 'youtube.com', title: line.title, maker: line.maker, visited_at: new Date(line.at).toISOString(), day_only: false };
  const good = { user_visits: { data: [row], error: null }, user_site_rules: { data: [], error: null }, user_history_settings: { data: null, error: null } };

  await check('real site: no settings row is on; off, or a read that fails, is off and the lines are not read', async () => {
    const on = account(good);
    assert.equal(await hears(site({ source: 'supabase', db: on.db })), true);
    for (const settings of [{ data: { learn_from_visits: false }, error: null }, { data: null, error: { message: 'no' } }]) {
      const off = account({ ...good, user_history_settings: settings });
      assert.equal(await hears(site({ source: 'supabase', db: off.db })), false);
      assert.ok(!off.asked.some((one) => one.startsWith('user_visits:')), 'the lines are not even asked for');
    }
  });

  await check('real site: rules or lines that cannot be read leave it out and say so; a slow read is given up on', async () => {
    for (const broken of [{ user_site_rules: { data: null, error: { message: 'no' } } }, { user_visits: { data: null, error: { message: 'no' } } }]) {
      const at = site({ source: 'supabase', db: account({ ...good, ...broken }).db });
      const got = await at.learned.readLearnedChecked('me');
      assert.equal(got.failed, true);
      assert.equal(got.learned.lessons.length, 0);
    }
    const slow = site({ source: 'supabase', db: account({ ...good, user_visits: 'never' }).db });
    const began = Date.now();
    assert.deepEqual(await slow.suggest.readBrought(), { lines: [], failed: true });
    assert.ok(Date.now() - began < 2800, 'inside the 3 seconds MEDIA waits for what is learned');
  });

  await check('a change is told at once: the key, [ X ], a rule, PAUSE, another tab; a play noted is not one', async () => {
    reset();
    const at = site();
    keep([line]);
    let told = 0;
    const off = at.suggest.subscribeBroughtChanges(() => (told += 1));
    const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
    await settle();
    at.state.playListeners.forEach((listener) => listener());
    await settle();
    assert.equal(told, 0, 'a play noted');
    at.client.visitsChanged();
    assert.equal(told, 0, 'an import takes effect at the next read: nothing on screen is reordered for it');
    await at.client.setLearn(false);
    assert.equal(told, 1, 'the key');
    await at.client.removeVisit('1');
    await at.client.ruleSite('example.org', 'dont-learn');
    assert.equal(told, 3, '[ X ] and a rule');
    at.state.paused = true;
    at.state.playListeners.forEach((listener) => listener());
    await settle();
    assert.equal(told, 4, 'PAUSE');
    tell('storage', { key: at.client.BROUGHT_CHANGED_KEY });
    tell('storage', { key: 'something.else' });
    assert.equal(told, 5, 'another tab');
    tell('focus');
    await settle();
    assert.equal(told, 5, 'looked at again with nothing changed');
    at.state.paused = false;
    tell('focus');
    await settle();
    assert.equal(told, 6, 'PAUSE pressed in another tab, seen when this one is looked at again');
    assert.ok(store.has(at.client.BROUGHT_CHANGED_KEY), 'this tab leaves word for the others');
    off();
    assert.equal(windowListeners.size, 0);
  });

  await check("MEDIA's feed: a plain page load makes its profile once; only a change to what may be learned makes it again", async () => {
    const feed = rankedFeed();
    await feed.settle();
    assert.ok(feed.result().feedRows.length > 0, 'the feed is drawn');
    assert.equal(feed.built(), 1, 'one profile on a plain page load');
    const drawn = feed.result().mixed;
    for (let i = 0; i < 5; i += 1) await feed.settle();
    assert.equal(feed.built(), 1, 'drawn again for any other reason, the profile is not made again');
    assert.equal(feed.result().mixed, drawn, 'and nothing on screen is ranked again');
    feed.change();
    await feed.settle();
    assert.equal(feed.built(), 2, 'the key, PAUSE, a site rule or [ X ]: made again, once');
    for (let i = 0; i < 5; i += 1) await feed.settle();
    assert.equal(feed.built(), 2);
  });

  await check("UP NEXT's cards: kept as found, until what may be learned from changes; a closed set stays closed", () => {
    let change = null;
    const { endingStore } = load('app/lib/watch/up-next-kept.ts', { '../history/visits/suggest': { subscribeBroughtChanges: (listener) => ((change = listener), () => undefined) } }, new Map());
    const kept = endingStore();
    kept.subscribe(() => undefined)();
    const cards = [{ ref: 'a' }];
    kept.start('open')(cards);
    kept.start('shut')(cards);
    kept.close('shut');
    const late = kept.start('looking');
    assert.equal(kept.start('open'), null, 'a set once found is not looked for again');
    assert.equal(kept.get('open').cards, cards);
    change();
    assert.deepEqual(kept.get('open'), { cards: null, closed: false, look: 0 }, 'nothing worked out with the old learning stays');
    assert.equal(kept.get('shut').closed, true);
    assert.equal(kept.start('shut'), null, 'a closed set does not come back');
    const again = kept.start('looking');
    late(cards);
    assert.equal(kept.get('looking').cards, null, 'a looking the change overtook answers nobody');
    const fresh = [{ ref: 'b' }];
    again(fresh);
    assert.equal(kept.get('looking').cards, fresh);
    assert.notEqual(kept.start('open'), null, 'and the open one is looked for again');
  });

  await check('real site: a PAUSE read that fails is nobody pressing PAUSE; a real one is told', async () => {
    const tables = { ...good };
    const at = site({ source: 'supabase', db: account(tables).db });
    let told = 0;
    const off = at.suggest.subscribeBroughtChanges(() => (told += 1));
    const lookAgain = async () => {
      tell('focus');
      await new Promise((resolve) => setTimeout(resolve, 5));
    };
    await lookAgain();
    tables.user_history_settings = { data: null, error: { message: 'offline' } };
    await lookAgain();
    assert.equal(told, 0, 'woken with no network: nothing on screen is touched');
    assert.deepEqual((await at.suggest.readBrought()).lines, [], 'though nothing is heard while it cannot be read');
    tables.user_history_settings = { data: { paused: true }, error: null };
    await lookAgain();
    assert.equal(told, 1, 'PAUSE pressed');
    off();
  });

  /* --- the table: a made-up person, before (key off) and after (key on) --- */
  reset();
  const at = site();
  at.state.onSite = [play(video('jazz0000001'), 'Late night jazz session', 'Blue Room'), play(video('jazz0000002'), 'Piano jazz trio', 'Blue Room')];
  keep([
    ...watched(900, 'oak', 'Dovetail woodworking', 'Oak Iron', 10),
    ...watched(300, 'run', 'Speedrun world record', 'Frame Perfect', 120),
    ...watched(1800, 'mix', 'Various things', 'Clip Heap', 30),
    page('https://en.wikipedia.org/wiki/Nebula', 'Nebula astronomy - Wikipedia', 3),
    page('https://www.space.com/telescope', 'Telescope astronomy guide - Space.com', 3),
  ]);
  const rows = [
    ['A new Blue Room jazz video', { platform: 'youtube', externalId: 'new00000001', kind: 'video', title: 'Sunday jazz session', creator: 'Blue Room' }],
    ['A new Oak Iron woodworking video', { platform: 'youtube', externalId: 'new00000002', kind: 'video', title: 'Woodworking bench', creator: 'Oak Iron' }],
    ['A speedrun, from a channel watched long ago', { platform: 'youtube', externalId: 'new00000003', kind: 'video', title: 'Record attempt', creator: 'Frame Perfect' }],
    ['An astronomy video, unknown channel', { platform: 'youtube', externalId: 'new00000004', kind: 'video', title: 'Astronomy tonight', creator: 'Unknown One' }],
    ['A cooking video, unknown channel', { platform: 'youtube', externalId: 'new00000005', kind: 'video', title: 'Braised leeks', creator: 'Unknown Two' }],
    ['A woodworking video already watched', { platform: 'youtube', externalId: id('oak', 0), kind: 'video', title: 'Dovetail woodworking 0', creator: 'Oak Iron' }],
  ];
  const table = async () => {
    const got = await heard(at);
    const lean = feedLean(got.lessons);
    return rows.map(([name, item]) => ({ name, gone: got.seen.has(`youtube:${item.externalId}`), score: lean(item) }));
  };
  const rank = (scored) => {
    const order = scored.filter((one) => !one.gone).sort((a, b) => b.score - a.score);
    return (name) => {
      const found = order.find((one) => one.name === name);
      return found === undefined ? 'not offered' : `${1 + order.filter((one) => one.score > found.score + 1e-9).length} (${found.score.toFixed(2)})`;
    };
  };
  await at.client.setLearn(false);
  const before = await table();
  await at.client.setLearn(true);
  const after = await table();
  console.log('\n      Made-up person: two jazz videos finished here today; 3,000 YouTube lines and 2 pages brought in.');
  console.log('      Place in the order (lean added to the row), key OFF then ON:\n');
  console.log('      | Row | Off | On |\n      |---|---|---|');
  const [off, on] = [rank(before), rank(after)];
  for (const [name] of rows) console.log(`      | ${name} | ${off(name)} | ${on(name)} |`);
  console.log('');

  await check('the made-up person: what is played here stays first; what was brought in moves up; what was watched is not offered', () => {
    const score = (scored, name) => scored.find((one) => one.name.includes(name));
    assert.ok(score(after, 'Blue Room').score > score(after, 'new Oak Iron').score, 'on-site listening first');
    assert.ok(score(after, 'new Oak Iron').score > score(after, 'cooking').score);
    assert.ok(score(after, 'astronomy').score > score(after, 'cooking').score, 'a page pushes its subject');
    assert.equal(score(before, 'new Oak Iron').score, score(before, 'cooking').score, 'off: nothing brought in is heard');
    assert.equal(score(before, 'already watched').gone, false);
    assert.equal(score(after, 'already watched').gone, true);
  });

  console.log(`\n${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
