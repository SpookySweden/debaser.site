/**
 * OMEGA PLACES, part 7 (DEPTH): the cosmos frame timed at zoom 1, 16 and 48 (the camera put on the densest dots, as
 * scripts/cyclical-frame.cjs does), centred on the biggest hole at 16 and 48, and with several holes of disc 13 to 30; and the
 * pictures the design names, written as PNG.
 *   node Temp/OMEGA-PLACES/frames.cjs [--pictures <folder>] [--no-time] [--rim <path to lensing.js whose bendRim to wire>]
 * One ALONE step (a time limit of its own, 10 minutes).
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'omega-depth-out');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
setTimeout(() => {
  console.error('frames: stopped at its 10-minute limit');
  process.exit(3);
}, 10 * 60_000).unref();

const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(
  process.execPath,
  [TSC, '--strictNullChecks', 'app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cycle.ts', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/places.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: ROOT, stdio: 'inherit' },
);
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const P = require(path.join(OUT, 'cyclical', 'places.js'));
const E = require(path.join(OUT, 'engine.js'));
if (arg('--rim', '')) {
  S.RIM.bend = require(path.resolve(arg('--rim', ''))).bendRim;
  console.log('bendRim wired from', arg('--rim', ''));
}

const [w, h] = [456, 256];
const hex = (value) => E.pixelFromHex(value);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' };
const pixels = new Uint32Array(w * h);
const base = C.CYCLE_EPOCH + 24 * 60 * 60_000;

function freshAt(f) {
  const start = base + f * 60 * 60_000;
  S.CYCLICAL_CLOCK.now = () => start;
  return { state: S.cyclicalEngine.init(env, values), start };
}
function frame(state, start, k) {
  S.CYCLICAL_CLOCK.now = () => start + k * 33;
  S.cyclicalEngine.step(state, values, env);
  S.cyclicalEngine.render(state, values, pixels, palette, env);
}
function setCam(state, x, y, z) {
  state.root.cam = { x, y, z };
  state.root.camTo = { x, y, z };
}
function biggestHole(state) {
  let best = -1;
  for (let k = 0; k < state.cycle.holes.length; k += 1) if (best < 0 || state.rails.holeMass[k] > state.rails.holeMass[best]) best = k;
  return best;
}
function densest(state) {
  S.cyclicalEngine.render(state, values, pixels, palette, env);
  let best = -1;
  let at = { x: w >> 1, y: h >> 1 };
  for (let y0 = 0; y0 + 16 <= h; y0 += 8) {
    for (let x0 = 0; x0 + 16 <= w; x0 += 8) {
      let lit = 0;
      for (let y = y0; y < y0 + 16; y += 1) for (let x = x0; x < x0 + 16; x += 1) if (pixels[y * w + x] !== 0) lit += 1;
      if (lit > best) {
        best = lit;
        at = { x: x0 + 8, y: y0 + 8 };
      }
    }
  }
  return at;
}

function timeCase(label, zoom, where) {
  if (arg('--only', '') && !label.includes(arg('--only', ''))) return;
  const all = [];
  for (const f of [0.15, 0.33, 0.5, 0.7, 0.84]) {
    const { state, start } = freshAt(f);
    if (where === 'dense' && zoom > 1) {
      env.pointer = { ...densest(state), down: false };
      for (let n = 0; n < 60 && state.root.camTo.z < zoom; n += 1) S.cyclicalEngine.action(state, 'wheel-in', values, env);
      env.pointer = null;
    } else if (where === 'biggest') {
      const k = biggestHole(state);
      setCam(state, state.rails.holeX[k], state.rails.holeY[k], zoom);
    } else if (where === 'several') {
      // The holes between disc 13 and 30 cells, as many as there are: the camera where most of them show.
      setCam(state, 0.5, 0.25, zoom);
    }
    const times = [];
    for (let k = 1; k <= 120; k += 1) {
      const t0 = performance.now();
      frame(state, start, k);
      if (k > 20) times.push(performance.now() - t0);
    }
    all.push(...times);
  }
  all.sort((a, b) => a - b);
  console.log(`  ${label.padEnd(34)} median ${all[all.length >> 1].toFixed(2)} ms, 95% ${all[Math.floor(all.length * 0.95)].toFixed(2)} ms`);
}

/** A PNG of the pixels, each cell drawn 3 by 3. */
function savePng(file, scale = 3) {
  const W2 = w * scale;
  const H2 = h * scale;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    const row = y * (W2 * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < W2; x += 1) {
      const p = pixels[Math.floor(y / scale) * w + Math.floor(x / scale)];
      raw[row + 1 + x * 3] = p & 255;
      raw[row + 2 + x * 3] = (p >>> 8) & 255;
      raw[row + 3 + x * 3] = (p >>> 16) & 255;
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W2, 0);
  head.writeUInt32BE(H2, 4);
  head[8] = 8;
  head[9] = 2;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

console.log(`CYCLICAL OMEGA DEPTH, ${w} x ${h} cells at HIGH, on ${require('node:os').cpus()[0].model.trim()}; ZOOM.most ${S.ZOOM.most}`);
if (!process.argv.includes('--no-time')) {
  timeCase('zoom 1', 1, 'dense');
  timeCase('zoom 16 (densest)', 16, 'dense');
  timeCase('zoom 48 (densest)', 48, 'dense');
  timeCase('zoom 16 on the biggest hole', 16, 'biggest');
  timeCase('zoom 48 on the biggest hole', 48, 'biggest');
  timeCase('zoom 4 at the middle (several holes)', 4, 'several');
  console.log('  (budget at HIGH: median 4, 95% 6, ALONE on SERVER)');
}

const dir = arg('--pictures', '');
if (dir) {
  const f = 0.5;
  const shots = [];
  const { state, start } = freshAt(f);
  for (let k = 1; k <= 5; k += 1) frame(state, start, k);
  const places = P.placesOf(state.cycle);
  const m = state.cycle.matter;
  const pick = (placeCode, minHole) => {
    // The dot whose galaxy is of that place and whose neighbours are too (the middle of a knot, a thread, a void).
    let best = -1;
    let score = -1;
    for (let i = 0; i < m.n; i += 3) {
      if (state.rails.matterIn[i] === 1 || places.place[P.patchIndexOf(m.qx[i], m.qy[i])] !== placeCode) continue;
      let nearest = Infinity;
      for (let k = 0; k < state.cycle.holes.length; k += 1) nearest = Math.min(nearest, Math.hypot(state.rails.holeX[k] - state.rails.matterX[i], (state.rails.holeY[k] - state.rails.matterY[i]) * 2));
      if (nearest < minHole) continue;
      let near = 0;
      for (let j = 0; j < m.n; j += 11) {
        if (Math.hypot(state.rails.matterX[j] - state.rails.matterX[i], (state.rails.matterY[j] - state.rails.matterY[i]) * 2) < 0.02) near += 1;
      }
      const s = placeCode === 0 ? -near : near;
      if (best < 0 || s > score) {
        best = i;
        score = s;
      }
    }
    return best;
  };
  const kinds = { knot: pick(2, 0.03), thread: pick(1, 0.05), void: pick(0, 0.05) };
  let tickAt = 0;
  const big = biggestHole(state);
  const jobs = [];
  for (const z of [1, 4, 16, 48]) {
    for (const [name, dot] of Object.entries(kinds)) jobs.push([`${name}-zoom${z}`, () => S.centreOnDot(state, dot, z)]);
    if (z !== 4) jobs.push([`biggest-hole-zoom${z}`, () => setCam(state, state.rails.holeX[big], state.rails.holeY[big], z)]);
  }
  jobs.push(['web-zoom1-home', () => setCam(state, 0.5, 0.25, 1)]);
  for (const [name, put] of jobs) {
    put();
    for (let k = 0; k < 7; k += 1) frame(state, start, 6 + (tickAt += 1));
    savePng(path.join(dir, `${name}.png`));
    {
      // The share of the picture that is background and the share of the lit cells in each of the four web tones.
      const lut = [...state.gooLut];
      const tones = [0, 0, 0, 0];
      let dark = 0;
      for (const p of pixels) {
        const k = lut.indexOf(p);
        if (k >= 0) tones[k] += 1;
        else if (p === 0) dark += 1;
      }
      const lit = tones.reduce((x, y) => x + y, 0);
      console.log(`  ${name.padEnd(22)} background ${(100 * dark / pixels.length).toFixed(0)}%, web tones ${tones.map((n) => (lit ? (100 * n / lit).toFixed(0) : 0) + '%').join(' ')} (of ${lit} lit)`);
    }
    shots.push(name);
  }
  console.log(`pictures: ${shots.join(', ')} -> ${dir}`);
}
