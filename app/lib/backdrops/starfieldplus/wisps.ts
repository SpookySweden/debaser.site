/**
 * LIVING SKY part 4, NEAR WISPS (`LIVING-SKY.md`): the layer of gas you fly through. Small ragged veils of dotted colour, a few dozen
 * in a rich place, slide past on every side as you fly (the nearest fastest); the ones in your path thin and part before you, are
 * pushed aside by your passing and drift back; in a gap there are none; coming into an arm they begin one at a time, before the
 * great cloud itself is reached. With the great clouds beyond sliding slowly and the stains on the far arms hardly moving, that
 * is three depths of gas.
 *
 * This file is the PLACES AND THEIR LIFE: where the 96 places are, which hold a wisp now, how bright, how they drift and are
 * stirred. It draws nothing and knows no engine (pure state and arithmetic, no clock, no Math.random): what a wisp looks like when
 * drawn (three small lobes, `lobesOf`) is laid by `nebulae.ts`'s own chord and noise (its owner's file, wired in part 2), and one
 * call each frame (`stepWisps`) comes from the sim (STARFIELD's `sim.ts`: not mine, not touched here).
 *
 * The places are seeded in a box 1,400 across (and 700 up: the gas is a thin sheet) that wraps round the camera, as DUST's specks
 * do (`sim.ts` `wrap`). A place holds a wisp when the gas there (the caller's `gasAt`: the field's `gas`, plus 0.5 inside a great
 * cloud) is over the place's own rank: so a gap holds a few at most, an arm a good many, the inside of a cloud most of them.
 */
import { seeded, type Camera } from './universe';

/** Every number a wisp is made of, in one place (units: the galaxy's own). */
export const WISPS = {
  /** How many places there are, the box they wrap in (across, and up), and where in the box's half-width the light starts to fall (the wrap is never seen). */
  places: 96,
  /** With the SKY dial at RICH: the first `places` are what they always were, the rest come from a stream of their own. */
  most: 144,
  box: 1400,
  boxUp: 700,
  /** The places lie in the gas sheet: this share of the box's height about its middle (the gas is thin and flat), and the blur of `nearGas`. */
  flat: 0.3,
  blur: 150,
  edgeFrom: 0.75,
  /** A veil is this long (units), of this many small lobes. */
  sizeLeast: 50,
  sizeMost: 180,
  lobes: 3,
  /** The most light a wisp has (0 to 1): they are a hint of gas, not a cloud. */
  light: 0.3,
  /** Its light falls to 0 from this many of its size to this many (it parts before you: you never fly through a wall). */
  nearFrom: 1.5,
  nearTo: 0.5,
  /** The most a wisp drifts, units a second, on a seeded curl of 8 by 4 by 8 lumps over the box. */
  drift: 6,
  /** The camera's path stirs a wisp within `stirReach` away, at `stirPush` of the camera's speed; the push dies in `stirDies` seconds, a soft spring brings it home in `stirHome`. */
  stirReach: 220,
  stirPush: 0.4,
  stirDies: 4,
  stirHome: 12,
  /** A nova's shell crossing a wisp (`StepInput.shells`): its light times up to `shellBoost` (a triangle across the shell's thickness), and it is carried outward at up to `shellPush` units a second (the stir's push: it dies and the spring brings it home). */
  shellBoost: 2.2,
  shellPush: 40,
  /** The margin over its rank over which a place's wisp comes in (light 0 to full), and how fast a wisp's presence may change (a whole 1 in this many seconds). */
  floor: 0.06,
  gain: 3,
  margin: 0.1,
  fadeSeconds: 1.2,
  shedSeconds: 0.6,
  /** Samples worked out a picture at the most (one every `step` cells), and the sample step. */
  mostSamples: 14_000,
  step: 2,
} as const;

/** One place's wisp as the sim and the drawing read it, in the galaxy's units. */
export type Wisp = {
  /** Where it is now (the place, drifted and stirred, wrapped to the box round the camera). */
  x: number;
  y: number;
  z: number;
  /** Its length, and how bright (0 to `WISPS.light`; 0: not there), and its ink (the caller's number for a colour; 0 before it is asked). */
  size: number;
  light: number;
  ink: number;
};

