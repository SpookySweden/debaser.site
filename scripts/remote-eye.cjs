/**
 * REMOTE with no browser window (R1201-16 part B; Luke, 2026-12-01 ~17:36Z, "Look and control at once"; SPEC-screens.md,
 * "The headless tool"). A session on SERVER looks at one of Luke's screens, or clicks, presses keys, types or scrolls on
 * it, with no window open anywhere.
 *
 *   node <lane>\heavy-step.cjs <GROUP> --light -- node scripts/remote-eye.cjs <what> <device> --session <GROUP> [...]
 *
 *   look   <device>                               one picture, saved as a PNG for the session to read
 *   move   <device> <x> <y>                       the pointer to that pixel of the picture
 *   click  <device> <x> <y> [--right|--middle] [--double]
 *   key    <device> <Code>[+<Code>...]           KeyboardEvent codes: ControlLeft+KeyC, Enter, ArrowDown, F5 ...
 *   type   <device> -                             the text from stdin ONLY (never the command line: the ledger keeps
 *                                                 it); letters, digits, space, US punctuation, \n as Enter
 *   scroll <device> <notches> [<x> <y>]          up positive, down negative
 *   devices: pc (the gaming PC's engine), server (SERVER's own engine). The laptop and phone have no engine yet.
 *   --out <file.png>   where the picture goes (otherwise I:\DEBASER\sessions\remote\looks\)
 *   --site <url>       the site on THIS machine (default http://localhost:3000; nothing but a loopback address)
 *
 * THE SESSION'S OWN LIMITS (Luke, 2026-12-01 ~18:40Z: the never-click list "its not enforced at all and doesnt need to be
 * adhered to"; the session's own limits stay, the tool does not police them): a session using this tool types no
 * password, sign-in or one-time code, approves no permission prompt in a Claude app, makes no purchase and moves no
 * money, and switches off no security setting.
 *
 * How it works: Node does the introduction (the list, the hello and the settings, asked of the site's own three routes
 * with the key: `headlessIsAsking` in app/lib/screens/host-server.ts, which counts only on SERVER itself). Headless
 * Chrome, with a fresh profile of its own every call, holds the picture and CONTROL's two channels. Every byte sent to
 * the PC is made by the site's own app/lib/screens/wire.ts (loaded as it is: Node strips its types), and what the PC
 * says back is read by it too.
 *
 * What holds it:
 *   - The key: SCREENS_HEADLESS_KEY from the process, else from this repo's .env.local. Never printed, logged or sent
 *     anywhere but the local site. Made by `node scripts/remote-key.cjs make` (Luke's word first).
 *   - Users at first: TOOLING and COORDINATOR (`--session`); any other lane by Luke's word (USERS below).
 *   - Off switches: I:\DEBASER\sessions\remote\off stops everything, off-<device> one device. Read before the call, before
 *     every action and every half second; control is let go at once and the call ends.
 *   - Never during a League match: the gaming PC is asked first (the lane's own read-only probe over ssh); a match, or
 *     no answer, and nothing starts. The engine also refuses control in a match.
 *   - One call at a time (eye.lock); the browser closes when the call ends, and after 2 minutes whatever happens.
 *   - Every action is a line in I:\DEBASER\sessions\remote\actions.jsonl: when, the session, the device, the action and
 *     the pictures before and after it; for `type` the number of letters, never the letters. The ledger line is
 *     heavy-step's own, with the group name.
 *   - No environment variable moves the real folder's off files, lock or log, or skips the match probe: a test home
 *     (REMOTE_EYE_HOME) only adds off files, a copy of the log and the pictures; REMOTE_EYE_FAKE_MATCH can only say
 *     'match' or 'unknown' where the probe said 'no'.
 *   - Home network only: the site on localhost, the engine at its home address; no STUN, no relay.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const wire = require(path.join(ROOT, 'app', 'lib', 'screens', 'wire.ts'));

const USERS = ['TOOLING', 'COORDINATOR'];
const DEVICES = { pc: '', server: '?engine=server' };
// The real folder: its off files, its lock and its log hold every call, whatever the environment says (coordinator,
// 2026-12-01 ~20:15Z: "no variable round the off switch, the match probe or the log"). REMOTE_EYE_HOME, a test home,
// only ADDS: its off files count too, the log is written there as well, and pictures go there. Nothing moves REAL.
const REAL = 'I:\\DEBASER\\sessions\\remote';
const HOME = process.env.REMOTE_EYE_HOME ? path.resolve(process.env.REMOTE_EYE_HOME) : REAL;
const HOMES = path.resolve(HOME).toLowerCase() === path.resolve(REAL).toLowerCase() ? [REAL] : [REAL, HOME];
const LANE = path.join(os.homedir(), 'AppData', 'Local', 'Claude-Data', 'claude_pzs8sxrjxfjjc', 'side-session-notes', 'local_4199eda8-86da-45a4-a7de-3c7b0c1c4383');
const HARD_LIMIT_MS = 2 * 60 * 1000;
const KEY_HEADER = 'x-debaser-remote-key';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');

/* --- the words ------------------------------------------------------------------------------------ */

