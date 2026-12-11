// TERRAIN in OMEGA as pictures: one planet from orbit, half way and the ground: node Temp/cyclical/terrain-look.cjs <out folder> [knobs json] [planets to pass over]
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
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
const frame = () => {
  engine.step(state, v, env);
  engine.render(state, v, pixels, palette, env);
};
const seen = (globalThis.__debaserDriveSeen = {});
const times = [];
const run = (n) => { times.length = 0; for (let k = 0; k < n; k += 1) { const t = performance.now(); frame(); times.push(performance.now() - t); } times.sort((a, b) => a - b); };
const day = () => { for (let n = 0; n < 1500 && !(seen.day > 0.45); n += 1) frame(); };
const snap = (what, any = false) => { if (!any) day(); console.log(what + ': ' + times[times.length >> 1].toFixed(2) + ' / ' + times[Math.floor(times.length * 0.95)].toFixed(2) + ' ms; ' + JSON.stringify(seen)); png(pixels, path.join(folder, what + '.png')); };
galaxy.features.terrain = true;
console.log('features', JSON.stringify(galaxy.features));
let skip = Number(process.argv[4] ?? 0);
let at = null;
const order = sys.map((_, k) => k).filter((k) => k < 200).sort((a, b) => Math.hypot(sys[a].x, sys[a].y, sys[a].z) - Math.hypot(sys[b].x, sys[b].y, sys[b].z));
for (const k of order) {
  for (let p = 0; p < sys[k].planets.length && at === null; p += 1) {
    if (sys[k].planets[p].radius > 0.36 || sys[k].planets[p].radius < 0.2) continue;
    ST.goTo(galaxy, k, gv, p);
    if (galaxy.visit !== null) galaxy.visit.arrive = 1;
    run(90);
    if (seen.can !== true) continue;
    if (skip > 0) { skip -= 1; continue; }
    at = [k, p];
  }
  if (at !== null) break;
}
if (at === null) { console.log('no planet the terrain takes'); process.exit(1); }
run(240); snap('1-orbit', true);
for (let n = 0; n < 60 && !(seen.day > 0.6); n += 1) { engine.action(state, 'left', v, env); run(6); }
console.log('at', sys[at[0]].name, 'planet', at[1] + 1, JSON.stringify(sys[at[0]].planets[at[1]]));
run(120); snap('1-orbit-by-day');
const down = (under, name) => {
  for (let n = 0; n < 80 && !(seen.away !== null && seen.away < under); n += 1) { engine.action(state, 'wheel-in', v, env); run(12); }
  run(200); snap(name);
};
down(2.4, '2-hand-over');
down(1.4, '3-half-way');
down(1.1, '4-sky');
down(1.02, '5-low');
down(1.005, '6-ground');
// Round to look along the ground.
process.exit(0);