export type Wisps = {
  readonly count: number;
  /** One wisp a place: all the places, lit or not (`light` 0: none there now). */
  readonly list: Wisp[];
  /** How many are lit, and the samples the lit ones cost on the last picture. */
  lit: number;
  samples: number;
  /** How many places hold a wisp now (the gas over their rank), before the picture's room and the fades: what a place's richness is. */
  held: number;
  /** How many shed ones are still fading out (for at most `shedSeconds`): drawn, and over the cap for that moment. */
  fading: number;
  /** Everything below is the state: read it through `list`. */
  readonly rank: Float32Array;
  readonly home: Float32Array;
  readonly drift: Float32Array;
  readonly stir: Float32Array;
  readonly push: Float32Array;
  readonly shape: Float32Array;
  readonly presence: Float32Array;
  readonly lattice: Float32Array;
  last: { x: number; y: number; z: number } | null;
  scale: number;
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (from: number, to: number, v: number): number => {
  const k = clamp01((v - from) / (to - from));
  return k * k * (3 - 2 * k);
};
/** `value` brought into -span/2..span/2 (as DUST's wrap). */
const wrap = (value: number, span: number): number => value - span * Math.round(value / span);

/* ------------------------------------------------------------------ the curl */

const LUMPS = [8, 4, 8] as const;
const CELL = [WISPS.box / LUMPS[0], WISPS.boxUp / LUMPS[1], WISPS.box / LUMPS[2]] as const;

/** A smooth periodic vector potential on the lattice, read at (x, y, z) in units: three numbers into `out`. */
function potential(lattice: Float32Array, x: number, y: number, z: number, out: Float64Array): void {
  const fx = x / CELL[0];
  const fy = y / CELL[1];
  const fz = z / CELL[2];
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const ty = fy - iy;
  const tz = fz - iz;
  const ex = tx * tx * (3 - 2 * tx);
  const ey = ty * ty * (3 - 2 * ty);
  const ez = tz * tz * (3 - 2 * tz);
  out[0] = out[1] = out[2] = 0;
  for (let dz = 0; dz < 2; dz += 1) {
    const kz = (((iz + dz) % LUMPS[2]) + LUMPS[2]) % LUMPS[2];
    const wz = dz === 0 ? 1 - ez : ez;
    for (let dy = 0; dy < 2; dy += 1) {
      const ky = (((iy + dy) % LUMPS[1]) + LUMPS[1]) % LUMPS[1];
      const wy = dy === 0 ? 1 - ey : ey;
      for (let dx = 0; dx < 2; dx += 1) {
        const kx = (((ix + dx) % LUMPS[0]) + LUMPS[0]) % LUMPS[0];
        const w = (dx === 0 ? 1 - ex : ex) * wy * wz;
        const n = ((kz * LUMPS[1] + ky) * LUMPS[0] + kx) * 3;
        out[0] += lattice[n] * w;
        out[1] += lattice[n + 1] * w;
        out[2] += lattice[n + 2] * w;
      }
    }
  }
}

const SCRATCH = [new Float64Array(3), new Float64Array(3)] as const;
const H = 12;
/** The curl of the potential at a point (a divergence-free flow: it has no sinks, so nothing gathers or drains), into `out`. */
export function curlAt(lattice: Float32Array, x: number, y: number, z: number, out: Float64Array): void {
  const [a, b] = SCRATCH;
  potential(lattice, x, y + H, z, a);
  potential(lattice, x, y - H, z, b);
  const dAz_dy = (a[2] - b[2]) / (2 * H);
  const dAx_dy = (a[0] - b[0]) / (2 * H);
  potential(lattice, x, y, z + H, a);
  potential(lattice, x, y, z - H, b);
  const dAy_dz = (a[1] - b[1]) / (2 * H);
  const dAx_dz = (a[0] - b[0]) / (2 * H);
  potential(lattice, x + H, y, z, a);
  potential(lattice, x - H, y, z, b);
  const dAz_dx = (a[2] - b[2]) / (2 * H);
  const dAy_dx = (a[1] - b[1]) / (2 * H);
  out[0] = dAz_dy - dAy_dz;
  out[1] = dAx_dz - dAz_dx;
  out[2] = dAy_dx - dAx_dy;
}

/* ------------------------------------------------------------------ making them */

/** The order the dial takes places in: any first share of it is spread over the ranks and the box. */
const turnOf = (i: number): number => (i * 0.6180339887498949) % 1;

/** Whether the SKY dial, asking for `places` of them, has place `i` of `n` in (48 to 144; 96: the first 96, as ever). */
export const placeIn = (i: number, places: number, n: number): boolean =>
  i < WISPS.places ? turnOf(i) < places / WISPS.places : turnOf(i - WISPS.places) < (places - WISPS.places) / (n - WISPS.places);

/** The places of a galaxy (its seed), none lit yet: 96, or `places` (the SKY dial's most). */
export function makeWisps(seed: number, places: number = WISPS.places): Wisps {
  const random = seeded((seed ^ 0x57150b3d) >>> 0);
  const n = Math.max(WISPS.places, Math.floor(places));
  const lattice = new Float32Array(LUMPS[0] * LUMPS[1] * LUMPS[2] * 3);
  for (let i = 0; i < lattice.length; i += 1) lattice[i] = random() * 2 - 1;
  // The curl's strength: made so that the common speed is `drift` and no wisp is ever faster (clamped at the step).
  const probe = new Float64Array(3);
  const speeds: number[] = [];
  for (let q = 0; q < 600; q += 1) {
    curlAt(lattice, (random() - 0.5) * WISPS.box, (random() - 0.5) * WISPS.boxUp, (random() - 0.5) * WISPS.box, probe);
    speeds.push(Math.hypot(probe[0], probe[1], probe[2]));
  }
  speeds.sort((a, b) => a - b);
  const scale = WISPS.drift / Math.max(1e-6, speeds[Math.floor(speeds.length * 0.9)]);

  const rank = new Float32Array(n);
  const home = new Float32Array(n * 3);
  const shape = new Float32Array(n * (1 + WISPS.lobes * 4));
  const list: Wisp[] = [];
  const per = 1 + WISPS.lobes * 4;
  for (let i = 0; i < n; i += 1) {
    // Ranks are dealt in strata, so no stretch of ranks is missing by luck: an arm's count is a count of the whole. The extra
    // places have strata of their own and are dealt after the 96, so those are the same however many there are.
    rank[i] = i >= WISPS.places ? (i - WISPS.places + random()) / (n - WISPS.places) : (i + random()) / WISPS.places;
    home[i * 3] = (random() - 0.5) * WISPS.box;
    home[i * 3 + 1] = (random() - 0.5) * WISPS.boxUp * WISPS.flat;
    home[i * 3 + 2] = (random() - 0.5) * WISPS.box;
    const size = WISPS.sizeLeast + random() * (WISPS.sizeMost - WISPS.sizeLeast);
    shape[i * per] = size;
    // Three lobes along a seeded axis, a little off it, each about a quarter of the veil's length.
    const up = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - up * up);
    const ax = flat * Math.cos(turn);
    const ay = up * 0.4;
    const az = flat * Math.sin(turn);
    const along = [-0.28, 0, 0.28];
    for (let l = 0; l < WISPS.lobes; l += 1) {
      const m = i * per + 1 + l * 4;
      shape[m] = (ax * along[l] + (random() - 0.5) * 0.1) * size;
      shape[m + 1] = (ay * along[l] + (random() - 0.5) * 0.08) * size;
      shape[m + 2] = (az * along[l] + (random() - 0.5) * 0.1) * size;
      shape[m + 3] = (0.2 + random() * 0.06) * size;
    }
    list.push({ x: 0, y: 0, z: 0, size, light: 0, ink: 0 });
  }
  return {
    count: n,
    list,
    lit: 0,
    samples: 0,
    held: 0,
    fading: 0,
    rank,
    home,
    drift: new Float32Array(n * 3),
    stir: new Float32Array(n * 3),
    push: new Float32Array(n * 3),
    shape,
    presence: new Float32Array(n),
    lattice,
    last: null,
    scale,
  };
}

