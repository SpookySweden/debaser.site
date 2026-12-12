/**
 * LIVING SKY part 6, LIGHT IN THE GAS (`LIVING-SKY.md`): the suns that light a cloud, and a nova passing through one. A cloud with
 * three suns in it is three colours, each patch round its own sun, blending between; wisps near a sun are that sun's colour. A
 * nova inside gas: a thin ring of near-white runs out through the cloud, bright threads flashing as it passes; the gas round the
 * star then glows in the nova's colour and fades over a minute.
 *
 * This file is the ARITHMETIC of both, pure (no clock, no Math.random, no colours, no engine): `pickSuns` chooses the up to four
 * shown suns that light a cloud, `lightAt` says at a sample how much of the ink goes to the suns' and in what shares (the caller
 * mixes its own colours: `mix(base, sum of share x sun colour, amount)`), `novaAt` says at a sample how much a nova's shell
 * brightens it, how white, and how much of the nova's colour the afterglow keeps. `nebulae.ts` (GRAND NEBULAE's file) calls
 * them for each sample of a cloud; `sim.ts`'s nova starts one (`startNova`) and steps them once a picture. Where there is no
 * gas there is nothing to brighten: every number here only multiplies or mixes what the sample already is.
 */

/** Every number the light is made of, in one place (units: the galaxy's own; seconds). */
export const GASLIGHT = {
  /** Suns that light a cloud: the most, how far from its middle one counts (times the cloud's reach), and the reach of one's light: `base + perHeat x heat`. */
  most: 4,
  within: 1.2,
  base: 220,
  perHeat: 300,
  /** The ink goes to a sun's by this x (1 - d / reach)^2; a blue cloud takes half of that, a dark one none. */
  mix: 0.7,
  blue: 0.5,
  /** A nova's shell: radius `speed` x seconds, `thick` across, for `life` seconds; the light times up to `boost`, falling as 1 / (1 + (radius / fall)^2); mixed `white` toward white at its brightest. */
  speed: 260,
  thick: 180,
  life: 9,
  boost: 2.2,
  fall: 600,
  white: 0.6,
  /** After it: samples within `range` keep the nova's colour, `keep` falling to 0 over `fade` seconds (the outer quarter of the range softens, so the edge is no ring). */
  range: 600,
  keep: 0.8,
  fade: 60,
  soft: 0.25,
  /** Shells at once (a third waits for a shell to end), and the novas kept in all (shell and afterglow). */
  atOnce: 2,
  kept: 4,
} as const;

/** Where a cloud is and what it is (`nebulae.ts`'s `Cloud` has these and more). */
export type LightCloud = { kind: 'lit' | 'blue' | 'dark'; x: number; y: number; z: number; reach: number };
/** A sun as `sim.ts` has it: where, and its heat 0 to 1. */
export type LightSun = { readonly x: number; readonly y: number; readonly z: number; readonly heat: number };

/** The suns that light one cloud: up to `most`, each with its place and the reach of its light (the caller keeps one and `pickSuns` fills it). */
export type SunSet = {
  n: number;
  /** Which of the galaxy's suns (its index there). */
  k: Int32Array;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  len: Float32Array;
  /** What a cloud of this kind takes of it: 1, a blue cloud's half, a dark one's none. */
  keeps: number;
};
export const newSunSet = (): SunSet => ({ n: 0, k: new Int32Array(GASLIGHT.most), x: new Float32Array(GASLIGHT.most), y: new Float32Array(GASLIGHT.most), z: new Float32Array(GASLIGHT.most), len: new Float32Array(GASLIGHT.most), keeps: 1 });

const NEAR = new Float64Array(GASLIGHT.most);

/**
 * The shown suns nearest a cloud's middle, within `within` x its reach of it, at most `most`: `shown(k)` says which suns are on
 * (the colour each is drawn in is not 0). Fills and returns `out`. A dark cloud takes none.
 */
export function pickSuns(cloud: LightCloud, suns: readonly LightSun[], shown: (k: number) => boolean, out: SunSet = newSunSet()): SunSet {
  out.n = 0;
  out.keeps = cloud.kind === 'dark' ? 0 : cloud.kind === 'blue' ? GASLIGHT.blue : 1;
  if (out.keeps === 0) return out;
  const most = cloud.reach * GASLIGHT.within;
  const most2 = most * most;
  for (let k = 0; k < suns.length; k += 1) {
    const s = suns[k];
    const d2 = (s.x - cloud.x) ** 2 + (s.y - cloud.y) ** 2 + (s.z - cloud.z) ** 2;
    if (d2 > most2 || !shown(k)) continue;
    // Kept in order of nearness, the farthest dropped when there are more than `most`.
    let at = out.n;
    if (out.n === GASLIGHT.most) {
      if (d2 >= NEAR[at - 1]) continue;
      at -= 1;
    } else out.n += 1;
    while (at > 0 && d2 < NEAR[at - 1]) {
      NEAR[at] = NEAR[at - 1];
      out.k[at] = out.k[at - 1];
      out.x[at] = out.x[at - 1];
      out.y[at] = out.y[at - 1];
      out.z[at] = out.z[at - 1];
      out.len[at] = out.len[at - 1];
      at -= 1;
    }
    NEAR[at] = d2;
    out.k[at] = k;
    out.x[at] = s.x;
    out.y[at] = s.y;
    out.z[at] = s.z;
    out.len[at] = GASLIGHT.base + GASLIGHT.perHeat * s.heat;
  }
  return out;
}

/** What `lightAt` answers: how much of the ink goes to the suns' (0 to 1), and each sun's share of that (summing to 1; all 0 when `amount` is 0). */
export type SunLight = { amount: number; share: Float32Array };
export const newSunLight = (): SunLight => ({ amount: 0, share: new Float32Array(GASLIGHT.most) });

