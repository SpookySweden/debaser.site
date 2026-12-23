/**
 * NEBULAE, LOOKED AT (`./volume.ts` made them): what one line of sight goes through in one nebula, from anywhere, outside it or in
 * it: WHAT IS THERE, in slabs from the nearest to the farthest, in the words every layer reads (`../../seeing/matter.ts`). No colour
 * is chosen here and no layer is asked for: `seeing/layers.ts` does the looking (Luke, 2026-12-22: "switchable layers to view
 * everything through").
 *
 * What is told, and why it is there:
 * - `glow`: gas the front has torn apart, joining up again; as the square of how thick it is, so its lumps and threads stand out:
 *   thickest where it streams off the skin, and all through the hollow it has spread into (`volume.ts` `torn`), till a sun's wind has
 *   blown it away; only with a sun near that strips gas, or in a blast's sheet;
 * - `hard`: which gas shows: oxygen near a very hot sun (round a dying one it outshines hydrogen, in a star-birth cloud hardly ever) or at the front of a blast, hydrogen further off, sulphur at the skin;
 * - `dust`: what is still cold, and a little in the torn gas; `lit` and `by`: the starlight that reaches it through the dust before it
 *   (its threads bright on the side that faces the sun), and how hot it looks by then: dust takes the blue out;
 * - `hot`: inside a young blast.
 *
 * NEAR GAS IS THIN (`NEAR`; Luke's rule: what would a person truly see from that spot): a cloud's light and its dust add up along the line of
 * sight, and what lies close before your eye counts for little. So from outside all of it counts, and in it you see its far walls, faintly,
 * through next to nothing. One law of how far off each bit of gas is: no switch as you fly in.
 */
import { kelvinOf } from '../../cyclical/variety';
import { nothing, strips, type Stuff } from '../../seeing/matter';
import { foldsAt, foldsTable } from './folds';
import { coldOf, CUBE, FRONT_BY, GAS_BY, LEAST_GAS, LEAST_TORN, sample, type Volume } from './volume';

/** The most slabs a line is told in. */
export const SLABS = 14;
/** What a line goes through: `n` slabs, the nearest first. */
export type Told = { n: number; slab: Stuff[] };
export const newTold = (): Told => ({ n: 0, slab: Array.from({ length: SLABS }, nothing) });

export const LOOK = {
  /** Steps through a whole block. */
  steps: 96,
  /** How bright torn gas is, the skin being eaten, a blast's sheet, and a dying sun's shell. */
  glow: 4.6,
  skin: 0.3,
  /** ...and what fills the hollows: torn gas that has not blown away yet. It glows as the square of how thick it is, so its folds stand out (`folds`: how much thicker a thread is than what lies between). */
  hollow: 0.2,
  folds: 7,
  /** How far from a hot sun its light is still hard enough to strip oxygen (a square, half blocks), and how hard it is beside it. */
  hard: 0.18,
  oxygen: 0.85,
  /** How much of a cloud's grain is in its great folds. */
  great: 0.6,
  /** ...and how strong the smallest threads are to one right before them; and how far off (half blocks) they are too small to see. */
  close: 0.24,
  far: 0.8,
  /** Dust that is left in torn gas, against cold. */
  haze: 0.014,
  /** How much thicker cold gas is in its threads than between them, in the same way. */
  threads: 4.2,
  sheet: 0.012,
  shell: 3,
  /** How a dying sun's puffs are folded, and a blast's sheet: how far its threads stand off it, and how much brighter they are. */
  puffs: 8,
  torn: 0.3,
  strands: 2.4,
  /** How much a thread of cold gas is brighter on the side that faces its sun than on the other. */
  faces: 18,
  /** Starlight on a place half a block from a sun of full power (`matter.ts`: 1 is an ordinary place in a disc). */
  light: 600,
};
/** Gas this far off (half a cloud's block) counts for half of what it does from afar; nearer, less, as the square of how near. */
export const NEAR = 0.5;
/** How far the front's fine grain (finer than the block is kept) moves it. */
const GRAIN = 0.2;
/** A slab is closed when this much dust is in it (magnitudes), so what is behind it is dimmed by it. */
const CLOSE = 0.6;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/* The folds its gas lies in (`folds.ts`), read twice: threads as long as half the cloud, and those a fourth as long, turned, hanging in them. */
let folded: Uint8Array | null = null;
/** The folds made (once: the helper makes them before they are needed). */
export const grainTable = (): Uint8Array => (folded ??= foldsTable());
/** The gas's own grain at a place, about -0.5 to 0.5; `all`: with its small threads (0 to 1: a cloud so far off that they are smaller than a dot has none); `close`: and with the smallest, a fourth of those again, which only one near by sees (0 to 1). */
function grainAt(x: number, y: number, z: number, all: number, close = 0): number {
  const t = folded ?? grainTable();
  const great = foldsAt(t, x * 0.52 + 0.31, y * 0.52 + 0.77, z * 0.52 + 0.13) - 0.5;
  if (all <= 0) return great * LOOK.great;
  const small = foldsAt(t, (0.36 * x + 0.48 * y - 0.8 * z) * 2.1, (-0.8 * x + 0.6 * y) * 2.1 + 0.4, (0.48 * x + 0.64 * y + 0.6 * z) * 2.1 + 0.2) - 0.5;
  if (close <= 0) return great * LOOK.great + small * (1 - LOOK.great) * all;
  const least = foldsAt(t, (0.6 * x + 0.8 * z) * 7.7 + 0.5, y * 7.7 + 0.1, (0.6 * z - 0.8 * x) * 7.7 + 0.8) - 0.5;
  return great * LOOK.great + small * (1 - LOOK.great) * all + least * LOOK.close * close;
}

