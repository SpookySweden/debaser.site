/**
 * LIVING SKY part 1's map sheet: HOME and other galaxies from above as small dot maps (stars, gas, dust, young), dithered in
 * plain dots (an ordered dither, no art), the sheet every later part is tuned against. One row a galaxy, four columns:
 * STARS (gold), STARS÷RING (pale: the stars at each point against the mean of the stars all round at that radius, so the ARMS in the stars show
 * past the disc's own fall; the sheet's own aid, not a field number), GAS (rose), DUST (red), YOUNG (blue). Rows, top to bottom, are printed.
 * The frame is 1.25 radii each side (a giant's 1.7: its stars end at 1.6R).
 * Writes a PNG with no browser (its own tiny encoder). Run: node scripts/omega-field-sheet.cjs [out.png] [--src path/to/field.ts]
 * Pure reading of `cyclical/field.ts`; nothing else is touched.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (name) => {
    if (name.endsWith('starfieldplus/universe')) return load(path.join(BD, 'starfieldplus', 'universe.ts'));
    if (name === './layout') return load(path.join(BD, 'cyclical', 'layout.ts'));
    return require(name);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const args = process.argv.slice(2);
const srcAt = args.indexOf('--src');
const SRC = srcAt >= 0 ? args[srcAt + 1] : path.join(BD, 'cyclical', 'field.ts');
const out = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--src') || 'I:/DEBASER/sessions/handovers/living-sky-field-sheet.png';
const L = load(path.join(BD, 'cyclical', 'layout.ts'));
const F = load(SRC);

// Which galaxies: HOME (1998, spiral, young), a barred one, a three-armed one, a giant, a dwarf, and HOME spent.
const findSpiral = (want) => { for (let s = 1; s < 500; s += 1) { if (want(L.armsOf('spiral', s))) return s; } return 3; };
const GALAXIES = [
  { name: 'HOME 1998 spiral young', kind: 'spiral', seed: 1998, stage: 'young' },
  { name: 'barred spiral', kind: 'spiral', seed: findSpiral((a) => a.bar > 0), stage: 'young' },
  { name: 'three-armed spiral', kind: 'spiral', seed: findSpiral((a) => a.arms === 3), stage: 'burning' },
  { name: 'giant', kind: 'giant', seed: 11, stage: 'young' },
  { name: 'dwarf', kind: 'dwarf', seed: 5, stage: 'young' },
  { name: 'HOME spent', kind: 'spiral', seed: 1998, stage: 'spent' },
];

const CELLS = 120; // a map is CELLS dots across
const DOT = 2; // pixels a dot
const SIDE = CELLS * DOT;
const GAP = 6;
const COLS = ['stars', 'ring', 'gas', 'dust', 'young'];
const INK = { ring: [240, 226, 160], stars: [232, 192, 90], gas: [226, 96, 138], dust: [214, 90, 60], young: [96, 160, 240] };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const W = COLS.length * SIDE + (COLS.length + 1) * GAP;
const H = GALAXIES.length * SIDE + (GALAXIES.length + 1) * GAP;
const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i += 1) { px[i * 3] = 14; px[i * 3 + 1] = 12; px[i * 3 + 2] = 22; }
const put = (x, y, c) => { const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };

const lines = [];
GALAXIES.forEach((gal, row) => {
  const radius = L.RADIUS[gal.kind];
  const arms = L.armsOf(gal.kind, gal.seed);
  const field = F.fieldOf(gal.kind, gal.seed, radius, arms, gal.stage);
  const span = (gal.kind === 'spiral' ? 1.25 : 1.7) * radius;
  const ringMean = new Map();
  const ringOf = (r) => {
    const key = Math.round(r / (span / 90));
    if (!ringMean.has(key)) { let sum = 0; for (let q = 0; q < 96; q += 1) sum += field.at(Math.cos((q / 96) * Math.PI * 2) * key * (span / 90), 0, Math.sin((q / 96) * Math.PI * 2) * key * (span / 90)).stars; ringMean.set(key, sum / 96 + 1e-9); }
    return ringMean.get(key);
  };
  const sum = { stars: 0, ring: 0, gas: 0, dust: 0, young: 0 };
  const peak = { stars: 0, ring: 0, gas: 0, dust: 0, young: 0 };
  const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  COLS.forEach((col, ci) => {
    const x0 = GAP + ci * (SIDE + GAP);
    const y0 = GAP + row * (SIDE + GAP);
    for (let j = 0; j < CELLS; j += 1) {
      for (let i = 0; i < CELLS; i += 1) {
        const x = ((i + 0.5) / CELLS * 2 - 1) * span;
        const z = ((j + 0.5) / CELLS * 2 - 1) * span;
        field.at(x, 0, z, o);
        const v = col === 'ring' ? Math.max(0, Math.min(1, (o.stars / ringOf(Math.hypot(x, z)) - 0.6) / 1.0)) * (o.stars > 0.004 ? 1 : 0) : o[col];
        sum[col] += v; if (v > peak[col]) peak[col] = v;
        const lit = Math.pow(v, 0.7) * 16 > BAYER[(j % 4) * 4 + (i % 4)] + 0.5;
        const ground = (i % 8 === 0 && j % 8 === 0) ? [34, 30, 48] : null; // a faint grid of dots to read the scale by
        for (let dy = 0; dy < DOT; dy += 1) for (let dx = 0; dx < DOT; dx += 1) {
          if (lit) put(x0 + i * DOT + dx, y0 + j * DOT + dy, INK[col]);
          else if (ground && dx === 0 && dy === 0) put(x0 + i * DOT + dx, y0 + j * DOT + dy, ground);
        }
      }
    }
  });
  lines.push(`row ${row + 1}: ${gal.name} (${gal.kind} seed ${gal.seed}, ${gal.stage}; arms ${arms.arms}${arms.bar > 0 ? ' + bar' : ''}) mean/peak: ` + COLS.map((c) => `${c} ${(sum[c] / CELLS / CELLS).toFixed(3)}/${peak[c].toFixed(2)}`).join('  '));
});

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
console.log(`columns: STARS gold, STARS-OVER-RING pale (arms in the stars), GAS rose, DUST red, YOUNG blue; each map ${CELLS} dots across, 1.25 radii each side (a giant 1.7); looking down the disc (y = 0)`);
for (const l of lines) console.log(l);
console.log(`wrote ${out} (${W}x${H})`);
