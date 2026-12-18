/**
 * The goo keeping its grain (GL6b's other look, for Luke): OMEGA's web as the engine draws it, through the site's own dyes, at
 * minutes 12, 20, 28 and 36 of cycle 24, at home. Rows: SPREAD off (today); spread on as shipped (D11, the swirls); spread on
 * with GRAIN (darkmatter.ts: the threads laid at today's distances, placed spread). In plain node, no browser: the canvas's own pixels, scaled 3x, no page.
 * Run: node Temp/cyclical/gl6/grain-strip.cjs [out.png]   (compiles itself)
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const LIB = path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'cyclical-grain-strip-out');
const FILE = process.argv[2] || path.join(ROOT, 'Temp', 'cyclical', 'gl6', 'grain-strip.png');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'engine.ts', 'knobs.ts'].map((f) => path.join(LIB, 'backdrops', f));
spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', OUT_DIR, '--rootDir', LIB, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js');
const S = require(OUT + '/cyclical/sim.js');
const C = require(OUT + '/cyclical/cycle.js');
const Y = require(OUT + '/cyclical/cosmology.js');
const D = require(OUT + '/cyclical/darkmatter.js');
const K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
S.AUTO.on = false;

const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const m = css.match(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (m) palette[name] = E.pixelFromHex(m[1]);
}
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const W = 240;
const H = 135;
const LENGTH = 60 * 60_000;
const frame = (minute, on, grain) => {
  Y.SPREAD.on = on;
  D.GRAIN.on = grain;
  const real = C.CYCLE_EPOCH + 24 * LENGTH + Math.round((minute / 60) * LENGTH);
  S.CYCLICAL_CLOCK.now = () => real;
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true };
  const state = O.omegaEngine.init(env, values);
  O.omegaEngine.step(state, values, env);
  // (The camera eases to where the wheel sent it: put it there, as a few seconds later.)
  state.cosmos.root.cam = { ...state.cosmos.root.camTo };
  for (let n = 0; n < 3; n += 1) O.omegaEngine.step(state, values, env);
  const pixels = new Uint32Array(W * H);
  O.omegaEngine.render(state, values, pixels, palette, env);
  Y.SPREAD.on = true;
  D.GRAIN.on = false;
  return { pixels, k: on ? Y.spreadAt(state.cosmos.rails.f) : 1, z: state.cosmos.root.cam.z };
};
const MINUTES = [12, 20, 28, 36];
const SCALE = 3;
const GAP = 6;
const cols = MINUTES.length;
const rows = 3; // off, on (swirls), on with GRAIN
const PW = cols * W * SCALE + (cols - 1) * GAP;
const PH = rows * H * SCALE + (rows - 1) * GAP;
const rgba = Buffer.alloc(PW * PH * 4, 40);
const said = [];
for (let c = 0; c < cols; c += 1) {
  for (let r = 0; r < rows; r += 1) {
    const { pixels, k, z } = frame(MINUTES[c], r >= 1, r === 2);
    said.push(`minute ${MINUTES[c]} ${['off', 'ON swirls', 'ON grain'][r]}: k ${k.toFixed(3)} zoom ${z.toFixed(3)}`);
    for (let y = 0; y < H; y += 1)
      for (let x = 0; x < W; x += 1) {
        const p = pixels[y * W + x];
        // Pixels are ABGR little-endian (E.pixel): red in the low byte.
        const red = p & 255;
        const green = (p >> 8) & 255;
        const blue = (p >> 16) & 255;
        for (let dy = 0; dy < SCALE; dy += 1)
          for (let dx = 0; dx < SCALE; dx += 1) {
            const X = c * (W * SCALE + GAP) + x * SCALE + dx;
            const Y2 = r * (H * SCALE + GAP) + y * SCALE + dy;
            const o = (Y2 * PW + X) * 4;
            rgba[o] = red;
            rgba[o + 1] = green;
            rgba[o + 2] = blue;
            rgba[o + 3] = 255;
          }
      }
  }
}
function png(width, height, data) {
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
  const chunk = (type, body) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const tb = Buffer.concat([Buffer.from(type), body]);
    const cb = Buffer.alloc(4);
    cb.writeUInt32BE(crc(tb));
    return Buffer.concat([len, tb, cb]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) data.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
fs.writeFileSync(FILE, png(PW, PH, rgba));
console.log(said.join('\n'));
console.log('strip:', FILE, `${PW}x${PH}`, '(columns: minutes 12, 20, 28, 36 at home; rows: spread off, spread on as shipped, spread on with GRAIN)');
