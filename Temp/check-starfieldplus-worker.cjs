/**
 * STARFIELD DESCENT push 2: STARFIELDPLUS on the background thread draws what the page draws, dot for dot
 * (SPEC-starfield-descent.md, push 2; Luke, 2026-12-04: "Move all to a worker first"). No browser: the thread's own file
 * (`app/lib/backdrops/backdrop.worker.ts`) runs here with a stand-in `self` and a stand-in OffscreenCanvas that keeps each
 * picture, and the same messages the page sends (`app/components/backdrops/CanvasBackdrop.tsx`: init, step in runs of 1 to 3,
 * press, action) are played to it and to the page's own way of drawing (step, the theme's ground, render, ground fill).
 *
 * Held here: the thread takes STARFIELDPLUS; every picture and every reading of the meters is the page's, in motion; with the
 * theme's ground under it (the far stars fade toward it); a SHIFT-press that moves one system; the wheel, the keys and FIND;
 * a resize starts afresh as on the page; MUSIC's loudness sent with a step lights the sky as the page's own reading does;
 * PHOTO makes the page's picture on the thread (screen-sized, on the black, dots square) and posts it back as one PNG file
 * for the page to save (the app's own save, `saveInApp`, lives on the page: `app/lib/backdrops/starfieldplus/photo.ts`).
 *
 * Compiled with the other sky checks' line (`--rootDir app/lib`; the run-checks header compiles it):
 * npx tsc app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/photo.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/starfieldplus-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

const OUT = path.join(__dirname, 'starfieldplus-out', 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { STARFIELD_PLUS_DEF } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const MUSIC = require(path.join(OUT, 'starfieldplus/music.js'));

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
};

// The thread's file, with a stand-in for the worker's global.
const replies = [];
global.self = { postMessage: (message) => replies.push(message) };
require(path.join(OUT, 'backdrop.worker.js'));
const thread = (message) => global.self.onmessage({ data: message });
// What the thread put in for MUSIC's reading (here the page and the thread share one copy of music.js: the page's run below
// puts its own in and this back after).
const threadLoudness = MUSIC.loudness.current;

/** A random stream from a seed, put in for Math.random so both ways draw the same "random" numbers. */
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const realRandom = Math.random;
const sha = (data) => crypto.createHash('sha1').update(Buffer.from(data.buffer, data.byteOffset, data.byteLength)).digest('hex').slice(0, 16);

const engine = ST.starfieldplusEngine;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const GROUND = E.pixel(24, 18, 40);
const vals = (changes = {}) => K.parseValues(STARFIELD_PLUS_DEF, { twinkle: 0, ...changes });

/**
 * The script both ways play: `['init', w, h]`, `['step', n, pointer]` (n steps then one picture, meters asked every 4th),
 * `['press', x, y, move]`, `['action', name]`, `['loud', level]` (MUSIC's reading for the steps after it).
 */
function onPage(script, values, ground, simGround = ground) {
  Math.random = seeded(7);
  try {
    let env = null;
    let state = null;
    let pixels = null;
    let loud = null;
    const shown = [];
    let k = 0;
    MUSIC.loudness.current = () => loud;
    for (const [what, a, b, c] of script) {
      if (what === 'init') {
        env = { w: a, h: b, pointer: null, solids: [], random: Math.random };
        state = engine.init(env, values);
        pixels = new Uint32Array(a * b);
      } else if (what === 'loud') loud = a;
      else if (what === 'press') engine.press(state, a, b, values, env, c);
      else if (what === 'action') engine.action(state, a, values, env);
      else if (what === 'step') {
        env.pointer = b ?? null;
        for (let n = 0; n < a; n += 1) engine.step(state, values, env);
        env.ground = simGround;
        engine.render(state, values, pixels, palette, env);
        if (ground !== 0) for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
        k += 1;
        shown.push({ picture: sha(pixels), meters: k % 4 === 0 ? JSON.stringify(engine.meters(state, values, env)) : null });
      }
    }
    return shown;
  } finally {
    MUSIC.loudness.current = threadLoudness;
    Math.random = realRandom;
  }
}

function onThread(script, values, ground) {
  Math.random = seeded(7);
  try {
    const pictures = [];
    const canvas = {
      width: 300,
      height: 150,
      getContext: () => ({
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
        putImageData: (image) => pictures.push(sha(image.data)),
      }),
    };
    const shown = [];
    let first = true;
    let loud = null;
    let k = 0;
    replies.length = 0;
    for (const [what, a, b, c] of script) {
      if (what === 'init') {
        thread({ type: 'init', engine: 'starfieldplus', canvas: first ? canvas : undefined, w: a, h: b, values, solids: [], palette, ground });
        first = false;
      } else if (what === 'loud') loud = a;
      else if (what === 'press') thread({ type: 'press', x: a, y: b, move: c });
      else if (what === 'action') thread({ type: 'action', name: a });
      else if (what === 'step') {
        k += 1;
        const before = pictures.length;
        thread({ type: 'step', steps: a, pointer: b ?? null, meters: k % 4 === 0, loud });
        const reply = replies.at(-1);
        if (reply?.type === 'failed') return { failed: reply.message };
        shown.push({ picture: pictures.length > before ? pictures.at(-1) : null, meters: reply?.meters ? JSON.stringify(reply.meters) : null });
      }
    }
    if (replies.some((reply) => reply.type === 'failed')) return { failed: replies.find((reply) => reply.type === 'failed').message };
    return shown;
  } finally {
    Math.random = realRandom;
  }
}

