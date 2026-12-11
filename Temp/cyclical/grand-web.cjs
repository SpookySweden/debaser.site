// GRAND part 4 as pictures: OMEGA's web round HOME at each zoom, the half-way hand-over frame and the far end, from the
// TypeScript itself, in the site's dyes on the default theme's ground.
//   node Temp/cyclical/grand-web.cjs <out folder> [drag]
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 8 * 60_000).unref();
const { loadTs } = require('./ts-load.cjs');
const OUT = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const O = loadTs(path.join(OUT, 'cyclical/dive.ts'));
const S = loadTs(path.join(OUT, 'cyclical/sim.ts'));
const C = loadTs(path.join(OUT, 'cyclical/cycle.ts'));
const R = loadTs(path.join(OUT, 'cyclical/rails.ts'));
const K = loadTs(path.join(OUT, 'knobs.ts'));
const E = loadTs(path.join(OUT, 'engine.ts'));
const { CYCLICAL_DEF } = loadTs(path.join(OUT, 'cyclical/def.ts'));

const themes = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const palette = {};
for (const [, name, hex] of themes.matchAll(/\n\s*([a-zA-Z]+): '(#[0-9a-f]{6})'/gi)) {
  const kebab = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  palette[kebab] ??= E.pixelFromHex(hex);
}
const ground = E.mix(palette.black, palette['brilliant-pink'], 0.16);

const folder = process.argv[2];
fs.mkdirSync(folder, { recursive: true });
const W = 640;
const H = 360;
const CELL = 2;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
};
const png = (pixels, file) => {
  const W2 = W * CELL;
  const H2 = H * CELL;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    const at = y * (W2 * 3 + 1);
    for (let x = 0; x < W2; x += 1) {
      const p = pixels[((y / CELL) | 0) * W + ((x / CELL) | 0)] || ground;
      raw[at + 1 + x * 3] = p & 0xff;
      raw[at + 2 + x * 3] = (p >>> 8) & 0xff;
      raw[at + 3 + x * 3] = (p >>> 16) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W2, 0);
  ihdr.writeUInt32BE(H2, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};

S.AUTO.on = false;
const LENGTH = 60 * 60_000;
const NOW = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
let t = NOW;
S.CYCLICAL_CLOCK.now = () => t;
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground };
const pixels = new Uint32Array(W * H);
const engine = O.omegaEngine;
const state = engine.init(env, v);
const times = [];
const run = (n) => {
  times.length = 0;
  for (let k = 0; k < n; k += 1) {
    t += 1000 / 60;
    const from = performance.now();
    engine.step(state, v, env);
    engine.render(state, v, pixels, palette, env);
    times.push(performance.now() - from);
  }
  times.sort((a, b) => a - b);
};
const snap = (what) => {
  console.log(`${what}: zoom ${state.cosmos.root.cam.z.toFixed(1)}, ${times[times.length >> 1].toFixed(1)} / ${times[Math.floor(times.length * 0.95)].toFixed(1)} ms`);
  png(pixels, path.join(folder, `${what}.png`));
  fs.writeFileSync(path.join(folder, `${what}.bin`), Buffer.from(pixels.buffer));
};
run(2);
// HOME's dot: the one that started nearest the middle.
const m = state.cosmos.cycle.matter;
let home = 0;
let best = Infinity;
for (let i = 0; i < m.n; i += 1) {
  const d = Math.hypot(m.qx[i] - R.W / 2, m.qy[i] - R.H / 2);
  if (d < best) {
    best = d;
    home = i;
  }
}
run(70);
snap('z001');
for (const z of [2, 4, 8, 16, 32, 64, 160]) {
  S.centreOnDot(state.cosmos, home, z);
  run(70);
  snap(`z${String(z).padStart(3, '0')}`);
  if (process.argv[3] === 'drag' && (z === 4 || z === 160)) {
    for (let k = 1; k <= 20; k += 1) {
      env.pointer = { x: 300 + 5 * k, y: 180, down: true };
      run(1);
    }
    snap(`z${String(z).padStart(3, '0')}-dragged`);
    env.pointer = null;
    run(60);
  }
}
S.centreOnDot(state.cosmos, home, S.ZOOM.most);
run(8);
O.dive(state, home, v, env);
for (const at of [18, 36, 54]) {
  while (state.fade < at) run(1);
  snap(`in${at}`);
}
while (state.rung !== 'galaxy') run(1);
run(30);
snap('far');
