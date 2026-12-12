// OMEGA GRAND part 3's pictures: a galaxy's nebulae as the site draws them, offline, many views to a sheet.
//   node Temp/omega-crowd/nebulae-look.cjs <file.png> [set] [--scale 1] [--columns 2] [--only n,n]
// Sets: main (what Luke sees), tune (many of one kind), far (the roll out). DEBUG=1 says what each cost.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const kit = require('./portrait-kit.cjs');

const args = process.argv.slice(2);
const flag = (name, or) => (args.includes(name) ? args[args.indexOf(name) + 1] : or);
const [file, set = 'main'] = args;
const SCALE = Number(flag('--scale', '1'));
const COLUMNS = Number(flag('--columns', '2'));
const ONLY = flag('--only', '');
const [W, H] = [640, 360];
const GAP = 6;
const NEB = kit.of('starfieldplus', 'nebulae.ts');
const { E, ST } = kit;

const GROUNDS = { pink: kit.ground, black: E.pixel(8, 8, 10), blue: E.mix(E.pixel(0, 0, 0), kit.palette['royal-blue'], 0.16) };

/** A view from system `k`, the camera swung round it until `at` (a place in the galaxy) is nearest the picture's (ax, ay). */
function shot({ kind = 'spiral', seed = 4711, home = false, k = null, near = null, p = 0, cloud = null, far = 700, colours = 'rainbow', ground = 'black', nebulae = 60, systems = 320, yaw = null, pitch = -0.2, ax = 0.5, ay = 0.45, age, heart = 0 }) {
  const { world } = kit.galaxy(kind, seed, { home, tilt: null });
  world.age = age;
  const values = kit.VALUES({ colours, systems, nebulae });
  const clouds = world.portrait.clouds;
  let aim = null;
  if (cloud !== null) {
    const lit = typeof cloud === 'number' ? clouds[cloud] : clouds.filter((c) => c.kind === cloud.kind)[cloud.n];
    if (lit === undefined) throw new Error(`no such cloud: ${JSON.stringify(cloud)} of ${clouds.map((c) => c.kind)}`);
    aim = lit;
    if (k === null) {
      // The system about `far` from its middle.
      let best = Infinity;
      world.systems.forEach((s, n) => {
        if (n >= systems) return;
        const d = Math.abs(Math.hypot(s.x - lit.x, s.y - lit.y, s.z - lit.z) - far);
        if (d < best) [best, k] = [d, n];
      });
    }
  }
  if (k === null) k = 40;
  const { state, e } = kit.stateAt(world, W, H, values, k, p, { ground: GROUNDS[ground] });
  if (yaw !== null) state.visit.yaw = yaw;
  state.visit.pitch = pitch;
  if (aim !== null) {
    let best = [Infinity, 0, pitch];
    for (let y = 0; y < 48; y += 1) {
      for (const pi of [-0.35, -0.2, -0.05, 0.1, 0.25]) {
        state.visit.yaw = (y / 48) * Math.PI * 2;
        state.visit.pitch = pi;
        ST.starfieldplusEngine.step(state, values, e);
        const c = state.camera;
        const d = [aim.x - c.x, aim.y - c.y, aim.z - c.z];
        const depth = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz;
        if (depth <= 0) continue;
        const sx = 0.5 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) / depth) * (c.focal / W);
        const sy = 0.5 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) / depth) * (c.focal / H);
        const off = Math.hypot(sx - ax, (sy - ay) * 0.6);
        if (off < best[0]) best = [off, state.visit.yaw, pi];
      }
    }
    state.visit.yaw = best[1];
    state.visit.pitch = best[2];
  }
  kit.rollTo(state, values, p, e);
  if (heart > 0) {
    // TO THE HEART, flown there, then so much of the way it stands off.
    ST.goToHeart(state, k, values);
    for (let n = 0; n < 200; n += 1) ST.starfieldplusEngine.step(state, values, { ...e, dt: 0.1 });
    Object.assign(state.visit, { arrive: 1, zoom: heart, shown: heart, yaw: yaw ?? state.visit.yaw });
    for (let n = 0; n < 30; n += 1) ST.starfieldplusEngine.step(state, values, { ...e, dt: 0.1 });
  }
  const t = process.hrtime.bigint();
  const pixels = kit.picture(state, values, W, H, e);
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  if (process.env.DEBUG) console.log(JSON.stringify({ kind, seed, k, p, ms: ms.toFixed(1), ...NEB.CLOUDS_DREW, dist: aim && Math.round(Math.hypot(state.camera.x - aim.x, state.camera.y - aim.y, state.camera.z - aim.z)), r: aim && Math.round(aim.r), of: aim && aim.kind }));
  return { pixels, ground: GROUNDS[ground] };
}

const SETS = {
  main: [
    { home: true, seed: 1998, cloud: { kind: 'lit', n: 0 }, far: 900 },
    { home: true, seed: 1998, cloud: { kind: 'blue', n: 0 }, far: 800, colours: 'dyes', ground: 'pink' },
    { home: true, seed: 1998, cloud: { kind: 'lit', n: 2 }, far: 150 },
    { home: true, seed: 1998, cloud: { kind: 'dark', n: 0 }, far: 700, colours: 'dyes', ground: 'pink' },
    { kind: 'dwarf', seed: 77, cloud: 0, far: 900 },
    { kind: 'spiral', seed: 4711, cloud: { kind: 'lit', n: 3 }, far: 1200, colours: 'dyes', ground: 'pink' },
    { home: true, seed: 1998, k: 40, p: 0.55 },
    { home: true, seed: 1998, k: 40, p: 0.75, colours: 'dyes', ground: 'pink' },
  ],
  tune: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ kind: 'spiral', seed: 4711, cloud: n, far: 800, colours: n % 2 ? 'dyes' : 'rainbow', ground: n % 2 ? 'pink' : 'black' })),
  heart: [{ heart: 1 }, { heart: 0.5 }, { heart: 1, yaw: 2 }, { heart: 1.5, yaw: 4 }].map((s) => ({ home: true, seed: 1998, k: 40, ...s })),
  far: [0, 0.2, 0.35, 0.5, 0.6, 0.7, 0.8, 1].map((p) => ({ home: true, seed: 1998, k: 40, p })),
};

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
function png(frames, columns, scale, out) {
  const rows = Math.ceil(frames.length / columns);
  const W2 = (columns * (W + GAP) - GAP) * scale;
  const H2 = (rows * (H + GAP) - GAP) * scale;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    for (let x = 0; x < W2; x += 1) {
      const [cx, cy] = [Math.floor(x / scale), Math.floor(y / scale)];
      const f = frames[Math.floor(cy / (H + GAP)) * columns + Math.floor(cx / (W + GAP))];
      const [fx, fy] = [cx % (W + GAP), cy % (H + GAP)];
      let p = E.pixel(60, 60, 60);
      if (fx < W && fy < H && f !== undefined) p = f.pixels[fy * W + fx] || f.ground;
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
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`-> ${out}`);
}

if (require.main === module) {
  const picked = ONLY === '' ? SETS[set] : ONLY.split(',').map((n) => SETS[set][Number(n)]);
  png(picked.map(shot), COLUMNS, SCALE, file);
}
module.exports = { shot, png, W, H };
