// CROWD (C8) as pictures and numbers, from the TypeScript itself: node Temp/cyclical/crowd-look.cjs <out folder>
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 2 * 60_000).unref();
const { loadTs } = require('./ts-load.cjs');
const OUT = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const O = loadTs(path.join(OUT, 'cyclical/dive.ts'));
const S = loadTs(path.join(OUT, 'cyclical/sim.ts'));
const C = loadTs(path.join(OUT, 'cyclical/cycle.ts'));
const K = loadTs(path.join(OUT, 'knobs.ts'));
const E = loadTs(path.join(OUT, 'engine.ts'));
const PW = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const ST = loadTs(path.join(OUT, 'starfieldplus/sim.ts'));
const { CYCLICAL_DEF } = loadTs(path.join(OUT, 'cyclical/def.ts'));

const themes = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const dyeHex = (camel) => {
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (!found) throw new Error(`no dye ${camel}`);
  return E.pixelFromHex(found[1]);
};
const kebab = (camel) => camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const palette = {};
for (const name of ['lightBlue', 'white', 'daffodil', 'tangerine', 'salmon', 'deepRed', 'ash', 'moonInk', 'vellum', 'mint', 'orchid', 'coral', 'brilliantPink']) palette[kebab(name)] = dyeHex(name);
const ground = E.mix(dyeHex('black'), dyeHex('brilliantPink'), 0.16);

const [folder] = process.argv.slice(2);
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
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, ...JSON.parse(process.argv[3] ?? "{}") });
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const pixels = new Uint32Array(W * H);
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const engine = O.omegaEngine;
const state = engine.init(env, v);
const EW = loadTs(path.join(OUT, 'cyclical/edit-words.ts'));
engine.step(state, v, env);
const m = state.cosmos.cycle.matter;
let dot = -1;
for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', v, env);
for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) engine.step(state, v, env);
const galaxy = state.galaxy;
const gv = O.galaxyValues(state, v);
const sys = galaxy.systems;
let k0 = -1;
for (let k = 0; k < Math.min(sys.length, 200); k += 1) if (sys[k].planets.length >= 5 && (k0 < 0 || Math.hypot(sys[k].x, sys[k].y, sys[k].z) < Math.hypot(sys[k0].x, sys[k0].y, sys[k0].z))) k0 = k;
ST.goTo(galaxy, k0, gv);
const frame = () => {
  engine.step(state, v, env);
  engine.render(state, v, pixels, palette, env);
};


const HOOK = loadTs(path.join(OUT, 'cyclical/crowd/hookup.ts'));
const crowd = () => HOOK.CROWD_OF.get(state.galaxy);
const times = [];
const run = (n) => { times.length = 0; for (let k = 0; k < n; k += 1) { const t = performance.now(); frame(); times.push(performance.now() - t); } times.sort((a, b) => a - b); };
const say = (what) => { const c = crowd(); console.log(what + ': ' + times[times.length >> 1].toFixed(2) + ' / ' + times[Math.floor(times.length * 0.95)].toFixed(2) + ' ms; ' + c.near.size + ' systems, ' + c.shown + ' dots, ' + c.light.count + ' awake (' + c.light.eaten.toExponential(1) + ' eaten, ' + c.light.lost.toExponential(1) + ' lost), rooms ' + JSON.stringify({ b: state.cap.room, d: state.cap.dots, l: state.cap.light })); };
const snap = (what) => { say(what); png(pixels, path.join(folder, what + '.png')); };
const PINNED = Number(process.argv[4] ?? 0);
if (PINNED > 0) state.cap = { feed: () => ({ bodies: 100, dots: PINNED, light: 1200 }), room: 100, dots: PINNED, light: 1200 };
run(420); for (const n of crowd().near.values()) console.log(n.k, n.seen.home.grains.count, n.seen.count, n.wave.cells.toFixed(1), n.wave.level.toFixed(2), n.wave.shownLevel.toFixed(2), galaxy.systems[n.k].reach.toFixed(1), n.seen.home.far.toFixed(1)); console.log("k0", k0, sys[k0].reach, sys[k0].radius, JSON.stringify(sys[k0].planets.map((p) => [p.a, p.radius]))); if (process.argv[5] === "1") process.exit(0); snap('1-system');
for (let k = 0; k < 6; k += 1) engine.action(state, 'wheel-out', v, env);
run(240); snap('2-further-out');
for (let k = 0; k < 8; k += 1) engine.action(state, 'wheel-in', v, env);
run(300); snap('3-nearer');
ST.goTo(galaxy, k0, gv, sys[k0].planets.length - 1);
run(400); snap('4-planet');
ST.goTo(galaxy, k0, gv);
run(400);
const s0 = sys[k0];
PW.addFree(galaxy.sb, PW.SUN, { x: s0.x - s0.reach * 1.6, y: s0.y, z: s0.z + s0.reach * 0.4 }, { x: s0.reach * 0.5, y: 0, z: 0 }, 1.2, 1, 0.8, 0);
for (let n = 0; n < 5; n += 1) { run(90); snap('5-thrown-' + n); }
run(900); snap('6-after');
// A crash: two planets head on, out by the belt.
state.galaxy.sb.free.length = 0;
engine.action(state, 'clear', v, env);
run(200);
{
  const c0 = sys[k0];
  const at = { x: c0.x + s0.reach * 0.25, y: c0.y + s0.reach * 0.35, z: c0.z };
  PW.addFree(galaxy.sb, PW.PLANET, at, { x: 0, y: 0, z: 0 }, 0.3, 0.7, 0.55, 0);
  PW.addFree(galaxy.sb, PW.PLANET, { x: at.x + 8, y: at.y, z: at.z }, { x: -30, y: 1, z: 0 }, 0.28, 0.65, 0.1, 0);
  for (const [n, frames] of [[0, 24], [1, 30], [2, 120], [3, 400]]) { run(frames); snap('7-crash-' + n); }
  console.log(galaxy.sb.free.length, 'bodies');
}
