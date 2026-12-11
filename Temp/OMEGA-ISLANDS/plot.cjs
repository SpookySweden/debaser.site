// Top-down dot plots of one dwarf, spiral and giant layout (x across, z down), saved as PNGs. Dots only.
// Run: node Temp/OMEGA-ISLANDS/plot.cjs <outDir>
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const load = (file, req) => {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req ?? require);
  return mod.exports;
};
const U = load(path.join(ROOT, 'app/lib/backdrops/starfieldplus/universe.ts'));
const L = load(path.join(ROOT, 'app/lib/backdrops/cyclical/layout.ts'), (n) => (n.endsWith('starfieldplus/universe') ? U : require(n)));
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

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
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const SIZE = 1000;
const HALF = 3400;
const scale = SIZE / (2 * HALF);
for (const [kind, seed] of [['dwarf', 11], ['spiral', 12], ['giant', 13]]) {
  const lay = L.layoutGalaxy(kind, seed, U.makeUniverse());
  const px = Buffer.alloc(SIZE * SIZE * 3, 8);
  const dot = (x, z, r, c) => {
    const cx = Math.round(SIZE / 2 + x * scale);
    const cy = Math.round(SIZE / 2 + z * scale);
    for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) {
      const X = cx + dx;
      const Y = cy + dy;
      if (X < 0 || Y < 0 || X >= SIZE || Y >= SIZE || dx * dx + dy * dy > r * r + 1) continue;
      px.set(c, (Y * SIZE + X) * 3);
    }
  };
  // a ring at the gulf, as dots
  if (lay.heart) for (let a = 0; a < 360; a += 3) dot(Math.cos((a * Math.PI) / 180) * lay.gulf, Math.sin((a * Math.PI) / 180) * lay.gulf, 0, [60, 60, 60]);
  for (const s of lay.systems) dot(s.x, s.z, 2, [240, 220, 150]);
  for (const i of lay.court) dot(lay.systems[i].x, lay.systems[i].z, 4, [255, 120, 60]);
  for (const h of lay.holes) if (!h.giant) dot(h.x, h.z, 2, [90, 140, 255]);
  if (lay.heart) dot(0, 0, 5, [255, 40, 40]);
  fs.writeFileSync(path.join(out, `layout-${kind}.png`), png(SIZE, SIZE, px));
  console.log(kind, lay.systems.length, 'systems, radius', Math.round(lay.radius), 'across', Math.round(lay.acrossLy), 'LY');
}
