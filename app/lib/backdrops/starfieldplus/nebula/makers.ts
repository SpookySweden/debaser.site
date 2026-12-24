/**
 * NEBULAE, WHAT EACH KIND IS MADE FROM (`./volume.ts` does the rest): the gas as it lay before a sun worked on it.
 *
 * - `birth`, `reflection`, `dark`: cold cloud: turbulence in lumps and threads, thickest at its middle, drawn out along its arm. What
 *   it becomes is only a matter of the sun in it: hot enough to make gas glow (HOT), only bright enough to be thrown back, or none.
 * - `planetary`: the wind a dying sun breathed out, in puffs, denser round its waist when it has a companion; its bare ember eats it.
 * - `remnant`: the thin, lumpy gas between the suns, which a dying sun's blast sweeps up.
 */
import { seeded } from '../universe';
import { type SkyLight, carried, makeVolume, many, noise, type GasMaker, type Lamp, type NebulaKind, type Volume } from './volume';

/** How hot a sun must be for its light to tear gas apart, so that it glows of itself (a real one: hotter than about B1); under it, dust only throws its light back. */
export const HOT = 0.7;
/** How hot a bright one is; and the least gas a hot sun, and a bright one that is not hot, must stand in to have been born of it lately. */
export const BRIGHT = 0.4;
export const BORN_IN = { hot: 0.08, bright: 0.2 };
/** How long a middling star-birth cloud takes to be eaten, as it is shown (a share of the cycle), and how much longer the slowest takes. */
export const EATEN = { lasts: 0.11, most: 1.8 };

/** How much dust stops, by kind (see `Volume.dust`). */
/* (`dark`: 20 till 2026-12-23. All of the gas was then black through and through, to its last wisp, so whatever lay in it was a smooth black egg with the stars cut out: a hole. Real ones have a black heart and veils the stars glimmer through.) */
const DUST: Record<NebulaKind, number> = { birth: 15, dark: 1.2, reflection: 3.5, planetary: 0.4, remnant: 0 };

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far the great eddies must have drawn a cloud's gas out before the small ones are seen to tear it anew: how much is left of a crinkle's slope along the way it was drawn (1: not drawn; 0.3: drawn out more than threefold, begun; 0.1: tenfold, wholly). */
const TORN = { from: 0.3, all: 0.1 };
/** How many steps a side that is worked out in: it changes only as slowly as the great eddies do. */
const STEPS = 16;
/** How little a crinkle still changes along the way it was drawn out most, by the nine slopes of where the gas came from (a row for each way): the least of their three stretches (the root of the least eigenvalue of slopes x slopes). */
function leastSlope(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number): number {
  const xx = a * a + d * d + g * g;
  const yy = b * b + e * e + h * h;
  const zz = c * c + f * f + i * i;
  const xy = a * b + d * e + g * h;
  const xz = a * c + d * f + g * i;
  const yz = b * c + e * f + h * i;
  const mid = (xx + yy + zz) / 3;
  const [p, q, r] = [xx - mid, yy - mid, zz - mid];
  const wide = Math.sqrt((p * p + q * q + r * r + 2 * (xy * xy + xz * xz + yz * yz)) / 6);
  if (wide < 1e-9) return Math.sqrt(mid);
  const turn = (p * (q * r - yz * yz) - xy * (xy * r - yz * xz) + xz * (xy * yz - q * xz)) / (2 * wide ** 3);
  return Math.sqrt(Math.max(0, mid + 2 * wide * Math.cos((Math.acos(Math.max(-1, Math.min(1, turn))) + 2 * Math.PI) / 3)));
}

/** EDDIES COME IN EVERY SIZE: hung on the great ones that push a cloud's gas about, others this much smaller, with this share of their push: about as much less as they are smaller, for an eddy carries gas about as far as it is wide. (With the great ones alone a cloud's walls were bent in broad smooth curves, round as a ball's.) */
export const EDDY = { finer: 3.1, push: 0.3 };

