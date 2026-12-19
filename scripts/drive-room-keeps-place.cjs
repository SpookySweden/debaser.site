/*
 * Drives THE ROOM KEEPS ITS PLACE in a real browser (2026-12-19: Luke's room read 0:00 for a video left part-way through). Your own
 * room comes back with the page: the video on in it has to be where it was, paused, and it must not start by itself
 * (SPEC-rooms-queues.md: "After a reload your room is back but paused"). YouTube makes that hard in three ways: it has nothing to
 * say until its frame answers, a jump STARTS a video that has not played yet, and for a moment after a jump it says the old place.
 *
 * Each visit has a browser store of its own:
 *   a. left playing at 12:34, and YouTube answers only once the page has taken charge of the room. Then PLAY, a jump while it
 *      plays, PAUSE and a jump while it is paused: the room says what the video did.
 *   b. left playing at 12:34, YouTube is there first, and the room takes three seconds to say who is in it
 *   c. left paused at 12:34, YouTube answers after the page has taken charge
 *   d. left paused at 12:34, YouTube is there first
 *   e. a file left playing fourteen hours ago, slow to load: put at its end it would say it had ended and the room would move on, so
 *      it waits at its start, as YouTube does
 *   f. left playing fourteen hours ago: long past its end, so the room waits at the start
 *   g. another device of yours is playing it, and says so four seconds later: this page goes along with that one, and writes nothing
 *   i. a file instead of YouTube, slow to load
 *   n. nobody answers for the room, so the page's own ten seconds run out
 *   p. a press somewhere on the page while a slow file is on its way: the file arriving at its place is no press on the player, so
 *      the room is not taken from your other device
 *   w. HISTORY's play key on a video left at 12:34, with the room's window shut: it carries on from there
 * Then the same visits on the room's code with a bug planted in it (PLANTS), to show that each bug is seen.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-room-keeps-place.cjs [--only a,c]
 *
 * For a local server on mock data only. YouTube is never asked: `scripts/youtube-stand-in.cjs` stands in for it. Not in
 * `npm run checks`: it needs a running site.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');
const { standInForYouTube } = require('./youtube-stand-in.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3317';
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const SHOTS = join('Temp', 'browse', 'room-keeps-place');
mkdirSync(SHOTS, { recursive: true });

/** 12:34, where the room was left, in a video (and a file) of half an hour. */
const SAVED = 754;
const LENGTH = 1800;
/** How many visits run side by side. */
const AT_ONCE = 5;

/**
 * Before the page's own scripts, on every load: a made-up account in the browser's mock store, one file to start the room with and
 * one line of HISTORY; and, on the load after `drive.plan` is set, the room as that plan left it. Put there once the page before
 * has gone, so nothing of its writes over it. What the room's record says is noted each time it changes.
 */
const BEFORE = `(() => {
  try {
    const youtube = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const now = Date.now(), stamp = (ago) => new Date(now - ago).toISOString();
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: stamp(0), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [user], sessionUserId: user.id }));
      const file = { id: 'keeps-1', kind: 'video', bucket: '', path: '', src: '/drive-keeps.wav', sha256: 'keeps-1', bytes: 1, mime: 'video/webm', length: '30:00', title: 'THE FIRST FILE', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: stamp(0) };
      localStorage.setItem('debaser.media.items.v1', JSON.stringify([file]));
      const line = { id: 'b:drive', kind: 'video', ref: youtube, title: 'A YOUTUBE VIDEO', maker: 'THE DRIVE', picture: null, how: 'yourself', whereLabel: 'MEDIA', whereHref: null, addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: stamp(7200000), stoppedAt: stamp(6400000), leftAtSeconds: ${SAVED}, lengthSeconds: ${LENGTH} };
      localStorage.setItem('debaser.plays.mock.v1', JSON.stringify([line]));
    }
    const own = (tables) => tables?.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    const plan = JSON.parse(sessionStorage.getItem('drive.plan') ?? 'null');
    if (plan !== null) {
      sessionStorage.removeItem('drive.plan');
      const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      const room = own(tables);
      const at = new Date(Date.now() - plan.ago * 1000).toISOString();
      let id = room.currentEntryId;
      if (plan.what === 'youtube') {
        id = crypto.randomUUID();
        tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: null, link: { url: youtube, kind: 'youtube', title: 'A YOUTUBE VIDEO' }, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
      }
      Object.assign(room, { currentEntryId: id, positionSeconds: plan.seconds, isPlaying: plan.playing, updatedAt: at });
      localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
    }
    // What happened to the room's own file. Not its "played": paused before it has loaded, a file given a place counts as played up to there.
    window.__heard = [];
    for (const kind of ['play', 'playing', 'pause', 'seeked']) {
      document.addEventListener(kind, ({ target }) => target instanceof HTMLVideoElement && target.matches('[data-watch-video]') && window.__heard.push(kind), true);
    }
    window.__room = () => own(JSON.parse(localStorage.getItem('debaser.watch.v1') ?? 'null'));
    window.__noted = [];
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'debaser.watch.v1') {
        const room = own(JSON.parse(value));
        const says = room === undefined ? 'no room' : (room.isPlaying ? 'playing ' : 'paused ') + room.positionSeconds.toFixed(1);
        if (window.__noted.at(-1)?.says !== says) window.__noted.push({ says, at: performance.now() });
      }
      return set.call(this, key, value);
    };
  } catch {}
})()`;