/** At (`px`, `py`, `pz`): how much of its ink goes to the suns' and in what shares. Each sun gives `mix x (1 - d / its reach)^2` (a blue cloud half); they add as light does, never past 1. */
export function lightAt(set: SunSet, px: number, py: number, pz: number, out: SunLight): SunLight {
  let rest = 1;
  let total = 0;
  for (let i = 0; i < set.n; i += 1) {
    const d = Math.hypot(px - set.x[i], py - set.y[i], pz - set.z[i]);
    const w = d >= set.len[i] ? 0 : (1 - d / set.len[i]) ** 2;
    out.share[i] = w;
    total += w;
    rest *= 1 - GASLIGHT.mix * set.keeps * w;
  }
  out.amount = set.n === 0 ? 0 : 1 - rest;
  for (let i = 0; i < GASLIGHT.most; i += 1) out.share[i] = i < set.n && total > 0 ? out.share[i] / total : 0;
  return out;
}

/* ------------------------------------------------------------------ the nova */

/** One nova: where, how old (seconds), and the colour the caller gives its afterglow (a number of its own: this file never looks at it). */
export type Nova = { x: number; y: number; z: number; age: number; colour: number };
export type Novas = {
  /** The novas shell or afterglow is on (at most `kept`), oldest first, and those waiting for a shell to end (a third waits). */
  list: Nova[];
  waiting: Nova[];
};
export const newNovas = (): Novas => ({ list: [], waiting: [] });

/** The shells running now (the novas under `life` seconds old). */
const shelling = (n: Novas): number => n.list.filter((v) => v.age < GASLIGHT.life).length;

/**
 * A star goes nova at (`x`, `y`, `z`). Starts at once when fewer than `atOnce` shells are running; else waits (the oldest waits
 * first; the newest of more than one waiting is let go). With `motion` off there is no shell: it begins as the afterglow.
 */
export function startNova(n: Novas, x: number, y: number, z: number, colour: number, motion: boolean): void {
  const nova: Nova = { x, y, z, age: motion ? 0 : GASLIGHT.life, colour };
  if (!motion || shelling(n) < GASLIGHT.atOnce) {
    n.list.push(nova);
    if (n.list.length > GASLIGHT.kept) n.list.shift();
  } else {
    n.waiting.push(nova);
    if (n.waiting.length > 1) n.waiting.pop();
  }
}

/** One step of `dt` seconds: the novas age and the ended go; a waiting one starts when a shell has room. */
export function stepNovas(n: Novas, dt: number): void {
  for (const v of n.list) v.age += dt;
  for (let i = n.list.length - 1; i >= 0; i -= 1) if (n.list[i].age >= GASLIGHT.life + GASLIGHT.fade) n.list.splice(i, 1);
  while (n.waiting.length > 0 && shelling(n) < GASLIGHT.atOnce) {
    n.list.push(n.waiting.shift()!);
    if (n.list.length > GASLIGHT.kept) n.list.shift();
  }
}

/** Where each shell is now, for the wisps a shell crosses (`wisps.ts`'s `shells`). */
export type Shell = { x: number; y: number; z: number; radius: number; thick: number };
export function shellsOf(n: Novas, out: Shell[] = []): Shell[] {
  out.length = 0;
  for (const v of n.list) if (v.age < GASLIGHT.life) out.push({ x: v.x, y: v.y, z: v.z, radius: GASLIGHT.speed * v.age, thick: GASLIGHT.thick });
  return out;
}

/** What `novaAt` answers for a sample: the light times `boost` (1 or more), how far toward white (0 to `white`), how much of a nova's colour (0 to `keep`) and which nova's (an index into `list`, -1 none). */
export type NovaAt = { boost: number; white: number; glow: number; of: number };
export const newNovaAt = (): NovaAt => ({ boost: 1, white: 0, glow: 0, of: -1 });

/**
 * At (`px`, `py`, `pz`): what the novas do to a sample. In a shell: the light times up to `boost` (a triangle across its thickness,
 * falling as 1 / (1 + (radius / fall)^2)), mixed toward white by `white` x the same. After the shell: within `range` of the star,
 * `keep` of its colour, fading to nothing by `fade` seconds. Several: the brightest shell, the strongest glow.
 */
export function novaAt(n: Novas, px: number, py: number, pz: number, out: NovaAt): NovaAt {
  out.boost = 1;
  out.white = 0;
  out.glow = 0;
  out.of = -1;
  for (let i = 0; i < n.list.length; i += 1) {
    const v = n.list[i];
    const d = Math.hypot(px - v.x, py - v.y, pz - v.z);
    if (v.age < GASLIGHT.life) {
      const radius = GASLIGHT.speed * v.age;
      const across = 1 - Math.abs(d - radius) / (GASLIGHT.thick / 2);
      if (across > 0) {
        const f = across / (1 + (radius / GASLIGHT.fall) ** 2);
        const boost = 1 + (GASLIGHT.boost - 1) * f;
        if (boost > out.boost) {
          out.boost = boost;
          out.white = GASLIGHT.white * f;
        }
      }
    }
    if (v.age >= GASLIGHT.life && d < GASLIGHT.range) {
      const edge = Math.min(1, (1 - d / GASLIGHT.range) / GASLIGHT.soft);
      const glow = GASLIGHT.keep * (1 - (v.age - GASLIGHT.life) / GASLIGHT.fade) * edge;
      if (glow > out.glow) {
        out.glow = glow;
        out.of = i;
      }
    }
  }
  return out;
}
