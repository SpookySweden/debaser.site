/**
 * THE LAST GULF, ITS GAS LAID, and the glow of all the suns too small to be a dot: every cell looks along its own line, through the surfaces the gas was
 * painted on (`last-gulf-gas.ts`), the nearest first. Where a line meets them is worked out at the corners of small blocks and goes evenly between; only where a round's edge
 * runs through a block, cell by cell.
 *
 * PURE: no clock. The page's side, called once a picture: nothing is allocated in it but when the window or the inks change.
 */
import { FULL, KNOT, ROUND, type Gases, type Knot, type Surface } from './last-gulf-gas';
import { onPage } from './on-page';

/** Where one stands (light-years from the hole) and how one looks. */
export type Sight = { x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; focal: number };
/** How much of each is seen (0 to 1). */
export type Much = { cold: number; small: number; gold: number };
/** The inks: the glow's (far out, and where it is bright), the lit gas's, the blue haze's, the pale it burns out to, the cold gas's; red, green, blue, 0 to 1. */
export type GasInks = { readonly gold: Ink; readonly pale: Ink; readonly red: Ink; readonly blue: Ink; readonly white: Ink; readonly cold: Ink };
export type Ink = readonly [number, number, number];

/** Cells to a sample each way (`sampleSize`), and samples to a block: what the gas is looked up by, and what its places are worked out by. Cells of a block, across and down. */
let size = 2;
const HALF = 8;
const ROWS = 4;
let WIDE = HALF * size;
let DOWN = ROWS * size;
/** Two cells to a sample; in a window of more and smaller cells three, or four: as large on the screen, and no dearer. */
export const sampleSize = (w: number): number => (w < 460 ? 2 : w < 720 ? 3 : 4);
const BAYER = Float64Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => (v + 0.5) / 16);
/**
 * Steps from the page to a full ink, and what share of it each shows (of 256): as few as the galaxy's own haze has (`body.ts` HAZE_TONES), so that both are one drawing: clear dots, the same dark between. What is thin
 * has few of them and what is thick has many; nothing is made soft by smearing.
 */
const TONES = 6;
const PART = Int32Array.from({ length: TONES + 1 }, (_, n) => Math.round((n / TONES) * 256));
/** (In sixteenths.) */
const BAYER16 = Int32Array.from(BAYER, (v) => Math.floor(v * 16));

/* ---- light into ink, worked out once for the inks: by how much gold, red and blue there is (each in 32 steps, even by its root); and the gold alone, which most cells are, ready inked */
const SIDE = 32;
const TOP = 7;
const table = new Float32Array(SIDE ** 3 * 3);
const GOLDS = 128;
const goldMost = new Float32Array(GOLDS);
const goldInk = new Uint32Array(GOLDS * (TONES + 1));
let tableOf: GasInks | null = null;
let tableGround = 0;
/** What so much gold, red and blue comes to: red, green, blue (over 1: brighter than an ink can be). */
function lit(inks: GasInks, gold: number, red_: number, blue_: number): number[] {
  const t = Math.min(1, gold / 3);
  const white = 0.18 * blue_ * blue_ + 0.07 * red_ * red_;
  const c = [0, 1, 2].map((k) => (inks.gold[k] + (inks.pale[k] - inks.gold[k]) * t) * gold + inks.red[k] * 1.35 * red_ + inks.blue[k] * 1.1 * blue_ + inks.white[k] * white);
  // (As an eye takes it: the faint still shows, and the bright keeps its colour.)
  const light = c[0] * 0.35 + c[1] * 0.45 + c[2] * 0.2;
  const by = light <= 0 ? 0 : (Math.asinh(light) / Math.asinh(12) / light) * 1.3;
  return c.map((v) => v * by);
}
function inkOf(r: number, g: number, b: number, most: number, tone: number, ground: number): number {
  const over = Math.min(0.6, Math.max(0, most - 1) * 0.6);
  const part = tone / TONES;
  const one_ = (v: number, page: number): number => page + (((v / most) * (1 - over) + over) * 255 - page) * part;
  return onPage((0xff000000 | (one_(b, (ground >>> 16) & 255) << 16) | (one_(g, (ground >>> 8) & 255) << 8) | one_(r, ground & 255)) >>> 0, ground);
}
function fillTable(inks: GasInks, ground: number): void {
  tableOf = inks;
  tableGround = ground;
  for (let g = 0, at = 0; g < SIDE; g += 1) for (let r = 0; r < SIDE; r += 1) for (let b = 0; b < SIDE; b += 1, at += 3) table.set(lit(inks, (g / (SIDE - 1)) ** 2 * TOP, (r / (SIDE - 1)) ** 2 * TOP, (b / (SIDE - 1)) ** 2 * TOP), at);
  for (let g = 0; g < GOLDS; g += 1) {
    const c = lit(inks, (g / (GOLDS - 1)) ** 2 * TOP, 0, 0);
    goldMost[g] = Math.max(c[0], c[1], c[2]);
    for (let tone = 1; tone <= TONES; tone += 1) goldInk[g * (TONES + 1) + tone] = inkOf(c[0], c[1], c[2], Math.max(1e-6, goldMost[g]), tone, ground);
  }
}

