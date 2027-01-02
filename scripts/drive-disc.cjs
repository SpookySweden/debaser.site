/*
 * THE DISC (docs/disc.md), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-disc.cjs --part <deck|places|sideb|ways|feel|sizes> [--theme dark|default]
 * Each part is its own run, so that they can go side by side. Pictures: Temp/shots/disc/.
 *
 *   deck    the whole record: every place turned to and looked at, by swipes of a real touch
 *   places  every place of side A opened, every part turned to, looked at; no page errors, no sideways scroll
 *   sideb   the record turned over; every place of side B opened
 *   ways    the ways in and out: pull up, pull back, tap, the phone's back, a shared address, links inside, music playing on
 *   feel    the disc under the finger, frame by frame, with the processor slowed four times
 *   film    one walk through it, as a film (the finger is drawn for the film only)
 *   scratch words and record (?alive=1): a swipe on the words is another record, a hand on the record scratches, a flick skips; `--asleep` to see it fail
 *   scratchvideo a YouTube video scratched in its own sound: a stand-in for its player and for the relay
 *   scratchfrom  every kind of source, the switch, no music, and nothing at all for everybody else
 *   scratchfilm  the same as a film with its sound; `feel --alive` is `feel` with a song on and the scratch awake
 *   sizes   360, 390, 412, 430 wide and held sideways; keys 44 px; reduced motion; keyboard
 */
const { chromium } = require('playwright-core');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-disc: local servers only');
  process.exit(2);
}
const PART = opt('--part', 'deck');
const THEME = opt('--theme', 'dark');
const ALIVE = args.includes('--alive') || PART.startsWith('scratch');
/** To see the scratch's own checks fail: the same hand, and the page opened as everybody else opens it. */
const ASLEEP = args.includes('--asleep');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'disc');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const SIDE_A = ['media', 'room', 'music', 'forum', 'messages', 'alerts', 'search', 'profile'];
const SIDE_B = ['comic', 'lore', 'docs', 'files', 'discover', 'projects', 'arcade', 'books'];

const results = [];
const ok = (name, pass, detail = '') => {
  results.push(pass);
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  -- ${detail}`}`);
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(ask, ms = 20000) {
  const from = Date.now();
  for (;;) {
    const said = await ask().catch(() => null);
    if (said || Date.now() - from > ms) return said;
    await sleep(60);
  }
}

// -------------------------------------------------------------------------------------------------- what is on the site
const now = new Date().toISOString();
const person = (id, name) => ({ id, email: `${id}@example.test`, displayName: name, createdAt: now, salt: 'drive', secretHash: 'drive' });
const ME = 'drive-c';
const SEED = {
  'debaser.auth.mock.v1': { users: [person('drive-b', 'DRIVE B'), person(ME, 'DRIVE C')], sessionUserId: ME, bannedIds: [] },
  'debaser.tour.v2': 'skipped',
  'debaser.disc.turned.v1': '1',
  'debaser.lost-account.never.v1': '1',
  'debaser.site.theme.v3': THEME,
  'debaser.forum.ugc.v2': {
    version: 2,
    pins: [],
    threads: ['What the lighthouse keeper saw on the night the trams stopped', 'A HARBOUR AT NIGHT', ...Array.from({ length: 10 }, (_, i) => `PHONE POST ${i + 3}`)].map((title, i) => ({ id: `disc-post-${i + 1}`, title, body: `The words of post ${i + 1}, long enough to be read as a post and not as a label.`, author: { id: 'drive-b', displayName: 'DRIVE B' }, createdAt: new Date(Date.now() - (i + 1) * 3600000).toISOString(), anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments: [], origin: 'user' })),
  },
  'debaser.comms.mock.v2': {
    version: 2,
    threads: [{ id: `dm:drive-b|${ME}`, kind: 'dm', participants: ['drive-b', ME], name: '', ownerId: null, readAt: {}, createdAt: now, updatedAt: now, messages: [1, 2].map((n) => ({ id: `m-${n}`, threadId: `dm:drive-b|${ME}`, authorId: 'drive-b', authorName: 'DRIVE B', body: n === 2 ? 'Are you coming to the room tonight? We start the film at nine.' : 'Hello!', createdAt: new Date(Date.now() - (3 - n) * 60000).toISOString() })) }],
  },
  'debaser.notifications.mock.v1': {
    version: 1,
    items: [1, 2].map((n) => ({ userId: ME, actorId: 'drive-b', actorName: 'DRIVE B', gameId: null, inviteId: null, recommendationId: null, href: null, roomId: null, readAt: null, id: `n-${n}`, kind: 'reply', threadId: `disc-post-${n}`, threadTitle: 'A HARBOUR AT NIGHT', body: 'I walked there yesterday, you can still see the rails.', createdAt: new Date(Date.now() - n * 60000).toISOString() })),
  },
  'debaser.profile.mock.v1': {
    version: 1,
    profiles: Object.fromEntries([['drive-b', 'DRIVE B'], [ME, 'DRIVE C'], ['debaser-site', 'DEBASER']].map(([userId, displayName]) => [userId, { userId, displayName, bio: 'A line about me.', tags: [], comments: [], updatedAt: now, privacySeen: true }])),
  },
};
function wav(seconds) {
  const data = 8000 * seconds * 2;
  const out = Buffer.alloc(44 + data);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + data, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(8000, 24);
  out.writeUInt32LE(16000, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(data, 40);
  return out;
}
const WAV = wav(120);
/** Songs one can hear, made here: `sampleAt(seconds)` is -1 to 1. */
function sung(seconds, rate, sampleAt) {
  const out = Buffer.alloc(44 + seconds * rate * 2);
  wav(0).copy(out, 0);
  out.writeUInt32LE(out.length - 8, 4);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt32LE(out.length - 44, 40);
  for (let i = 0; i < seconds * rate; i += 1) out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sampleAt(i / rate))) * 30000), 44 + i * 2);
  return out;
}
const tone = (t) => 0.35 * Math.sin(2 * Math.PI * 220 * t) + 0.2 * Math.sin(2 * Math.PI * 331 * t);
const bit = (i) => (((i * 1103515245 + 12345) >>> 8) & 0xffff) / 32768 - 1;
/** Ninety-six beats a minute: drum, snare, hats, a bass and three notes over it. */
function beat(t) {
  const beats = t * 1.6;
  const b = beats % 1;
  const s = b / 1.6;
  const bar = Math.floor(beats) % 4;
  const half = ((beats * 2) % 1) / 3.2;
  const bass = [55, 55, 65.4, 49][Math.floor(beats / 4) % 4];
  const note = [440, 523.3, 659.3, 523.3, 784, 659.3, 523.3, 392][Math.floor(beats * 2) % 8];
  const kick = bar % 2 === 0 ? Math.sin(2 * Math.PI * (48 * s + 9 * (1 - Math.exp(-s * 28)))) * Math.exp(-s * 9) : 0;
  const snare = bar % 2 === 1 ? (bit(Math.floor(t * 22050)) * 0.7 + Math.sin(2 * Math.PI * 190 * s) * 0.4) * Math.exp(-s * 16) : 0;
  const hat = bit(Math.floor(t * 22050) + 77) * Math.exp(-half * 70) * 0.22;
  const low = Math.sign(Math.sin(2 * Math.PI * bass * t)) * 0.13 + Math.sin(2 * Math.PI * bass * t) * 0.2;
  const high = (Math.sin(2 * Math.PI * note * t) + 0.4 * Math.sin(4 * Math.PI * note * t)) * Math.exp(-half * 7) * 0.2;
  return (kick * 0.75 + snare * 0.5 + hat + low + high) * 0.85;
}
const FILES = { 'song-4.wav': () => sung(90, 16000, tone), 'song-5.wav': () => sung(90, 22050, beat), 'song-6.wav': () => sung(520, 8000, tone), 'song-7.wav': () => sung(90, 16000, tone), 'song-8.wav': () => sung(60, 22050, (t) => beat(t * 0.8)), 'song-9.wav': () => sung(60, 22050, (t) => beat(t * 1.25)) };
const fileOf = (name) => {
  if (typeof FILES[name] === 'function') FILES[name] = FILES[name]();
  return FILES[name] ?? WAV;
};
const SONGS = [1, 2, 3].map((n) => ({
  id: `drive-song-${n}`, kind: 'audio', bucket: 'media', path: `drive/song-${n}.wav`, src: `/drive-audio/song-${n}.wav`, sha256: `drive-sha-${n}`, bytes: WAV.length, mime: 'audio/wav', length: '2:00',
  title: `DRIVE SONG ${n}`, credit: 'THE DRIVE', tags: [], folderPath: null, source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: `2026-12-01T00:0${n}:00.000Z`,
}));

