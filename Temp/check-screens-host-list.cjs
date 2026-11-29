/*
 * REMOTE's list asks again when it is opened, and says when THE PC is not answering (Luke, 2026-11-29, to "Should the
 * REMOTE list ask again every time you press it, and show "THE PC :: NOT ANSWERING RIGHT NOW: TRY AGAIN" instead of
 * silently leaving the PC out?": "Yes, fix it (Recommended)").
 *   npx tsc app/lib/screens/host-client.ts app/lib/screens/host-server.ts --rootDir app --outDir Temp/screens-host-list-out --module commonjs --target es2022 --lib es2022,dom --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-screens-host-list.cjs
 *
 * The asking runs here against a pretend site (fetch stubbed), and the site's own "is it there?" against a pretend
 * engine that answers late or never; the list itself, with a pretend engine that answers, goes silent and answers
 * again, is driven in a browser: scripts/drive-remote-list.cjs. (Its own file, not check-screens.cjs, which BUGS-3
 * was changing at the time: the coordinator, 2026-11-29.)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'screens-host-list-out');
const ROOT = path.join(__dirname, '..');
let passed = 0;
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};
const ok = (value, what) => same(Boolean(value), true, what);

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

(async () => {
  stub(path.join(OUT, 'lib/auth/auth-repository.js'), { USING_MOCK_AUTH: true });
  stub(path.join(OUT, 'lib/supabase/client.js'), { getSupabaseBrowserClient: () => null });

  // The pretend site: THE PC's engine answers or not; every ask is counted.
  const asks = [];
  let pcAnswers = true;
  const settings = { width: 1920, height: 1080, fps: 60 };
  globalThis.fetch = async (address) => {
    asks.push(String(address));
    const server = String(address).includes('engine=server');
    const available = server ? false : pcAnswers;
    return new Response(JSON.stringify(available ? { available, settings } : { available: false }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const client = require(path.join(OUT, 'lib/screens/host-client.js'));
  const hostAsks = () => asks.filter((a) => a.startsWith('/api/screens/host')).length;

  /* ------------------------------------------------------------------ what the list shows for THE PC */
  same(client.pcLineFor(true, true, false), 'listed', 'THE PC answering: listed');
  same(client.pcLineFor(true, false, false), 'listed', '(whoever the page thinks is asking: the site said yes, so it is the owner)');
  same(client.pcLineFor(false, true, false), 'not answering', 'the owner, THE PC silent: the NOT ANSWERING line, not nothing');
  same(client.pcLineFor(false, true, true), 'asking', 'and while it is asked again, saying so');
  same(client.pcLineFor(false, false, false), 'none', 'a stranger (or a page that cannot tell): nothing, as before');
  same(client.pcLineFor(false, false, true), 'none', 'not even while asking');
  same(client.PC_LINE_WORDS['not answering'], 'THE PC :: NOT ANSWERING RIGHT NOW: TRY AGAIN', "Luke's words, as he chose them");

  /* ------------------------------------------------------------------ asking: a room opening, and a press */
  const first = client.askScreenHost();
  ok(first instanceof Promise, 'an ask can be waited for');
  await first;
  same(hostAsks(), 2, 'a room opening asks for both machines');
  same(client.screenHostNow('pc').available, true, 'THE PC answered: there');

  pcAnswers = false;
  await client.askScreenHost();
  same(hostAsks(), 2, 'another room opening within ten seconds asks nothing (held, as before)');
  same(client.screenHostNow('pc').available, true, 'so the page still has the last answer');

  await client.askScreenHost(true);
  same(hostAsks(), 4, 'opening REMOTE\'s list asks again at once, ten seconds or not');
  same(client.screenHostNow('pc').available, false, 'and THE PC gone silent is known when the ask ends (the promise waits for the answers)');

  pcAnswers = true;
  await client.askScreenHost(true);
  same(hostAsks(), 6, 'TRY AGAIN asks again at once');
  same(client.screenHostNow('pc').available, true, 'and THE PC answering again is back in the list');
  ok(asks.slice(-2).some((a) => a === '/api/screens/host') && asks.slice(-2).some((a) => a === '/api/screens/host?engine=server'), 'both machines each time, THE PC with nothing added');

  /* ------------------------------------------------------------------ REMOTE's list uses it */
  const toggle = fs.readFileSync(path.join(ROOT, 'app/components/ScreenToggle.tsx'), 'utf8');
  ok(/useEffect\(\(\) => void askScreenHost\(\), \[\]\);/.test(toggle), 'the room opening still asks (without handing React the promise)');
  ok(/if \(!choosing\) askAgain\(\);/.test(toggle), 'REMOTE pressed open asks again');
  ok(/if \(takeRemoteAsk\(roomId\)\) \{\s*setChoosing\(true\);\s*setAsking\(true\);\s*void askScreenHost\(true\)/.test(toggle), 'and so does REMOTE pressed on the shelf');
  ok(/pcLineFor\(host\.available, devices\.on \|\| rdp\.available \|\| serverEngine\.available, asking\)/.test(toggle), 'the owner is known from his other answers');
  ok(/data-remote-pc-line=/.test(toggle) && /onClick=\{askAgain\}/.test(toggle), 'the NOT ANSWERING line is a key that asks again');
  ok(/&& pcLine === 'none'\) return null;/.test(toggle), 'REMOTE stays on the shelf while it has that line to show');

  /* ------------------------------------------------------------------ the site's "is it there?" waits five seconds */
  const server = require(path.join(OUT, 'lib/screens/host-server.js'));
  same([server.ENGINE_TIMEOUT_MS, server.HOST_TIMEOUT_MS], [2000, 5000], '"is it there?" waits five seconds; everything else still two');
  const MOCK_OPEN = { NODE_ENV: 'development', NEXT_PUBLIC_AUTH_BACKEND: 'mock', SCREENS_DEV_OPEN: '1' };
  /** A pretend engine that answers after `ms` (never, for null), and gives up when the site stops waiting. */
  const engineAfter = (ms) => async (input, init = {}) =>
    new Promise((resolve, reject) => {
      const timer = ms === null ? null : setTimeout(() => resolve(new Response(JSON.stringify({ lines: 1080 }), { status: 200 })), ms);
      init.signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new Error('the site stopped waiting'));
      });
    });
  const deps = (engine) => ({ env: MOCK_OPEN, accountOf: async () => null, fetch: engine, now: () => Date.now() });
  const isThere = async (engine, query = '') => {
    const began = Date.now();
    const body = JSON.parse(await (await server.hostAnswer(new Request(`https://debaser.site/api/screens/host${query}`), deps(engine))).text());
    return { available: body.available, ms: Date.now() - began };
  };
  const late = await isThere(engineAfter(3000));
  same(late.available, true, 'an engine answering in three seconds (a busy server) is there: it used to be left out after two');
  const lateServer = await isThere(engineAfter(3000), '?engine=server');
  same(lateServer.available, false, '(THE SERVER\'s engine unset here: not there, without waiting)');
  ok(lateServer.ms < 500, 'nothing was asked for it');
  const silent = await isThere(engineAfter(null));
  same(silent.available, false, 'an engine that never answers: not there');
  ok(silent.ms >= 4900 && silent.ms < 6500, `after five seconds (${silent.ms} ms), not forever`);
  let helloAsked = 0;
  const silentEngine = engineAfter(null);
  const hello = Date.now();
  const offered = await server.offerAnswer(new Request('https://debaser.site/api/screens/offer', { method: 'POST', headers: { 'Content-Type': 'application/sdp' }, body: 'v=0\r\n' }), deps((input, init) => { helloAsked += 1; return silentEngine(input, init); }));
  const helloMs = Date.now() - hello;
  same(helloAsked, 1, 'a hello is passed to the engine');
  ok(offered.status >= 500 && helloMs >= 1900 && helloMs < 3500, `and to a silent one still gives up after two seconds (${helloMs} ms, ${offered.status})`);

  console.log(`check-screens-host-list: ${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
