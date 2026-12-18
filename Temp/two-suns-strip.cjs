// TWO SUNS strip for Luke (2026-12-18): one dealt pair in the giant galaxy, at four zooms (argv[3], default 3,0.8,0.35,0.18: Luke's strip).
// Top row: the same system with its companions taken away (as before TWO SUNS). Bottom row: as drawn now.
// Uses check-cyclical-true-colour's compiled copy (run that check, or its tsc line, first). Writes the PNG given, or Temp/.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const TC = require('./check-cyclical-true-colour.cjs');
const { G, PL, O, ST, K, E, palette } = TC;
const ROOT = process.env.TRUE_COLOUR_OUT || path.join(__dirname, 'cyclical-true-colour-out');
const { CYCLICAL_DEF } = require(path.join(ROOT, 'backdrops', 'cyclical/def.js'));

const [W, H, S] = [240, 150, 3];
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true };
const v = { ...K.parseValues(CYCLICAL_DEF, { colours: 'rainbow' }), nebulae: 0 };
const [seed, age] = [60606, 0.9];
const ZOOMS = (process.argv[3] || '3,0.8,0.35,0.18').split(',').map(Number);
G.rememberGalaxy(seed, { kind: 'giant', heart: PL.heartOf('giant', seed) });

const probe = O.galaxyOf(seed, env, age);
const k = probe.systems.findIndex((s, n) => (s.companions ?? []).some((c) => c.role === 'close') && s.planets.length >= 2 && probe.sb.how[n] === 0);
if (k < 0) throw new Error('no close pair in the giant galaxy');
console.log(`system ${k}: ${probe.systems[k].companions.length} other sun(s), ${probe.systems[k].planets.length} planets`);

function frames(withPair) {
  const sky = O.galaxyOf(seed, env, age);
  sky.portrait = null;
  if (!withPair) sky.systems = sky.systems.map((s, n) => (n === k ? { ...s, companions: [] } : s));
  ST.goTo(sky, k, v);
  sky.visit.arrive = 1;
  const most = ST.zoomMost(sky, sky.visit, v);
  const out = [];
  void most;
  for (const z of ZOOMS) {
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 3; n += 1) {
      sky.visit.zoom = sky.visit.shown = z;
      sky.visit.swing = 0;
      ST.stepStars(sky, v, env);
    }
    ST.renderStars(sky, v, px, palette, env);
    out.push(px);
  }
  return out;
}
const rows = [frames(false), frames(true)];

const GAP = 4;
const SW = (W * S + GAP) * 4 - GAP, SH = (H * S + GAP) * 2 - GAP;
const rgb = new Uint8Array(SW * SH * 3).fill(40);
rows.forEach((row, r) => row.forEach((px, c) => {
  for (let y = 0; y < H * S; y += 1)
    for (let x = 0; x < W * S; x += 1) {
      const p = px[Math.floor(y / S) * W + Math.floor(x / S)];
      const o = ((r * (H * S + GAP) + y) * SW + c * (W * S + GAP) + x) * 3;
      rgb[o] = p & 255;
      rgb[o + 1] = (p >>> 8) & 255;
      rgb[o + 2] = (p >>> 16) & 255;
    }
}));

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, data) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) Buffer.from(data.buffer, y * width * 3, width * 3).copy(raw, y * (width * 3 + 1) + 1);
  const chunk = (type, body) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(Buffer.concat([Buffer.from(type), body])));
    return Buffer.concat([len, Buffer.from(type), body, c]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const out = process.argv[2] || path.join(__dirname, 'two-suns-strip1.png');
fs.writeFileSync(out, png(SW, SH, rgb));
const changed = rows[0].map((a, c) => a.reduce((n, p, i) => n + (p !== rows[1][c][i] ? 1 : 0), 0));
console.log(`wrote ${out} (${SW}x${SH}); cells changed by the pair per frame: ${changed.join(', ')}`);