/** Half an hour of silence: the file the room starts with, sent in the parts the browser asks for. */
const WAV = (() => {
  const data = 8000 * LENGTH;
  const wav = Buffer.alloc(44 + data, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + data, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(data, 40);
  return wav;
})();

const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
const says = (held) => `${held.playing ? 'playing' : 'paused'} at ${clock(held.place)}`;
const near = (a, b, by) => Math.abs(a - b) <= by;
/** A line of the source as a dev server sends it: its white space and quotes may differ. */
const asServed = (line) => new RegExp(line.split(/\s+/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, '[\'"]')).join('\\s*'), 'g');

/** One browser with a store of its own, the site in it (with `plant`'s bug in the room's code), and the few things a visit does there. */
async function visitor(browser, answers, plant) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const thrown = [];
  /** How often the planted line was found, for each script it was found in. */
  const planted = [];
  /** The file is sent once this is done, and `letGo` does it: a slow one waits for it. */
  let sent = Promise.resolve();
  let letGo = () => undefined;
  await context.addInitScript(({ how, length }) => { window.__youtubeAnswers = how; window.__youtubeLength = length; }, { how: answers, length: LENGTH });
  await context.addInitScript(BEFORE);
  await context.route(/^https?:\/\/([^/]*\.)?(debaser\.site|supabase\.co)(:\d+)?\//, (route) => route.abort());
  await standInForYouTube(context);
  await context.route('**/drive-keeps.wav', async (route) => {
    await sent;
    const asked = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '');
    const from = asked === null ? 0 : Number(asked[1]);
    const to = asked === null || asked[2] === '' ? WAV.length - 1 : Math.min(Number(asked[2]), WAV.length - 1);
    const headers = { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', ...(asked === null ? {} : { 'Content-Range': `bytes ${from}-${to}/${WAV.length}` }) };
    await route.fulfill({ status: asked === null ? 200 : 206, headers, body: WAV.subarray(from, to + 1) }).catch(() => undefined);
  });
  if (plant !== null) {
    await context.route(/\/_next\/static\/chunks\/.*\.js/, async (route) => {
      const response = await route.fetch();
      const served = await response.text();
      const found = served.match(asServed(plant.line))?.length ?? 0;
      if (found > 0) planted.push(found);
      const headers = Object.fromEntries(Object.entries(response.headers()).filter(([name]) => !/^content-(encoding|length)$/i.test(name)));
      await route.fulfill({ status: response.status(), headers, body: served.replace(asServed(plant.line), plant.to) });
    });
  }
  const page = await context.newPage();
  page.on('pageerror', (error) => thrown.push(error.message.split('\n')[0]));

  const load = (act) => act({ waitUntil: 'domcontentloaded', timeout: 180000 });
  /** The room's player is made, and what it is to the room: 'viewer' while the page follows, 'host' once it has taken charge. */
  const madeAs = async (role, timeout) => {
    const made = await page.waitForFunction(
      (wanted) => {
        const stage = document.querySelector('[data-dock-window="stream"] [data-watch-video]');
        if (stage === null || (stage.hasAttribute('data-watch-embed') && !(window.__yt?.length > 0))) return false;
        return stage.getAttribute('data-watch-video') === wanted ? { seconds: performance.now() / 1000 } : false;
      },
      role,
      { timeout, polling: 50 },
    );
    return (await made.jsonValue()).seconds;
  };
  /** Somebody (a guest, or another device of yours) says they are in the room, every second, or once with a goodbye. */
  const inTheRoom = (member, stays) =>
    page.evaluate(
      ([who, keeps]) => {
        const roomId = window.__room().id;
        const line = new BroadcastChannel('debaser-watch');
        const member = { ...who, joinedAt: Date.now() - 60000 };
        const here = () => line.postMessage({ type: 'here', roomId, member, companion: null });
        here();
        if (keeps) setInterval(here, 1000);
        else line.postMessage({ type: 'bye', roomId, key: who.key });
      },
      [member, stays],
    );

  return {
    context,
    page,
    thrown,
    planted,
    /** PLAY on a file in FILES makes your room and opens its window, as a person does it. */
    async start() {
      await load((how) => page.goto(`${BASE}/files?kind=video`, how));
      await page.waitForFunction(
        () => {
          for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) [...document.querySelectorAll('button')].find((key) => key.textContent.trim() === words)?.click();
          const play = document.querySelector('button[aria-label=\'Play "THE FIRST FILE" here\']');
          if (play !== null) {
            play.click();
            return true;
          }
          const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
          (shut.find((key) => key.textContent.includes('THE FIRST FILE')) ?? shut.find((key) => key.textContent.includes('[+] VIDEOS')))?.click();
          return false;
        },
        null,
        { timeout: 180000, polling: 500 },
      );
      await madeAs('host', 60000);
    },
    /** The page loaded again, the room as `plan` left it: how many seconds after the load its player was made. */
    async comeBack({ what = 'youtube', seconds = SAVED, playing = true, ago = 0 }) {
      await page.evaluate((plan) => sessionStorage.setItem('drive.plan', JSON.stringify(plan)), { what, seconds, playing, ago });
      if (what === 'file') sent = new Promise((done) => (letGo = done));
      thrown.length = 0;
      await load((how) => page.reload(how));
      return madeAs('viewer', 120000);
    },
    /** HISTORY's play key on the video left at 12:34, pressed with the mouse. */
    async resume() {
      await load((how) => page.goto(`${BASE}/files?history=1`, how));
      const key = '[data-history-line="b:drive"] [data-history-resume]';
      await page.waitForFunction(
        (at) => {
          for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) [...document.querySelectorAll('button')].find((held) => held.textContent.trim() === words)?.click();
          return document.querySelector(at) !== null;
        },
        key,
        { timeout: 180000, polling: 500 },
      );
      // Pressed before the page has read your room, it has nowhere to play: a person presses again.
      for (let press = 0; press < 5; press += 1) {
        await page.click(key, { timeout: 10000 });
        const opened = await madeAs('viewer', 8000).catch(() => null);
        if (opened !== null) return opened;
      }
      throw new Error('the play key in HISTORY opened no room');
    },
    nobodyElse: () => inTheRoom({ key: 'drive-guest', userId: null, guestId: 'drive-guest', name: 'A GUEST' }, false),
    yourLaptop: () => inTheRoom({ key: 'drive-laptop', userId: 'drive-user', guestId: null, name: 'TEST DRIVE' }, true),
    charge: (timeout = 8000) => madeAs('host', timeout),
    role: () => page.evaluate(() => document.querySelector('[data-dock-window="stream"] [data-watch-video]')?.getAttribute('data-watch-video')),
    liningUp: () => page.evaluate(() => document.querySelector('[data-dock-window="stream"] [data-watch-lining-up]') !== null),
    /** A real press with the mouse where the page has nothing to press. */
    async pressThePage() {
      const spot = await page.evaluate(() => {
        for (let y = 120; y < innerHeight - 120; y += 20) {
          for (let x = 20; x < innerWidth - 20; x += 20) {
            const there = document.elementFromPoint(x, y);
            const pressable = 'a, button, input, select, textarea, summary, label, audio, video, iframe, [role="button"], [role="slider"], [role="dialog"], [tabindex="0"], [data-dock-window], [data-stream-bar]';
            if (there !== null && there.closest('main') !== null && there.closest(pressable) === null) return { x, y };
          }
        }
        return null;
      });
      if (spot === null) throw new Error('the page has no empty place to press');
      await page.mouse.click(spot.x, spot.y);
      if (!(await page.evaluate(() => navigator.userActivation.hasBeenActive))) throw new Error('the press on the page was not one to the browser');
    },
    youtubeAnswers: () => page.evaluate(() => window.__yt.at(-1).answer()),
    fileLoads: () => letGo(),
    /** What the room's record says now: its clock walks on while it says "playing". */
    record: () =>
      page.evaluate(() => {
        const room = window.__room();
        return { playing: room.isPlaying, place: room.positionSeconds + (room.isPlaying ? (Date.now() - Date.parse(room.updatedAt)) / 1000 : 0), written: room.updatedAt, entry: room.currentEntryId };
      }),
    /** What the player on the stage does. */
    player: () =>
      page.evaluate(() => {
        const youtube = window.__yt?.at(-1);
        if (youtube !== undefined) return { place: youtube.state().time, playing: youtube.state().playing, started: youtube.said.some((state) => state === 1 || state === 3), calls: youtube.calls.filter((call) => /^(play|pause|seek)/.test(call)) };
        const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
        if (video === null) return { place: Number.NaN, playing: false, started: window.__heard.includes('playing'), calls: [...window.__heard, '(no file on the stage)'] };
        return { place: video.currentTime, playing: !video.paused && video.readyState > 2, started: window.__heard.includes('playing'), calls: window.__heard };
      }),
    /** A press on the room's own PLAY or PAUSE. */
    press: (label) =>
      page.waitForFunction(
        (words) => {
          const key = [...document.querySelectorAll(`button[aria-label="${words}"]`)].find((held) => held.closest('[data-dock-window="stream"], [data-stream-bar]') !== null && !held.disabled);
          key?.click();
          return key !== undefined;
        },
        label,
        { timeout: 15000, polling: 100 },
      ),
    /** The room's own seek bar, moved to `seconds`. */
    seek: (seconds) =>
      page.waitForFunction(
        (to) => {
          const bar = [...document.querySelectorAll('input[type="range"][aria-label="Seek"]')].find((held) => held.closest('[data-dock-window="stream"], [data-stream-bar]') !== null && Number(held.max) >= to);
          if (bar === undefined) return false;
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(bar, String(to));
          bar.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        },
        seconds,
        { timeout: 15000, polling: 100 },
      ),
    plays: () =>
      page
        .waitForFunction(() => window.__yt?.at(-1)?.state().playing ?? window.__heard.includes('playing'), null, { timeout: 12000, polling: 50 })
        .then(() => true, () => false),
    wait: (ms) => page.waitForTimeout(ms),
    noted: () => page.evaluate(() => window.__noted.map(({ says: words, at }) => `${words} (${(at / 1000).toFixed(1)} s)`).slice(-6).join(', ')),
  };
}

