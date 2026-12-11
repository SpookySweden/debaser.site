/*
 * The asleep page's worker (R1205-27): public/sw.js run in a sandbox with a made-up network and cache, so what it does
 * when SERVER is off is proved without switching anything off. Also the page itself (app/asleep/route.ts) and who
 * registers the worker (app/lib/shell/asleep-worker.ts, never inside the Android app).
 *   node Temp/check-asleep-sw.cjs
 * No network, no database.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://debaser.site';
const source = fs.readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');
let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
};

/** One worker in a fresh sandbox; `net(request)` answers its fetches. */
function worker(net) {
  const handlers = {};
  const stores = new Map();
  const calls = { fetch: 0, skipWaiting: 0, claimed: 0, preloadOn: 0 };
  const keyOf = (what) => new URL(typeof what === 'string' ? what : what.url, SITE).pathname;
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async add(request) {
          const answer = await sandbox.fetch(request);
          if (!answer.ok) throw new TypeError('add: not ok');
          store.set(keyOf(request), answer);
        },
        async put(key, answer) {
          store.set(keyOf(key), answer);
        },
        async match(key) {
          const found = store.get(keyOf(key));
          return found ? found.clone() : undefined;
        },
      };
    },
    async keys() {
      return [...stores.keys()];
    },
    async has(name) {
      return stores.has(name);
    },
    async delete(name) {
      return stores.delete(name);
    },
  };
  class SiteRequest extends Request {
    constructor(url, init) {
      super(typeof url === 'string' ? new URL(url, SITE) : url, init);
    }
  }
  const sandbox = {
    self: {
      location: new URL(`${SITE}/sw.js`),
      addEventListener: (type, fn) => {
        handlers[type] = fn;
      },
      skipWaiting: async () => {
        calls.skipWaiting += 1;
      },
      clients: { claim: async () => void (calls.claimed += 1) },
      registration: { navigationPreload: { enable: async () => void (calls.preloadOn += 1) } },
    },
    caches,
    fetch: async (request) => {
      calls.fetch += 1;
      return net(request);
    },
    Request: SiteRequest,
    Response,
    URL,
    Set,
    Promise,
    String,
    Date,
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'public/sw.js' });

  const run = async (type, extra = {}) => {
    const waits = [];
    let answered = null;
    const event = { ...extra, waitUntil: (p) => waits.push(p), respondWith: (p) => (answered = Promise.resolve(p)) };
    handlers[type](event);
    const answer = answered === null ? null : await answered;
    await Promise.all(waits);
    return answer;
  };
  const page = (url, { mode = 'navigate', method = 'GET', preload } = {}) =>
    run('fetch', { request: { url: new URL(url, SITE).href, mode, method }, preloadResponse: Promise.resolve(preload) });
  return { handlers, stores, calls, run, page };
}

const ASLEEP_HTML = '<main data-asleep>DEBASER_OS IS ASLEEP</main>';
const site = (status = 200, body = 'a page') => new Response(body, { status });
const offline = () => Promise.reject(new TypeError('Failed to fetch'));
/** The site is up for the asleep page, and answers pages with `pages`. */
const upFor = (pages) => (request) => (new URL(request.url).pathname === '/asleep' ? site(200, ASLEEP_HTML) : pages(request));