if (ALIVE) for (const [n, title, length] of [[4, 'A TONE', '1:30'], [5, 'NINETY SIX BEATS', '1:30'], [6, 'A LONG TONE', '8:40'], [7, 'A SONG NOBODY MAY READ', '1:30']]) SONGS.push({ ...SONGS[0], id: `drive-song-${n}`, path: `drive/song-${n}.wav`, src: n === 7 ? 'http://refusing.localhost:9/drive-audio/song-7.wav' : `/drive-audio/song-${n}.wav`, sha256: `drive-sha-${n}`, length, title, createdAt: `2026-12-02T00:0${n}:00.000Z` });
// (Made before anybody waits for them: a song that is late is a hole in the film.)
if (ALIVE) for (const song of SONGS) fileOf(song.src.split('/').pop());
if (PART === 'scratchfilm') for (const name of ['song-8.wav', 'song-9.wav']) fileOf(name);
if (PART === 'scratchfilm') SONGS.splice(0, SONGS.length, ...[[8, 'SEVENTY SEVEN BEATS'], [5, 'NINETY SIX BEATS'], [9, 'A HUNDRED AND TWENTY BEATS']].map(([n, title], i) => ({ ...SONGS[0], id: `drive-song-${n}`, path: `drive/song-${n}.wav`, src: `/drive-audio/song-${n}.wav`, sha256: `drive-sha-${n}`, length: '1:00', title, createdAt: `2026-12-03T00:0${i}:00.000Z` })));