function usage(why) {
  if (why) console.log(`remote-eye: ${why}`);
  console.log('usage: node scripts/remote-eye.cjs look|move|click|key|type|scroll <pc|server> [...] --session <GROUP> [--out x.png] (the header says all)');
  process.exit(2);
}

function parse(argv) {
  const flags = {};
  const plain = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--session' || a === '--out' || a === '--site') flags[a.slice(2)] = argv[(i += 1)];
    else if (a === '--right' || a === '--middle' || a === '--double') flags[a.slice(2)] = true;
    else plain.push(a);
  }
  const [what, device, ...rest] = plain;
  if (!['look', 'move', 'click', 'key', 'type', 'scroll'].includes(what)) usage(`no such action: ${what || '(none)'}`);
  if (!(device in DEVICES)) usage(`no such device: ${device || '(none)'} (pc or server; the laptop and phone have no engine yet)`);
  const session = String(flags.session || '').toUpperCase();
  if (!USERS.includes(session)) usage(`--session must be one of ${USERS.join(', ')} (any other lane by Luke's word)`);
  const number = (text, name) => {
    if (!/^-?\d{1,6}$/.test(String(text))) usage(`${name} must be a whole number`);
    return Number(text);
  };
  const action = { what, device, session };
  if (what === 'move' || what === 'click') Object.assign(action, { x: number(rest[0], 'x'), y: number(rest[1], 'y') });
  if (what === 'click') Object.assign(action, { button: flags.right ? 'right' : flags.middle ? 'middle' : 'left', double: Boolean(flags.double) });
  if (what === 'key') {
    if (!/^[A-Za-z0-9]+(\+[A-Za-z0-9]+)*$/.test(rest[0] || '')) usage('key takes codes joined by +, as ControlLeft+KeyC');
    action.codes = rest[0].split('+');
  }
  if (what === 'type') {
    // The text comes ONLY from stdin (coordinator, 2026-12-01 ~20:35Z): heavy-step's ledger keeps the command line, so
    // text there would be written down. Anything else is refused without repeating it.
    if (rest.length !== 1 || rest[0] !== '-') usage('type takes its text from stdin only: type <device> - (the command line is kept in the ledger; what was given is not repeated here)');
    let given = '';
    try { given = fs.readFileSync(0, 'utf8'); } catch { given = ''; }
    // Windows line ends anywhere in the text count as one Enter, like a plain \n (a lone \r is still refused).
    action.text = given.replace(/\r\n/g, '\n').replace(/\n$/, '').replace(/\\n/g, '\n');
    if (action.text.length === 0 || action.text.length > 500) usage('type takes 1 to 500 letters');
    action.strokes = strokesFor(action.text);
  }
  if (what === 'scroll') {
    action.notches = number(rest[0], 'notches');
    if (rest.length > 1) Object.assign(action, { x: number(rest[1], 'x'), y: number(rest[2], 'y') });
  }
  const site = new URL(flags.site || 'http://localhost:3000');
  if (site.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(site.hostname)) usage('--site must be the site on this machine (http://localhost:<port>)');
  return { action, out: flags.out ? path.resolve(flags.out) : null, site: site.origin };
}