(async () => {
  // 1. Installing keeps the asleep page, and only it.
  {
    const w = worker(upFor(() => site()));
    await w.run('install');
    const store = w.stores.get('debaser-asleep-v1');
    ok(store && store.has('/asleep') && store.size === 1, '1 install keeps /asleep and nothing else');
    ok(w.calls.skipWaiting === 1, '1 ...and takes over at once');
  }
  // 1b. The browser is told that only page loads come here; one that refuses to be told installs all the same.
  {
    const told = [];
    const w = worker(upFor(() => site()));
    await w.run('install', { addRoutes: async (rule) => void told.push(JSON.parse(JSON.stringify(rule))) });
    ok(told.length === 1 && told[0].source === 'network' && told[0].condition.or.map((one) => one.requestMode).sort().join() === 'cors,no-cors,same-origin', '1b scripts, pictures and data are told past the worker, page loads never');
    const refused = worker(upFor(() => site()));
    await refused.run('install', { addRoutes: () => { throw new TypeError('no'); } });
    ok(refused.calls.skipWaiting === 1 && refused.stores.get('debaser-asleep-v1').has('/asleep'), '1b ...and a browser that refuses installs it all the same');
  }
  // 2. Installing while offline still installs (the pings must not depend on it); the page is fetched later.
  {
    let up = false;
    const w = worker((request) => (up ? upFor(() => site())(request) : offline()));
    await w.run('install');
    ok(w.calls.skipWaiting === 1 && !w.stores.get('debaser-asleep-v1').has('/asleep'), '2 offline at install: installed anyway, no page kept yet');
    up = true;
    await w.page('/m/forum');
    ok(w.stores.get('debaser-asleep-v1').has('/asleep'), '2 ...and the next page that loads fetches it');
  }
  // 3. Activating drops an older asleep store, keeps the current one, turns on preload, claims the pages.
  {
    const w = worker(upFor(() => site()));
    await w.run('install');
    w.stores.set('debaser-asleep-v0', new Map());
    w.stores.set('someone-else', new Map());
    await w.run('activate');
    ok(!w.stores.has('debaser-asleep-v0') && w.stores.has('debaser-asleep-v1') && w.stores.has('someone-else'), '3 activate drops only an older asleep store');
    ok(w.calls.preloadOn === 1 && w.calls.claimed === 1, '3 ...turns on preload and claims the open pages');
  }

  let siteAnswer = () => site();
  const w = worker(upFor((request) => siteAnswer(request)));
  await w.run('install');
  const textOf = async (answer) => (answer ? answer.clone().text() : null);

  // 4. Site up: the page is the site's own, untouched, and the time is noted.
  {
    const before = Date.now();
    const answer = await w.page('/m/forum');
    ok(answer && answer.status === 200 && (await textOf(answer)) === 'a page', '4 site up: the site\'s own page');
    const last = await w.stores.get('debaser-asleep-v1').get('/asleep/last').clone().text();
    ok(Number(last) >= before && Number(last) <= Date.now(), '4 ...and "last answered" is noted');
  }
  // 5. No answer at all (SERVER off, or the phone offline): the asleep page.
  {
    siteAnswer = offline;
    const answer = await w.page('/m/forum?view=gallery');
    ok(answer && (await textOf(answer)).includes('DEBASER_OS IS ASLEEP'), '5 no answer: the asleep page');
  }
  // 6. The tunnel's "server down" answers: the asleep page, for each.
  for (const status of [502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530]) {
    siteAnswer = () => site(status, 'cloudflare error page');
    const answer = await w.page('/');
    assert.ok(answer && (await textOf(answer)).includes('DEBASER_OS IS ASLEEP'), `6 a ${status}: the asleep page`);
  }
  passed += 1;
  // 7. The site's own refusals and errors are its own: 404, 500, 401 pass through as sent.
  for (const status of [404, 500, 401, 302]) {
    siteAnswer = () => site(status, `site ${status}`);
    const answer = await w.page('/m/thread/gone');
    assert.ok(answer && answer.status === status && (await textOf(answer)) === `site ${status}`, `7 a ${status} passes through`);
  }
  passed += 1;
  // 8. Nothing but page loads: data, pictures, scripts, a form's POST, another site, the asleep page itself.
  {
    siteAnswer = offline;
    const fetchesBefore = w.calls.fetch;
    ok((await w.page('/api/version', { mode: 'cors' })) === null, '8 a data request is never answered by the worker');
    ok((await w.page('/_next/static/chunks/a.js', { mode: 'no-cors' })) === null, '8 nor a script or picture');
    ok((await w.page('/m/forum', { method: 'POST' })) === null, '8 nor a form sent');
    ok((await w.page('https://example.org/', {})) === null, '8 nor another site');
    ok((await w.page('/asleep')) === null && (await w.page('/asleep/last')) === null, '8 nor the asleep page itself (so its own load always asks the site)');
    ok(w.calls.fetch === fetchesBefore, '8 ...and none of them was even fetched by it');
  }
  // 9. The preloaded answer is used (no second ask of the site).
  {
    siteAnswer = () => site(200, 'fetched');
    const fetchesBefore = w.calls.fetch;
    const answer = await w.page('/m/music', { preload: site(200, 'preloaded') });
    ok((await textOf(answer)) === 'preloaded' && w.calls.fetch === fetchesBefore, '9 the preloaded answer is used, the site asked once');
  }
  // 10. No asleep page kept (never loaded one): the browser's own error, and the tunnel's answer as it is.
  {
    const bare = worker(() => offline());
    await bare.run('install');
    const answer = await bare.page('/m/forum');
    ok(answer && answer.type === 'error', '10 nothing kept and no answer: the browser\'s own error, as without the worker');
    const bare2 = worker(() => site(530, 'tunnel'));
    const answer2 = await bare2.page('/m/forum');
    ok(answer2 && answer2.status === 530, '10 nothing kept and a 530: the 530 as sent');
  }

  // 10b. A browser that keeps music offline (SPEC-listen-offline.md push 4): no answer shows its OFFLINE page; SERVER off
  // still shows the asleep page; the site up is the site's own page, always; without it, the asleep page as before.
  {
    let answers = () => site(200, 'the site');
    const music = worker(upFor((request) => answers(request)));
    await music.run('install');
    music.stores.set('debaser-offline-v1', new Map([['/offline', site(200, 'OFFLINE PAGE')]]));
    await music.run('activate');
    ok(music.stores.has('debaser-offline-v1'), '10b activate leaves the OFFLINE page kept');
    for (const address of ['/media', '/offline', '/']) ok((await (await music.page(address)).clone().text()) === 'the site', `10b site up: ${address} is the site's own, never the kept page`);
    answers = offline;
    ok((await (await music.page('/media')).clone().text()) === 'OFFLINE PAGE', '10b no answer: the OFFLINE page');
    answers = () => site(530, 'tunnel');
    ok((await (await music.page('/media')).clone().text()).includes('DEBASER_OS IS ASLEEP'), '10b SERVER off: still the asleep page');
    ok((await (await music.page('/offline')).clone().text()) === 'OFFLINE PAGE', '10b SERVER off, /offline asked for (the asleep page\'s key): the OFFLINE page');
    ok((await (await music.page('/offline/whose')).clone().text()).includes('DEBASER_OS IS ASLEEP'), '10b ...and no other address');
    ok(music.stores.get('debaser-offline-v1').size === 1, '10b ...and no page was ever added to it');
    music.stores.set('debaser-offline-v1', new Map());
    answers = () => site(530, 'tunnel');
    ok((await (await music.page('/offline')).clone().text()).includes('DEBASER_OS IS ASLEEP'), '10b SERVER off, /offline asked for with none kept: the asleep page');
    answers = offline;
    ok((await (await music.page('/media')).clone().text()).includes('DEBASER_OS IS ASLEEP'), '10b its store empty: the asleep page');
  }

  // 11. The page: self-contained (nothing to fetch), the words, the key, the retry, the theme boot.
  {
    const route = fs.readFileSync(path.join(ROOT, 'app', 'asleep', 'route.ts'), 'utf8');
    ok(route.includes("export const dynamic = 'force-static'"), '11 the asleep page is built once');
    ok(!/<link\b|<script[^>]*\bsrc=|url\(/.test(route), '11 it fetches no stylesheet, script, font or picture');
    ok(route.includes('DEBASER_OS IS ASLEEP') && route.includes('[ TRY AGAIN ]') && route.includes("fetch('/api/version'"), '11 its words, TRY AGAIN, and the quiet retry against /api/version');
    ok(route.includes("'THIS PHONE IS OFFLINE'") && route.includes("navigator.onLine===false") && route.includes("addEventListener('online'"), '11 the phone offline says so (not SERVER off) and asks the moment it is back (the drive proves it in a browser)');
    ok(route.includes('themeBootScript()') && route.includes('FALLBACK_THEME.tokens[token]'), '11 the reader\'s theme, else the visitor default');
    ok(route.includes("const STORE = 'debaser-asleep-v1'") && route.includes("const LAST = '/asleep/last'"), '11 it reads "last answered" where the worker writes it');
    ok((source.match(/addEventListener\('fetch'/g) || []).length === 1 && source.includes("keptPageFor('no-connection',") && source.includes("keptPageFor('server-down',"), '11 one fetch handler; one chooser with the no-connection and SERVER-down cases apart (SPEC-listen-offline pushes 4 and 5 have their branches there)');
    ok(source.includes("const STORE = 'debaser-asleep-v1'") && source.includes("const LAST = '/asleep/last'"), '11 ...the same names in the worker');
  }
  // 12. Who registers it: every phone page, never the Android app.
  {
    const lib = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'shell', 'asleep-worker.ts'), 'utf8');
    const shell = fs.readFileSync(path.join(ROOT, 'app', 'components', 'phone', 'PhoneShell.tsx'), 'utf8');
    ok(/debaserShell\?: unknown \}\)\.debaserShell !== undefined\) return false/.test(lib), '12 not inside the Android app (its bridge is there)');
    ok(lib.includes("register(ASLEEP_WORKER, { scope: '/' })") && lib.includes("ASLEEP_WORKER = '/sw.js'"), '12 the one site worker, for the whole site');
    ok(shell.includes('useEffect(registerAsleepWorker, [])'), '12 the phone shell registers it on every phone page');
  }

  console.log(`check-asleep-sw: ${passed} passed`);
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