/** The room is paused where it was left: no earlier, and no later than it had got to when the page had its player. */
async function waitsThere(v, step, made, from = SAVED) {
  const [room, player] = [await v.record(), await v.player()];
  const last = from + made + 1;
  step('the room is paused where it was left', !room.playing && room.place >= from - 0.5 && room.place <= last, `the room says ${says(room)}; left at ${clock(from)}, and right up to ${clock(last)}`);
  step('the video has not started by itself', !player.started && !player.playing, `${player.started ? 'it started' : 'it never started'}; what happened to it: ${player.calls.join(' ') || 'nothing'}`);
  return room.place;
}

/** PLAY in the room: the video plays from `from`, and the room says so. */
async function playsFrom(v, step, from) {
  await v.press('Play');
  const played = await v.plays();
  await v.wait(700);
  const [room, player] = [await v.record(), await v.player()];
  step('PLAY plays it from there', played && player.playing && player.place >= from - 0.5 && player.place <= from + 5, `the video is ${says(player)}, and should have started at ${clock(from)}`);
  step('and the room says the same', room.playing && near(room.place, player.place, 1.5), `the room says ${says(room)}, the video is ${says(player)}`);
}

/** Another device of yours is heard in the room, playing it: this page plays along with the room's clock and leaves the room alone. */
async function goesAlong(v, step, before) {
  const played = await v.plays();
  await v.wait(5000);
  const [role, room, player] = [await v.role(), await v.record(), await v.player()];
  step('this page goes along with it', role === 'viewer' && played && player.playing && near(room.place, player.place, 2.5), `this page is the ${role}; the room says ${says(room)}, the video here is ${says(player)}`);
  step('and writes nothing of its own', room.written === before.written, room.written === before.written ? 'the room is as that device left it' : `the room was written: ${await v.noted()}`);
}

