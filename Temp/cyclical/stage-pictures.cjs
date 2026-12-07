// Push 3's pictures for the coordinator: one dot's galaxy per stage (UNLIT, YOUNG, BURNING, FADING, SPENT = ash, SWALLOWED),
// dived into by OMEGA's own engine in Node and drawn by its own render, in the site's inks (app/theme/tokens.css --dye-*),
// at 1366 x 768 (455 x 256 cells, 3 px a cell, as the page at that size), every window put away (no solids). The page cannot
// be steered to a dot of a chosen stage (a swallowed dot is not drawn, so never under the pointer), so the engine picks it.
// Also a 2 x 2 sheet of BURNING, SPENT, SWALLOWED and UNLIT side by side. Reads the plants' compile (mutate-dive's):
//   node Temp/cyclical/stage-pictures.cjs <out folder>
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'dive-plant-out', 'backdrops');
const DEST = process.argv[2] ?? path.join(ROOT, 'Temp', 'browse', 'cyclical', 'stages');
fs.mkdirSync(DEST, { recursive: true });

const O = require(path.join(OUT, 'cyclical/dive.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
S.AUTO.on = false;

// The site's inks.
const tokens = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const m = new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens);
  if (m !== null) palette[name] = E.pixelFromHex(m[1]);
}

const W = 455;
const H = 256;
const SCALE = 3;
const LENGTH = 60 * 60_000;
const at = (f) => {
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(f * LENGTH);
};
let seed = 12345;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const env = { w: W, h: H, pointer: null, solids: [], random, ground: 0 };
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const engine = O.omegaEngine;

// One dot per stage, not home, the first found through the cycle.
at(0.3);
const probe = engine.init(env, v);
engine.step(probe, v, env);
const cosmos = probe.cosmos;
const matter = cosmos.cycle.matter;
const found = new Map();
for (const f of [0.3, 0.45, 0.55, 0.62, 0.7, 0.78, 0.84, 0.9]) {
  at(f);
  for (let i = 0; i < matter.n; i += 7) {
    if (G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
    const place = O.dotPlace(cosmos, i, v);
    if (!found.has(place.stage)) found.set(place.stage, { dot: i, f });
  }
}

// PNG, by hand (zlib is Node's own).
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (buf) => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};
/** rgba: Buffer of w*h*4. */
const png = (w, h, rgba) => {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  head[9] = 6;
  const rows = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) rgba.copy(rows, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
};
/** The cells blown up SCALE times, into `into` (a buffer `stride` px wide) at (ox, oy). */
const blit = (px, into, stride, ox, oy) => {
  const cells = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
  for (let y = 0; y < H * SCALE; y += 1)
    for (let x = 0; x < W * SCALE; x += 1) {
      const from = (Math.floor(y / SCALE) * W + Math.floor(x / SCALE)) * 4;
      const to = ((oy + y) * stride + ox + x) * 4;
      into[to] = cells[from];
      into[to + 1] = cells[from + 1];
      into[to + 2] = cells[from + 2];
      into[to + 3] = 255;
    }
};

const pictures = new Map();
for (const [stage, { dot, f }] of found) {
  at(f);
  seed = 12345;
  const state = engine.init(env, v);
  engine.step(state, v, env);
  O.dive(state, dot, v, env);
  for (let n = 0; n < 200 && (state.rung === 'in' || state.rung === 'out'); n += 1) engine.step(state, v, env);
  for (let n = 0; n < 180; n += 1) engine.step(state, v, env);
  const px = new Uint32Array(W * H);
  engine.render(state, v, px, palette, env);
  pictures.set(stage, px);
  const one = Buffer.alloc(W * SCALE * H * SCALE * 4);
  blit(px, one, W * SCALE, 0, 0);
  // Lit: a cell whose three channels sum past 90 (the dark ground and the faintest dither left out); colours: the lit cells' inks.
  const light = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
  let lit = 0;
  const inks = new Set();
  for (const p of px)
    if (light(p) > 90) {
      lit += 1;
      inks.add(p);
    }
  const laid = O.galaxyValues(state, v);
  const place = state.phase.place;
  const share = O.veilShare ? O.veilShare(state, v) : 0;
  fs.writeFileSync(path.join(DEST, `stage-${stage}.png`), png(W * SCALE, H * SCALE, one));
  console.log(`${stage.padEnd(9)} dot ${dot} at ${f} (seed ${state.seed}): ${place.years.toExponential(2)} years, age ${place.age.toFixed(2)}; holes ${laid.holes}, systems ${laid.systems}, glow ${laid.glow}, stars ${laid.stars}, colours ${laid.colours}; veil ${share.toFixed(2)}; ${lit} cells lit in ${inks.size} colours`);
}
const SHEET = ['burning', 'spent', 'swallowed', 'unlit'].filter((s) => pictures.has(s));
const sw = W * SCALE * 2;
const sh = H * SCALE * 2;
const sheet = Buffer.alloc(sw * sh * 4);
SHEET.forEach((stage, n) => blit(pictures.get(stage), sheet, sw, (n % 2) * W * SCALE, Math.floor(n / 2) * H * SCALE));
fs.writeFileSync(path.join(DEST, 'stages-sheet.png'), png(sw, sh, sheet));
console.log(`stage-pictures: ${pictures.size} stages (${[...pictures.keys()].join(', ')}); sheet ${SHEET.join(' | ')} (left to right, top to bottom) in ${DEST}`);