/** US keyboard: each letter as the codes to hold and the code to press. Anything else is refused. */
const PLAIN = { ' ': 'Space', '\n': 'Enter', '\t': 'Tab', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash', '`': 'Backquote' };
const SHIFTED = { '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', $: 'Digit4', '%': 'Digit5', '^': 'Digit6', '&': 'Digit7', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0', _: 'Minus', '+': 'Equal', '{': 'BracketLeft', '}': 'BracketRight', '|': 'Backslash', ':': 'Semicolon', '"': 'Quote', '<': 'Comma', '>': 'Period', '?': 'Slash', '~': 'Backquote' };
function strokesFor(text) {
  return [...text].map((ch) => {
    if (/^[a-z]$/.test(ch)) return { shift: false, code: `Key${ch.toUpperCase()}` };
    if (/^[A-Z]$/.test(ch)) return { shift: true, code: `Key${ch}` };
    if (/^[0-9]$/.test(ch)) return { shift: false, code: `Digit${ch}` };
    if (ch in PLAIN) return { shift: false, code: PLAIN[ch] };
    if (ch in SHIFTED) return { shift: true, code: SHIFTED[ch] };
    return usage('type cannot send one of its letters (US keyboard letters only; the text is not repeated here)');
  });
}

/* --- what holds it -------------------------------------------------------------------------------- */

const offFiles = (device) => HOMES.flatMap((home) => [path.join(home, 'off'), path.join(home, `off-${device}`)]);
const switchedOff = (device) => offFiles(device).find((file) => fs.existsSync(file)) || null;

/** The key, from the process or this repo's .env.local; null when there is none. Never printed. */
function theKey() {
  const fromProcess = (process.env.SCREENS_HEADLESS_KEY || '').trim();
  if (fromProcess) return fromProcess;
  try {
    const line = fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('SCREENS_HEADLESS_KEY='));
    const value = line ? line.slice('SCREENS_HEADLESS_KEY='.length).trim() : '';
    return value || null;
  } catch {
    return null;
  }
}

/**
 * Is a League match on where this device is? 'no', 'match' or 'unknown'. The real probe always runs. REMOTE_EYE_FAKE_MATCH
 * (for a check) can only make the answer stricter ('match' or 'unknown'), never turn it into 'no'.
 */
function matchOn(device) {
  const real = probeMatch(device);
  const fake = process.env.REMOTE_EYE_FAKE_MATCH;
  return real === 'no' && (fake === 'match' || fake === 'unknown') ? fake : real;
}

function probeMatch(device) {
  if (device === 'server') {
    const r = spawnSync('tasklist', { encoding: 'utf8', windowsHide: true });
    return r.status !== 0 ? 'unknown' : /League of Legends\.exe/i.test(r.stdout) ? 'match' : 'no';
  }
  // The gaming PC: the lane's own read-only probe (remote-lane.cjs asks it the same way).
  let pc = null;
  try {
    pc = JSON.parse(fs.readFileSync(path.join(LANE, 'workers.json'), 'utf8')).find((w) => w && w.name === 'gaming-pc');
  } catch { /* no list */ }
  if (!pc || !/^[\w.-]{1,60}$/.test(pc.host || '') || !/^[A-Za-z]:\\[\w\\ .-]+$/.test(pc.home || '')) return 'unknown';
  const r = spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', pc.host, `node "${pc.home}\\run-job-many.cjs" probe verify`], { encoding: 'utf8', timeout: 20000, windowsHide: true });
  if (r.status !== 0) return 'unknown';
  try {
    return JSON.parse(String(r.stdout).trim().split(/\r?\n/).pop()).match ? 'match' : 'no';
  } catch {
    return 'unknown';
  }
}

const LOCK = () => path.join(REAL, 'eye.lock');
// A lock with no number in it yet may be another call that has just made it: it counts as held for this long.
const FRESH_LOCK_MS = 10000;
/** Take the lock at `file`: true when it is ours. A lock is taken over only when its holder is gone, never mid-write. */
function takeLockAt(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let tries = 0; tries < 3; tries += 1) {
    try {
      fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
      return true;
    } catch {
      let text;
      let made;
      try {
        text = fs.readFileSync(file, 'utf8').trim();
        made = fs.statSync(file).mtimeMs;
      } catch {
        continue; // gone between the two steps: try to make it again
      }
      const holder = /^\d+$/.test(text) ? Number(text) : 0;
      if (holder === 0) {
        if (Date.now() - made < FRESH_LOCK_MS) return false;
      } else {
        let alive = false;
        try { process.kill(holder, 0); alive = true; } catch (error) { alive = Boolean(error && error.code === 'EPERM'); }
        if (alive) return false;
      }
      fs.rmSync(file, { force: true });
    }
  }
  return false;
}
const takeLock = () => takeLockAt(LOCK());
const dropLock = () => {
  try { if (fs.readFileSync(LOCK(), 'utf8') === String(process.pid)) fs.rmSync(LOCK(), { force: true }); } catch { /* gone */ }
};

/** Every action into the real log; a test home gets a copy and is named on the real line. */
function logAction(entry) {
  const line = `${JSON.stringify({ at: new Date().toISOString(), ...entry, ...(HOME === REAL ? {} : { test_home: HOME }) })}\n`;
  for (const home of HOMES) {
    fs.mkdirSync(home, { recursive: true });
    fs.appendFileSync(path.join(home, 'actions.jsonl'), line);
  }
}

/** The line a finished action leaves in actions.jsonl. What was typed is never kept: its length only. */
function actionRecord(action, before, after) {
  const { what } = action;
  return { session: action.session, device: action.device, action: what, ...(action.x === undefined ? {} : { x: action.x, y: action.y }), ...(what === 'click' ? { button: action.button, double: action.double } : {}), ...(what === 'key' ? { codes: action.codes } : {}), ...(what === 'type' ? { typed_length: action.text.length } : {}), ...(what === 'scroll' ? { notches: action.notches } : {}), before, after };
}

/* --- the site ------------------------------------------------------------------------------------- */

async function askSite(site, route, key, init = {}) {
  const response = await fetch(`${site}${route}`, { ...init, headers: { ...(init.headers || {}), [KEY_HEADER]: key }, redirect: 'error', signal: AbortSignal.timeout(8000) });
  return response;
}

/* --- the page: the picture and CONTROL's channels ------------------------------------------------- */

const PAGE_OFFER = async () => {
  const connection = new RTCPeerConnection({ iceServers: [] });
  window.__eye = { connection, said: [], keysOpen: false };
  const video = connection.addTransceiver('video', { direction: 'recvonly' });
  connection.addTransceiver('audio', { direction: 'recvonly' });
  const keys = connection.createDataChannel('keys', { ordered: true });
  const pointer = connection.createDataChannel('pointer', { ordered: false, maxRetransmits: 0 });
  keys.binaryType = 'arraybuffer';
  keys.onmessage = (event) => { if (event.data instanceof ArrayBuffer) window.__eye.said.push(Array.from(new Uint8Array(event.data))); };
  keys.onopen = () => { window.__eye.keysOpen = true; };
  Object.assign(window.__eye, { keys, pointer });
  try {
    const all = RTCRtpReceiver.getCapabilities('video')?.codecs ?? [];
    const h264 = all.filter((c) => c.mimeType.toLowerCase() === 'video/h264');
    if (h264.length > 0) video.setCodecPreferences([...h264, ...all.filter((c) => c.mimeType.toLowerCase() !== 'video/h264')]);
  } catch { /* H.264 just not first */ }
  const element = document.createElement('video');
  element.muted = true;
  element.autoplay = true;
  element.playsInline = true;
  document.body.appendChild(element);
  connection.ontrack = (event) => { if (event.track.kind === 'video') { element.srcObject = new MediaStream([event.track]); element.play().catch(() => {}); } };
  window.__eye.video = element;
  await connection.setLocalDescription(await connection.createOffer());
  await new Promise((resolve) => {
    if (connection.iceGatheringState === 'complete') return resolve();
    const done = () => { if (connection.iceGatheringState === 'complete') resolve(); };
    connection.addEventListener('icegatheringstatechange', done);
    setTimeout(resolve, 1500);
  });
  return connection.localDescription.sdp;
};

const PAGE_FRAME = async () => {
  const video = window.__eye.video;
  const began = Date.now();
  while ((video.videoWidth === 0 || video.readyState < 2) && Date.now() - began < 15000) await new Promise((r) => setTimeout(r, 100));
  if (video.videoWidth === 0) return { error: `no picture arrived (connection ${window.__eye.connection.connectionState})` };
  await new Promise((resolve) => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(() => resolve()) : setTimeout(resolve, 100)));
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  return { width: canvas.width, height: canvas.height, png: canvas.toDataURL('image/png').split(',')[1] };
};

/* --- the call ------------------------------------------------------------------------------------- */

async function main() {
  const { action, out, site } = parse(process.argv.slice(2));
  const { device, session } = action;
  const off = switchedOff(device);
  if (off) { console.log(`remote-eye: OFF: ${off} is there; nothing done`); process.exit(4); }
  const key = theKey();
  if (!key) { console.log('remote-eye: NO KEY: SCREENS_HEADLESS_KEY is not set (node scripts/remote-key.cjs make, on Luke\'s word)'); process.exit(2); }
  const match = matchOn(device);
  if (match !== 'no') { console.log(`remote-eye: NOT NOW: ${match === 'match' ? 'a League match is on' : 'cannot tell whether a League match is on'}; nothing done`); process.exit(3); }
  if (!takeLock()) { console.log('remote-eye: NOT NOW: another call is using the tool (eye.lock)'); process.exit(3); }

  let browser = null;
  let holding = false;
  let page = null;
  const send = async (channel, bytes) => page.evaluate(([name, values]) => {
    const c = window.__eye[name];
    if (!c || c.readyState !== 'open') return false;
    c.send(new Uint8Array(values));
    return true;
  }, [channel, Array.from(bytes)]);
  const letGo = async () => {
    if (!holding || page === null) return;
    holding = false;
    await send('keys', wire.allUpMessage()).catch(() => false);
    await send('keys', wire.releaseMessage()).catch(() => false);
    await sleep(300);
  };
  // Once only: the watcher, the 2-minute limit and the call itself can all reach here, and a second run while the first
  // is still letting go would send the release twice and race the browser's closing.
  let finishing = null;
  const finish = (code) => {
    if (finishing) return finishing;
    finishing = (async () => {
      clearInterval(watcher);
      clearTimeout(watchdog);
      await letGo().catch(() => undefined);
      if (browser) await browser.close().catch(() => undefined);
      dropLock();
      process.exit(code);
    })();
    return finishing;
  };
  const watchdog = setTimeout(() => { console.log('remote-eye: TIME: 2 minutes passed; let go and closed'); finish(124); }, HARD_LIMIT_MS);
  const watcher = setInterval(() => {
    const now = switchedOff(device);
    if (now) {
      console.log(`remote-eye: OFF: ${now} appeared; control let go, the call ended`);
      logAction({ session, device, action: action.what, stopped: `off file ${path.basename(now)}` });
      finish(4);
    }
  }, 500);
  watchdog.unref();

  try {
    const host = await askSite(site, `/api/screens/host${DEVICES[device]}`, key);
    const said = host.ok ? await host.json() : { available: false };
    if (said.available !== true) { console.log(`remote-eye: NOT AVAILABLE: the site says ${device}'s screen is not there for this key (the site's hash unset, the key wrong, or the engine silent)`); return finish(5); }

    const { chromium } = require('playwright-core');
    const { findChrome } = require('./browser.cjs');
    // A fresh profile every call (Playwright makes one and removes it), headless, never Luke's own Chrome.
    browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns', '--no-first-run'] });
    page = await browser.newPage();
    const offer = await page.evaluate(PAGE_OFFER);
    const answer = await askSite(site, `/api/screens/offer${DEVICES[device]}`, key, { method: 'POST', headers: { 'Content-Type': 'application/sdp' }, body: offer });
    if (answer.status !== 201) { console.log(`remote-eye: NO HELLO: the site answered ${answer.status}: ${(await answer.text()).slice(0, 200)}`); return finish(5); }
    const viewer = answer.headers.get('debaser-viewer');
    await page.evaluate((sdp) => window.__eye.connection.setRemoteDescription({ type: 'answer', sdp }), await answer.text());

    const grab = async (label) => {
      const frame = await page.evaluate(PAGE_FRAME);
      if (frame.error) throw new Error(frame.error);
      const file = out && label === 'look' ? out : path.join(HOME, 'looks', `${stamp()}-${device}-${label}.png`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(frame.png, 'base64'));
      return { file, width: frame.width, height: frame.height };
    };
    const before = await grab(action.what === 'look' ? 'look' : 'before');
    if (action.what === 'look') {
      console.log(`remote-eye: LOOK ${device}: ${before.file} (${before.width}x${before.height}, viewer ${viewer ?? '?'})`);
      logAction({ session, device, action: 'look', picture: before.file });
      return finish(0);
    }

    // CONTROL: ask for it, and act only once the PC says it is ours.
    const begin = Date.now();
    // Both channels: a move goes on 'pointer', which can open a moment after 'keys'.
    while (!(await page.evaluate(() => window.__eye.keysOpen && window.__eye.pointer.readyState === 'open')) && Date.now() - begin < 5000) await sleep(50);
    await send('keys', wire.takeMessage());
    let verdict = null;
    while (verdict === null && Date.now() - begin < 6000) {
      const heard = await page.evaluate(() => window.__eye.said.splice(0));
      for (const bytes of heard) {
        const m = wire.pcMessage(new Uint8Array(bytes));
        if (m && m.kind === 'control') verdict = m.said;
      }
      if (verdict === null) await sleep(50);
    }
    if (!verdict || verdict.kind !== 'yours') {
      const why = verdict ? verdict.why || verdict.kind : 'the PC did not answer';
      console.log(`remote-eye: NO CONTROL: ${why}`);
      logAction({ session, device, action: action.what, refused: why, before: before.file });
      return finish(6);
    }
    holding = true;
    const alive = setInterval(() => { send('keys', wire.stillHereMessage()).catch(() => false); }, 1000);
    const place = (x, y) => wire.placeOnPicture({ left: 0, top: 0, width: before.width, height: before.height }, x + 0.5, y + 0.5);
    const step = async (channel, bytes) => {
      const now = switchedOff(device);
      if (now) throw Object.assign(new Error(`${now} appeared`), { off: true });
      if (!(await send(channel, bytes))) throw new Error('the channel to the PC closed');
      await sleep(15);
    };
    const { what } = action;
    if (what === 'move') await step('pointer', wire.pointerAtMessage(place(action.x, action.y)));
    if (what === 'click') {
      const button = wire.BUTTONS[{ left: 0, middle: 1, right: 2 }[action.button]];
      for (let n = 0; n < (action.double ? 2 : 1); n += 1) {
        await step('keys', wire.buttonMessage(button, true, place(action.x, action.y)));
        await step('keys', wire.buttonMessage(button, false, place(action.x, action.y)));
      }
    }
    if (what === 'key') {
      for (const code of action.codes) await step('keys', wire.keyMessage(true, code));
      for (const code of [...action.codes].reverse()) await step('keys', wire.keyMessage(false, code));
    }
    if (what === 'type') {
      for (const { shift, code } of action.strokes) {
        if (shift) await step('keys', wire.keyMessage(true, 'ShiftLeft'));
        await step('keys', wire.keyMessage(true, code));
        await step('keys', wire.keyMessage(false, code));
        if (shift) await step('keys', wire.keyMessage(false, 'ShiftLeft'));
      }
    }
    if (what === 'scroll') await step('keys', wire.wheelMessage(0, action.notches * 120, action.x === undefined ? null : place(action.x, action.y)));
    await sleep(500);
    const after = await grab('after');
    clearInterval(alive);
    await letGo();
    logAction(actionRecord(action, before.file, after.file));
    console.log(`remote-eye: ${what.toUpperCase()} ${device} done; before ${before.file}, after ${after.file}`);
    clearInterval(watcher);
    return finish(0);
  } catch (error) {
    const words = String(error && error.message ? error.message : error).split(key).join('<key>').slice(0, 300);
    console.log(`remote-eye: ${error && error.off ? 'OFF' : 'FAILED'}: ${words}`);
    logAction({ session, device, action: action.what, failed: words });
    return finish(error && error.off ? 4 : 1);
  }
}

if (require.main === module) main();
// For Temp/check-remote-eye.cjs: what holds it, tested without a device, a site or a browser.
module.exports = { REAL, offFiles, switchedOff, matchOn, logAction, actionRecord, parse, strokesFor, takeLockAt, FRESH_LOCK_MS };
