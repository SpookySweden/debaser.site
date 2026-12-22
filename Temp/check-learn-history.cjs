/*
 * LEARN FROM BROUGHT-IN HISTORY (SPEC-bring-your-history.md, step 4): with the key on, MEDIA's suggestions and UP NEXT learn
 * from what was brought in; with it off or unreadable, paused, or under a site rule, they do not. What is brought in never
 * drowns what is played here, is never searched for, and a huge import stays quick. Offline: the real modules, transpiled
 * here, with stand-ins for what reads the account. Prints the before-and-after table of a made-up person.
 */
const assert = require('node:assert/strict');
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
const windowListeners = new Set();
global.window = {
  localStorage: {
    getItem: (key) => {
      if (storageRefuses) throw new Error('refused');
      return store.has(key) ? store.get(key) : null;
    },
    setItem: (key, value) => void store.set(key, String(value)),
    removeItem: (key) => void store.delete(key),
  },
  addEventListener: (type, listener) => type === 'storage' && windowListeners.add(listener),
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
    assert.ok(took < 1500, `${took} ms`);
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
    windowListeners.forEach((listener) => listener({ key: at.client.BROUGHT_CHANGED_KEY }));
    windowListeners.forEach((listener) => listener({ key: 'something.else' }));
    assert.equal(told, 5, 'another tab');
    assert.ok(store.has(at.client.BROUGHT_CHANGED_KEY), 'this tab leaves word for the others');
    off();
    assert.equal(windowListeners.size, 0);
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
