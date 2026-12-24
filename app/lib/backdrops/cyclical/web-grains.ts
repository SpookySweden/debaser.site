import { FINE } from './web-hull';
import { heldOf, type Cloth } from './web-cloth';
import { roomFor } from './web-room';
import { ease, LATTICES, SIDE, type Lattice } from './web-ripples';

/**
 * THE WEB IN DEPTH, made ready to be seen: the cloth of one moment as grains of light, each the matter of one small cube, standing where that matter's
 * middle is. Made by the helper once a moment; a picture only turns them, casts them and lets the near ones hide the far (`web-paint.ts`).
 * So nothing is laid anew while one turns, and near passes before far at every angle, by itself.
 *
 * Between a lattice's dots the cloth is one sheet: it is read `per` times between them each way, or near threads would turn to crumbs. What is thin (the hollows' haze) is
 * gathered in cubes several times as wide (`wide`).
 */

/** One reading of the web: of which lattice, how fine, and how wide its boxes are. */
export type Reading = { of: 0 | 1 | 2; per: number; cube: number; /** How wide its boxes are (map widths): what stands nearer hides what is farther box by box. */ brick: number; /** Boxes filled at a time, in depth. */ tall: number; /** How many cubes to the side of a haze's. */ wide: number; /** A cube with so many times the even share is a grain of its own; under it, haze. */ least: number; /** What is seen from far (`FAR_LEAST`) is one from here on: a thread is thin before it is thick. */ thread: number };
/** A grain's place in its box is kept in ten bits each way. */
export const PLACES = 1024;
export const READINGS: readonly [Reading, Reading, Reading] = [
  { of: 0, per: 3, cube: 1 / 128, brick: 1 / 16, tall: 4, wide: 8, least: 9, thread: 4 },
  { of: 1, per: 2, cube: 1 / 192, brick: 1 / 16, tall: 2, wide: 6, least: 9, thread: 4.5 },
  { of: 2, per: 2, cube: 1 / 320, brick: 1 / 16, tall: 1, wide: 10, least: 10, thread: 7.5 },
];

/** Haze this thin is not kept. */
export const THIN = 0.25;

/**
 * `at`: a grain's place in its box, three times ten bits. `much`: how thick it lies, sixteen steps to a doubling, from 2 to the -4 on. `warm`: what it gave up where it stopped, likewise from 2 to the -14 (map widths) on.
 * Boxes: `box` their corner (three each), `first` where their grains begin (one more than boxes), `dense` how many of them are grains of their own: these come first, then the haze. `held`: how much a finer reading says of the box.
 */
export type Grains = { cube: number; brick: number; /** A haze's cube. */ haze: number; count: number; at: Uint32Array; much: Uint8Array; warm: Uint8Array; /** How far its cloth has fallen in (`foldsOf`), 255: all three ways. Haze has none. */ fold: Uint8Array; box: Float32Array; first: Uint32Array; dense: Uint32Array; /** And how many of these are seen from far, where the whole is a shape: they come first of all. */ seen: Uint32Array; held: Float32Array };

/**
 * HOW MANY OF ITS THREE DIRECTIONS HAVE FALLEN IN, for every dot, 0 to 255: `FOLD.wall` where none or one has (a wall is hardly seen), 1 where two have (a thread), `FOLD.knot`
 * more where all three have (a knot). Out of the cloth's own stretch there: a direction that has fallen in is pressed to nearly nothing.
 */
