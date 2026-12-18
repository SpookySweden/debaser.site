/**
 * GL7's sheet: eight stills of one major collision made by app/lib/backdrops/cyclical/tide.ts (Toomre and Toomre's method), seen
 * from above (x across, z down). The top row: disc A turns WITH the pass; the bottom row: the same pair with A turning AGAINST it.
 * One ink a disc (A gold, B blue), a dot a test star, a faint grid of dots every two radii to read the scale by; no words and no
 * drawn shapes (a simulation's dots are not artwork). Each still is 16 radii across, centred on the pair's centre of mass.
 * What each still is, is printed. Writes a PNG with no browser (its own tiny encoder).
 * Run: node scripts/omega-tide-sheet.cjs [out.png]      (default Temp/tide/tide-sheet.png)
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const TIDE_SRC = 'app/lib/backdrops/cyclical/tide.ts';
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
const T = load(path.join(ROOT, TIDE_SRC));
const out = process.argv[2] || path.join(ROOT, 'Temp', 'tide', 'tide-sheet.png');

const R = 2200;
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const disc = (turn, seed) => ({ mass: 1, radius: R, turn, tilt: 0, bearing: 0, seed });
const run = (turn) => {
  const it = T.makeTide(disc(turn, 5), disc(1, 6), SW.path, SW.length, 1e9, []);
  for (;;) { const r = it['next'](); if (r.done) return r.value; }
};
const KEYS = [2, 6, 9, 12, 15, 18, 21, 24]; // the key moments shown: the approach to just inside the limit (the tide is trustworthy until `reliable`, printed)
const SIDE = 240; // pixels a still
const SPAN = 16 * R; // a still is 16 radii across
const GAP = 6;
const W = KEYS.length * SIDE + (KEYS.length + 1) * GAP;
const H = 2 * SIDE + 3 * GAP;
const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i += 1) { px[i * 3] = 10; px[i * 3 + 1] = 9; px[i * 3 + 2] = 18; }
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const INK = [[236, 190, 84], [96, 160, 236]];
const p6 = new Float64Array(6);
const o = [0, 0, 0];
const lines = [];
[1, -1].forEach((turn, row) => {
  const tide = run(turn);
  KEYS.forEach((k, col) => {
    const f = k / (tide.keys - 1);
    SW.path(f, p6);
    const x0 = GAP + col * (SIDE + GAP);
    const y0 = GAP + row * (SIDE + GAP);
    const to = (wx, wz) => [x0 + Math.round((wx / SPAN + 0.5) * SIDE), y0 + Math.round((wz / SPAN + 0.5) * SIDE)];
    for (let gx = -4; gx <= 4; gx += 1) for (let gz = -4; gz <= 4; gz += 1) { const [a, b] = to(gx * 2 * R, gz * 2 * R); put(a, b, [40, 36, 58]); }
    let beyond = 0;
    let held = 0;
    for (let side = 0; side < 2; side += 1) {
      const s = tide.sides[side];
      for (let i = 0; i < s.stars; i += 1) {
        if (Math.abs(s.dr[k * s.count + i]) === 32767) { held += 1; continue; } // thrown past the kept range (14 radii): not drawn
        T.placeOf(tide, side, k, i, o);
        const hx = side === 0 ? p6[0] : p6[3];
        const hz = side === 0 ? p6[2] : p6[5];
        if (side === 0 && Math.hypot(o[0], o[1], o[2]) > 2 * R) beyond += 1;
        const [a, b] = to(hx + o[0], hz + o[2]);
        put(a, b, INK[side]);
      }
    }
    const sep = Math.hypot(p6[3] - p6[0], p6[5] - p6[2]) / R;
    lines.push(`row ${row + 1} (A turns ${turn === 1 ? 'WITH' : 'AGAINST'} the pass) still ${col + 1}: moment ${f.toFixed(3)} (key ${k}), hearts ${sep.toFixed(2)} R apart, ${(100 * beyond / 1536).toFixed(1)}% of A's stars beyond 2 R of its heart${held ? `, ${held} stars of either disc past the kept range not drawn` : ''}`);
  });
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
console.log(`the tide is trustworthy until moment ${SW.moments.reliable.toFixed(3)} (the hearts inside one radius after the second pass); the sheet stops just past it`);
console.log('inks: disc A gold, disc B blue; a dot a test star (1,536 a disc); a faint dot every 2 radii; each still 16 radii across, from above, centred on the centre of mass');
for (const l of lines) console.log(l);
console.log(`wrote ${out} (${W}x${H})`);
