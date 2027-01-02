/**
 * WHO GETS ESC AND F11 IN FULL SCREEN: a real Edge window, a page that only writes down what reaches it, and presses sent by
 * Windows itself (keys.ps1). Nothing is attached to the browser: no driver, no debugging port, a fresh profile.
 *
 *   node Temp/games/esc-proof.cjs tab        an ordinary window with tabs
 *   node Temp/games/esc-proof.cjs app        a window of its own, as an installed site has (--app=)
 *   node Temp/games/esc-proof.cjs installed  the same, truly installed (Edge's own installing, asked through its pipe; then left alone)
 *   node Temp/games/esc-proof.cjs firefox    a browser without the lock
 *   node Temp/games/esc-proof.cjs https      whether a public address is asked for leave first (example.com; here the browser's protocol does the clicking)
 *   --out <folder>   pictures and the list (Temp/games/out)     --if-idle <seconds>   nobody has touched the machine for so long, or nothing runs
 *
 * A press is judged by what the PAGE says of itself, a quarter of a second after it.
 */
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');

delete process.env.__COMPAT_LAYER; // (Git Bash's; an Edge started with it starts itself again under another number.)
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
const MODE = argv[0] ?? 'tab';
const OUT = path.resolve(opt('--out', path.join(__dirname, 'out', MODE)));
const EDGE = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
const ESC = 27, F11 = 122, TAB = 9;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const SCRIPT = `
const frame = window !== top, where = frame ? 'frame' : 'top';
const say = (what, more = {}) => fetch('/said', { method: 'POST', body: JSON.stringify({ at: Math.round(performance.timeOrigin + performance.now()), where, what, ...more }) });
for (const kind of ['keydown', 'keyup']) addEventListener(kind, (event) => {
  say(kind, { key: event.key, repeat: event.repeat });
  if (kind === 'keydown' && event.key === 'Tab') event.preventDefault();
  if (kind === 'keydown' && event.key === 'F11' && !frame && window.takesF11) { event.preventDefault(); if (!document.fullscreenElement) act('fs+lock'); }
}, true);
document.addEventListener('pointerlockchange', () => say('pointerlock', { on: document.pointerLockElement !== null }));
async function lock() {
  say('asks the lock');
  try { await navigator.keyboard.lock(['Escape']); say('lock given'); } catch (error) { say('lock refused', { why: String(error) }); }
}
async function act(name) {
  say('does', { name });
  const full = () => document.documentElement.requestFullscreen().catch((error) => say('full refused', { why: String(error) }));
  if (name === 'fs') await full();
  if (name === 'fs+lock') { await full(); await lock(); }
  if (name === 'lock+fs') { const asked = lock(); await full(); await asked; }
  if (name === 'unlock') navigator.keyboard.unlock();
  if (name === 'box') await document.querySelector('p').requestFullscreen();
  if (name === 'box, no lock') { navigator.keyboard.unlock(); await document.querySelector('p').requestFullscreen(); window.again = true; }
}
if (!frame) {
  const now = async () => {
    let permission = 'cannot ask';
    try { permission = (await navigator.permissions.query({ name: 'keyboard-lock' })).state; } catch (error) { permission = String(error).slice(0, 80); }
    return { full: document.fullscreenElement !== null, of: document.fullscreenElement?.tagName, wide: innerWidth, high: innerHeight, screenHigh: screen.height, media: ['fullscreen', 'standalone', 'browser'].find((mode) => matchMedia('(display-mode: ' + mode + ')').matches), focus: document.activeElement?.tagName, hasFocus: document.hasFocus(), permission, agent: navigator.userAgent };
  };
  document.addEventListener('fullscreenchange', () => { say('fullscreen', { on: document.fullscreenElement !== null, of: document.fullscreenElement?.tagName }); if (window.again && document.fullscreenElement === document.documentElement) { window.again = false; lock(); } });
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && document.fullscreenElement?.tagName === 'P') document.exitFullscreen(); });
  document.querySelector('main').addEventListener('click', async () => { const order = await (await fetch('/order')).json(); window.takesF11 = order.takesF11; if (order.act) act(order.act); });
  new EventSource('/asks').onmessage = async (event) => { const ask = JSON.parse(event.data); if ('takesF11' in ask) window.takesF11 = ask.takesF11; fetch('/now', { method: 'POST', body: JSON.stringify(await now()) }); };
  say('page is up');
} else document.addEventListener('click', () => { say('clicked'); if (window.wantsPointer) document.body.requestPointerLock(); });
`;
const page = (inner) => `<!doctype html><meta charset="utf-8"><title>WHO GETS ESC</title><style>html,body{margin:0;height:100%;background:#123;color:#fff;font:20px monospace}main{position:fixed;inset:0 0 40% 0;padding:20px}iframe{position:fixed;left:0;bottom:0;width:100%;height:40%;border:0}</style>${inner}<script>${SCRIPT}</script>`;