/** A cold cloud: `along`: the way of its arm (radians, in the disc). */
function coldCloud(seed: number, along: number, how: { long: number; thick: number; threads: number; sharp: number }): GasMaker {
  const random = seeded((seed ^ 0x6b43a9b5) >>> 0);
  const [ox, oy, oz] = [random() * 60, random() * 60, random() * 60];
  const [ca, sa] = [Math.cos(along), Math.sin(along)];
  // The heaps it is made of: a few, strung along it.
  const heaps = Array.from({ length: 3 + Math.floor(random() * 3) }, (_, n) => ({ l: (random() - 0.5) * 1.1 * how.long, s: (random() - 0.5) * 0.7, u: (random() - 0.5) * 0.5, r: (n === 0 ? 0.5 : 0.28 + 0.24 * random()) }));
  // How far the push below has drawn the gas out, a row of steps at a time as the block is filled. (A whole layer at once was a halt where the page makes its clouds itself.)
  const side = STEPS + 1;
  const slopes = new Float32Array(side ** 3);
  const known = new Uint8Array(side * side);
  const rowOf = (k: number, j: number): void => {
    known[k * side + j] = 1;
    const z = (k / STEPS) * 2 - 1;
    const by = 0.02;
    const y = (j / STEPS) * 2 - 1;
    for (let i = 0, at = (k * side + j) * side; i < side; i += 1, at += 1) {
      const x = (i / STEPS) * 2 - 1;
      // (Far from the ball the gas is in: never read.)
      if (x * x + y * y + z * z > 1.4) continue;
      const push = (a: number, b: number, c: number, much: number, dx: number, dy: number, dz: number): [number, number, number] => {
        const here = noise(x * 1.6 + a, y * 1.6 + b, z * 1.6 + c);
        return [dx + (much * (noise((x + by) * 1.6 + a, y * 1.6 + b, z * 1.6 + c) - here)) / by, dy + (much * (noise(x * 1.6 + a, (y + by) * 1.6 + b, z * 1.6 + c) - here)) / by, dz + (much * (noise(x * 1.6 + a, y * 1.6 + b, (z + by) * 1.6 + c) - here)) / by];
      };
      // (The three ways its crinkles are carried: `ql + wx / 2.6` and so on.)
      slopes[at] = leastSlope(...push(ox, oy, oz, 0.55 + 1 / 2.6, ca, 0, sa), ...push(oy, oz, ox, 0.5 + 1 / 2.6, 0, 1, 0), ...push(oz, ox, oy, 0.55 + 1 / 2.6, -sa, 0, ca));
    }
  };
  const slopeAt = (x: number, y: number, z: number): number => {
    const gx = (x + 1) * 0.5 * STEPS;
    const gy = (y + 1) * 0.5 * STEPS;
    const gz = (z + 1) * 0.5 * STEPS;
    const i = gx | 0;
    const j = gy | 0;
    const k = gz | 0;
    const fx = gx - i;
    const fy = gy - j;
    const row = k * side + j;
    if (known[row] === 0) rowOf(k, j);
    if (known[row + 1] === 0) rowOf(k, j + 1);
    if (known[row + side] === 0) rowOf(k + 1, j);
    if (known[row + side + 1] === 0) rowOf(k + 1, j + 1);
    const o = row * side + i;
    const next = o + side * side;
    const a = slopes[o] + (slopes[o + 1] - slopes[o]) * fx;
    const b = slopes[o + side] + (slopes[o + side + 1] - slopes[o + side]) * fx;
    const c = slopes[next] + (slopes[next + 1] - slopes[next]) * fx;
    const d = slopes[next + side] + (slopes[next + side + 1] - slopes[next + side]) * fx;
    const e = a + (b - a) * fy;
    return e + (c + (d - c) * fy - e) * (gz - k);
  };
  return (x, y, z) => {
    const off = Math.sqrt(x * x + y * y + z * z);
    if (off >= 0.95) return 0;
    const l = ca * x + sa * z;
    const s = ca * z - sa * x;
    // Pushed about by the great eddies: its heaps and lumps bend and its threads curl.
    const by = 1.6 * EDDY.finer;
    const wx = noise(x * 1.6 + ox, y * 1.6 + oy, z * 1.6 + oz) - 0.5 + EDDY.push * (noise(x * by + oy + 7, y * by + oz, z * by + ox) - 0.5);
    const wy = noise(x * 1.6 + oy, y * 1.6 + oz, z * 1.6 + ox) - 0.5 + EDDY.push * (noise(x * by + oz + 7, y * by + ox, z * by + oy) - 0.5);
    const wz = noise(x * 1.6 + oz, y * 1.6 + ox, z * 1.6 + oy) - 0.5 + EDDY.push * (noise(x * by + ox + 7, y * by + oy, z * by + oz) - 0.5);
    const ql = l + wx * 0.55;
    const qu = y + wy * 0.5;
    const qs = s + wz * 0.55;
    let body = 0;
    for (const h of heaps) {
      const d2 = ((ql - h.l) / how.long) ** 2 + ((qu - h.u) / how.thick) ** 2 + (qs - h.s) ** 2;
      // (Farther off than this it adds less than a millionth.)
      if (d2 < 14 * h.r * h.r) body += Math.exp(-d2 / (h.r * h.r));
    }
    if (body < 0.01) return 0;
    // (Gone before the block is: its lumps are many times thicker than the gas between, so a thinning begun late left them standing, sliced off at the wall.)
    const edge = 1 - smooth(0.55, 0.95, off);
    const px = ql * 2.6 + wx + ox;
    const py = qu * 2.6 + wy + oy;
    const pz = qs * 2.6 + wz + oz;
    // Drawn into a sheet, its crinkles are drawn smooth, and its edge would be as straight and clean as a cut: there the small eddies have torn it afresh, where it is now.
    const fresh = 1 - smooth(TORN.all, TORN.from, slopeAt(x, y, z));
    const hx = l * 2.6 + ox;
    const hy = y * 2.6 + oy;
    const hz = s * 2.6 + oz;
    const lumps = carried(px, py, pz, hx, hy, hz, fresh, 2, 5, 0.66) - 0.5;
    const thread = 1 - Math.abs(2 * carried(px * 1.35 + 9, py * 1.35 + 3, pz * 1.35 + 21, hx * 1.35 + 9, hy * 1.35 + 3, hz * 1.35 + 21, fresh, 1, 3) - 1);
    // (Turbulence leaves gas thick and thin by equal ratios: the logarithm of it is what is evenly spread.)
    return Math.min(1, body) * edge * Math.exp(how.sharp * lumps + how.threads * (thread - 0.8));
  };
}