/** Plays a script both ways and holds every picture and reading the same. Returns how many pictures were compared. */
function same(name, script, values, ground) {
  const page = onPage(script, values, ground);
  const there = onThread(script, values, ground);
  ok(!('failed' in there), `${name}: the thread takes STARFIELDPLUS and keeps going (${there.failed ?? ''})`);
  ok(there.length === page.length, `${name}: as many pictures on the thread as on the page (${there.length} vs ${page.length})`);
  const firstOff = page.findIndex((shown, n) => shown.picture !== there[n].picture);
  ok(firstOff === -1, `${name}: every picture on the thread is the page's, dot for dot (first different: picture ${firstOff + 1} of ${page.length})`);
  const metersOff = page.findIndex((shown, n) => shown.meters !== there[n].meters);
  ok(metersOff === -1, `${name}: the meters read the same (first different: reading ${metersOff + 1})`);
  ok(new Set(page.map((shown) => shown.picture)).size > page.length / 2, `${name}: and the sky moves (the pictures are not all one)`);
  return page.length;
}

const W = 240;
const H = 135;
const runs = [1, 3, 2, 1, 3, 3, 1, 2];
const steps = (count, pointer = null) => Array.from({ length: count }, (_, n) => ['step', runs[n % runs.length], pointer]);
const told = [];

// 1. In motion, as the site starts it, with the theme's ground under the empty cells (the far stars fade toward it).
told.push(`motion ${same('in motion', [['init', W, H], ...steps(24)], vals(), 0)}`);
told.push(`ground ${same("on the theme's ground", [['init', W, H], ...steps(24)], vals(), GROUND)}`);
told.push(`rush ${same("RUSH on the theme's ground", [['init', W, H], ...steps(30)], vals({ mode: 'rush' }), GROUND)}`);
{
  // The ground is part of the picture, not only the empty cells (a far star near the ground is drawn toward it).
  const bare = onPage([['init', W, H], ...steps(12)], vals(), 0).map((shown) => shown.picture);
  const filled = onPage([['init', W, H], ...steps(12)], vals(), GROUND).map((shown) => shown.picture);
  const rushed = onPage([['init', W, H], ...steps(30)], vals({ mode: 'rush' }), GROUND).map((shown) => shown.picture);
  ok(bare.some((picture, n) => picture !== filled[n]), 'the ground changes the picture');
  // And not only through the empty cells: the far stages are drawn toward it, so the thread's engine must be told it too.
  const fillOnly = onPage([['init', W, H], ...steps(30)], vals({ mode: 'rush' }), GROUND, 0).map((shown) => shown.picture);
  ok(fillOnly.some((picture, n) => picture !== rushed[n]), 'the ground reaches the far stages, not only the empty cells (so the engine on the thread must be told it)');
}

// 2. The wheel, the keys and FIND (actions), and a pointer resting on the sky.
told.push(`actions ${same('wheel, keys, FIND', [['init', W, H], ...steps(6), ['action', 'wheel-in'], ...steps(4, { x: W / 2, y: H / 2, down: false }), ['action', 'wheel-in'], ['action', 'wheel-in'], ...steps(8), ['action', 'left'], ...steps(3), ['action', 'wide'], ...steps(6)], vals(), GROUND)}`);

// 3. A press that moves one system with SHIFT: found on the page (a spot where SHIFT changes what follows), then played both ways.
{
  const lead = [['init', W, H], ...steps(4)];
  let spot = null;
  search: for (let y = 6; y < H - 6; y += 6) {
    for (let x = 6; x < W - 6; x += 6) {
      const tail = [...steps(3, { x, y, down: true }), ...steps(3, { x: x + 20, y: y + 10, down: true }), ...steps(3)];
      const plain = onPage([...lead, ['press', x, y, false], ...tail], vals(), 0).at(-1).picture;
      const moved = onPage([...lead, ['press', x, y, true], ...tail], vals(), 0).at(-1).picture;
      if (plain !== moved) {
        spot = { x, y, tail };
        break search;
      }
    }
  }
  ok(spot !== null, 'somewhere on the sky SHIFT and a press do something a plain press does not');
  told.push(`shift ${same('a SHIFT-press', [...lead, ['press', spot.x, spot.y, true], ...spot.tail], vals(), GROUND)}`);
  told.push(`press ${same('a plain press', [...lead, ['press', spot.x, spot.y, false], ...spot.tail], vals(), GROUND)}`);
}

