// Top-down LIT sheets of layouts (x across, z down; stand-in grains plus the systems as bright cells) as PNGs: nine galaxies (five spirals, two giants, two dwarfs) in one sheet, and HOME.
// Dots only (no art): each system a lit dot (the sun's own colour is not drawn here), the heart red, small holes blue.
// Run: node Temp/OMEGA-GRAND/arms-sheet.cjs <out.png> [nine|home] ; LAYOUT_SRC names another layout.ts (e.g. the old one for "before").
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
const L = load(process.env.LAYOUT_SRC || path.join(ROOT, 'app/lib/backdrops/cyclical/layout.ts'), (n) => (n.endsWith('starfieldplus/universe') ? U : require(n)));
const out = process.argv[2];
const mode = process.argv[3] || 'nine';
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
const input = U.makeUniverse();
const jobs = mode === 'home'
  ? [['spiral', 1998, { heartR: 10, count: 320 }]]
  : [['spiral', 6, {}], ['spiral', 17, {}], ['spiral', 2, {}], ['spiral', 21, {}], ['spiral', 9, {}], ['giant', 6, {}], ['giant', 7, {}], ['dwarf', 8, {}], ['dwarf', 9, {}]];
const cols = mode === 'home' ? 1 : 3;
const CELLPX = mode === 'home' ? 900 : 520;
const rows = Math.ceil(jobs.length / cols);
const W = cols * CELLPX;
const H = rows * CELLPX;
const px = Buffer.alloc(W * H * 3, 8);
const acc = new Float32Array(W * H * 3);
for (let i = 0; i < acc.length; i += 1) acc[i] = 8;
const HALF = 3600;
const S = U.seeded;
const add = (X, Y, c, a) => {
  if (X < 0 || Y < 0 || X >= W || Y >= H) return;
  const i = (Y * W + X) * 3;
  acc[i] += c[0] * a; acc[i + 1] += c[1] * a; acc[i + 2] += c[2] * a;
};
const GOLD = [255, 200, 110];
const BLUE = [110, 160, 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
jobs.forEach(([kind, seed, opts], n) => {
  const lay = L.layoutGalaxy(kind, seed, input, opts);
  const ox = (n % cols) * CELLPX + CELLPX / 2;
  const oy = Math.floor(n / cols) * CELLPX + CELLPX / 2;
  const scale = CELLPX / 2 / (kind === 'dwarf' ? 1900 : HALF * 0.78);
  const rnd = S((seed * 7919) >>> 0);
  const norm = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(rnd() * 6.2832);
  const grain = (x, z, heat, a) => add(Math.round(ox + x * scale), Math.round(oy + z * scale), mix(GOLD, BLUE, heat), a);
  const a = lay.arms;
  // STAND-IN grains (the engine's own are another session's and do not read the arms yet): a gold bulge, blue arms on armAngle, a faint disc.
  const nG = kind === 'spiral' ? 9000 : kind === 'giant' ? 12000 : 3000;
  for (let i = 0; i < nG; i += 1) {
    if (kind === 'spiral') {
      const u = rnd();
      if (u < 0.25) { const r = 800 * rnd() ** 0.45; const t = rnd() * 6.2832; grain(r * Math.cos(t), r * Math.sin(t) * 0.9, 0.1 * rnd(), 0.55); }
      else if (u < 0.85) {
        let w = rnd() * a.each.reduce((s, e) => s + e.bright * e.reach, 0), k = 0;
        for (; k < a.arms - 1; k += 1) { w -= a.each[k].bright * a.each[k].reach; if (w <= 0) break; }
        const lo = a.bar > 0 ? a.bar * 2200 : 500;
        const hi = 2200 * a.each[k].reach;
        const r = lo + (hi - lo) * rnd() ** 1.2;
        const tt = (r - lo) / (hi - lo);
        const z = rnd() < 0.55 ? rnd() * 2 - 1 : Math.max(-1, Math.min(1, norm() / 1.8));
        const swell = 0.35 + 1.1 * (0.5 + 0.5 * Math.sin(r / 330 + k));
        const ang = L.armAngle(a, k, r, 1) + (z * 330 * 0.8 * (1 - 0.45 * tt) * swell) / r;
        grain(r * Math.cos(ang), r * Math.sin(ang), 0.6 + 0.4 * rnd(), 0.5 * (0.6 + 0.4 * a.each[k].bright));
        if (rnd() < 0.12 && a.spurs.length > 0) {
          const s = a.spurs[Math.floor(rnd() * a.spurs.length)];
          const u = rnd() ** 1.3;
          const rr = s.from + s.length * u;
          const an = L.spurAngle(a, s, rr, 1) + (norm() * 70 * (1 - 0.6 * u)) / rr;
          grain(rr * Math.cos(an), rr * Math.sin(an), 0.7, 0.45 * (1 - 0.5 * u));
        }
      } else { const r = 2200 * Math.sqrt(rnd()); const t = rnd() * 6.2832; grain(r * Math.cos(t), r * Math.sin(t), 0.45, 0.22); }
    } else {
      const s = lay.systems[Math.floor(rnd() * lay.systems.length)];
      const j = kind === 'giant' ? 260 : 200;
      grain(s.x + norm() * j, s.z + norm() * j, kind === 'giant' ? 0.15 + 0.2 * rnd() : 0.6 + 0.4 * rnd(), 0.5);
    }
  }
  // The heart's glow, and the systems: bright cream cells with a small halo.
  if (lay.heart) for (let d = 0; d < 160; d += 1) { const r = 90 * Math.sqrt(rnd()); const t = rnd() * 6.2832; grain(r * Math.cos(t), r * Math.sin(t), 0, 0.9); }
  for (const s of lay.systems) {
    const X = Math.round(ox + s.x * scale);
    const Y = Math.round(oy + s.z * scale);
    add(X, Y, [255, 245, 215], 230);
    add(X + 1, Y, [255, 245, 215], 120); add(X - 1, Y, [255, 245, 215], 60); add(X, Y + 1, [255, 245, 215], 120); add(X, Y - 1, [255, 245, 215], 60);
  }
  console.log(kind, seed, JSON.stringify(a), lay.systems.length, 'systems');
});
for (let i = 0; i < acc.length; i += 1) px[i] = Math.min(255, Math.round(acc[i]));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png(W, H, px));
console.log('wrote', out);