// -------------------------------------------------------------------------------------------------- one phone
const errors = [];
async function phone(browser, { width = 390, height = 844, signedIn = true, still = false, dpr = 2 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, userAgent: PHONE_UA, isMobile: true, hasTouch: true, reducedMotion: still ? 'reduce' : 'no-preference', extraHTTPHeaders: { 'sec-ch-ua-mobile': '?1' } });
  await context.addInitScript(
    ([seed, songs, me]) => {
      if (window.location.protocol !== 'http:' || window.localStorage.getItem('debaser.tour.v2') !== null) return;
      for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      window.localStorage.setItem('debaser.media.items.v1', JSON.stringify(songs));
      if (!me) window.localStorage.removeItem('debaser.auth.mock.v1');
    },
    [SEED, SONGS, signedIn],
  );
  await context.addInitScript(() => {
    window.__sounds = [];
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function (...given) {
      if (!window.__sounds.includes(this)) window.__sounds.push(this);
      return play.apply(this, given);
    };
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  });
  await context.route('**/drive-audio/**', (route) => {
    const address = new URL(route.request().url());
    // (Playwright lets every page read what it answers with: a host that lets nobody read has to turn the asking away itself.)
    if (address.hostname.startsWith('refusing') && (route.request().resourceType() === 'fetch' || route.request().headers().origin !== undefined)) return route.abort();
    const body = fileOf(address.pathname.split('/').pop());
    const from = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    if (from === null || !ALIVE) return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body });
    const start = Number(from[1]);
    const end = from[2] === '' ? body.length - 1 : Number(from[2]);
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${body.length}` }, body: body.subarray(start, end + 1) });
  });
  if (ALIVE) await context.addInitScript(listenIn);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => {
    const line = String(error.stack ?? error.message).split('\n').slice(0, 2).join(' ');
    errors.push(line);
    console.log(`PAGE ERROR  ${line}`);
  });
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  /** A finger from one place to another, `ms` long, lifted on the way (a flick) or after a rest. */
  const swipe = async (from, to, ms = 120, rest = 0) => {
    await touch('touchStart', ...from);
    const steps = Math.max(3, Math.round(ms / 16));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      await touch('touchMove', from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
      await sleep(ms / steps);
    }
    if (rest > 0) await sleep(rest);
    await touch('touchEnd');
  };
  const say = {
    near: () => page.getAttribute('[data-disc]', 'data-near'),
    title: () => page.evaluate(() => document.querySelector('.disc-name[aria-current]')?.textContent ?? ''),
    part: () => page.evaluate(() => document.querySelector('.disc-part[aria-current]')?.textContent ?? ''),
    address: () => page.evaluate(() => location.pathname + location.search),
    atRest: () => until(() => page.evaluate(() => { const at = [...document.querySelectorAll('.disc-name, .disc-dome')].map((n) => n.style.transform).join(); return new Promise((done) => setTimeout(() => done([...document.querySelectorAll('.disc-name, .disc-dome')].map((n) => n.style.transform).join() === at), 120)); }), 6000),
  };
  const go = async (asked) => {
    const address = PART === 'sizes' && ALIVE && asked === '/m/disc' ? `${asked}?alive=1` : asked;
    await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-disc][data-ready]', { timeout: 90000 });
    await sleep(500);
  };
  return { context, page, cdp, touch, swipe, say, go };
}
/**
 * In the page, before anything of it runs: everything that is heard, mixed as the phone mixes it (the song's own element with its loudness, and
 * whatever the page's engines send to the loudspeaker), for a check to measure and a film to have; and what is said to the needle and by it.
 */
function listenIn() {
  const heard = (window.__heard = { said: [], told: [], states: [], events: [], level: [], node: null });
  const { captureStream } = HTMLMediaElement.prototype;
  const copies = new WeakMap();
  // (A second copy of an element would silence the first.)
  HTMLMediaElement.prototype.captureStream = function () {
    if (!copies.has(this)) copies.set(this, captureStream.call(this));
    return copies.get(this);
  };
  const Plain = window.AudioWorkletNode;
  window.AudioWorkletNode = class extends Plain {
    constructor(context, name, options) {
      super(context, name, options);
      heard.node = this;
      const post = this.port.postMessage.bind(this.port);
      this.port.postMessage = (word, ...rest) => { if (word.do !== 'song') heard.told.push({ ...word, now: context.currentTime }); return post(word, ...rest); };
      this.port.addEventListener('message', (event) => heard.said.push(event.data));
    }
  };
  let bus = null;
  const { connect } = AudioNode.prototype;
  const busOf = (context) => {
    if (bus === null) {
      const mix = context.createGain();
      const meter = context.createScriptProcessor(512, 1, 1);
      meter.onaudioprocess = (event) => {
        const data = event.inputBuffer.getChannelData(0);
        let sum = 0;
        for (const x of data) sum += x * x;
        heard.level.push({ at: event.playbackTime, loud: Math.sqrt(sum / data.length) });
      };
      connect.call(mix, meter);
      connect.call(meter, context.destination);
      bus = { context, mix };
    }
    return bus;
  };
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && this instanceof Plain) connect.call(this, busOf(this.context).mix);
    return connect.call(this, to, ...rest);
  };
  window.__mixNode = (node) => connect.call(node, busOf(heard.node.context).mix);
  /** The song's element into the mix, as loud as it is at each moment. */
  window.__mixSong = (element) => {
    const { context, mix } = busOf(heard.node.context);
    const level = context.createGain();
    let source = null;
    let track = null;
    setInterval(() => {
      const now = element.captureStream().getAudioTracks().filter((each) => each.readyState === 'live').pop();
      if (now !== undefined && now !== track) {
        source?.disconnect();
        track = now;
        source = context.createMediaStreamSource(new MediaStream([now]));
        connect.call(source, level);
      }
      level.gain.value = element.muted || element.paused ? 0 : element.volume;
    }, 4);
    connect.call(level, mix);
    for (const name of ['pause', 'play', 'ended']) element.addEventListener(name, () => heard.events.push(name));
    return true;
  };
  window.__record = () => {
    const to = bus.context.createMediaStreamDestination();
    connect.call(bus.mix, to);
    const recorder = new MediaRecorder(to.stream, { audioBitsPerSecond: 160000 });
    const parts = [];
    let from = 0;
    recorder.ondataavailable = (event) => parts.push(event.data);
    recorder.onstart = () => { from = Date.now(); };
    recorder.start();
    window.__recorded = () => new Promise((done) => {
      recorder.onstop = async () => {
        const reader = new FileReader();
        reader.onload = () => done({ from, type: recorder.mimeType, data: String(reader.result).split(',')[1] });
        reader.readAsDataURL(new Blob(parts));
      };
      recorder.stop();
    });
  };
  document.addEventListener('DOMContentLoaded', () => new MutationObserver((all) => all.forEach((each) => {
    const { scratch, scratchFrom } = each.target.dataset;
    if (heard.states[heard.states.length - 1] !== `${scratch} ${scratchFrom}`) heard.states.push(`${scratch} ${scratchFrom}`);
  })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-scratch', 'data-scratch-from'] }));
}

/** A song of FILES put on, the whole record in front, and the needle given time to have it. */
async function songOn({ page, say, go }, title, wait = 4500) {
  await go(`/m/disc/music?tab=files${ASLEEP ? '' : '&alive=1'}`);
  await page.click(`button[aria-label="Play ${title}"]`);
  for (const other of ALIVE && !ASLEEP ? SONGS.filter((each) => each.title !== title).slice(0, 2) : []) await page.click(`button[aria-label="Queue ${other.title}"]`);
  await until(() => page.evaluate(() => window.__sounds.some((each) => !each.paused && each.currentTime > 0.3)));
  await until(() => page.evaluate(() => window.__heard.node !== null), ASLEEP ? 1500 : 8000);
  await page.evaluate(() => window.__heard.node !== null && window.__mixSong(window.__sounds.find((each) => !each.paused)));
  await page.locator('[data-disc-home]').evaluate((node) => node.click());
  await until(async () => (await say.near()) === 'deck');
  await say.atRest();
  await sleep(wait);
  await page.evaluate(() => { Object.assign(window.__heard, { states: [], told: [], said: [], level: [], events: [] }); });
}
const songNow = (page) => page.evaluate(() => { const a = window.__sounds.find((each) => !each.paused); return a === undefined ? null : { song: a.currentSrc.split('/').pop(), at: a.currentTime, now: performance.now() / 1000, muted: a.muted, rate: a.playbackRate, volume: a.volume }; });
/** The finger round a middle: `angleAt(0 to 1)` in degrees from straight up, `ms` long. Returns when it came down and lifted. */
async function round({ touch }, [x, y], radius, angleAt, ms) {
  const at = (share) => { const a = (angleAt(share) * Math.PI) / 180; return [x + radius * Math.sin(a), y - radius * Math.cos(a)]; };
  await touch('touchStart', ...at(0));
  const from = Date.now();
  for (let t = 0; t < ms; t = Date.now() - from) {
    await touch('touchMove', ...at(t / ms));
    await sleep(8);
  }
  await touch('touchMove', ...at(1));
  await touch('touchEnd');
}
/**
 * A flick as quick as a thumb's: 130 ms. Its touches carry their own times, as a phone's do: a busy computer hands them over late, and by its
 * clock the finger would slow down before it lifts. Says how long and how quick it was when the page had it.
 */
async function flickIt({ page, cdp }, [x, y], angleAt) {
  await page.evaluate(() => {
    if (window.__flick !== undefined) return;
    window.__flick = [];
    for (const name of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(name, (e) => { if (name === 'pointerdown') window.__flick = []; window.__flick.push({ at: e.timeStamp, x: e.clientX }); }, true);
  });
  const from = Date.now() / 1000;
  for (let ms = 0; ms <= 130; ms += 10) {
    const a = (angleAt(ms / 130) * Math.PI) / 180;
    await cdp.send('Input.dispatchTouchEvent', { type: ms === 0 ? 'touchStart' : 'touchMove', touchPoints: [{ x: x + 225 * Math.sin(a), y: y - 225 * Math.cos(a) }], timestamp: from + ms / 1000 });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: from + 0.138 });
  const had = await page.evaluate(() => window.__flick);
  const last = had[had.length - 1];
  const near = had.find((each) => last.at - each.at <= 60) ?? last;
  console.log('FLICK', Math.round(last.at - had[0].at), 'ms,', had.length, 'touches, at its end', Math.round(((last.x - near.x) / Math.max(1, last.at - near.at)) * 1000), 'px a second');
}
const middleOf = (page) => page.evaluate(() => { const read = getComputedStyle(document.querySelector('[data-disc]')); return [parseFloat(read.getPropertyValue('--disc-hub-x')), parseFloat(read.getPropertyValue('--disc-hub-y'))]; });
/** In the page: the stand-in player's sound, into the same mix, as its frame says it plays. */
function hearStandIn() {
  const video = (window.__video = { at: 0, now: 0, runs: false, muted: false, volume: 1, seeks: [], buffer: null });
  let source = null;
  let level = null;
  window.__videoAt = () => video.at + (video.runs ? (performance.now() - video.now) / 1000 : 0);
  const play = () => {
    const node = window.__heard.node;
    if (video.buffer === null || node === null) return;
    const { context } = node;
    if (level === null) {
      level = context.createGain();
      window.__mixNode(level);
    }
    level.gain.value = video.muted ? 0 : video.volume;
    source?.stop();
    source = null;
    if (!video.runs) return;
    source = context.createBufferSource();
    source.buffer = video.buffer;
    source.connect(level);
    source.start(0, window.__videoAt());
  };
  window.__videoSound = async (address) => {
    const bytes = await (await fetch(address)).arrayBuffer();
    video.buffer = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes);
    play();
  };
  addEventListener('message', (event) => {
    const said = event.data?.standIn;
    if (said === undefined) return;
    const moved = said.at !== video.at || said.runs !== video.runs;
    if (said.seek) video.seeks.push(said.at);
    Object.assign(video, said, { now: performance.now() });
    if (moved) play();
    else if (level !== null) level.gain.value = video.muted ? 0 : video.volume;
  });
}
/** YouTube's player as far as the site knows it: it says where it is four times a second and takes the orders its own script sends. */
const STAND_IN = (seconds, wait) => `<!doctype html><title>player</title><body style="margin:0;background:#123;color:#fff;font:700 28px sans-serif;display:grid;place-items:center;height:100vh"><p id="t">0:00</p><script>
let at = 0, from = performance.now(), runs = true, muted = false, volume = 80, timer = 0;
const now = () => Math.min(${seconds}, at + (runs ? (performance.now() - from) / 1000 : 0));
const say = () => { t.textContent = now().toFixed(1); parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: { currentTime: now(), duration: ${seconds}, playerState: runs ? 1 : 3, volume, muted } }), '*'); };
const tell = (seek) => parent.postMessage({ standIn: { at: now(), runs, muted, volume: volume / 100, seek } }, '*');
addEventListener('message', (event) => {
  let said; try { said = JSON.parse(event.data); } catch { return; }
  if (said.event === 'listening') { tell(false); say(); return; }
  if (said.func === 'setVolume') volume = said.args[0];
  if (said.func === 'mute' || said.func === 'unMute') muted = said.func === 'mute';
  if (said.func === 'seekTo') {
    at = said.args[0]; runs = false; from = performance.now(); tell(true); say();
    clearTimeout(timer);
    timer = setTimeout(() => { from = performance.now(); runs = true; tell(false); say(); }, ${wait});
    return;
  }
  tell(false); say();
});
setInterval(say, 250);
</script>`;
/** A dot under the finger, a line of words at the top, and the pictures of a film with its sound. */
async function filming({ page, cdp }, top = 0) {
  await page.evaluate((from) => {
    const dot = document.createElement('div');
    dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
    document.body.appendChild(dot);
    const put = (event) => { dot.style.opacity = '1'; dot.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; };
    addEventListener('pointerdown', put, true);
    addEventListener('pointermove', put, true);
    for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => setTimeout(() => { dot.style.opacity = '0'; }, 120), true);
    const line = document.createElement('div');
    line.style.cssText = `position:fixed;left:0;right:0;top:${from}px;padding:10px 8px;background:#000;color:#fff;font:700 22px/1.2 sans-serif;text-align:center;z-index:9998;pointer-events:none`;
    document.body.appendChild(line);
    window.__line = (words) => { line.textContent = words; };
  }, top);
  const line = (words) => page.evaluate((said) => window.__line(said), words);
  const frames = [];
  cdp.on('Page.screencastFrame', (shot) => {
    frames.push({ at: shot.metadata.timestamp, data: shot.data });
    cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
  });
  const start = async () => {
    await page.evaluate(() => window.__record());
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 585, maxHeight: 1266, everyNthFrame: 1 });
  };
  return { line, frames, start };
}
/** A video put on from MEDIA, and the whole record in front. `relay`: what the relay answers, 'sound' or 'refused'. */
async function videoOn(browser, relay, { file = 'song-4.wav', seconds = 90, wait = 520, dpr = 2 } = {}) {
  const one = await phone(browser, { dpr });
  const { context, page, say, go } = one;
  const asked = [];
  await context.addInitScript(hearStandIn);
  await context.route(/^https:\/\/www\.youtube-nocookie\.com\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: STAND_IN(seconds, wait) }));
  await context.route('**/api/audio/relay/**', (route) => {
    asked.push(route.request().headers().range ?? '');
    if (relay === 'refused') return route.fulfill({ status: 502, body: 'no sound' });
    const body = fileOf(file);
    const start = Number(/bytes=(\d+)-/.exec(route.request().headers().range ?? '')?.[1] ?? 0);
    const end = Math.min(body.length, start + 1048576) - 1;
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'content-range': `bytes ${start}-${end}/${body.length}` }, body: body.subarray(start, end + 1) });
  });
  await go('/m/disc/media?type=video&alive=1');
  const key = page.locator('li.phone-media-card button[data-play="frame"][aria-label*="real YouTube video"]').first();
  // (The page gives more as one reads down.)
  await until(async () => (await key.count()) > 0 || page.evaluate(() => { document.querySelector('li.phone-media-card:last-of-type')?.scrollIntoView(); return false; }), 40000);
  if ((await key.count()) === 0) console.log('CARDS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('li.phone-media-card button, .phone-chip')].map((each) => each.getAttribute('aria-label') ?? each.textContent))).slice(0, 1500));
  await key.click();
  ok('a YouTube video plays', (await until(() => page.evaluate(() => window.__video.runs && window.__heard.node !== null))) === true);
  await page.evaluate((name) => window.__videoSound(`/drive-audio/${name}`), file);
  const before = asked.length;
  await page.locator('[data-disc-home]').evaluate((node) => node.click());
  await until(async () => (await say.near()) === 'deck');
  await say.atRest();
  await sleep(4000);
  await page.evaluate(() => { Object.assign(window.__heard, { states: [], told: [], said: [], level: [], events: [] }); window.__video.seeks = []; });
  return { one, asked, before };
}
const settled = (page) => until(() => page.evaluate(() => document.querySelector('[data-disc]').dataset.scratch === 'off'), 5000);
const rub = (degrees, times) => (share) => degrees * Math.sin(share * Math.PI * 2 * times);