/** A wisp's lobes (x, y, z, radius a lobe) in the galaxy's units from its middle, into `out`; returns how many. */
export function lobesOf(w: Wisps, i: number, out: Float32Array): number {
  const per = 1 + WISPS.lobes * 4;
  for (let k = 0; k < WISPS.lobes * 4; k += 1) out[k] = w.shape[i * per + 1 + k];
  return WISPS.lobes;
}

/* ------------------------------------------------------------------ each frame */

/** How many samples (one every `WISPS.step` cells) a wisp costs on the screen: its disc in cells, kept to the screen, over the step squared. */
export function samplesOf(w: Wisps, i: number, camera: Camera, width: number, height: number): number {
  const wisp = w.list[i];
  const dx = wisp.x - camera.x;
  const dy = wisp.y - camera.y;
  const dz = wisp.z - camera.z;
  const reach = wisp.size * 0.6;
  const ahead = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  if (ahead < -reach) return 0;
  const away = Math.hypot(dx, dy, dz);
  // The veil is a strip about its length by half its length: its box on the screen, not a disc round it.
  const across = (wisp.size * camera.focal) / Math.max(away, reach * 0.6);
  return Math.min(width * height, 0.5 * across * across) / (WISPS.step * WISPS.step);
}

/** How much of a wisp's light its place leaves it: the box's wrap (never seen) and the camera's nearness (it parts before you). 0 to 1. */
export function fadeOf(wisp: Wisp, camera: Camera): number {
  const ex = Math.abs(wisp.x - camera.x) / (WISPS.box / 2);
  const ey = Math.abs(wisp.y - camera.y) / (WISPS.boxUp / 2);
  const ez = Math.abs(wisp.z - camera.z) / (WISPS.box / 2);
  const edge = 1 - smooth(WISPS.edgeFrom, 1, Math.max(ex, ey, ez));
  const d = Math.hypot(wisp.x - camera.x, wisp.y - camera.y, wisp.z - camera.z);
  return edge * smooth(WISPS.nearTo * wisp.size, WISPS.nearFrom * wisp.size, d);
}

