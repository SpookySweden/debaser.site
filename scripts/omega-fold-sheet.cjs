/**
 * GL8a's sheet, for Luke: HOME's collision from the first touch to one galaxy, in eight stills: the tide (GALAXY-LIFE 20.11, by fate) carried on by
 * THE FOLD (20.9, 20.10; fold.ts). The two discs' REAL GRAINS (the far sample of each: what a galaxy shows from outside), seen from above (x
 * across, z down), centred on the pair's centre of mass, every still at the SAME scale. HOME gold, the visitor blue (tilted 0.6, turned 1.1),
 * the two hearts white. Light ADDS UP where grains crowd, so neither galaxy is painted over the other, and a stretched grain is dimmed by
 * its own light (20.13; `--plain` leaves that out). Simulation dots and words: no artwork.
 * Settings: --kept 0.4 (the share of HOME's disc that survives; 0.4 is the usual, 16.8), --against (HOME turns against the pass), --handover
 * 0.5 (the fold begins before the second pass), --end (a ninth still: POINT B, the stream back home).
 * Writes a PNG with no browser (its own encoder). Run: node scripts/omega-fold-sheet.cjs [out.png] [settings]   (default Temp/fold/fold-sheet.png)
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const FOLD_SRC = 'app/lib/backdrops/cyclical/fold.ts';
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(file), name) + '.ts') : require(name));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const T = load(path.join(DIR, 'tide.ts'));
const F = load(path.join(ROOT, FOLD_SRC));
const GR = load(path.join(DIR, 'grains.ts'));
const argv = process.argv.slice(2);
const num = (name, fallback) => { const at = argv.indexOf(name); return at === -1 ? fallback : Number(argv[at + 1]); };
const KEPT = num('--kept', 0.4);
const HANDOVER = num('--handover', 0.5625);
const AGAINST = argv.includes('--against');
T.FATE.thin.power = num('--power', T.FATE.thin.power);
const PLAIN = argv.includes('--plain');
const out = argv[0] && !argv[0].startsWith('--') ? argv[0] : path.join(ROOT, 'Temp', 'fold', 'fold-sheet.png');
const run = (it) => { for (;;) { const r = it['next'](); if (r.done) return r.value; } };

const R = 2200;
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
const FAR = GRAINS.map((g) => { const a = []; for (let i = 0; i < g.n; i += 1) if (g.far && g.far[i] > 0) a.push(i); return a; });
const disc = (turn, seed, tilt, bearing) => ({ mass: 1, radius: R, turn, tilt, bearing, seed });
const toWorld = (d, x, y, z) => {
  const ct = Math.cos(d.tilt); const st = Math.sin(d.tilt);
  const yy = y * ct - z * st; const z1 = y * st + z * ct;
  const cb = Math.cos(d.bearing); const sb = Math.sin(d.bearing);
  return [x * cb + z1 * sb, yy, -x * sb + z1 * cb];
};
const DISCS = [disc(AGAINST ? -1 : 1, 5, 0, 0), disc(1, 6, 0.6, 1.1)];
const tide = run(T.makeTide(DISCS[0], DISCS[1], SW.path, SW.length, 1e9, [], HANDOVER, SW.mean));
const fate = T.fateOf(tide, { pass1: SW.moments.pass1, pass2: SW.moments.pass2, apo: SW.moments.apo });
const rem = F.runRemnant(tide, { discs: DISCS, fate, swing: SW, seed: 7, kept: KEPT, grains: GRAINS, fEnd: 1.875 });

const STILLS = [
  [0.21, 'FIRST TOUCH'], [0.25, 'FIRST PASS'], [0.33, 'TAILS THROWN OUT'], [0.42, 'FURTHEST APART'],
  [0.53, 'SECOND PASS'], [0.65, 'FALLING TOGETHER'], [0.79, 'THE HEARTS MEET'], [1, 'ONE GALAXY'],
];
if (argv.includes('--end')) STILLS.push([1.875, 'THE LAST TAIL IS HOME']);
const COLS = STILLS.length > 8 ? 3 : 4;
const SIDE = 480;
const GAP = 8;
const TOP = 40;
const SPAN = 11 * R;
const W = COLS * (SIDE + GAP) + GAP;
const H = TOP + Math.ceil(STILLS.length / COLS) * (SIDE + GAP);
const light = new Float32Array(W * H * 3);
const px = Buffer.alloc(W * H * 3);
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101111111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010100100', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', '%': '101001010100101', '-': '000000111000000', '[': '110100100100110', ']': '011001001001011', ',': '000000000010100',
};
const text = (str, x0, y0, c, sc = 2) => {
  let x = x0;
  for (const ch of String(str).toUpperCase()) {
    const g = FONT[ch];
    if (g) for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (g[r * 3 + q] === '1') for (let a = 0; a < sc; a += 1) for (let b = 0; b < sc; b += 1) put(x + q * sc + a, y0 + r * sc + b, c);
    x += 4 * sc;
  }
};
const INK = [[1, 0.74, 0.3], [0.34, 0.62, 1]];
const LABEL = [225, 225, 232];
const DIM = [150, 150, 165];
const GROUND = [10, 9, 18];
const FRAME = [30, 28, 46];
const clock = (f) => { const s = Math.round(f * 480); return `${Math.floor(s / 60)} MIN ${s % 60} S`; };

const o = [0, 0, 0, 1];
const p6 = new Float64Array(6);
const words = [];
STILLS.forEach(([f, name], k) => {
  const x0 = GAP + (k % COLS) * (SIDE + GAP);
  const y0 = TOP + Math.floor(k / COLS) * (SIDE + GAP);
  const to = (wx, wz) => [x0 + Math.round((wx / SPAN + 0.5) * SIDE), y0 + Math.round((wz / SPAN + 0.5) * SIDE)];
  SW.path(Math.min(1, f), p6);
  let drawn = 0;
  let total = 0;
  for (const d of [0, 1]) {
    for (const i of FAR[d]) {
      total += 1;
      F.foldGrainAt(tide, rem, f, d, i, o);
      const w = toWorld(DISCS[d], GRAINS[d].x[i] + o[0], GRAINS[d].y[i] + o[1], GRAINS[d].z[i] + o[2]);
      const [x, y] = to(p6[d * 3] + w[0], p6[d * 3 + 2] + w[2]);
      const l = PLAIN ? 1 : o[3];
      if (l <= 0 || x < x0 || x >= x0 + SIDE || y < y0 || y >= y0 + SIDE) continue;
      for (let q = 0; q < 3; q += 1) light[(y * W + x) * 3 + q] += INK[d][q] * l * 0.75;
      drawn += 1;
    }
  }
  words.push(() => {
    for (let q = 0; q < SIDE; q += 1) for (const [x, y] of [[x0 + q, y0], [x0 + q, y0 + SIDE - 1], [x0, y0 + q], [x0 + SIDE - 1, y0 + q]]) put(x, y, FRAME);
    text(`${k + 1} ${name}`, x0 + 10, y0 + 10, LABEL, 3);
    text(clock(f), x0 + 10, y0 + 32, DIM, 2);
  });
  const here = Float64Array.from(p6);
  const dots = [[here[0], here[2]], [here[3], here[5]]].map(([a, b]) => to(a, b));
  words.push(() => { for (const [x, y] of dots) for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) put(x + a, y + b, [255, 255, 255]); });
  console.log(`still ${k + 1}: ${name}, moment ${f}, ${f > tide.fold ? 'THE FOLD' : 'the tide'}, ${drawn} of ${total} grains drawn, hearts ${(Math.hypot(here[3] - here[0], here[5] - here[2]) / R).toFixed(2)} R apart`);
});
// the brightness of a crowd levels off, its colour does not: gold and blue mixed stay seen as a mix
for (let i = 0; i < W * H * 3; i += 3) {
  const most = Math.max(light[i], light[i + 1], light[i + 2]);
  const k = most > 0 ? Math.min(1, (1.15 * most) / (most + 0.55)) / most : 0;
  for (let q = 0; q < 3; q += 1) px[i + q] = Math.round(GROUND[q] + (255 - GROUND[q]) * light[i + q] * k);
}
for (const w of words) w();
text('HOME MEETS ANOTHER GALAXY   GOLD - HOME   BLUE - THE VISITOR   SEEN FROM ABOVE, SAME SCALE', GAP, 14, LABEL, 3);

// A tiny PNG encoder.
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y += 1) { raw[y * (W * 3 + 1)] = 0; px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log(`wrote ${out} (${W}x${H}, ${(png.length / 1048576).toFixed(1)} MB): KEPT ${KEPT}, handed over at ${HANDOVER}, HOME turning ${AGAINST ? 'against' : 'with'} the pass`);
