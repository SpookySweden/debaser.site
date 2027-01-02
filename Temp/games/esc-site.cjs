/**
 * GAMES IN A REAL EDGE WINDOW: the site on practice data, every click and key sent by Windows itself (keys.ps1), so that the browser's own
 * full screen, its ESC and its F11 are the real ones. The page is only read (one line to the browser's protocol; no driver). On GitHub's
 * Windows computers, never where somebody sits:
 *   node scripts/fleet.cjs GAMES-EDGE --os windows --single -- "node Temp/run-mock-drive.cjs Temp/games/esc-site.cjs --game cyclical" "... --game rounds"
 */
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { existsSync, mkdirSync, rmSync } = require('node:fs');

delete process.env.__COMPAT_LAYER;
const arg = (name, otherwise = null) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : otherwise);
const BASE = arg('--base'), GAME = arg('--game', 'cyclical'), WINDOW = arg('--window', 'tab');
if (BASE === null || process.env.FLEET !== '1') { console.error('esc-site: only at GitHub, through Temp/run-mock-drive.cjs: it types real keys'); process.exit(2); }
const OUT = path.join(__dirname, 'out', `site-${GAME}-${WINDOW}`);
const EDGE = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
const ESC = 27, TAB = 9, F11 = 122;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text, more = '') => { if (!right) bad += 1; console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}${right ? '' : `  (${JSON.stringify(more)})`}`); };

(async () => {
  mkdirSync(OUT, { recursive: true });
  // (The runner's screen is 1024 x 768, where the dock is tucked away.)
  try { execFileSync('powershell', ['-NoProfile', '-Command', 'Set-DisplayResolution -Width 1920 -Height 1080 -Force'], { stdio: 'ignore' }); } catch { console.log('(the screen keeps its size)'); }
  const hands = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'keys.ps1')], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
  const waiting = [];
  let rest = '';
  hands.stdout.on('data', (part) => { rest += part; for (let at; (at = rest.indexOf('\n')) !== -1; rest = rest.slice(at + 1)) waiting.shift()?.(rest.slice(0, at).trim()); });
  const heard = () => new Promise((done) => waiting.push(done));
  const hand = (line) => { const said = heard(); hands.stdin.write(`${line}\n`); return said; };
  await heard();
  const profile = path.join(os.tmpdir(), `games-edge-${process.pid}`);
  const edge = spawn(EDGE, [`--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', '--start-maximized', '--mute-audio', '--remote-debugging-port=9378', WINDOW === 'app' ? `--app=${BASE}/forum?games=1` : `${BASE}/forum?games=1`], { stdio: 'ignore' });
  let pictures = 0;
  const shot = (name) => hand(`shot ${path.join(OUT, `${String(++pictures).padStart(2, '0')}-${name}.png`)}`);
  try {
    let page;
    for (let n = 0; n < 60 && page === undefined; n += 1) { await sleep(500); page = (await fetch('http://127.0.0.1:9378/json/list').then((a) => a.json()).catch(() => [])).find((each) => each.type === 'page' && each.url.startsWith(BASE)); }
    const line = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((done, no) => { line.onopen = done; line.onerror = no; });
    const asks = new Map();
    line.onmessage = (event) => { const word = JSON.parse(event.data); if (word.result?.exceptionDetails) console.log('the page:', word.result.exceptionDetails.exception?.description ?? word.result.exceptionDetails.text); asks.get(word.id)?.(word.result?.result?.value); };
    const run = (text) => new Promise((done) => { const id = asks.size + 1; asks.set(id, done); line.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: text, awaitPromise: true, returnByValue: true } })); });
    const until = async (text, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(120)) if ((await run(text)) === true) return true; return false; };
    await until("document.querySelector('[data-dock][data-dock-settled]') !== null", 90_000);
    // (A first visitor gets the simple desktop and the tour, with no shelf: this one is signed in, on practice data, and has been here before.)
    await run(`(() => {
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'low', cell: 6 }));
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser-companion', JSON.stringify({ computer: false, phone: false }));
      const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []), user], sessionUserId: user.id }));
      window.__before = true;
      setTimeout(() => location.reload(), 50);
      return 1;
    })()`);
    await until("window.__before === undefined && document.querySelector('[data-dock][data-dock-settled]') !== null", 90_000);
    await sleep(2500);
    await run("document.head.append(Object.assign(document.createElement('style'), { textContent: 'nextjs-portal{display:none!important}' })); for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]', '[ SKIP ]']) [...document.querySelectorAll('button')].find((key) => key.textContent.includes(words) && key.getClientRects().length > 0)?.click(); 1");
    await sleep(1200);
    // (This browser began as a first visitor, and keeps the simple desktop: FULL DESKTOP, as anybody would press it.)
    await run("document.querySelector('[data-visitor-full]')?.click(); 1");
    await sleep(1500);
    await run("[...document.querySelectorAll('button')].find((key) => key.textContent.includes('[ SKIP ]') && key.getClientRects().length > 0)?.click(); 1");
    await sleep(900);
    /** The middle of something on the page, on the screen. (In full screen the page begins at the screen's corner.) */
    const press = async (key) => {
      const at = await run(`(() => { const el = ${key}; if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const b = el.getBoundingClientRect(); const bars = outerHeight - innerHeight, side = (outerWidth - innerWidth) / 2; const full = innerHeight === screen.height; return [Math.round((full ? 0 : screenX + side) + b.x + b.width / 2), Math.round((full ? 0 : screenY + bars - side) + b.y + b.height / 2)]; })()`);
      if (at === null || at === undefined) return say(false, `nothing to press: ${key}`);
      return hand(`click ${at[0]} ${at[1]}`);
    };
    const now = () => run("(() => { const r = document.documentElement, s = document.querySelector('[data-game-keys]'); return { game: r.getAttribute('data-game'), away: r.hasAttribute('data-game-away'), settings: s !== null && getComputedStyle(s).visibility !== 'hidden', full: document.fullscreenElement === r, really: innerHeight === screen.height, high: innerHeight }; })()");
    const tap = async (key, wait = 700) => { await hand(`tap ${key}`); await sleep(wait); return now(); };

    console.log(`${GAME} IN A REAL WINDOW (${WINDOW}): ${await run('navigator.userAgent')}, ${await run('innerWidth + " x " + innerHeight + " of " + screen.width + " x " + screen.height')}`);
    await press("[...document.querySelectorAll('[data-side-panel] button')].find((b) => b.textContent.includes('GAMES'))");
    say(await until(`document.querySelector('[data-play-key="${GAME}"]') !== null`, 20_000), 'GAMES, pressed, opens the list');
    if (bad > 0) { await shot('no-list'); throw new Error('the list did not open: the rest would say nothing'); }
    await sleep(700);
    await shot('list');
    await press(`document.querySelector('[data-play-key="${GAME}"]')`);
    await until("document.fullscreenElement !== null");
    await sleep(GAME === 'rounds' ? 6000 : 1800);
    let is = await now();
    say(is.game === GAME && is.away && is.full && is.really, 'PLAY: the game, and the screen is really full', is);
    await shot('entered');
    is = await tap(ESC);
    say(is.full && is.really && is.settings && is.game === GAME, 'ESC: the settings, and the screen stays full', is);
    await shot('settings');
    is = await tap(ESC);
    say(is.full && !is.settings && is.away, 'ESC again: back in the game, full', is);
    is = await tap(TAB);
    say(is.full && !is.away, 'TAB: the site over the game, full', is);
    await shot('site');
    is = await tap(ESC);
    say(is.full && is.settings && !is.away, 'ESC with the site up: the settings, still full', is);
    is = await tap(ESC);
    is = await tap(TAB);
    say(is.full && is.away && !is.settings, 'TAB: back in the game', is);
    is = await tap(F11, 1300);
    say(!is.full && !is.really && is.game === GAME && is.away && !is.settings, 'F11: a window again, the game stays, nothing opens', is);
    is = await tap(F11, 1500);
    say(is.full && is.really && is.game === GAME, 'F11 again: full', is);
    is = await tap(ESC);
    say(is.full && is.settings, 'ESC there: the settings, and the screen stays full', is);
    await tap(ESC);
    await hand(`down ${ESC}`);
    await sleep(3000);
    await hand(`up ${ESC}`);
    await sleep(800);
    is = await now();
    say(!is.full && is.game === GAME, 'ESC held for three seconds leaves the full screen; the game stays', is);
    await tap(F11, 1300);
    is = await now();
    if (!is.settings) is = await tap(ESC);
    await press("document.querySelector('[data-game-key=\"close\"]')");
    await until("!document.documentElement.hasAttribute('data-game')");
    await sleep(1200);
    is = await now();
    // (An app window goes full screen with its first press: it was full before the game, and stays so.)
    if (WINDOW === 'app') say(is.game === null && is.full, 'CLOSE GAME: full as it was before the game', is);
    else {
      say(is.game === null && !is.full && !is.really, 'CLOSE GAME: the window as it was', is);
      await press("document.querySelector('[data-site-fullscreen-key=\"enter\"]')");
    }
    await until('document.fullscreenElement !== null');
    await sleep(800);
    is = await tap(ESC, 1000);
    say(!is.full, 'with no game ESC leaves the full screen, as ever', is);
    await shot('last');

    // THE BROWSER'S OWN F11 before the game: full already, and F11 must still leave it.
    is = await tap(F11, 1500);
    say(is.really && !is.full, '(F11 with no game: the browser makes the screen full itself)', is);
    await press(`document.querySelector('[data-play-key="${GAME}"]')`);
    await until("document.documentElement.hasAttribute('data-game')");
    await sleep(GAME === 'rounds' ? 5000 : 1500);
    is = await now();
    say(is.really && is.game === GAME && !is.full, 'PLAY there: the game, full as it was, no second full screen laid over', is);
    is = await tap(ESC);
    say(is.really && is.settings, 'ESC there: the settings, still full', is);
    is = await tap(F11, 1500);
    say(!is.really && is.game === GAME, 'F11 there leaves it, and the game stays', is);
    is = await tap(F11, 1500);
    say(is.really && is.full, 'F11 again: full, by the site', is);
    await tap(F11, 1300);
    await press("document.querySelector('[data-game-key=\"close\"]')");
    say(await until("!document.documentElement.hasAttribute('data-game')"), 'CLOSE GAME');
  } catch (error) { bad += 1; console.log('BROKE OFF:', error.stack ?? error); await shot('broke'); }
  hands.stdin.write('quit\n');
  spawn('taskkill', ['/f', '/t', '/pid', String(edge.pid)], { stdio: 'ignore', windowsHide: true }).on('exit', () => setTimeout(() => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* held still */ } console.log(bad === 0 ? 'esc-site: all as it should be' : `esc-site: ${bad} wrong`); process.exit(bad === 0 ? 0 : 1); }, 1000));
})();