// 4. A resize starts afresh, as the page's build() does.
told.push(`resize ${same('a resize', [['init', W, H], ...steps(6), ['init', W + 40, H - 15], ...steps(6)], vals(), GROUND)}`);

// 5. MUSIC: the page's reading of the sound graph goes over with each step, and the sky answers it as on the page.
{
  const script = [['init', W, H], ['loud', 0.35], ...steps(10), ['loud', 0.05], ...steps(6), ['loud', null], ...steps(4)];
  told.push(`music ${same('MUSIC 100 with a song playing', script, vals({ music: 100 }), GROUND)}`);
  const quiet = onPage([['init', W, H], ...steps(10)], vals({ music: 100 }), GROUND).map((shown) => shown.picture);
  const loud = onPage([['init', W, H], ['loud', 0.35], ...steps(10)], vals({ music: 100 }), GROUND).map((shown) => shown.picture);
  ok(quiet.some((picture, n) => picture !== loud[n]), 'the loudness changes the picture (so the thread must be given it)');
}

// 6. PHOTO: the thread makes the picture from its own canvas with what the page sent (cell, screen size, black) and posts the
// file back; the page's 800 ms guard holds on the thread too; with nothing from the page (no `shot`), no picture.
async function photo() {
  const made = [];
  global.OffscreenCanvas = class {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.calls = [];
      made.push(this);
    }
    getContext() {
      const calls = this.calls;
      return {
        set fillStyle(value) {
          calls.push(['fillStyle', value]);
        },
        fillRect: (...a) => calls.push(['fillRect', ...a]),
        set imageSmoothingEnabled(value) {
          calls.push(['smoothing', value]);
        },
        drawImage: (source, ...a) => calls.push(['drawImage', source, ...a]),
      };
    }
    convertToBlob(options) {
      return Promise.resolve({ type: options?.type, from: this });
    }
  };
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  const canvas = {
    width: 300,
    height: 150,
    getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), putImageData: () => undefined }),
  };
  const shot = { cell: 4, width: 937, height: 521, black: 'rgb(9, 8, 7)' };
  replies.length = 0;
  thread({ type: 'init', engine: 'starfieldplus', canvas, w: W, h: H, values: vals(), solids: [], palette, ground: GROUND });
  thread({ type: 'step', steps: 1, pointer: null, meters: false });
  thread({ type: 'action', name: 'photo' });
  await settle();
  ok(!replies.some((reply) => reply.type === 'picture') && made.length === 0, 'PHOTO with nothing from the page makes no picture');
  thread({ type: 'action', name: 'photo', shot });
  await settle();
  const pictures = replies.filter((reply) => reply.type === 'picture');
  ok(pictures.length === 1, `PHOTO on the thread posts one picture to the page (${pictures.length})`);
  ok(!replies.some((reply) => reply.type === 'failed'), 'and the thread goes on');
  const blob = pictures[0].blob;
  ok(blob.type === 'image/png', `as a PNG file (${blob.type})`);
  const picture = blob.from;
  ok(picture.width === shot.width && picture.height === shot.height, `the size the page sent (the screen's at most): ${picture.width} x ${picture.height}`);
  const calls = picture.calls.map((call) => call.map((part) => (part === canvas ? 'THE SKY' : part)).join(' '));
  assert.deepEqual(
    calls,
    ['fillStyle rgb(9, 8, 7)', `fillRect 0 0 ${shot.width} ${shot.height}`, 'smoothing false', `drawImage THE SKY 0 0 ${W * shot.cell} ${H * shot.cell}`],
    "the page's picture: the black, then the sky's own canvas at the cell's size, dots kept square",
  );
  passed += 1;
  thread({ type: 'action', name: 'photo', shot });
  await settle();
  ok(replies.filter((reply) => reply.type === 'picture').length === 1, 'two quick presses make one file (the 800 ms guard)');
  // A step after a PHOTO is still answered as a step (the page counts a step's reply to send the next).
  replies.length = 0;
  thread({ type: 'step', steps: 1, pointer: null, meters: false });
  ok(replies.at(-1)?.type === 'drawn', 'and a step after it is answered as a step');
  delete global.OffscreenCanvas;
  return 'photo 1';
}

photo().then(
  (said) => {
    told.push(said);
    console.log(`ok: ${passed} assertions (DESCENT push 2: STARFIELDPLUS on the thread is the page's picture, dot for dot: ${told.join(', ')} pictures)`);
  },
  (failure) => {
    console.error(failure);
    process.exit(1);
  },
);
