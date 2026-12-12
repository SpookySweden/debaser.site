/**
 * The crash marks' sheet (TURNS-AND-CRASHES X7's picture): the same six crashes set round a sun in an empty place, in an arm and
 * in the core, and the core again with one planet followed, each marked as the page marks them (a purple x, as strong as
 * `showOf` says). The marks are the real rule's; the sheet is drawn here in pixels (the page draws them as text over the sky).
 * Run: node Temp/crash-marks-sheet.cjs <out.png>
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const assert = require('node:assert/strict');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const cache = new Map();
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(path.resolve(path.dirname(file), spec) + '.ts') : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const L = loadTs(path.join(OUT, 'cyclical/crash-log.ts'));

const FONT = {
  A: '010101111101101', C: '111100100100111', D: '110101101101110', E: '111100110100111', F: '111100110100100', L: '100100100100111',
  M: '101111111101101', O: '111101101101111', P: '111101111100100', R: '110101110101101', T: '111010010010010', W: '101101111111101', Y: '101101010010010',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111',
  7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '.': '000000000000010', ' ': '000000000000000',
};
const W = 240;
const H = 170;
const PANELS = 4;
const px = new Uint8Array(W * PANELS * H * 3);
const SW = W * PANELS;
const put = (x, y, rgb) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= SW || y >= H) return;
  px.set(rgb, (y * SW + x) * 3);
};
const text = (s, x, y, rgb, scale = 2) => {
  for (const ch of s) {
    const g = FONT[ch] || FONT[' '];
    for (let i = 0; i < 15; i += 1) if (g[i] === '1') for (let a = 0; a < scale; a += 1) for (let b = 0; b < scale; b += 1) put(x + (i % 3) * scale + a, y + Math.floor(i / 3) * scale + b, rgb);
    x += 4 * scale;
  }
};
const dim = (rgb, k) => rgb.map((v) => Math.round(v * k));
const PURPLE = [177, 73, 170];
const INK = [220, 220, 220];
const SUN = [255, 214, 80];
const GHOST = [60, 60, 60];

// Six crashes round a sun (offsets in panel pixels): what they were, and their weights from the rule.
const six = [
  { dx: -78, dy: -40, who: ['lump', 'planet'], weight: L.weightOf({ kind: 1, lump: true }, { kind: 1 }, true) },
  { dx: -30, dy: 48, who: ['moonA', 'moonB'], weight: L.weightOf({ kind: 1, lump: false }, { kind: 1 }, false) },
  { dx: 70, dy: -50, who: ['planet', 'rock'], weight: L.weightOf({ kind: 1, lump: false }, { kind: 1 }, true) },
  { dx: 85, dy: 30, who: ['sunB', 'sunA'], weight: L.weightOf({ kind: 0, lump: false }, { kind: 0 }, false) },
  { dx: 20, dy: -68, who: ['sunD', 'sunC'], weight: L.weightOf({ kind: 0, lump: false }, { kind: 0 }, true) },
  { dx: -85, dy: 36, who: ['world', 'hole'], weight: L.weightOf({ kind: 1, lump: false }, { kind: 2 }, false) },
].map((c, i) => ({ key: `c${i + 1}`, soon: false, weight: c.weight, x: c.dx, y: c.dy, z: 0, system: 0, who: c.who, made: i === 1 ? ['lump'] : [], t: 0, words: ['A', 'B'], fast: false, outcome: 'merged', n: i + 1 }));
// The planet followed is in the first and third; the lump of the first was made by the second.
six[0].who = ['lump', 'planet'];
six[2].who = ['planet', 'rock'];

const panels = [
  { name: 'EMPTY 0.10', crowd: 0.1, looked: [] },
  { name: 'ARM 0.50', crowd: 0.5, looked: [] },
  { name: 'CORE 0.90', crowd: 0.9, looked: [] },
  { name: 'CORE FOLLOWED', crowd: 0.9, looked: ['planet'] },
];
panels.forEach((p, n) => {
  const [ox, oy] = [n * W + W / 2, H / 2 + 6];
  for (let x = n * W; x < (n + 1) * W; x += 1) put(x, 0, GHOST);
  put(ox, oy, SUN);
  put(ox + 1, oy, SUN);
  put(ox, oy + 1, SUN);
  put(ox + 1, oy + 1, SUN);
  const rule = { mode: 'smart', now: 0, dt: 0.05, real: 0, crowd: () => p.crowd, looked: p.looked, memory: new Map() };
  let shown = [];
  for (let i = 0; i < 40; i += 1) {
    rule.real += 50;
    shown = L.showOf(six, rule);
  }
  const lit = new Map(shown.map((m) => [m.key, m]));
  if (process.env.SHEET_DEBUG) console.log(p.name, shown.map((m) => `${m.key}:${m.strength.toFixed(2)}`).join(" "));
  for (const c of six) {
    const m = lit.get(c.key);
    const [cx, cy] = [ox + c.x, oy + c.y];
    if (m === undefined) {
      put(cx, cy, GHOST);
      continue;
    }
    for (let k = -3; k <= 3; k += 1) {
      put(cx + k, cy + k, dim(PURPLE, 0.35 + 0.65 * m.strength));
      put(cx + k + 1, cy + k, dim(PURPLE, 0.35 + 0.65 * m.strength));
      put(cx + k + 1, cy - k, dim(PURPLE, 0.35 + 0.65 * m.strength));
      put(cx + k, cy - k, dim(PURPLE, 0.35 + 0.65 * m.strength));
    }
  }
  text(p.name, n * W + 8, 6, INK);
  text(`${lit.size} OF 6`, n * W + 8, H - 14, INK);
});

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, rgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) Buffer.from(rgb.buffer, y * width * 3, width * 3).copy(raw, y * (width * 3 + 1) + 1);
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
const out = process.argv[2] || path.join(__dirname, 'crash-marks-sheet.png');
fs.writeFileSync(out, png(SW, H, px));
assert.ok(fs.statSync(out).size > 500);
console.log(`wrote ${out}`);
