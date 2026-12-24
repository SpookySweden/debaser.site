import { allOf, type Steps } from '../shared/slices';
import { cloudNoise, cloudNoiseSteps, type Cloud, type CloudKind } from '../starfieldplus/nebulae';
import { seeded } from '../starfieldplus/universe';
import { FIELD, fieldFor, type FieldAt } from './field';
import { armsOf, gulfOf, type Kind } from './layout';

/**
 * CYCLICAL OMEGA's nebulae (OMEGA GRAND part 3; Luke, 2026-12-11: "the nebulae needs to feel fuller"): which clouds a galaxy
 * has, where, how big, what shape and what colours. `starfieldplus/nebulae.ts` draws them. PORTABLE: pure, seeded by the
 * galaxy, no clock, no browser: one galaxy's are the same every time and no two galaxies' are alike.
 *
 * LIVING SKY part 2 (LIVING-SKY.md; Luke, 2026-12-11: "nebula should be a variable controlled by the surroundings, rather than a
 * setting"): they are dealt against the galaxy's FIELD (`field.ts`), not one after another down the arms. Candidate places, anywhere
 * in the disc and seeded, are kept where the field is rich: lit (rose and ember) by its `gas`, dark by its `dust` (where the dust
 * outweighs the gas: the arms' inner edge), blue by its `young` gas beside a lit one already kept. So they bunch on the rich
 * stretches of the arms, a poor stretch has none, between the arms there are hardly any, a dwarf's lie in its smear and a
 * giant, whose gas is all but gone, has a few faint ones at most. HOME reads its field as any spiral does.
 *
 * They are dealt for the galaxy young (all its gas). Each keeps the share of its gas the galaxy must still have for it to be there
 * (`rank`), and how rich its place is (`strength`, 0.35 to 1: how thick and bright it is drawn, and how big it is): as a galaxy
 * ages, `nebulae.ts`'s `cloudsAt` lets them go, the poorest first, and keeps its dust.
 */

/** How many clouds a kind has, from the least to the most, of `CANDIDATES` places tried (more only while under the least). */
export const CLOUD_COUNT: Record<Kind, readonly [number, number]> = { dwarf: [3, 7], spiral: [6, 26], giant: [0, 4] };
export const CANDIDATES = 1000;
/** How big a cloud is. */
export const CLOUD_LEAST = 260;
export const CLOUD_MOST = 900;
/**
 * The dealing: the least gas (or dust, or young gas) a cloud's middle is in, outside a giant (whose gas is all thin, a dwarf half
 * that); how near a lit one a blue one is; a place is kept by a seeded number under (its gas over `full`) to the power `sharp`, so
 * they crowd the richest stretches (gas over `full` always); the field's value that is a full strength (`bright`), and the least
 * strength; the `great` strongest are great; a giant keeps a place by `giant` times its gas (all of it thin). Within `veils` gulfs
 * of a heart every one is a veil along its orbit.
 */
export const DEAL = { least: 0.2, blueNear: 300, full: 0.6, weakest: 0.35, veils: 3, great: 6, sharp: 4, bright: 0.8, giant: 0.25 };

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

/** One place kept: what it is, where, the share of its gas the galaxy must keep for it, how rich its place is. */
type Kept = { what: CloudKind; x: number; y: number; z: number; rank: number; value: number; strength: number };

/** The SKY dial at RICH shows this share more than a galaxy's own clouds. */
export const MORE_SHARE = 0.3;

/**
 * Galaxy `seed`'s clouds. `radius`: its radius as built; `heartR`: its heart's radius (0: none), round which they lie along their
 * orbits.
 */
export function makeClouds(kind: Kind, seed: number, radius: number, heartR = 0): Cloud[] {
  return allOf(cloudSteps(kind, seed, radius, heartR));
}

/** The same, a few at a time (NO HITCH), and the gas's noise with the first. */
export function* cloudSteps(kind: Kind, seed: number, radius: number, heartR = 0): Steps<Cloud[]> {
  yield* cloudNoiseSteps();
  return yield* dealt(kind, seed, seed ^ 0x4e6b1d73, radius, heartR, CLOUD_COUNT[kind], DEAL.great);
}

/**
 * The ones the SKY dial adds past 50 to a galaxy with `have` of its own: `MORE_SHARE` of that, the same field, a stream of their
 * own (so its own are dot for dot what they were), none of them great.
 */
export function makeMoreClouds(kind: Kind, seed: number, radius: number, heartR: number, have: number): Cloud[] {
  return allOf(moreCloudSteps(kind, seed, radius, heartR, have));
}
/** The same, a few at a time (NO HITCH). */
export function* moreCloudSteps(kind: Kind, seed: number, radius: number, heartR: number, have: number): Steps<Cloud[]> {
  const n = Math.ceil(have * MORE_SHARE);
  return n <= 0 ? [] : (yield* dealt(kind, seed, seed ^ 0x2b992ddf, radius, heartR, [n, n], 0)).map((cloud) => ({ ...cloud, extra: true }));
}

