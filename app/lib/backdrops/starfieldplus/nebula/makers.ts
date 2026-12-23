/**
 * NEBULAE, WHAT EACH KIND IS MADE FROM (`./volume.ts` does the rest): the gas as it lay before a sun worked on it.
 *
 * - `birth`, `reflection`, `dark`: cold cloud: turbulence in lumps and threads, thickest at its middle, drawn out along its arm. What
 *   it becomes is only a matter of the sun in it: hot enough to make gas glow (HOT), only bright enough to be thrown back, or none.
 * - `planetary`: the wind a dying sun breathed out, in puffs, denser round its waist when it has a companion; its bare ember eats it.
 * - `remnant`: the thin, lumpy gas between the suns, which a dying sun's blast sweeps up.
 */
import { seeded } from '../universe';
import { carried, makeVolume, many, noise, type GasMaker, type Lamp, type NebulaKind, type Volume } from './volume';

/** How hot a sun must be for its light to tear gas apart, so that it glows of itself (a real one: hotter than about B1); under it, dust only throws its light back. */
export const HOT = 0.7;
/** How hot a bright one is; and the least gas a hot sun, and a bright one that is not hot, must stand in to have been born of it lately. */
export const BRIGHT = 0.4;
export const BORN_IN = { hot: 0.08, bright: 0.2 };
/** How long a middling star-birth cloud takes to be eaten, as it is shown (a share of the cycle), and how much longer the slowest takes. */
export const EATEN = { lasts: 0.11, most: 1.8 };

/** How much dust stops, by kind (see `Volume.dust`). */
const DUST: Record<NebulaKind, number> = { birth: 11, dark: 16, reflection: 3.5, planetary: 0.4, remnant: 0 };

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A cold cloud: `along`: the way of its arm (radians, in the disc). */
function coldCloud(seed: number, along: number, how: { long: number; thick: number; threads: number; sharp: number }): GasMaker {
  const random = seeded((seed ^ 0x6b43a9b5) >>> 0);
  const [ox, oy, oz] = [random() * 60, random() * 60, random() * 60];
  const [ca, sa] = [Math.cos(along), Math.sin(along)];
  // The heaps it is made of: a few, strung along it.
  const heaps = Array.from({ length: 3 + Math.floor(random() * 3) }, (_, n) => ({ l: (random() - 0.5) * 1.1 * how.long, s: (random() - 0.5) * 0.7, u: (random() - 0.5) * 0.5, r: (n === 0 ? 0.5 : 0.28 + 0.24 * random()) }));
  return (x, y, z) => {
    const off = Math.sqrt(x * x + y * y + z * z);
    if (off >= 0.98) return 0;
    const l = ca * x + sa * z;
    const s = ca * z - sa * x;
    // Pushed about by the great eddies: its heaps and lumps bend and its threads curl.
    const wx = noise(x * 1.6 + ox, y * 1.6 + oy, z * 1.6 + oz) - 0.5;
    const wy = noise(x * 1.6 + oy, y * 1.6 + oz, z * 1.6 + ox) - 0.5;
    const wz = noise(x * 1.6 + oz, y * 1.6 + ox, z * 1.6 + oy) - 0.5;
    const ql = l + wx * 0.55;
    const qu = y + wy * 0.5;
    const qs = s + wz * 0.55;
    let body = 0;
    for (const h of heaps) {
      const d2 = ((ql - h.l) / how.long) ** 2 + ((qu - h.u) / how.thick) ** 2 + (qs - h.s) ** 2;
      body += Math.exp(-d2 / (h.r * h.r));
    }
    if (body < 0.01) return 0;
    // (Gone before the block is: its lumps are many times thicker than the gas between, so a thinning begun late left them standing, sliced off at the wall.)
    const edge = 1 - smooth(0.55, 0.95, off);
    const px = ql * 2.6 + wx + ox;
    const py = qu * 2.6 + wy + oy;
    const pz = qs * 2.6 + wz + oz;
    // (The small eddies are where it is now, not where it came from: `carried`.)
    const hx = l * 2.6 + ox;
    const hy = y * 2.6 + oy;
    const hz = s * 2.6 + oz;
    const lumps = carried(px, py, pz, hx, hy, hz, 5, 0.66) - 0.5;
    const thread = 1 - Math.abs(2 * carried(px * 1.35 + 9, py * 1.35 + 3, pz * 1.35 + 21, hx * 1.35 + 9, hy * 1.35 + 3, hz * 1.35 + 21, 3) - 1);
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
};

/** One nebula's block, by its kind: which gas, and which of its suns eat it. */
export function makeNebula(m: Making): Generator<void, Volume, void> {
  const own = { x: 0, y: 0, z: 0, heat: 1, power: 1 };
  if (m.kind === 'planetary') return makeVolume(m.kind, m.seed, wind(m.seed, m.waist ?? 0, m.axis ?? [0, 1, 0]), m.lamps, m.lamps.length > 0 ? [m.lamps[0]] : [own], DUST.planetary, m.side);
  if (m.kind === 'remnant') return makeVolume(m.kind, m.seed, between(m.seed), m.lamps, [own], DUST.remnant, m.side);
  // Drawn out as the gas it is made of lies; what is drawn out hangs in threads; the thicker the gas, the more it clumps.
  const drawn = Math.max(0, Math.min(1, ((m.long ?? 1.5) - 1) / 1.5));
  const gas = Math.max(0, Math.min(1, m.thick ?? 0.5));
  const shape = { long: 0.95 + 0.5 * drawn, thick: 0.9 - 0.3 * drawn, threads: 2 + 2.5 * drawn, sharp: 14 + 5 * gas };
  return makeVolume(m.kind, m.seed, coldCloud(m.seed, m.along, shape), m.lamps, m.lamps.filter((l) => l.heat >= HOT), DUST[m.kind] * (m.dusty ?? 1), m.side);
}
