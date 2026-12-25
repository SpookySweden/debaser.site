import { mix, pixel } from '../engine';
import { LIFT, baseOf, liftsOf, openAt } from './lift';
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
  /** Ovals longer than `big` cells (half length): at most `bigMost`, the biggest; the rest are drawn `big` long. */
  big: 3,
  bigMost: 24,
};

/** A galaxy of the sky: its direction (a unit vector in the galaxy's world), how big (a sine of its half length), how flat, its
 * lean on the screen, its ink, and which dot of the web it is. The shape of STARFIELDPLUS's far galaxies (`galaxy.ts` Far). */
export type SkyGalaxy = { x: number; y: number; z: number; size: number; flat: number; lean: number; tone: number; ink: number; dot: number; /** Where it stands, in the galaxy's own numbers, and how far that was from where one came in (`starfieldplus/galaxy.ts` `seenFrom`: from outside it is seen there). */ at?: { readonly x: number; readonly y: number; readonly z: number; readonly off: number } };

/** A camera's frame: right, up and forward (unit vectors in the galaxy's world) and its focal length in cells. */
export type SkyCamera = {
  readonly rx: number; readonly ry: number; readonly rz: number;
  readonly ux: number; readonly uy: number; readonly uz: number;
  readonly fx: number; readonly fy: number; readonly fz: number;
  readonly focal: number;
};

/** The web at the dive: the screen in cells, where the camera is over the map, and its height (`lift.ts` heightOf). */
/** `k`: GL6b's spread, the web's places drawn that much further apart (`spreadAt`); 1 when left out. */
export type SkyWeb = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number; readonly k?: number };

/** The shortest way round a thing that goes round. */
const nearest = (v: number, span: number): number => v - span * Math.round(v / span);

/**
 * The sky of galaxy `dot`, entered from the web as `web` stood, its far end seen by `camera`. `inkOf(i)`: the web's ink for dot
 * `i`; `ovalOf(i, zoom)`: dot `i`'s oval as the web draws it at that zoom (long half in cells, short against long, tilt).
 * Holes of the web are not in it. `stands`: where `camera` stands in the galaxy's own numbers: then each is told its place in them as well.
 */
