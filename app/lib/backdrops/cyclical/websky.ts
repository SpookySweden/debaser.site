import { baseOf, liftsOf, openAt } from './lift';
import { H, W, hash, type Cycle, type RailState } from './rails';

/**
 * CYCLICAL OMEGA, DIVE part 4, THE WAY YOU CAME: THE WEB IS THE SKY (DIVE.md; Luke, 2026-12-11: "you really feel yourself going
 * to it and becoming surrounded by everything that surrounds it"). Inside a galaxy the others are still there: small tilted ovals
 * in their own colours, in the directions the web had them, those passed on the way in behind you. At the dive, the web's camera
 * (over the map at its height, `./lift.ts`) is turned to look straight at the galaxy entered, and laid on the galaxy's own
 * camera at its far end: so at the hand-over each oval of the sky is where the web drew that galaxy, and turning the view round
 * finds the ones gone by above.
 *
 * In the web's camera a galaxy at map offset (dx, dy) and depth `off` is drawn at `base x dx / off` cells from the middle. In the
 * galaxy's, a direction (x, y, z) is drawn at `focal x x / z`. So (base dx / focal, base dy / focal, off) is the same place in
 * both, and only needs turning so the galaxy entered is straight ahead.
 *
 * PORTABLE: pure, no clock; the list is made once a dive (and again only when asked).
 */
export const WEBSKY = {
  /** How many of the web's galaxies are in the sky: the nearest to the one entered. */
  most: 160,
  /** The light they are drawn at, against the galaxy's own. */
  light: 0.6,
  /** The least half length an oval is given, in cells at the hand-over (smaller is a speck). */
  least: 0.6,
};

/** A galaxy of the sky: its direction (a unit vector in the galaxy's world), how big (a sine of its half length), how flat, its
 * lean on the screen, its ink, and which dot of the web it is. The shape of STARFIELDPLUS's far galaxies (`galaxy.ts` Far). */
export type SkyGalaxy = { x: number; y: number; z: number; size: number; flat: number; lean: number; tone: number; ink: number; dot: number };

/** A camera's frame: right, up and forward (unit vectors in the galaxy's world) and its focal length in cells. */
export type SkyCamera = {
  readonly rx: number; readonly ry: number; readonly rz: number;
  readonly ux: number; readonly uy: number; readonly uz: number;
  readonly fx: number; readonly fy: number; readonly fz: number;
  readonly focal: number;
};

/** The web at the dive: the screen in cells, where the camera is over the map, and its height (`lift.ts` heightOf). */
export type SkyWeb = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number };

/** The shortest way round a thing that goes round. */
const nearest = (v: number, span: number): number => v - span * Math.round(v / span);

/**
 * The sky of galaxy `dot`, entered from the web as `web` stood, its far end seen by `camera`. `inkOf(i)`: the web's ink for dot
 * `i`; `halfOf(i, zoom)`: how many cells from its middle the web draws dot `i` at that zoom. Holes of the web are not in it.
 */
export function skyOf(cycle: Cycle, rails: RailState, dot: number, web: SkyWeb, camera: SkyCamera, inkOf: (i: number) => number, halfOf: (i: number, zoom: number) => number): SkyGalaxy[] {
  const { lift } = liftsOf(cycle);
  const { matterX, matterY, matterIn } = rails;
  const count = Math.min(lift.length, matterX.length);
  if (dot < 0 || dot >= count) return [];
  const base = baseOf(web.w, web.h);
  const open = openAt(web.height);
  const scale = base / camera.focal;
  // Where a dot is in the web camera's frame (across, down the screen, ahead), in units where the galaxy's camera draws it alike.
  const at = (i: number): [number, number, number] => [
    nearest(matterX[i] - web.x, W) * scale,
    nearest(matterY[i] - web.y, H) * scale,
    web.height - open * lift[i],
  ];
  // The web camera turned to look straight at the galaxy entered: its forward is the galaxy, its right kept level.
  const [gx, gy, gz] = at(dot);
  const gl = Math.hypot(gx, gy, gz) || 1;
  const f = [gx / gl, gy / gl, gz / gl];
  // right = down-the-screen axis (0, 1, 0) x forward, made unit; up-the-screen = forward x right.
  let r = [f[2], 0, -f[0]];
  const rl = Math.hypot(r[0], r[2]) || 1;
  r = [r[0] / rl, 0, r[2] / rl];
  const d = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  // The nearest `most`, by how far each is from the galaxy entered in that frame.
  const near: { i: number; gap: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i === dot || matterIn[i] === 1) continue;
    const [x, y, z] = at(i);
    near.push({ i, gap: (x - gx) ** 2 + (y - gy) ** 2 + (z - gz) ** 2 });
  }
  near.sort((a, b) => a.gap - b.gap);
  const out: SkyGalaxy[] = [];
  for (const { i } of near.slice(0, WEBSKY.most)) {
    const [x, y, z] = at(i);
    // In the turned frame: across, down, ahead.
    const across = x * r[0] + y * r[1] + z * r[2];
    const down = x * d[0] + y * d[1] + z * d[2];
    const ahead = x * f[0] + y * f[1] + z * f[2];
    const length = Math.hypot(across, down, ahead) || 1;
    // Into the galaxy's world through its far end's camera (its up is the screen's up: minus down).
    const wx = (across * camera.rx - down * camera.ux + ahead * camera.fx) / length;
    const wy = (across * camera.ry - down * camera.uy + ahead * camera.fy) / length;
    const wz = (across * camera.rz - down * camera.uz + ahead * camera.fz) / length;
    // Its size as the web drew it from there: `half` cells at its own zoom, at its depth along the view.
    const zoom = z > 0 ? 1 / z : 0;
    const half = Math.max(WEBSKY.least, zoom > 0 ? halfOf(i, zoom) : WEBSKY.least);
    const depth = Math.abs(ahead) / length;
    out.push({
      x: wx, y: wy, z: wz,
      size: (half * Math.max(depth, 0.05)) / camera.focal,
      flat: 0.3 + (hash(i, 91, 5) / 4294967296) * 0.5,
      lean: (hash(i, 91, 6) / 4294967296) * Math.PI,
      tone: hash(i, 91, 7) / 4294967296,
      ink: inkOf(i),
      dot: i,
    });
  }
  return out;
}
