// What the galaxy's body costs a frame (OMEGA GRAND part 2), by kind, from a system inside and from outside; and what the maker costs once.
//   node Temp/omega-grand/bench-body.cjs      (run it alone: it measures the machine as much as the code)
const kit = require('../omega-crowd/portrait-kit.cjs');
const B = kit.of('starfieldplus', 'body.ts');
const G = kit.of('cyclical', 'grains.ts');
const HOLE = kit.of('starfieldplus', 'grand.ts');
const PO = kit.of('starfieldplus', 'portrait.ts');
const U = kit.of('starfieldplus', 'universe.ts');
const [W, H] = [640, 360];
const inks = Uint32Array.from({ length: 256 }, (_, n) => kit.E.wheel(B.grainHue(n / 256)));
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
for (const [kind, seed, away] of [['dwarf', 77, 420], ['spiral', 4711, 1500], ['giant', 815, 1500]]) {
  const { world } = kit.galaxy(kind, seed);
  const p = world.portrait;
  let t0 = performance.now();
  const heart = world.holes.find((h) => h.giant)?.r ?? 0;
  for (let n = 0; n < 5; n += 1) G.makeGrains(kind, seed + n, p.radius, heart);
  const made = (performance.now() - t0) / 5;
  t0 = performance.now();
  const portrait = { ...p, grains: G.lightGrains(p.grains, world.systems) };
  const lit = performance.now() - t0;
  const sun = world.systems.reduce((best, s) => (Math.abs(Math.hypot(s.x, s.z) - away) < Math.abs(Math.hypot(best.x, best.z) - away) ? s : best));
  const suns = Uint32Array.from(world.systems, (s) => kit.E.wheel((s.heat * 7.3) % 1));
  const pixels = new Uint32Array(W * H);
  const time = (at, count) => {
    const camera = U.newCamera ? U.newCamera() : { ...kit.stateAt(world, W, H, kit.VALUES(), 0, 0).state.camera };
    Object.assign(camera, at);
    camera.focal = W * 0.55;
    const spent = [];
    for (let n = 0; n < 160; n += 1) {
      const yaw = n * 0.04;
      // Looking round, level.
      Object.assign(camera, { fx: Math.sin(yaw), fy: 0, fz: Math.cos(yaw), rx: Math.cos(yaw), ry: 0, rz: -Math.sin(yaw), ux: 0, uy: 1, uz: 0 });
      if (at.out) {
        const d = Math.hypot(camera.x, camera.y, camera.z);
        Object.assign(camera, { fx: -camera.x / d, fy: -camera.y / d, fz: -camera.z / d, rx: 1, ry: 0, rz: 0, ux: 0, uy: 0.64, uz: 0.77 });
      }
      HOLE.grand.on = false;
      if (at.bent) {
        // At the giant hole, its bend and its crowd and all.
        const d = Math.hypot(camera.x, camera.y, camera.z);
        const [a, b, c] = [-camera.x / d, -camera.y / d, -camera.z / d];
        const flat = Math.hypot(a, c);
        Object.assign(camera, { fx: a, fy: b, fz: c, rx: c / flat, ry: 0, rz: -a / flat, ux: (-a * b) / flat, uy: flat, uz: (-c * b) / flat });
        HOLE.setGrand(camera, 0, 0, 0, HOLE.grandRadius(heart), W, H);
      }
      pixels.fill(0);
      const from = performance.now();
      B.drawBody(pixels, W, H, camera, portrait, { count, stands: 1, sun, light: 1, small: 0, ground: kit.ground, white: 0xffffffff, inks, suns, heart, clock: n / 60, outside: at.out ? 1 : 0 });
      if (n > 40) spent.push(performance.now() - from);
    }
    return `${middle(spent).toFixed(2)} (best ${Math.min(...spent).toFixed(2)}, worst ${Math.max(...spent).toFixed(2)})`;
  };
  const inside = time({ x: sun.x, y: sun.y + 5, z: sun.z - 10 }, p.grains.n);
  const close = time({ x: sun.x, y: sun.y + 5, z: sun.z - 10 }, Math.round(p.grains.n * B.BODY_CLOSE));
  const outside = time({ x: 0, y: p.radius * 1.5, z: -p.radius * 1.3, out: true }, p.grains.n);
  const bent = heart === 0 ? 'none' : [60, 25].map((far) => time({ x: 0, y: far * heart * 0.3, z: -far * heart, bent: true }, p.grains.n)).join(' and ');
  console.log(`${kind}: at its hole ${bent}; inside ${inside} ms, close up ${close}, outside ${outside}; made once ${made.toFixed(1)} ms, lit once ${lit.toFixed(1)}`);
}
void PO;