export const FOLD = { wall: 0.04, knot: 2, from: 0.12, soft: 0.4 };
export const FOLD_MOST = FOLD.wall + 1 + FOLD.knot;
export function foldsOf(off: Int16Array, [nx, ny, nz]: readonly [number, number, number]): Uint8Array {
  const out = new Uint8Array(nx * ny * nz);
  const by = 0.5 / FINE;
  const fell = (v: number): number => 1 - ease((v - FOLD.from) / FOLD.soft);
  for (let z = 0, i = 0; z < nz; z += 1) {
    const zu = (((z + 1) % nz) - z) * nx * ny * 3;
    const zd = (((z + nz - 1) % nz) - z) * nx * ny * 3;
    for (let y = 0; y < ny; y += 1) {
      const yu = (((y + 1) % ny) - y) * nx * 3;
      const yd = (((y + ny - 1) % ny) - y) * nx * 3;
      for (let x = 0; x < nx; x += 1, i += 1) {
        const o = i * 3;
        const xu = o + (x < nx - 1 ? 3 : 3 - nx * 3);
        const xd = o + (x > 0 ? -3 : nx * 3 - 3);
        const a = 1 + by * (off[xu] - off[xd]);
        const d = 1 + by * (off[o + yu + 1] - off[o + yd + 1]);
        const f = 1 + by * (off[o + zu + 2] - off[o + zd + 2]);
        const b = (by / 2) * (off[o + yu] - off[o + yd] + off[xu + 1] - off[xd + 1]);
        const e = (by / 2) * (off[o + zu] - off[o + zd] + off[xu + 2] - off[xd + 2]);
        const g = (by / 2) * (off[o + zu + 1] - off[o + zd + 1] + off[o + yu + 2] - off[o + yd + 2]);
        // (The three stretches of an even pull: the usual sum for a square of three. It must be an even one in every browser: `installSame`.)
        const q = (a + d + f) / 3;
        const off3 = b * b + e * e + g * g;
        const p = Math.sqrt(((a - q) * (a - q) + (d - q) * (d - q) + (f - q) * (f - q) + 2 * off3) / 6) + 1e-9;
        const [A, D, F, B, E, G] = [(a - q) / p, (d - q) / p, (f - q) / p, b / p, e / p, g / p];
        const half = (A * (D * F - G * G) - B * (B * F - G * E) + E * (B * G - D * E)) / 2;
        const t = Math.acos(Math.max(-1, Math.min(1, half))) / 3;
        const most = q + 2 * p * Math.cos(t);
        const least = q + 2 * p * Math.cos(t + (2 * Math.PI) / 3);
        out[i] = Math.round((255 * (FOLD.wall + fell(3 * q - most - least) + FOLD.knot * fell(most))) / FOLD_MOST);
      }
    }
  }
  return out;
}

/** Cloth stretched over more than this many cubes to a sample is read closer. */
export const STRETCH = 1.4;
export const MUCH = { from: -4, steps: 16 };
export const WARM = { from: -14, steps: 20 };
const byteOf = (v: number, { from, steps }: { from: number; steps: number }): number => Math.max(1, Math.min(255, Math.round((Math.log2(v) - from) * steps)));

/** Seen as the shape, only what has fallen in is light: a grain that by its thickness and its fold counts for less than this (on the logarithm, against cubes of a sixty-fourth) is not looked at there. */
export const FAR_LEAST = 0.3;
/** Early on hardly anything has fallen in twice: there a sheet counts for this much, so that the thin cloth itself is seen, and the threads come out of it from 10:00 on. */
export const YOUNG = { from: 5, to: 18, wall: 0.45 };
export const wallAt = (minute: number): number => FOLD.wall + (YOUNG.wall - FOLD.wall) * (1 - ease((minute - YOUNG.from) / (YOUNG.to - YOUNG.from)));
/** What a grain's fold adds to its byte of thickness, for cubes of a size. */
export const farOf = (cube: number, minute: number): Float32Array => Float32Array.from({ length: 256 }, (_, i) => MUCH.steps * (Math.log2(cube * 64) + Math.log2(Math.max(wallAt(minute), (i / 255) * FOLD_MOST))));