export type StepInput = {
  /** Where the camera is and which way it looks (`focal` and the basis are for the cost). */
  camera: Camera;
  /** Seconds since the last step (the first call snaps everything). */
  dt: number;
  /** The seconds the drift goes by, if not `dt`: under 0 they drift back (what your flight stirs, and their light, still go by `dt`). */
  drift?: number;
  /** The screen, in cells (the cost is counted against it). */
  width: number;
  height: number;
  /** Motion off: they stand still and are not pushed. */
  motion: boolean;
  /** The gas at a point: the field's `gas`, plus 0.5 inside a great cloud (the caller's own; nothing else is read). `enough`: any answer from there up is as good as another. */
  gasAt: (x: number, y: number, z: number, enough?: number) => number;
  /** What colour a wisp at a point is (the nearest great cloud's edge ink, or a sun's, or the galaxy's cast): the caller's number. Optional. */
  inkAt?: (x: number, y: number, z: number) => number;
  /** The most wisps lit (a heart's neighbourhood: 24; the governor's shedding); omit for all. */
  most?: number;
  /** How many places the SKY dial asks for (48 to `WISPS.most`); omit for 96. */
  places?: number;
  /** The governor's share of the picture's time the wisps may use, 0 to 1 (0: shed entirely; the first thing it sheds). Omit for 1. */
  share?: number;
  /** False: the camera's path does not stir them (they still drift). For the check's control; omit for true. */
  stir?: boolean;
  /** The novas' shells now (LIVING SKY part 6, `gaslight.ts`'s `shellsOf`): one crossing a wisp brightens it and carries it outward. Omit for none. */
  shells?: readonly WispShell[];
};