const VISITS = {
  a: {
    what: 'left playing at 12:34, YouTube answers once the page has taken charge',
    answers: 'when told',
    async run(v, step) {
      await v.start();
      const made = await v.comeBack({});
      await v.nobodyElse();
      await v.charge();
      await v.wait(500);
      const left = await waitsThere(v, step, made);
      await v.youtubeAnswers();
      await v.wait(3000);
      await waitsThere(v, (what, ...rest) => step(`${what}, with YouTube there`, ...rest), made);
      await playsFrom(v, step, Math.max(left, SAVED));
      for (const [to, how] of [[300, 'while it plays'], [500, 'while it is paused']]) {
        if (to === 500) {
          await v.press('Pause');
          await v.wait(700);
          const [room, player] = [await v.record(), await v.player()];
          step('PAUSE: the room is paused where the video is', !room.playing && !player.playing && near(room.place, player.place, 1), `the room says ${says(room)}, the video is ${says(player)}`);
        }
        await v.seek(to);
        await v.wait(1500);
        const [room, player] = [await v.record(), await v.player()];
        const right = room.playing === (to === 300) && player.playing === (to === 300) && near(player.place, to, 2.5) && near(room.place, player.place, 1.5);
        step(`a jump to ${clock(to)} ${how}: the room says the new place`, right, `the room says ${says(room)}, the video is ${says(player)}`);
      }
    },
  },
  b: {
    what: 'left playing at 12:34, YouTube there first, the room says who is in it three seconds later',
    answers: 100,
    async run(v, step) {
      await v.start();
      const made = await v.comeBack({});
      await v.wait(3000);
      const liningUp = await v.liningUp();
      step('it does not say LINING UP while it waits', !liningUp, liningUp ? 'it says so, and nothing is lining up' : 'it says nothing');
      await v.nobodyElse();
      await v.charge();
      await v.wait(1500);
      await playsFrom(v, step, await waitsThere(v, step, made));
    },
  },
  c: {
    what: 'left paused at 12:34, YouTube answers once the page has taken charge',
    answers: 'when told',
    async run(v, step) {
      await v.start();
      await v.comeBack({ playing: false });
      await v.nobodyElse();
      await v.charge();
      await v.youtubeAnswers();
      await v.wait(3000);
      await playsFrom(v, step, await waitsThere(v, step, 0));
    },
  },
  d: {
    what: 'left paused at 12:34, YouTube there first',
    answers: 100,
    async run(v, step) {
      await v.start();
      await v.comeBack({ playing: false });
      await v.wait(3000);
      await v.nobodyElse();
      await v.charge();
      await v.wait(1500);
      await waitsThere(v, step, 0);
    },
  },
  f: {
    what: 'left playing fourteen hours ago, long past its end',
    answers: 'when told',
    async run(v, step) {
      await v.start();
      await v.comeBack({ ago: 14 * 3600 });
      await v.nobodyElse();
      await v.charge();
      await v.youtubeAnswers();
      await v.wait(2000);
      await waitsThere(v, step, -1, 0);
      await playsFrom(v, step, 0);
    },
  },
  e: {
    what: 'a file left playing fourteen hours ago, long past its end, slow to load',
    answers: 100,
    async run(v, step) {
      await v.start();
      const { entry } = await v.record();
      await v.comeBack({ what: 'file', ago: 14 * 3600 });
      await v.nobodyElse();
      await v.charge();
      v.fileLoads();
      await v.wait(2500);
      const [room, player] = [await v.record(), await v.player()];
      const where = room.entry === entry ? 'still names its video' : room.entry === null ? 'has gone black' : 'has moved on to another video';
      step('it waits at the start of its video', room.entry === entry && !room.playing && room.place <= 0.5 && player.place <= 0.5, `the room ${where} and says ${says(room)}; the file is ${says(player)}`);
      step('the video has not started by itself', !player.started && !player.playing, `${player.started ? 'it started' : 'it never started'}; what happened to it: ${player.calls.join(' ') || 'nothing'}`);
      await playsFrom(v, step, 0);
    },
  },
  g: {
    what: 'another device of yours is playing it',
    answers: 500,
    async run(v, step) {
      await v.start();
      await v.comeBack({});
      const before = await v.record();
      await v.wait(4000);
      await v.yourLaptop();
      await goesAlong(v, step, before);
    },
  },
  i: {
    what: 'a file instead of YouTube, slow to load, left playing at 12:34',
    answers: 100,
    async run(v, step) {
      await v.start();
      const made = await v.comeBack({ what: 'file' });
      await v.nobodyElse();
      await v.charge();
      await v.wait(500);
      const left = await waitsThere(v, step, made);
      v.fileLoads();
      await v.wait(2500);
      await waitsThere(v, (what, ...rest) => step(`${what}, with the file there`, ...rest), made);
      await playsFrom(v, step, Math.max(left, SAVED));
    },
  },
  n: {
    what: 'left playing at 12:34, and nobody answers for the room',
    answers: 100,
    async run(v, step) {
      await v.start();
      const made = await v.comeBack({});
      await v.charge(20000);
      await v.wait(1500);
      await waitsThere(v, step, made);
    },
  },
  p: {
    what: 'a press somewhere on the page while a slow file is on its way, and another device of yours is playing it',
    answers: 100,
    async run(v, step) {
      await v.start();
      await v.comeBack({ what: 'file' });
      const before = await v.record();
      await v.pressThePage();
      await v.wait(4000);
      v.fileLoads();
      await v.wait(1500);
      const [role, room, player] = [await v.role(), await v.record(), await v.player()];
      step('the file arriving is no press on the player', role === 'viewer' && room.written === before.written && !player.started, `this page is the ${role}, the room was ${room.written === before.written ? 'left alone' : `written: ${await v.noted()}`}, and the file ${player.started ? 'started' : `waits at ${clock(player.place)}`}`);
      await v.yourLaptop();
      await goesAlong(v, step, before);
    },
  },
  w: {
    what: 'HISTORY\'s play key on a video left at 12:34, with the room\'s window shut',
    answers: 500,
    async run(v, step) {
      await v.resume();
      await v.wait(1500);
      await v.nobodyElse();
      await v.charge();
      const played = await v.plays();
      await v.wait(3000);
      const [room, player] = [await v.record(), await v.player()];
      step('it plays from where you left it', played && player.playing && player.place >= SAVED - 0.5 && player.place <= SAVED + 15, `the video is ${says(player)}, and was left at ${clock(SAVED)}`);
      step('and the room says the same', room.playing && near(room.place, player.place, 1.5), `the room says ${says(room)}, the video is ${says(player)}`);
    },
  },
};

