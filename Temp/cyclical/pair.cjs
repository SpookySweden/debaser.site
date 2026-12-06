// Before and after in one picture (R1205-12 push 3, look item (c)): each point drawn by the kept compile
// Temp/cyclical-out/cyclical/sim-before.js (top) and by the current one (bottom), 1368 x 768 each with a 24-pixel strip of
// ground between, in the site's dyes on the default theme's ground, as pictures.cjs draws them.
//   node Temp/cyclical/pair.cjs <out folder> <name>=<point> ...
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 3 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const E = require(path.join(OUT, 'engine.js'));
const sims = [require(path.join(OUT, 'cyclical', 'sim-before.js')), require(path.join(OUT, 'cyclical', 'sim.js'))];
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
const [folder, ...asks] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const w = 456;
const h = 256;
const CELL = 3;
const GAP = 24;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground };
const values = { minutes: 60, detail: 'high', cell: 3 };
const base = C.CYCLE_EPOCH + 24 * 60 * 60_000;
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
const frame = (S, f) => {
  const start = base + (f * 60 - 0.2) * 60_000;
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  for (let k = 1; k <= 360; k += 1) {
    S.CYCLICAL_CLOCK.now = () => start + k * 33.4;
    S.cyclicalEngine.step(state, values, env);
    if (k > 360 - 2 * S.GOO_PARTS) S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
  return pixels;
};
for (const ask of asks) {
  const [name, point] = ask.split('=');
  const f = Number(point);
  const frames = sims.map((S) => frame(S, f));
  const W2 = w * CELL;
  const H2 = 2 * h * CELL + GAP;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    const at = y * (W2 * 3 + 1);
    const which = y < h * CELL ? 0 : y >= h * CELL + GAP ? 1 : -1;
    const fy = which === 1 ? y - h * CELL - GAP : y;
    for (let x = 0; x < W2; x += 1) {
      let p = which < 0 ? ground : frames[which][((fy / CELL) | 0) * w + ((x / CELL) | 0)];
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
  const file = path.join(folder, `${name}.png`);
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`${name} ${point}: ${C.phaseAt(f % 1).word} -> ${file}`);
}
