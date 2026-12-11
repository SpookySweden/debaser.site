/*
 * STARFIELDPLUS, a universe, in a real browser (SPEC-backgrounds.md, "STARFIELDPLUS"; Luke, 2026-11-29: "make it a universe with planets and systems
 * that orbit, make it run extremely well"). The orbit maths and the engine are held by `Temp/check-starfieldplus.cjs`;
 * this is what only a browser shows. Not in `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-starfieldplus.cjs --base http://localhost:3217 [--shots] [--nothread]
 *
 * The sky is read off the screen (`grab`), as FLUID's drives do (`./backdrop-pixels.cjs`): since STARFIELD DESCENT push 2 the
 * canvas is handed to the background's thread, and a canvas handed over can't be read from the page. --nothread takes the
 * thread away (STARFIELDPLUS on the page, as where a browser can't hand a canvas over) and first holds the screen's reading
 * the canvas's own, cell for cell.
 *
 * For a local dev server on mock data only. It signs nobody in and nothing may reach the live database. Held here:
 *   1. the universe draws behind the site window (suns, planets, dotted orbits, far stars) and moves: planets along their
 *      orbits, the camera drifting;
 *   2. what it costs: frames a second, and how much of each second the page's main thread is busy, against TILE (no
 *      background running) on the same page;
 *   3. a press on the bare desk is a warp jump (the picture changes far more in a moment than drifting does);
 *   4. the settings window has its sections and knobs, and fits at 1366 x 768 with no scrolling;
 *   4a. GALAXY (STARFIELDPLUS-2 step 1): its knob, and at 100 more of the sky lit than at 0; MOMENTS (step 2): its knob, at 50;
 *   4a". PHOTO (step 6): the key saves a PNG of the sky, the screen's size, and no request carries it anywhere;
 *   4c. MUSIC (step 6): with the bar playing a tone made here, MUSIC 100 lights more of the sky than MUSIC 0; paused, it rests;
 *   4a'. CLOSE UP (STARFIELDPLUS-2 step 3): a big sun on the screen still runs at a smooth frame rate;
 *   4b. RUSH: still fills the view after a long flight, and what it costs (how many cells change against a drift is told);
 *   4d. PAN, ZOOM AND FOLLOW (R1130-41): out in the open a drag that starts on a sun moves the whole sky (it pans) and starts
 *       no visit; SHIFT and the same drag moves that one system only; a click on a sun follows it, and it is still followed
 *       seconds later; the wheel rolled in over a sun flies to it, rolled out far enough goes back to FREE FLIGHT;
 *   4e. THE ORBIT LAYERS (STARFIELD DESCENT push 3): a MAN-MADE switch, off at first; on, at a planet followed, the sky goes
 *       on drawing; it is saved, still on after a reload, and off again goes back to the default (what it draws, cell for
 *       cell, is Temp/check-starfieldplus-descent.cjs's: a browser's sky can't be held still) (--skip layers);
 *   4f. INTO THE AIR (STARFIELD DESCENT push 4): at a planet followed, the wheel (the = key) rolls on past SKYLINE into its
 *       air; ESC then climbs back up and stays on the planet, and only the next ESC leaves (--skip air);
 *   4g. CLIMATE AND WEATHER (STARFIELD DESCENT push 5): the system visited keeps its planets' weather in the thread; at a
 *       planet followed, at SKYLINE and down in the air, the sky goes on at speed with the clouds drawn, and no page errors
 *       (whether the weather comes from the planet, moves and is no loop is Temp/check-starfieldplus-descent.cjs's: a
 *       browser's sky can't be held still) (--skip weather);
 *   4h. THE SKY (STARFIELD DESCENT push 6): down in a planet's air with MAN-MADE on, the sky goes on at speed with its
 *       lights (lightning, meteors, glints, contrails, missile trails), things move with the sky held still, no page errors
 *       (where each light goes and why is Temp/check-starfieldplus-descent.cjs's) (--skip sky);
 *   4i. THE 7a SWEEP, B3 (2026-12-06): at 1366x768 and 1920x1080, down at the bottom of a planet's air, a drag up the bare
 *       desk tips the orbit under the planet past pitch +0.6, and the horizon stays on the screen while it is held and after
 *       (--skip sweep);
 *   4j. SKY SOUND (R1205-18; CYCLICAL OMEGA only since 2026-12-06): STARFIELDPLUS costs nothing for it: given a skysound
 *       value, down in a planet's air, no readings in its meters, the page part draws nothing and no sound engine is made
 *       by anything, before and after a real press (--skip sound);
 *   4k. TERRAIN ON OMEGA (R1206-09 H2-H4, 2026-12-07; CYCLICAL OMEGA's galaxies only): the drive alone turns
 *       `features.terrain` on for one OMEGA galaxy (`__debaserDriveTerrain` set in the sky's thread, read only by sim.ts's
 *       driveTerrain; nothing shipped sets it). Dived into a galaxy, a rocky planet followed: the wheel (=) hands the view to
 *       the terrain camera under 2.4 radii, goes on through SKY to TERRAIN; a drag, a SHIFT drag and an arrow move it there;
 *       ESC climbs back out to the orbit and the next ESC leaves. Then, in a planet's air, every window hidden and shown again
 *       (html[data-sandbox], SANDBOX's own rule): two ESCs still leave the air (coordinator-1206's fix of CYCLICAL's ESC quirk). Frames of each
 *       stage, the sky alone, in Temp/browse/starfieldplus-terrain/ for TERRAIN to judge (--skip terrain).
 *   4l. SKY SOUND ON OMEGA (2026-12-07): OMEGA's knob at 60, the same drive switch, all by script down to the terrain
 *       camera's floor: the wind is in the meters and the sound waits, silent; one real press and it plays; the tab hidden,
 *       every node stopped, shown, it plays; ESC out of the air, silent within a second of nothing heard (--skip omegasound).
 *   5. reduced motion: a still frame that a press does not move; 390 wide: no sideways scroll; no page errors.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { readPng } = require('./png-read.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3217';
const SHOTS = args.includes('--shots') ? join('Temp', 'browse', 'starfieldplus') : null;
const NOTHREAD = args.includes('--nothread');
/**
 * `--skip music,galaxy,warp,pan,powers,layers,air,weather,sky,sweep,sound`: parts left out, to save time. R1204-08 (2026-12-05; RUSH's
 * counts against the drift are told, not held, see RUSH): a green run with none. The counts that drifted were read on a
 * sky still turning (LOOK AROUND), twinkling or drifting, the warp's press could land on a far star (a flight since R1201-14),
 * the wheel still expected to leave the sun (NEVER LOST keeps it), SUN could be pressed beside a sun (it merges into it), and
 * SHIFT's drag could start on no sun. Each is held still, aimed or waited for now. Then, on a busy SERVER: the warp was read
 * on its tail (now 450 to 1050 ms after the press, while at full speed), a drag read before it was drawn (now 800 ms on),
 * the click and the wheel landed on patches that are not suns (now up to five, each told), and NOVA was counted on top of
 * a shower losing planets (now from a CLEAR).
 */
const SKIP = args.includes('--skip') ? args[args.indexOf('--skip') + 1].split(',') : [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const WINDOW = '[data-dock-window="aquarium"]';
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

/** A four-second tone (a low, a middle and a high note), for the bar to play and its sound graph to hear. */
function toneWav(seconds = 4, rate = 22050) {
  const samples = seconds * rate;
  const data = Buffer.alloc(44 + samples * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    const t = i / rate;
    const v = 0.4 * Math.sin(2 * Math.PI * 110 * t) + 0.3 * Math.sin(2 * Math.PI * 660 * t) + 0.25 * Math.sin(2 * Math.PI * 3520 * t);
    data.writeInt16LE(Math.round(v * 32000), 44 + i * 2);
  }
  return data;
}
const TONE_PATH = '/drive-audio/love-buzz-20260925195523.wav';
/** Puts one song (the tone) on the browser's own mock shelf, as scripts/drive-sound-graph.cjs does. */
const SHELF = `
  try {
    localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [{ id: 'drive/love-buzz', title: 'LOVE BUZZ - UPLOAD TEST',
      credit: 'sweden', kind: 'UPLOADED TO THE SHELF', src: location.origin + '${TONE_PATH}', length: '0:04', tags: [], folderPath: 'UPLOAD TEST', shelf: 'bucket' }] }));
  } catch (error) {}
`;

// `at` (TERRAIN ON OMEGA): the page and the sky's thread see the clock moved to this moment, as scripts/drive-cyclical.cjs does.
const shiftClock = (at) => {
  const real = Date.now.bind(Date);
  const by = at - real();
  Date.now = () => real() + by;
};
async function open(browser, { width = 1920, height = 1080, backdrop = 'starfieldplus', motion, music = false, scene = null, countAudio = false, honestPress = false, at } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion });
  if (at !== undefined) {
    await context.addInitScript(shiftClock, at);
    context.on('page', (opened) => opened.on('worker', (worker) => worker.evaluate(shiftClock, at).catch(() => {})));
  }
  // countAudio (SKY SOUND): every sound engine the page makes is counted in window.__audioContexts.
  if (countAudio) {
    await context.addInitScript(() => {
      window.__audioContexts = 0;
      const Made = window.AudioContext;
      if (typeof Made !== 'function') return;
      window.AudioContext = class extends Made {
        constructor(...args) {
          super(...args);
          window.__audioContexts += 1;
        }
      };
    });
  }
  // honestPress (SKY SOUND ON OMEGA): this browser counts the page pressed from the moment it opens (every script the drive
  // runs on the page goes as a gesture), so the page is told the truth instead: pressed only once a real (trusted) key or
  // click has reached it, as a visitor's browser says.
  if (honestPress) {
    await context.addInitScript(() => {
      let real = false;
      const mark = (event) => {
        if (event.isTrusted) real = true;
      };
      window.addEventListener('pointerdown', mark, true);
      window.addEventListener('keydown', mark, true);
      Object.defineProperty(Navigator.prototype, 'userActivation', { configurable: true, get: () => ({ hasBeenActive: real, isActive: real }) });
    });
  }
  // --nothread: no OffscreenCanvas, so STARFIELDPLUS runs on the page (the fallback where a browser cannot hand a canvas over).
  if (NOTHREAD) await context.addInitScript('delete HTMLCanvasElement.prototype.transferControlToOffscreen;');
  await context.addInitScript((kept) => {
    try {
      if (!sessionStorage.getItem('seeded')) {
        for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    } catch (error) {
      // No storage: the run fails on what it expects next.
    }
  }, { 'debaser.site.backdrop.v3': backdrop, ...(scene === null ? {} : { [`debaser.site.backdrop.${backdrop}.v1`]: JSON.stringify(scene) }) });
  // Nothing may reach the live database from here.
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  if (music) {
    const tone = toneWav();
    await context.route(`**${TONE_PATH}`, (route) => route.fulfill({ status: 200, body: tone, headers: { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'none' } }));
    await context.addInitScript(SHELF);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  if (backdrop !== 'tile') await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await sleep(2500);
  return { context, page, errors };
}

const shot = async (page, name) => {
  if (SHOTS === null) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
};

/**
 * The sky's cells now, read off the screen and left in the page as `window.__grab` ({ w, h, cells }), packed as the canvas's
 * own getImageData packs them (red in the low byte): everything but the background see-through for the moment of the picture
 * (`./backdrop-pixels.cjs`), each cell read at its middle. Returns undefined, so `(await grab(page)) ?? ...` reads on after it.
 */
let grabs = 0;
/** Everything but the background see-through; returns where the sky's grid lies on the screen. */
const peek = (page) =>
  page.evaluate(() => {
    const canvas = document.querySelector('.backdrop-canvas');
    const rect = canvas.getBoundingClientRect();
    const cell = Number(canvas.dataset.cell);
    for (let at = canvas; at !== null; at = at.parentElement) at.setAttribute('data-peek-keep', '');
    const style = document.createElement('style');
    style.id = 'backdrop-peek';
    style.textContent = 'body *:not([data-peek-keep]) { opacity: 0 !important; transition: none !important; animation: none !important; }';
    document.head.appendChild(style);
    return { cell, left: rect.left, top: rect.top, vw: window.innerWidth, vh: window.innerHeight };
  });
const unpeek = (page) =>
  page.evaluate(() => {
    document.getElementById('backdrop-peek')?.remove();
    for (const kept of document.querySelectorAll('[data-peek-keep]')) kept.removeAttribute('data-peek-keep');
  });
/** A PNG of the screen (a file) as the sky's cells, each read at its middle and packed as getImageData packs them. */
function cellsOf(file, where) {
  const shot = readPng(file);
  if (shot.error) throw new Error(`could not read ${file}: ${shot.error}`);
  const { cell, left, top } = where;
  if (!(cell > 0)) throw new Error('the background canvas has no data-cell');
  const w = Math.max(1, Math.ceil(where.vw / cell));
  const h = Math.max(1, Math.ceil(where.vh / cell));
  const cells = new Uint32Array(w * h);
  for (let gy = 0; gy < h; gy += 1) {
    const y = Math.min(shot.height - 1, Math.floor(top + gy * cell + cell / 2));
    for (let gx = 0; gx < w; gx += 1) {
      const x = Math.min(shot.width - 1, Math.floor(left + gx * cell + cell / 2));
      const at = (y * shot.width + x) * shot.channels;
      cells[gy * w + gx] = ((255 << 24) | (shot.pixels[at + 2] << 16) | (shot.pixels[at + 1] << 8) | shot.pixels[at]) >>> 0;
    }
  }
  return { w, h, cells };
}
/** Cells read in Node into the page, as `window.__grab` or (with a name) `window.__kept[name]`. */
const put = (page, { w, h, cells }, name = null) =>
  page.evaluate(({ w, h, packed, name }) => {
    const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
    const read = { w, h, cells: new Uint32Array(bytes.buffer) };
    if (name === null) window.__grab = read;
    else {
      window.__kept = window.__kept ?? {};
      window.__kept[name] = read;
    }
  }, { w, h, packed: Buffer.from(cells.buffer).toString('base64'), name });
async function grab(page) {
  const where = await peek(page);
  const file = join('Temp', 'browse', `starfieldplus-grab-${grabs++ % 2}.png`);
  fs.mkdirSync(join('Temp', 'browse'), { recursive: true });
  try {
    await page.screenshot({ path: file });
  } finally {
    await unpeek(page);
  }
  await put(page, cellsOf(file, where));
  return undefined;
}

/** The sky's cells now, kept in the page under a name. */
const keep = async (page, name) => {
  await grab(page);
  await page.evaluate((as) => {
    window.__kept = window.__kept ?? {};
    window.__kept[as] = { w: window.__grab.w, h: window.__grab.h, cells: window.__grab.cells.slice(0) };
  }, name);
};
/**
 * Two pictures a couple of frames apart (a quarter second apart, a dense sky changes almost everywhere either way). A
 * screenshot takes longer than a frame, so they come from the browser's own stream of frames as it paints them (DevTools'
 * screencast, as PNG: not a colour lost), two frames apart. Returns how far apart they were, in ms.
 * `one`: the two nearest together the stream sent (about one frame): for RUSH against a drift, read at the same gap. Two
 * frames of a busy drift already change most of what moves, and the stream's pairs fall 17 ms apart on the page and 33 on the
 * thread (both draw 60 a second, measured 2026-12-04): RUSH could not stand out of a two-frame drift on the thread.
 */
/**
 * `act` (the warp, R1204-08): the stream is started first and `act` run once it flows; the pair is then two frames two apart,
 * both from `from` to `to` ms after `act` began. A warp jump runs at full speed only from 0.35 to 1.1 s after the press and
 * eases off to nothing at 2 s, and the pair read after a fixed wait began 1259 and 1369 ms after the click on a busy SERVER
 * (2026-12-05): the tail of the jump, 1.36 times a drift in one of the two.
 */
const keepPair = async (page, a, b, one = false, act = null) => {
  const want = one ? 12 : 8;
  const where = await peek(page);
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let actAt = null;
  const inWindow = () => (actAt === null ? [] : frames.filter((f) => f.metadata.timestamp * 1000 >= actAt + act.from && f.metadata.timestamp * 1000 <= actAt + act.to));
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`the screencast gave ${frames.length} frames in 15 s`)), 15000);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      cdp.on('Page.screencastFrame', (frame) => {
        cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => undefined);
        frames.push(frame);
        if (act === null) {
          if (frames.length === want) done();
          return;
        }
        if (frames.length === (act.span ? 6 : 3) && actAt === null) {
          actAt = Date.now();
          act.run().catch(reject);
        }
        if (actAt !== null && frame.metadata.timestamp * 1000 > actAt + act.to) done();
      });
      cdp.send('Page.startScreencast', { format: 'png', maxWidth: where.vw, maxHeight: where.vh, everyNthFrame: 1 }).catch(reject);
    });
  } finally {
    await cdp.send('Page.stopScreencast').catch(() => undefined);
    await cdp.detach().catch(() => undefined);
    await unpeek(page);
  }
  // The first few may still be the screen from before the peek: the last three, the first and last of them (50 to 80 ms
  // apart as the stream goes, where the canvas's own reading was two frames: a warp read this way still stands out, RUSH
  // against a drift does not always).
  let [first, second] = [frames[5], frames[7]];
  if (act !== null && act.span) {
    // `span`: the last frame before `act` against the last frame up to `to` ms after it (an exact window, whatever a
    // screenshot costs on a busy machine). Its act waits for the sixth frame, so the one before it is past the peek.
    const before = frames.filter((f) => f.metadata.timestamp * 1000 < actAt).pop();
    const after = frames.filter((f) => f.metadata.timestamp * 1000 <= actAt + act.to).pop();
    if (before === undefined || after === undefined || after === before) throw new Error(`no frames either side of the act (${frames.length} in all)`);
    [first, second] = [before, after];
    keepPair.after = Math.round(after.metadata.timestamp * 1000 - actAt);
  } else if (act !== null) {
    const fit = inWindow();
    // Two frames apart where the stream allows; on a loaded machine its frames came 217 to 367 ms apart (2026-12-05), so the
    // first and last of the window then (weighed per millisecond all the same).
    if (fit.length < 2) throw new Error(`only ${fit.length} frames came ${act.from} to ${act.to} ms after the press (${frames.length} in all)`);
    [first, second] = [fit[0], fit[Math.min(2, fit.length - 1)]];
    keepPair.after = Math.round(first.metadata.timestamp * 1000 - actAt);
  }
  if (one) {
    let best = Infinity;
    for (let i = 4; i + 1 < frames.length; i += 1) {
      const gap = frames[i + 1].metadata.timestamp - frames[i].metadata.timestamp;
      if (gap > 0.01 && gap < best) [best, first, second] = [gap, frames[i], frames[i + 1]];
    }
  }
  fs.mkdirSync(join('Temp', 'browse'), { recursive: true });
  for (const [frame, name] of [[first, a], [second, b]]) {
    const file = join('Temp', 'browse', `starfieldplus-pair-${name}.png`);
    fs.writeFileSync(file, Buffer.from(frame.data, 'base64'));
    if (frame.metadata.deviceWidth !== where.vw) throw new Error(`a screencast frame ${frame.metadata.deviceWidth} wide, the screen ${where.vw}`);
    await put(page, cellsOf(file, where), name);
  }
  return Math.round((second.metadata.timestamp - first.metadata.timestamp) * 1000);
};
/**
 * THE 7a SWEEP, B3, in the cells kept as `name`: how alike the top tenth of the screen and its bottom tenth are in colour (the overlap of their colour shares, 0 to 1): near 1
 * when the view looks straight down and the screen is all ground, near 0 when the top is sky over a horizon. (Colours
 * merely missing from the ground were the first try: a pale or sepia air shares tones with the ground, and a slanted horizon
 * puts sky in the bottom third.)
 */