(async () => {
  if (!EDGE) { console.log('NOT RUN: no Edge here'); process.exit(2); }
  mkdirSync(OUT, { recursive: true });
  const said = [];
  let order = {}, stream = null, answer = null, up = null;
  const isUp = new Promise((done) => (up = done));
  const server = http.createServer((ask, back) => {
    let body = '';
    ask.on('data', (part) => (body += part));
    ask.on('end', () => {
      if (ask.url === '/said') { const line = JSON.parse(body); said.push(line); if (line.what === 'page is up') up(); return back.end(); }
      if (ask.url === '/now') { answer?.(JSON.parse(body)); return back.end(); }
      if (ask.url === '/app.webmanifest') { back.writeHead(200, { 'Content-Type': 'application/manifest+json' }); return back.end(JSON.stringify({ id: '/', name: 'WHO GETS ESC', start_url: '/', scope: '/', display: 'standalone', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }] })); }
      if (ask.url === '/icon.png') { back.writeHead(200, { 'Content-Type': 'image/png' }); return back.end(readFileSync(path.join(__dirname, '../../public/app-icon-512.png'))); }
      if (ask.url === '/order') return back.end(JSON.stringify(order));
      if (ask.url === '/asks') { back.writeHead(200, { 'Content-Type': 'text/event-stream' }); back.write(':\n\n'); stream = back; return undefined; }
      back.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return back.end(ask.url.startsWith('/frame') ? page('frame') : page('<link rel="manifest" href="/app.webmanifest"><main>PRESS HERE<p>A PICTURE</p></main><iframe src="/frame"></iframe>'));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const address = `http://127.0.0.1:${server.address().port}/`;

  const hands = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'keys.ps1')], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
  const waiting = [];
  let rest = '';
  hands.stdout.on('data', (part) => { rest += part; for (let at; (at = rest.indexOf('\n')) !== -1; rest = rest.slice(at + 1)) waiting.shift()?.(rest.slice(0, at).trim()); });
  const heard = () => new Promise((done) => waiting.push(done));
  const hand = (line) => { const said = heard(); hands.stdin.write(`${line}\n`); return said; };
  await heard();
  const need = Number(opt('--if-idle', 0)) * 1000, idle = Number(await hand('idle'));
  if (need > 0 && idle < need) { console.log(`NOT RUN: somebody used this machine ${Math.round(idle / 1000)} s ago`); hands.kill(); process.exit(3); }

  const profile = path.join(os.tmpdir(), `who-gets-esc-${process.pid}`);
  const SIMPLE = ['--no-first-run', '--no-default-browser-check', '--disable-sync', '--start-maximized'];
  let edge;
  if (MODE === 'firefox') {
    mkdirSync(profile, { recursive: true });
    writeFileSync(path.join(profile, 'user.js'), ['browser.aboutwelcome.enabled', 'browser.shell.checkDefaultBrowser', 'datareporting.policy.dataSubmissionEnabled', 'termsofuse.bypassNotification'].map((name, i) => `user_pref("${name}", ${i === 3});`).join('\n'));
    edge = spawn('C:\\Program Files\\Mozilla Firefox\\firefox.exe', ['-no-remote', '-profile', profile, '-new-window', address], { stdio: 'ignore' });
  } else if (MODE === 'installed') {
    edge = spawn(EDGE, [`--user-data-dir=${profile}`, ...SIMPLE, '--remote-debugging-pipe', '--enable-devtools-pwa-handler', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
    let heard = '', n = 0;
    const asks = new Map();
    edge.stdio[4].on('data', (part) => { heard += part; for (let at; (at = heard.indexOf('\0')) !== -1; heard = heard.slice(at + 1)) { const word = JSON.parse(heard.slice(0, at)); asks.get(word.id)?.(word); } });
    const ask = (method, params = {}) => new Promise((done) => { asks.set(++n, done); edge.stdio[3].write(`${JSON.stringify({ id: n, method, params })}\0`); setTimeout(() => done({ error: 'no answer' }), 20_000); });
    console.log('installs:', JSON.stringify(await ask('PWA.install', { manifestId: address, installUrlOrBundleUrl: address })));
    console.log('a window of its own:', JSON.stringify(await ask('PWA.changeAppUserSettings', { manifestId: address, displayMode: 'standalone' })));
    console.log('opens:', JSON.stringify(await ask('PWA.launch', { manifestId: address })));
  } else edge = spawn(EDGE, [`--user-data-dir=${profile}`, ...SIMPLE, MODE === 'app' ? `--app=${address}` : address], { stdio: 'ignore' });
  const rows = [];
  const now = (more = {}) => new Promise((done) => { answer = done; stream?.write(`data: ${JSON.stringify(more)}\n\n`); setTimeout(() => done({ full: null }), 1500); });
  let pictures = 0;
  const shot = (name) => hand(`shot ${path.join(OUT, `${String(++pictures).padStart(2, '0')}-${name}.png`)}`);
  /** One thing done by hand, and what the page knows of it a moment later. */
  const row = async (name, does, wait = 350) => {
    const from = said.length, before = await now();
    await does();
    await sleep(wait);
    const after = await now(), events = said.slice(from);
    const keys = events.filter((e) => e.what === 'keydown').map((e) => `${e.key}${e.repeat ? '+' : ''} at ${e.where}`);
    const line = { name, full: `${before.full} -> ${after.full}`, screen: `${after.media} ${after.wide}x${after.high}`, keys: [...new Set(keys)].join(', ') || 'none', rest: events.filter((e) => !e.what.startsWith('key')).map((e) => [e.what, e.name, e.on, e.why].filter((x) => x !== undefined).join(' ')).join(' | '), permission: after.permission, before, after, events };
    rows.push(line);
    console.log(`${name}\n    page full screen ${line.full} (${line.screen}); keys the page got: ${line.keys}; ${line.rest}; permission ${line.permission}`);
    return line;
  };
  let code = 0;
  try {
    if (!(await Promise.race([isUp.then(() => true), sleep(25_000).then(() => false)]))) throw new Error('the page did not come up');
    await sleep(1200);
    if (MODE === 'installed' && (await now()).media !== 'standalone') throw new Error('it opened in a tab: nothing is proved about an installed one');
    console.log('front:', await hand('front'));
    await shot('first');
    const size = await now();
    console.log(size.agent, 'screen high', size.screenHigh, 'permission', size.permission);
    const box = (await hand('front')).split('|')[1].split(',').map(Number);
    const middle = Math.round((Math.max(box[0], 0) + box[2]) / 2), high = Math.round(Math.max(box[1], 0) + (box[3] - box[1]) * 0.45), low = Math.round(box[3] - (box[3] - box[1]) * 0.15);
    const click = (act, more = {}) => { order = { act, takesF11: false, ...more }; return hand(`click ${middle} ${high}`); };
    const tap = (key) => hand(`tap ${key}`);

    if (MODE === 'installed' || MODE === 'firefox' || MODE === 'boxes') {
      await row('1 full screen, no lock', () => click('fs'), 1500);
      await row('2 ESC, no lock', () => tap(ESC), 1000);
      if (MODE === 'firefox') {
        await shot('after-esc');
        await row('3 full screen again', () => click('fs'), 1500);
        await row('4 F11', () => tap(F11), 1500);
        if ((await now()).full === false && (await now()).media === 'fullscreen') await row('4b F11 again', () => tap(F11), 1500);
        await now({ takesF11: true });
        await row('5 F11 in the window, the page takes it', () => tap(F11), 1500);
      } else {
        await row('3 full screen, then the lock', () => click('fs+lock'), 1800);
        await shot('lock');
        await row('4 ESC with the lock', () => tap(ESC));
        await row('5 a picture full screen over it', () => click('box'), 900);
        await row('6 ESC: the page itself closes the picture', () => tap(ESC), 900);
        await row('7 ESC again: the lock still holds', () => tap(ESC));
        await row('8 the lock given up for a picture', () => click('box, no lock'), 900);
        await row('9 ESC: the browser closes the picture, the page asks the lock again, unpressed', () => tap(ESC), 1200);
        await row('10 ESC', () => tap(ESC), 700);
        if ((await now()).full) await row('11 F11', () => tap(F11), 1200);
        await now({ takesF11: true });
        await row('12 F11 in the window, the page takes it', () => tap(F11), 1500);
        await row('13 ESC', () => tap(ESC), 500);
      }
      await shot('last');
      throw null;
    }

    await row('1 full screen, no lock', () => click('fs'), 1200);
    await shot('no-lock');
    await row('2 ESC, no lock', () => tap(ESC), 900);
    await row('3 full screen, then the lock', () => click('fs+lock'), 2200);
    await shot('lock-asked');
    console.log('    on the screen:', (await hand('names keyboard')).slice(0, 400), '/', (await hand('names Allow')).slice(0, 300));
    if (!said.some((e) => e.what === 'lock given')) {
      console.log('    the lock waits; ALLOW:', await hand('press Allow'));
      await sleep(900);
      await shot('after-allow');
    }
    await row('4 ESC with the lock', () => tap(ESC));
    await row('5 ESC twice more', async () => { await tap(ESC); await sleep(200); await tap(ESC); });
    await shot('locked-after-esc');
    await row('6 TAB with the lock', () => tap(TAB));
    await row('7 the frame has the keyboard, ESC', async () => { await hand(`click ${middle} ${low}`); await sleep(200); await tap(ESC); });
    await row('8 F11 with the lock, the frame has the keyboard', () => tap(F11), 1000);
    await row('9 full screen and lock again', () => click('fs+lock'), 1200);
    await row('10 ESC held for one second', async () => { await hand(`down ${ESC}`); await sleep(1000); await hand(`up ${ESC}`); }, 600);
    const from = said.length;
    if ((await now()).full) await row('11 ESC held for three seconds', async () => { await hand(`down ${ESC}`); await sleep(3000); await hand(`up ${ESC}`); }, 600);
    const press = said.slice(from).find((e) => e.what === 'keydown'), left = said.slice(from).find((e) => e.what === 'fullscreen' && !e.on);
    if (press && left) console.log(`    left ${left.at - press.at} ms after ESC went down`);
    await row('12 full screen WITHOUT asking the lock again', () => click('fs'), 1000);
    await row('13 ESC: does the old lock still hold?', () => tap(ESC), 800);
    if ((await now()).full) await row('13b F11 out', () => tap(F11), 900);
    await now({ takesF11: true });
    await row('14 F11 in the window, the page takes it', () => tap(F11), 1500);
    await shot('f11-taken');
    await row('15 ESC after that', () => tap(ESC), 600);
    await row('16 F11 after that', () => tap(F11), 1000);
    if ((await now()).media === 'fullscreen') { await hand(`down ${ESC}`); await sleep(2500); await hand(`up ${ESC}`); await sleep(600); }
    await now({ takesF11: false });
    await row('17 F11 in the window, the page leaves it to the browser', () => tap(F11), 1500);
    await shot('f11-browser');
    await row('18 ESC in the browser\'s own full screen', () => tap(ESC), 600);
    await row('19 a click asks the page\'s own full screen and lock on top of it', () => click('fs+lock'), 1200);
    await row('20 ESC there', () => tap(ESC), 500);
    await row('21 F11 there', () => tap(F11), 1100);
    await row('22 F11 once more', () => tap(F11), 1100);
    await shot('last');
    console.log('front at the end:', await hand('front'));
  } catch (error) { if (error !== null) { console.log('BROKE OFF:', error.stack ?? error); await shot('broke').catch(() => {}); code = 1; } }
  writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify({ mode: MODE, rows, said }, null, 1));
  hands.stdin.write('quit\n');
  // (Only the browser started here, by its own profile.)
  spawn('taskkill', ['/f', '/t', '/pid', String(edge.pid)], { stdio: 'ignore', windowsHide: true }).on('exit', () => setTimeout(() => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* a file still held: the system's own folder for passing things */ } process.exit(code); }, 1200));
})();