/** A nova's shell as the wisps read it: its star, how far it has gone and how thick it is (the same shape as `gaslight.ts`'s `Shell`). */
export type WispShell = { x: number; y: number; z: number; radius: number; thick: number };

/** How much of a shell is at (`x`, `y`, `z`), 0 to 1 (a triangle across its thickness; several: the most), and which way it goes there (into `out`). */
function shellAt(shells: readonly WispShell[] | undefined, x: number, y: number, z: number, out: Float64Array): number {
  let most = 0;
  if (shells === undefined) return 0;
  for (const s of shells) {
    const d = Math.hypot(x - s.x, y - s.y, z - s.z);
    const on = 1 - Math.abs(d - s.radius) / (s.thick / 2);
    if (on <= most) continue;
    most = on;
    if (d > 1e-3) [out[0], out[1], out[2]] = [(x - s.x) / d, (y - s.y) / d, (z - s.z) / d];
    else [out[0], out[1], out[2]] = [0, 1, 0];
  }
  return most;
}
const OUTWARD = new Float64Array(3);

/**
 * The gas a PLACE sees: the caller's gas at the place and at four points `WISPS.blur` round it (the most of the five). An arm is
 * about a hundred units wide and the box 1,400, so a wisp is a hint that gas is near, not a copy of the map point it floats at:
 * without this an arm would hold two or three wisps. A gap has none near, so it still holds none.
 */
export function nearGas(gasAt: (x: number, y: number, z: number) => number): (x: number, y: number, z: number, enough?: number) => number {
  const b = WISPS.blur;
  return (x, y, z, enough = Infinity) => {
    // (Once there is enough at one of the five the others are not asked.)
    let most = gasAt(x, y, z);
    if (most < enough) most = Math.max(most, gasAt(x + b, y, z));
    if (most < enough) most = Math.max(most, gasAt(x - b, y, z));
    if (most < enough) most = Math.max(most, gasAt(x, y, z + b));
    if (most < enough) most = Math.max(most, gasAt(x, y, z - b));
    return most;
  };
}

const AWAY = new Float64Array(3);
const ORDER: number[] = [];
const WANT = new Float32Array(WISPS.most);
const COST = new Float32Array(WISPS.most);

