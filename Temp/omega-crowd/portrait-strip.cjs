// R12 PORTRAIT's strips (GALAXY-VIEW.md, "For Luke"): a PNG a galaxy, the roll out at p 0.25, 0.5, 0.7, 0.85 and 1 side by side,
// in the site's own dyes and OMEGA's own settings. node Temp/omega-crowd/portrait-strip.cjs <folder> [cells across] [cells down] [colours]
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const kit = require('./portrait-kit.cjs');

const [folder, across = '455', down = '256', colours = 'rainbow'] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const W = Number(across);
const H = Number(down);
const PS = (process.env.PS || '0.25,0.5,0.7,0.85,1').split(',').map(Number);
const GAP = 4;
const { ground } = kit;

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
function png(frames, columns, scale, file) {
  const rows = Math.ceil(frames.length / columns);
  const W2 = (columns * (W + GAP) - GAP) * scale;
  const H2 = (rows * (H + GAP) - GAP) * scale;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    for (let x = 0; x < W2; x += 1) {
      const cx = Math.floor(x / scale);
      const cy = Math.floor(y / scale);
      const f = frames[Math.floor(cy / (H + GAP)) * columns + Math.floor(cx / (W + GAP))];
      const [fx, fy] = [cx % (W + GAP), cy % (H + GAP)];
      let p = kit.E.pixel(255, 255, 255);
      if (fx < W && fy < H && f !== undefined) p = f[fy * W + fx] || ground;
      const at = y * (W2 * 3 + 1) + 1 + x * 3;
      raw[at] = p & 0xff;
      raw[at + 1] = (p >>> 8) & 0xff;
      raw[at + 2] = (p >>> 16) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W2, 0);
  ihdr.writeUInt32BE(H2, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`-> ${file}`);
}

for (const [name, kind, seed, home, systems = 320, age, seat] of [
  ['spiral', 'spiral', 4711, false],
  ['giant', 'giant', 815, false],
  ['seat', 'giant', 2024, false, 320, 0, true],
  ['dwarf', 'dwarf', 77, false],
  ['home', 'spiral', 1998, true],
  ['young', 'spiral', 4711, false, 100],
  ['spent', 'spiral', 4711, false, 60, 1],
]) {
  const { world } = kit.galaxy(kind, seed, { home, tilt: null, ...(seat ? { heart: kit.PL.seatHeart(5e10 / kit.PL.SUNS_PER_MASS) } : {}) });
  const values = kit.VALUES({ colours, systems });
  world.age = age;
  const { state, e } = kit.stateAt(world, W, H, values, 40, 0);
  const frames = PS.map((p) => {
    kit.rollTo(state, values, p, e);
    return kit.picture(state, values, W, H, e);
  });
  // Five frames, two to a row.
  png(frames, 2, 2, path.join(folder, `portrait-${name}.png`));
}