const sheet = [];
async function look(page, name) {
  const file = join(SHOTS, `${PART}-${THEME}-${name}.png`);
  await page.screenshot({ path: file });
  sheet.push({ name, file });
}
/** All the pictures of a run beside each other, to be looked at in one go. */
async function sheetOf(browser) {
  if (sheet.length === 0) return;
  for (let from = 0; from < sheet.length; from += 8) {
    const some = sheet.slice(from, from + 8);
    const page = await browser.newPage({ viewport: { width: 1640, height: 900 } });
    await page.setContent(`<body style="margin:0;background:#777;font:16px sans-serif;display:grid;grid-template-columns:repeat(${Math.min(8, some.length)},1fr);gap:6px;padding:6px">${some.map((each) => `<div>${each.name}<img style="width:100%;display:block" src="data:image/png;base64,${readFileSync(each.file).toString('base64')}"></div>`).join('')}</body>`);
    await page.screenshot({ path: join(SHOTS, `SHEET-${PART}-${THEME}-${from / 8 + 1}.png`), fullPage: true });
    await page.close();
  }
}
const sideways = (page) => page.evaluate(() => Math.max(document.scrollingElement.scrollWidth - window.innerWidth, ...[...document.querySelectorAll('.disc-page[data-up]')].map((each) => each.scrollWidth - each.clientWidth)));