/** Moves every wisp one step and works out its light. Returns the wisps (the same object). */
export function stepWisps(w: Wisps, input: StepInput): Wisps {
  const { camera, dt, width, height, motion, gasAt, inkAt } = input;
  const n = w.count;
  const per = 1 + WISPS.lobes * 4;
  const first = w.last === null;
  const step = first || !(dt > 0) ? 0 : Math.min(dt, 0.5);
  const moving = motion && step > 0;
  const drift = input.drift === undefined ? step : Math.max(-0.5, Math.min(0.5, input.drift));
  // The camera's path this step: the segment from where it was to where it is, and how fast it went.
  const px = w.last === null ? camera.x : w.last.x;
  const py = w.last === null ? camera.y : w.last.y;
  const pz = w.last === null ? camera.z : w.last.z;
  const sx = camera.x - px;
  const sy = camera.y - py;
  const sz = camera.z - pz;
  const length2 = sx * sx + sy * sy + sz * sz;
  const speed = moving ? Math.sqrt(length2) / step : 0;
  const die = moving ? Math.exp(-(3 * step) / WISPS.stirDies) : 1;
  const home = moving ? Math.exp(-(2.3 * step) / WISPS.stirHome) : 1;

  const places = input.places ?? WISPS.places;
  for (let i = 0; i < n; i += 1) {
    const wisp = w.list[i];
    // (An extra place the dial does not ask for, and gone out: nothing to move.)
    if (i >= WISPS.places && w.presence[i] === 0 && !placeIn(i, places, n)) continue;
    // The place now: home, drifted, stirred, wrapped to the box round the camera.
    if (moving) {
      // Drift on the curl, where the wisp is (the box is the curl's own period).
      curlAt(w.lattice, w.home[i * 3] + w.drift[i * 3] + w.stir[i * 3], w.home[i * 3 + 1] + w.drift[i * 3 + 1] + w.stir[i * 3 + 1], w.home[i * 3 + 2] + w.drift[i * 3 + 2] + w.stir[i * 3 + 2], AWAY);
      const f = w.scale;
      let vx = AWAY[0] * f;
      let vy = AWAY[1] * f;
      let vz = AWAY[2] * f;
      const v = Math.hypot(vx, vy, vz);
      if (v > WISPS.drift) {
        vx *= WISPS.drift / v;
        vy *= WISPS.drift / v;
        vz *= WISPS.drift / v;
      }
      w.drift[i * 3] += vx * drift;
      w.drift[i * 3 + 1] += vy * drift;
      w.drift[i * 3 + 2] += vz * drift;
      // The stir: away from the nearest point of the camera's path, falling with distance.
      const qx = camera.x + wrap(w.home[i * 3] + w.drift[i * 3] + w.stir[i * 3] - camera.x, WISPS.box);
      const qy = camera.y + wrap(w.home[i * 3 + 1] + w.drift[i * 3 + 1] + w.stir[i * 3 + 1] - camera.y, WISPS.boxUp);
      const qz = camera.z + wrap(w.home[i * 3 + 2] + w.drift[i * 3 + 2] + w.stir[i * 3 + 2] - camera.z, WISPS.box);
      const t = length2 > 1e-9 ? clamp01(((qx - px) * sx + (qy - py) * sy + (qz - pz) * sz) / length2) : 1;
      const ax = qx - (px + sx * t);
      const ay = qy - (py + sy * t);
      const az = qz - (pz + sz * t);
      const d = Math.hypot(ax, ay, az);
      if (d < WISPS.stirReach && speed > 0 && input.stir !== false) {
        const fall = 1 - d / WISPS.stirReach;
        const target = WISPS.stirPush * speed * fall * fall;
        // Straight away from the path; right on it, a seeded way round.
        let ux = ax;
        let uy = ay;
        let uz = az;
        if (d < 1e-3) {
          const turn = w.rank[i] * 6.2831853 * 97;
          ux = Math.cos(turn);
          uy = 0;
          uz = Math.sin(turn);
        } else {
          ux /= d;
          uy /= d;
          uz /= d;
        }
        const have = Math.hypot(w.push[i * 3], w.push[i * 3 + 1], w.push[i * 3 + 2]);
        if (target > have) {
          w.push[i * 3] = ux * target;
          w.push[i * 3 + 1] = uy * target;
          w.push[i * 3 + 2] = uz * target;
        }
      }
      // A shell crossing it carries it outward (no less than it is pushed already).
      const carried = WISPS.shellPush * shellAt(input.shells, qx, qy, qz, OUTWARD);
      if (carried > Math.hypot(w.push[i * 3], w.push[i * 3 + 1], w.push[i * 3 + 2])) for (let k = 0; k < 3; k += 1) w.push[i * 3 + k] = OUTWARD[k] * carried;
      for (let k = 0; k < 3; k += 1) {
        w.stir[i * 3 + k] += w.push[i * 3 + k] * step;
        w.push[i * 3 + k] *= die;
        w.stir[i * 3 + k] *= home;
      }
    }
    wisp.x = camera.x + wrap(w.home[i * 3] + w.drift[i * 3] + w.stir[i * 3] - camera.x, WISPS.box);
    wisp.y = camera.y + wrap(w.home[i * 3 + 1] + w.drift[i * 3 + 1] + w.stir[i * 3 + 1] - camera.y, WISPS.boxUp);
    wisp.z = camera.z + wrap(w.home[i * 3 + 2] + w.drift[i * 3 + 2] + w.stir[i * 3 + 2] - camera.z, WISPS.box);
    wisp.size = w.shape[i * per];
  }

  // Which places hold a wisp: the gas there over the place's rank; it comes in over a margin and no faster than `fadeSeconds`.
  const share = input.share === undefined ? 1 : clamp01(input.share);
  const room = Math.min(n, input.most === undefined ? n : Math.max(0, Math.floor(input.most)), share < 1 ? Math.floor(Math.min(n, places) * share) : n);
  for (let i = 0; i < n; i += 1) {
    const wisp = w.list[i];
    // A place the SKY dial does not ask for wants nothing (it fades out as any wisp does).
    if (!placeIn(i, places, n)) {
      WANT[i] = 0;
      continue;
    }
    // (From this much gas up it is wanted as much as it ever is.)
    const enough = WISPS.floor + Math.min(1, w.rank[i] + WISPS.margin) / WISPS.gain + 1e-9;
    WANT[i] = smooth(0, WISPS.margin, clamp01((gasAt(wisp.x, wisp.y, wisp.z, enough) - WISPS.floor) * WISPS.gain) - w.rank[i]);
  }
  w.held = 0;
  for (let i = 0; i < n; i += 1) if (WANT[i] > 0.5) w.held += 1;
  // The most, by how much of the screen each takes (the biggest kept; the smallest on screen go first). One shed is not a pop:
  // its presence goes down at the same pace as one coming in goes up.
  ORDER.length = 0;
  for (let i = 0; i < n; i += 1) ORDER.push(i);
  // A wisp whose place leaves it no light (the wrap, or right at the camera) is not drawn and costs nothing.
  const cost = (i: number): number => ((WANT[i] > 0.003 || w.presence[i] > 0.003) && fadeOf(w.list[i], camera) > 0.02 ? samplesOf(w, i, camera, width, height) : 0);
  for (let i = 0; i < n; i += 1) COST[i] = cost(i);
  // The 96 take the room and the samples first, so turning the dial past 50 only ever adds to what was there; one the dial no
  // longer asks for comes last (it is fading out, and takes nothing from the others).
  const turn = (i: number): number => (!placeIn(i, places, n) ? 2 : i >= WISPS.places ? 1 : 0);
  ORDER.sort((a, b) => turn(a) - turn(b) || COST[b] - COST[a]);
  let spent = 0;
  let lit = 0;
  let fading = 0;
  const pace = step / WISPS.fadeSeconds;
  const shed = step / WISPS.shedSeconds;
  for (const i of ORDER) {
    const wisp = w.list[i];
    const c = COST[i];
    // Behind you (cost 0) a wisp keeps its place in the count but costs nothing: turning round shows the lane as you left it.
    const allowed = lit < room && spent + c <= WISPS.mostSamples;
    const goal = allowed ? WANT[i] : 0;
    // Up no faster than `fadeSeconds`; down the same, but a wisp the room has no place for goes in `shedSeconds` (it fades, it does not pop).
    const down = allowed || !placeIn(i, places, n) ? pace : shed;
    w.presence[i] = first ? goal : goal > w.presence[i] ? Math.min(goal, w.presence[i] + pace) : Math.max(goal, w.presence[i] - down);
    if (allowed) {
      if (goal > 0.003) lit += 1;
      spent += c;
    }
    // Its light: the presence, and its two geometric fades (these are worked from where it is: no lag, so it never shows a wall).
    wisp.light = WISPS.light * w.presence[i] * fadeOf(wisp, camera) * (1 + (WISPS.shellBoost - 1) * shellAt(input.shells, wisp.x, wisp.y, wisp.z, OUTWARD));
    if (!allowed && wisp.light > 0.0005) fading += 1;
    if (wisp.light > 0.0005 && inkAt !== undefined) wisp.ink = inkAt(wisp.x, wisp.y, wisp.z);
  }
  // What the picture works out: the allowed wisps' samples (the cap is on these); the shed ones still fading out for a moment come on top.
  w.lit = lit;
  w.samples = spent;
  w.fading = fading;
  w.last = { x: camera.x, y: camera.y, z: camera.z };
  return w;
}
