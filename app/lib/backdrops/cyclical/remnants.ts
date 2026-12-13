import type { Cloud } from '../starfieldplus/nebulae';
import { FADING_TO, stageInto, YEARS_PER_CYCLE, type Fate, type Place } from './fate';

/**
 * LIVING SKY, parked item "Shell remnants round dead suns, and a ring round a white dwarf": the gas a dead sun leaves, as CLOUD
 * RECORDS of the shape `starfieldplus/nebulae.ts` already draws (`Cloud`, the same as `clouds.ts` makes), so the existing gas
 * drawing renders them and nothing is drawn here (a shell is gas density, not a picture).
 *
 *   remnantsOf(galaxy, f) -> readonly Cloud[]
 *
 * HOW A SUN'S DEATH AND KIND ARE KNOWN (the code today; there is no sun-death model beyond these two): `fate.ts` reads a dot's
 * rails fate (`ignite`, `tau`, `swallow`, shares of the cycle) at the moment `f` into a stage, and a sun is DEAD at the stage
 * `spent` (one whole burn time `tau` after ignition; `swallowed` suns are in a black hole and leave nothing to see). Its KIND is its
 * mass (`variety.ts`'s `sunRadiusOf(mass)` reads the same mass, in suns): from `MASSIVE` up it ends as a neutron star or a hole
 * (a supernova's shell only); under it, as a white dwarf (a shell, and a small ring round the dwarf, as a planetary nebula has).
 *
 * Rules, each held by `Temp/check-cyclical-remnants.cjs`:
 * - only dead suns have a shell; a white dwarf's ring is smaller than its shell; a massive sun's remnant has no ring;
 * - a shell GROWS with the time since death (`SHELL`: from `startShare` to `endShare` of the galaxy's radius, easing with
 *   `growYears`) and FADES (`strength` falls as `exp(-years / fadeYears)`; under `goneBelow` the record is dropped);
 * - pure and seeded: the same galaxy and `f` give the same list; no clock, no random, no engine; inputs are never written;
 * - every record is valid for `field.ts` and `nebulae.ts`: finite numbers, `r` and `reach` over 0, the middle inside the galaxy;
 * - the count is bounded (`MOST_RECORDS`; the freshest, brightest shells win a crowded galaxy).
 *
 * Allocation: the records for one galaxy are built once per `f` STEP (1/2048 of the cycle, about 49 million years: `f` is snapped
 * down to it), cached on the galaxy object, so a frame at the same step is a lookup and a shell grows in steps too small to see.
 * The returned list is kept: do not write it.
 */

/** A sun as this reads it: its place (galaxy units, as `layout.ts`), its mass in suns, and its rails fate. */
export type RemnantSun = { x: number; y: number; z: number; mass: number; fate: Fate };
/** A galaxy as this reads it. `kind` only changes what "inside" is (a giant is round). */
export type RemnantGalaxy = { kind: 'dwarf' | 'spiral' | 'giant'; seed: number; radius: number; suns: readonly RemnantSun[] };

export const REMNANTS = {
  /** From this mass (in suns) a sun ends massive (a shell and no ring); under it, a white dwarf. */
  massive: 8,
  /** A shell's radius as shares of the galaxy's radius: at death, and at last (the size it grows toward). */
  shell: { startShare: 0.004, endShare: 0.06 },
  /** Years for a shell to grow most of the way (it is `1 - exp(-years / growYears)` of the way), and for its strength to fall to 1/e. */
  growYears: 3e9,
  fadeYears: 6e9,
  /** Under this strength a record is dropped. */
  goneBelow: 0.05,
  /** A white dwarf's ring: its share of its own shell's radius (always under 1), and its strength against the shell's. */
  ringShare: 0.3,
  ringStrength: 0.9,
  /** A white dwarf's shell is fainter than a supernova's. */
  dwarfShellStrength: 0.7,
  /** The most records one galaxy gives (a ring is one). */
  mostRecords: 48,
  /** `f` is snapped down to a multiple of 1/steps. */
  steps: 2048,
  /** How far out a sun's middle may be and still count as inside: shares of the radius (as the stars' edge in `field.ts`). */
  inside: 1.05,
  /** Lobes of a shell (round the sun) and of a ring. */
  lobes: 8,
} as const;

/** Inks for the two shapes: from the ragged edge in to the heart (`clouds.ts`'s dyes). */
const SHELL_INKS: Cloud['inks'] = ['rose', 'brilliant-pink', 'salmon'];
const SHELL_HUES: Cloud['hues'] = [0.96, 0.9, 0.84];
const RING_INKS: Cloud['inks'] = ['royal-blue', 'light-blue', 'white'];
const RING_HUES: Cloud['hues'] = [0.66, 0.58, 0.52];

