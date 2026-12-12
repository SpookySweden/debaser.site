/**
 * LIVING SKY part 6 as `nebulae.ts` draws it: HOME's clouds, a camera looking at its biggest lit cloud's middle from `D` away,
 * novas (`gaslight.ts`) set at any age, suns of our own choosing. Shared by `Temp/check-omega-gaslight-real.cjs` and
 * `scripts/omega-gaslight-real-strip.cjs`, and part 7's (`flow`, `clock`, `only`: these clouds). `picture({ novas, suns, colours, keep, camera })` gives the clouds alone on an empty sky
 * (0: nothing drawn there).
 */
const kit = require('../omega-crowd/portrait-kit.cjs');
const N = kit.of('starfieldplus', 'nebulae.ts');
const G = kit.of('starfieldplus', 'gaslight.ts');
kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
const { world, lay } = kit.galaxy('spiral', 1998, { home: true });
const clouds = world.portrait.clouds;
const cloud = clouds.filter((c) => c.kind === 'lit').sort((a, b) => b.r - a.r)[0];
const [W, H, FOCAL, D] = [480, 270, 300, 2400];
const cameraAt = (x, y, z) => ({ x, y, z, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: FOCAL });
const CAMERA = cameraAt(cloud.x, cloud.y, cloud.z - D);
/** A nova at (x, y, z), `age` seconds old (motion on), in `colour`. */
function novasAt(list) {
  const novas = G.newNovas();
  for (const v of list) {
    G.startNova(novas, v.x, v.y, v.z, v.colour, v.motion !== false);
    novas.list[novas.list.length - 1].age = v.motion === false ? Math.max(v.age ?? 0, G.GASLIGHT.life) : v.age;
  }
  return novas;
}
function picture({ novas = null, suns = [], colours = 'dyes', keep = false, camera = CAMERA, sunColour = () => 0, ground = kit.ground, clock = 0, flow = undefined, only = clouds } = {}) {
  const pixels = new Uint32Array(W * H);
  N.drawClouds(pixels, W, H, camera, only, { thick: 1, palette: kit.palette, colours, ground, clock, keep, radius: lay.radius, endCells: world.portrait.endCells, suns, sunColour, sun: null, sky: null, novas, flow });
  return pixels;
}
/** Where a galaxy point is on the screen (cells), seen from `camera` looking along z. */
const onScreen = (x, y, z, camera = CAMERA) => [W / 2 + ((x - camera.x) / (z - camera.z)) * FOCAL, H / 2 - ((y - camera.y) / (z - camera.z)) * FOCAL];
const lum = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
module.exports = { kit, N, G, world, lay, clouds, cloud, W, H, FOCAL, D, CAMERA, cameraAt, novasAt, picture, onScreen, lum };
