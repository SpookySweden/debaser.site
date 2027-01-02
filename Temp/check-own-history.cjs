/*
 * YOUR BROWSER'S OWN HISTORY (SPEC-bring-your-history.md, step 3), run from the root:
 *   npx tsc app/lib/history/visits/own-history.ts app/lib/history/visits/own-history-lines.ts app/lib/history/visits/visit-address.ts app/components/OwnHistoryRow.tsx app/components/OwnHistoryKeeper.tsx --rootDir app --outDir Temp/own-history-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-own-history.cjs
 *   node Temp/check-own-history.cjs --mutant never | anybody | early | mail | early-read     (each must FAIL)
 *
 * The extension's own file (extension/ownhistory.js, as it is) against a made-up browser, and the site's own code against it, talking as they
 * do on the page (the real browser's half: scripts/drive-see-ownhistory.cjs):
 *   1. an address is cleaned and refused by the extension exactly as by the site (one list of cases, both asked);
 *   2. off: nothing is read, and nothing is asked of the browser's history;
 *   3. on: 90 days, oldest first, in hand-overs; each visit once; YouTube as YouTube; never a bank, sign-in, home or debaser.site page;
 *      reloads and frames are no visits; a mail address in a title is cut; the extension keeps no address and no title;
 *   4. a hand-over not told as kept is given again, and is one line;
 *   5. another account gets nothing; 6. PAUSE: nothing taken, and what is visited meanwhile never comes;
 *   7. STOP from the site; the site has no word to switch it on; 8. DELETE, from either side, takes what this browser brought and nothing else,
 *      and never says it did when it did not;
 *   9. the row's words, and /privacy's.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const ROOT = path.join(__dirname, '..');
const MUTANT = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
const DAY = 86_400_000;
let steps = 0;
const step = async (name, run) => {
  await run();
  steps += 1;
  console.log(`  ok  ${name}`);
};

// ---- a made-up browser ----
const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const kept = {};
let leave = false;
let asked = 0;
let pages = [];
const visit = (url, title, at, transition = 'link') => {
  const page = pages.find((each) => each.url === url);
  if (page === undefined) pages.push({ url, title, visits: [{ visitTime: at, transition }] });
  else page.visits.push({ visitTime: at, transition });
};
const chrome = {
  storage: {
    local: {
      get: async (name) => (name in kept ? { [name]: clone(kept[name]) } : {}),
      set: async (more) => void Object.assign(kept, clone(more)),
      remove: async (name) => void delete kept[name],
    },
  },
  permissions: {
    contains: async () => leave,
    remove: async () => ((leave = false), true),
  },
  history: {
    search: async ({ startTime, endTime, maxResults }) => {
      assert.ok(leave, 'the history is asked for only with leave');
      asked += 1;
      // As a browser does: each page once, with its LAST visit's time, when any visit of it falls in the stretch.
      return pages.filter((page) => page.visits.some((each) => each.visitTime >= startTime && each.visitTime <= endTime)).slice(0, maxResults).map((page) => ({ url: page.url, title: page.title, lastVisitTime: Math.max(...page.visits.map((each) => each.visitTime)) }));
    },
    getVisits: async ({ url }) => clone(pages.find((page) => page.url === url)?.visits ?? []),
  },
};

// ---- the browser's window, for the site's code ----
const boxes = new Map();
const localStorage = { getItem: (key) => boxes.get(key) ?? null, setItem: (key, value) => void boxes.set(key, String(value)), removeItem: (key) => void boxes.delete(key) };
globalThis.window = Object.assign(new EventTarget(), { localStorage, setTimeout, clearTimeout });
globalThis.localStorage = localStorage;
globalThis.chrome = chrome;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'own-history-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.copyFileSync(path.join(ROOT, 'extension', 'sites.js'), path.join(dir, 'sites.js'));
  let text = fs.readFileSync(path.join(ROOT, 'extension', 'ownhistory.js'), 'utf8').replace(/\r\n/g, '\n');
  const change = (from, to) => {
    assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
    text = text.replace(from, to);
  };
  if (MUTANT === 'never') change(' || neverFramed(v)', '');
  if (MUTANT === 'anybody') change("if (state.reader !== null && state.reader !== reader) return answer({ on: true, why: 'other', lines: [] });", '');
  if (MUTANT === 'early') change('ownHistory: { ...state, out: { mark, to, reader, caught: to >= now } }', 'ownHistory: { ...state, at: to, out: { mark, to, reader, caught: to >= now } }');
  if (MUTANT === 'mail') change(".replace(/[^\\s@<>()]+@[^\\s@<>()]+\\.[^\\s@<>()]+/g, '...')", '');
  if (MUTANT === 'early-read') change("if ((await held())?.on !== true) return answer({ on: false, ...todo });", 'if (leave()) await visitsIn(0, Date.now());\n  if ((await held())?.on !== true) return answer({ on: false, ...todo });\n  function leave() { return true; }');
  fs.writeFileSync(path.join(dir, 'ownhistory.js'), text);
  const ext = await import(pathToFileURL(path.join(dir, 'ownhistory.js')).href);

  // What the extension's worker does with debaser.site's messages (worker.js, pinned in check-see-extension.cjs and driven in the real browser).
  const heard = [];
  let lost = 0;
  chrome.runtime = {
    sendMessage(_id, message, done) {
      heard.push(clone(message));
      void (async () => {
        if (message.see === 'own-history') {
          if (message.off === true) await ext.stopOwnHistory();
          if (message.skip === true) return ext.skipOwnHistory(message.reader).then(() => ({ see: 'own-history', on: true, lines: [] }));
          return ext.handOwnHistory(message.reader);
        }
        if (message.see === 'own-history-taken') {
          if (lost > 0) return (lost -= 1), { ok: true }; // the page closed before the extension heard it
          await ext.ownHistoryTaken(message.mark);
        }
        if (message.see === 'own-history-wiped') await ext.ownHistoryWiped(message.mark);
        return { ok: true };
      })().then((value) => done(clone(value)), () => done(undefined));
    },
  };
  const lines = require('./own-history-out/lib/history/visits/own-history-lines.js');
  const address = require('./own-history-out/lib/history/visits/visit-address.js');
  const site = require('./own-history-out/lib/history/visits/own-history.js');
  const { default: OwnHistoryRow, ownHistoryWords } = require('./own-history-out/components/OwnHistoryRow.js');
  const { default: OwnHistoryKeeper } = require('./own-history-out/components/OwnHistoryKeeper.js');
  const MOCK_KEY = 'debaser.visits.mock.v1';
  const onSite = () => JSON.parse(localStorage.getItem(MOCK_KEY) ?? '{"visits":[],"rules":[]}').visits;
  const inRow = () => {
    const html = renderToStaticMarkup(React.createElement(OwnHistoryRow));
    return html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
  };

  const CASES = [
    'https://example.com/a?b=1#top', 'https://example.com/a?token=abc&x=1&sessionid=2&q=ok', 'https://example.com/a?code=1', 'https://example.com/?email=a%40b.com&page=2',
    'http://my.localhost/', 'http://127.0.0.1/x', 'http://192.168.1.4/router', 'https://nas.local/files', 'https://printer.home/', 'https://x.ts.net/a', 'https://nodot/a',
    'https://user:pw@example.com/', 'ftp://example.com/a', 'javascript:alert(1)', 'chrome://settings/', 'file:///C:/x', 'https://example.com/\n', 'https://example.com/a b', 5, null,
    'https://accounts.google.com/signin', 'https://www.paypal.com/myaccount', 'https://secure.barclays.co.uk/x', 'https://github.com/login', 'https://github.com/login/oauth?x=1', 'https://github.com/user/repo',
    'https://www.youtube.com/watch?v=aaaaaaaaaaa&t=3', `https://example.com/?q=${'x'.repeat(2500)}`, `https://example.com/${'x'.repeat(2500)}`, 'https://example.com./x', 'https://www.paypal.com./x', 'HTTPS://EXAMPLE.COM/x',
  ];
  await step('1. one rule for an address, on both sides', () => {
    for (const each of CASES) {
      const cleaned = address.visitAddress(each);
      assert.equal(ext.historyAddress(each), cleaned === null || address.neverBroughtIn(cleaned) ? null : cleaned, String(each).slice(0, 80));
    }
    assert.equal(ext.historyAddress('https://debaser.site/forum'), null, 'never debaser.site itself');
    assert.equal(ext.historyAddress('https://example.com/a?token=abc&x=1'), 'https://example.com/a?x=1');
  });

  const now = Date.now();
  visit('https://example.com/old', 'An old page', now - 80 * DAY);
  visit('https://example.com/older-still', 'Too old', now - 120 * DAY);
  visit('https://www.youtube.com/watch?v=aaaaaaaaaaa&t=30&list=PLx', '(3) Lathe basics - YouTube', now - 10 * DAY);
  visit('https://www.youtube.com/watch?v=bbbbbbbbbbb', 'Already here - YouTube', now - 9 * DAY);
  visit('https://music.youtube.com/watch?v=ccccccccccc', 'A Song - YouTube Music', now - 8 * DAY);
  visit('https://mail.example.com/1', 'Re: hello - somebody@example.com - Mail', now - 7 * DAY);
  visit('https://www.paypal.com/myaccount', 'PayPal', now - 7 * DAY);
  visit('https://accounts.google.com/x', 'Sign in', now - 7 * DAY);
  visit('http://192.168.1.4/router', 'Router', now - 7 * DAY);
  visit('https://debaser.site/forum', 'DEBASER', now - 7 * DAY);
  visit('https://frames.example.com/', 'A frame', now - 6 * DAY, 'auto_subframe');
  visit('https://example.com/often', 'Often', now - 5 * DAY);
  visit('https://example.com/often', 'Often', now - 5 * DAY + 60_000, 'reload');
  visit('https://example.com/often', 'Often', now - 5 * DAY + 5 * 60_000);
  visit('https://example.com/often', 'Often', now - 5 * DAY + 3 * 3_600_000);
  for (let n = 0; n < 900; n += 1) visit(`https://busy.example.com/${n}`, `Busy ${n}`, now - 3 * DAY + n * 1000);
  // YouTube's own file brought one of them already, five minutes from what the browser wrote.
  const core = require('./own-history-out/lib/history/visits/visits-core.js');
  const before = core.addVisits({ visits: [], rules: [] }, [{ source: 'youtube', address: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', title: 'Already here', maker: 'Somebody', at: now - 9 * DAY + 5 * 60_000 }, { source: 'youtube', address: 'https://www.youtube.com/watch?v=zzzzzzzzzzz', title: 'From the file', maker: 'Somebody', at: now - 200 * DAY }], now).state;
  localStorage.setItem(MOCK_KEY, JSON.stringify(before));

  await step('2. off: nothing read, nothing kept, and its page says where to turn it on', async () => {
    leave = true; // even with the browser's leave already given to another of its keys
    await site.takeOwnHistory();
    assert.equal(asked, 0, 'the history is not asked');
    assert.equal(onSite().length, 2);
    assert.deepEqual(kept, {});
    leave = false;
    await ext.startOwnHistory();
    assert.deepEqual(kept, {}, 'without the browser\'s leave it does not go on');
  });

  let name = '';
  await step('3. on: 90 days once each, YouTube as YouTube, and what may never come does not', async () => {
    leave = true;
    await ext.startOwnHistory();
    name = kept.ownHistory.name;
    assert.match(name, /^[A-Z]{2,10} [A-Z]{3}$/);
    await site.takeOwnHistory();
    const all = onSite();
    const mine = all.filter((each) => each.browser === name);
    const at = (part) => mine.filter((each) => each.address.includes(part));
    assert.equal(at('example.com/old').length, 1);
    assert.equal(at('older-still').length, 0, 'not before the 90 days');
    assert.deepEqual(at('aaaaaaaaaaa').map((each) => [each.source, each.address, each.title]), [['youtube', 'https://www.youtube.com/watch?v=aaaaaaaaaaa', 'Lathe basics']]);
    assert.equal(at('ccccccccccc')[0].source, 'youtube-music');
    assert.equal(all.filter((each) => each.address.includes('bbbbbbbbbbb')).length, 1, 'a watch the file brought is not written twice');
    for (const never of ['paypal', 'accounts.google', '192.168', 'debaser.site', 'frames.']) assert.equal(at(never).length, 0, never);
    assert.equal(at('often').length, 2, 'a reload and a look back within half an hour are the same visit');
    assert.equal(at('busy').length, 900, 'a busy day comes whole, over several hand-overs');
    assert.ok(heard.filter((each) => each.see === 'own-history-taken').length >= 3);
    assert.equal(kept.ownHistory.reader, 'mock');
  });
  await step('   a mail address in a title is cut, before it leaves', async () => {
    assert.equal(onSite().find((each) => each.address.includes('mail.')).title, 'Re: hello - ... - Mail');
    visit('https://mail.example.com/2', 'To other@example.com', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    const handed = await ext.handOwnHistory('mock');
    assert.deepEqual(handed.lines.map((each) => each.title), ['To ...']);
    assert.deepEqual(Object.keys(handed.lines[0]).sort(), ['address', 'at', 'title'], 'three things to a line');
  });
  await step('   the extension keeps how far it read, its name and its account: no address, no title', () => {
    assert.deepEqual(Object.keys(kept), ['ownHistory']);
    assert.doesNotMatch(JSON.stringify(kept), /http|example|Mail|Busy/);
  });

  await step('4. a hand-over the page could not say it kept comes again, and is one line', async () => {
    lost = 1;
    const count = onSite().length;
    await site.takeOwnHistory();
    await site.takeOwnHistory();
    assert.equal(onSite().length, count + 1);
    // Nobody told it was kept: the same lines again.
    visit('https://example.com/again', 'Again', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    const first = await ext.handOwnHistory('mock');
    const second = await ext.handOwnHistory('mock');
    assert.deepEqual(second.lines, first.lines);
    assert.equal(first.lines.length, 1);
    await ext.ownHistoryTaken('not-it');
    assert.equal((await ext.handOwnHistory('mock')).lines.length, 1, 'another mark moves nothing');
    await site.takeOwnHistory();
  });

  await step('5. another account signed in here gets nothing, and is told nothing', async () => {
    visit('https://example.com/private', 'Private', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    const other = await ext.handOwnHistory('somebody-else');
    assert.deepEqual(other, { see: 'own-history', on: true, why: 'other', lines: [] });
    assert.deepEqual((await ext.handOwnHistory(null)).lines, [], 'nor does a visitor');
  });

  await step('6. PAUSE: nothing taken, and what is visited meanwhile never comes', async () => {
    const paused = require('./own-history-out/lib/recommender/history.js');
    await paused.setPaused(true);
    const count = onSite().length;
    await site.takeOwnHistory();
    assert.equal(onSite().length, count);
    assert.match(inRowWords(), /PAUSED/);
    visit('https://example.com/while-paused', 'While paused', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    await site.takeOwnHistory();
    await paused.setPaused(false);
    await new Promise((done) => setTimeout(done, 5));
    visit('https://example.com/after-pause', 'After', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    await site.takeOwnHistory();
    assert.equal(onSite().filter((each) => each.address.includes('while-paused')).length, 0);
    assert.equal(onSite().filter((each) => each.address.includes('after-pause')).length, 1);
  });

  await step('7. STOP from the site ends it and gives the leave back; the site has no word to switch it on', async () => {
    const count = onSite().length;
    assert.equal(await site.stopOwnHistory(), true);
    assert.deepEqual(kept, {});
    assert.equal(leave, false);
    assert.equal(onSite().length, count, 'what came stays');
    for (const word of [{ on: true }, { set: 'on' }, { off: false }]) await new Promise((done) => chrome.runtime.sendMessage('', { see: 'own-history', reader: 'mock', ...word }, done));
    assert.deepEqual(kept, {});
  });

  await step('8. DELETE from the site: what this browser brought goes, the rest stays', async () => {
    leave = true;
    await ext.startOwnHistory();
    visit('https://example.com/second-time', 'Second', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    await site.takeOwnHistory();
    const second = kept.ownHistory.name;
    assert.ok(onSite().some((each) => each.browser === second));
    const others = onSite().filter((each) => each.browser !== second).length;
    assert.equal(await site.deleteOwnHistory(), true);
    assert.equal(onSite().length, others);
    assert.ok(onSite().some((each) => each.address.includes('zzzzzzzzzzz')), 'the file\'s lines stay');
    assert.deepEqual(kept, {});
  });
  await step('   DELETE after the browser took its leave back: still deletes, never only says so', async () => {
    leave = true;
    await ext.startOwnHistory();
    visit('https://example.com/third-time', 'Third', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    await site.takeOwnHistory();
    const third = kept.ownHistory.name;
    assert.ok(onSite().some((each) => each.browser === third));
    leave = false;
    await site.takeOwnHistory();
    assert.match(inRowWords(), /STOPPED: YOUR BROWSER NO LONGER/);
    assert.equal(await site.deleteOwnHistory(), true);
    assert.equal(onSite().filter((each) => each.browser === third).length, 0);
  });
  await step('   DELETE on the extension\'s page: done by the site when it is next open as that account, and only then forgotten', async () => {
    leave = true;
    await ext.startOwnHistory();
    visit('https://example.com/fourth-time', 'Fourth', Date.now());
    await new Promise((done) => setTimeout(done, 5));
    await site.takeOwnHistory();
    const fourth = kept.ownHistory.name;
    await ext.deleteOwnHistory();
    assert.equal(leave, false);
    assert.deepEqual(Object.keys(kept), ['ownHistoryWipe']);
    assert.equal((await ext.handOwnHistory('somebody-else')).wipe, undefined, 'another account is not told');
    assert.equal((await ext.ownHistoryState()).wipe, true);
    await site.takeOwnHistory();
    assert.equal(onSite().filter((each) => each.browser === fourth).length, 0);
    assert.deepEqual(kept, {});
  });
  await step('   and with no extension there, it says it could not', async () => {
    const talk = chrome.runtime.sendMessage;
    chrome.runtime.sendMessage = (_id, _message, done) => done(undefined);
    assert.equal(await site.deleteOwnHistory(), false);
    chrome.runtime.sendMessage = talk;
  });

  await step('9. the row\'s words, and /privacy\'s', () => {
    const base = { state: 'on', name: 'EDGE QRS', last: null, reading: null };
    assert.equal(ownHistoryWords(base), 'ON, AS EDGE QRS. NOTHING READ YET.');
    assert.equal(ownHistoryWords({ ...base, reading: 1 }), 'READING: 1 LINE SO FAR.');
    for (const state of ['asking', 'none', 'off', 'other', 'leave', 'paused', 'failed']) assert.ok(ownHistoryWords({ ...base, state }).length > 10, state);
    assert.match(inRow(), /OFF UNTIL YOU TURN IT ON IN THE DEBASER EXTENSION, IN EACH BROWSER/);
    assert.equal(typeof OwnHistoryKeeper, 'function');
    const privacy = fs.readFileSync(path.join(ROOT, 'app/privacy/page.tsx'), 'utf8');
    for (const words of ['is off until you turn it on in the DEBASER extension', 'The site can switch it off, never on', 'the last 90 days first', 'words you searched for stay in the address', 'It goes to one account alone', 'DELETE WHAT IT BROUGHT ends it and deletes every line that browser brought'])
      assert.ok(privacy.includes(words), `/privacy says: ${words}`);
    assert.equal(lines.ownAnswer({ see: 'own-history', on: true, name: '<b>', lines: [{ address: 'https://example.com/', title: 'x', at: 1 }] }).lines.length, 0, 'an answer of another shape gives no lines');
  });

  /** The words the row would show now, from the state the site holds. */
  function inRowWords() {
    return ownHistoryWords(site.ownHistoryNow());
  }

  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`check-own-history: ${steps} steps passed`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