/* ---- the corners of the blocks */
/** Where the line through a corner meets each surface: how far off (0: nowhere; under 0: far from any gas), its place there in dots, how much it counts. Two rows of corners. */
let slots = 0;
let across = 0;
let hitT = new Float64Array(0);
let hitU = new Float64Array(0);
let hitV = new Float64Array(0);
let hitW = new Float64Array(0);
let goldAt = new Float64Array(0);
/** The surfaces to be met this picture (a round twice: its near side and its far one), those that lie alike together. */
type Slot = { s: Surface; back: boolean; much: number; family: Family };
/** Surfaces that share their axes: the way ahead, right and up and where one stands, in those; and all their gas lies within `outer` of the axis, `high` over or under the middle. */
type Family = { f: Float64Array; r: Float64Array; u: Float64Array; o: Float64Array; from: number; to: number; outer: number; high: number };
let list: Slot[] = [];
let families: Family[] = [];
const met = { t: 0, u: 0, v: 0, w: 0 };
const soft = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
/** A ring looked at from lower than this over its own plane (its sine) is seen in its rounds, from higher than that in its sheets. */
const LOW = 0.3;
const HIGH = 0.5;
/** Gas nearer to one than so much of the way to the hole counts for less and less: one is passing through it. */
const PASSING = 0.55;
/** How far round, in whole turns (within a six-thousandth of a dot's width of the true one: no arc tangent is asked). */
function turnOf(z: number, x: number): number {
  const ax = x < 0 ? -x : x;
  const az = z < 0 ? -z : z;
  const m = ax > az ? az / ax : ax / az;
  const q = m * m;
  let t = m * (0.15915493667 + q * (-0.05303440 + q * (0.03159840 + q * (-0.02136540 + q * (0.01318560 + q * (-0.00600120 + q * 0.00146100))))));
  if (az > ax) t = 0.25 - t;
  if (x < 0) t = 0.5 - t;
  return z < 0 ? 1 - t : t;
}
/** Where the way (dx, dy, dz: a family's own axes, `long` its length) meets one surface, into `met`. */
function meet(q: Slot, dx: number, dy: number, dz: number, long: number, off: number): void {
  const { s } = q;
  const { o } = q.family;
  met.t = 0;
  const ox = o[0];
  const oy = o[1];
  const oz = o[2];
  const steep = (dy < 0 ? -dy : dy) / long;
  let t = 0;
  let w = 1;
  if (s.kind === 'shell') {
    w = 1 - soft((steep - LOW) / (HIGH - LOW));
    if (w <= 0) return;
    const A = dx * dx + dz * dz;
    const B = ox * dx + oz * dz;
    const D = B * B - A * (ox * ox + oz * oz - s.at * s.at);
    if (D <= 0) return;
    const root = Math.sqrt(D);
    t = (q.back ? root - B : -root - B) / A;
    if (t <= 0) return;
    // (The more of its gas, the more one looks along it; but toward its very rim it thins out, or each round ended in a straight upright cut.)
    const facing = root / (s.at * long);
    w *= Math.min(2.2, 1 / facing) * soft(facing / 0.42);
    met.v = ((oy + dy * t - s.from) / (s.to - s.from)) * s.high;
  } else {
    // (A stream is one thin sheet: seen along it, it goes, and is no wire. The three lie each its own way, so they never go together.)
    w = s.of === 'stream' ? soft((steep - 0.12) / 0.26) : soft((steep - LOW) / (HIGH - LOW));
    if (w <= 0) return;
    t = (s.at - oy) / dy;
    if (t <= 0) return;
    w *= 1 / Math.max(0.35, steep);
    const x = ox + dx * t;
    const z = oz + dz * t;
    met.v = ((Math.log(x * x + z * z) / 2 - s.from) / (s.to - s.from)) * s.high;
  }
  met.u = turnOf(oz + dz * t, ox + dx * t) * ROUND + ROUND;
  met.t = t * long;
  met.w = w * q.much * soft(met.t / (PASSING * off));
}
/** Whether a line passes nowhere near a family's gas (by more than a block: none of the cells round it has any). */
function passes(m: Family, dx: number, dy: number, dz: number, long: number): boolean {
  const { o } = m;
  const A = dx * dx + dz * dz;
  const B = o[0] * dx + o[2] * dz;
  const over = o[0] * o[0] + o[2] * o[2];
  const wide = (WIDE + DOWN) / long;
  // (How far off it is at the farthest: so much wider is a block there.)
  const reach = m.outer + (Math.sqrt(over + o[1] * o[1]) + m.outer) * wide;
  const D = B * B - A * (over - reach * reach);
  if (D <= 0) return true;
  const root = Math.sqrt(D);
  const t1 = (root - B) / A;
  if (t1 <= 0) return true;
  const t0 = Math.max(0, (-root - B) / A);
  const high = m.high + t1 * long * wide;
  const y0 = o[1] + dy * t0;
  const y1 = o[1] + dy * t1;
  return (y0 > high && y1 > high) || (y0 < -high && y1 < -high);
}
/** The root of the glow along a line, `c` the cosine of how far aside of the hole it looks. */
function glow(c: number, gold: number): number {
  const s2 = c <= 0 ? 1 : 1 - c * c;
  // (Less by what it is a right angle off: there is none left there.)
  return Math.sqrt(gold * Math.max(0, 0.105 * Math.pow(s2 + 0.0144, -0.875) - 0.11));
}
/** One row of corners. */
function corners(row: number, y: number, w: number, h: number, focal: number, off: number, gold: number, ahead: number, right: number, up: number): void {
  const b = h / 2 - y - 0.5;
  for (let i = 0; i < across; i += 1) {
    const a = i * WIDE + 0.5 - w / 2;
    const long = Math.sqrt(focal * focal + a * a + b * b);
    goldAt[row * across + i] = gold <= 0 ? 0 : glow((ahead * focal + right * a + up * b) / long, gold);
    const o = (row * across + i) * slots;
    for (let n = 0; n < families.length; n += 1) {
      const m = families[n];
      const dx = m.f[0] * focal + m.r[0] * a + m.u[0] * b;
      const dy = m.f[1] * focal + m.r[1] * a + m.u[1] * b;
      const dz = m.f[2] * focal + m.r[2] * a + m.u[2] * b;
      if (passes(m, dx, dy, dz, long)) {
        for (let k = m.from; k < m.to; k += 1) hitT[o + k] = -1;
        continue;
      }
      for (let k = m.from; k < m.to; k += 1) {
        meet(list[k], dx, dy, dz, long, off);
        hitT[o + k] = met.t;
        hitU[o + k] = met.u;
        hitV[o + k] = met.v;
        hitW[o + k] = met.w;
      }
    }
  }
}