/** What of a volume's suns a look asks at every step, worked out once: where each burning one is, and how much gas it strips. */
type Burning = { x: number; y: number; z: number; much: number; hard: number };
let burning: Burning[] = [];
let burnt: { v: Volume | null; on: readonly boolean[] | null } = { v: null, on: null };
function burningOf(v: Volume, on: readonly boolean[]): Burning[] {
  if (burnt.v === v && burnt.on === on) return burning;
  burnt = { v, on };
  burning = [];
  v.lamps.forEach((m, k) => {
    const strip = on[k] ? strips(v.kind === 'planetary' ? 14080 : kelvinOf(m.heat) + 700) : 0;
    if (strip > 0) burning.push({ x: m.x, y: m.y, z: m.z, much: m.power * strip, hard: m.power * strip * strip });
  });
  return burning;
}

/**
 * What the light and the torn gas are at each place of a block, side by side, for a look asks for them together (`AIR` numbers a place, `m` places a side): the starlight that arrives, and
 * that times its suns' heat (`lightVolume`); what strips gas there, how much and how hard; how much torn gas has spread there. Put together once for a cloud, an age and the suns that burn.
 */
export const AIR = 5;
const airs = new WeakMap<Volume, { word: string; air: Float32Array }>();
function airOf(v: Volume, on: readonly boolean[]): Float32Array {
  const word = `${v.age}/${on.join()}`;
  const known = airs.get(v);
  if (known !== undefined && known.word === word) return known.air;
  const { m, lit, torn } = v;
  const air = known?.air ?? new Float32Array(m ** 3 * AIR);
  const suns = burningOf(v, on);
  for (let k = 0, at = 0, from = 0; k < m; k += 1) for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1, at += AIR, from += 1) {
    const x = ((i + 0.5) / m) * 2 - 1;
    const y = ((j + 0.5) / m) * 2 - 1;
    const z = ((k + 0.5) / m) * 2 - 1;
    let near = 0;
    let hard = 0;
    for (const sun of suns) {
      const r2 = (x - sun.x) ** 2 + (y - sun.y) ** 2 + (z - sun.z) ** 2;
      near += sun.much / (r2 + 0.05);
      hard += sun.hard * Math.exp(-r2 / LOOK.hard);
    }
    air[at] = lit[from * 2];
    air[at + 1] = lit[from * 2 + 1];
    air[at + 2] = near;
    air[at + 3] = hard;
    air[at + 4] = torn[from];
  }
  airs.set(v, { word, air });
  return air;
}
/** What `airAt` last read: its `AIR` numbers, in their order. (An array and not names of their own: those would be made anew at every step.) */
const here = new Float64Array(AIR);
function airAt(air: Float32Array, n: number, x: number, y: number, z: number): void {
  const most = n - 1.001;
  let gx = (x + 1) * 0.5 * n - 0.5;
  let gy = (y + 1) * 0.5 * n - 0.5;
  let gz = (z + 1) * 0.5 * n - 0.5;
  gx = gx < 0 ? 0 : gx > most ? most : gx;
  gy = gy < 0 ? 0 : gy > most ? most : gy;
  gz = gz < 0 ? 0 : gz > most ? most : gz;
  const ix = gx | 0;
  const iy = gy | 0;
  const iz = gz | 0;
  const fx = gx - ix;
  const fy = gy - iy;
  const fz = gz - iz;
  const o = ((iz * n + iy) * n + ix) * AIR;
  const q = o + n * AIR;
  const p = o + n * n * AIR;
  const r = p + n * AIR;
  const wa = (1 - fx) * (1 - fy) * (1 - fz);
  const wb = fx * (1 - fy) * (1 - fz);
  const wc = (1 - fx) * fy * (1 - fz);
  const wd = fx * fy * (1 - fz);
  const we = (1 - fx) * (1 - fy) * fz;
  const wf = fx * (1 - fy) * fz;
  const wg = (1 - fx) * fy * fz;
  const wh = fx * fy * fz;
  for (let c = 0; c < AIR; c += 1) here[c] = air[o + c] * wa + air[o + c + AIR] * wb + air[q + c] * wc + air[q + c + AIR] * wd + air[p + c] * we + air[p + c + AIR] * wf + air[r + c] * wg + air[r + c + AIR] * wh;
}
/** Two curves asked for at every step, kept in tables: how fast the stream off the skin thins, and how lumps stand out. */
const THINS = Float32Array.from({ length: 1025 }, (_, n) => Math.exp(-n / 128));
const STANDS = Float32Array.from({ length: 1025 }, (_, n) => ((n / 1024) * 1.5) ** 1.35);