const topLikeBottom = (page, name) =>
  page.evaluate((as) => {
    const { w, h, cells } = window.__kept[as];
    const tenth = Math.max(1, Math.floor(h / 10));
    const share = (from) => {
      const counts = new Map();
      for (let i = from * w; i < (from + tenth) * w; i += 1) counts.set(cells[i], (counts.get(cells[i]) ?? 0) + 1);
      return counts;
    };
    const [top, bottom] = [share(0), share(h - tenth)];
    let alike = 0;
    for (const [colour, count] of top) alike += Math.min(count, bottom.get(colour) ?? 0);
    return alike / (tenth * w);
  }, name);
const differ = (page, a, b) =>
  page.evaluate(([first, second]) => {
    const [one, two] = [window.__kept[first], window.__kept[second]];
    let all = 0;
    for (let i = 0; i < one.cells.length; i += 1) if (one.cells[i] !== two.cells[i]) all += 1;
    return all;
  }, [a, b]);
/** Cells that came or went (lit in one picture, bare in the other): twinkle recolours stars every frame, motion moves them. */
const shifted = (page, a, b) =>
  page.evaluate(([first, second]) => {
    const [one, two] = [window.__kept[first].cells, window.__kept[second].cells];
    const counts = new Map();
    for (const c of one) counts.set(c, (counts.get(c) ?? 0) + 1);
    const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    let all = 0;
    for (let i = 0; i < one.length; i += 1) if ((one[i] === ground) !== (two[i] === ground)) all += 1;
    return all;
  }, [a, b]);
/** How many cells are lit, and how many different colours there are among them. */
const census = (page, name) =>
  page.evaluate((as) => {
    const { cells } = window.__kept[as];
    const counts = new Map();
    for (const c of cells) counts.set(c, (counts.get(c) ?? 0) + 1);
    const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    return { lit: cells.length - counts.get(ground), colours: counts.size - 1 };
  }, name);

/**
 * The densest few dots of sky on the bare desk (a sun and its glow), as a point on the screen, or null. Only where a press
 * counts: on the desk, not on a window. `skip` leaves out a box round a point already used, or round each of a list of them
 * (R1204-08: the one just tried only, the search went back and forth between two patches and found no sun to SHIFT).
 */
/** How lit the brightest 5x5 cells within `radius` CSS pixels of a point are (25: a sun's disc there), black and ground not lit. */
const litNear = async (page, at, radius) =>
  (await grab(page)) ??
  page.evaluate(({ at, radius }) => {
    const { w, h, cells } = window.__grab;
    const counts = new Map();
    for (const c of cells) counts.set(c, (counts.get(c) ?? 0) + 1);
    const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    const dark = (c) => c === ground || (c & 0xffffff) === 0;
    const scale = window.innerWidth / w;
    const [cx, cy, r] = [at.x / scale, at.y / scale, radius / scale];
    let best = 0;
    for (let y = Math.max(2, Math.floor(cy - r)); y < Math.min(h - 2, cy + r); y += 1) {
      for (let x = Math.max(2, Math.floor(cx - r)); x < Math.min(w - 2, cx + r); x += 1) {
        let lit = 0;
        for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (!dark(cells[(y + dy) * w + x + dx])) lit += 1;
        best = Math.max(best, lit);
      }
    }
    return best;
  }, { at, radius });

/** The middle of the lit patch round a point (a sun's middle), in CSS pixels; null when that is not on the bare desk. */
const sunMiddle = async (page, at) =>
  (await grab(page)) ??
  page.evaluate((at) => {
    const { w, h, cells } = window.__grab;
    const counts = new Map();
    for (const c of cells) counts.set(c, (counts.get(c) ?? 0) + 1);
    const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    const dark = (c) => c === ground || (c & 0xffffff) === 0;
    const scale = window.innerWidth / w;
    let [cx, cy] = [at.x / scale, at.y / scale];
    for (let round = 0; round < 3; round += 1) {
      let [sx, sy, n] = [0, 0, 0];
      for (let y = Math.max(0, Math.floor(cy - 6)); y <= Math.min(h - 1, cy + 6); y += 1) {
        for (let x = Math.max(0, Math.floor(cx - 6)); x <= Math.min(w - 1, cx + 6); x += 1) {
          if (!dark(cells[y * w + x])) [sx, sy, n] = [sx + x + 0.5, sy + y + 0.5, n + 1];
        }
      }
      if (n === 0) return null;
      [cx, cy] = [sx / n, sy / n];
    }
    const [px, py] = [cx * scale, cy * scale];
    const under = document.elementFromPoint(px, py);
    if (under === null || under.closest('[data-site-window="desk"]') === null || under.closest('[data-site-window="frame"]') !== null) return null;
    return { x: px, y: py };
  }, at);

/**
 * The brightest 5 x 5 patch of the bare desk (R1204-08): a sun is the brightest thing drawn. By lit cells alone the first
 * patch with all 25 lit won, the top-left-most planet five cells wide as much as a sun, and one run's SHIFT tried five that
 * were none (2026-12-05). `skip`: patches already tried, kept 160 px clear of.
 */
const densest = async (page, skip = null) =>
  (await grab(page)) ??
  page.evaluate((avoid) => {
    const { w, h, cells } = window.__grab;
    const counts = new Map();
    for (const c of cells) counts.set(c, (counts.get(c) ?? 0) + 1);
    const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    // A black hole's disc is black: never a sun (STARFIELDPLUS-3 step 2).
    const dark = (c) => c === ground || (c & 0xffffff) === 0;
    const scale = window.innerWidth / w;
    let best = null;
    for (let y = 4; y < h - 4; y += 1) {
      for (let x = 4; x < w - 4; x += 1) {
        if (dark(cells[y * w + x])) continue;
        let [lit, shine] = [0, 0];
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            const c = cells[(y + dy) * w + x + dx];
            if (dark(c)) continue;
            lit += 1;
            shine += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
          }
        }
        if (best !== null && shine <= best.shine) continue;
        const [cx, cy] = [(x + 0.5) * scale, (y + 0.5) * scale];
        if ((Array.isArray(avoid) ? avoid : avoid === null ? [] : [avoid]).some((a) => Math.abs(cx - a.x) < 160 && Math.abs(cy - a.y) < 160)) continue;
        const under = document.elementFromPoint(cx, cy);
        if (under === null || under.closest('[data-site-window="desk"]') === null || under.closest('[data-site-window="frame"]') !== null) continue;
        best = { x: cx, y: cy, lit, shine };
      }
    }
    return best;
  }, skip);

/**
 * The emptiest spot of bare desk left of `right` (CSS pixels): the fewest lit cells within 5 cells of it. A press there is a
 * warp jump; since R1201-14 step 2 a press within 3 cells of a far coloured star flies to its system instead (R1204-08: the
 * drive's fixed spot hit one, so its "warp" was a flight, and RUSH and FREE FLIGHT after it were read in a visit).
 */
const emptiest = async (page, right) =>
  (await grab(page)) ??
  page.evaluate((right) => {
    const { w, h, cells } = window.__grab;
    const counts = new Map();
    for (const c of cells) counts.set(c, (counts.get(c) ?? 0) + 1);
    const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    const scale = window.innerWidth / w;
    let best = null;
    for (let y = 40; y < h - 40; y += 2) {
      for (let x = 8; x < Math.min(w - 8, right / scale - 8); x += 2) {
        let lit = 0;
        for (let dy = -5; dy <= 5; dy += 1) for (let dx = -5; dx <= 5; dx += 1) if (cells[(y + dy) * w + x + dx] !== ground) lit += 1;
        if (best !== null && lit >= best.lit) continue;
        const [cx, cy] = [(x + 0.5) * scale, (y + 0.5) * scale];
        const under = document.elementFromPoint(cx, cy);
        if (under === null || under.closest('[data-site-window="desk"]') === null || under.closest('[data-site-window="frame"]') !== null) continue;
        best = { x: cx, y: cy, lit };
      }
    }
    return best;
  }, right);

/** Frames a second and the main thread's busy share over a few seconds (Chrome's own counters). */
async function cost(page, seconds = 5) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const before = await metric();
  const frames = await page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const gaps = [];
        let last = performance.now();
        const end = last + ms;
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          if (now < end) requestAnimationFrame(tick);
          else resolve(gaps);
        };
        requestAnimationFrame(tick);
      }),
    seconds * 1000,
  );
  const after = await metric();
  const busy = ((after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp)) * 1000;
  const script = ((after.ScriptDuration - before.ScriptDuration) / (after.Timestamp - before.Timestamp)) * 1000;
  frames.sort((a, b) => a - b);
  const mean = frames.reduce((s, g) => s + g, 0) / frames.length;
  await cdp.detach();
  return { fps: 1000 / mean, p95: frames[Math.floor(frames.length * 0.95)], busy, script };
}

/**
 * 4k. TERRAIN ON OMEGA (R1206-09 H2-H4; coordinator-1206: "Give the drive alone a way to turn features.terrain on for one
 * OMEGA galaxy state ... Then send TERRAIN the hand-over frame and the frames of each stage"; and "hide and show every window,
 * then two ESCs leave the air"). The thread is read through `__debaserDriveSeen` (sim.ts's driveSeen): the terrain camera's
 * distance from the planet's middle in radii (`away`, null while the orbit view holds), its pose, and the planet followed.
 * What it draws, cell for cell, and the hand-over's pose are Temp/check-starfieldplus-descent.cjs's.
 */
