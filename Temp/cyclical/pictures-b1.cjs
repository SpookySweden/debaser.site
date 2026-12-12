// BODY EDITOR B1 as a picture strip (OMEGA-STRUCTURE's BODY-EDITOR.md, "LOOK EDITS STAY ON THE RAILS"): a gas world visited in
// an OMEGA galaxy as made; RINGS switched, AIR 5 and SIZE x2 (the visit goes on, nothing loose); its sun's SURFACE 9000 K and
// SIZE x1.5; RESET. Four frames side by side, in the site's own dyes on the default theme's ground, 455 x 256 squares of 2.
// On compile-dive's compile (Temp/cyclical/dive-plant-out): node Temp/cyclical/compile-dive.cjs, then
//   node Temp/cyclical/pictures-b1.cjs <png file>
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 3 * 60_000).unref();
const OUT = path.join(process.env.CYCLICAL_DIVE_OUT ?? path.join(__dirname, 'dive-plant-out'), 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const ED = require(path.join(OUT, 'starfieldplus/edits.js'));
const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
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
const gap = dyeHex('white');

const file = process.argv[2];
if (!file) throw new Error('usage: node Temp/cyclical/pictures-b1.cjs <png file>');
const W = 455;
const H = 256;
const CELL = 2;
const GAP = 3;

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
/** The frames side by side, each cell CELL x CELL, a thin white line between. */
const strip = (frames) => {
  const fw = W * CELL;
  const W2 = frames.length * fw + (frames.length - 1) * GAP;
  const H2 = H * CELL;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    const at = y * (W2 * 3 + 1);
    for (let x = 0; x < W2; x += 1) {
      const f = Math.floor(x / (fw + GAP));
      const fx = x - f * (fw + GAP);
      let p = fx >= fw ? gap : frames[f][((y / CELL) | 0) * W + ((fx / CELL) | 0)];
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
const engine = O.omegaEngine;
const state = engine.init(env, v);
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
// The gas world nearest the middle, visited up close.
let k0 = -1;
let p0 = -1;
for (let k = 6; k < Math.min(sys.length, 200); k += 1) {
  const p = sys[k].planets.findIndex((pl) => pl.radius > 0.36 && pl.radius < 0.6);
  if (p >= 0 && (k0 < 0 || Math.hypot(sys[k].x, sys[k].y, sys[k].z) < Math.hypot(sys[k0].x, sys[k0].y, sys[k0].z))) [k0, p0] = [k, p];
}
ST.goTo(galaxy, k0, gv, p0);
// Until the flight there has arrived (it is longer since LAND #1's layout).
for (let k = 0; k < 1200 && (k < 400 || (galaxy.visit?.arrive ?? 1) < 1); k += 1) frame();
const frames = [Uint32Array.from(pixels)];
const pid = `s${k0}p${p0}`;
const planet = sys[k0].planets[p0];
console.log(`visit ${pid}: size ${planet.radius.toFixed(3)}, ring ${planet.ring}, air ${ED.skyAir(planet).toFixed(4)}; visit ${JSON.stringify(galaxy.visit)}`);
let at = null;
for (let y = 0; y < H && at === null; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const hit = ST.bodyUnder(galaxy, x, y);
    if (hit !== null && hit[0] === k0 && hit[1] === p0) {
      at = { x, y };
      break;
    }
  }
}
if (at === null) throw new Error(`${pid} is not drawn`);
engine.press(state, at.x, at.y, v, env, false);
const card = engine.card(state, v, env).card;
const size = card.rows.find((r) => r.key === 'radius').value;
engine.action(state, EW.editAction(pid, 'rings', planet.ring ? 'off' : 'on'), v, env);
engine.action(state, EW.editAction(pid, 'air', 5), v, env);
engine.action(state, EW.editAction(pid, 'radius', size * 2), v, env);
for (let k = 0; k < 120; k += 1) frame();
frames.push(Uint32Array.from(pixels));
console.log(`rings, air 5, size x2: how ${galaxy.sb.how[k0] === PW.WHOLE ? 'WHOLE' : galaxy.sb.how[k0]}, taken ${state.edit.taken}, free ${galaxy.sb.free.length}; size ${planet.radius.toFixed(3)}, ring ${planet.ring}, air ${ED.skyAir(planet)}; visit ${JSON.stringify(galaxy.visit)}; card ${engine.card(state, v, env)?.card.line}`);
// Its sun: SURFACE 9000 K and SIZE x1.5 (the card moved to the sun, as a press on it does).
state.edit.id = `s${k0}`;
state.edit.version += 1;
const sunCard = engine.card(state, v, env).card;
engine.action(state, EW.editAction(`s${k0}`, 'kelvin', 9000), v, env);
engine.action(state, EW.editAction(`s${k0}`, 'radius', sunCard.rows.find((r) => r.key === 'radius').value * 1.5), v, env);
for (let k = 0; k < 120; k += 1) frame();
frames.push(Uint32Array.from(pixels));
console.log(`sun 9000 K, size x1.5: how ${galaxy.sb.how[k0] === PW.WHOLE ? 'WHOLE' : galaxy.sb.how[k0]}, heat ${sys[k0].heat.toFixed(3)}, size ${sys[k0].radius.toFixed(3)}`);
engine.action(state, EW.EDIT_RESET, v, env);
for (let k = 0; k < 120; k += 1) frame();
frames.push(Uint32Array.from(pixels));
console.log(`RESET: size ${planet.radius.toFixed(3)}, ring ${planet.ring}, air ${ED.skyAir(planet).toFixed(4)}; sun heat ${sys[k0].heat.toFixed(3)}, size ${sys[k0].radius.toFixed(3)}`);
strip(frames);
