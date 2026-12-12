// OMEGA GRAND part 3's bench: what a galaxy's nebulae cost a frame (drawClouds alone, 640 by 360), from many views, warm.
//   node Temp/omega-crowd/bench-nebulae.cjs
const kit = require('./portrait-kit.cjs');
const NEB = kit.of('starfieldplus', 'nebulae.ts');
const U = kit.U;
const [W, H] = [640, 360];
const focal = W * 0.55;
const random = U.seeded(99);

const rows = [];
for (const [kind, seed, home] of [['spiral', 1998, true], ['spiral', 4711, false], ['dwarf', 77, false], ['giant', 815, false]]) {
  const { world } = kit.galaxy(kind, seed, { home, tilt: null });
  const { clouds, radius, endCells } = world.portrait;
  const views = [];
  for (let n = 0; n < 24; n += 1) {
    // From a system, or (every third) from a cloud's own middle.
    const at = n % 3 === 0 ? clouds[n % clouds.length] : world.systems[Math.floor(random() * world.systems.length)];
    const yaw = random() * Math.PI * 2;
    const pitch = (random() - 0.5) * 0.6;
    const c = U.newCamera ? U.newCamera(W, H) : {};
    Object.assign(c, { x: at.x, y: at.y, z: at.z, focal, w: W, h: H });
    const f = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)];
    const r = [-Math.sin(yaw), 0, Math.cos(yaw)];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    Object.assign(c, { fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2] });
    views.push(c);
  }
  const pixels = new Uint32Array(W * H);
  const look = { thick: 0.6, palette: kit.palette, colours: 'rainbow', ground: kit.ground, clock: 10, radius, endCells, suns: world.systems, sunColour: (k) => 0xff80ff40 + k };
  for (let pass = 0; pass < 4; pass += 1) for (const c of views) { pixels.fill(0); NEB.drawClouds(pixels, W, H, c, clouds, look); }
  let worst = 0;
  let sum = 0;
  let most = 0;
  for (const c of views) {
    const times = [];
    for (let n = 0; n < 9; n += 1) {
      pixels.fill(0);
      const t = process.hrtime.bigint();
      NEB.drawClouds(pixels, W, H, c, clouds, look);
      times.push(Number(process.hrtime.bigint() - t) / 1e6);
    }
    times.sort((a, b) => a - b);
    sum += times[4];
    if (times[4] > worst) worst = times[4];
    most = Math.max(most, NEB.CLOUDS_DREW.samples);
  }
  rows.push(`${kind} ${seed}: mean ${(sum / views.length).toFixed(2)} ms, worst view ${worst.toFixed(2)} ms, most samples ${most}`);
}
console.log(rows.join('\n'));