/* ---- one block's cells: red, blue, cold; what still comes through; and what came through as far as the hole */
/** (The gas is looked up once for a few cells together, a SAMPLE; each of them then falls to its own step.) */
const CELLS = HALF * ROWS;
const [red, blue, cold, thro, half] = Array.from({ length: 5 }, () => new Float64Array(CELLS));
const order = new Int32Array(64);
const farOf = new Float64Array(64);

/** Which of `before` a cell is told by. */
export const sampleOf = (x: number, y: number, w: number): number => Math.floor(y / size) * Math.ceil(w / size) + Math.floor(x / size);
/** What the last picture did (the checks and the timings read it): blocks with gas in them. */
export const LAID_GULF = { blocks: 0 };

/**
 * Lays it over the picture. `before`: for each sample (`sampleOf`), how much of a light as far off as the hole comes through the gas before it (0 to 255; for the suns drawn after).
 * `ground`: the page.
 */
export function layGas(pixels: Uint32Array, w: number, h: number, c: Sight, { surfaces, knots }: Gases, much: Much, inks: GasInks, ground: number, before: Uint8Array): void {
  if (tableOf !== inks || tableGround !== ground) fillTable(inks, ground);
  LAID_GULF.blocks = 0;
  size = sampleSize(w);
  WIDE = HALF * size;
  DOWN = ROWS * size;
  const off = Math.sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
  const { focal } = c;
  list = [];
  families = [];
  let own: Surface | null = null;
  for (const s of surfaces) {
    const share = s.of === 'cold' ? much.cold : much.small;
    if (share <= 0) continue;
    if (own === null || own.n !== s.n) {
      const inOwn = (x: number, y: number, z: number): Float64Array => Float64Array.of(x * s.x[0] + y * s.x[1] + z * s.x[2], x * s.n[0] + y * s.n[1] + z * s.n[2], x * s.z[0] + y * s.z[1] + z * s.z[2]);
      families.push({ f: inOwn(c.fx, c.fy, c.fz), r: inOwn(c.rx, c.ry, c.rz), u: inOwn(c.ux, c.uy, c.uz), o: inOwn(c.x, c.y, c.z), from: list.length, to: 0, outer: 0, high: 0 });
      own = s;
    }
    const family = families[families.length - 1];
    family.outer = Math.max(family.outer, s.kind === 'shell' ? s.at : Math.exp(s.to));
    family.high = Math.max(family.high, s.kind === 'shell' ? s.to : Math.abs(s.at));
    const slot = { s, back: false, much: (share * FULL) / 255, family };
    list.push(slot);
    if (s.kind === 'shell') list.push({ ...slot, back: true });
    family.to = list.length;
  }
  slots = list.length;
  if (slots === 0 && much.gold <= 0) return;
  // (Where the knots stand on the screen: only there are they asked after.)
  shown = 0;
  knotY0 = Infinity;
  knotY1 = -Infinity;
  if (much.cold > 0) for (const knot of knots) {
    const x = knot.x - c.x;
    const y = knot.y - c.y;
    const z = knot.z - c.z;
    const ahead = x * c.fx + y * c.fy + z * c.fz;
    if (ahead < knot.size) continue;
    const at = (seen[shown] ??= { knot, sx: 0, sy: 0, r: 0, by: 0, red: 0, blue: 0, far: false, c });
    const scale = focal / ahead;
    const far = Math.sqrt(x * x + y * y + z * z);
    Object.assign(at, { knot, c, sx: w / 2 + (x * c.rx + y * c.ry + z * c.rz) * scale, sy: h / 2 - (x * c.ux + y * c.uy + z * c.uz) * scale, by: 1 / (scale * knot.size), r: 3 * knot.size * scale, red: 4.2 * much.cold * soft(far / (PASSING * off)), far: far > off });
    if (at.sx + at.r < 0 || at.sx - at.r > w || at.sy + at.r < 0 || at.sy - at.r > h) continue;
    shown += 1;
    knotY0 = Math.min(knotY0, at.sy - at.r);
    knotY1 = Math.max(knotY1, at.sy + at.r);
  }
  across = Math.ceil(w / WIDE) + 1;
  const room = across * 2 * slots;
  if (hitT.length < room) [hitT, hitU, hitV, hitW] = [new Float64Array(room), new Float64Array(room), new Float64Array(room), new Float64Array(room)];
  if (goldAt.length < across * 2) goldAt = new Float64Array(across * 2);
  sampWide = Math.ceil(w / size);
  const samples = sampWide * Math.ceil(h / size);
  if (sampG.length < samples) [sampRB, sampG, sampLit, sampPass] = [new Int32Array(samples), new Int32Array(samples), new Int32Array(samples), new Int32Array(samples)];
  const blocks = across * Math.ceil(h / DOWN);
  if (blockIs.length < blocks) blockIs = new Uint32Array(blocks);
  picture += 1;
  const gold = much.gold * Math.min(1.15, (off / 26) ** 0.3);
  const [ex, ey, ez] = [-c.x / off, -c.y / off, -c.z / off];
  const [ahead, right, up] = [ex * c.fx + ey * c.fy + ez * c.fz, ex * c.rx + ey * c.ry + ez * c.rz, ex * c.ux + ey * c.uy + ez * c.uz];
  corners(1, 0, w, h, focal, off, gold, ahead, right, up);
  const row = across * slots;
  for (let y = 0; y < h; y += DOWN) {
    hitT.copyWithin(0, row, row * 2);
    hitU.copyWithin(0, row, row * 2);
    hitV.copyWithin(0, row, row * 2);
    hitW.copyWithin(0, row, row * 2);
    goldAt.copyWithin(0, across, across * 2);
    corners(1, y + DOWN, w, h, focal, off, gold, ahead, right, up);
    for (let i = 0; i < across - 1; i += 1) block(pixels, w, h, i, y, focal, off, ground, inks, before);
  }
  if (LAID_GULF.blocks > 0) inked(pixels, w, h, ground);
}

