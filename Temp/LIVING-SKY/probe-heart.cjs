// Scratch: why clouds bent round HOME's heart draw nothing (check-starfieldplus-nebulae section 10). Run: node Temp/LIVING-SKY/probe-heart.cjs
const kit = require('../omega-crowd/portrait-kit.cjs');
const { E, ST } = kit;
const N = kit.of('starfieldplus', 'nebulae.ts');
const G = kit.of('starfieldplus', 'grand.ts');
kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
const [W, H] = [640, 360];
const BLACK = E.pixel(8, 8, 10);
const look = (more = {}) => ({ thick: 0.6, palette: kit.palette, colours: 'dyes', ground: BLACK, clock: 0, radius: 4000, endCells: 60, ...more });
const { world } = kit.galaxy('spiral', 1998, { home: true });
const values = kit.VALUES({});
const { state, e } = kit.stateAt(world, W, H, values, 40, 0);
ST.goToHeart(state, 40, values);
for (let n = 0; n < 200; n += 1) ST.starfieldplusEngine.step(state, values, { ...e, dt: 0.1 });
Object.assign(state.visit, { arrive: 1, zoom: 1, shown: 1, yaw: 2 });
for (let n = 0; n < 30; n += 1) ST.starfieldplusEngine.step(state, values, { ...e, dt: 0.1 });
kit.picture(state, values, W, H, e);
const hole = G.grand;
const c = state.camera;
console.log('hole', JSON.stringify({ on: hole.on, distance: hole.distance, ring: hole.ring, edge: hole.edge, ex: hole.ex, ey: hole.ey, ez: hole.ez }));
console.log('camera', JSON.stringify({ x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, focal: c.focal }));
// The sky's ways: length, and the angle from the straight way, at a few cells.
const across = (W + 1) >> 1;
for (const [gx, gy] of [[10, 10], [160, 90], [300, 170], [80, 150]]) {
  const n = gy * across + gx;
  const [x, y, z] = [G.skyX[n], G.skyY[n], G.skyZ[n]];
  const dx = gx * 2 + (gy & 1) - W / 2;
  const dy = gy * 2 - H / 2;
  const s = [c.fx * c.focal + c.rx * dx - c.ux * dy, c.fy * c.focal + c.ry * dx - c.uy * dy, c.fz * c.focal + c.rz * dx - c.uz * dy];
  const sl = Math.hypot(...s);
  const l = Math.hypot(x, y, z);
  const cos = (x * s[0] + y * s[1] + z * s[2]) / Math.max(1e-9, l * sl);
  console.log('sky', gx, gy, 'length', l.toFixed(3), 'off straight', ((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI).toFixed(1), 'deg');
}
const sky = { x: G.skyX, y: G.skyY, z: G.skyZ, hole };
const all = world.portrait.clouds.map((k) => ({ ...k, stars: new Float32Array(0) }));
const inside = all.filter((k) => Math.hypot(k.x - c.x, k.y - c.y, k.z - c.z) < k.reach);
const big = all.filter((k) => k.kind === 'lit').sort((a, b) => Math.abs(Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z) - 1566) - Math.abs(Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) - 1566))[0];
const count = (list, more) => { const p = new Uint32Array(W * H); N.drawClouds(p, W, H, c, list, look(more)); return `${p.filter((v) => v !== 0).length} (${N.CLOUDS_DREW.samples} samples, ${N.CLOUDS_DREW.clouds} clouds, blotted ${N.CLOUDS_DREW.blotted})`; };
console.log('inside', inside.map((k) => `${k.kind} away ${Math.hypot(k.x - c.x, k.y - c.y, k.z - c.z).toFixed(0)} reach ${k.reach.toFixed(0)}`).join('; '));
console.log('ALL flat', count(all), 'bent', count(all, { sky }));
console.log('ALL BUT INSIDE flat', count(all.filter((k) => !inside.includes(k))), 'bent', count(all.filter((k) => !inside.includes(k)), { sky }));
console.log('BIG + INSIDE flat', count([big, ...inside]), 'bent', count([big, ...inside], { sky }));
console.log('BIG alone flat', count([big]), 'bent', count([big], { sky }));
for (const k of all) {
  const got = count(all.filter((o) => o !== k), { sky });
  if (Number(got.split(' ')[0]) > 10000) console.log('LOO without', k.kind, 'away', Math.hypot(k.x - c.x, k.y - c.y, k.z - c.z).toFixed(0), 'reach', k.reach.toFixed(0), 'r', k.r.toFixed(0), 'ahead', ((k.x - c.x) * c.fx + (k.y - c.y) * c.fy + (k.z - c.z) * c.fz).toFixed(0), '->', got);
}
if (process.argv[2] !== 'each') process.exit(0);
for (const cloud of world.portrait.clouds.map((k) => ({ ...k, stars: new Float32Array(0) }))) {
  const [dx, dy, dz] = [cloud.x - c.x, cloud.y - c.y, cloud.z - c.z];
  const away = Math.hypot(dx, dy, dz);
  const along = dx * hole.ex + dy * hole.ey + dz * hole.ez;
  const past = along - hole.distance;
  const bend = past > 0 ? past / (past + hole.distance) : 0;
  const flat = new Uint32Array(W * H);
  const bent = new Uint32Array(W * H);
  N.drawClouds(flat, W, H, c, [cloud], look());
  const fs = N.CLOUDS_DREW.samples;
  N.drawClouds(bent, W, H, c, [cloud], look({ sky }));
  const bs = N.CLOUDS_DREW.samples;
  console.log(cloud.kind.padEnd(5), 'away', away.toFixed(0), 'r', cloud.r.toFixed(0), 'ahead', (dx * c.fx + dy * c.fy + dz * c.fz).toFixed(0), 'bend', bend.toFixed(2), 'flat', flat.filter((v) => v !== 0).length, `(${fs} samples)`, 'bent', bent.filter((v) => v !== 0).length, `(${bs} samples)`);
}