async function terrainOnOmega(browser) {
  console.log('TERRAIN ON OMEGA (R1206-09 H2-H4)');
  const FRAMES = join('Temp', 'browse', 'starfieldplus-terrain');
  fs.mkdirSync(FRAMES, { recursive: true });
  // A moment with the web well formed (as drive-cyclical's dive): the next cycle, a little after the middle of DARK MATTER.
  const { execFileSync } = require('node:child_process');
  const OUT = join('Temp', 'starfieldplus-drive-out');
  execFileSync(process.execPath, [join('node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
  const C = require(join(process.cwd(), OUT, 'cycle.js'));
  const webbed = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.3) * 60 * 60_000;
  const { context, page, errors } = await open(browser, { width: 1366, height: 768, backdrop: 'cyclical', at: webbed });
  const sheet = async () => {
    if ((await page.locator(WINDOW).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
  };
  const shut = async () => {
    await page.keyboard.press('Escape');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
    await sleep(300);
  };
  const sky = async (key) => {
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.keyboard.press(key);
  };
  const meter = async () => {
    await sheet();
    const text = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
    await shut();
    return text;
  };
  const knob = async (id, wait) => {
    await sheet();
    await page.locator(`${WINDOW} [data-backdrop-knob="${id}"]`).click();
    await sleep(wait);
    await shut();
  };
  // The thread's own word, from whichever worker runs the sky.
  // Asked a few times (a worker mid-restart answers nothing); `null` only before the switch has reached a galaxy.
  const seen = async (needed = true) => {
    for (let tries = 0; tries < 10; tries += 1) {
      for (const worker of page.workers()) {
        const value = await worker.evaluate(() => globalThis.__debaserDriveSeen ?? null).catch(() => null);
        if (value !== null && value.steps > 0) return value;
      }
      await sleep(200);
    }
    assert.ok(!needed, 'the sky\'s thread answers the drive (__debaserDriveSeen, filled each step once the switch reached a galaxy)');
    return null;
  };
  const frame = async (name) => {
    await peek(page);
    await page.screenshot({ path: join(FRAMES, `${name}.png`) });
    await unpeek(page);
  };
  const inside = (text) => /SYSTEMS IN VIEW/.test(text);
  // The switch, set in every worker before the dive (spent by the first OMEGA galaxy made).
  for (const worker of page.workers()) {
    await worker.evaluate(() => {
      globalThis.__debaserDriveTerrain = true;
      globalThis.__debaserDriveSeen = {};
    }).catch(() => {});
  }
  for (let n = 0; n < 14; n += 1) {
    await sky('=');
    await sleep(80);
  }
  await sleep(1500);
  let at = await meter();
  for (let tries = 0; tries < 8 && !inside(at); tries += 1) {
    await sky('ArrowLeft');
    await sleep(300);
    await sky('=');
    await sleep(1800);
    at = await meter();
  }
  assert.ok(inside(at), `dived into a galaxy (${at.slice(0, 100)})`);
  // A rocky planet with air: NEAREST, then FOLLOW on round the planets until the terrain could take one.
  await knob('nearest', 5000);
  let now = null;
  for (let n = 0; n < 10 && !(now?.can === true); n += 1) {
    await knob('follow', 3500);
    now = await seen(false);
    if (n === 4 && !(now?.can === true)) await knob('next', 6000);
  }
  assert.ok(now !== null, 'the drive switch reached the galaxy (the thread fills __debaserDriveSeen with features.terrain on)');
  assert.ok(now.can === true, `a planet the terrain can take is followed (${JSON.stringify(now)})`);
  const planet = (await meter()).match(/AT .*?, PLANET \d+/)?.[0] ?? '(no planet line)';
  // Round to the day side first (TERRAIN, 2026-12-07: the night ground is drawn dark by design; the scenes are by day or at
  // dusk): the orbit turned with the arrow until the camera is well over the sunny side.
  let turns = 0;
  for (; turns < 60 && !((now.day ?? 1) > 0.6); turns += 1) {
    await sky('ArrowLeft');
    await sleep(250);
    now = await seen();
  }
  await sleep(1500);
  now = await seen();
  const dayAt = now.day;
  // Down, a notch at a time, until the terrain camera has the view.
  let notches = 0;
  for (; notches < 40 && now.away === null; notches += 1) {
    await frame('1-orbit-last');
    await sky('=');
    await sleep(400);
    now = await seen();
  }
  assert.ok(now.away !== null && now.away > 1.5 && now.away < 2.4, `the wheel hands the view to the terrain camera under 2.4 radii (${now.away} after ${notches} notches)`);
  const handAway = now.away;
  await frame('2-hand-over');
  const stages = [['3-sky', 1.1], ['4-terrain', 1.01]];
  const reached = {};
  for (const [name, under] of stages) {
    for (let n = 0; n < 40 && now.away !== null && now.away >= under; n += 1) {
      await sky('=');
      await sleep(350);
      now = await seen();
    }
    await sleep(1500);
    now = await seen();
    assert.ok(now.away !== null && now.away < under, `${name}: the terrain camera goes on down under ${under} radii (${now.away})`);
    reached[name] = now.away;
    await frame(name);
  }
  // Input down here: a drag over the ground holds it and moves the camera; SHIFT and a drag turns; an arrow pans.
  const pose = async () => (await seen()).camera;
  const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  // A press counts on the bare desk only (runtime.ts onBareBackground): a column of it beside the site's window, as the sweep finds one.
  const deskY = 560;
  const deskX = await page.evaluate((ys) => {
    for (let x = 30; x < window.innerWidth - 30; x += 20) {
      const bare = ys.every((y) => {
        const under = document.elementFromPoint(x, y);
        return under !== null && under.closest('[data-site-window="desk"]') !== null && under.closest('[data-site-window="frame"]') === null;
      });
      if (bare) return x;
    }
    return null;
  }, [deskY - 100, deskY]);
  assert.ok(deskX !== null, 'a column of bare desk to press on');
  let before = await pose();
  await page.mouse.move(deskX, deskY);
  await page.mouse.down();
  await sleep(150);
  const held = (await pose()).held;
  for (let n = 1; n <= 8; n += 1) {
    await page.mouse.move(deskX + n * 2, deskY - n * 12);
    await sleep(40);
  }
  await page.mouse.up();
  await sleep(800);
  let after = await pose();
  assert.ok(held === true && gap(before.g, after.g) > 1e-5, `a drag holds the ground and moves the camera over it (held ${held}, the ground point moved ${gap(before.g, after.g).toExponential(2)})`);
  before = after;
  await page.keyboard.down('Shift');
  await page.mouse.move(deskX, deskY);
  await page.mouse.down();
  for (let n = 1; n <= 8; n += 1) {
    await page.mouse.move(deskX + n * 25, deskY);
    await sleep(40);
  }
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await sleep(800);
  after = await pose();
  assert.ok(gap(before.t, after.t) > 1e-3, `SHIFT and a drag turns the heading (${gap(before.t, after.t).toExponential(2)})`);
  before = after;
  await sky('ArrowUp');
  await sleep(800);
  after = await pose();
  assert.ok(gap(before.g, after.g) > 1e-5, `an arrow pans over the ground (${gap(before.g, after.g).toExponential(2)})`);
  now = await seen();
  assert.ok(now.away !== null, `the terrain camera still holds the view after the input (${now.away})`);
  // ESC climbs back up; the orbit takes the view back at 2.4 radii, still on the planet; the next ESC leaves.
  await sky('Escape');
  for (let n = 0; n < 40 && (await seen()).away !== null; n += 1) await sleep(250);
  now = await seen();
  assert.ok(now.away === null && now.planet >= 0, `ESC climbs back out to the orbit view, still on the planet (${JSON.stringify({ away: now.away, planet: now.planet })})`);
  await sleep(1000);
  await frame('5-back-out');
  await sky('Escape');
  await sleep(3000);
  at = await meter();
  assert.ok(inside(at) && /FREE FLIGHT/.test(at), `the next ESC leaves the visit (${at.slice(0, 100)})`);
  // The ESC quirk (CYCLICAL's drive, coordinator-1206's fix): a planet's air, every window hidden and shown again, two ESCs leave.
  await knob('nearest', 5000);
  await knob('follow', 3500);
  // On round its planets until one the terrain cannot take (its air is the older view's); FOLLOW's round goes by the sun, where
  // there is no planet at all. All of them the terrain's: the first planet again.
  for (let n = 0; n < 7 && ((await seen()).can === true || (await seen()).planet < 0); n += 1) await knob('follow', 3500);
  for (let n = 0; n < 2 && (await seen()).planet < 0; n += 1) await knob('follow', 3500);
  now = await seen();
  const airy = now.can !== true;
  for (let n = 0; n < 24; n += 1) {
    await sky('=');
    await sleep(150);
  }
  await sleep(4000);
  // Every window put away by the site's own rule for SANDBOX (html[data-sandbox], as drive-cyclical's pictures do: the
  // visit's spot glides to the whole screen's middle), then back: the move CYCLICAL's drive found the quirk with.
  await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
  await sleep(2500);
  await page.evaluate(() => document.documentElement.removeAttribute('data-sandbox'));
  await sleep(2500);
  const down = await meter();
  assert.ok(/, PLANET \d+/.test(down), `down at a planet with the windows back (${down.slice(0, 100)})`);
  await sky('Escape');
  await sleep(5000);
  await sky('Escape');
  await sleep(3000);
  at = await meter();
  assert.ok(inside(at) && /FREE FLIGHT/.test(at), `every window hidden and shown again, two ESCs leave the ${airy ? 'air' : 'terrain'} (${at.slice(0, 100)})`);
  assert.deepEqual(errors, [], 'no page errors (TERRAIN ON OMEGA)');
  await context.close();
  const line = `TERRAIN ON OMEGA: ${planet}; turned to the day side (${dayAt?.toFixed(2)} after ${turns} arrows); handed over at ${handAway.toFixed(3)} radii after ${notches} notches; SKY ${reached['3-sky'].toFixed(4)}, TERRAIN ${reached['4-terrain'].toFixed(4)}; drag, SHIFT turn and arrow moved it; ESC out to the orbit, the next ESC left; windows hidden and shown, two ESCs left the ${airy ? 'air' : 'terrain'}; frames in ${FRAMES}`;
  console.log(`      ${line}`);
  pass(line);
}

// 4l. SKY SOUND ON OMEGA, under the terrain camera (coordinator-1206: "Down in the air is the whole point of it").
async function skySoundOnOmega(browser) {
  console.log('SKY SOUND ON OMEGA (R1205-18, under TERRAIN\'s camera)');
  const { execFileSync } = require('node:child_process');
  const OUT = join('Temp', 'starfieldplus-drive-out');
  execFileSync(process.execPath, [join('node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
  const C = require(join(process.cwd(), OUT, 'cycle.js'));
  const webbed = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.3) * 60 * 60_000;
  // OMEGA's knob up (its default is 0: silent).
  const { context, page, errors } = await open(browser, { width: 1366, height: 768, backdrop: 'cyclical', at: webbed, countAudio: true, honestPress: true, scene: { skysound: 60, _d: 2 } });
  // Until the one real press, everything is done by script (clicks by script, the sky's keys as script events): a browser
  // counts none of that as a press, so the sound must wait.
  // Sent at the page's body and bubbling up, as a real key with nothing focused: the sky takes keys aimed at the body only
  // (CanvasBackdrop's keyDown), and OMEGA's window shuts on the ESC as it passes the document, before the sky's own.
  const scriptKey = (key) => page.evaluate((k) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })), key);
  const scriptClick = (selector) => page.evaluate((sel) => document.querySelector(sel).click(), selector);
  const mark = () =>
    page.evaluate(() => {
      const el = document.querySelector('[data-sky-sound]');
      return el === null ? null : { state: el.dataset.skySound, level: Number(el.dataset.skySoundLevel), nodes: el.dataset.skySoundNodes, pressed: navigator.userActivation?.hasBeenActive ?? null };
    });
  const meter = async () => {
    if ((await page.locator(WINDOW).count()) === 0) await scriptClick('[data-backdrop-key]');
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    await sleep(1200);
    const text = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
    await scriptKey('Escape');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
    await sleep(300);
    return text;
  };
  const knob = async (id, wait) => {
    if ((await page.locator(WINDOW).count()) === 0) await scriptClick('[data-backdrop-key]');
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    await scriptClick(`${WINDOW} [data-backdrop-knob="${id}"]`);
    await sleep(wait);
    await scriptKey('Escape');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
    await sleep(300);
  };
  const seen = async () => {
    for (let tries = 0; tries < 10; tries += 1) {
      for (const worker of page.workers()) {
        const value = await worker.evaluate(() => globalThis.__debaserDriveSeen ?? null).catch(() => null);
        if (value !== null && value.steps > 0) return value;
      }
      await sleep(200);
    }
    return null;
  };
  const meterOf = (text, label) => Number((text.match(new RegExp(`${label}\\s+(\\d+)`)) ?? [0, NaN])[1]);
  const inside = (text) => /SYSTEMS IN VIEW/.test(text);
  const lines = [];
  const pressedOpen = await page.evaluate(() => navigator.userActivation?.hasBeenActive ?? null);
  for (const worker of page.workers()) {
    await worker.evaluate(() => {
      globalThis.__debaserDriveTerrain = true;
      globalThis.__debaserDriveSeen = {};
    }).catch(() => {});
  }
  for (let n = 0; n < 14; n += 1) {
    await scriptKey('=');
    await sleep(80);
  }
  await sleep(1500);
  let at = await meter();
  for (let tries = 0; tries < 8 && !inside(at); tries += 1) {
    await scriptKey('ArrowLeft');
    await sleep(300);
    await scriptKey('=');
    await sleep(1800);
    at = await meter();
  }
  assert.ok(inside(at), `dived into a galaxy by script (${at.slice(0, 100)})`);
  const pressedDive = await page.evaluate(() => navigator.userActivation?.hasBeenActive ?? null);
  await knob('nearest', 5000);
  // A planet the terrain can take that has air (an airless one has nothing to hear): FOLLOW round the planets, the next
  // sun every fifth try.
  let now = null;
  const airy = (v) => v?.can === true && v.air > 0;
  for (let n = 0; n < 20 && !airy(now); n += 1) {
    await knob('follow', 3500);
    now = await seen();
    if (n % 5 === 4 && !airy(now)) await knob('next', 6000);
  }
  assert.ok(airy(now), `a planet the terrain can take, with air, is followed (${JSON.stringify(now)})`);
  const pressedFollow = await page.evaluate(() => navigator.userActivation?.hasBeenActive ?? null);
  // Down by script keys to the terrain camera's floor.
  for (let n = 0; n < 120 && !(now.away !== null && now.away < 1.01); n += 1) {
    await scriptKey('=');
    await sleep(300);
    now = await seen();
  }
  await sleep(2000);
  now = await seen();
  assert.ok(now.away !== null && now.away < 1.01, `down under the terrain camera by script (${now.away} radii)`);
  // A windy spot: a small rocky planet's air is the thinnest there is (closeup.ts airOf: 0.008, about half what SKY SOUND
  // hears at most), so where the air is calm too it is near silent. Panned along the ground by script arrows until the
  // wind or storm heard is clear (a fifth of the most), turning now and then; still no press.
  const findWind = async () => {
    let windy = (await seen()).hear;
    let pans = 0;
    for (; pans < 80 && windy.wind + windy.storm < 0.2 * windy.near; pans += 1) {
      await scriptKey(pans % 20 === 19 ? 'ArrowLeft' : 'ArrowUp');
      await sleep(250);
      windy = (await seen()).hear;
    }
    return `panned ${pans} times along the ground for wind: heard ${JSON.stringify(windy)}`;
  };
  lines.push(await findWind());
  // Before a press: the air's readings show, the sound waits.
  const before = await meter();
  const waiting = [];
  for (let n = 0; n < 2; n += 1) {
    waiting.push(await mark());
    await sleep(250);
  }
  const planet = (before.match(/AT .*?, PLANET \d+/) ?? ['(no planet line)'])[0];
  // The sky's own hearing (the meters round to whole percent: a small planet's thin air can read 0 and still be heard).
  const heardNow = (await seen()).hear;
  lines.push(`under the terrain camera at ${now.away.toFixed(4)} radii, ${planet} (WIND HERE ${meterOf(before, 'WIND HERE')}, STORM HERE ${meterOf(before, 'STORM HERE')}; heard ${JSON.stringify(heardNow)}), before a press (a press counted: ${waiting[0]?.pressed}): ${waiting.map((m) => `${m?.state} ${m?.level.toFixed(3)} ${m?.nodes}`).join(', ')}`);
  assert.ok(heardNow.near > 0 && heardNow.wind + heardNow.storm > 0, `under the terrain camera the wind is heard by the sky (${JSON.stringify(heardNow)}; ${before.slice(0, 200)})`);
  assert.ok(waiting.every((m) => m !== null && m.pressed === false && m.state === 'waiting' && m.level === 0 && (m.nodes === 'stopped' || m.nodes === 'none')), `before a press, silent (a press counted after opening ${pressedOpen}, after the dive ${pressedDive}, after FOLLOW ${pressedFollow}; ${JSON.stringify(waiting)})`);
  // The press: a real key the sky and the site leave alone (Q), so the camera and the spot heard stay where they are.
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await page.keyboard.press('q');
  const playing = [];
  for (let n = 0; n < 16; n += 1) {
    await sleep(150);
    const m = await mark();
    const h = (await seen()).hear;
    playing.push({ ...m, heard: Number((h.wind + h.storm).toFixed(3)) });
  }
  const loudest = Math.max(...playing.map((m) => m.level));
  now = await seen();
  lines.push(`after a press: ${playing.filter((_, n) => n % 4 === 3).map((m) => `${m.state} ${m.level.toFixed(3)} ${m.nodes}`).join(', ')}; loudest ${loudest.toFixed(3)}; still under the terrain camera at ${now.away}, heard ${JSON.stringify(now.hear)}; sound engines made ${await page.evaluate(() => window.__audioContexts)}`);
  for (const line of lines) console.log(`      SKY SOUND ON OMEGA ${line}`);
  lines.length = 0;
  assert.ok(now.away !== null, 'the press left the terrain camera where it was');
  assert.ok(playing.slice(-8).every((m) => m.state === 'playing' && m.nodes === 'running'), `after a press, under the terrain camera, it plays (${JSON.stringify(playing.slice(-8))})`);
  assert.ok(loudest > 0.001, `and it is heard: the output's loudness ${loudest.toFixed(4)}`);
  // The weather moves on (the wind here fell to a few percent in seconds): a windy spot again by script arrows, so the
  // hidden tab's claims are tested with something to hear.
  lines.push(`again, ${await findWind()}`);
  // The tab hidden: every node stopped at once; shown again, it plays again.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(100);
  const hidden = await mark();
  await sleep(800);
  const stillHidden = await mark();
  lines.push(`tab hidden: at 0.1 s ${hidden.state} ${hidden.level.toFixed(3)} ${hidden.nodes}, at 0.9 s ${stillHidden.state} ${stillHidden.level.toFixed(3)} ${stillHidden.nodes}`);
  assert.ok([hidden, stillHidden].every((m) => m.state === 'hidden' && m.nodes === 'stopped' && m.level === 0), `hidden: every node stopped (${JSON.stringify([hidden, stillHidden])})`);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  let back = null;
  for (let n = 0; n < 16 && !(back !== null && back.state === 'playing' && back.level > 0.001); n += 1) {
    await sleep(250);
    back = await mark();
  }
  lines.push(`shown again: ${back.state} ${back.level.toFixed(3)} ${back.nodes}`);
  assert.ok(back.state === 'playing' && back.level > 0.001, `shown again, it plays again (${JSON.stringify(back)})`);
  // Leaving the air: ESC climbs out to the orbit; if the air is still around it there, the next ESC leaves the planet.
  // Silent within a second of the sky saying nothing is heard, the nodes stopped soon after.
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  const left = Date.now();
  await page.keyboard.press('Escape');
  let [quietAt, silentAt, stoppedAt, second] = [null, null, null, null];
  const trail = [];
  while (Date.now() - left < 12000 && stoppedAt === null) {
    const m = await mark();
    const t = Date.now() - left;
    trail.push(`${t} ${m.state} ${m.level.toFixed(3)} ${m.nodes}`);
    if (quietAt === null && m.state === 'quiet') quietAt = t;
    if (quietAt !== null && silentAt === null && m.level < 0.001) silentAt = t;
    if (quietAt !== null && stoppedAt === null && m.nodes === 'stopped') stoppedAt = t;
    if (quietAt === null && second === null && t > 6000) {
      second = t;
      await page.keyboard.press('Escape');
    }
    await sleep(50);
  }
  lines.push(`leaving (ESC at 0 ms${second === null ? '' : `, out at the orbit still in the air, a second ESC at ${second} ms`}): nothing heard at ${quietAt} ms, silent (under 0.001) at ${silentAt} ms, nodes stopped at ${stoppedAt} ms`);
  assert.ok(quietAt !== null && silentAt !== null && stoppedAt !== null, `leaving the air goes quiet, silent and stopped (${trail.slice(-6).join(' | ')})`);
  assert.ok(silentAt - quietAt <= 1000, `silent within a second of nothing heard (${silentAt - quietAt} ms; ${trail.join(' | ').slice(-600)})`);
  assert.deepEqual(errors, [], 'no page errors (SKY SOUND ON OMEGA)');
  await context.close();
  for (const line of lines) console.log(`      SKY SOUND ON OMEGA ${line}`);
  pass(`SKY SOUND ON OMEGA: under the terrain camera, silent before a press, playing after one (loudest ${loudest.toFixed(3)}), stopped when hidden, silent ${silentAt - quietAt} ms after nothing heard`);
}

async function main() {
  const browser =await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    {
      // The screen's reading is the canvas's own, cell for cell: the still frame (reduced motion) is always drawn on the page
      // and does not move, so its canvas can be read straight and held against `grab`.
      console.log('READING THE SKY');
      const { context, page } = await open(browser, { width: 1366, height: 768, motion: 'reduce' });
      await grab(page);
      const same = await page.evaluate(() => {
        const canvas = document.querySelector('.backdrop-canvas');
        const own = new Uint32Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer.slice(0));
        const { w, h, cells } = window.__grab;
        let off = 0;
        let lit = 0;
        for (let i = 0; i < own.length; i += 1) {
          if (own[i] !== cells[i]) off += 1;
          if ((own[i] & 0xffffff) !== 0) lit += 1;
        }
        return { w, h, cw: canvas.width, ch: canvas.height, off, lit };
      });
      assert.ok(same.w === same.cw && same.h === same.ch, `the screen's grid is the canvas's (${same.w}x${same.h} vs ${same.cw}x${same.ch})`);
      assert.ok(same.lit > 100 && same.off === 0, `read off the screen, every cell is the canvas's own (${same.off} different of ${same.w * same.h}, ${same.lit} lit)`);
      pass(`the sky read off the screen is the canvas's own, cell for cell (${same.w}x${same.h}, ${same.lit} lit)${NOTHREAD ? '; STARFIELDPLUS on the page (--nothread)' : ''}`);
      await context.close();
    }
    if (SKIP.includes('music')) console.log('MUSIC skipped (--skip music)');
    else {
      let context;
      let page;
      let errors;
      console.log('MUSIC');
      // STARFIELDPLUS-2 step 6: the bar plays the tone, the sound graph hears it, and the sky swells with it.
      ({ context, page, errors } = await open(browser, { music: true }));
      // The bar opens empty (R1205-09, "Nothing at all"): wait for the shelf read and its PLAY ready; the first press puts the tone on.
      await page.waitForFunction(() => /NOTHING PLAYING/.test(document.body.textContent ?? '') && [...document.querySelectorAll('button')].some((b) => /^(Playing|Looping|Paused)$/.test(b.getAttribute('title') ?? '') && !b.disabled), null, { timeout: 30000 });
      const middle = page.getByRole('button', { name: /^(Playing|Looping|Paused)$/ }).first();
      const named = async (word) => (await page.getByRole('button', { name: word, exact: true }).count()) > 0;
      for (let n = 0; n < 5 && !(await named('Looping')); n += 1) {
        await middle.click();
        await sleep(500);
      }
      assert.ok(await named('Looping'), 'the bar plays the tone round and round');
      const graph = () =>
        page.evaluate(() => {
          const canvas = document.querySelector('canvas[data-sound-graph]');
          return canvas === null ? null : { source: canvas.dataset.soundGraph, level: Number(canvas.dataset.soundGraphLevel ?? 0) };
        });
      const graphSoon = async (test) => {
        let now = await graph();
        for (let n = 0; n < 60 && !(now !== null && test(now)); n += 1) {
          await sleep(250);
          now = await graph();
        }
        return now;
      };
      const heard = await graphSoon((g) => g.source === 'bar' && g.level > 0.05);
      assert.ok(heard !== null && heard.source === 'bar' && heard.level > 0.05, `the sound graph hears the bar (${JSON.stringify(heard)})`);
      const playing = await cost(page, 4);
      await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(WINDOW).waitFor({ timeout: 30000 });
      // AFTERGLOW 0 here (STARFIELDPLUS-3 step 5): glowing tails on whatever still moves swing the lit count by thousands of
      // cells between two measurements, far more than the music's swell this rule weighs. LOOK AROUND 0 too (R1204-08): with
      // no drift the gaze still turns and sweeps the whole field across the screen (51607, 62898, then 22604 lit at MUSIC 0
      // within a minute, 2026-12-05), where the swell adds a few thousand.
      for (const [key, value] of [['drift', '0'], ['moments', '0'], ['spin', '0'], ['twinkle', '0'], ['glow', '100'], ['afterglow', '0']]) {
        await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill(value);
      }
      /** The cells lit with MUSIC at a value, averaged over a few pictures. */
      const litAt = async (value) => {
        await page.locator(`${WINDOW} input[data-backdrop-knob="music"]`).fill(value);
        await sleep(1500);
        let sum = 0;
        for (let n = 0; n < 8; n += 1) {
          await keep(page, 'm');
          sum += (await census(page, 'm')).lit;
          await sleep(200);
        }
        return Math.round(sum / 8);
      };
      const still = await litAt('0');
      const breathing = await litAt('100');
      await shot(page, 'music');
      const again = await litAt('0');
      console.log(`      MUSIC: graph level ${heard.level.toFixed(2)}; ${still} cells lit at 0, ${breathing} at 100, ${again} at 0 again`);
      assert.ok(breathing > Math.max(still, again) * 1.02, `MUSIC 100 swells the sky while the song plays (${breathing} cells lit, against ${still} and ${again} at MUSIC 0)`);
      for (let n = 0; n < 5 && !(await named('Paused')); n += 1) {
        await middle.dispatchEvent('click');
        await sleep(500);
      }
      const silent = await graphSoon((g) => g.source === 'off');
      assert.equal(silent?.source, 'off', 'paused, the graph hears nothing');
      await sleep(8000);
      // Read between two at MUSIC 0, as the swell is (R1204-08): the lit count wanders by itself, with everything above held
      // (30 to 1093 cells between two reads seconds apart, 2026-12-05), and one read at 100 then one at 0 failed on a wander
      // of 1093 against a swell of 1869. Against the middle of the two at 0, a wander that runs one way falls out.
      const restedBefore = await litAt('0');
      const rested = await litAt('100');
      const restedOff = await litAt('0');
      const restedZero = Math.round((restedBefore + restedOff) / 2);
      assert.ok(Math.abs(rested - restedZero) < (breathing - still) / 2, `paused, the sky rests (${rested} cells at MUSIC 100, ${restedBefore} and ${restedOff} at 0)`);
      pass(`MUSIC: ${still} cells lit at 0, ${breathing} at 100, paused ${rested}; ${playing.fps.toFixed(1)} frames a second while it plays`);
      assert.deepEqual(errors, [], 'no page errors');
      await context.close();
    }

    console.log('THE UNIVERSE');
    let { context, page, errors } = await open(browser);
    // Who draws it (STARFIELD DESCENT push 2): a canvas handed to the thread gives the page no context of its own.
    const threaded = await page.evaluate(() => {
      try {
        return document.querySelector('.backdrop-canvas').getContext('2d') === null;
      } catch {
        return true;
      }
    });
    assert.equal(threaded, !NOTHREAD, NOTHREAD ? 'with --nothread the page draws the sky' : 'the sky is drawn on the background thread (its canvas handed over)');
    pass(threaded ? 'drawn on the background thread, off the page' : 'drawn on the page (--nothread)');
    await keep(page, 'a');
    await shot(page, 'universe-1');
    const first = await census(page, 'a');
    assert.ok(first.lit > 3000, `the universe draws (${first.lit} cells lit)`);
    assert.ok(first.colours > 20, `in many colours (${first.colours})`);
    pass(`the universe draws: ${first.lit} cells lit in ${first.colours} colours`);
    await sleep(1000);
    await keep(page, 'b');
    const moved = await differ(page, 'a', 'b');
    assert.ok(moved > 200, `a second on it has moved (${moved} cells changed)`);
    pass(`it moves: ${moved} cells changed in a second`);
    await sleep(3000);
    await shot(page, 'universe-2');

    console.log('WHAT IT COSTS');
    const universe = await cost(page);
    console.log(`      STARFIELDPLUS: ${universe.fps.toFixed(1)} frames a second (95% of frames within ${universe.p95.toFixed(1)} ms); main thread busy ${universe.busy.toFixed(0)} ms a second, scripts ${universe.script.toFixed(0)} ms`);

    console.log('A WARP JUMP');
    const frame = await page.locator('[data-site-window="frame"]').boundingBox();
    // LOOK AROUND and TWINKLE at 0 from here to the end of RUSH, for the drift and for what is held against it alike
    // (R1204-08): the gaze turning and far stars flickering in and out change about as many cells in a frame as the flight,
    // so a warp came out 1.37-1.46 times a drift and RUSH under it (2026-12-05). Only the flight itself is weighed.
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    const flightHeld = {};
    for (const key of ['spin', 'twinkle']) {
      flightHeld[key] = await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).inputValue();
      await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill('0');
    }
    await page.locator(WINDOW).getByRole('button', { name: /^Close / }).first().click();
    await sleep(1500);
    const driftGap = await keepPair(page, 'c', 'd');
    const drifting = await shifted(page, 'c', 'd');
    // (The drift is read even with --skip warp: RUSH holds itself against it.)
    // RUSH's drift, a pair about one frame apart (`one` above), read here while it still drifts.
    const slowGap = await keepPair(page, 'g', 'h', true);
    const slow = await shifted(page, 'g', 'h');
    if (SKIP.includes('warp')) console.log(`      warp skipped (--skip warp); drifting ${drifting} cells in a pair ${driftGap} ms apart`);
    else {
      // Up to three presses: the sky drifts on between the spot's reading and the press (a second or more on a busy SERVER),
      // and a far star that drifted within FAR_PICK of the spot makes the press a flight to its system (R1204-08: one run's
      // warp read 361 cells a ms against a drift's 378, its second picture dimming as the eye adjusts on a visit). A press
      // that flew to a system is told and left (ESC); the flight is not what is weighed here. Out in the open, it is weighed.
      let bareSpot = null;
      let warpGap = 0;
      let warpAfter = 0;
      let outInOpen = false;
      for (let tries = 0; tries < 3; tries += 1) {
        bareSpot = await emptiest(page, frame.x);
        assert.ok(bareSpot !== null, 'a spot of bare desk to press');
        // Read while it is at full speed (see keepPair): 450 to 1050 ms after the press.
        warpGap = await keepPair(page, 'e', 'f', false, { run: () => page.mouse.click(bareSpot.x, bareSpot.y), from: 450, to: 1050 });
        warpAfter = keepPair.after;
        await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
        await page.locator(WINDOW).waitFor({ timeout: 30000 });
        const after = await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText();
        await page.locator(WINDOW).getByRole('button', { name: /^Close / }).first().click();
        outInOpen = after.includes('FREE FLIGHT');
        if (outInOpen) break;
        console.log(`      a press at ${Math.round(bareSpot.x)},${Math.round(bareSpot.y)} (${bareSpot.lit} of 121 cells lit) flew to a system (${after.replace(/\s+/g, ' ').slice(0, 60)}): back out with ESC, another spot`);
        await sleep(500);
        await page.keyboard.press('Escape');
        await sleep(3000);
      }
      assert.ok(outInOpen, 'three presses on bare desk, and one of them a warp jump out in the open (FREE FLIGHT after)');
      await shot(page, 'warp');
      const warping = await shifted(page, 'e', 'f');
      // Per millisecond (R1204-08): the stream's two frames fall 33 to 67 ms apart, and a warp read over 33 ms against a
      // drift over 67 failed on its raw count (36033 against 24812) at nearly three times the drift's rate.
      const gaps = `pictures ${warpGap} and ${driftGap} ms apart, the warp's from ${warpAfter} ms after the press`;
      const [warpRate, driftOwn] = [warping / Math.max(1, warpGap), drifting / Math.max(1, driftGap)];
      assert.ok(warpRate > driftOwn * 1.5, `a press on the desk is a warp jump (${warping} cells came or went, ${warpRate.toFixed(0)} a ms, against ${drifting} drifting, ${driftOwn.toFixed(0)} a ms; ${gaps})`);
      pass(`warp jump: ${warpRate.toFixed(0)} cells a ms come or go, against ${driftOwn.toFixed(0)} drifting (${warping} and ${drifting}, ${gaps}; pressed where ${bareSpot.lit} of 121 cells were lit)`);
      await sleep(2500);
    }

    console.log('THE SETTINGS WINDOW');
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    await sleep(500);
    // The press above was a warp jump, not a flight to a system: still out in the open.
    if (!SKIP.includes('warp')) assert.ok((await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).includes('FREE FLIGHT'), 'after the warp jump the window says FREE FLIGHT (the press flew to no system)');
    const text = await page.locator(WINDOW).innerText();
    for (const word of ['FLIGHT', 'UNIVERSE', 'SKY', 'LOOK', 'DRIFT', 'SYSTEMS', 'ORBITS', 'BLACK HOLES', 'FLY-BYS', 'DUST LIGHT', 'AFTERGLOW']) assert.ok(text.includes(word), `the window shows ${word}`);
    for (const key of ['drift', 'flybys', 'systems', 'orbits', 'holes', 'stars', 'glow', 'dustlight', 'afterglow']) assert.equal(await page.locator(`${WINDOW} [data-backdrop-knob="${key}"]`).count() > 0, true, `a ${key} knob`);
    await shot(page, 'settings');
    pass('the settings window has FLIGHT, UNIVERSE, SKY, LOOK and the knobs');
    // ORBITS up: more of the paths show. The sky is held still for it (no drift, no moments): two pictures of a moving sky
    // differ by more than the paths add (12698 lit at 100 against 13197 at 0 on a busy SERVER, 2026-11-30). LOOK AROUND too:
    // with no drift the gaze still turns, and 600 ms of it slid the whole field some 150 px and a black hole's rings across it
    // (R1204-26: --shots failed 3 of 3, 1-2% fewer lit at 100). And TWINKLE, which flickers far stars in and out.
    const held = {};
    for (const key of ['spin', 'twinkle']) held[key] = await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).inputValue();
    for (const key of ['drift', 'moments', 'spin', 'twinkle']) await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill('0');
    await sleep(2000);
    await keep(page, 'g');
    await page.locator(`${WINDOW} input[data-backdrop-knob="orbits"]`).fill('0');
    await sleep(600);
    await keep(page, 'h');
    const without = (await census(page, 'h')).lit;
    await page.locator(`${WINDOW} input[data-backdrop-knob="orbits"]`).fill('100');
    await sleep(600);
    await keep(page, 'i');
    const withOrbits = (await census(page, 'i')).lit;
    assert.ok(withOrbits > without, `ORBITS 100 dots in more than ORBITS 0 (${withOrbits} against ${without})`);
    pass(`ORBITS: ${without} cells lit at 0, ${withOrbits} at 100`);
    // GALAXY (STARFIELDPLUS-2 step 1): 0 is the old even sky; up, the band, the far galaxies and the glinting stars add to it.
    // (Read from the background's canvas alone; the far stars glint and the band's dots fill in wherever it is in view.) Read
    // while the sky is still held, as ORBITS is (R1204-08: read after DRIFT came back, the field had moved between the two).
    assert.equal(await page.locator(`${WINDOW} [data-backdrop-knob="galaxy"]`).count() > 0, true, 'a galaxy knob');
    if (SKIP.includes('galaxy')) console.log('      GALAXY count skipped (--skip galaxy)');
    else {
    await page.locator(`${WINDOW} input[data-backdrop-knob="galaxy"]`).fill('0');
    await sleep(600);
    await keep(page, 'g0');
    const noGalaxy = (await census(page, 'g0')).lit;
    await page.locator(`${WINDOW} input[data-backdrop-knob="galaxy"]`).fill('100');
    await sleep(600);
    await keep(page, 'g1');
    const fullGalaxy = (await census(page, 'g1')).lit;
    assert.ok(fullGalaxy > noGalaxy, `GALAXY 100 lights more of the sky than GALAXY 0 (${fullGalaxy} against ${noGalaxy})`);
    pass(`GALAXY: ${noGalaxy} cells lit at 0, ${fullGalaxy} at 100`);
    }
    await page.locator(`${WINDOW} input[data-backdrop-knob="galaxy"]`).fill('60');
    await page.locator(`${WINDOW} input[data-backdrop-knob="drift"]`).fill('25');
    await page.locator(`${WINDOW} input[data-backdrop-knob="moments"]`).fill('50');
    for (const key of ['spin', 'twinkle']) await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill(held[key]);
    // MOMENTS (STARFIELDPLUS-2 step 2): its knob is there, in SKY, at 50 (what happens and how often is held by the check).
    const momentsKnob = page.locator(`${WINDOW} input[data-backdrop-knob="moments"]`);
    assert.equal(await momentsKnob.count() > 0, true, 'a MOMENTS knob');
    assert.equal(await momentsKnob.inputValue(), '50', 'MOMENTS starts at 50');
    pass('MOMENTS: the knob is there, at 50');

    // PHOTO (STARFIELDPLUS-2 step 6): the key saves a picture of the sky to the downloads, and nothing is sent.
    const carried = [];
    const watch = (request) => {
      if ((request.postDataBuffer()?.length ?? 0) > 5000) carried.push(`${request.method()} ${request.url()}`);
    };
    page.on('request', watch);
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator(`${WINDOW} [data-backdrop-knob="photo"]`).click()]);
    assert.match(download.suggestedFilename(), /^debaser-sky-\d{4}-\d{2}-\d{2}-\d{6}\.png$/, 'the file is named for the sky and the moment');
    const png = fs.readFileSync(await download.path());
    const picture = await page.evaluate(async (base64) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const cells = new Uint32Array(context.getImageData(0, 0, image.width, image.height).data.buffer);
      const counts = new Map();
      let clear = 0;
      for (const c of cells) {
        counts.set(c, (counts.get(c) ?? 0) + 1);
        if (c >>> 24 !== 255) clear += 1;
      }
      const ground = [...counts].sort((x, y) => y[1] - x[1])[0][1];
      return { width: image.width, height: image.height, colours: counts.size, lit: cells.length - ground, clear };
    }, png.toString('base64'));
    page.off('request', watch);
    if (SHOTS !== null) {
      fs.mkdirSync(SHOTS, { recursive: true });
      fs.writeFileSync(join(SHOTS, 'photo.png'), png);
    }
    assert.deepEqual([picture.width, picture.height], [1920, 1080], 'the picture is the size of the screen');
    assert.ok(picture.colours > 20 && picture.lit > 10000, `and is the sky (${picture.colours} colours, ${picture.lit} pixels lit)`);
    assert.equal(picture.clear, 0, 'with nothing see-through');
    assert.deepEqual(carried, [], 'no request carried it anywhere');
    pass(`PHOTO: ${download.suggestedFilename()}, ${picture.width}x${picture.height}, ${picture.colours} colours, ${(png.length / 1024).toFixed(0)} KB, nothing sent`);
    const musicKnob = page.locator(`${WINDOW} input[data-backdrop-knob="music"]`);
    assert.equal(await musicKnob.inputValue(), '50', 'MUSIC starts at 50');
    pass('MUSIC: the knob is there, at 50');

    console.log('RUSH');
    await page.locator(`${WINDOW} [data-backdrop-knob="mode-rush"]`).click();
    await sleep(3500);
    const rushGap = await keepPair(page, 'j', 'k', true);
    const rushing = await shifted(page, 'j', 'k');
    await shot(page, 'rush');
    // Each pair is as far apart as the screencast happened to send it (17 to 80 ms: the thread and the page both draw 60 a
    // second, the stream's big pictures fall behind by different amounts): held against each other per millisecond.
    const [rushRate, driftRate] = [rushing / Math.max(1, rushGap), slow / Math.max(1, slowGap)];
    const told = `${rushing} cells come or go in ${rushGap} ms (${rushRate.toFixed(0)} a ms), against ${slow} in ${slowGap} ms drifting (${driftRate.toFixed(0)} a ms)`;
    // Told, not held (R1204-08, 2026-12-05): cells that come or go can't weigh a speed. A frame of drifting slides the whole
    // field sideways and changes about as many cells as a frame of rushing on through it (1.34 and 1.40 times on 2026-12-04;
    // 1.23 times with LOOK AROUND and TWINKLE held still, and under 1 in a visit). That RUSH goes faster is the check's
    // (Temp/check-starfieldplus.cjs: it builds to RUSH SPEED, over 0.9 of the top speed in four seconds, and goes back to
    // DRIFT); here, that it still fills the view, below.
    console.log(`      RUSH against drift (told): ${told}`);
    const rushCost = await cost(page);
    console.log(`      RUSH: ${rushCost.fps.toFixed(1)} frames a second (95% of frames within ${rushCost.p95.toFixed(1)} ms); main thread busy ${rushCost.busy.toFixed(0)} ms a second, scripts ${rushCost.script.toFixed(0)} ms`);
    await keep(page, 'l');
    const far = await census(page, 'l');
    assert.ok(far.lit > 1500, `after a long rush the cosmos still fills the view (${far.lit} cells lit)`);
    pass(`endless: after some 9 seconds of rushing, ${far.lit} cells still lit`);
    await page.locator(`${WINDOW} [data-backdrop-knob="mode-drift"]`).click();
    await sleep(2500);
    const calmGap = await keepPair(page, 'm', 'n', true);
    const calm = await shifted(page, 'm', 'n');
    // Told, not held, for the same reason (red 1 of 3 on 2026-12-05: 19049 in 17 ms against 13826).
    console.log(`      back to DRIFT (told): ${calm} cells come or go in ${calmGap} ms, against ${rushing} in ${rushGap} ms rushing`);
    for (const key of Object.keys(flightHeld)) await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill(flightHeld[key]);

    console.log('FIND');
    const meterText = () => page.locator(`${WINDOW} [data-backdrop-meters]`).innerText();
    assert.ok((await meterText()).includes('FREE FLIGHT'), 'out in the open the window says FREE FLIGHT');
    await page.locator(`${WINDOW} [data-backdrop-knob="nearest"]`).click();
    await sleep(5000);
    const at = await meterText();
    assert.ok(/AT [A-Z]/.test(at), `NEAREST flies to a system the window names (${at.replace(/\s+/g, ' ')})`);
    await shot(page, 'find-nearest');
    pass(`NEAREST: ${at.match(/AT [A-Z0-9 -]+/)[0].trim()}`);
    // DISCOVERY (STARFIELDPLUS-2 step 4): the visit is in the atlas, kept in this browser (IndexedDB), and its keys are there.
    for (const key of ['unseen', 'forget']) assert.equal((await page.locator(`${WINDOW} [data-backdrop-knob="${key}"]`).count()) > 0, true, `a ${key} key`);
    await sleep(500);
    const kept = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const open = indexedDB.open('debaser-starfieldplus', 1);
          open.onerror = () => resolve(null);
          open.onsuccess = () => {
            const get = open.result.transaction('kept', 'readonly').objectStore('kept').get('atlas');
            get.onsuccess = () => resolve(get.result ?? null);
            get.onerror = () => resolve(null);
          };
        }),
    );
    assert.ok(Array.isArray(kept) && kept.length >= 1, `the atlas is kept in this browser (${JSON.stringify(kept)})`);
    pass(`DISCOVERY: the atlas holds ${kept.length} system(s) in this browser's own storage`);
    // A drag on the bare desk turns the view faster than it turns by itself. PRESS is LOOK, the default since R1130-41 (with
    // FLING, the old default, a press near one of the other suns grabbed that system and the view did not turn at all:
    // STARFIELDPLUS-2 step 1 caught it, and it is the accident Luke reported).
    await page.locator(`${WINDOW} [data-backdrop-knob="press-look"]`).click();
    await sleep(200);
    // The press is held a moment first, then the mouse crosses some 320 px at once, and the rest lasts as long as that did:
    // both are a fraction of a second, so what turns by itself (the corona, moments) has little time to count, however busy
    // the machine is (a long slow drag against an equal rest was a coin toss on a busy SERVER, 2026-11-30).
    // R1204-08: both read off the browser's own stream of frames over the same exact 400 ms (keepPair's `span`): the frame
    // before the move against the last one 400 ms after it, then the same with no move. Read with screenshots, the two windows
    // lasted as long as a screenshot took, and on a busy SERVER the visit's own slow turn filled them (dragged 1.36 to 1.8
    // times resting, against 2.2 to 3.4 on a quieter one, a red at 1.30, 2026-12-05).
    const edge = Math.max(20, frame.x / 2);
    await page.mouse.move(edge - 40, 300);
    await page.mouse.down();
    await sleep(200);
    const dragGap = await keepPair(page, 'r', 's', false, { run: () => page.mouse.move(edge + 280, 364, { steps: 4 }), to: 400, span: true });
    await page.mouse.up();
    const dragged = await shifted(page, 'r', 's');
    await sleep(1500);
    const restGap = await keepPair(page, 'p', 'q', false, { run: async () => undefined, to: 400, span: true });
    const resting = await shifted(page, 'p', 'q');
    assert.ok(dragged > resting * 1.3, `a drag turns the view (${dragged} cells came or went, against ${resting} resting; pictures ${dragGap} and ${restGap} ms apart)`);
    pass(`drag: ${dragged} cells come or go in a drag, against ${resting} in the same time resting (pictures ${dragGap} and ${restGap} ms apart)`);
    await page.locator(`${WINDOW} [data-backdrop-knob="press-look"]`).click();
    // The wheel brings it nearer: the sun and its paths take up more of the picture.
    await keep(page, 't');
    const farOff = (await census(page, 't')).lit;
    for (let n = 0; n < 5; n += 1) {
      await page.mouse.move(edge, 600);
      await page.mouse.wheel(0, -120);
      await sleep(60);
    }
    await sleep(800);
    await keep(page, 'u');
    const nearer = (await census(page, 'u')).lit;
    await shot(page, 'find-zoom');
    // CLOSE UP (STARFIELDPLUS-2 step 3): the sun big on the screen with its surface and corona must still run.
    const closeCost = await cost(page, 3);
    console.log(`      CLOSE UP (a big sun): ${closeCost.fps.toFixed(1)} frames a second (95% of frames within ${closeCost.p95.toFixed(1)} ms); main thread busy ${closeCost.busy.toFixed(0)} ms a second, scripts ${closeCost.script.toFixed(0)} ms`);
    assert.ok(closeCost.fps > 30, `a big sun still runs smoothly (${closeCost.fps.toFixed(1)} frames a second)`);
    pass(`close up: ${closeCost.fps.toFixed(1)} frames a second with the sun big`);
    assert.ok(nearer !== farOff, `the wheel changes how near it is (${farOff} cells lit, then ${nearer})`);
    pass(`wheel: ${farOff} cells lit, then ${nearer} nearer in`);
    // FOLLOW goes to the next planet out. The wheel zooms onto whatever the pointer is over (R1130-41), so where the sky has
    // turned to by then decides whether it stopped on the sun or already on a planet: read that first, then expect the one
    // after it (on the sun: PLANET 1; on PLANET k: PLANET k+1, or the sun again after the last).
    const before = (await meterText()).match(/PLANET (\d+)/);
    const want = before === null ? 1 : Number(before[1]) + 1;
    console.log(`      FOLLOW from ${before === null ? 'the sun' : `PLANET ${before[1]}`} (the wheel stops on what the pointer is over)`);
    await page.locator(`${WINDOW} [data-backdrop-knob="follow"]`).click();
    await sleep(3500);
    const following = await meterText();
    const now = following.match(/PLANET (\d+)/);
    assert.ok(now !== null ? Number(now[1]) === want : before !== null, `FOLLOW rides with the next planet out, PLANET ${want} (${following.replace(/\s+/g, ' ')})`);
    await shot(page, 'find-follow');
    pass(`FOLLOW: the window says ${now === null ? 'the sun again, after the last planet' : `PLANET ${now[1]}`}`);
    // ESC, with nothing focused, goes back out.
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    // One ESC does one thing (the coordinator's ruling, 2026-12-01, after R1130-46 made ESC close the front window): with this
    // window in front ESC shuts it and the view keeps following; with no window open the next ESC goes back out.
    const reopen = async () => {
      await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(WINDOW).waitFor({ timeout: 30000 });
      await sleep(500);
    };
    await page.keyboard.press('Escape');
    // Up to 5 s for it to go (R1204-26: a fixed 800 ms failed once while a build and the checks loaded the machine); it must
    // still go, and the next rule still asks that the view kept following.
    for (let n = 0; n < 25 && (await page.locator(WINDOW).count()) > 0; n += 1) await sleep(200);
    // If it stayed, say what held the key (DockWindow's escapeFrontWindow lets these take ESC first).
    const heldBy = (await page.locator(WINDOW).count()) === 0 ? '' : await page.evaluate(() => {
      const first = '[role="dialog"][aria-modal="true"], [data-tour-card], [data-escape-first], [data-seeing-lens-list], [data-seeing-keyrow][data-open]';
      const over = [...document.querySelectorAll(first)].map((el) => `${el.tagName.toLowerCase()}${[...el.attributes].map((a) => `[${a.name}${a.value ? `=${a.value.slice(0, 30)}` : ''}]`).join('')}`.slice(0, 160));
      const active = document.activeElement;
      return `; over everything: ${over.length ? over.join(' | ') : 'none'}; the keyboard at ${active === null ? 'nothing' : `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ''}`}`;
    });
    assert.equal(await page.locator(WINDOW).count(), 0, `ESC with the settings window in front shuts it${heldBy}`);
    await reopen();
    const stillFollowing = await meterText();
    // Still on what FOLLOW went to (the planet it named, or the sun after the last).
    const followedFirst = now === null ? null : `PLANET ${now[1]}`;
    assert.ok(followedFirst === null ? !/PLANET \d/.test(stillFollowing) && !stillFollowing.includes('FREE FLIGHT') : stillFollowing.includes(followedFirst), `that ESC only shut the window: the view still follows ${followedFirst ?? 'the sun'} (${stillFollowing.replace(/\s+/g, ' ')})`);
    pass(`ESC 1: the window shuts, the view still follows ${followedFirst ?? 'the sun'}`);
    // Out to the open sky: the window shut by its own [ × ], then ESC with no window open, then the window back.
    const escapeToSky = async () => {
      await page.locator(WINDOW).getByRole('button', { name: /^Close / }).first().click();
      await sleep(500);
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press('Escape');
      await sleep(800);
      await reopen();
    };
    await escapeToSky();
    assert.ok((await meterText()).includes('FREE FLIGHT'), 'ESC with no window open goes back out to the open sky');
    pass('ESC 2, no window open: FREE FLIGHT again');

    // `--skip pan`: the parts after PAN stand alone (PAN ends back on the open sky). Red from DESCENT push 2 to R1204-08: the
    // wheel was expected to leave the sun (NEVER LOST keeps it) and SHIFT's drag could start on no sun.
    if (SKIP.includes('pan')) console.log('PAN, ZOOM AND FOLLOW skipped (--skip pan)');
    else {
    console.log('PAN, ZOOM AND FOLLOW (R1130-41)');
    // AFTERGLOW 0 for this part (STARFIELDPLUS-3 step 5): the suns are found from the picture, and a drifting sun's glowing
    // tail pulls the middle of its lit patch back behind it, past the 5 cells a sun takes a press in; the sky itself picks the
    // sun by where it is, so a click on the bright disc follows at any AFTERGLOW.
    await page.locator(`${WINDOW} input[data-backdrop-knob="afterglow"]`).fill('0');
    // And the sky held still for the drags (R1204-08), as for ORBITS: DRIFT, LOOK AROUND, TWINKLE and MOMENTS at 0. Moving, the
    // sky by itself changed 61745 dots in the drag's time, against 70694 for a pan and 65213 for one system (2026-12-05):
    // the rule below passed by a hair. Put back after PAN.
    const panHeld = {};
    for (const key of ['drift', 'spin', 'twinkle', 'moments']) {
      panHeld[key] = await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).inputValue();
      await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill('0');
    }
    // Luke, 2026-11-30: "by default you can accidentallly click and move a planet when trying to pan around, make panning
    // around and zooming on planets and following them the default mode".
    await sleep(2500);
    const visitName = async () => ((await meterText()).replace(/\s+/g, ' ').match(/AT ([A-Z0-9-]+)/) ?? [null, null])[1];
    // A drag that starts on a sun, PRESS as it comes (LOOK): the whole sky goes with the hand, and no visit starts.
    const sunA = await densest(page);
    assert.ok(sunA !== null, 'a sun on the bare desk to start a drag on');
    const across = (from) => ({ x: from.x + (from.x < 960 ? 220 : -220), y: from.y + 40 });
    let heldUnder = 0;
    // Cells that came or went in d1 -> d2 more than 200 px from both ends of the drag (R1204-08): with the sky held still, a
    // pan moves all of them and one system moved moves almost none, however big that system is drawn round the hand.
    let farMoved = 0;
    const farShifted = (from, to) =>
      page.evaluate(({ ends }) => {
        const [one, two] = [window.__kept.d1, window.__kept.d2];
        const counts = new Map();
        for (const c of one.cells) counts.set(c, (counts.get(c) ?? 0) + 1);
        const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
        const scale = window.innerWidth / one.w;
        let all = 0;
        for (let y = 0; y < one.h; y += 1) {
          for (let x = 0; x < one.w; x += 1) {
            const [px, py] = [(x + 0.5) * scale, (y + 0.5) * scale];
            if (ends.some((e) => Math.hypot(px - e.x, py - e.y) < 200)) continue;
            const i = y * one.w + x;
            if ((one.cells[i] === ground) !== (two.cells[i] === ground)) all += 1;
          }
        }
        return all;
      }, { ends: [from, to] });
    const dragFrom = async (from, shift) => {
      const to = across(from);
      await page.mouse.move(from.x, from.y);
      if (shift) await page.keyboard.down('Shift');
      await page.mouse.down();
      await sleep(150);
      await keep(page, 'd1');
      await page.mouse.move(to.x, to.y, { steps: 4 });
      // Read once the drag is drawn (R1204-08): 100 ms on, a busy SERVER's screen showed a pan in part (54095 dots far from
      // the hand, 69722 read again 700 ms later) or not at all (2457, the sky by itself 2282), 2026-12-05. Held still, the
      // sky waits for it; a sun lifted with SHIFT stays under the hand while it is held.
      await sleep(800);
      await keep(page, 'd2');
      // While still held: what is under the pointer now (the sun, if it came with the hand).
      heldUnder = await litNear(page, to, 30);
      await page.mouse.up();
      if (shift) await page.keyboard.up('Shift');
      farMoved = await farShifted(from, to);
      return shifted(page, 'd1', 'd2');
    };
    // The sky drifts by itself: the same wait with no drag, to take off both.
    await keep(page, 'd1');
    await sleep(800);
    await keep(page, 'd2');
    const stillSky = await shifted(page, 'd1', 'd2');
    const panned = await dragFrom(sunA, false);
    const pannedFar = farMoved;
    await sleep(400);
    assert.ok((await meterText()).includes('FREE FLIGHT'), 'a drag that starts on a sun starts no visit');
    await shot(page, 'pan-drag');
    // SHIFT and the same drag on a sun: only that system moves, so far fewer dots come or go than when the sky pans.
    // Pressed on its middle (a sun takes a press within 5 cells of it): the densest patch whose middle is on the bare desk.
    // The densest patch is not always a sun (a planet up close, a galaxy's heart, a black hole's rings): SHIFT and a drag
    // that starts on no sun pans, as a plain drag does (R1204-08: 67706 dots against a pan's 69262). So up to five patches,
    // each tried until one moves alone; one that panned is told, not failed.
    let sunB = null;
    let lifted = 0;
    let liftedFar = Infinity;
    for (let tries = 0, skip = []; tries < 5 && !(liftedFar * 3 < pannedFar); tries += 1) {
      let candidate = null;
      for (let looks = 0; looks < 5 && candidate === null; looks += 1) {
        const patch = await densest(page, skip);
        if (patch === null) break;
        candidate = await sunMiddle(page, patch);
        skip.push(patch);
      }
      if (candidate === null) break;
      sunB = candidate;
      lifted = await dragFrom(sunB, true);
      liftedFar = farMoved;
      await sleep(400);
      if (!(liftedFar * 3 < pannedFar)) console.log(`      SHIFT and a drag at ${Math.round(sunB.x)},${Math.round(sunB.y)} panned (${liftedFar} far from the hand, a pan ${pannedFar}): no sun there, the next patch`);
    }
    assert.ok(sunB !== null, 'a sun for SHIFT and a drag');
    assert.ok((await meterText()).includes('FREE FLIGHT'), 'SHIFT and a drag starts no visit either');
    assert.ok(liftedFar * 3 < pannedFar, `a plain drag pans the whole sky (${pannedFar} dots came or went far from the hand, ${panned} in all), SHIFT and a drag moves one system (${liftedFar} far from it, ${lifted} in all); the sky by itself ${stillSky}`);
    // And the sun itself came with the hand: a sun's disc under the pointer at the end of the drag, still held (coordinator,
    // 2026-11-30: "the sun's own position before and after, not dot counts"). With the dot counts above: it alone moved.
    assert.ok(heldUnder >= 20, `SHIFT and a drag brings the sun with the hand (${heldUnder} of 25 cells lit under the pointer)`);
    pass(`drag on a sun: ${panned} dots come or go (the sky pans); SHIFT and a drag: ${lifted} (one system moves), the sun under the pointer (${heldUnder}/25 lit); the sky by itself: ${stillSky}`);
    // A click on a sun follows it: the window names it, and still names it seconds later. The densest patch is not always
    // something a click follows (R1204-08: two runs of five clicked one and the press was a warp jump, FREE FLIGHT after, and
    // the wheel's roll in after it found no sun either; the same patches SHIFT could not lift): up to five patches, each told
    // when it was not one, after the jump it made has run out.
    let followed = null;
    for (let tries = 0, skip = []; tries < 5 && followed === null; tries += 1) {
      const sunC = await densest(page, skip);
      if (sunC === null) break;
      skip.push(sunC);
      await page.mouse.click(sunC.x, sunC.y);
      await sleep(3500);
      followed = await visitName();
      if (followed === null) {
        console.log(`      a click at ${Math.round(sunC.x)},${Math.round(sunC.y)} followed nothing (${(await meterText()).replace(/\s+/g, ' ')}): not a sun there, the next patch`);
        await sleep(1000);
      }
    }
    assert.ok(followed !== null, `a click on a sun flies to it and follows it (${(await meterText()).replace(/\s+/g, ' ')})`);
    await sleep(3000);
    assert.equal(await visitName(), followed, 'and seconds later it is still followed');
    await shot(page, 'pan-follow');
    pass(`click: AT ${followed}, still followed three seconds on`);
    // The wheel rolled out goes farther and farther, and never lets the sun go (R1201-14 step 1, NEVER LOST: before it, a
    // roll past the far zoom went back to the open sky, which this drive still expected until R1204-08); out there, in the
    // PULL-BACK, a click on empty sky goes back to the open sky (step 2).
    const bare = Math.max(20, frame.x / 2);
    // One roll at a time with a pause: a flick stops at the far zoom, and only a fresh roll steps out.
    for (let n = 0; n < 30; n += 1) {
      await page.mouse.move(bare, 600);
      await page.mouse.wheel(0, 120);
      await sleep(500);
    }
    assert.equal(await visitName(), followed, `rolled out 30 times, the sun is still followed (NEVER LOST: ${(await meterText()).replace(/\s+/g, ' ')})`);
    const emptyOut = await emptiest(page, frame.x);
    assert.ok(emptyOut !== null, 'a spot of empty sky out in the PULL-BACK');
    await page.mouse.click(emptyOut.x, emptyOut.y);
    await sleep(1500);
    assert.ok((await meterText()).includes('FREE FLIGHT'), `out in the PULL-BACK a click on empty sky goes back to the open sky (${(await meterText()).replace(/\s+/g, ' ')})`);
    // Rolled in over a sun, it flies to it.
    await sleep(2500);
    // Up to five patches, as for the click: a roll over what is not a sun stays out in the open.
    let rolledTo = null;
    for (let tries = 0, skip = []; tries < 5 && rolledTo === null; tries += 1) {
      const sunD = await densest(page, skip);
      if (sunD === null) break;
      skip.push(sunD);
      await page.mouse.move(sunD.x, sunD.y);
      await page.mouse.wheel(0, -120);
      await sleep(3000);
      rolledTo = await visitName();
      if (rolledTo === null) console.log(`      rolled in at ${Math.round(sunD.x)},${Math.round(sunD.y)}, still out in the open: not a sun there, the next patch`);
    }
    assert.ok(rolledTo !== null, `rolled in over a sun, the wheel flies to it (${(await meterText()).replace(/\s+/g, ' ')})`);
    await shot(page, 'pan-wheel');
    pass(`wheel: rolled out 30 times still on ${followed} (NEVER LOST), a click on empty sky out there back to FREE FLIGHT, rolled in over a sun to it`);
    await escapeToSky();
    for (const key of Object.keys(panHeld)) await page.locator(`${WINDOW} input[data-backdrop-knob="${key}"]`).fill(panHeld[key]);
    }

    // `--skip powers`: POWERS and MEMORY (they share the page, which MEMORY closes). "SUN: a press makes a sun" was red from
    // 2026-12-04 to R1204-08: the fixed spot could have a sun beside it, and a sun made there merges into it (an empty spot now).
    if (SKIP.includes('powers')) {
      console.log('POWERS and MEMORY skipped (--skip powers)');
      await context.close();
    } else {
    console.log('POWERS');
    const addedNow = async () => {
      const found = (await meterText()).replace(/\s+/g, ' ').match(/ADDED (\d+)/);
      return found === null ? Number.NaN : Number(found[1]);
    };
    // The strip is written twice a second, so wait (up to 3 s) for it to say what is expected.
    const addedSoon = async (fits) => {
      for (let waited = 0; waited < 3000; waited += 100) {
        if (fits(await addedNow())) break;
        await sleep(100);
      }
      return addedNow();
    };
    for (const word of ['POWERS', 'PRESS', 'MOVE', 'GRAVITY', 'BACKWARDS']) assert.ok((await page.locator(WINDOW).innerText()).includes(word), `the window shows ${word}`);
    assert.equal(await addedNow(), 0, 'nothing added yet (the strip says ADDED 0)');
    // SUN: a press on the bare desk makes one; a drag throws one.
    await page.locator(`${WINDOW} [data-backdrop-knob="press-sun"]`).click();
    // The choice goes to the sky's thread with its next frame (since DESCENT push 2): a moment's wait. And each press on the
    // emptiest bare desk (R1204-08): a sun made within 10 cells of a sun is made at that sun's depth and merges into it at
    // once, so ADDED went back to 0 where the old fixed spot had a sun beside it after PAN had moved the sky.
    await sleep(400);
    const sunSpot = await emptiest(page, frame.x);
    assert.ok(sunSpot !== null, 'a spot of bare desk to make a sun on');
    await page.mouse.click(sunSpot.x, sunSpot.y);
    assert.equal(await addedSoon((n) => n === 1), 1, `SUN: a press makes a sun (pressed where ${sunSpot.lit} of 121 cells were lit)`);
    // The throw runs 80 px right and 48 up from a second empty spot (the first now has the new sun on it).
    const throwSpot = await emptiest(page, frame.x - 100);
    assert.ok(throwSpot !== null, 'a spot of bare desk to throw a sun from');
    await page.mouse.move(throwSpot.x, throwSpot.y);
    await page.mouse.down();
    for (let n = 1; n <= 8; n += 1) {
      await page.mouse.move(throwSpot.x + n * 10, throwSpot.y - n * 6);
      await sleep(30);
    }
    await page.mouse.up();
    assert.equal(await addedSoon((n) => n === 2), 2, 'and a drag throws another');
    // SHOWER, then what a busy universe costs.
    await page.locator(`${WINDOW} [data-backdrop-knob="shower"]`).click();
    // A planet or two can meet the suns just made before it is counted (13 of 14 on 2026-11-30): the exact dozen is the check's.
    const showered = await addedSoon((n) => n >= 12);
    assert.ok(showered >= 12 && showered <= 14, `SHOWER throws in a dozen planets (ADDED ${showered})`);
    await page.locator(`${WINDOW} [data-backdrop-knob="hole"]`).click();
    const holed = await addedSoon((n) => n > showered);
    assert.ok(holed >= showered && holed <= showered + 1, `BLACK HOLE adds one (ADDED ${showered}, then ${holed})`);
    await sleep(1500);
    await shot(page, 'powers-shower');
    // BLACK HOLES (STARFIELDPLUS-3 step 2): the hole just added bends the sky behind it; at 0 it sits on the sky as it did.
    const holesKnob = page.locator(`${WINDOW} input[data-backdrop-knob="holes"]`);
    await holesKnob.fill('0');
    await sleep(400);
    await keep(page, 'k0');
    await shot(page, 'holes-0');
    await holesKnob.fill('50');
    await sleep(400);
    await keep(page, 'k5');
    await shot(page, 'holes-50');
    await sleep(400);
    await keep(page, 'k6');
    console.log(`      BLACK HOLES: ${await differ(page, 'k0', 'k5')} cells changed from 0 to 50, against ${await differ(page, 'k5', 'k6')} in the same time at 50 (logged; the bending is the check's)`);
    const busyCost = await cost(page, 3);
    console.log(`      POWERS, BUSY: ${busyCost.fps.toFixed(1)} frames a second (95% of frames within ${busyCost.p95.toFixed(1)} ms); main thread busy ${busyCost.busy.toFixed(0)} ms a second, scripts ${busyCost.script.toFixed(0)} ms`);
    // Against the same browser's quiet universe, so a loaded machine doesn't fail it.
    assert.ok(busyCost.fps > Math.min(50, universe.fps * 0.75), `a busy universe runs nearly as smoothly as a quiet one (${busyCost.fps.toFixed(1)} frames a second, against ${universe.fps.toFixed(1)})`);
    // CLEAR first (R1204-08), so NOVA's planets are all there is to count: the shower's planets fall into the black hole or
    // meet the suns while A BIG ONE flies (ADDED 11 and 14 just before NOVA, 2026-12-05), so "more than 15 after it" failed at
    // ADDED 9 (a run that had lost more of them first).
    await page.locator(`${WINDOW} [data-backdrop-knob="clear"]`).click();
    assert.equal(await addedSoon((n) => n === 0), 0, 'CLEAR puts the universe back');
    // NOVA: the sun you are at blows apart: a burst of sparks, its planets added as loose bodies. A BIG ONE first, so the sun
    // has planets to set loose (the nearest out in the open may have none): it keeps as many as PLANETS lets a sun keep, six
    // at most asked, and NOVA sets every one it shows loose.
    const family = Math.min(6, Number(await page.locator(`${WINDOW} input[data-backdrop-knob="planets"]`).inputValue()));
    await page.locator(`${WINDOW} [data-backdrop-knob="big"]`).click();
    await sleep(5000);
    assert.ok(/AT [A-Z]/.test(await meterText()), 'A BIG ONE flies to a system before NOVA');
    await keep(page, 'w');
    await page.locator(`${WINDOW} [data-backdrop-knob="nova"]`).click();
    await sleep(120);
    await keep(page, 'x');
    const blown = await shifted(page, 'w', 'x');
    await shot(page, 'powers-nova');
    const loose = await addedSoon((n) => n >= family);
    assert.ok(family >= 1 && loose >= family, `NOVA sets the sun's planets loose (ADDED ${loose} from 0, its family ${family})`);
    pass(`POWERS: SUN by press and by drag, SHOWER, BLACK HOLE, CLEAR, NOVA (${loose} planets set loose, ${blown} cells came or went); busy at ${busyCost.fps.toFixed(1)} frames a second`);
    await page.locator(`${WINDOW} [data-backdrop-knob="clear"]`).click();
    assert.equal(await addedSoon((n) => n === 0), 0, 'CLEAR puts the universe back after NOVA');
    await page.locator(`${WINDOW} [data-backdrop-knob="press-look"]`).click();
    pass('CLEAR: ADDED 0 again');

    console.log('MEMORY');
    // Half a minute of showers and black holes (the bodies run to the 160 kept and the oldest go), then CLEAR: the page's
    // memory, measured after a clean-up each time, must come back to where it was.
    const heap = async () => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('HeapProfiler.collectGarbage');
      await cdp.send('Performance.enable');
      const used = (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize').value;
      await cdp.detach();
      return used / 1048576;
    };
    const quiet = await heap();
    for (let n = 0; n < 18; n += 1) {
      await page.locator(`${WINDOW} [data-backdrop-knob="${n % 6 === 5 ? 'hole' : 'shower'}"]`).click();
      await sleep(2000);
    }
    const full = await addedNow();
    const crowded = await heap();
    await page.locator(`${WINDOW} [data-backdrop-knob="clear"]`).click();
    await addedSoon((n) => n === 0);
    await sleep(1000);
    const after = await heap();
    console.log(`      memory: ${quiet.toFixed(1)} MB calm, ${crowded.toFixed(1)} MB with ${full} bodies, ${after.toFixed(1)} MB after CLEAR`);
    assert.ok(full >= 120, `half a minute of showers fills the sandbox (ADDED ${full})`);
    assert.ok(crowded - quiet < 10, `a full sandbox costs under 10 MB (${(crowded - quiet).toFixed(1)} MB)`);
    assert.ok(after - quiet < 3, `after CLEAR the memory comes back (${quiet.toFixed(1)} MB, then ${after.toFixed(1)} MB)`);
    pass(`memory: ${(crowded - quiet).toFixed(1)} MB for a full sandbox, ${(after - quiet).toFixed(1)} MB left after CLEAR`);
    assert.deepEqual(errors, [], 'no page errors');
    await context.close();
    }

    console.log('TILE, FOR COMPARISON');
    ({ context, page, errors } = await open(browser, { backdrop: 'tile' }));
    const tile = await cost(page);
    console.log(`      TILE: ${tile.fps.toFixed(1)} frames a second; main thread busy ${tile.busy.toFixed(0)} ms a second, scripts ${tile.script.toFixed(0)} ms`);
    console.log(`      the universe's own cost: about ${(universe.busy - tile.busy).toFixed(0)} ms of main thread a second (${((universe.busy - tile.busy) / Math.max(1, universe.fps)).toFixed(2)} ms a frame)`);
    await context.close();
    // The old STARFIELD also paints the whole screen every frame: if it is as slow as the universe in this browser, the
    // machine is what limits the frames, not the universe's code.
    ({ context, page, errors } = await open(browser, { backdrop: 'starfield' }));
    await sleep(1500);
    const old = await cost(page);
    console.log(`      STARFIELD (the old one): ${old.fps.toFixed(1)} frames a second; main thread busy ${old.busy.toFixed(0)} ms a second, scripts ${old.script.toFixed(0)} ms`);
    await context.close();

    if (SKIP.includes('layers')) console.log('THE ORBIT LAYERS skipped (--skip layers)');
    else {
      console.log('THE ORBIT LAYERS (DESCENT push 3)');
      // In a browser the sky can't be held still (TIME goes no lower than 0.25: the planets always move), so what MAN-MADE
      // draws, cell for cell, is held by Temp/check-starfieldplus-descent.cjs on the sim itself, and the thread's picture is
      // the page's (check-starfieldplus-worker). Here: the switch, off at first; on, at a world followed, the sky goes on
      // drawing, nothing breaks; it is saved and still on after a reload.
      ({ context, page, errors } = await open(browser, { scene: { drift: 0, spin: 0, twinkle: 0, moments: 0, afterglow: 0, _d: 2 } }));
      await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(WINDOW).waitFor({ timeout: 30000 });
      const made = page.locator(`${WINDOW} [data-backdrop-knob="manmade"]`);
      assert.equal(await made.count(), 1, 'a MAN-MADE switch');
      assert.equal(await made.getAttribute('aria-pressed'), 'false', 'MAN-MADE is off at first');
      await page.locator(`${WINDOW} [data-backdrop-knob="nearest"]`).click();
      await sleep(5000);
      await page.locator(`${WINDOW} [data-backdrop-knob="follow"]`).click();
      await sleep(4000);
      const where = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      assert.ok(/AT [A-Z0-9-]+/.test(where), `a system visited, a planet followed (${where.slice(0, 70)})`);
      await made.click();
      await sleep(1500);
      assert.equal(await made.getAttribute('aria-pressed'), 'true', 'MAN-MADE on');
      await keep(page, 'o1');
      await sleep(700);
      await keep(page, 'o2');
      const alive = await differ(page, 'o1', 'o2');
      assert.ok(alive > 0, `with MAN-MADE on the sky goes on drawing (${alive} cells change in 0.7 s)`);
      const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.site.backdrop.starfieldplus.v1') ?? '{}').manmade);
      assert.equal(stored, true, 'MAN-MADE on is saved with the other knobs');
      await shot(page, 'layers-manmade');
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
      await sleep(2000);
      await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(WINDOW).waitFor({ timeout: 30000 });
      assert.equal(await page.locator(`${WINDOW} [data-backdrop-knob="manmade"]`).getAttribute('aria-pressed'), 'true', 'and still on after a reload');
      await page.locator(`${WINDOW} [data-backdrop-knob="manmade"]`).click();
      await sleep(800);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.site.backdrop.starfieldplus.v1') ?? '{}').manmade), undefined, 'off again: the default, so the lean copy drops it');
      pass(`THE ORBIT LAYERS: MAN-MADE off at first; on at ${(where.match(/AT [A-Z0-9-]+/) ?? [''])[0]}, the sky draws on (${alive} cells in 0.7 s); saved, still on after a reload, off again back to the default`);
      assert.deepEqual(errors, [], 'no page errors');
      await context.close();
    }

    if (SKIP.includes('air')) console.log('INTO THE AIR skipped (--skip air)');
    else {
      console.log('INTO THE AIR (DESCENT push 4)');
      // The wheel (here the = key) goes on past SKYLINE into a planet's air; ESC then climbs back up to SKYLINE and stays on
      // the planet, and only the next ESC leaves. (What the air draws, cell for cell, and how far down it goes, are
      // Temp/check-starfieldplus-descent.cjs's: a browser's sky can't be held still, and the thread's picture is the page's.)
      ({ context, page, errors } = await open(browser, { scene: { drift: 0, spin: 0, twinkle: 0, moments: 0, afterglow: 0, _d: 2 } }));
      const sheet = async () => {
        await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
        await page.locator(WINDOW).waitFor({ timeout: 30000 });
      };
      const shut = async () => {
        await page.keyboard.press('Escape');
        await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
        await sleep(300);
      };
      // The sky's keys are heard only with nothing in focus (the page itself).
      const sky = async (key) => {
        await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
        await page.keyboard.press(key);
      };
      const meter = async () => {
        await sheet();
        const text = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
        await shut();
        return text;
      };
      await sheet();
      await page.locator(`${WINDOW} [data-backdrop-knob="nearest"]`).click();
      await sleep(5000);
      await page.locator(`${WINDOW} [data-backdrop-knob="follow"]`).click();
      await sleep(4000);
      await shut();
      const at = await meter();
      const planet = (at.match(/AT .*?, PLANET \d+/) ?? [null])[0];
      assert.ok(planet !== null, `a planet followed (${at.slice(0, 70)})`);
      await sleep(1000);
      await keep(page, 'a0');
      // Bare sky: the cells in the empty sky's own colour (the commonest in the open view before going in).
      const bare = (name) =>
        page.evaluate(([first, second]) => {
          const counts = new Map();
          for (const c of window.__kept[first].cells) counts.set(c, (counts.get(c) ?? 0) + 1);
          const ground = [...counts].sort((x, y) => y[1] - x[1])[0][0];
          const cells = window.__kept[second].cells;
          let all = 0;
          for (const c of cells) if (c === ground) all += 1;
          return all / cells.length;
        }, ['a0', name]);
      // Down: every notch the wheel has, and a few seconds for the spring to land. The = key, not +: Playwright reads a
      // lone '+' as the joint of a key chord and presses nothing (2026-12-04, this section's first run went nowhere).
      for (let n = 0; n < 24; n += 1) {
        await sky('=');
        await sleep(150);
      }
      await sleep(5000);
      await keep(page, 'a1');
      const went = await differ(page, 'a0', 'a1');
      const cellCount = await page.evaluate(() => window.__kept.a1.cells.length);
      const [openBare, lowBare] = [await bare('a0'), await bare('a1')];
      assert.ok(went > cellCount * 0.4, `the wheel rolls in: ${went} of ${cellCount} cells changed`);
      assert.ok(lowBare < openBare / 2, `down in the air the bare sky is mostly gone (${(openBare * 100).toFixed(0)}% bare in the open, ${(lowBare * 100).toFixed(0)}% at the bottom)`);
      await shot(page, 'air-bottom');
      const low = await cost(page, 3);
      console.log(`      IN THE AIR: ${low.fps.toFixed(1)} frames a second at the bottom (95% of frames within ${low.p95.toFixed(1)} ms); main thread busy ${low.busy.toFixed(0)} ms a second`);
      const down = await meter();
      assert.ok(down.includes(planet), `rolled all the way in, still on the planet (${down.slice(0, 70)})`);
      // ESC: climbs back up to SKYLINE, still on the planet (before push 4 the first ESC left).
      await sleep(1000);
      await sky('Escape');
      await sleep(5000);
      await keep(page, 'a2');
      const climbed = await differ(page, 'a1', 'a2');
      const upBare = await bare('a2');
      assert.ok(climbed > cellCount * 0.1, `ESC climbs: ${climbed} of ${cellCount} cells changed on the way up`);
      assert.ok(upBare > lowBare, `back at SKYLINE more bare sky shows than down in the air (${(lowBare * 100).toFixed(0)}% -> ${(upBare * 100).toFixed(0)}%)`);
      const up = await meter();
      assert.ok(up.includes(planet), `ESC down in the air climbs back up and stays on the planet (${up.slice(0, 70)})`);
      await sleep(1000);
      await sky('Escape');
      await sleep(3000);
      const left = await meter();
      assert.ok(/FREE FLIGHT/.test(left), `the next ESC leaves (${left.slice(0, 50)})`);
      assert.deepEqual(errors, [], 'no page errors');
      pass(`INTO THE AIR: rolled in at ${planet} (${went} cells changed; bare sky ${(openBare * 100).toFixed(0)}% -> ${(lowBare * 100).toFixed(0)}%), ESC climbed back up still on it (${climbed} cells changed; bare ${(upBare * 100).toFixed(0)}%), the next ESC left; ${low.fps.toFixed(1)} frames a second at the bottom`);
      await context.close();
    }

    if (SKIP.includes('weather')) console.log('CLIMATE AND WEATHER skipped (--skip weather)');
    else {
      console.log('CLIMATE AND WEATHER (DESCENT push 5)');
      ({ context, page, errors } = await open(browser, { scene: { drift: 0, spin: 0, twinkle: 0, moments: 0, afterglow: 0, _d: 2 } }));
      const sheet = async () => {
        await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
        await page.locator(WINDOW).waitFor({ timeout: 30000 });
      };
      const shut = async () => {
        await page.keyboard.press('Escape');
        await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
        await sleep(300);
      };
      const sky = async (key) => {
        await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
        await page.keyboard.press(key);
      };
      await sheet();
      await page.locator(`${WINDOW} [data-backdrop-knob="nearest"]`).click();
      await sleep(5000);
      await page.locator(`${WINDOW} [data-backdrop-knob="follow"]`).click();
      await sleep(4000);
      const at = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      await shut();
      const planet = (at.match(/AT .*?, PLANET \d+/) ?? [null])[0];
      assert.ok(planet !== null, `a planet followed (${at.slice(0, 70)})`);
      // To SKYLINE: notches until the air would begin (about ten from where a follow lands), then a few seconds to land
      // and for the weather of the system to catch up with the clock.
      for (let n = 0; n < 12; n += 1) {
        await sky('=');
        await sleep(150);
      }
      await sleep(8000);
      await shot(page, 'weather-skyline');
      const high = await cost(page, 5);
      for (let n = 0; n < 12; n += 1) {
        await sky('=');
        await sleep(150);
      }
      await sleep(5000);
      await shot(page, 'weather-air');
      const low = await cost(page, 5);
      console.log(`      WEATHER at ${planet}: ${high.fps.toFixed(1)} frames a second near SKYLINE (95% within ${high.p95.toFixed(1)} ms, main thread busy ${high.busy.toFixed(0)} ms a second); ${low.fps.toFixed(1)} in the air (${low.p95.toFixed(1)} ms, busy ${low.busy.toFixed(0)})`);
      assert.ok(high.fps > 40 && low.fps > 40, `the sky keeps its pace with the weather on (${high.fps.toFixed(1)} and ${low.fps.toFixed(1)} frames a second)`);
      assert.deepEqual(errors, [], 'no page errors');
      pass(`CLIMATE AND WEATHER: at ${planet}, near SKYLINE ${high.fps.toFixed(1)} and in the air ${low.fps.toFixed(1)} frames a second with the weather on; no page errors`);
      await context.close();
    }

    if (SKIP.includes('sky')) console.log('THE SKY skipped (--skip sky)');
    else {
      console.log('THE SKY (DESCENT push 6)');
      // Down in a planet's air with MAN-MADE on: the thread draws the sky's lights (lightning in its storms, meteors, glints,
      // contrails, a missile now and then) every frame at speed, and nothing breaks. (Where each light goes, cell for cell,
      // and that each comes from the clock, the storm grid and the wind, are Temp/check-starfieldplus-descent.cjs's: a
      // browser's sky can't be held still.)
      ({ context, page, errors } = await open(browser, { scene: { drift: 0, spin: 0, twinkle: 0, moments: 0, afterglow: 0, manmade: true, _d: 2 } }));
      const sheet = async () => {
        await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
        await page.locator(WINDOW).waitFor({ timeout: 30000 });
      };
      const shut = async () => {
        await page.keyboard.press('Escape');
        await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
        await sleep(300);
      };
      const sky = async (key) => {
        await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
        await page.keyboard.press(key);
      };
      await sheet();
      assert.equal(await page.locator(`${WINDOW} [data-backdrop-knob="manmade"]`).getAttribute('aria-pressed'), 'true', 'MAN-MADE on (saved before the page opened)');
      await page.locator(`${WINDOW} [data-backdrop-knob="nearest"]`).click();
      await sleep(5000);
      await page.locator(`${WINDOW} [data-backdrop-knob="follow"]`).click();
      await sleep(4000);
      const at = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      await shut();
      const planet = (at.match(/AT .*?, PLANET \d+/) ?? [null])[0];
      assert.ok(planet !== null, `a planet followed (${at.slice(0, 70)})`);
      for (let n = 0; n < 24; n += 1) {
        await sky('=');
        await sleep(150);
      }
      await sleep(6000);
      await keep(page, 's0');
      await sleep(2000);
      await keep(page, 's1');
      const moved = await differ(page, 's0', 's1');
      await shot(page, 'sky-air-manmade');
      const low = await cost(page, 5);
      console.log(`      THE SKY at ${planet}: ${low.fps.toFixed(1)} frames a second in the air with MAN-MADE on (95% within ${low.p95.toFixed(1)} ms, main thread busy ${low.busy.toFixed(0)} ms a second); ${moved} cells changed in 2 s with the sky held still`);
      assert.ok(low.fps > 40, `the sky keeps its pace down in the air with its lights (${low.fps.toFixed(1)} frames a second)`);
      assert.ok(moved > 0, `things move in the sky with drift, spin and twinkle off (${moved} cells in 2 s)`);
      assert.deepEqual(errors, [], 'no page errors');
      pass(`THE SKY: at ${planet}, in the air with MAN-MADE on, ${low.fps.toFixed(1)} frames a second, ${moved} cells moved in 2 s; no page errors`);
      await context.close();
    }

    if (SKIP.includes('sweep')) console.log('THE 7a SWEEP skipped (--skip sweep)');
    else {
      console.log('THE 7a SWEEP (B3: the horizon kept on the screen)');
      // The coordinator's drive step 1 (2026-12-06): down at the bottom, the orbit dragged round under the planet (a drag up
      // the bare desk tips it up; a third of the screen's height asks for some +1.2, from about -0.3) used to pin the view at
      // its ±1.5 clamp, looking down, the screen all ground (Luke's shot). Now the view's own pitch is held at 1.4 and the
      // horizon stays on: the top tenth of the screen is unlike its bottom tenth (`topLikeBottom`: on the sim's own frames
      // 0.00 held and after with the fix, 0.85 to 0.97 without it; 0.00 on this drive's own 1920x1080 frames).
      // Steps 3 and 5 are not driven: the night side through the ground's ripple (B5) is Temp/check-starfieldplus-descent.cjs's,
      // cell for cell. A browser can't hold the sky still or keep the night side in view (the orbit turns by itself), and
      // lightning, boats and the turn light up cells as well: on the sim's frames the most lit up between two frames was 12%
      // without the fix and 6% with it, too close to tell apart. The dark-stroke and vertical-edge census (B10, B11) is not
      // driven either: B10 was not seen gate by gate in the sim, and B11 (a sun bigger than the screen cut by a straight line)
      // is held cell for cell by the descent check, which a browser can't put a sun that big in front of on demand.
      for (const [width, height] of [[1366, 768], [1920, 1080]]) {
        ({ context, page, errors } = await open(browser, { width, height, scene: { drift: 0, spin: 0, twinkle: 0, moments: 0, afterglow: 0, manmade: true, _d: 2 } }));
        const sheet = async () => {
          await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
          await page.locator(WINDOW).waitFor({ timeout: 30000 });
        };
        const shut = async () => {
          await page.keyboard.press('Escape');
          await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
          await sleep(300);
        };
        const sky = async (key) => {
          await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
          await page.keyboard.press(key);
        };
        await sheet();
        await page.locator(`${WINDOW} [data-backdrop-knob="nearest"]`).click();
        await sleep(5000);
        await page.locator(`${WINDOW} [data-backdrop-knob="follow"]`).click();
        await sleep(4000);
        const at = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
        await shut();
        const planet = (at.match(/AT .*?, PLANET \d+/) ?? [null])[0];
        assert.ok(planet !== null, `a planet followed (${at.slice(0, 70)})`);
        for (let n = 0; n < 24; n += 1) {
          await sky('=');
          await sleep(150);
        }
        await sleep(6000);
        // A column of bare desk (beside the site's window) to drag up, from three fifths of the way down.
        const [fromY, toY] = [Math.round(height * 0.62), Math.round(height * 0.29)];
        const deskX = await page.evaluate(([ys]) => {
          for (let x = 30; x < window.innerWidth - 30; x += 20) {
            const bare = ys.every((y) => {
              const under = document.elementFromPoint(x, y);
              return under !== null && under.closest('[data-site-window="desk"]') !== null && under.closest('[data-site-window="frame"]') === null;
            });
            if (bare) return x;
          }
          return null;
        }, [[fromY, toY]]);
        assert.ok(deskX !== null, `${width}x${height}: a column of bare desk to drag up`);
        await keep(page, 'h0');
        await shot(page, `sweep-before-${width}`);
        const before = await topLikeBottom(page, 'h0');
        const cellCount = await page.evaluate(() => window.__kept.h0.cells.length);
        await page.mouse.move(deskX, fromY);
        await page.mouse.down();
        await sleep(200);
        await page.mouse.move(deskX, toY, { steps: 8 });
        await sleep(1200);
        await keep(page, 'h1');
        const held = await topLikeBottom(page, 'h1');
        await shot(page, `sweep-held-${width}`);
        await page.mouse.up();
        await sleep(2500);
        await keep(page, 'h2');
        const after = await topLikeBottom(page, 'h2');
        const turned = await differ(page, 'h0', 'h1');
        assert.ok(turned > cellCount * 0.2, `${width}x${height}: the drag turned the view (${turned} of ${cellCount} cells changed)`);
        assert.ok(held < 0.5 && after < 0.5, `${width}x${height}: dragged under the planet, the horizon stays on the screen: the top tenth ${(held * 100).toFixed(0)}% like the bottom tenth while held, ${(after * 100).toFixed(0)}% after (${(before * 100).toFixed(0)}% before the drag)`);
        assert.deepEqual(errors, [], 'no page errors');
        pass(`THE 7a SWEEP at ${width}x${height}: at ${planet}, dragged up ${fromY - toY} px at the bottom, the top tenth like the bottom tenth ${(before * 100).toFixed(0)}% before, ${(held * 100).toFixed(0)}% held, ${(after * 100).toFixed(0)}% after`);
        await context.close();
      }
    }

    if (SKIP.includes('sound')) console.log('SKY SOUND skipped (--skip sound)');
    else {
      // SKY SOUND is CYCLICAL OMEGA's only (2026-12-06: STARFIELDPLUS is frozen as tag starfieldplus-1). Here: STARFIELDPLUS
      // costs nothing for it. Given a skysound value it has no knob for, down in a planet's air, before and after a real
      // press: the page part (app/components/backdrops/SkySound.tsx) draws nothing (not even its mark), and no sound engine
      // (AudioContext) is made by anything, before or after the press. Playing, the hidden tab and leaving the air are driven on OMEGA
      // once its galaxy hears (features.skySound) and its def has the knob (CYCLICAL's hookup).
      console.log('SKY SOUND (R1205-18): STARFIELDPLUS costs nothing');
      const mark = (pg) =>
        pg.evaluate(() => {
          const el = document.querySelector('[data-sky-sound]');
          return { mark: el === null ? null : { state: el.dataset.skySound, level: Number(el.dataset.skySoundLevel), nodes: el.dataset.skySoundNodes }, engines: window.__audioContexts ?? null, pressed: navigator.userActivation?.hasBeenActive ?? null };
        });
      const scriptKey = (pg, key) => pg.evaluate((k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k })), key);
      const scriptClick = (pg, selector) => pg.evaluate((sel) => document.querySelector(sel).click(), selector);
      ({ context, page, errors } = await open(browser, { countAudio: true, scene: { drift: 0, spin: 0, twinkle: 0, moments: 0, afterglow: 0, manmade: true, skysound: 60, _d: 2 } }));
      // Down into a planet's air with no press: the window opened, NEAREST and FOLLOW clicked, shut, 24 zoom-ins, by script.
      await scriptClick(page, '[data-backdrop-key]');
      await page.locator(WINDOW).waitFor({ timeout: 30000 });
      await scriptClick(page, `${WINDOW} [data-backdrop-knob="nearest"]`);
      await sleep(5000);
      await scriptClick(page, `${WINDOW} [data-backdrop-knob="follow"]`);
      await sleep(4000);
      const meters = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      // Shut by its close key clicked by script (a real ESC would be a press).
      await scriptClick(page, `${WINDOW} [data-window-key="close"]`);
      await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
      for (let n = 0; n < 24; n += 1) {
        await scriptKey(page, '=');
        await sleep(150);
      }
      await sleep(6000);
      const before = await mark(page);
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press('=');
      await sleep(2500);
      const after = await mark(page);
      console.log(`      SKY SOUND on STARFIELDPLUS: ${(meters.match(/AT .*?, PLANET \d+/) ?? ['(no planet line)'])[0]}; before a press ${JSON.stringify(before)}; after one ${JSON.stringify(after)}`);
      assert.ok(!/WIND HERE|STORM HERE|FLASHES/.test(meters), `STARFIELDPLUS's meters carry no SKY SOUND readings (${meters.slice(0, 200)})`);
      // (Playwright's scripted calls count as gestures to the browser, so 'pressed' can read true before the real key: the claim
      // that stands is that nothing makes a sound engine at all, before or after the real press.)
      assert.ok(before.mark === null && before.engines === 0, `before the real press: nothing drawn, no sound engine made by anything (${JSON.stringify(before)})`);
      assert.ok(after.pressed === true && after.mark === null && after.engines === 0, `after a real press, down in the air: still nothing drawn, no sound engine made (${JSON.stringify(after)})`);
      assert.deepEqual(errors, [], 'no page errors');
      pass(`SKY SOUND: STARFIELDPLUS costs nothing (nothing drawn, ${after.engines} sound engines made, before or after a real press)`);
      await context.close();
    }

    if (SKIP.includes('terrain')) console.log('TERRAIN ON OMEGA skipped (--skip terrain)');
    else await terrainOnOmega(browser);
    if (SKIP.includes('omegasound')) console.log('SKY SOUND ON OMEGA skipped (--skip omegasound)');
    else await skySoundOnOmega(browser);

    // A dialogue that is showing still takes ESC first (the coordinator, 2026-12-06, with the fix that stopped the loading
    // screen's hidden dialogue from taking it): the tour's card is open over the board, the settings window behind it; ESC
    // ends the tour and leaves the window.
    console.log('A SHOWING DIALOGUE KEEPS ESC');
    ({ context, page, errors } = await open(browser, { width: 1440, height: 900 }));
    await page.evaluate(() => {
      localStorage.setItem('debaser.tour.drive', '1');
      localStorage.removeItem('debaser.tour.v2');
    });
    await page.reload({ waitUntil: 'load', timeout: 180000 });
    await page.locator('[data-tour-card]').waitFor({ timeout: 60000 });
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    await sleep(500);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.keyboard.press('Escape');
    for (let n = 0; n < 25 && (await page.locator('[data-tour-card]').count()) > 0; n += 1) await sleep(200);
    assert.equal(await page.locator('[data-tour-card]').count(), 0, 'ESC ends the tour (its card, a dialogue, is over everything)');
    await sleep(800);
    assert.equal(await page.locator(WINDOW).count(), 1, 'and the same ESC leaves the settings window behind the tour open');
    pass('A SHOWING DIALOGUE KEEPS ESC: the tour ended, the window behind it still open');
    await context.close();

    console.log('REDUCED MOTION, 1366 AND 390');
    ({ context, page, errors } = await open(browser, { motion: 'reduce' }));
    assert.equal(await page.locator('[data-backdrop-running="still"]').count(), 1, 'reduced motion: a still frame');
    await keep(page, 'r1');
    await page.mouse.click(40, 540);
    await sleep(800);
    await keep(page, 'r2');
    assert.equal(await differ(page, 'r1', 'r2'), 0, 'reduced motion: nothing moves, a press neither');
    assert.ok((await census(page, 'r1')).lit > 1000, 'and the still frame is the universe');
    pass('reduced motion: one still universe, unmoved by a press');
    await context.close();
    ({ context, page, errors } = await open(browser, { width: 1366, height: 768 }));
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    await sleep(500);
    const room = await page.evaluate((selector) => {
      const win = document.querySelector(selector);
      return [...win.querySelectorAll('*')].filter((el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)).length;
    }, WINDOW);
    assert.equal(room, 0, '1366x768: the settings sheet needs no scrolling');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(1500);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '390 wide: no sideways scroll');
    pass('1366: the sheet fits; 390: no sideways scroll');
    assert.deepEqual(errors, [], 'no page errors');
    await context.close();
  } finally {
    await browser.close();
  }
  console.log(`\nstarfieldplus drive: ${passed} passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