/** The pictures of a screencast, at their own times and with their sound where there is one, as a film. */
async function filmOf(browser, frames, name, sound = null) {
  const seconds = frames[frames.length - 1].at - frames[0].at;
  console.log(`FILM ${frames.length} pictures in ${seconds.toFixed(1)} s`);
  // The browser itself makes the film: the pictures are drawn again at their own times and recorded.
  const maker = await browser.newPage();
  await maker.route('http://film.test/**', (route) => {
    const file = route.request().url().split('/').pop();
    if (file === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
    if (file === 'sound') return route.fulfill({ status: 200, contentType: sound.type, body: Buffer.from(sound.data, 'base64') });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from(frames[Number(file)].data, 'base64') });
  });
  await maker.goto('http://film.test/page');
  const made = await maker.evaluate(async ({ times, soundAt }) => {
    const canvas = document.querySelector('canvas');
    const picture = async (i) => createImageBitmap(await (await fetch(`/${i}`)).blob());
    const ahead = new Map();
    for (let i = 0; i < 40 && i < times.length; i += 1) ahead.set(i, picture(i));
    const firstOne = await ahead.get(0);
    canvas.width = firstOne.width - (firstOne.width % 2);
    canvas.height = firstOne.height - (firstOne.height % 2);
    const draw = canvas.getContext('2d');
    draw.drawImage(firstOne, 0, 0);
    const type = [...(soundAt === null ? [] : ['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,opus', 'video/webm;codecs=vp9,opus']), 'video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
    const film = canvas.captureStream(30);
      let begin = () => undefined;
      if (soundAt !== null) {
        const engine = new AudioContext();
        const source = engine.createBufferSource();
        source.buffer = await engine.decodeAudioData(await (await fetch('/sound')).arrayBuffer());
        const to = engine.createMediaStreamDestination();
        source.connect(to);
        film.addTrack(to.stream.getAudioTracks()[0]);
        // (The sound began `soundAt` seconds after the first picture; before it when negative.)
        begin = () => source.start(engine.currentTime + Math.max(0, soundAt), Math.max(0, -soundAt));
      }
      const recorder = new MediaRecorder(film, { mimeType: type, videoBitsPerSecond: 3000000, audioBitsPerSecond: 160000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => { recorder.onstop = done; });
    recorder.start(1000);
      begin();
    const from = performance.now();
    for (let i = 0; i < times.length; i += 1) {
      if (i + 40 < times.length) ahead.set(i + 40, picture(i + 40));
      const shot = await ahead.get(i);
      ahead.delete(i);
      const wait = times[i] * 1000 - (performance.now() - from);
      if (wait > 2) await new Promise((done) => setTimeout(done, wait));
      draw.drawImage(shot, 0, 0);
      shot.close();
    }
    await new Promise((done) => setTimeout(done, 400));
    recorder.stop();
    await over;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { type, data: btoa(text) };
  }, { times: frames.map((frame) => frame.at - frames[0].at), soundAt: sound === null ? null : sound.from / 1000 - frames[0].at });
  const film = join(SHOTS, `${name}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
  writeFileSync(film, Buffer.from(made.data, 'base64'));
  ok('a film of it', frames.length > 200 && made.data.length > 100000, `${film} ${Math.round(made.data.length * 0.75 / 1e6)} MB ${made.type}`);
}

// -------------------------------------------------------------------------------------------------- the parts
const PARTS = {
  async deck(browser) {
    const { page, swipe, say, go } = await phone(browser);
    await go('/m/disc');
    ok('the record stands whole at its own address', (await say.near()) === 'deck' && (await say.title()) === 'MEDIA', await say.title());
    await look(page, '0-media');
    for (let i = 1; i < SIDE_A.length; i += 1) {
      const before = await say.title();
      await swipe([250, 480], [110, 455], 200);
      await say.atRest();
      await sleep(350);
      const title = await say.title();
      ok(`a swipe along the rim turns ${before} on`, title !== before && (await say.near()) === 'deck', title);
      await look(page, `${i}-${title.toLowerCase()}`);
    }
  },

  async places(browser, places = SIDE_A, side = 'A') {
    const { page, say, go } = await phone(browser);
    for (const key of places) {
      await go('/m/disc');
      if (side === 'B') {
        await page.click('[data-disc-flip]');
        await until(async () => (await say.title()) !== 'MEDIA');
        await sleep(700);
      }
      const link = page.locator('.disc-name', { hasText: new RegExp(`^${key}$`, 'i') });
      await link.evaluate((node) => node.click());
      const open = await until(async () => (await say.near()) === 'open');
      await sleep(1800);
      await say.atRest();
      const parts = await page.locator('.disc-part').allTextContents();
      ok(`${key} opens`, open === true && (await say.title()).toLowerCase() === key, `${await say.address()} [${parts.join(' ')}]`);
      await look(page, key);
      if (side === 'B') continue;
      for (let i = 1; i < parts.length; i += 1) {
        await page.locator('.disc-part').nth(i).evaluate((node) => node.click());
        await until(async () => (await say.part()) === parts[i]);
        await say.atRest();
        await sleep(1300);
        ok(`${key} turns to ${parts[i]}`, (await say.part()) === parts[i], await say.address());
        await look(page, `${key}-${i}`);
      }
      const wide = await sideways(page);
      ok(`${key}: nothing scrolls sideways`, wide <= 1, `${wide}px`);
    }
  },

  sideb(browser) {
    return PARTS.places(browser, SIDE_B, 'B');
  },

  async ways(browser) {
    const { page, swipe, say, go } = await phone(browser);
    await go('/m/disc');
    // (MEDIA's own first view has no parts in its head: the list, which has, is what turns here.)
    await page.evaluate(() => window.sessionStorage.setItem('debaser.media.try', 'off'));
    await swipe([195, 440], [195, 150], 220);
    ok('a pull up at the top of the record opens it', (await until(async () => (await say.near()) === 'open')) === true && (await say.address()) === '/m/disc/media', await say.address());
    await sleep(900);
    await look(page, 'pulled-open');
    await swipe([120, 30], [120, 260], 220);
    ok("a pull down on the place's head brings the whole record back", (await until(async () => (await say.near()) === 'deck')) === true && (await say.address()) === '/m/disc', await say.address());
    await page.tap('[data-disc-hub]');
    await until(async () => (await say.near()) === 'open');
    await sleep(500);
    await page.locator('.disc-part').nth(1).tap();
    await until(async () => (await say.address()) !== '/m/disc/media');
    await say.atRest();
    ok('a word in the head turns to its part', /type=video/.test(await say.address()), await say.address());
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    ok('HOME brings the whole record', (await until(async () => (await say.near()) === 'deck', 4000)) === true, await say.address());
    await page.goForward();
    await until(async () => (await say.near()) === 'open');
    await say.atRest();
    await page.goBack();
    ok("the phone's back leads to the whole record", (await until(async () => (await say.near()) === 'deck')) === true && (await say.address()) === '/m/disc', await say.address());
    await page.goForward();
    ok('and forward opens the same page again', (await until(async () => (await say.near()) === 'open')) === true && /type=video/.test(await say.address()), await say.address());

    // Scrolling a page never turns or closes anything.
    await swipe([200, 600], [200, 200], 200);
    await sleep(700);
    ok('scrolling a page turns nothing', (await say.near()) === 'open' && /type=video/.test(await say.address()));

    // A song plays on through everything.
    await go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    const sounding = () => page.evaluate(() => (window.__sounds ?? []).some((each) => !each.paused));
    ok('a song of FILES plays', (await until(sounding)) === true);
    await page.evaluate(() => { window.__mark = 'kept'; });
    await page.locator('.disc-part').first().evaluate((node) => node.click());
    await page.waitForSelector('[data-now-playing="playing"]');
    await sleep(1500);
    await look(page, 'playing');
    const clock = () => page.textContent('[data-now-clock]');
    const before = await clock();
    const box = await page.locator('[data-disc-plate]').boundingBox();
    const mid = [box.x + box.width / 2, box.y + box.height / 2];
    for (let turn = 0; turn < 2; turn += 1) await swipe([mid[0] - 100, mid[1]], [mid[0], mid[1] - 100], 200, 120);
    await sleep(400);
    ok('turning the record by hand goes on in the song', Number(/(\d+):(\d+)/.exec(await clock())[2]) >= Number(/(\d+):(\d+)/.exec(before)[2]) + 5, `${before} then ${await clock()}`);
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    await until(async () => (await say.near()) === 'deck');
    await sleep(900);
    await look(page, 'deck-with-song');
    for (const key of ['forum', 'room']) {
      await page.locator('.disc-name', { hasText: new RegExp(`^${key}$`, 'i') }).evaluate((node) => node.click());
      await until(async () => (await say.near()) === 'open');
      await sleep(900);
      await page.goBack();
      await until(async () => (await say.near()) === 'deck');
    }
    ok('the song plays on through other places, with no page load', (await sounding()) && (await page.evaluate(() => window.__mark)) === 'kept');

    // A link inside a screen stays on the record.
    await go('/m/disc/forum');
    const name = page.locator('.fp-post .fp-name').first();
    await name.waitFor({ timeout: 20000 });
    await name.click();
    ok('the person who wrote a post opens on the record', (await until(async () => /^\/m\/disc\/profile\//.test(await say.address()))) === true, await say.address());
    await sleep(1200);
    await look(page, 'writer');
    await page.tap('[data-disc-back]');
    ok('BACK leads to the board again', (await until(async () => (await say.address()) === '/m/disc/forum')) === true, await say.address());
    await page.context().addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
    const other = await page.context().newPage();
    await other.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
    ok('the older layout (OLDER PHONE VIEW) is as it was', (await until(() => other.evaluate(() => document.querySelector('.phone-thumb-bar') !== null && document.querySelector('[data-disc]') === null))) === true);
    await look(other, 'm-unchanged');
  },

  async feel(browser) {
    const one = await phone(browser);
    const { page, cdp, touch, say, go } = one;
    if (ALIVE) await songOn(one, 'A TONE', 3500);
    else {
      await go('/m/disc');
      await sleep(2500);
    }
    await page.evaluate(() => document.querySelector('[data-disc]').focus());
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => {
      const names = [...document.querySelectorAll('.disc-name')];
      const turns = document.querySelector('.disc-root[data-alive] .disc-turning');
      const angleOf = (i) => Number(/rotate\((-?[\d.]+)rad/.exec((turns ?? names[i]).style.transform)?.[1] ?? 'NaN');
      const root = document.querySelector('[data-disc]');
      const read = getComputedStyle(root);
      window.__centre = [parseFloat(read.getPropertyValue('--disc-hub-x')), parseFloat(read.getPropertyValue('--disc-hub-y'))];
      window.__frames = [];
      window.__finger = null;
      root.addEventListener('pointermove', (event) => { window.__finger = { x: event.clientX, y: event.clientY, at: performance.now() }; }, true);
      let last = 0;
      const step = (at) => {
        // The finger as it was when this frame began, and the angle the frame ends with: what is about to be seen.
        const finger = window.__finger;
        const after = new MessageChannel();
        after.port1.onmessage = () => window.__frames.push({ gap, angle: angleOf(0), finger, lies: names.map((each) => each.style.transform).join() });
        const gap = last === 0 ? 0 : at - last;
        last = at;
        after.port2.postMessage(0);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const centre = await page.evaluate(() => window.__centre);
    const radius = 225;
    const at = (degrees) => [centre[0] + radius * Math.sin((degrees * Math.PI) / 180), centre[1] - radius * Math.cos((degrees * Math.PI) / 180)];
    await touch('touchStart', ...at(35));
    for (let i = 0; i <= 90; i += 1) {
      await touch('touchMove', ...at(35 - 35 * Math.sin((i / 90) * Math.PI * 2)));
      await sleep(8);
    }
    await touch('touchEnd');
    await sleep(900);
    if (ALIVE) {
      const { said, told } = await page.evaluate(() => window.__heard);
      const grip = told.find((word) => word.do === 'grip');
      const to = told.filter((word) => word.do === 'to');
      // Where the needle was against where the finger had asked it to be so many thousandths of a second before.
      const offBy = (late) => said.filter((word) => grip !== undefined && word.at > to[0].now + 0.1 && word.at < to[to.length - 1].now).map((word) => { const asked = to.filter((each) => each.now <= word.at - late).pop(); return asked === undefined ? 0 : Math.abs(word.pos - grip.at - asked.by); }).sort((a, b) => a - b);
      const best = [0, 0.008, 0.016, 0.024, 0.032, 0.04, 0.05, 0.065, 0.08].map((late) => ({ late, off: offBy(late) })).sort((a, b) => a.off.reduce((x, y) => x + y, 0) - b.off.reduce((x, y) => x + y, 0))[0];
      console.log('SOUND BEHIND THE FINGER', JSON.stringify({ ms: best.late * 1000, words: best.off.length, offMs95: +((best.off[Math.floor(best.off.length * 0.95)] ?? NaN) * 1000).toFixed(1) }));
      ok('the sound is under the finger too', best.off.length > 20 && best.late <= 0.05, `${best.late * 1000} ms behind it`);
      await settled(page);
    }
    const held = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    // The finger's own angle against the record's, in every frame it was held: they may differ by the one constant grip.
    const pairs = held.filter((f) => f.finger !== null && Number.isFinite(f.angle)).map((f) => ({ ...f, want: Math.atan2(f.finger.y - centre[1], f.finger.x - centre[0]) }));
    // The record stood at 0 when the finger came down; playing, somewhere: there the middle of all pictures says where.
    const turned = (by) => Math.atan2(Math.sin(by), Math.cos(by));
    const between = pairs.slice(20, 80).map((p) => turned(p.angle - p.want)).sort((a, b) => a - b);
    const grip = ALIVE ? between[Math.floor(between.length / 2)] : -Math.atan2(at(35)[1] - centre[1], at(35)[0] - centre[0]);
    const off = pairs.filter((p) => p.finger.at > pairs[0].finger.at + 200).slice(0, Math.max(5, pairs.length - 70)).map((p) => Math.abs(turned(p.angle - p.want - grip)) * radius).sort((a, b) => a - b);
    const gaps = (frames) => {
      const all = frames.map((f) => f.gap).filter((gap) => gap > 0).sort((a, b) => a - b);
      const mean = all.reduce((sum, gap) => sum + gap, 0) / Math.max(1, all.length);
      return { frames: all.length, fps: Math.round(1000 / mean), p95: Math.round(all[Math.floor(all.length * 0.95)] ?? 0), worst: Math.round(all[all.length - 1] ?? 0) };
    };
    console.log('HELD', JSON.stringify(gaps(held)), 'off the finger by', JSON.stringify({ median: +(off[Math.floor(off.length / 2)] ?? 0).toFixed(1), most: +(off[off.length - 1] ?? 0).toFixed(1) }), 'px at the rim');
    ok('the record stays under the finger', off.length > 10 && off[Math.floor(off.length * 0.95)] < 3, `${off[Math.floor(off.length * 0.95)]?.toFixed(2)} px at 95 of 100 frames`);
    for (let turn = 0; turn < 4; turn += 1) {
      await touch('touchStart', ...at(25));
      for (let i = 1; i <= 8; i += 1) { await touch('touchMove', ...at(25 - i * 7)); await sleep(12); }
      await touch('touchEnd');
      await sleep(900);
    }
    const free = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    console.log('FLICKS', JSON.stringify(gaps(free)));
    ok('60 pictures a second while it is turned, four times slowed', gaps(held).fps >= 56 && gaps(free).fps >= 56, `held ${gaps(held).fps}, flicked ${gaps(free).fps}`);
    if (ALIVE) {
      for (let n = 0; n < 4; n += 1) { await one.swipe([320, 335], [140, 332], 130); await sleep(800); }
      const crate = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
      // Each picture by whether the records had moved since the one before: once they lie still the page of the place is made ready, which nobody sees.
      const moving = crate.filter((f, i) => i > 0 && f.lies !== crate[i - 1].lies);
      const still = crate.filter((f, i) => i > 0 && f.lies === crate[i - 1].lies);
      console.log('CRATE', JSON.stringify(gaps(moving)), 'lying still', JSON.stringify(gaps(still)));
      // (Without a graphics card most of this is the browser putting its pictures on the screen: the limit holds on a card.)
      if (args.includes('--gpu')) ok('and while the records go by', moving.length > 40 && gaps(moving).fps >= 56, `${gaps(moving).fps}, the longest ${gaps(moving).worst} ms`);
    }
    await page.locator('[data-disc-hub]').evaluate((node) => node.click());
    await sleep(900);
    const zoom = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    console.log('OPENING', JSON.stringify(gaps(zoom)), await say.address());
  },

  /** A finger on the whole record with a song on, and on the song's own record. */
  async scratch(browser) {
    const one = await phone(browser);
    const { page, say } = one;
    await songOn(one, 'A TONE');
    const middle = await middleOf(page);
    const heard = () => page.evaluate(() => window.__heard);
    const fresh = () => page.evaluate(() => { Object.assign(window.__heard, { states: [], told: [], said: [], level: [], events: [] }); });
    const asBefore = (now) => now !== null && !now.muted && now.rate === 1 && Math.abs(now.volume - 0.8) < 0.011;

    // The words: another record, and the song is left alone.
    let before = await songNow(page);
    await one.touch('touchStart', 300, 330);
    for (let i = 1; i <= 12; i += 1) { await one.touch('touchMove', 300 - i * 14, 330 - i); await sleep(12); }
    await look(page, 'between-two-records');
    await one.touch('touchEnd');
    await say.atRest();
    await sleep(300);
    let now = await songNow(page);
    let said = await heard();
    ok('a swipe on the words brings the next record, one and no more', (await say.title()) === 'FORUM' && (await say.near()) === 'deck', await say.title());
    ok('and leaves the song alone', said.states.length === 0 && asBefore(now) && Math.abs(now.at - before.at - (now.now - before.now)) < 0.06, `${said.states.join(', ')} ${(((now?.at ?? 0) - before.at - ((now?.now ?? 0) - before.now)) * 1000).toFixed(0)} ms`);
    await look(page, 'another-record');
    await page.locator('.disc-name', { hasText: /^MUSIC$/ }).tap();
    ok('a tap on the small name beside it goes there', (await until(async () => (await say.title()) === 'MUSIC', 3000)) === true && (await say.near()) === 'deck', await say.title());
    await say.atRest();
    await one.swipe([300, 330], [170, 326], 150);
    await say.atRest();

    // Back and forth.
    await say.atRest();
    await fresh();
    await round(one, middle, 225, rub(22, 3), 1100);
    await settled(page);
    await sleep(400);
    now = await songNow(page);
    said = await heard();
    const rates = said.said.map((word) => word.rate);
    ok('the place stays as it is', (await say.title()) === 'FORUM', await say.title());
    ok('back and forth scratches it', said.states.includes('scratch song') && Math.min(0, ...rates) < -1 && Math.max(0, ...rates) > 1.5, `${Math.min(...rates).toFixed(1)} to ${Math.max(...rates).toFixed(1)} times its speed; ${said.states.join(', ')}`);
    const grip = said.told.find((word) => word.do === 'grip');
    const last = said.told.filter((word) => word.do === 'to').pop();
    const go = said.told.find((word) => word.do === 'go');
    // Read in one breath; what is heard is that much behind the engine's clock, and the song is set to what is heard.
    const { at, contextNow, late } = await page.evaluate(() => { const { context } = window.__heard.node ?? {}; return { at: window.__sounds.find((each) => !each.paused)?.currentTime ?? NaN, contextNow: context?.currentTime ?? 0, late: (context?.baseLatency ?? 0) + (context?.outputLatency ?? 0) }; });
    // In two steps, each told by the needle itself: it goes on from where the hand left it, and the song takes over where it then is.
    const begun = said.said.find((word) => go !== undefined && word.at >= go.now);
    const final = said.said[said.said.length - 1];
    const byHand = grip === undefined || begun === undefined ? NaN : begun.pos - (grip.at + last.by) - begun.rate * (begun.at - go.now);
    const byNeedle = final === undefined ? NaN : at - (final.pos + final.rate * (contextNow - final.at) - late);
    // (The needle is a moment behind the finger, as all sound here is: the quicker the record is let go, the more of the song that moment holds.)
    const behind = Math.abs(byHand) / Math.max(1, Math.abs(go?.rate ?? 1));
    ok('the song goes on from where the hand let go', behind < 0.045, `${(byHand * 1000).toFixed(0)} ms of the song from the hand, let go at ${go?.rate.toFixed(1)} times its speed: ${(behind * 1000).toFixed(0)} ms behind it`);
    ok('and takes over from the needle in step with it', Math.abs(byNeedle) < 0.04, `${(byNeedle * 1000).toFixed(0)} ms from the needle (the loudspeaker is ${(late * 1000).toFixed(0)} ms behind)`);
    ok('and the player is as it was, and never heard of a pause', asBefore(now) && said.events.length === 0, JSON.stringify({ ...now, events: said.events }));
    // From the moment the hand let go until well after the song itself is back: no hole in the sound.
    const after = said.level.filter((each) => go !== undefined && each.at > go.now + 0.12 && each.at < go.now + 2.5).map((each) => each.loud);
    const usual = [...after].sort((a, b) => a - b)[Math.floor(after.length / 2)] ?? 0;
    let hole = 0;
    let most = 0;
    for (const loud of after) { hole = loud < usual * 0.3 ? hole + 1 : 0; most = Math.max(most, hole); }
    ok('with no hole in the sound', after.length > 60 && usual > 0.05 && most <= 4, `longest ${(most * 512 / 48).toFixed(0)} ms, ${after.length} pieces, usually ${usual.toFixed(2)}`);

    // A stroke that stays on the record is no flick; a flick is the next song, and the one before.
    const first = (await songNow(page)).song;
    await round(one, middle, 225, (share) => -25 + 50 * share, 620);
    await settled(page);
    await sleep(300);
    ok('a slow stroke keeps the song', (await songNow(page))?.song === first, (await songNow(page))?.song);
    await flickIt(one, middle, (share) => 28 - 56 * share ** 1.4);
    const went = await until(async () => { const is = await songNow(page); return is !== null && is.song !== first && is.at > 0.2 ? is : null; }, 6000);
    await look(page, 'flicked-on');
    const words = (await page.locator('[data-disc-song]').textContent({ timeout: 2000 }).catch(() => '')) ?? '';
    ok('a flick to the left is the next song', went !== null && !went.muted && went.rate === 1, JSON.stringify(went));
    ok('and its keys say which', words.startsWith('DRIVE SONG'), words);
    await sleep(900);
    await flickIt(one, middle, (share) => -28 + 56 * share ** 1.4);
    const came = await until(async () => { const is = await songNow(page); return is !== null && is.song === first && is.at > 0.2 ? is : null; }, 6000);
    await sleep(500);
    ok('a flick to the right is the one before', came !== null && asBefore(await songNow(page)), JSON.stringify(await songNow(page)));
    ok('and the place is still the same', (await say.title()) === 'FORUM' && (await say.near()) === 'deck', await say.title());
    await page.tap('[data-disc-next]');
    ok('NEXT does it by a tap', (await until(async () => { const is = await songNow(page); return is !== null && is.song !== first; }, 6000)) === true);
    await page.tap('[data-disc-prev]');
    await until(async () => { const is = await songNow(page); return is !== null && is.song === first && is.at > 0.3; }, 6000);
    await sleep(3800);

    // The song's own record.
    await page.evaluate(() => [...document.querySelectorAll('.disc-name')].find((each) => each.textContent === 'MUSIC').click());
    await until(async () => (await say.title()) === 'MUSIC');
    await say.atRest();
    if ((await say.near()) === 'deck') await page.locator('[data-disc-hub]').evaluate((node) => node.click());
    await until(async () => (await say.near()) === 'open');
    await sleep(900);
    await page.locator('.disc-part').first().evaluate((node) => node.click());
    await page.waitForSelector('[data-disc-plate]');
    await say.atRest();
    await sleep(700);
    await fresh();
    const box = await page.locator('[data-disc-plate]').boundingBox();
    before = await songNow(page);
    await round(one, [box.x + box.width / 2, box.y + box.height / 2], 100, (share) => 90 - 180 * share, 700);
    await settled(page);
    await sleep(300);
    now = await songNow(page);
    said = await heard();
    const own = said.told.filter((word) => word.do === 'to').pop();
    ok("on the song's own record half a turn back is nine tenths of a second", said.states.includes('scratch song') && own !== undefined && Math.abs(own.by + 0.9) < 0.06 && asBefore(now), `${own?.by.toFixed(2)} s; ${said.states.join(', ')}`);
    await look(page, 'own-record');
  },

  /** A YouTube video: its own sound under the hand, and the noise where the relay gives none. */
  async scratchvideo(browser) {
    const { one, asked, before } = await videoOn(browser, 'sound');
    const { page } = one;
    const middle = await middleOf(page);
    const heard = () => page.evaluate(() => window.__heard);
    ok('its sound is fetched only once the whole record is there, in slices, once', before === 0 && asked.length > 1 && new Set(asked).size === asked.length, `${before} before; ${asked.join(', ')}`);
    for (const [name, angles, ms] of [['back and forth', rub(22, 3), 1100], ['one long stroke', (share) => -32 + 64 * share, 900]]) {
      await page.evaluate(() => { Object.assign(window.__heard, { states: [], told: [], said: [], level: [] }); window.__video.seeks = []; });
      const beats = () => page.evaluate(() => Number(document.querySelector('[data-disc-sky]')?.dataset.skyBeats ?? NaN));
      const beatsBefore = await beats();
      await round(one, middle, 225, angles, ms);
      const silent = await page.evaluate(() => window.__video.muted);
      if (name === 'back and forth') await look(page, 'video-let-go');
      await until(() => page.evaluate(() => document.querySelector('[data-disc]').dataset.scratch === 'off'), 12000);
      const end = await page.evaluate(() => { const { said, node } = window.__heard; const last = said[said.length - 1]; const { context } = node; return { needle: last.pos + last.rate * (context.currentTime - last.at) - (context.baseLatency + context.outputLatency), video: window.__videoAt(), seeks: window.__video.seeks.length }; });
      await sleep(1200);
      const { states, told, said, level } = await heard();
      const struck = (await beats()) - beatsBefore;
      if (name === 'back and forth') ok('and the sky behind goes by the hand, a beat at a turn round', struck >= 4, `${struck} beats`);
      const rates = said.map((word) => word.rate);
      const grip = told.find((word) => word.do === 'grip');
      const last = told.filter((word) => word.do === 'to').pop();
      const go = told.find((word) => word.do === 'go');
      const begun = said.find((word) => go !== undefined && word.at >= go.now);
      const hand = grip === undefined || begun === undefined ? NaN : begun.pos - (grip.at + last.by) - begun.rate * (begun.at - go.now);
      ok(`${name}: its own sound is scratched`, states.includes('scratch song') && (name === 'one long stroke' ? rates.length > 20 : Math.max(...rates) > 1.5), `${Math.min(...rates).toFixed(1)} to ${Math.max(...rates).toFixed(1)} times its speed; ${states.join(', ')}`);
      ok(`${name}: the video is silent meanwhile`, silent === true);
      ok(`${name}: it goes on from where the hand let go`, Math.abs(hand) < 0.12, `${(hand * 1000).toFixed(0)} ms`);
      ok(`${name}: the video's clock lands there too`, Math.abs(end.video - end.needle) < 0.3, `${((end.video - end.needle) * 1000).toFixed(0)} ms from the needle, sent ${end.seeks} times`);
      const after = await page.evaluate(() => ({ ...window.__video, buffer: null }));
      ok(`${name}: and it sounds as before`, !after.muted && Math.abs(after.volume - 0.8) < 0.011 && after.runs, JSON.stringify(after));
      const loud = level.filter((each) => go !== undefined && each.at > go.now + 0.15).map((each) => each.loud);
      const usual = [...loud].sort((a, b) => a - b)[Math.floor(loud.length / 2)] ?? 0;
      let hole = 0;
      let most = 0;
      for (const each of loud) { hole = each < usual * 0.3 ? hole + 1 : 0; most = Math.max(most, hole); }
      ok(`${name}: with no hole in the sound`, loud.length > 60 && usual > 0.05 && most <= 8, `longest ${(most * 512 / 48).toFixed(0)} ms`);
    }
    const keys = () => page.evaluate(() => {
      const words = document.querySelector('.disc-face-first')?.getBoundingClientRect();
      return [...document.querySelectorAll('.disc-sky-key, .disc-sky-row button')].map((each) => { const b = each.getBoundingClientRect(); const over = document.elementFromPoint(b.left + b.width / 2, b.top + 4); return { key: each.textContent, free: each === over || each.contains(over), clear: words === undefined || b.right <= words.left || b.left >= words.right || b.bottom <= words.top || b.top >= words.bottom }; });
    });
    const down = await keys();
    ok("the sky's keys stand clear of the video's tile and of the words", down.length === 2 && down.every((each) => each.free && each.clear), JSON.stringify(down));
    await look(page, 'video-after');
    await page.tap('[data-sky-up]');
    await until(() => page.evaluate(() => document.querySelector('[data-disc]').dataset.skyLook === 'up'), 4000);
    await sleep(600);
    const up = await keys();
    ok('and up in the sky too', up.length === 4 && up.every((each) => each.free), JSON.stringify(up));
    await look(page, 'video-sky');
    await one.context.close();

    const other = await videoOn(browser, 'refused');
    await round(other.one, await middleOf(other.one.page), 225, rub(22, 3), 1000);
    await sleep(500);
    const states = await other.one.page.evaluate(() => window.__heard.states);
    const video = await other.one.page.evaluate(() => ({ ...window.__video, buffer: null }));
    ok('refused, the noise does for it, and nobody is asked twice', states.includes('scratch plate') && other.asked.length === 1, `${states.join(', ')}; asked ${other.asked.length}`);
    ok('and the video is as it was', !video.muted && Math.abs(video.volume - 0.8) < 0.011 && video.seeks.length === 0, JSON.stringify(video));
    await other.one.context.close();
  },

  /** A short film of it, with its sound. */
  async scratchvideofilm(browser) {
    const { one } = await videoOn(browser, 'sound', { file: 'song-5.wav', dpr: 1 });
    const { page, cdp, touch } = one;
    const { line, frames, start } = await filming(one, 84);
    const middle = await middleOf(page);
    const off = () => until(() => page.evaluate(() => document.querySelector('[data-disc]').dataset.scratch === 'off'), 12000);
    await line('A YOUTUBE VIDEO PLAYS');
    await start();
    await sleep(2500);
    await line('A HAND: ITS OWN SOUND');
    await round(one, middle, 205, rub(20, 4), 1600);
    await line('LET GO: IT GOES ON FROM THERE');
    await off();
    await sleep(1500);
    await line('AGAIN');
    await round(one, middle, 205, (share) => 24 * Math.sin(share * Math.PI * 2 * 6) * (0.4 + 0.6 * share), 2200);
    await off();
    await sleep(2500);
    await cdp.send('Page.stopScreencast');
    const sound = await page.evaluate(() => window.__recorded());
    await touch('touchEnd').catch(() => undefined);
    await filmOf(browser, frames, `the-video-scratch-${THEME}`, sound);
  },

  /** Every kind of source, the switch, no music, and everybody else. */
  async scratchfrom(browser) {
    for (const [title, from, wait] of [['A LONG TONE', 'ring', 3000], ['A SONG NOBODY MAY READ', 'plate', 4500]]) {
      const one = await phone(browser);
      await songOn(one, title, wait);
      const middle = await middleOf(one.page);
      const before = await songNow(one.page);
      await round(one, middle, 225, rub(22, 3), 1000);
      await settled(one.page);
      await sleep(400);
      const now = await songNow(one.page);
      const { states, said, events } = await one.page.evaluate(() => window.__heard);
      const rates = said.map((word) => word.rate);
      ok(`${title}: scratched from the ${from}`, states.includes(`scratch ${from}`) && Math.min(0, ...rates) < -1, `${states.join(', ')}`);
      ok(`${title}: plays on`, now !== null && before !== null && !now.muted && now.rate === 1 && events.length === 0 && now.at > before.at, JSON.stringify(now));
      await one.context.close();
    }
    const one = await phone(browser);
    await one.go('/m/disc?alive=1');
    await round(one, await middleOf(one.page), 225, rub(22, 3), 900);
    ok('no music, no scratch', await one.page.evaluate(() => (document.querySelector('[data-disc]').dataset.scratch ?? 'off') === 'off' && window.__heard.node === null));
    await one.go('/m/disc/settings');
    await one.page.click('[data-disc-scratch]');
    await look(one.page, 'settings');
    ok('the switch says it is off', /OFF/.test(await one.page.textContent('[data-disc-scratch]')));
    await songOn(one, 'A TONE', 1000);
    await round(one, await middleOf(one.page), 225, rub(22, 3), 900);
    ok('and it is', await one.page.evaluate(() => window.__heard.states.length === 0 && window.__heard.node === null));
    await one.context.close();

    const other = await phone(browser);
    const asked = [];
    other.page.on('request', (request) => asked.push(request.url()));
    await other.go('/m/disc/music?tab=files');
    await other.page.click('button[aria-label="Play A TONE"]');
    await until(() => other.page.evaluate(() => window.__sounds.some((each) => !each.paused && each.currentTime > 0.3)));
    await other.page.locator('[data-disc-home]').evaluate((node) => node.click());
    await until(async () => (await other.say.near()) === 'deck');
    await other.say.atRest();
    await sleep(2600);
    const before = await songNow(other.page);
    await round(other, await middleOf(other.page), 225, rub(22, 3), 900);
    await sleep(500);
    const now = await songNow(other.page);
    ok('for everybody else nothing is different', !asked.some((each) => each.includes('disc-scratch')) && (await other.page.evaluate(() => window.__heard.states.length === 0 && document.querySelector('[data-disc]').dataset.scratch === undefined)) && Math.abs(now.at - before.at - (now.now - before.now)) < 0.06 && !now.muted);
    await other.go('/m/disc/settings');
    ok('and they have no switch for it', (await other.page.locator('[data-disc-scratch]').count()) === 0 && (await other.page.locator('[data-disc-clicks]').count()) === 1);
  },

  /** Under half a minute, with its sound and a line of words for what the hand does. */
  async scratchfilm(browser) {
    const one = await phone(browser, { dpr: 1 });
    const { page, cdp, say, touch } = one;
    await songOn(one, 'NINETY SIX BEATS', 4000);
    const { line, frames, start } = await filming(one);
    await line('THE SONG PLAYS');
    await start();
    const middle = await middleOf(page);
    await sleep(1400);
    await line('THE WORDS: ANOTHER RECORD');
    for (const ms of [260, 200]) { await one.swipe([310, 335], [130, 330], ms); await sleep(950); }
    await one.swipe([90, 335], [280, 330], 200);
    await sleep(1000);
    await line('THE RECORD: BACK AND FORTH');
    await round(one, middle, 205, rub(20, 4), 1500);
    await sleep(1300);
    await round(one, middle, 205, (share) => 24 * Math.sin(share * Math.PI * 2 * 5) * (0.4 + 0.6 * share), 1700);
    await sleep(1100);
    await line('A FLICK LEFT: THE NEXT SONG');
    await flickIt(one, middle, (share) => 30 - 62 * share ** 1.4);
    await sleep(1900);
    await line('RIGHT: THE ONE BEFORE');
    await flickIt(one, middle, (share) => -30 + 62 * share ** 1.4);
    await sleep(1700);
    await page.evaluate(() => [...document.querySelectorAll('.disc-name')].find((each) => each.textContent === 'MUSIC').click());
    await until(async () => (await say.title()) === 'MUSIC');
    await say.atRest();
    if ((await say.near()) === 'deck') await page.locator('[data-disc-hub]').evaluate((node) => node.click());
    await until(async () => (await say.near()) === 'open');
    await page.locator('.disc-part').first().evaluate((node) => node.click());
    await page.waitForSelector('[data-disc-plate]');
    await sleep(900);
    await line("THE SONG'S OWN RECORD");
    const box = await page.locator('[data-disc-plate]').boundingBox();
    const plate = [box.x + box.width / 2, box.y + box.height / 2];
    await round(one, plate, 105, (share) => 60 + 38 * Math.sin(share * Math.PI * 2 * 5), 2000);
    await sleep(900);
    await line('ON AND ON: THROUGH THE SONG');
    await round(one, plate, 105, (share) => 60 + 900 * share, 1900);
    await sleep(1000);
    await cdp.send('Page.stopScreencast');
    const sound = await page.evaluate(() => window.__recorded());
    await touch('touchEnd').catch(() => undefined);
    await filmOf(browser, frames, `the-scratch-${THEME}`, sound);
  },

  async film(browser) {
    const { page, cdp, touch, swipe, say, go } = await phone(browser, { width: 390, height: 844, dpr: 1 });
    await go('/m/disc/media');
    await sleep(6000);
    await go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    await sleep(600);
    await page.evaluate(() => {
      const dot = document.createElement('div');
      dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
      document.body.appendChild(dot);
      const put = (event) => { dot.style.opacity = '1'; dot.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; };
      addEventListener('pointerdown', put, true);
      addEventListener('pointermove', put, true);
      for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => setTimeout(() => { dot.style.opacity = '0'; }, 120), true);
    });
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    await until(async () => (await say.near()) === 'deck');
    await sleep(800);
    const frames = [];
    cdp.on('Page.screencastFrame', (shot) => {
      frames.push({ at: shot.metadata.timestamp, data: shot.data });
      cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 585, maxHeight: 1266, everyNthFrame: 1 });
    const tap = async (x, y) => { await touch('touchStart', x, y); await sleep(70); await touch('touchEnd'); };
    const open = () => until(async () => (await say.near()) === 'open');
    const deck = () => until(async () => (await say.near()) === 'deck');
    await sleep(1400);
    // Held: it goes where the finger goes, and back.
    await touch('touchStart', 300, 470);
    for (let i = 0; i <= 90; i += 1) { await touch('touchMove', 300 - 105 * (1 - Math.cos((i / 90) * Math.PI * 2)), 470 - 32 * Math.sin((i / 90) * Math.PI) ** 2); await sleep(14); }
    await touch('touchEnd');
    await sleep(700);
    // Thrown.
    for (const ms of [170, 170, 90]) { await swipe([290, 470], [120, 452], ms); await sleep(1300); }
    for (let i = 0; i < 8 && (await say.title()) !== 'MUSIC'; i += 1) { await swipe([150, 455], [245, 455], 190); await sleep(900); }
    // Pulled up: into the record.
    await swipe([195, 440], [195, 170], 420);
    await open();
    await sleep(1100);
    if (!/music$/.test(await say.address())) { await page.locator('.disc-part').first().evaluate((node) => node.click()); await sleep(1400); }
    const box = await page.locator('[data-disc-plate]').boundingBox();
    const mid = [box.x + box.width / 2, box.y + box.height / 2];
    await touch('touchStart', mid[0] + 105, mid[1]);
    for (let i = 0; i <= 80; i += 1) { const a = (i / 80) * Math.PI * 2.2; await touch('touchMove', mid[0] + 105 * Math.cos(a), mid[1] + 105 * Math.sin(a)); await sleep(14); }
    await touch('touchEnd');
    await sleep(900);
    await page.locator('.disc-part').nth(1).tap();
    await sleep(1500);
    await swipe([120, 30], [120, 330], 420);
    await deck();
    await sleep(1200);
    await swipe([260, 455], [150, 455], 190);
    await sleep(1000);
    if ((await say.title()) === 'FORUM') {
      await tap(195, 650);
      await open();
      await sleep(1000);
      await swipe([200, 600], [200, 330], 260);
      await sleep(700);
      await swipe([200, 330], [200, 640], 260);
      await sleep(600);
      await tap(150, 222);
      await sleep(1700);
      await page.tap('[data-disc-back]');
      await sleep(1200);
      await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
      await deck();
      await sleep(900);
    }
    await page.tap('[data-disc-flip]');
    await sleep(1800);
    await swipe([270, 460], [130, 452], 120);
    await sleep(2200);
    await cdp.send('Page.stopScreencast');
    await filmOf(browser, frames, `the-disc-${THEME}`);
  },

  async sizes(browser) {
    for (const [width, height] of [[360, 640], [390, 844], [412, 915], [430, 932], [844, 390]]) {
      const { page, context, say, go } = await phone(browser, { width, height });
      await go('/m/disc');
      await look(page, `${width}-deck`);
      const wide = await sideways(page);
      const seen = await page.evaluate(() => [...document.querySelectorAll('.disc-key, .disc-name[aria-current], .disc-face-first')].filter((n) => getComputedStyle(n).visibility !== 'hidden').map((n) => { const r = n.getBoundingClientRect(); return { words: n.textContent, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) }; }));
      const cut = seen.filter((n) => n.left < -1 || n.right > width + 1 || n.top < -1 || n.bottom > height + 1);
      ok(`${width}x${height}: the record fits`, wide <= 1 && cut.length === 0, JSON.stringify(cut));
      await page.locator('[data-disc-hub]').evaluate((node) => node.click());
      await until(async () => (await say.near()) === 'open');
      await sleep(1200);
      await look(page, `${width}-open`);
      const small = await page.evaluate(() => [...document.querySelectorAll('.disc-key, .disc-word, .disc-part, .disc-page[data-up] :is(a[href], button, input)')].filter((n) => n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden').map((n) => ({ words: (n.textContent || n.getAttribute('aria-label') || n.tagName).trim().slice(0, 20), h: n.offsetHeight })).filter((n) => n.h < 44));
      ok(`${width}x${height}: a page fits, every key 44 px`, (await sideways(page)) <= 1 && small.length === 0, `${await sideways(page)}px ${JSON.stringify(small.slice(0, 6))}`);
      await context.close();
    }
    const typing = await phone(browser);
    await typing.go('/m/disc/search');
    await typing.page.locator('.disc-page[data-up] input').first().focus();
    await typing.page.setViewportSize({ width: 390, height: 430 });
    await sleep(700);
    const aside = await typing.page.evaluate(() => getComputedStyle(document.querySelector('.disc-key, .disc-head .disc-parts') ?? document.querySelector('.disc-dome')).display);
    await look(typing.page, 'typing');
    await typing.page.setViewportSize({ width: 390, height: 844 });
    await sleep(500);
    ok('the record steps aside for the keyboard and comes back', aside === 'none' && (await typing.page.evaluate(() => getComputedStyle(document.querySelector('.disc-dome')).display)) !== 'none');
    const quiet = await phone(browser, { still: true });
    await quiet.go('/m/disc');
    await quiet.page.focus('[data-disc]');
    await quiet.page.keyboard.press('ArrowRight');
    const turned = await until(async () => (await quiet.say.title()) === 'ROOM', 3000);
    await quiet.page.keyboard.press('ArrowLeft');
    await until(async () => (await quiet.say.title()) === 'MEDIA', 3000);
    await quiet.page.keyboard.press('Enter');
    const opened = await until(async () => (await quiet.say.near()) === 'open', 3000);
    ok('by keyboard, and still under reduced motion', turned === true && opened === true, await quiet.say.address());
    const out = await phone(browser, { signedIn: false });
    await out.go('/m/disc');
    await out.page.evaluate(() => window.localStorage.removeItem('debaser.disc.turned.v1'));
    await out.go('/m/disc');
    await sleep(700);
    await look(out.page, 'first-visit');
    await out.page.tap('[data-disc-sign-in]');
    ok('SIGN IN on the record opens the account page', (await until(async () => (await out.say.near()) === 'open')) === true && (await out.say.address()) === '/m/disc/account', await out.say.address());
    await out.go('/m/disc/you');
    await sleep(1000);
    await look(out.page, 'signed-out-profile');
    await out.go('/m/disc/comms');
    await sleep(800);
    await look(out.page, 'signed-out-comms');
  },
};

module.exports = { phone, until, sleep, ok, look, sheet, sheetOf, sideways, songOn, songNow, results, errors, SHOTS, PART, THEME, SIDE_A, SIDE_B, args, findChrome, chromium };

if (require.main === module) (async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-disc: no part ${PART}`);
    process.exit(2);
  }
  const gpu = args.includes('--gpu') ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...gpu, '--autoplay-policy=no-user-gesture-required'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok(`the run came to its end`, false, String(error.message).split('\n').slice(0, 4).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  writeFileSync(join(SHOTS, `said-${PART}-${THEME}.txt`), `${results.filter(Boolean).length} of ${results.length}\n`);
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
