// Push 3b tuning: the four stages' galaxies (burning, spent, swallowed, unlit) at the distance a dive lands, each drawn with
// values given here laid over the reader's (the dive's own age stays: R3's dwarfs and holes). One 2 x 2 sheet per run:
//   node Temp/cyclical/stage-tune.cjs <out.png> '<json: { burning: {...}, spent: {...}, swallowed: {...}, unlit: {...} }>'
// With no json, the compiled phase layer's own values (as the page has them). Also prints the reader's defaults.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'dive-plant-out', 'backdrops');
const DEST = process.argv[2];
const OVER = process.argv[3] ? JSON.parse(process.argv[3]) : null;

const O = require(path.join(OUT, 'cyclical/dive.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
S.AUTO.on = false;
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
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
const LOOK = ['systems', 'holes', 'glow', 'stars', 'galaxy', 'nebulae', 'dust', 'dustlight', 'colours', 'size'];
console.log('reader defaults:', JSON.stringify(pick(v, LOOK)));
const engine = O.omegaEngine;

// The same dots stage-pictures.cjs found (the first of each stage through the cycle, not home).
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

const SHEET = ['burning', 'spent', 'swallowed', 'unlit'];
const sw = W * SCALE * 2;
const sh = H * SCALE * 2;
const sheet = Buffer.alloc(sw * sh * 4);
SHEET.forEach((stage, n) => {
  const got = found.get(stage);
  if (got === undefined) return;
  at(got.f);
  seed = 12345;
  const state = engine.init(env, v);
  engine.step(state, v, env);
  O.dive(state, got.dot, v, env);
  for (let k = 0; k < 200 && (state.rung === 'in' || state.rung === 'out'); k += 1) engine.step(state, v, env);
  // Laid: the phase layer's own, or the reader's with this run's values on top (the phase dropped so they are used as given).
  let use = v;
  if (OVER !== null && OVER[stage] !== undefined) {
    use = K.parseValues(CYCLICAL_DEF, { ...v, ...OVER[stage] });
    state.phase = null;
  }
  for (let k = 0; k < 180; k += 1) engine.step(state, use, env);
  const px = new Uint32Array(W * H);
  engine.render(state, use, px, palette, env);
  const ground = px[(H - 1) * W];
  let lit = 0;
  for (const p of px) if (p !== ground) lit += 1;
  const shown = OVER !== null && OVER[stage] !== undefined ? use : O.galaxyValues(state, v);
  console.log(`${stage.padEnd(9)} dot ${got.dot} at ${got.f}: age ${state.galaxy.age}; ${JSON.stringify(pick(shown, LOOK))}; ${lit} cells lit; holes in galaxy ${state.galaxy.holes?.length ?? '?'}`);
  blit(px, sheet, sw, (n % 2) * W * SCALE, Math.floor(n / 2) * H * SCALE);
});
fs.mkdirSync(path.dirname(DEST), { recursive: true });
fs.writeFileSync(DEST, png(sw, sh, sheet));
console.log(`stage-tune: ${DEST} (burning | spent / swallowed | unlit)`);