function* dealt(kind: Kind, seed: number, stream: number, radius: number, heartR: number, count: readonly [number, number], greatest: number): Steps<Cloud[]> {
  cloudNoise();
  const random = seeded(stream >>> 0);
  const normal = (): number => {
    const u = Math.max(1e-9, random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2);
  };
  const between = (from: number, to: number): number => from + random() * (to - from);
  const arms = armsOf(kind, seed);
  const field = fieldFor(kind, seed, radius, 'young');
  const here: FieldAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const [least, most] = count;
  // Where to look: the whole disc to where its gas ends (a dwarf's smear reaches past its radius).
  const reach = radius * (kind === 'dwarf' ? 1.5 : FIELD.gasEdge);
  const floor = kind === 'giant' ? 0 : kind === 'dwarf' ? DEAL.least / 2 : DEAL.least;
  // (A giant's gas is all thin: kept by `giant` times how thick it is, not sharpened, or it would have none.)
  const keep = (v: number): number => (kind === 'giant' ? v * DEAL.giant : (v / DEAL.full) ** DEAL.sharp);

  const kept: Kept[] = [];
  for (let n = 0; kept.length < most && (n < CANDIDATES || (kept.length < least && n < CANDIDATES * 4)); n += 1) {
    if (n % 200 === 199) yield;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * reach;
    const y = kind === 'spiral' ? between(-60, 60) : normal() * (kind === 'dwarf' ? 110 : 260);
    const [x, z] = [Math.cos(turn) * r, Math.sin(turn) * r];
    const [a, b, c] = [random(), random(), random()];
    const { gas, dust, young } = field.at(x, y, z, here);
    if (gas >= floor && gas > 0 && a < keep(gas)) {
      kept.push({ what: 'lit', x, y, z, rank: 0, value: gas, strength: 0 });
    } else if (dust >= floor && (kind !== 'spiral' || dust > gas) && dust > 0 && b < keep(dust)) {
      kept.push({ what: 'dark', x, y, z, rank: 0, value: dust, strength: 0 });
    } else if (young >= floor && young > 0 && c < keep(young) && kept.some((k) => k.what === 'lit' && Math.hypot(k.x - x, k.y - y, k.z - z) < DEAL.blueNear)) {
      kept.push({ what: 'blue', x, y, z, rank: 0, value: young, strength: 0 });
    }
  }
  // How strong each is: half how rich its place is (the field there, from the least kept to `bright`), half how rich against the
  // galaxy's others (so a galaxy's are never all alike, even where its gas is all much the same).
  const values = kept.map((k) => k.value);
  const [poorest, richest] = [Math.min(...values), Math.max(...values)];
  for (const k of kept) {
    const own = Math.max(0, Math.min(1, (k.value - floor) / (DEAL.bright - floor)));
    const among = richest > poorest ? (k.value - poorest) / (richest - poorest) : 0.5;
    k.strength = DEAL.weakest + (1 - DEAL.weakest) * (0.5 * own + 0.5 * among);
  }
  // As the gas runs down the poorest go first: of its lit ones (and of its blue), the strongest is the last there. The dust stays.
  for (const what of ['lit', 'blue'] as const) {
    const these = kept.filter((k) => k.what === what).sort((p, q) => q.strength - p.strength);
    these.forEach((k, n) => (k.rank = (n + 0.5) / these.length));
  }

  // The strongest lit and blue ones are great (a dwarf's and a giant's all are); the rest grow with their strength.
  const great = new Set(
    kept
      .filter((k) => k.what !== 'dark')
      .sort((p, q) => q.strength - p.strength)
      .slice(0, greatest),
  );
  const gulf = heartR > 0 ? gulfOf(heartR) : 0;
  const clouds: Cloud[] = [];
  yield;
  for (const k of kept) {
    if (clouds.length % 20 === 19) yield;
    const { what, x, y, z } = k;
    const middle = Math.hypot(x, z);
    // Which way it is drawn out: along its arm (round its heart near one).
    const roundHeart = gulf > 0 && middle < DEAL.veils * gulf;
    let along = random() * Math.PI * 2;
    if (kind === 'spiral' || roundHeart) along = Math.atan2(z, x) + Math.PI / 2 - (roundHeart ? 0 : (arms.pitch * Math.PI) / 180);
    const big = kind !== 'spiral' || great.has(k);
    const r = big ? between(600, CLOUD_MOST) * (kind === 'dwarf' ? 0.85 : 1) : CLOUD_LEAST + (620 - CLOUD_LEAST) * ((k.strength - DEAL.weakest) / (1 - DEAL.weakest));
    const pick = random();
    const form: Form = roundHeart ? 'veil' : what === 'dark' ? (pick < 0.6 ? 'veil' : 'heap') : pick < 0.45 ? 'heap' : pick < 0.72 ? 'veil' : pick < 0.88 ? 'shell' : 'wings';
    const dress = what === 'dark' ? DARK : what === 'blue' ? BLUE[Math.floor(random() * BLUE.length)] : ROSE[Math.floor(random() * ROSE.length)];
    clouds.push({ ...shaped(what, form, x, y, z, r, along, dress, random, normal), strength: k.strength, rank: k.rank });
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