/** What a dying sun breathed out: puffs, thicker round its waist by `waist` (0: round; from about 3: two lobes along `axis`), and the knots in them. */
function wind(seed: number, waist: number, axis: readonly [number, number, number]): GasMaker {
  const random = seeded((seed ^ 0x1f83d9ab) >>> 0);
  const [ax, ay, az] = axis;
  const [ox, oy, oz] = [random() * 60, random() * 60, random() * 60];
  const beat = 9 + random() * 7;
  const start = random() * 6;
  return (x, y, z) => {
    const r = Math.sqrt(x * x + y * y + z * z);
    if (r > 0.97 || r < 1e-6) return 0;
    const c = (x * ax + y * ay + z * az) / r;
    const [dx, dy, dz] = [x / r, y / r, z / r];
    const round = (1 - c * c) ** 3;
    const puff = 1 + 0.45 * Math.sin(r * beat + start);
    const knots = Math.exp(2.2 * (many(dx * 7 + ox, dy * 7 + oy, dz * 7 + oz + r * 2.4, 3) - 0.5));
    return ((0.05 * (1 + waist * round) * puff * knots) / (r * r + 0.02)) * (1 - smooth(0.7, 0.97, r));
  };
}

/** The thin gas between the suns: lumpy, with the bubble the sun's own wind blew in its life. */
function between(seed: number): GasMaker {
  const random = seeded((seed ^ 0x2b7e1516) >>> 0);
  const [ox, oy, oz] = [random() * 60, random() * 60, random() * 60];
  return (x, y, z) => {
    const r = Math.sqrt(x * x + y * y + z * z);
    const w = many(x * 1.3 + ox, y * 1.3 + oy, z * 1.3 + oz, 2) - 0.5;
    return (0.15 + 0.85 * smooth(0.25, 0.6, r)) * Math.exp(4.2 * (many(x * 2.4 + w + oy, y * 2.4 + w + oz, z * 2.4 - w + ox, 5) - 0.5));
  };
}

export type Making = {
  kind: NebulaKind;
  seed: number;
  /** The way its arm goes there. */
  along: number;
  /** The suns in its block, in its own places (-1 to 1). */
  lamps: readonly Lamp[];
  /** How many times longer than wide its gas lies, how thick it is (0 to 1), and how dusty (0 to 1). */
  long?: number;
  thick?: number;
  dusty?: number;
  /** A planetary one: how much what went round its sun thickened its waist, and the axis that went round. */
  waist?: number;
  axis?: readonly [number, number, number];
  side?: number;
  /** What the galaxy's suns round it shine on its cold dust. */
  sky?: SkyLight;
};

/** The same block, and the galaxy's light with it. */
function* under(sky: SkyLight | undefined, work: Generator<void, Volume, void>): Generator<void, Volume, void> {
  const made = yield* work;
  if (sky !== undefined) made.sky = sky;
  return made;
}

/** One nebula's block, by its kind: which gas, and which of its suns eat it. */
export function makeNebula(m: Making): Generator<void, Volume, void> {
  const own = { x: 0, y: 0, z: 0, heat: 1, power: 1 };
  if (m.kind === 'planetary') return makeVolume(m.kind, m.seed, wind(m.seed, m.waist ?? 0, m.axis ?? [0, 1, 0]), m.lamps, m.lamps.length > 0 ? [m.lamps[0]] : [own], DUST.planetary, m.side);
  if (m.kind === 'remnant') return makeVolume(m.kind, m.seed, between(m.seed), m.lamps, [own], DUST.remnant, m.side);
  // Drawn out as the gas it is made of lies; what is drawn out hangs in threads; the thicker the gas, the more it clumps.
  const drawn = Math.max(0, Math.min(1, ((m.long ?? 1.5) - 1) / 1.5));
  const gas = Math.max(0, Math.min(1, m.thick ?? 0.5));
  const shape = { long: 0.95 + 0.5 * drawn, thick: 0.9 - 0.3 * drawn, threads: 2 + 2.5 * drawn, sharp: 14 + 5 * gas };
  return under(m.sky, makeVolume(m.kind, m.seed, coldCloud(m.seed, m.along, shape), m.lamps, m.lamps.filter((l) => l.heat >= HOT), DUST[m.kind] * (m.dusty ?? 1), m.side));
}