/**
 * Looks from (ox, oy, oz) along the unit way (dx, dy, dz), all in the block's own places; `on`: which of its lamps burn; `aside`:
 * 0 to 1, how far into its first step this line begins (each cell its own, so no steps show); `long`: how
 * many times longer its steps are than they need be (a picture whose dots are wider than a cell).
 */
export function look(v: Volume, on: readonly boolean[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, aside: number, out: Told, long = 1): Told {
  out.n = 0;
  // Where the line goes in and out of the ball the gas is in.
  const b = ox * dx + oy * dy + oz * dz;
  const c = ox * ox + oy * oy + oz * oz - 0.96;
  const root = b * b - c;
  if (root <= 0) return out;
  const half = Math.sqrt(root);
  const from = Math.max(0, -b - half);
  const to = -b + half;
  if (to <= from) return out;
  const { n, cells, m: side, age, dust, kind, bare, cubes } = v;
  const air = airOf(v, on);
  const sun = burningOf(v, on)[0] ?? null;
  // (A cloud made from so few numbers is far off: its small threads would be finer than a dot.)
  const threads = n > 40 ? 1 : 0;
  // (A blast's sheet is thin: it takes shorter steps not to be stepped over.)
  const short = ((kind === 'remnant' ? 1.3 : 2) / LOOK.steps) * long;
  let ds = short;
  // (Little cubes across the block, a step.)
  const wide = n / CUBE / 2;
  const strides = (CUBE * 2) / n / short;
  const blast = kind === 'remnant';
  const ember = kind === 'planetary';
  let before = -1;
  let deep = 0;
  // The slab being filled: sums, made into shares as it is closed.
  let [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
  const close = (): void => {
    if (sDust < 0.004 && sGlow < 0.0008) return;
    const s = out.slab[Math.min(out.n, SLABS - 1)];
    if (out.n < SLABS) out.n += 1;
    else return;
    s.dust = sDust;
    s.glow = sGlow;
    s.hard = sGlow > 0 ? sHard / sGlow : 0;
    s.lit = sDust > 0 ? sLit / sDust : 0;
    s.by = sLit > 0 ? sBy / sLit : 0;
    s.hot = sHot;
    [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
  };
  /** How much the gas at this step counts for, by how far off it is (`NEAR`). */
  let counts = 1;
  const glows = (much: number, hard: number): void => {
    sGlow += much * counts;
    sHard += much * counts * hard;
  };
  for (let s = from + aside * ds; s < to; s += ds) {
    const x = ox + dx * s;
    const y = oy + dy * s;
    const z = oz + dz * s;
    const cx = ((x + 1) * wide) | 0;
    const cy = ((y + 1) * wide) | 0;
    const cz = ((z + 1) * wide) | 0;
    if (cx >= 0 && cy >= 0 && cz >= 0 && cx < cubes && cy < cubes && cz < cubes) {
      // (Nothing here: on, in whole steps, to where there might be something.)
      const off = bare[(cz * cubes + cy) * cubes + cx];
      if (off > 0) {
        before = -1;
        ds = short;
        if (off > 1) s += ds * Math.floor((off - 1) * strides);
        continue;
      }
    }
    const g = gasHere(cells, n, x, y, z);
    airAt(air, side, x, y, z);
    const spread = blast || ember ? 0 : here[4];
    if (g < LEAST_GAS && spread < LEAST_TORN) {
      before = -1;
      continue;
    }
    counts = (s * s) / (s * s + NEAR * NEAR);
    let f = there[0];
    const fine = grainAt(x, y, z, blast ? threads * 0.25 : threads);
    if (blast) {
      f += LOOK.torn * fine;
      if (before >= 0) {
        // The sheet is thin: what it adds goes by how slowly the line crosses it.
        const at = (f + before) / 2 - age;
        const wide = 0.017;
        const thin = Math.min(3.4, wide / (Math.abs(f - before) + 0.004)) ** 2.3 * LOOK.sheet * smooth(0.05, 0.8, g) * Math.exp(LOOK.strands * fine);
        glows(thin * Math.exp(-((at / wide) ** 2)), 1);
        glows(thin * (1.2 * Math.exp(-(((at + 0.045) / (wide * 1.4)) ** 2)) + (at < -0.05 ? 0.22 * Math.exp((at + 0.05) * 14) : 0)), 0.38);
        if (at < -0.03) sHot = Math.max(sHot, 8 * Math.exp(-age * 6));
      }
      before = f;
      continue;
    }
    f += GRAIN * fine;
    const cold = coldOf(f, age);
    // (The smallest threads only on a wall right before you: what glows is seen through and through, and of so many so small nothing would be left but grain.)
    const beside = cold > 0.2 && s < LOOK.far && !ember ? threads * (1 - s / LOOK.far) : 0;
    const walled = beside > 0 ? grainAt(x, y, z, threads, beside) : fine;
    const thick = g * Math.exp(LOOK.threads * walled);
    if (ds > short * 0.35 && thick * cold * ds * counts * dust > 0.35 && !ember) {
      // (Into a wall it goes by short steps, from the last place that was clear: all that is seen of it is its skin, and one long step would come down in it now here, now there: grain.)
      s -= ds;
      ds = short * 0.3;
      continue;
    }
    let haze = 0;
    if (cold < 1) {
      const near = here[2];
      const hard = here[3];
      if (near > 0 && ember) {
        // (Its fast thin wind has swept the middle clear: what glows is the shell between, oxygen inside, sulphur at the rim.)
        const way = f / age;
        glows(LOOK.shell * (0.22 + 0.78 * smooth(0.3, 0.62, way)) * (1 - cold) * Math.min(1, near * 4) * Math.min(2.2, 0.25 + near * 0.16) * Math.sqrt(g) * Math.exp(LOOK.puffs * fine) * ds, 1 - 0.62 * smooth(0.58, 0.88, way) - 0.3 * smooth(0.9, 1, way));
      } else if (near > 0) {
        const stream = f >= age ? 1 : THINS[Math.min(1024, ((age - f) * (128 / 0.06)) | 0)];
        const lumps = STANDS[Math.min(1024, (thick * (1024 / 1.5)) | 0)];
        const share = (1 - cold) * Math.min(1.5, near * 0.33) * ds;
        // (Eaten a moment ago it still stands off the skin, thick; then it spreads and fills the hollow, till it is blown away.)
        const hollow = spread * Math.exp(LOOK.folds * fine);
        const [skins, fills] = [LOOK.glow * stream * lumps * share, LOOK.hollow * hollow * hollow * share];
        glows(skins, 0.32 + 0.1 * Math.min(1, hard * 1.2));
        glows(fills, 0.08 + LOOK.oxygen * Math.min(1, hard));
        haze = LOOK.haze * hollow * (1 - cold);
      }
    }
    // The skin being eaten: the line goes through it at one place between two steps, worked out.
    if (before >= 0 && before > age !== f > age) {
      const back = ds * (1 - (age - before) / (f - before));
      const skin = LOOK.skin * (ember ? 0.3 : 1) * skinAt(v, on, x - dx * back, y - dy * back, z - dz * back, g, dx, dy, dz);
      // (Seen from the open side the skin is before the dust, from behind after it.)
      if (f > age) {
        glows(skin, 0.16);
        close();
      } else {
        close();
        glows(skin, 0.16);
      }
    }
    before = f;
    const stops = ((thick * cold + haze) * (ember ? 0.05 : dust) * ds * counts) / 0.921;
    // How far the next step goes. (Long since eaten, the gas changes only as slowly as its folds do: the farther. Close by, where a dot is small: less far.)
    const stepped = ds;
    ds = cold === 0 && age - f > 0.25 ? short * 1.6 : short;
    if (s < 0.4) ds *= 0.4 + 1.5 * s;
    if (stops > 0) {
      let all = here[0];
      if (sun !== null && cold > 0.3 && all > 0.02) {
        // (The side of a thread that faces the sun has the light, and its back is in its own shade: less gas a little way toward the sun is more light here.)
        const [tx, ty, tz] = [sun.x - x, sun.y - y, sun.z - z];
        const by = (0.025 - 0.014 * beside) / Math.sqrt(tx * tx + ty * ty + tz * tz + 1e-6);
        const less = walled - grainAt(x + tx * by, y + ty * by, z + tz * by, threads, beside);
        all *= Math.max(0.12, Math.min(3, 1 + LOOK.faces * less));
      }
      sDust += stops;
      sLit += stops * all * LOOK.light;
      // (Not `all` times how hot: what gets to a thread's shaded side was thrown there by other dust, and blue light is thrown the most. So the side in the sun is warm and the shade is blue, as on the ground.)
      sBy += stops * here[1] * LOOK.light;
      deep += stops;
      if (sDust > CLOSE) close();
      if (deep > 5) break;
      ds = Math.max(short * 0.3, Math.min(ds, (0.35 * stepped) / stops));
    }
  }
  close();
  return out;
}

/** How bright the skin is at a place on it: by the light that gets there straight, how its bumps face the sun it comes from, and how much of it is on the line. */
function skinAt(v: Volume, on: readonly boolean[], x: number, y: number, z: number, g: number, dx: number, dy: number, dz: number): number {
  const { n, cells, straight } = v;
  const grain = (px: number, py: number, pz: number): number => (gasHere(cells, n, px, py, pz), there[0]) + GRAIN * grainAt(px, py, pz, 1);
  // Which way it faces, by its own bumps: toward where the front came from.
  const by = 0.007;
  const here = grain(x, y, z);
  let [ax, ay, az] = [here - grain(x + by, y, z), here - grain(x, y + by, z), here - grain(x, y, z + by)];
  const long = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
  [ax, ay, az] = [ax / long, ay / long, az / long];
  let sum = 0;
  for (const m of burningOf(v, on)) {
    const [tx, ty, tz] = [m.x - x, m.y - y, m.z - z];
    const r2 = tx * tx + ty * ty + tz * tz;
    const faces = Math.max(0, (ax * tx + ay * ty + az * tz) / Math.sqrt(r2 + 1e-9));
    sum += (0.03 + 1.2 * faces * faces) * Math.min(1.7, (0.3 * m.much) / (r2 + 0.05));
  }
  // (It is thin and clear: seen edge on there is more of it on the line, so ridges burn and broad faces are dim.)
  const edge = Math.min(4, 0.4 / (Math.abs(ax * dx + ay * dy + az * dz) + 0.06));
  return sum * edge * smooth(0.45, 0.95, sample(straight, n, x, y, z) / 255) * smooth(0, 0.35, g);
}

/** The gas at a place, and (`there`) when the front reaches it: the two lie side by side, so they are read as one. */
const there = new Float64Array(1);
function gasHere(cells: Uint16Array, n: number, x: number, y: number, z: number): number {
  const gx = (x + 1) * 0.5 * n - 0.5;
  const gy = (y + 1) * 0.5 * n - 0.5;
  const gz = (z + 1) * 0.5 * n - 0.5;
  if (gx < 0 || gy < 0 || gz < 0 || gx >= n - 1 || gy >= n - 1 || gz >= n - 1) {
    there[0] = 0;
    return 0;
  }
  const ix = gx | 0;
  const iy = gy | 0;
  const iz = gz | 0;
  const fx = gx - ix;
  const fy = gy - iy;
  const fz = gz - iz;
  const o = ((iz * n + iy) * n + ix) * 2;
  const q = o + n * 2;
  const p = o + n * n * 2;
  const r = p + n * 2;
  const wa = (1 - fx) * (1 - fy) * (1 - fz);
  const wb = fx * (1 - fy) * (1 - fz);
  const wc = (1 - fx) * fy * (1 - fz);
  const wd = fx * fy * (1 - fz);
  const we = (1 - fx) * (1 - fy) * fz;
  const wf = fx * (1 - fy) * fz;
  const wg = (1 - fx) * fy * fz;
  const wh = fx * fy * fz;
  there[0] = (cells[o + 1] * wa + cells[o + 3] * wb + cells[q + 1] * wc + cells[q + 3] * wd + cells[p + 1] * we + cells[p + 3] * wf + cells[r + 1] * wg + cells[r + 3] * wh) * FRONT_BY;
  return (cells[o] * wa + cells[o + 2] * wb + cells[q] * wc + cells[q + 2] * wd + cells[p] * we + cells[p + 2] * wf + cells[r] * wg + cells[r + 2] * wh) * GAS_BY;
}