const nearest = (v: number, to: number): number => (v - to > ROUND / 2 ? v - ROUND : to - v > ROUND / 2 ? v + ROUND : v);
function block(pixels: Uint32Array, w: number, h: number, i: number, y: number, focal: number, off: number, ground: number, inks: GasInks, before: Uint8Array): void {
  const x0 = i * WIDE;
  const p = i * slots;
  const q = p + slots;
  const r = p + across * slots;
  const s = r + slots;
  // Which surfaces are met here, the nearest first.
  let n = 0;
  for (let k = 0; k < slots; k += 1) {
    const a = hitT[p + k];
    const b = hitT[q + k];
    const c = hitT[r + k];
    const d = hitT[s + k];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    const many = (a > 0 ? 1 : 0) + (b > 0 ? 1 : 0) + (c > 0 ? 1 : 0) + (d > 0 ? 1 : 0);
    if (many === 0) continue;
    if (many === 4) {
      const { high } = list[k].s;
      const e = hitV[p + k];
      const f = hitV[q + k];
      const g = hitV[r + k];
      const o = hitV[s + k];
      if ((e < 0 && f < 0 && g < 0 && o < 0) || (e >= high && f >= high && g >= high && o >= high)) continue;
    }
    const far = (a + b + c + d) / many;
    let at = n;
    for (; at > 0 && farOf[at - 1] > far; at -= 1) {
      farOf[at] = farOf[at - 1];
      order[at] = order[at - 1];
    }
    farOf[at] = far;
    order[at] = many === 4 ? k : -1 - k;
    n += 1;
  }
  const g0 = goldAt[i];
  const g1 = goldAt[i + 1];
  const g2 = goldAt[across + i];
  const g3 = goldAt[across + i + 1];
  let some = false;
  if (n > 0) {
    red.fill(0);
    blue.fill(0);
    cold.fill(0);
    thro.fill(1);
    half.fill(1);
    let passed = false;
    for (let m = 0; m < n; m += 1) {
      if (!passed && farOf[m] > off) {
        passed = true;
        half.set(thro);
      }
      const k = order[m];
      if (k < 0) {
        some = edged(list[-1 - k], x0, y, w, h, focal, off) || some;
        continue;
      }
      // (Behind gas nothing comes through there is nothing to look up.)
      if (m > 2 && thro[0] + thro[7] + thro[27] + thro[31] + thro[18] < 0.06) break;
      const { dots, high } = list[k].s;
      // (Round the ring its places come round again: the way between two corners is the short one.)
      const u0 = hitU[p + k];
      const u1 = nearest(hitU[q + k], u0);
      const u2 = nearest(hitU[r + k], u0);
      const u3 = nearest(hitU[s + k], u0);
      const v0 = hitV[p + k];
      const v1 = hitV[q + k];
      const v2 = hitV[r + k];
      const v3 = hitV[s + k];
      const w0 = hitW[p + k];
      const w1 = hitW[q + k];
      const w2 = hitW[r + k];
      const w3 = hitW[s + k];
      for (let j = 0, at = 0; j < ROWS; j += 1) {
        const f = (j + 0.25) / ROWS;
        let u = u0 + (u2 - u0) * f + ROUND;
        let v = v0 + (v2 - v0) * f;
        let much = w0 + (w2 - w0) * f;
        const du = (u1 + (u3 - u1) * f + ROUND - u) / HALF;
        const dv = (v1 + (v3 - v1) * f - v) / HALF;
        const dw = (w1 + (w3 - w1) * f - much) / HALF;
        for (let x = 0; x < HALF; x += 1, at += 1, u += du, v += dv, much += dw) {
          if (v < 0 || v >= high) continue;
          const dot = dots[((v | 0) << 10) + ((u | 0) & (ROUND - 1))];
          if (dot === 0) continue;
          some = true;
          through(at, dot, much);
        }
      }
    }
    if (!passed) half.set(thro);
  }
  if (y < knotY1 && y + DOWN > knotY0) some = knotted(x0, y, w, h, focal, off, n === 0) || some;
  if (some) {
    LAID_GULF.blocks += 1;
    coloured(w, h, i, y, g0, g1, g2, g3, ground, inks.cold, before);
  } else if (g0 + g1 + g2 + g3 > 0) glowing(pixels, w, h, x0, y, g0, g1, g2, g3);
}
/** A block with nothing in it but the suns' own glow. (Its corners told by their root.) */
function glowing(pixels: Uint32Array, w: number, h: number, x0: number, y: number, g0: number, g1: number, g2: number, g3: number): void {
  const down = Math.min(DOWN, h - y);
  const wide = Math.min(WIDE, w - x0);
  const by = (GOLDS - 1) / Math.sqrt(TOP);
  for (let j = 0; j < down; j += 1) {
    const f = j / DOWN;
    let gold = (g0 + (g2 - g0) * f) * by;
    const dg = ((g1 + (g3 - g1) * f) * by - gold) / WIDE;
    const line = ((y + j) & 3) << 2;
    let cell = (y + j) * w + x0;
    for (let x = 0; x < wide; x += 1, gold += dg, cell += 1) {
      const g = gold >= GOLDS - 1 ? GOLDS - 1 : (gold + 0.5) | 0;
      const tone = (goldMost[g] * TONES + BAYER[line + ((x0 + x) & 3)]) | 0;
      if (tone <= 0) continue;
      const ink = goldInk[g * (TONES + 1) + (tone > TONES ? TONES : tone)];
      const was = pixels[cell];
      pixels[cell] = was === 0 ? ink : brighter(was, ink);
    }
  }
}
/** The more of each colour. */
function brighter(a: number, b: number): number {
  const red_ = (a & 255) > (b & 255) ? a & 255 : b & 255;
  const green = (a & 0xff00) > (b & 0xff00) ? a & 0xff00 : b & 0xff00;
  const blue_ = (a & 0xff0000) > (b & 0xff0000) ? a & 0xff0000 : b & 0xff0000;
  return (0xff000000 | blue_ | green | red_) >>> 0;
}
/** The picture's samples: its colour at the fullest (red and blue in one number, green in the other, as pixels have them), how bright (sixteenths of a tone), how much comes through from behind (of 256). */
let sampRB = new Int32Array(0);
let sampG = new Int32Array(0);
let sampLit = new Int32Array(0);
let sampPass = new Int32Array(0);
let sampWide = 0;
/** Which blocks have gas (this picture's number). */
let blockIs = new Uint32Array(0);
let picture = 0;
/** A block with gas in it: its samples coloured. */
function coloured(w: number, h: number, i: number, y: number, g0: number, g1: number, g2: number, g3: number, ground: number, violet: Ink, before: Uint8Array): void {
  blockIs[(y / DOWN) * across + i] = picture;
  const groundR = ground & 255;
  const groundG = (ground >>> 8) & 255;
  const groundB = (ground >>> 16) & 255;
  const cr = violet[0];
  const cg = violet[1];
  const cb = violet[2];
  const step = (SIDE - 1) / Math.sqrt(TOP);
  for (let j = 0; j < ROWS; j += 1) {
    const row = y / size + j;
    if (row * size >= h) break;
    const f = (j + 0.25) / ROWS;
    let gold = g0 + (g2 - g0) * f;
    const dg = (g1 + (g3 - g1) * f - gold) / HALF;
    gold += dg * 0.25;
    for (let x = 0; x < HALF; x += 1, gold += dg) {
      const column = i * HALF + x;
      if (column >= sampWide) break;
      const at = j * HALF + x;
      const to = row * sampWide + column;
      const pass = thro[at];
      before[to] = half[at] * 255 + 0.5;
      sampPass[to] = pass * 256 + 0.5;
      const dither = BAYER[((row & 3) << 2) + (column & 3)];
      // (Of the suns' glow half lies before the hole, half behind it.)
      let gi = (gold * Math.sqrt(0.06 + 0.47 * (pass + half[at])) * step + dither) | 0;
      let ri = red[at] > 0 ? (Math.sqrt(red[at]) * step + dither) | 0 : 0;
      let bi = blue[at] > 0 ? (Math.sqrt(blue[at]) * step + dither) | 0 : 0;
      if (gi >= SIDE) gi = SIDE - 1;
      if (ri >= SIDE) ri = SIDE - 1;
      if (bi >= SIDE) bi = SIDE - 1;
      const o = ((gi * SIDE + ri) * SIDE + bi) * 3;
      let r = table[o];
      let g = table[o + 1];
      let b = table[o + 2];
      const cloth = cold[at] > 1.6 ? 0.8 : 0.5 * cold[at];
      if (cloth > 0) {
        if (r < 0.833) r += cr * cloth * (1 - 1.2 * r);
        if (g < 0.833) g += cg * cloth * (1 - 1.2 * g);
        if (b < 0.833) b += cb * cloth * (1 - 1.2 * b);
      }
      const most = r > g ? (r > b ? r : b) : g > b ? g : b;
      sampLit[to] = most * TONES * 16 + 0.5;
      const over = most > 1 ? Math.min(0.6, (most - 1) * 0.6) : 0;
      const by = most > 0 ? ((1 - over) * 255) / most : 0;
      const up = over * 255;
      // (No less than the page in any colour, `on-page.ts`.)
      // (Rounded, not cut off: the brightest of the three is 255 to a hair, and by a hair's turn of the view it would be 254.)
      const r8 = r * by + up + 0.5;
      const g8 = g * by + up + 0.5;
      const b8 = b * by + up + 0.5;
      sampRB[to] = ((b8 > groundB ? b8 : groundB) << 16) | (r8 > groundR ? r8 : groundR);
      sampG[to] = (g8 > groundG ? g8 : groundG) << 8;
    }
  }
}
/** The blocks with gas in them: a sample at a time, its cells each to the step above or below. (Whole numbers all through: it is gone through for most of the screen.) */
function inked(pixels: Uint32Array, w: number, h: number, ground: number): void {
  const groundRB = ground & 0xff00ff;
  const groundG = ground & 0xff00;
  const high = Math.ceil(h / size);
  for (let row = 0; row < high; row += 1) {
    const blocks = (row >> 2) * across;
    const y0 = row * size;
    const y1 = Math.min(h, y0 + size);
    for (let i = 0; i < across - 1; i += 1) {
      if (blockIs[blocks + i] !== picture) continue;
      const end = Math.min(sampWide, (i + 1) * HALF);
      for (let column = i * HALF; column < end; column += 1) {
        const s = row * sampWide + column;
        const lit = sampLit[s];
        const pass = sampPass[s];
        const least = lit >> 4;
        if (lit <= 0 && pass >= 255) continue;
        const k0 = PART[least > TONES ? TONES : least];
        const k1 = PART[least + 1 > TONES ? TONES : least + 1];
        const rb = sampRB[s];
        const g = sampG[s];
        const low = (0xff000000 | (((Math.imul(groundRB, 256 - k0) + Math.imul(rb, k0)) >>> 8) & 0xff00ff) | (((groundG * (256 - k0) + g * k0) >>> 8) & 0xff00)) >>> 0;
        const up = (0xff000000 | (((Math.imul(groundRB, 256 - k1) + Math.imul(rb, k1)) >>> 8) & 0xff00ff) | (((groundG * (256 - k1) + g * k1) >>> 8) & 0xff00)) >>> 0;
        const part = lit & 15;
        const x0 = column * size;
        const x1 = x0 + size < w ? x0 + size : w;
        for (let y = y0; y < y1; y += 1) {
          const line = (y & 3) << 2;
          for (let x = x0, cell = y * w + x0; x < x1; x += 1, cell += 1) {
            const higher = part + BAYER16[line + (x & 3)] > 15;
            const was = pixels[cell];
            const none = least === 0 && !higher;
            if (was === 0) {
              if (!none) pixels[cell] = higher ? up : low;
              continue;
            }
            if (pass >= 255) {
              if (!none) pixels[cell] = brighter(was, higher ? up : low);
              continue;
            }
            // (What shone there before, as much of it as comes through.)
            const through_ = (0xff000000 | (((Math.imul(groundRB, 256 - pass) + Math.imul(was & 0xff00ff, pass)) >>> 8) & 0xff00ff) | (((groundG * (256 - pass) + (was & 0xff00) * pass) >>> 8) & 0xff00)) >>> 0;
            pixels[cell] = none ? through_ : brighter(through_, higher ? up : low);
          }
        }
      }
    }
  }
}
/** One dot of gas, on what a cell's line has met so far. */
function through(at: number, dot: number, much: number): void {
  const gas = ((dot >>> 16) & 255) * much;
  const t = thro[at];
  red[at] += (dot & 255) * much * t;
  blue[at] += ((dot >>> 8) & 255) * much * t;
  cold[at] += gas * t;
  const x = 0.7 * gas;
  // (As near to a power as is needed, and never under nothing.)
  thro[at] = t / (1 + x + 0.5 * x * x);
}
/** A surface some corners of the block miss (a round's own edge): each cell by itself. */
function edged(slot: Slot, x0: number, y: number, w: number, h: number, focal: number, off: number): boolean {
  let some = false;
  const { f, r, u } = slot.family;
  const { dots, high } = slot.s;
  for (let j = 0, at = 0; j < ROWS; j += 1) for (let x = 0; x < HALF; x += 1, at += 1) {
    const a = x0 + (x + 0.5) * size - w / 2;
    const b = h / 2 - y - (j + 0.5) * size;
    meet(slot, f[0] * focal + r[0] * a + u[0] * b, f[1] * focal + r[1] * a + u[1] * b, f[2] * focal + r[2] * a + u[2] * b, Math.sqrt(focal * focal + a * a + b * b), off);
    if (met.t <= 0 || met.v < 0 || met.v >= high) continue;
    const dot = dots[((met.v | 0) << 10) + ((met.u | 0) & (ROUND - 1))];
    if (dot === 0) continue;
    some = true;
    through(at, dot, met.w);
  }
  return some;
}

