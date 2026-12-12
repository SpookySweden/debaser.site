// What is inside an UNLIT giant today, against a BURNING one (coordinator-1211, 2026-12-12: "is the inside of an unlit galaxy
// just empty?"). For each: dive in, settle at the far end, then 6 notches in; count the lit cells, the bright ones, the systems
// and holes the galaxy has, and save a 3x PNG of each to Temp/cyclical/inside-<stage>-<dot>-<where>.png. Asserts nothing.
//   node Temp/cyclical/unlit-inside.cjs   (uses Temp/unlit-repro-out, compiled by unlit-repro.cjs; NO_TSC=1 skips nothing here)
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'unlit-inside-out');
execFileSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (f) => require(path.join(OUT, 'backdrops', f));
const O = mod('cyclical/dive.js');
const S = mod('cyclical/sim.js');
const C = mod('cyclical/cycle.js');
const E = mod('engine.js');
const { CYCLICAL_DEF } = mod('cyclical/def.js');
const W = 455;
const H = 256;
const V = { ...CYCLICAL_DEF.defaults };
let now = C.CYCLE_EPOCH + 24.3 * 3600_000;
S.CYCLICAL_CLOCK.now = () => now;
S.CYCLICAL_CLOCK.perf = () => now;
S.AUTO.on = false;
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const px = new Uint32Array(W * H);
const frames = (s, n) => {
  for (let k = 0; k < n; k += 1) {
    now += 16.7;
    O.omegaEngine.step(s, V, env);
  }
  O.omegaEngine.render(s, V, px, palette, env);
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
};
const png = (file) => {
  const k = 3;
  const w = W * k;
  const h = H * k;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = px[Math.floor(y / k) * W + Math.floor(x / k)];
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = p & 255;
      raw[o + 1] = (p >> 8) & 255;
      raw[o + 2] = (p >> 16) & 255;
    }
  }
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0);
  ih.writeUInt32BE(h, 4);
  ih[8] = 8;
  ih[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};
const count = () => {
  let lit = 0;
  let bright = 0;
  for (const p of px) {
    const r = p & 255;
    const g = (p >> 8) & 255;
    const b = (p >> 16) & 255;
    if (r + g + b > 24) lit += 1;
    if (Math.max(r, g, b) > 160) bright += 1;
  }
  return `${lit} lit cells (${((100 * lit) / (W * H)).toFixed(1)}%), ${bright} bright`;
};
const s0 = O.omegaEngine.init(env, V);
frames(s0, 2);
const giants = { unlit: [], burning: [] };
for (let d = 0; d < s0.cosmos.cycle.matter.n; d += 1) {
  if (s0.cosmos.rails.matterIn[d] === 1) continue;
  const line = S.galaxyLine(s0.cosmos, d);
  if (!/GIANT · IN A KNOT/.test(line) || /NO HEART/.test(line)) continue;
  if (/UNLIT/.test(line) && giants.unlit.length < 2) giants.unlit.push({ d, line });
  if (/BURNING/.test(line) && giants.burning.length < 1) giants.burning.push({ d, line });
}
for (const [stage, list] of Object.entries(giants)) {
  for (const g of list) {
    const s = O.omegaEngine.init(env, V);
    frames(s, 2);
    S.centreOnDot(s.cosmos, g.d, 30);
    frames(s, 4);
    env.pointer = { x: W >> 1, y: H >> 1, down: false };
    for (let k = 0; k < 40 && s.rung !== 'galaxy'; k += 1) {
      O.omegaEngine.action(s, 'wheel-in', V, env);
      frames(s, 6);
    }
    frames(s, 240);
    const gal = s.galaxy;
    const sys = gal ? gal.systems?.length ?? gal.sys?.n ?? '?' : '?';
    console.log(`${stage} ${g.d} ${g.line}: rung ${s.rung}; the far end: ${count()}; systems ${sys}; values ${JSON.stringify(O.galaxyValues ? Object.fromEntries(Object.entries(O.galaxyValues(s, V)).filter(([k]) => ['holes', 'systems', 'glow', 'stars', 'galaxy', 'nebulae'].includes(k))) : {})}`);
    png(path.join(ROOT, 'Temp', 'cyclical', `inside-${stage}-${g.d}-far.png`));
    for (let k = 0; k < 6; k += 1) {
      O.omegaEngine.action(s, 'wheel-in', V, env);
      frames(s, 20);
    }
    frames(s, 120);
    console.log(`  6 notches in: ${count()}`);
    png(path.join(ROOT, 'Temp', 'cyclical', `inside-${stage}-${g.d}-in.png`));
  }
}