export function skyOf(cycle: Cycle, rails: RailState, dot: number, web: SkyWeb, camera: SkyCamera, inkOf: (i: number) => number, ovalOf: (i: number, zoom: number) => { half: number; flat: number; lean: number }, lift: Float32Array = liftsOf(cycle).lift, stands: { readonly x: number; readonly y: number; readonly z: number } | null = null): SkyGalaxy[] {
  const { matterX, matterY, matterIn } = rails;
  const count = Math.min(lift.length, matterX.length);
  if (dot < 0 || dot >= count) return [];
  const base = baseOf(web.w, web.h);
  const open = openAt(web.height);
  const scale = (base * (web.k ?? 1)) / camera.focal;
  // Where a dot is in the web camera's frame (across, down the screen, ahead), in units where the galaxy's camera draws it alike.
  const at = (i: number): [number, number, number] => [
    nearest(matterX[i] - web.x, W) * scale,
    nearest(matterY[i] - web.y, H) * scale,
    web.height - open * lift[i],
  ];
  // The web camera turned to look straight at the galaxy entered: its forward is the galaxy, its right kept level.
  const [gx, gy, gz] = at(dot);
  const gl = Math.hypot(gx, gy, gz) || 1;
  // A neighbour's own place, seen from outside: on its line from here, as far ahead as the galaxy itself. (By the web's own depth they stand 1.6 to 5.6 times as far off: so they hardly shrank beside a galaxy that did. The map is flat to the
  // eye, and in its plane they are the ones it shows as it takes over, each where and as large as it is there.)
  const [measure, before] = stands === null ? [0, 0] : [Math.hypot(stands.x, stands.y, stands.z) / gl, -(stands.x * camera.fx + stands.y * camera.fy + stands.z * camera.fz)];
  const placed = (x: number, y: number, z: number, length: number): object => {
    if (stands === null) return {};
    const along = x * camera.fx + y * camera.fy + z * camera.fz;
    const off = along > 0.2 && before > 0 ? before / along : length * measure;
    return { at: { x: stands.x + x * off, y: stands.y + y * off, z: stands.z + z * off, off } };
  };
  const f = [gx / gl, gy / gl, gz / gl];
  // right = down-the-screen axis (0, 1, 0) x forward, made unit; up-the-screen = forward x right.
  let r = [f[2], 0, -f[0]];
  const rl = Math.hypot(r[0], r[2]) || 1;
  r = [r[0] / rl, 0, r[2] / rl];
  const d = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  // The nearest `most`, by how far each is from the galaxy entered in that frame.
  // (NO HITCH: how far the last of them is is found first, among bare numbers, and only those as near as that are put in order: 16,000 were.)
  const gaps = new Float64Array(count).fill(Infinity);
  let there = 0;
  for (let i = 0; i < count; i += 1) {
    if (i === dot || matterIn[i] === 1) continue;
    const x = nearest(matterX[i] - web.x, W) * scale;
    const y = nearest(matterY[i] - web.y, H) * scale;
    const z = web.height - open * lift[i];
    gaps[i] = (x - gx) ** 2 + (y - gy) ** 2 + (z - gz) ** 2;
    there += 1;
  }
  const last = there === 0 ? -1 : gaps.slice().sort()[Math.min(there, WEBSKY.most) - 1];
  const near: { i: number; gap: number }[] = [];
  for (let i = 0; i < count; i += 1) if (gaps[i] <= last && i !== dot && matterIn[i] !== 1) near.push({ i, gap: gaps[i] });
  near.sort((a, b) => a.gap - b.gap);
  const out: SkyGalaxy[] = [];
  const halves: number[] = [];
  const black = pixel(0, 0, 0);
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
    // Its size, flatness and tilt as the web drew it from there: `half` cells at its own zoom, at its depth along the view.
    // (No bigger than the web ever draws one, as it goes by at `LIFT.gone`: one level with the web's camera at the dive was 1 / z
    // = 100,000 and its core filled the screen; Luke, 2026-12-12: "the void goes light".)
    const zoom = z > 0 ? Math.min(1 / z, LIFT.gone) : 0;
    const oval = zoom > 0 ? ovalOf(i, zoom) : { half: WEBSKY.least, flat: 1, lean: 0 };
    const half = Math.max(WEBSKY.least, oval.half);
    const depth = Math.max(Math.abs(ahead) / length, 0.05);
    halves.push(half);
    out.push({
      x: wx, y: wy, z: wz,
      size: (half * depth) / camera.focal,
      flat: oval.flat,
      lean: oval.lean,
      tone: hash(i, 91, 7) / 4294967296,
      ink: mix(black, inkOf(i), WEBSKY.light),
      dot: i,
      ...placed(wx, wy, wz, length),
    });
  }
  // The budget: the biggest `bigMost` keep their size; any other over `big` cells is drawn `big` long.
  const order = out.map((_, k) => k).sort((a, b) => halves[b] - halves[a]);
  for (let n = WEBSKY.bigMost; n < order.length; n += 1) {
    const k = order[n];
    if (halves[k] > WEBSKY.big) out[k].size *= WEBSKY.big / halves[k];
  }
  return out;
}

/** A sky in each of the FOUR WAYS OF SEEING it has been looked at in: the same galaxies in the same places, each in that layer's ink. */
const SEEN_IN = new WeakMap<SkyGalaxy[], Map<string, SkyGalaxy[]>>();
/** `sky` in `layer`: itself where it was made in it, else made once (`inks`: the web's inks for that layer) and kept, so coming back is the same sky. */
export function skyIn(sky: SkyGalaxy[], layer: string, inks?: () => (dot: number) => number): SkyGalaxy[] {
  let all = SEEN_IN.get(sky);
  if (all === undefined) SEEN_IN.set(sky, (all = new Map(inks === undefined ? [[layer, sky]] : [])));
  let seen = all.get(layer);
  if (seen === undefined) {
    if (inks === undefined) return sky;
    const inkOf = inks();
    const black = pixel(0, 0, 0);
    all.set(layer, (seen = sky.map((g) => ({ ...g, ink: mix(black, inkOf(g.dot), WEBSKY.light) }))));
    SEEN_IN.set(seen, all);
  }
  return seen;
}
