// Push 4 as pictures (SPEC-starfield-3): an OMEGA galaxy visit with live bodies, then one planet held with AIM's dotted line
// grown whole, in the site's own dyes on the default theme's ground. 1365 x 768 (455 x 256 squares of 3). On compile-dive's
// compile (Temp/cyclical/dive-plant-out): node Temp/cyclical/compile-dive.cjs, then
//   node Temp/cyclical/pictures-push4.cjs <out folder> [bodies]
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 2 * 60_000).unref();
const OUT = path.join(__dirname, 'dive-plant-out', 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));

const themes = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const dyeHex = (camel) => {
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (!found) throw new Error(`no dye ${camel}`);
  return E.pixelFromHex(found[1]);
};
const kebab = (camel) => camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const palette = {};
for (const name of ['lightBlue', 'white', 'daffodil', 'tangerine', 'salmon', 'deepRed', 'ash', 'moonInk']) palette[kebab(name)] = dyeHex(name);
const ground = E.mix(dyeHex('black'), dyeHex('brilliantPink'), 0.16);

const [folder, many = '100'] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const W = 455;
const H = 256;
const CELL = 3;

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
      let p = pixels[((y / CELL) | 0) * W + ((x / CELL) | 0)];
      if (p === 0) p = ground;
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
  console.log(`-> ${file}`);
};

S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const pixels = new Uint32Array(W * H);
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const engine = O.omegaEngine;
const state = engine.init(env, v);
engine.step(state, v, env);
const m = state.cosmos.cycle.matter;
let dot = -1;
for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', v, env);
for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) engine.step(state, v, env);
const sb = state.galaxy.sb;
const gv = O.galaxyValues(state, v);
const sys = state.galaxy.systems;
let k0 = 0;
for (let k = 1; k < Math.min(sys.length, 200); k += 1) if (Math.hypot(sys[k].x, sys[k].y, sys[k].z) < Math.hypot(sys[k0].x, sys[k0].y, sys[k0].z)) k0 = k;
ST.goTo(state.galaxy, k0, gv);
for (let k = 0; k < 400; k += 1) engine.step(state, v, env);
const c0 = sys[k0];
const n = Number(many);
for (let k = 0; k < n; k += 1) {
  const r = 15 + 60 * rand();
  const a = rand() * 2 * Math.PI;
  PW.addFree(sb, PW.PLANET, { x: c0.x + r * Math.cos(a), y: c0.y + (rand() - 0.5) * 6, z: c0.z + r * Math.sin(a) }, { x: -Math.sin(a) * 2, y: 0, z: Math.cos(a) * 2 }, 0.2, 0.3, rand(), 0);
}
PW.addFree(sb, PW.SUN, { x: c0.x + 90, y: c0.y, z: c0.z }, { x: 0, y: 0, z: 0 }, 30, 1.5, 0.5, 0.5);
const frame = (e) => {
  engine.step(state, v, e);
  engine.render(state, v, pixels, palette, e);
};
for (let k = 0; k < 240; k += 1) frame(env);
console.log(`live: ${sb.free.length} loose bodies after 4 s, rung ${state.rung}, visit ${state.galaxy.visit ? state.galaxy.visit.system : 'none'}`);
png(pixels, path.join(folder, 'push4-1-live-bodies.png'));

const cam = state.galaxy.camera;
const toMid = 2 * ((c0.x - cam.x) * cam.fx + (c0.y - cam.y) * cam.fy + (c0.z - cam.z) * cam.fz);
const hand = { x: (W >> 1) + 40, y: (H >> 1) - 20, down: true };
const held = { ...env, pointer: hand };
const body = sb.free.find((b) => b.kind === PW.PLANET);
sb.grab = { what: 'free', index: 0, body, depth: toMid * 0.6, vx: 9, vy: 1, vz: -4, handX: hand.x, handY: hand.y, moved: 40, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
let k = 0;
for (; k < 2000; k += 1) {
  sb.grab.vx = 9;
  frame(held);
  if (state.aimPath && state.aimPath.whole && k > 30) break;
}
console.log(`holding: ${state.aimPath ? state.aimPath.points : 0} points, whole ${state.aimPath ? state.aimPath.whole : false}, hit ${state.aimPath ? state.aimPath.hit : false}, after ${k} frames`);
png(pixels, path.join(folder, 'push4-2-holding-aim.png'));
