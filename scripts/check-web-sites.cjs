/*
 * WEB, the key on MEDIA's search box (Luke, 2026-12-16), offline with a made-up source, never the real one; run by `npm run checks:web`:
 *   npx tsc app/api/web/sites/route.ts app/components/media-card/site-results.ts --outDir Temp/out-web-sites --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - results are plain text and only http and https addresses of other people's public sites, each once, at most 20
 * - what goes out: the words, to the one named host; no reader's address, account, cookie or referrer, no owner's contact, no copy kept
 * - Marginalia first; Wiby when it fails or finds nothing; one outside question when the first one answers
 * - slow, busy, failed and empty are told apart, and "nothing found" is never said for a first source that failed
 * - the route: this site's own pages only, words only (never a pasted link), a small body, and nothing outside is asked when it refuses
 * - the limits: each person's minute and day, everybody's minute and day; an IPv6 household is one person
 * - the words are never written to a log
 * - the page's half: `web=1`, the chip, which searches ask the web at all, and an answer read back through one door
 *   node scripts/check-web-sites.cjs --prove   breaks the code one way at a time: each must go red
 */
const { cpSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { spawn } = require('node:child_process');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const at = process.argv.indexOf('--out');
const OUT = at === -1 ? join(__dirname, '..', 'Temp', 'out-web-sites') : process.argv[at + 1];
const SITES = 'lib/web/search/sites.js';
const ROUTE = 'api/web/sites/route.js';
const PAGE = 'components/media-card/site-results.js';

/** Each: the file, what is taken out, what stands there instead. */
const MUTANTS = {
  judge: [SITES, '!verdict.ok ||', 'false ||'],
  html: [SITES, '(0, sanitise_1.sanitiseText)(title, TITLE_MOST)', 'title'],
  twice: [SITES, '|| seen.has(verdict.url.href)', ''],
  contact: [SITES, 'userAgent: AGENT,', ''],
  redirect: [SITES, 'allowedHosts: [source.host]', "allowedHosts: [source.host, 'elsewhere.net']"],
  fallback: [SITES, 'found.sites.length > 0', 'true'],
  honest: [SITES, 'first ??= found', 'first = found'],
  slow: [SITES, "=== 'timed out'", "=== 'never'"],
  busy: [SITES, 'failure.status === 503', 'false'],
  crosssite: [ROUTE, "site === 'same-origin'", 'true'],
  link: [ROUTE, '|| (0, site_results_1.holdsAddress)(q)', ''],
  pasted: [PAGE, '|| holdsAddress((0, web_filters_1.parseWebSearch)(box).text)', ''],
  limit: [ROUTE, 'over !== null', 'false'],
  body: [ROUTE, 'size > BODY_MOST', 'false'],
  nostore: [ROUTE, ", cache: 'no-store'", ''],
  log: [ROUTE, 'const over =', 'console.log(words); const over ='],
  cookie: [ROUTE, "{ ...init, cache: 'no-store' }", "{ ...init, cache: 'no-store', headers: { ...init.headers, Cookie: request.headers.get('cookie') } }"],
  everybody: ['lib/web/search/sites-limit.js', "dayAll.allow('all', now)", 'true'],
  picked: [PAGE, 'shown.picked === true', 'false'],
  script: [PAGE, '.readAddress)(address).ok', '.readAddress)(address)'],
  scheme: [PAGE, '/^https?:\\/\\//.test(address)', 'true'],
  chip: [PAGE, 'off: true', 'off: false'],
};

if (process.argv.includes('--prove')) {
  const run = (name) =>
    new Promise((done) => {
      const [file, from, to] = MUTANTS[name];
      const out = `${OUT}-${name}`;
      rmSync(out, { recursive: true, force: true });
      cpSync(OUT, out, { recursive: true });
      const text = readFileSync(join(out, file), 'utf8');
      if (text.split(from).length !== 2) return done(`FAIL ${name}: "${from}" stands ${text.split(from).length - 1} times`);
      writeFileSync(join(out, file), text.replace(from, () => to));
      let said = '';
      const child = spawn(process.execPath, [__filename, '--out', out]);
      child.stdout.on('data', (chunk) => (said += chunk));
      child.stderr.on('data', (chunk) => (said += chunk));
      child.on('close', (code) => {
        rmSync(out, { recursive: true, force: true });
        done(code === 0 ? `FAIL ${name}: stayed green` : `red  ${name.padEnd(10)} ${said.split('\n').find((line) => line.startsWith('FAIL')) ?? 'crashed'}`);
      });
    });
  Promise.all(Object.keys(MUTANTS).map(run)).then((lines) => {
    console.log(lines.join('\n'));
    const green = lines.filter((line) => line.startsWith('FAIL') || line.endsWith('crashed')).length;
    console.log(green === 0 ? `ok: all ${lines.length} breakages go red` : `${green} NOT PROVED`);
    process.exit(green === 0 ? 0 : 1);
  });
} else main();

function main() {
  process.env.WEB_FETCH_CONTACT = 'owner@private.net';
  const { cleanSites, findSites } = require(join(OUT, SITES));
  const { makeSitesLimit, SITES_LIMITS } = require(join(OUT, 'lib/web/search/sites-limit.js'));
  const route = require(join(OUT, ROUTE));
  const page = require(join(OUT, PAGE));
  let passed = 0;
  const steps = [];
  const check = (name, fn) => steps.push([name, fn]);

  const good = { url: 'https://synth.museum/moog', title: 'The Moog', description: 'A history.' };
  const answer = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  /** A made-up outside: what each host answers, and every request it was sent. */
  const outside = (hosts) => {
    const calls = [];
    return { calls, fetch: async (url, init) => { calls.push({ url, init }); const say = hosts[new URL(url).hostname]; if (say === undefined) throw new Error('nobody there'); return say(init); } };
  };
  const M = 'api2.marginalia-search.com';
  const W = 'wiby.me';

  check('only addresses of other people\'s public sites, each once', () => {
    const urls = ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'ftp://a.com/', '//a.com', 'http://localhost/', 'http://127.0.0.1/', 'http://192.168.1.1/', 'http://10.0.0.2', 'http://100.100.1.1/', 'http://2130706433/', 'http://[::1]/', 'http://nas.local/', 'http://box.tail1.ts.net/', 'https://debaser.site/admin', 'https://api.debaser.site/', 'http://a.com:8080/', 'https://me:pw@a.com/', 'https://intranet/', `https://a.com/${'x'.repeat(2100)}`, null, 7, {}, 'https://ok.org/a', 'https://ok.org/a', 'http://www.old.net/'];
    assert.deepEqual(cleanSites(urls.map((url) => ({ url, title: 'T', says: '' }))).map((site) => [site.address, site.site]), [['https://ok.org/a', 'ok.org'], ['http://www.old.net/', 'old.net']]);
    assert.equal(cleanSites(Array.from({ length: 50 }, (_, n) => ({ url: `https://ok.org/${n}`, title: '', says: '' }))).length, 20);
  });
  check('words are plain text, cut short; a page with no title goes by its site', () => {
    const [one, two] = cleanSites([{ url: 'https://ok.org/', title: '<img src=x onerror=alert(1)><b>Moog</b>\u202e &amp; co', says: `<script>steal()</script>${'word '.repeat(200)}` }, { url: 'https://www.bare.org/', title: ['x'], says: null }]);
    assert.equal(one.title, 'Moog & co');
    assert.ok(!/steal|</.test(one.says) && one.says.length <= 300);
    assert.deepEqual([two.title, two.says], ['bare.org', '']);
  });
  check('the words go to Marginalia alone when it answers, with nothing of the reader or the owner', async () => {
    const out = outside({ [M]: () => answer({ results: [good] }) });
    assert.deepEqual(await findSites('moog synth', { fetch: out.fetch }), { source: 'MARGINALIA', sites: [{ address: good.url, site: 'synth.museum', title: 'The Moog', says: 'A history.' }] });
    assert.deepEqual(out.calls.map((call) => call.url), [`https://${M}/search?query=moog+synth&count=20`]);
    const { init } = out.calls[0];
    assert.deepEqual(init.headers, { 'API-Key': 'public', 'User-Agent': 'DebaserSiteWEB/1.0 (+https://debaser.site)', Accept: 'application/json' });
    assert.equal(init.credentials, 'omit');
  });
  check('a source may not lead anywhere else', async () => {
    const out = outside({ [M]: () => new Response(null, { status: 302, headers: { location: 'https://elsewhere.net/' } }), 'elsewhere.net': () => answer({ results: [good] }), [W]: () => answer([]) });
    assert.deepEqual(await findSites('moog', { fetch: out.fetch }), { problem: 'failed' });
    assert.ok(!out.calls.some((call) => call.url.includes('elsewhere')));
  });
  check('Wiby stands in when Marginalia fails, is busy, talks nonsense or finds nothing', async () => {
    const wiby = () => answer([{ URL: 'http://old.net/synth', Title: 'Old synths', Snippet: '', Description: 'My page' }, { NextOffset: '12' }]);
    for (const say of [() => answer('', 503), () => answer('<html>'), () => answer({ no: 1 }), () => answer({ results: [] }), () => answer({ results: [{ url: 'javascript:1' }] })]) {
      const found = await findSites('moog', { fetch: outside({ [M]: say, [W]: wiby }).fetch });
      assert.deepEqual(found, { source: 'WIBY', sites: [{ address: 'http://old.net/synth', site: 'old.net', title: 'Old synths', says: 'My page' }] });
    }
  });
  check('empty, busy, slow and failed are told apart', async () => {
    const none = () => answer([]);
    const never = (init) => new Promise((_, no) => init.signal.addEventListener('abort', () => no(init.signal.reason)));
    const said = async (first, second = none) => findSites('moog', { fetch: outside({ [M]: first, [W]: second }).fetch, timeoutMs: 40 });
    assert.deepEqual(await said(() => answer({ results: [] })), { source: 'MARGINALIA', sites: [] });
    assert.deepEqual(await said(() => answer({ results: [] }), () => answer('', 500)), { source: 'MARGINALIA', sites: [] });
    assert.deepEqual(await said(() => answer('', 429)), { problem: 'busy' });
    assert.deepEqual(await said(() => answer('', 503)), { problem: 'busy' });
    assert.deepEqual(await said(() => answer('', 500)), { problem: 'failed' }, 'Wiby empty after Marginalia failed is not "nothing found"');
    assert.deepEqual(await said(never), { problem: 'slow' });
  });

  const PERSON = { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', cookie: 'session=SECRETCOOKIE', authorization: 'Bearer SECRETTOKEN', referer: 'https://debaser.site/media?q=x' };
  const post = (body, headers = {}) => route.POST(new Request('https://debaser.site/api/web/sites', { method: 'POST', headers: { ...PERSON, 'cf-connecting-ip': '81.2.69.142', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
  const real = globalThis.fetch;
  const withOutside = async (fn) => {
    const out = outside({ [M]: () => answer({ results: [good] }), [W]: () => answer([]) });
    globalThis.fetch = out.fetch;
    const logged = [];
    const kept = {};
    for (const how of ['log', 'info', 'warn', 'error', 'debug']) { kept[how] = console[how]; console[how] = (...args) => logged.push(args.join(' ')); }
    try {
      await fn(out);
    } finally {
      globalThis.fetch = real;
      Object.assign(console, kept);
    }
    assert.deepEqual(logged, [], 'something was written to the log');
  };
  check('the route: words out, nothing of the reader, nothing logged, no copy kept', () =>
    withOutside(async (out) => {
      const response = await post({ q: 'Moog "synth" <b>' }, { 'cf-connecting-ip': '81.2.69.1' });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal((await response.json()).sites.length, 1);
      assert.equal(out.calls.length, 1);
      assert.equal(new URL(out.calls[0].url).searchParams.get('query'), 'moog synth b');
      assert.equal(out.calls[0].init.cache, 'no-store');
      assert.ok(!/SECRET|81\.2\.69|referer|cookie|authorization|private\.net/i.test(JSON.stringify(out.calls)), 'something of the reader or the owner went out');
      assert.equal(route.GET, undefined, 'the words would stand in an address');
    }));
  check('the route refuses without asking anybody outside', () =>
    withOutside(async (out) => {
      const from = { 'cf-connecting-ip': '81.2.69.2' };
      const huge = new ReadableStream({ start(c) { c.enqueue(Buffer.from(`{"q":"moog","x":"${'x'.repeat(5000)}"}`)); c.close(); } });
      assert.equal((await post({ q: 'moog' }, { ...from, 'sec-fetch-site': 'cross-site' })).status, 403);
      assert.equal((await post({ q: 'moog' }, { ...from, 'sec-fetch-site': 'same-site' })).status, 403);
      assert.equal((await post({ q: 'moog' }, { ...from, 'content-type': 'text/plain' })).status, 415);
      for (const q of ['', '  ', '!!!', null, 7, 'https://private.net/doc?key=abc', 'www.private.net/x', 'myserver.private.net/reset?token=abc123', `https://private.net/${'k'.repeat(700)}`, 'see me@private.net']) assert.equal((await post({ q }, from)).status, 400, `took ${q}`);
      assert.equal((await post('not json', from)).status, 400);
      assert.equal((await route.POST(new Request('https://debaser.site/api/web/sites', { method: 'POST', headers: { ...PERSON, ...from }, body: huge, duplex: 'half' }))).status, 400, 'a huge body');
      assert.equal(out.calls.length, 0);
    }));
  check('ten searches a minute each, and one person\'s limit is nobody else\'s', () =>
    withOutside(async (out) => {
      const from = (n) => ({ 'cf-connecting-ip': `2a00:23c5:1:2::${n}` });
      for (let n = 0; n < 10; n += 1) assert.equal((await post({ q: 'moog' }, from(n))).status, 200);
      const over = await post({ q: 'moog' }, from(99));
      assert.deepEqual([over.status, await over.json()], [429, { problem: 'minute' }]);
      assert.equal(out.calls.length, 10, 'a refused search still went out');
      assert.equal((await post({ q: 'moog' }, { 'cf-connecting-ip': '81.2.69.3' })).status, 200);
    }));
  check('the day\'s limits, each person\'s and everybody\'s', () => {
    assert.deepEqual(SITES_LIMITS, { minuteEach: 10, dayEach: 150, minuteAll: 60, dayAll: 2000 });
    const limit = makeSitesLimit({ minuteEach: 2, dayEach: 3, minuteAll: 100, dayAll: 5 });
    const hour = 3_600_000;
    assert.deepEqual([0, 1, 2, 3].map((n) => limit('a', n * hour)), [null, null, null, 'day']);
    assert.deepEqual([4, 5, 6].map((n) => limit(`b${n}`, n * hour)), [null, null, 'day']);
    assert.equal(limit('a', 40 * hour), null);
    const crowd = makeSitesLimit({ minuteEach: 9, dayEach: 9, minuteAll: 2, dayAll: 99 });
    assert.deepEqual(['a', 'b', 'c'].map((who) => crowd(who, 0)), [null, null, 'minute']);
  });

  const all = { source: 'all', type: 'all' };
  check('which searches ask the web at all', () => {
    const ask = (shown, box = shown.query ?? '') => page.webAsk(shown, box);
    // `shown` has only the words: the box is what tells an address.
    for (const box of ['myserver.private.net/reset?token=abc123', `https://private.net/${'k'.repeat(700)}`, 'type:text nas:8080/x', 'mail me@private.net', 'look at http://private.net']) assert.equal(ask({ kind: 'search', query: 'private net reset', filters: all }, box).words, null, `would search the web for ${box.slice(0, 40)}`);
    for (const box of ['node.js', 'ac/dc', 'what is 24/7', 'moog 1:1', 'j.s. bach', 'vol. 2']) assert.equal(ask({ kind: 'search', query: 'x', filters: all }, box).words, 'x', `would not search for ${box}`);
    assert.deepEqual(ask({ kind: 'search', query: 'moog', filters: all }), { words: 'moog', line: null });
    assert.equal(ask({ kind: 'search', query: 'moog', filters: { ...all, type: 'text' } }).words, 'moog');
    for (const shown of [{ kind: 'stream', filters: all }, { kind: 'link', link: 'https://a.com' }, { kind: 'search', query: 'jazz', filters: all, picked: true }, { kind: 'search', query: '', filters: { ...all, authors: ['x'] } }, ...[{ source: 'youtube' }, { type: 'video' }, { live: true }, { lang: 'fr' }, { authors: ['x'] }].map((more) => ({ kind: 'search', query: 'moog', filters: { ...all, ...more } }))]) {
      const { words, line } = ask(shown);
      assert.ok(words === null && typeof line === 'string', `asked the web for ${JSON.stringify(shown)}`);
    }
  });
  check('the address and the chip', () => {
    assert.equal(page.withWeb('/media?q=moog', true), '/media?q=moog&web=1');
    assert.equal(page.withWeb('/media?q=moog&web=1', false), '/media?q=moog');
    assert.equal(page.withWeb('/media', false), '/media');
    assert.deepEqual([null, '', '0', 'true', '1'].map(page.webFrom), [false, false, false, false, true]);
    const { chips, cleared } = page.webChips('moog type:text');
    assert.deepEqual(chips.map((chip) => chip.id), ['type', 'web']);
    assert.deepEqual(chips.map((chip) => page.readWebChip(chip.removed)), [{ box: 'moog', off: false }, { box: 'moog type:text', off: true }]);
    assert.deepEqual(page.readWebChip(cleared), { box: 'moog', off: true });
  });
  check('an answer is read back through one door', () => {
    const site = { address: 'https://ok.org/', site: 'ok.org', title: 'T', says: '' };
    assert.deepEqual(page.readSites({ source: 'X', sites: [site, { ...site, address: 'javascript:alert(1)' }, { ...site, address: 'see:test' }, { ...site, address: 'http://192.168.0.1/' }, { ...site, title: {} }, null] }), { source: 'X', sites: [site] });
    for (const bad of [null, 'x', {}, { sites: [] }, { problem: 'toString' }, { problem: 'odd' }]) assert.deepEqual(page.readSites(bad), { problem: 'failed' });
    assert.deepEqual(page.readSites({ problem: 'busy' }), { problem: 'busy' });
    assert.equal(new Set(Object.values(page.PROBLEM_WORDS)).size, 6, 'each problem has its own words');
  });

  // Failing until the last line says otherwise, and kept awake: a time limit alone does not hold Node open, and an early exit is no pass.
  process.exitCode = 1;
  const awake = setInterval(() => {}, 1000);
  (async () => {
    for (const [name, fn] of steps) {
      try {
        await fn();
        passed += 1;
      } catch (error) {
        console.log(`FAIL ${name}: ${String(error.message).split('\n').filter(Boolean).slice(0, 2).join(' ')}`);
        process.exit(1);
      }
    }
    console.log(`ok: ${passed} claims (WEB: what goes out, what comes back, who may ask, how often)`);
    process.exitCode = 0;
    clearInterval(awake);
  })();
}