/**
 * Bugs planted in the room's code (WatchRoom.tsx) as the server sends it; no file is touched. Each is there for one visit to see: its
 * step `red` has to go red. The line has to be found once in its script, or nothing was planted.
 */
const PLANTS = [
  { visit: 'a', what: 'as it was: the page throws the place away while it follows', line: 'start !== null && !anotherLeads()', to: 'false', red: 'the room is paused where it was left' },
  { visit: 'n', what: 'the place runs on with the room\'s clock while nobody plays it', line: 'step.at !== undefined && !stays', to: 'step.at !== undefined', red: 'the room is paused where it was left' },
  { visit: 'n', what: 'as it was: when nobody answers, only a file is paused and written', line: '!amHost || !live || video === null', to: '!amHost || !live || !(video instanceof HTMLMediaElement)', red: 'the room is paused where it was left' },
  { visit: 'b', what: 'a page that waits at its place says it is LINING UP', line: 'stays || !step.playing', to: '!step.playing', red: 'it does not say LINING UP while it waits' },
  { visit: 'g', what: 'the place is kept although another device of yours plays the room', line: 'keptFollowing || otherDeviceHere || lead === \'follow\'', to: 'false', red: 'this page goes along with it' },
  { visit: 'p', what: 'a file arriving at its place is taken for a press', line: 'placed.current?.player === video', to: 'false', red: 'the file arriving is no press on the player' },
  { visit: 'i', what: 'a page that came back plays its room again by itself', line: 'cameBack || holding', to: 'false', red: 'the video has not started by itself, with the file there' },
  { visit: 'e', what: 'a file is put past its end, where it says it has ended', line: 'start >= early.duration', to: 'false', red: 'it waits at the start of its video' },
];

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  let checked = 0;
  const faults = [];
  const one = async ({ letter, plant }) => {
    const { what, answers, run } = VISITS[letter];
    const steps = [];
    const step = (words, good, said) => steps.push({ words, good, said });
    let v = null;
    try {
      v = await visitor(browser, answers, plant);
      await run(v, step);
      step('nothing went wrong on the page', v.thrown.length === 0, v.thrown.join(' | ') || 'no uncaught error');
    } catch (error) {
      const shows = await v?.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 300)).catch(() => '?');
      step('the visit got to its end', false, `${error.message.split('\n')[0]}\n        it shows: ${shows}\n        the room: ${await v?.noted().catch(() => '?')}; errors: ${v?.thrown.join(' | ') || 'none'}`);
    } finally {
      await v?.page.screenshot({ path: join(SHOTS, `${letter}${plant === null ? '' : '-planted'}.png`) }).catch(() => undefined);
      await v?.context.close();
    }
    if (plant === null) {
      checked += steps.length;
      faults.push(...steps.filter(({ good }) => !good).map(({ words }) => `${letter}. ${words}`));
      console.log(`\n${letter.toUpperCase()}. ${what}\n${steps.map(({ words, good, said }) => `  ${good ? 'ok ' : 'RED'} ${letter}. ${words}\n        ${said}`).join('\n')}`);
      return;
    }
    checked += 1;
    const once = v !== null && v.planted.length > 0 && v.planted.every((found) => found === 1);
    const seen = steps.find(({ words, good }) => words === plant.red && !good);
    if (!once || seen === undefined) faults.push(`${letter}, planted. ${plant.what}`);
    const told = !once
      ? `NOT PLANTED: its line was found ${v?.planted.join(', ') || 'in no script'}`
      : seen !== undefined
        ? `seen in ${letter}: ${seen.said}`
        : `NOT SEEN: ${steps.filter(({ good }) => !good).map(({ words, said }) => `${words} (${said})`).join('; ') || `all ${steps.length} things in ${letter} were good`}`;
    console.log(`\n  ${once && seen !== undefined ? 'ok ' : 'RED'} PLANTED. ${plant.what}\n        ${told}`);
  };
  try {
    const wanted = (letter) => ONLY === null || ONLY.includes(letter);
    const waiting = [...Object.keys(VISITS).filter(wanted).map((letter) => ({ letter, plant: null })), ...PLANTS.filter(({ visit }) => wanted(visit)).map((plant) => ({ letter: plant.visit, plant }))];
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (waiting.length > 0) await one(waiting.shift());
    }));
  } finally {
    await browser.close();
  }
  console.log(faults.length === 0 ? `\nPASSED: ${checked} things` : `\nFAILED: ${faults.length} of ${checked}\n  ${faults.join('\n  ')}`);
  process.exitCode = faults.length === 0 ? 0 : 1;
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
