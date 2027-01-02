/**
 * Whether Edge asks the reader's leave before a PUBLIC address may have ESC (on 127.0.0.1 it does not ask). On example.com, which is
 * nobody's: full screen and the lock are asked there as a press would (one line to the browser's own protocol, which changes nothing else of
 * the window: a driver such as Playwright keeps the page inside it), the screen is photographed, and ESC is sent by Windows itself.
 *   node Temp/games/esc-https.cjs            (GitHub's Windows computers: node scripts/fleet.cjs ... --os windows)
 */
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { existsSync, mkdirSync, rmSync } = require('node:fs');
delete process.env.__COMPAT_LAYER;
const OUT = path.join(__dirname, 'out', 'https');
const EDGE = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  mkdirSync(OUT, { recursive: true });
  const hands = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'keys.ps1')], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
  const waiting = [];
  let rest = '';
  hands.stdout.on('data', (part) => { rest += part; for (let at; (at = rest.indexOf('\n')) !== -1; rest = rest.slice(at + 1)) waiting.shift()?.(rest.slice(0, at).trim()); });
  const heard = () => new Promise((done) => waiting.push(done));
  const hand = (line) => { const said = heard(); hands.stdin.write(`${line}\n`); return said; };
  await heard();
  const profile = path.join(os.tmpdir(), `esc-https-${process.pid}`);
  const edge = spawn(EDGE, [`--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--start-maximized', '--remote-debugging-port=9377', 'https://example.com/'], { stdio: 'ignore' });
  let code = 0;
  try {
    let page;
    for (let n = 0; n < 40 && page === undefined; n += 1) { await sleep(500); page = (await fetch('http://127.0.0.1:9377/json/list').then((a) => a.json()).catch(() => [])).find((each) => each.type === 'page' && each.url.startsWith('https://example.com')); }
    const line = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((done, no) => { line.onopen = done; line.onerror = no; });
    const asks = new Map();
    line.onmessage = (event) => { const word = JSON.parse(event.data); if (word.result?.exceptionDetails) console.log('the page:', JSON.stringify(word.result.exceptionDetails.exception?.description ?? word.result.exceptionDetails.text)); asks.get(word.id)?.(word.result?.result?.value); };
    const run = (text, press = false) => new Promise((done) => { const id = asks.size + 1; asks.set(id, done); line.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: text, awaitPromise: true, returnByValue: true, userGesture: press } })); });
    for (let n = 0; n < 40 && (await run("location.href.startsWith('https://example.com') && document.readyState === 'complete'")) !== true; n += 1) await sleep(300);
    await sleep(1000);
    const leave = () => run("navigator.permissions.query({ name: 'keyboard-lock' }).then((p) => p.state, String)");
    console.log(await run('navigator.userAgent'));
    console.log('before:', await leave());
    await run("window.got = []; window.lock = 'nothing yet'; addEventListener('keydown', (e) => got.push(e.key)); document.documentElement.requestFullscreen().then(() => { window.lock = 'asked'; return navigator.keyboard.lock(['Escape']); }).then(() => { window.lock = 'given'; }, (e) => { window.lock = String(e); }); 1", true);
    await sleep(2500);
    const state = async (when) => console.log(when, JSON.stringify(await run('({ lock, got, full: document.fullscreenElement !== null, high: innerHeight, screen: screen.height })')), 'leave:', await leave());
    await state('after asking:');
    await hand(`shot ${path.join(OUT, '1-asked.png')}`);
    console.log('on the screen:', (await hand('names Allow')).slice(0, 300), '/', (await hand('names keyboard')).slice(0, 300));
    await hand('tap 27');
    await sleep(700);
    await state('after ESC:');
    await hand(`shot ${path.join(OUT, '2-after-esc.png')}`);
    if (await run("lock !== 'given'")) {
      console.log('ALLOW:', await hand('press Allow'));
      await sleep(900);
      await state('after ALLOW:');
      await hand('tap 27');
      await sleep(700);
      await state('after ESC:');
      await hand(`shot ${path.join(OUT, '3-allowed.png')}`);
    }
  } catch (error) { console.log('BROKE OFF:', error.stack ?? error); await hand(`shot ${path.join(OUT, 'broke.png')}`); code = 1; }
  hands.stdin.write('quit\n');
  spawn('taskkill', ['/f', '/t', '/pid', String(edge.pid)], { stdio: 'ignore', windowsHide: true }).on('exit', () => setTimeout(() => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* held still */ } process.exit(code); }, 1000));
})();