/* ---- the knots of suns being born */
/** One as it is on the screen: its middle, how far it reaches (cells), so many of its sizes a cell, how bright. */
type Shown = { knot: Knot; sx: number; sy: number; r: number; by: number; red: number; blue: number; far: boolean; c: Sight };
const seen: Shown[] = [];
let shown = 0;
let knotY0 = 0;
let knotY1 = 0;
/** (Past its block's end it goes back the way it came: no seam.) */
const mirrored = (v: number): number => {
  const i = (v < 0 ? -v : v) & (2 * KNOT - 1);
  return i < KNOT ? i : 2 * KNOT - 1 - i;
};
/** Their light on a block's cells, by how near each one's line comes to a knot's middle; in shreds, read where that is. (`fresh`: nothing has been told of the block yet.) */
function knotted(x0: number, y: number, w: number, h: number, focal: number, off: number, fresh: boolean): boolean {
  let some = false;
  for (let n = 0; n < shown; n += 1) {
    const s = seen[n];
    if (x0 > s.sx + s.r || x0 + WIDE < s.sx - s.r || y > s.sy + s.r || y + DOWN < s.sy - s.r) continue;
    if (!some && fresh) {
      red.fill(0);
      blue.fill(0);
      cold.fill(0);
      thro.fill(1);
      half.fill(1);
    }
    some = true;
    const { c, knot } = s;
    const { folds } = knot;
    for (let j = 0, at = 0; j < ROWS; j += 1) {
      const b = (s.sy - (y + (j + 0.5) * size)) * s.by;
      for (let x = 0; x < HALF; x += 1, at += 1) {
        const a = (x0 + (x + 0.5) * size - s.sx) * s.by;
        const m = a * a + b * b;
        if (m > 9) continue;
        // (Its own place there.)
        const p = mirrored((c.rx * a + c.ux * b) * 10 + 16);
        const q = mirrored((c.ry * a + c.uy * b) * 10 + 16);
        const r = mirrored((c.rz * a + c.uz * b) * 10 + 16);
        const fold = folds[(r * KNOT + q) * KNOT + p] / 255;
        const pass = s.far ? half[at] * 0.35 + thro[at] * 0.65 : 0.45 + 0.55 * thro[at];
        red[at] += s.red * Math.exp(-m) * (0.15 + 1.25 * fold * fold) * pass;
        blue[at] += s.red * 0.75 * (Math.exp(-m / 3.2) - 0.06) * (0.35 + 0.8 * fold) * pass;
      }
    }
  }
  return some;
}
