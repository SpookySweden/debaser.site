/*
 * WRITTEN DOWN FOR REPAIR (2026-12-19; Luke: "the site is crashing currently after a few seconds on it"): a piece of the page that
 * breaks is taken away by itself and leaves one line in the site's log. Held here, with no browser: the line and its cleaning
 * (app/lib/ops/page-error-line.ts), the route that writes it (app/api/page-error), the page's side of it (page-errors.ts), the
 * boundary (Contained.tsx), the plate, and that every piece `app/layout.tsx` draws has a boundary. The same things on a real page:
 * scripts/drive-contained.cjs.
 *   npx tsc app/api/page-error/route.ts app/components/Contained.tsx app/components/PageStopped.tsx app/components/PageErrorEars.tsx app/error.tsx --rootDir app --outDir Temp/page-errors-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --strict --skipLibCheck --esModuleInterop
 *   node Temp/check-page-errors.cjs
 *   node Temp/check-page-errors.cjs --plants     puts one fault at a time in the compiled code: each must turn this red
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'page-errors-out');

/* The planted faults ----------------------------------------------------------------------------------------------------- */
const PLANTS = [
  { file: 'lib/ops/page-error-line.js', fault: 'a search in an address is kept', from: /\s*\.replace\(\/\(\\\/\[\^\\s\?#.*?'\$1'\)/, to: '' },
  { file: 'lib/ops/page-error-line.js', fault: 'control characters are kept', from: /\s*\.replace\(\/\[\\p\{Cc\}.*?' '\)/, to: '' },
  { file: 'lib/ops/page-error-line.js', fault: 'an id in the page address is kept', from: "? part : '*'", to: '? part : part' },
  { file: 'lib/ops/page-error-line.js', fault: 'a field that is not on the list is let through', from: 'Object.keys(sent).length !== names.length', to: 'false' },
  { file: 'api/page-error/route.js', fault: "another site's page is let in", from: "return site === 'same-origin'", to: 'return true' },
  { file: 'api/page-error/route.js', fault: 'no share a minute', from: "share.allow('everybody')", to: 'true' },
  { file: 'api/page-error/route.js', fault: 'a body of any size is read', from: 'size > MOST_BYTES', to: 'false' },
  { file: 'api/page-error/route.js', fault: "a page's own bad line is answered 400", from: 'status: 204', to: 'status: line === null ? 400 : 204' },
  { file: 'lib/ops/page-errors.js', fault: 'the same fault is sent again and again', from: 'told.has(key)', to: 'false' },
  { file: 'lib/ops/page-errors.js', fault: 'no end to the lines of one page', from: 'lines >= MOST_LINES', to: 'false' },
  { file: 'lib/ops/page-errors.js', fault: 'a missing piece reloads the page round and round', from: 'Date.now() - last < NOT_AGAIN_MS', to: 'false' },
  { file: 'components/Contained.js', fault: "Next's own signals are swallowed", from: /\(0, navigation_1\.unstable_rethrow\)\(thrown\);/, to: '' },
  { file: 'components/Contained.js', fault: 'a broken piece is tried again for ever', from: 'this.triedAgain = true', to: 'this.triedAgain = false' },
];
if (process.argv.includes('--plants')) {
  let missed = 0;
  for (const { file, fault, from, to } of PLANTS) {
    const full = path.join(OUT, file);
    const was = fs.readFileSync(full, 'utf8');
    const planted = was.replace(from, () => to);
    try {
      if (planted === was) throw new Error('not found in the compiled code');
      fs.writeFileSync(full, planted);
      const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8' });
      const why = /(?:AssertionError|Error)[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.trim().split('\n')[0];
      if (run.status === 0) missed += 1;
      console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${fault}${run.status === 0 ? '' : ` :: ${String(why).slice(0, 150)}`}`);
    } catch (error) {
      missed += 1;
      console.log(`NOT PLANTED  ${fault}: ${error.message}`);
    } finally {
      fs.writeFileSync(full, was);
    }
  }
  console.log(missed === 0 ? `every one of ${PLANTS.length} planted faults turned the check red` : `${missed} of ${PLANTS.length} not caught`);
  process.exit(missed === 0 ? 0 : 1);
}

const { cleanWords, pagePath, browserName, readLine, MOST } = require('./page-errors-out/lib/ops/page-error-line.js');
const route = require('./page-errors-out/api/page-error/route.js');

const SECRETS = { typed: 'SECRETWORDS', uuid: '3f2b1c9a-0d4e-4f6a-8b2c-7d9e0f1a2b3c', mail: 'somebody.else@mail.example.com', name: 'GOODMORNING' };
const clean = (words) => cleanWords(words, 1500);
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const line = (over = {}) => ({
  piece: 'the player bar',
  message: "TypeError: Cannot read properties of undefined (reading 'stage')",
  stack: "TypeError: Cannot read properties of undefined (reading 'stage') | at en (http://localhost/_next/static/chunks/1hk5qhy4enndb.js:1:23456)",
  where: 'at en (http://localhost/_next/static/chunks/1hk5qhy4enndb.js:1:23456)',
  path: '/forum',
  after: 41.2,
  signedIn: true,
  sky: 'cyclical',
  browser: 'Chrome 143',
  window: '1440x900',
  ...over,
});

(async () => {
  /* 1. Nothing typed, no id, address or key is left in the words, and what repair needs is ------------------------------- */
  assert.equal(clean('GET http://localhost/media?q=SECRETWORDS#SECRETWORDS failed'), 'GET http://localhost/media failed', 'an address keeps its path, never its query or hash');
  assert.equal(clean('/api/web/search?q=SECRETWORDS&x=1 answered 500'), '/api/web/search answered 500', 'nor does one with no site in front');
  assert.equal(clean('visit https://react.dev/errors/418?args[]=SECRETWORDS&args[]= for the full message'), 'visit https://react.dev/errors/418 for the full message', "React's own address loses what it quotes");
  assert.equal(clean(`no row for ${SECRETS.uuid} of ${SECRETS.mail}`), 'no row for <id> of <address>', 'ids and e-mail addresses');
  assert.equal(clean('peer 192.168.0.12 and 2001:db8:1:2:3:4:5:6 gone'), 'peer <address> and <address> gone', 'internet addresses');
  assert.equal(clean('user 104839201938475610293 has 12 posts'), 'user <id> has 12 posts', 'a long number is an id, a short one is not');
  assert.equal(clean('bad token eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0In0.dozjgNryP4J3jVmN here'), 'bad token <key> here', 'a sign-in key');
  assert.equal(clean(`SyntaxError: Unexpected token 'S', "SECRETWORDS" is not valid JSON`), `SyntaxError: Unexpected token 'S', "..." is not valid JSON`, 'what a browser quotes back of something stored');
  assert.ok(!clean(`SyntaxError: Unexpected token '}', ..."name":"GOODMORNING"}"... is not valid JSON`).includes(SECRETS.name), 'with quotes inside it too');
  assert.equal(clean('no comment called "my own typed sentence" here'), 'no comment called "..." here', 'a quoted sentence goes');
  assert.equal(clean(`can't access property "length", a is undefined`), `can't access property "length", a is undefined`, 'one quoted word of code stays');
  const frames = 'draw@http://localhost/_next/static/chunks/1hk5qhy4enndb.js:1:23456';
  assert.equal(clean(`Error: x\n    at en (http://localhost/_next/static/chunks/1hk5qhy4enndb.js:1:23456)\n\n${frames}\n`), `Error: x | at en (http://localhost/_next/static/chunks/1hk5qhy4enndb.js:1:23456) | ${frames}`, "a stack keeps its files and places, Chrome's and Firefox's, on one line");
  assert.equal(clean('a\u0000b\u001b[31mc\u009bd\u2028e\u202ef\u200bg\th'), 'a b [31mc d efg h', 'no control character, and none of the unseen ones that turn a line round');
  assert.equal(cleanWords('x'.repeat(900), 300).length, 300, 'cut to length');
  for (const [what, hostile] of Object.entries({ letters: 'a'.repeat(8000), dashes: 'a-'.repeat(4000), slashes: '/'.repeat(8000), spaces: `"${' '.repeat(8000)}`, rows: '\n \n'.repeat(2600), colons: 'a:'.repeat(4000), dots: 'a.'.repeat(4000), at: 'a@'.repeat(4000) })) {
    const started = process.hrtime.bigint();
    cleanWords(hostile, 1500);
    const took = Number(process.hrtime.bigint() - started) / 1e6;
    assert.ok(took < 400, `8 KB of ${what} is cleaned at once (${took.toFixed(0)} ms)`);
  }
  console.log('  ok    the words: no search, hash, id, address, key, quoted sentence or control character; files and places stay');

  /* 2. The page, the browser --------------------------------------------------------------------------------------------- */
  for (const [given, kept] of [
    ['/', '/'],
    ['/forum', '/forum'],
    [`/profile/${SECRETS.uuid}`, '/profile/*'],
    ['/lore/a-page-somebody-named', '/lore/*'],
    ['/animate/share/aVerySecretKey', '/animate/share/*'],
    ['/media/book/standard-ebooks', '/media/book/*'],
    ['/comic/1/12', '/comic/*/*'],
    [`/m/thread/${SECRETS.uuid}`, '/m/thread/*'],
    ['/GoodMorning', '/*'],
    ['/forum?q=SECRETWORDS', '/*'],
  ]) assert.equal(pagePath(given), kept, `the page ${given}`);
  for (const [agent, name] of [
    [CHROME, 'Chrome 143'],
    [`${CHROME} Edg/143.0.0.0`, 'Edge 143'],
    [`${CHROME} OPR/120.0.0.0`, 'Opera 120'],
    [CHROME.replace('Chrome/', 'HeadlessChrome/'), 'Chrome 143'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0', 'Firefox 146'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', 'Safari 26'],
    ['something else', 'Other 0'],
  ]) assert.equal(browserName(agent), name, `the browser ${name}`);
  console.log("  ok    the page in the site's own words only; the browser by name and version");

  /* 3. The shape --------------------------------------------------------------------------------------------------------- */
  assert.deepEqual(readLine(JSON.stringify(line())), line(), 'a right line comes through as it was');
  assert.deepEqual(readLine(JSON.stringify(line({ signedIn: null }))), line({ signedIn: null }), 'signed in can be not known yet');
  const odd = {
    'not JSON': 'SECRETWORDS',
    'a list': '[]',
    nothing: 'null',
    'a number': '7',
    'a name as well': JSON.stringify({ ...line(), user: SECRETS.name }),
    'a made-up prototype': JSON.stringify(line()).replace('{', '{"__proto__":{"user":"GOODMORNING"},'),
    ...Object.fromEntries(Object.keys(line()).map((key) => [`no ${key}`, JSON.stringify(Object.fromEntries(Object.entries(line()).filter(([each]) => each !== key)))])),
    ...Object.fromEntries(Object.entries({ piece: '', message: 4, stack: null, where: [], path: 1, after: -1, signedIn: 'GOODMORNING', sky: 'a sky with words', browser: 'GOODMORNING 1 2', window: 'wide' }).map(([key, value]) => [`a wrong ${key}`, JSON.stringify(line({ [key]: value }))])),
  };
  for (const [what, text] of Object.entries(odd)) assert.equal(readLine(text), null, `refused: ${what}`);
  console.log(`  ok    the shape: ten fields, each of its kind; ${Object.keys(odd).length} odd ones refused, a name among them`);

  /* 4. The route -------------------------------------------------------------------------------------------------------- */
  const written = [];
  const realError = console.error;
  const realNow = Date.now;
  let clock = realNow();
  const ask = async (body, headers = { 'sec-fetch-site': 'same-origin' }) => {
    written.length = 0;
    console.error = (...words) => written.push(words.join(' '));
    Date.now = () => clock;
    try {
      const request = new Request('http://localhost/api/page-error', { method: 'POST', body, headers, duplex: 'half' });
      const answer = await route.POST(request);
      return { status: answer.status, words: await answer.text(), read: request.bodyUsed };
    } finally {
      console.error = realError;
      Date.now = realNow;
    }
  };
  const right = JSON.stringify(line());

  let answer = await ask(right);
  assert.equal(answer.status, 204, "a page's line: 204");
  assert.equal(written.length, 1, 'one line is written');
  assert.match(written[0], /^\[page-error\] \{"at":"\d{4}-\d\d-\d\dT[^"]+","site":"[0-9a-f]{0,8}","piece":"the player bar",/, 'it starts [page-error], with when and which commit the site runs');
  const { at, site, ...said } = JSON.parse(written[0].slice('[page-error] '.length));
  assert.deepEqual(said, line(), 'then the line as it was sent');
  assert.deepEqual(Object.keys(route).filter((key) => /^[A-Z]+$/.test(key)), ['POST'], 'it can only be posted to');

  for (const [what, headers] of Object.entries({
    'another site': { 'sec-fetch-site': 'cross-site' },
    'a neighbour of this site': { 'sec-fetch-site': 'same-site' },
    'an address typed by hand': { 'sec-fetch-site': 'none' },
    'another site, in a browser too old to say more': { origin: 'https://elsewhere.example', host: 'localhost' },
    'a tool that says nothing': { host: 'localhost' },
    'a nameless page': { origin: 'null', host: 'localhost' },
  })) {
    answer = await ask(right, headers);
    assert.equal(answer.status, 403, `refused: ${what}`);
    assert.equal(written.length, 0, `and nothing written: ${what}`);
    assert.equal(answer.read, false, `nor even read: ${what}`);
  }
  answer = await ask(right, { origin: 'http://localhost', host: 'localhost' });
  assert.deepEqual([answer.status, written.length], [204, 1], "this site's page in an older browser is let in");

  for (const [what, text] of Object.entries(odd)) {
    answer = await ask(text);
    assert.deepEqual([answer.status, answer.words, written.length], [204, '', 0], `ours, but not a line (${what}): 204 and nothing written`);
  }
  const big = JSON.stringify(line({ stack: 'x'.repeat(9000) }));
  answer = await ask(big, { 'sec-fetch-site': 'same-origin', 'content-length': String(big.length) });
  assert.deepEqual([answer.status, answer.read, written.length], [204, false, 0], 'over 8 KB by its own word: not read');
  let asked = 0;
  const endless = new ReadableStream({
    pull(to) {
      asked += 1;
      if (asked > 500) to.close();
      else to.enqueue(new Uint8Array(1024).fill(120));
    },
  });
  answer = await ask(endless);
  assert.deepEqual([answer.status, written.length], [204, 0], 'over 8 KB without saying so: 204, nothing written');
  assert.ok(asked < 20, `and it is given up at the limit, not read to its end (${asked} of 500 pieces)`);
  const broken = new ReadableStream({
    pull(to) {
      to.error(new Error('the line dropped'));
    },
  });
  answer = await ask(broken);
  assert.deepEqual([answer.status, written.length], [204, 0], 'a body that breaks off: 204, nothing written');

  // The server cleans by itself: this line never went through the page's own cleaning.
  const dirty = line({
    message: `Error: no ${SECRETS.mail}\n[page-error] {"forged":true}\u001b[2K at http://localhost/x?q=SECRETWORDS`,
    stack: `at a (http://localhost/y.js?token=SECRETWORDS:1:2)\r\nfor ${SECRETS.uuid}`,
    where: 'at http://localhost/forum#SECRETWORDS',
    path: `/profile/${SECRETS.uuid}`,
    piece: 'the bar\nSECOND LINE',
  });
  await ask(JSON.stringify(dirty));
  assert.equal(written.length, 1, 'one line');
  assert.doesNotMatch(written[0], /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/, 'with no line break or control character in it, whatever was sent');
  for (const secret of [SECRETS.typed, SECRETS.uuid, SECRETS.mail]) assert.ok(!written[0].includes(secret), `and nothing private (${secret})`);

  // Sixty a minute in all. What is refused or odd costs nothing.
  clock += 120_000;
  for (let n = 0; n < 5; n += 1) await ask('not a line');
  let kept = 0;
  for (let n = 0; n < 75; n += 1) {
    answer = await ask(right);
    assert.equal(answer.status, 204, 'always 204 for ours');
    kept += written.length;
  }
  assert.equal(kept, 60, 'sixty lines a minute, then quiet');
  clock += 60_001;
  await ask(right);
  assert.equal(written.length, 1, 'and a minute later it writes again');
  console.log("  ok    the route: one line for a page of this site, 403 and unread for anybody else, 204 whatever ours sends, 8 KB, 60 a minute");

  /* 5. The page's side ------------------------------------------------------------------------------------------------- */
  const sent = [];
  const fetched = [];
  const heard = new Map();
  const kept5 = new Map();
  let reloads = 0;
  const browser = {
    location: { pathname: `/profile/${SECRETS.uuid}`, search: '?q=SECRETWORDS', hash: '#SECRETWORDS', href: `http://localhost/profile/${SECRETS.uuid}?q=SECRETWORDS#SECRETWORDS`, reload: () => (reloads += 1) },
    innerWidth: 1440,
    innerHeight: 900,
    localStorage: { getItem: (key) => (key === 'debaser.site.backdrop.v3' ? 'cyclical' : null), setItem() {} },
    sessionStorage: { getItem: (key) => kept5.get(key) ?? null, setItem: (key, value) => kept5.set(key, value) },
    addEventListener: (name, heardBy) => heard.set(name, heardBy),
    removeEventListener: (name, heardBy) => heard.get(name) === heardBy && heard.delete(name),
  };
  const give = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  give('window', browser);
  give('navigator', { userAgent: CHROME, sendBeacon: (to, body) => sent.push({ to, body }) > 0 });
  give('fetch', async (to, how) => {
    fetched.push({ to, ...how });
    return new Response(null, { status: 204 });
  });
  /** A page load of its own: the page's side counts by the load. */
  const load = () => {
    for (const list of [sent, fetched]) list.length = 0;
    heard.clear();
    delete require.cache[require.resolve('./page-errors-out/lib/ops/page-errors.js')];
    return require('./page-errors-out/lib/ops/page-errors.js');
  };

  let page = load();
  const fault = new TypeError(`no row ${SECRETS.uuid} at http://localhost/x?q=SECRETWORDS`);
  assert.equal(page.notePageError('the player bar', fault, '\n    at en (http://localhost/_next/a.js:1:2)\n    at div'), true, 'a fault is sent');
  assert.deepEqual([sent.length, sent[0].to, typeof sent[0].body], [1, '/api/page-error', 'string'], 'as one beacon to the route');
  const first = JSON.parse(sent[0].body);
  assert.deepEqual(readLine(sent[0].body), first, 'the very shape the route takes, already clean');
  assert.deepEqual(
    { ...first, stack: '', after: 0 },
    { piece: 'the player bar', message: 'TypeError: no row <id> at http://localhost/x', stack: '', where: 'at en (http://localhost/_next/a.js:1:2) | at div', path: '/profile/*', after: 0, signedIn: null, sky: 'cyclical', browser: 'Chrome 143', window: '1440x900' },
    'it says where, what, which page, the background, the browser and the window',
  );
  for (const secret of Object.values(SECRETS)) assert.ok(!sent[0].body.includes(secret), `and nothing private (${secret})`);
  assert.equal(page.notePageError('the player bar', fault), false, 'the same fault in the same place is not sent again');
  assert.equal(page.notePageError('the dock', fault), true, 'in another place it is');
  page.noteSignedIn(true);
  page.notePageError('the dock', 'a plain word thrown');
  assert.deepEqual([JSON.parse(sent[2].body).signedIn, JSON.parse(sent[2].body).message], [true, 'a plain word thrown'], 'signed in, yes; and plain words can be thrown');
  for (let n = 0; n < 20; n += 1) page.notePageError('the dock', new Error(`number ${n}`));
  assert.equal(sent.length, 8, 'eight lines a page load at most');
  assert.ok(Object.values(MOST).every((most) => most <= 1500) && sent.every(({ body }) => body.length < 8192), 'each well under the limit of the route');

  page = load();
  give('navigator', { userAgent: CHROME });
  page.notePageError('the dock', new Error('no beacon here'));
  give('navigator', { userAgent: CHROME, sendBeacon: () => false });
  page.notePageError('the dock', new Error('no room for a beacon'));
  assert.deepEqual(fetched.map(({ to, method, keepalive }) => [to, method, keepalive]), [['/api/page-error', 'POST', true], ['/api/page-error', 'POST', true]], 'with no beacon, or no room for one, an ordinary request that outlives the page');
  give('navigator', { userAgent: CHROME, sendBeacon: () => { throw new Error('refused'); } });
  const trap = { get message() { throw new Error('a trap'); } };
  for (const thrown of [null, undefined, 7, Symbol('x'), {}, trap, Object.create(null)]) assert.doesNotThrow(() => page.notePageError('the dock', thrown), 'writing down a fault is never one, whatever was thrown');

  page = load();
  give('navigator', { userAgent: CHROME, sendBeacon: (to, body) => sent.push({ to, body }) > 0 });
  const stop = page.listenForPageErrors();
  assert.deepEqual([...heard.keys()].sort(), ['error', 'unhandledrejection'], 'it listens for what no boundary catches');
  heard.get('error')({ message: 'ResizeObserver loop completed with undelivered notifications.', error: null });
  assert.equal(sent.length, 0, 'a healthy page says ResizeObserver loop: not written down');
  for (let n = 0; n < 50; n += 1) heard.get('error')({ message: 'x', error: new Error('the same one every frame') });
  assert.equal(sent.length, 1, 'a timer that fails every frame is one line');
  heard.get('unhandledrejection')({ reason: { message: 'a failed answer', details: SECRETS.name } });
  assert.deepEqual([JSON.parse(sent[1].body).piece, JSON.parse(sent[1].body).message], ['a promise', 'a failed answer'], 'a promise nobody waited for, its message only');
  for (let n = 0; n < 9; n += 1) heard.get('error')({ message: `script ${n}`, error: null });
  assert.equal(sent.length, 5, 'five of these a page at most, so the pieces keep a share');
  assert.equal(page.notePageError('the dock', new Error('still room')), true, 'and a broken piece is still written down after them');
  stop();
  assert.equal(heard.size, 0, 'and it can stop');

  const gone = Object.assign(new Error('Failed to load chunk /_next/static/chunks/a.js from module 7'), { name: 'ChunkLoadError' });
  for (const thrown of [gone, new Error('Loading chunk 12 failed.'), new TypeError('Failed to fetch dynamically imported module: http://localhost/a.js'), new TypeError('error loading dynamically imported module: http://localhost/a.js')]) assert.equal(page.missingPiece(thrown), true, `a missing piece: ${thrown.message}`);
  for (const thrown of [fault, new TypeError('Failed to fetch'), null]) assert.equal(page.missingPiece(thrown), false, 'anything else is not');
  clock = realNow();
  Date.now = () => clock;
  try {
    assert.deepEqual([page.reloadOnce(), reloads], [true, 1], 'a missing piece loads the page again');
    assert.deepEqual([load().reloadOnce(), reloads], [false, 1], 'the page that comes back does not do it a second time');
    clock += 4 * 60_000;
    assert.deepEqual([page.reloadOnce(), reloads], [false, 1], 'nor four minutes later');
    clock += 61_000;
    assert.deepEqual([page.reloadOnce(), reloads], [true, 2], 'past five minutes it may, once');
    browser.sessionStorage.setItem = () => {
      throw new Error('no storage');
    };
    clock += 10 * 60_000;
    assert.deepEqual([page.reloadOnce(), reloads], [false, 2], 'with nowhere to keep count it never does');
  } finally {
    Date.now = realNow;
  }
  console.log('  ok    the page: one clean line a fault, 8 a load, 5 of them unheard-of, never twice, never a fault itself; one reload in five minutes');

  /* 6. The boundary and the plate ---------------------------------------------------------------------------------------- */
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const navigation = require('next/navigation');
  const Contained = require('./page-errors-out/components/Contained.js').default;
  const inside = [React.createElement('p', { key: 1 }, 'one'), React.createElement('p', { key: 2 }, 'two')];
  assert.equal(renderToStaticMarkup(React.createElement(Contained, { name: 'a piece' }, inside)), '<p>one</p><p>two</p>', 'it adds no element of its own');
  for (const signal of [() => navigation.redirect('/forum'), () => navigation.notFound()]) {
    let thrown = null;
    try {
      signal();
    } catch (error) {
      thrown = error;
    }
    assert.throws(() => Contained.getDerivedStateFromError(thrown), (error) => error === thrown, "Next's own signals pass straight through");
  }
  assert.deepEqual(Contained.getDerivedStateFromError(new Error('plain')), { away: true }, 'a fault takes the piece away');

  const timers = [];
  const realTimeout = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  globalThis.setTimeout = (run, ms) => timers.push({ run, ms });
  globalThis.clearTimeout = (id) => timers.splice(id - 1, 1);
  try {
    const piece = (children = 'here') => {
      const made = new Contained({ name: 'a piece', children });
      made.setState = (next) => Object.assign(made.state, next);
      made.breaks = (thrown) => {
        made.setState(Contained.getDerivedStateFromError(thrown));
        made.componentDidCatch(thrown, { componentStack: '\n at a' });
      };
      return made;
    };
    const bar = piece();
    assert.equal(bar.render(), 'here', 'a sound piece is drawn');
    bar.breaks(new Error('first'));
    assert.deepEqual([bar.render(), timers.length, timers[0].ms], [null, 1, 10_000], 'a broken one is gone, and due again in 10 seconds');
    timers.shift().run();
    assert.equal(bar.render(), 'here', 'then it is drawn again');
    bar.breaks(new Error('second'));
    assert.deepEqual([bar.render(), timers.length], [null, 0], 'broken again, it stays away');
    const late = piece();
    late.breaks(gone);
    assert.deepEqual([late.render(), timers.length], [null, 0], 'a piece whose file is gone is not asked for again');
    const left = piece();
    left.breaks(new Error('first'));
    left.componentWillUnmount();
    assert.equal(timers.length, 0, 'and nothing is left waiting when it goes with its page');
  } finally {
    globalThis.setTimeout = realTimeout;
    globalThis.clearTimeout = realClear;
  }

  const PageStopped = require('./page-errors-out/components/PageStopped.js').default;
  const PageError = require('./page-errors-out/error.js').default;
  const plate = renderToStaticMarkup(React.createElement(PageError, { error: fault }));
  assert.equal(plate, renderToStaticMarkup(React.createElement(PageStopped, { error: fault, place: 'the page' })), "the page's area draws the plate");
  assert.match(plate, /THIS PAGE STOPPED\..*TypeError: no row &lt;id&gt; at http:\/\/localhost\/x<.*WRITTEN DOWN FOR REPAIR\..*<button[^>]*>\[ RELOAD \]<\/button>/s, 'what happened, one clean line of what broke, and RELOAD');
  assert.doesNotMatch(plate, /<svg|<img|<canvas/, 'type and plates only, nothing drawn');
  const { createElement } = React;
  const Ears = require('./page-errors-out/components/PageErrorEars.js').default;
  const AuthProvider = require('./page-errors-out/components/AuthProvider.js').default;
  assert.equal(renderToStaticMarkup(createElement(AuthProvider, null, createElement(Ears))), '', 'the ears draw nothing');
  const last = fs.readFileSync(path.join(ROOT, 'app/global-error.tsx'), 'utf8');
  assert.match(last, /import '\.\/globals\.css';[\s\S]*<html[\s\S]*<body[\s\S]*<PageStopped error=\{error\} place="the whole site" \/>/, 'the last resort brings its own html, body and stylesheet');
  console.log('  ok    the boundary: no element, one more try after 10 s, none for a missing file, Next\'s signals let through; the plate says so');

  /* 7. Every piece has one ------------------------------------------------------------------------------------------------ */
  const names = [];
  /** The pieces (components with nothing inside) that a file draws with no `Contained` round them. */
  const bare = (file) => {
    const source = ts.createSourceFile(file, fs.readFileSync(path.join(ROOT, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const found = [];
    const visit = (node, held) => {
      let holds = held;
      if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === 'Contained') {
        const name = node.openingElement.attributes.properties.find((each) => each.name?.getText() === 'name')?.initializer;
        assert.ok(name !== undefined && ts.isStringLiteral(name) && name.text.length > 3, `${file}: each is named in plain words`);
        names.push(name.text);
        holds = true;
      }
      if (ts.isJsxSelfClosingElement(node) && /^[A-Z]/.test(node.tagName.getText()) && !held) found.push(node.tagName.getText());
      if (ts.isJsxExpression(node) && node.expression?.getText() === 'children') assert.equal(held, false, 'the page itself is not in one: it has app/error.tsx');
      ts.forEachChild(node, (child) => visit(child, holds));
    };
    visit(source, false);
    return found;
  };
  assert.deepEqual(bare('app/layout.tsx'), [], 'every piece the layout draws on all pages has its own boundary');
  assert.deepEqual(bare('app/components/backdrops/Backdrops.tsx'), [], 'so has every background, apart from the words over it');
  assert.deepEqual(bare('app/components/backdrops/CyclicalReadout.tsx'), [], "and each of OMEGA's extra pieces");
  assert.equal(new Set(names).size, names.length, `no two share a name, so a line says which it was (${names.length} of them)`);
  console.log(`  ok    the layout: ${names.length} boundaries, every piece in one, each with a name of its own`);
  console.log('CHECK PASSED: check-page-errors');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