/** A small seeded stream (no `Math.random`): the same numbers for the same seed. */
function streamOf(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One round remnant cloud of radius `r` at (x, y, z): lobes on a sphere (a shell) or on the sun's plane (a ring). */
function roundCloud(round: 'shell' | 'ring', x: number, y: number, z: number, r: number, strength: number, random: () => number): Cloud {
  const n = REMNANTS.lobes;
  const lobes = new Float32Array(n * 4);
  const turn0 = random() * Math.PI * 2;
  const tip = (random() - 0.5) * 1.2;
  let reach = 0;
  for (let k = 0; k < n; k += 1) {
    const turn = turn0 + (k / n) * Math.PI * 2;
    const l = Math.cos(turn) * 0.56 * r;
    const s = Math.sin(turn) * 0.56 * r * (round === 'shell' ? Math.cos(tip + 0.9) : 1);
    const u = round === 'shell' ? Math.sin(turn) * 0.56 * r * Math.sin(tip + 0.9) : 0;
    const size = (0.35 + 0.07 * random()) * r;
    lobes[k * 4] = l;
    lobes[k * 4 + 1] = u;
    lobes[k * 4 + 2] = s;
    lobes[k * 4 + 3] = size;
    reach = Math.max(reach, Math.hypot(l, s, u) + size);
  }
  // No newborn stars: a dead sun's gas is lit by what is left, not by new ones.
  const stars = new Float32Array(0);
  const ink = round === 'shell';
  return {
    kind: 'lit',
    x,
    y,
    z,
    r,
    reach,
    lobes,
    hot: { x: 0, y: 0, z: 0 },
    stars,
    inks: ink ? SHELL_INKS : RING_INKS,
    hues: ink ? SHELL_HUES : RING_HUES,
    at: { x: random(), y: random(), z: random() },
    fine: 0.42 + random() * 0.2,
    strength,
  };
}

/** What one dead sun's remnant is at `years` since death: its shell radius and strength, or null when it has faded away. */
export function shellOf(radius: number, years: number): { r: number; strength: number } | null {
  if (!(years >= 0) || !(radius > 0)) return null;
  const strength = Math.exp(-years / REMNANTS.fadeYears);
  if (!(strength >= REMNANTS.goneBelow)) return null;
  const { startShare, endShare } = REMNANTS.shell;
  const r = radius * (startShare + (endShare - startShare) * (1 - Math.exp(-years / REMNANTS.growYears)));
  return r > 0 && Number.isFinite(r) ? { r, strength } : null;
}

const KEPT = new WeakMap<object, Map<number, readonly Cloud[]>>();
const SCRATCH: Place = { stage: 'unlit', age: 0, years: 0 };

/** `f` as a step number: NaN reads as 0, and f is held to 0..1. */
const stepOf = (f: number): number => {
  const v = f !== f ? 0 : f < 0 ? 0 : f > 1 ? 1 : f;
  return Math.floor(v * REMNANTS.steps);
};

function build(galaxy: RemnantGalaxy, step: number): Cloud[] {
  const f = step / REMNANTS.steps;
  const R = galaxy.radius;
  if (!(R > 0) || !Number.isFinite(R)) return [];
  type Found = { index: number; sun: RemnantSun; r: number; strength: number; dwarf: boolean };
  const found: Found[] = [];
  for (let i = 0; i < galaxy.suns.length; i += 1) {
    const sun = galaxy.suns[i];
    if (!sun || !Number.isFinite(sun.x) || !Number.isFinite(sun.y) || !Number.isFinite(sun.z)) continue;
    const away = galaxy.kind === 'giant' ? Math.hypot(sun.x, sun.y, sun.z) : Math.hypot(sun.x, sun.z);
    if (away > REMNANTS.inside * R) continue;
    const fate = sun.fate;
    if (!fate || !Number.isFinite(fate.ignite) || !(fate.tau > 0)) continue;
    stageInto(SCRATCH, fate, f);
    if (SCRATCH.stage !== 'spent') continue;
    // Years since it went out: the burn's whole time `tau` after ignition is when it died.
    const years = (f - (fate.ignite + FADING_TO * fate.tau)) * YEARS_PER_CYCLE;
    const shell = shellOf(R, years);
    if (!shell) continue;
    const dwarf = !(sun.mass >= REMNANTS.massive);
    found.push({ index: i, sun, r: shell.r, strength: shell.strength * (dwarf ? REMNANTS.dwarfShellStrength : 1), dwarf });
  }
  // A crowded galaxy keeps the brightest (freshest) first; ties by place in the list, so the answer never depends on luck.
  found.sort((a, b) => b.strength - a.strength || a.index - b.index);
  const out: Cloud[] = [];
  for (const d of found) {
    const need = d.dwarf ? 2 : 1;
    if (out.length + need > REMNANTS.mostRecords) continue;
    const random = streamOf(((galaxy.seed ^ 0x3c6ef372) + Math.imul(d.index + 1, 0x9e3779b1)) >>> 0);
    out.push(roundCloud('shell', d.sun.x, d.sun.y, d.sun.z, d.r, d.strength, random));
    if (d.dwarf) out.push(roundCloud('ring', d.sun.x, d.sun.y, d.sun.z, d.r * REMNANTS.ringShare, d.strength * REMNANTS.ringStrength, random));
  }
  return out;
}

/** The remnant clouds of `galaxy` at the moment `f` of the cycle. Pure and cached (see the top); never writes `galaxy`. */
export function remnantsOf(galaxy: RemnantGalaxy, f: number): readonly Cloud[] {
  const step = stepOf(f);
  let per = KEPT.get(galaxy);
  if (!per) {
    per = new Map();
    KEPT.set(galaxy, per);
  }
  let list = per.get(step);
  if (!list) {
    if (per.size >= 8) per.delete(per.keys().next().value as number);
    list = build(galaxy, step);
    per.set(step, list);
  }
  return list;
}