/** The grains of one reading, in plain sums (what the helper runs is `web-grains-fast.ts`: the same, quicker). The cubes are filled a slice of boxes at a time, so that the whole box never lies in memory at once. */
export function grainsPlain(cloth: Cloth, { of, per, cube, brick, tall, wide, least, thread }: Reading): Grains {
  const l: Lattice = LATTICES[of];
  const { off, hot, lit } = cloth.at[of];
  const folds = foldsOf(off, l.dim);
  const [nx, ny, nz] = l.dim;
  const side = Math.round(brick / cube);
  /** How far a dot can go (map widths): the slices read that much more. */
  const far = cloth.at[of].far * l.cell + l.cell;
  const margin = l.round && of === 0 ? 0 : Math.ceil(far / brick);
  // The boxes this reading may fill.
  const from = [0, 1, 2].map((q) => Math.floor(l.from[q] / brick + 1e-6) - margin);
  const many = [0, 1, 2].map((q) => (of === 0 ? Math.round(SIDE / brick) : Math.ceil((l.from[q] + l.dim[q] * l.cell) / brick - 1e-6) + margin - from[q]));
  const [bx, by, bz] = many;
  const deep = side * tall;
  const [cx, cy, cz] = [bx * side, by * side, deep];
  const cubes = cx * cy * cz;
  const room = roomFor(cubes * 24);
  const [mass, px, py, pz, heat, fell] = [0, 1, 2, 3, 4, 5].map((q) => new Float32Array(room, q * cubes * 4, cubes));
  // (Lists of their own kind that grow by half: plain ones that grow a number at a time are slow, and heavy, in Safari.)
  let at = new Uint32Array(400_000);
  let much = new Uint8Array(400_000);
  let warm = new Uint8Array(400_000);
  let fold = new Uint8Array(400_000);
  let count = 0;
  const add = (place: number, m: number, h: number, f: number): void => {
    if (count === at.length) {
      const longer = <L extends Uint32Array | Uint8Array>(from: L, to: L): L => {
        to.set(from);
        return to;
      };
      const size = Math.ceil(count * 1.5);
      at = longer(at, new Uint32Array(size));
      much = longer(much, new Uint8Array(size));
      warm = longer(warm, new Uint8Array(size));
      fold = longer(fold, new Uint8Array(size));
    }
    at[count] = place;
    much[count] = m;
    warm[count] = h;
    fold[count] = f;
    count += 1;
  };
  const box: number[] = [];
  const first: number[] = [0];
  const dense: number[] = [];
  const seen: number[] = [];
  const far1 = farOf(cube, cloth.minute);
  const others: number[] = [];
  const held: number[] = [];
  const share = (l.cell / per / cube) * (l.cell / per / cube) * (l.cell / per / cube);
  const back = l.cell / FINE;
  const origin = from.map((v) => v * brick);
  const finer = of < 2 ? LATTICES[of + 1] : null;
  const w = wide;
  const hs = side / w;
  const hm = new Float64Array(hs * hs * hs * 5);
  const [ox, oy, oz] = origin;
  const rows = [new Float64Array(nx + 1), new Float64Array(nx + 1), new Float64Array(nx + 1)];
  const [RX, RY, RZ] = rows;
  const whole = of === 0;
  const last = whole ? nx : nx - 1;
  // How much of a dot this reading shows: to its faces less and less, as the coarser one shows more (each way by itself; the least of them counts).
  const faces = [0, 1, 2].map((q) => (l.edge === 0 ? null : Float64Array.from({ length: l.dim[q] * per }, (_, i) => {
    const v = ((i + 0.5) / per) * l.cell;
    return Math.min(v, l.dim[q] * l.cell - v) / l.edge;
  })));
  const HX = faces[0];
  const HY = faces[1];
  const HZ = faces[2];
  const each = l.cell / cube;
  const turn = back / cube;
  // Where the cloth is stretched wide between its dots (about a knot it is), it is read closer, along the way it is stretched: `more` times (four bits for each way).
  const more = new Uint16Array(nx * ny * nz);
  const torn: number[] = [];
  for (let z = 0; z < (whole ? nz : nz - 1); z += 1) for (let y = 0; y < (whole ? ny : ny - 1); y += 1) for (let x = 0; x < last; x += 1) {
    const i = (z * ny + y) * nx + x;
    const [xu, yu, zu] = [(x + 1) % nx, (y + 1) % ny, (z + 1) % nz];
    const c = [i, (z * ny + y) * nx + xu, (z * ny + yu) * nx + x, (z * ny + yu) * nx + xu, (zu * ny + y) * nx + x, (zu * ny + y) * nx + xu, (zu * ny + yu) * nx + x, (zu * ny + yu) * nx + xu];
    let packed = 0;
    let wider = false;
    for (let w1 = 0; w1 < 3; w1 += 1) {
      let long = 0;
      for (let q = 0; q < 8; q += 1) if (((q >> w1) & 1) === 0) for (let d = 0; d < 3; d += 1) long = Math.max(long, Math.abs(off[c[q] * 3 + d] - off[c[q | (1 << w1)] * 3 + d]));
      const wide1 = each + long * turn;
      const torn1 = wide1 >= STRETCH * per;
      wider ||= torn1;
      packed |= (torn1 ? Math.min(15, Math.ceil(wide1 / 1.1)) : per) << (4 * w1);
    }
    if (!wider) continue;
    more[i] = packed;
    torn.push(i);
  }
  /** One sample laid into the slice's cubes (places in cubes). */
  const put = (u0: number, v0: number, Z: number, m: number, h: number, f: number): void => {
    const u = whole ? u0 - cx * Math.floor(u0 / cx) : u0;
    const v = whole ? v0 - cy * Math.floor(v0 / cy) : v0;
    const a = Math.floor(u);
    const b = Math.floor(v);
    const c = Math.floor(Z);
    if (a < 0 || b < 0 || c < 0 || a >= cx || b >= cy || c >= deep) return;
    const o = (c * cy + b) * cx + a;
    mass[o] += m;
    px[o] += m * (u - a);
    py[o] += m * (v - b);
    pz[o] += m * (Z - c);
    heat[o] += m * h;
    fell[o] += m * f;
  };
  for (let slice = 0; slice < bz; slice += tall) {
    mass.fill(0);
    px.fill(0);
    py.fill(0);
    pz.fill(0);
    heat.fill(0);
    fell.fill(0);
    const z0 = origin[2] + slice * brick;
    // The rows of dots that can reach this slice.
    const low = Math.floor((z0 - far - l.from[2]) / l.cell) - 1;
    const high = Math.ceil((z0 + brick * tall + far - l.from[2]) / l.cell) + 1;
    for (let zz = low; zz <= high; zz += 1) {
      if (!whole && (zz < 0 || zz >= nz - 1)) continue;
      const z = ((zz % nz) + nz) % nz;
      const zu = (z + 1) % nz;
      const baseZ = (l.from[2] + zz * l.cell - oz - slice * brick) / cube;
      for (let k = 0; k < per; k += 1) {
        const fz = (k + 0.5) / per;
        for (let y = 0; y < (whole ? ny : ny - 1); y += 1) {
          const yu = (y + 1) % ny;
          const p = (z * ny + y) * nx * 3;
          const q = (z * ny + yu) * nx * 3;
          const r = (zu * ny + y) * nx * 3;
          const s = (zu * ny + yu) * nx * 3;
          const rowH = (z * ny + y) * nx;
          for (let j = 0; j < per; j += 1) {
            const fy = (j + 0.5) / per;
            const w0 = (1 - fy) * (1 - fz) * turn;
            const w1 = fy * (1 - fz) * turn;
            const w2 = (1 - fy) * fz * turn;
            const w3 = fy * fz * turn;
            const Z0 = baseZ + fz * each;
            const Y0 = (l.from[1] + (y + fy) * l.cell - oy) / cube;
            const X0 = (l.from[0] - ox) / cube;
            const hz = HZ === null || HY === null ? 1 : Math.min(HZ[zz * per + k], HY[y * per + j]);
            // One row of the sheet, between its four rows of dots: first how deep, for most rows never come here.
            let some = false;
            for (let x = 0, t = 2; x < nx; x += 1, t += 3) {
              const v = Z0 + w0 * off[p + t] + w1 * off[q + t] + w2 * off[r + t] + w3 * off[s + t];
              RZ[x] = v;
              if (v > -each && v < deep + each) some = true;
            }
            if (!some) continue;
            for (let x = 0, t = 0; x < nx; x += 1, t += 3) {
              RX[x] = w0 * off[p + t] + w1 * off[q + t] + w2 * off[r + t] + w3 * off[s + t];
              RY[x] = Y0 + w0 * off[p + t + 1] + w1 * off[q + t + 1] + w2 * off[r + t + 1] + w3 * off[s + t + 1];
            }
            RX[nx] = RX[0];
            RY[nx] = RY[0];
            RZ[nx] = RZ[0];
            for (let x = 0; x < last; x += 1) {
              const za = RZ[x];
              const zb = RZ[x + 1];
              if ((za < 0 && zb < 0) || (za >= deep && zb >= deep)) continue;
              if (more[rowH + x] > 0) continue;
              const h = hot[rowH + x];
              const f = folds[rowH + x];
              const own = lit === undefined ? share : (share * lit[rowH + x]) / 255;
              if (own === 0) continue;
              for (let i = 0; i < per; i += 1) {
                const fx = (i + 0.5) / per;
                const Z = za + (zb - za) * fx;
                if (Z < 0 || Z >= deep) continue;
                let u = X0 + (x + fx) * each + RX[x] + (RX[x + 1] - RX[x]) * fx;
                let v = RY[x] + (RY[x + 1] - RY[x]) * fx;
                if (whole) {
                  if (u < 0) u += cx;
                  else if (u >= cx) u -= cx;
                  if (v < 0) v += cy;
                  else if (v >= cy) v -= cy;
                }
                const a = Math.floor(u);
                const b = Math.floor(v);
                if (a < 0 || b < 0 || a >= cx || b >= cy) continue;
                let m = own;
                if (HX !== null && (hz < 1 || HX[x * per + i] < 1)) m *= ease(Math.min(hz, HX[x * per + i]));
                const c = Math.floor(Z);
                const o = (c * cy + b) * cx + a;
                mass[o] += m;
                px[o] += m * (u - a);
                py[o] += m * (v - b);
                pz[o] += m * (Z - c);
                heat[o] += m * h;
                fell[o] += m * f;
              }
            }
          }
        }
      }
    }
    for (const i of torn) {
      const x = i % nx;
      const y = Math.floor(i / nx) % ny;
      const z = Math.floor(i / (nx * ny));
      let baseZ = (l.from[2] + z * l.cell - oz - slice * brick) / cube;
      if (whole) baseZ -= bz * side * Math.round((baseZ - deep / 2) / (bz * side));
      const Za = baseZ + off[i * 3 + 2] * turn;
      if (Za < -40 - each || Za > deep + 40) continue;
      const xu = (x + 1) % nx;
      const yu = ((y + 1) % ny) * nx;
      const zu = ((z + 1) % nz) * nx * ny;
      const at8 = [i, z * nx * ny + y * nx + xu, z * nx * ny + yu + x, z * nx * ny + yu + xu, zu + y * nx + x, zu + y * nx + xu, zu + yu + x, zu + yu + xu];
      const [ka, kb, kc] = [more[i] & 15, (more[i] >> 4) & 15, more[i] >> 8];
      const own = (each * each * each * (lit === undefined ? 1 : lit[i] / 255)) / (ka * kb * kc);
      const h = hot[i];
      const f = folds[i];
      const U = (l.from[0] - ox) / cube + x * each;
      const V = (l.from[1] - oy) / cube + y * each;
      const [p0, p1, p2, p3, p4, p5, p6, p7] = at8.map((j) => j * 3);
      const face = l.edge === 0 ? 1 : heldOf(l, l.from[0] + (x + 0.5) * l.cell, l.from[1] + (y + 0.5) * l.cell, l.from[2] + (z + 0.5) * l.cell);
      if (face === 0) continue;
      for (let c = 0; c < kc; c += 1) {
        const fz = (c + 0.5) / kc;
        for (let b = 0; b < kb; b += 1) {
          const fy = (b + 0.5) / kb;
          const w0 = (1 - fy) * (1 - fz) * turn;
          const w1 = fy * (1 - fz) * turn;
          const w2 = (1 - fy) * fz * turn;
          const w3 = fy * fz * turn;
          const z0 = baseZ + fz * each + w0 * off[p0 + 2] + w1 * off[p2 + 2] + w2 * off[p4 + 2] + w3 * off[p6 + 2];
          const z1 = baseZ + fz * each + w0 * off[p1 + 2] + w1 * off[p3 + 2] + w2 * off[p5 + 2] + w3 * off[p7 + 2];
          if ((z0 < 0 && z1 < 0) || (z0 >= deep && z1 >= deep)) continue;
          const x0 = U + w0 * off[p0] + w1 * off[p2] + w2 * off[p4] + w3 * off[p6];
          const x1 = U + each + w0 * off[p1] + w1 * off[p3] + w2 * off[p5] + w3 * off[p7];
          const y0 = V + fy * each + w0 * off[p0 + 1] + w1 * off[p2 + 1] + w2 * off[p4 + 1] + w3 * off[p6 + 1];
          const y1 = V + fy * each + w0 * off[p1 + 1] + w1 * off[p3 + 1] + w2 * off[p5 + 1] + w3 * off[p7 + 1];
          for (let a = 0; a < ka; a += 1) {
            const fx = (a + 0.5) / ka;
            const Z = z0 + (z1 - z0) * fx;
            if (Z >= 0 && Z < deep) put(x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fx, Z, own * face, h, f);
          }
        }
      }
    }
    // The slice's boxes, one after another.
    for (let e = 0; e < Math.min(tall, bz - slice); e += 1) for (let b = 0; b < by; b += 1) {
      for (let a = 0; a < bx; a += 1) {
        const before = count;
        hm.fill(0);
        for (let z = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) {
          const row = ((e * side + z) * cy + b * side + y) * cx + a * side;
          for (let x = 0; x < side; x += 1) {
            const i = row + x;
            const m = mass[i];
            if (m === 0) continue;
            const X = x + px[i] / m;
            const Y = y + py[i] / m;
            const Z = z + pz[i] / m;
            const seenFar = m >= thread && byteOf(m, MUCH) + far1[Math.round(fell[i] / m)] > MUCH.steps * (FAR_LEAST - MUCH.from);
            if (m >= least || seenFar) {
              const to = PLACES / side;
              const its = [((Math.min(PLACES - 1, Z * to) | 0) << 20) | ((Math.min(PLACES - 1, Y * to) | 0) << 10) | (Math.min(PLACES - 1, X * to) | 0), byteOf(m, MUCH), byteOf((heat[i] / m) * back + 1e-9, WARM), Math.round(fell[i] / m)] as const;
              if (seenFar) add(...its);
              else others.push(...its);
              continue;
            }
            const h = (((z / w) | 0) * hs + ((y / w) | 0)) * hs + ((x / w) | 0);
            hm[h * 5] += m;
            hm[h * 5 + 1] += m * X;
            hm[h * 5 + 2] += m * Y;
            hm[h * 5 + 3] += m * Z;
            hm[h * 5 + 4] += heat[i];
          }
        }
        seen.push(count - before);
        for (let i = 0; i < others.length; i += 4) add(others[i], others[i + 1], others[i + 2], others[i + 3]);
        others.length = 0;
        const own = count - before;
        for (let h = 0; h < hs * hs * hs; h += 1) {
          const m = hm[h * 5];
          const v = m / (w * w * w);
          if (v < THIN) continue;
          const to = PLACES / side;
          add(((Math.min(PLACES - 1, (hm[h * 5 + 3] / m) * to) | 0) << 20) | ((Math.min(PLACES - 1, (hm[h * 5 + 2] / m) * to) | 0) << 10) | (Math.min(PLACES - 1, (hm[h * 5 + 1] / m) * to) | 0), byteOf(v, MUCH), byteOf((hm[h * 5 + 4] / m) * back + 1e-9, WARM), 0);
        }
        if (count === before) {
          seen.pop();
          continue;
        }
        const corner = [origin[0] + a * brick, origin[1] + b * brick, z0 + e * brick];
        box.push(...corner);
        dense.push(own);
        first.push(count);
        held.push(finer === null ? 0 : heldOf(finer, corner[0] + brick / 2, corner[1] + brick / 2, corner[2] + brick / 2));
      }
    }
  }
  return { cube, brick, haze: cube * wide, count, at: at.slice(0, count), much: much.slice(0, count), warm: warm.slice(0, count), fold: fold.slice(0, count), box: Float32Array.from(box), first: Uint32Array.from(first), dense: Uint32Array.from(dense), seen: Uint32Array.from(seen), held: Float32Array.from(held) };
}
export const listsOf = (grains: Grains): ArrayBuffer[] => [grains.at, grains.much, grains.warm, grains.fold, grains.box, grains.first, grains.dense, grains.seen, grains.held].map((list) => list.buffer as ArrayBuffer);
