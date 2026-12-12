import { cloudNoise, type Cloud, type CloudKind } from '../starfieldplus/nebulae';
import { seeded } from '../starfieldplus/universe';
import { armAngle, armsOf, RADIUS, type Kind } from './layout';

/**
 * CYCLICAL OMEGA's nebulae (OMEGA GRAND part 3; Luke, 2026-12-11: "the nebulae needs to feel fuller"): which clouds a galaxy
 * has, where, how big, what shape and what colours. `starfieldplus/nebulae.ts` draws them. PORTABLE: pure, seeded by the
 * galaxy, no clock, no browser: one galaxy's are the same every time and no two galaxies' are alike.
 *
 * A spiral's (and HOME's) lie along its arms, on `layout.ts`'s own winding (`armAngle`): rose and ember where stars are being made,
 * blue beside the hot clusters, dark ones along the arms' inner edge, as the dust is. A dwarf has a few great ones; a giant,
 * whose gas is all but gone, two to five.
 */

/** How many clouds a kind has, from the least to the most. */
export const CLOUD_COUNT: Record<Kind, readonly [number, number]> = { dwarf: [4, 7], spiral: [14, 22], giant: [2, 5] };
/** How big a cloud is. */
export const CLOUD_LEAST = 260;
export const CLOUD_MOST = 900;
/** Of every hundred clouds: this many lit, then blue, then dark (the rest). */
export const SHARES = { lit: 0.55, blue: 0.8 };

/** The colours a cloud may have, from its edge in to its heart: dyes, and turns of the colour wheel for RAINBOW. */
type Dress = { inks: Cloud['inks']; hues: Cloud['hues'] };
const ROSE: readonly Dress[] = [
  { inks: ['orchid', 'brilliant-pink', 'salmon'], hues: [0.8, 0.91, 1.0] },
  { inks: ['rose', 'brilliant-pink', 'candy'], hues: [0.96, 0.9, 0.84] },
  { inks: ['deep-red', 'coral', 'daffodil'], hues: [0.97, 1.03, 1.12] },
  { inks: ['royal-blue', 'orchid', 'salmon'], hues: [0.68, 0.82, 0.96] },
  { inks: ['brilliant-pink', 'tangerine', 'vellum'], hues: [0.92, 1.01, 1.09] },
];
const BLUE: readonly Dress[] = [
  { inks: ['royal-blue', 'light-blue', 'white'], hues: [0.66, 0.58, 0.52] },
  { inks: ['royal-blue', 'mint', 'vellum'], hues: [0.62, 0.48, 0.4] },
  { inks: ['orchid', 'light-blue', 'mint'], hues: [0.76, 0.62, 0.5] },
];
const DARK: Dress = { inks: ['deep-red', 'deep-red', 'deep-red'], hues: [0.02, 0.02, 0.02] };

/** A cloud's shape: a heap, a long veil, a shell round its stars, or two wings. */
type Form = 'heap' | 'veil' | 'shell' | 'wings';

/** Galaxy `seed`'s clouds. `radius`: its radius as built. */
export function makeClouds(kind: Kind, seed: number, radius: number): Cloud[] {
  cloudNoise();
  const random = seeded((seed ^ 0x4e6b1d73) >>> 0);
  const normal = (): number => {
    const u = Math.max(1e-9, random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2);
  };
  const between = (from: number, to: number): number => from + random() * (to - from);
  const g = radius / RADIUS[kind];
  const arms = armsOf(kind, seed);
  const [least, most] = CLOUD_COUNT[kind];
  const count = least + Math.floor(random() * (most - least + 1));
  const lit = Math.round(count * SHARES.lit);
  const bluish = Math.max(kind === 'giant' ? 0 : 1, Math.round(count * SHARES.blue) - lit);
  const kinds: CloudKind[] = Array.from({ length: count }, (_, n) => (n < lit ? 'lit' : n < lit + bluish ? 'blue' : 'dark'));
  for (let n = kinds.length - 1; n > 0; n -= 1) {
    const k = Math.floor(random() * (n + 1));
    [kinds[n], kinds[k]] = [kinds[k], kinds[n]];
  }
  // A dwarf's heaps are `layout.ts`'s own: its first draws, from the layout's seed.
  const heaps = ((): Array<[number, number]> => {
    if (kind !== 'dwarf') return [];
    const lay = seeded((seed ^ 0x51ed270b) >>> 0);
    if (lay() < 0.4) return [[0, 0]];
    const turn = lay() * Math.PI * 2;
    return [
      [Math.cos(turn) * 340, Math.sin(turn) * 340],
      [-Math.cos(turn) * 340, -Math.sin(turn) * 340],
    ];
  })();

  const clouds: Cloud[] = [];
  for (let n = 0; n < count; n += 1) {
    const what = kinds[n];
    let [x, y, z] = [0, 0, 0];
    // Which way it is drawn out: along its arm.
    let along = random() * Math.PI * 2;
    if (kind === 'spiral') {
      // One after another down each arm, so every stretch of it has some.
      const arm = n % arms.arms;
      const way = 0.3 + 0.65 * ((Math.floor(n / arms.arms) + random()) / Math.ceil(count / arms.arms));
      const r = Math.min(0.95, way) * radius;
      const stray = random() < 0.07 ? normal() * 0.3 : Math.max(-0.14, Math.min(0.14, normal() * 0.06));
      // A dark one lies just inside its arm, where the dust is, before the lit ones behind it.
      const turn = armAngle(arms, arm, r, g) + stray + (what === 'dark' ? 0.06 : 0);
      [x, y, z] = [Math.cos(turn) * r, between(-60, 60), Math.sin(turn) * r];
      along = turn + Math.PI / 2 - (arms.pitch * Math.PI) / 180;
    } else if (kind === 'dwarf') {
      const [hx, hz] = heaps[n % heaps.length];
      const turn = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * (heaps.length === 1 ? 640 : 420) * g;
      [x, y, z] = [hx * g + Math.cos(turn) * r, normal() * 110, hz * g + Math.sin(turn) * r];
    } else {
      const turn = random() * Math.PI * 2;
      const r = radius * between(0.35, 0.85);
      [x, y, z] = [Math.cos(turn) * r, normal() * 260, Math.sin(turn) * r];
    }
    // Most are middling; the first two, and all of a dwarf's and a giant's, are great.
    const great = kind !== 'spiral' || (what !== 'dark' && n < 6);
    const r = great ? between(600, CLOUD_MOST) * (kind === 'dwarf' ? 0.85 : 1) : CLOUD_LEAST + (620 - CLOUD_LEAST) * random();
    const pick = random();
    const form: Form = what === 'dark' ? (pick < 0.6 ? 'veil' : 'heap') : pick < 0.45 ? 'heap' : pick < 0.72 ? 'veil' : pick < 0.88 ? 'shell' : 'wings';
    const dress = what === 'dark' ? DARK : what === 'blue' ? BLUE[Math.floor(random() * BLUE.length)] : ROSE[Math.floor(random() * ROSE.length)];
    clouds.push(shaped(what, form, x, y, z, r, along, dress, random, normal));
  }
  return clouds;
}

/** One cloud in its shape: five to nine lobes, each 0.35 to 0.7 of its size, set within 0.6 of it. */
function shaped(kind: CloudKind, form: Form, x: number, y: number, z: number, r: number, along: number, dress: Dress, random: () => number, normal: () => number): Cloud {
  const count = 5 + Math.floor(random() * 5);
  const lobes = new Float32Array(count * 4);
  const [ax, az] = [Math.cos(along), Math.sin(along)];
  // Tipped out of the disc a little, so no two lie the same way.
  const tip = normal() * 0.35;
  const bend = (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.3);
  let reach = 0;
  for (let n = 0; n < count; n += 1) {
    const k = count === 1 ? 0 : (n / (count - 1)) * 2 - 1;
    // Along its length, out to its side, up: within 0.6.
    let l = 0;
    let s = 0;
    let u = 0;
    let size = 0.35 + random() * 0.35;
    if (form === 'veil') {
      l = k * 0.58;
      s = bend * (1 - k * k) - bend * 0.5 + normal() * 0.04;
      u = k * tip * 0.6 + normal() * 0.06;
      size = 0.35 + 0.13 * (1 - k * k) * random();
    } else if (form === 'shell') {
      const turn = (n / count) * Math.PI * 2 + random() * 0.5;
      l = Math.cos(turn) * 0.56;
      s = Math.sin(turn) * 0.56 * Math.cos(tip + 0.9);
      u = Math.sin(turn) * 0.56 * Math.sin(tip + 0.9);
      size = 0.35 + 0.07 * random();
    } else if (form === 'wings') {
      const side = n % 2 === 0 ? 1 : -1;
      const out = 0.18 + 0.4 * (Math.floor(n / 2) / Math.max(1, Math.ceil(count / 2) - 1));
      l = side * out * Math.cos(tip);
      u = side * out * Math.sin(tip) + normal() * 0.05;
      s = normal() * 0.1;
      size = 0.35 + 0.25 * out;
    } else {
      const turn = random() * Math.PI * 2;
      const out = 0.56 * Math.sqrt(random());
      l = Math.cos(turn) * out;
      s = Math.sin(turn) * out * 0.7;
      u = normal() * 0.14;
    }
    const off = Math.hypot(l, s, u);
    const hold = off > 0.6 ? 0.6 / off : 1;
    [l, s, u] = [l * hold * r, s * hold * r, u * hold * r];
    lobes[n * 4] = ax * l - az * s;
    lobes[n * 4 + 1] = u;
    lobes[n * 4 + 2] = az * l + ax * s;
    lobes[n * 4 + 3] = Math.max(0.35, Math.min(0.7, size)) * r;
    reach = Math.max(reach, Math.hypot(l, s, u) + lobes[n * 4 + 3]);
  }
  // Its newborn stars: in the middle of a shell or wings, in one of a heap's or a veil's lobes.
  const home = form === 'shell' || form === 'wings' ? -1 : Math.floor(random() * count);
  const hot = home < 0 ? { x: 0, y: 0, z: 0 } : { x: lobes[home * 4] * 0.8, y: lobes[home * 4 + 1] * 0.8 + 0.12 * r, z: lobes[home * 4 + 2] * 0.8 };
  const newborn = kind === 'dark' ? 0 : 9 + Math.floor(random() * 16);
  const stars = new Float32Array(newborn * 4);
  for (let n = 0; n < newborn; n += 1) {
    const spread = r * (n < newborn * 0.6 ? 0.07 : 0.3);
    stars[n * 4] = hot.x + normal() * spread;
    stars[n * 4 + 1] = hot.y + normal() * spread * 0.7;
    stars[n * 4 + 2] = hot.z + normal() * spread;
    stars[n * 4 + 3] = random();
  }
  return { kind, x, y, z, r, reach, lobes, hot, stars, inks: dress.inks, hues: dress.hues, at: { x: random(), y: random(), z: random() }, fine: 0.42 + random() * 0.2 };
}
