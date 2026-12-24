import { fieldFor } from './field';
import { gasShares } from './field';
import { RADIUS, type Kind } from './layout';
import type { Stage } from './phase-layer';

/**
 * GAS DRAW (LIVING SKY, parked item "The web's own haze taking each galaxy's gas (a gas-rich galaxy's dot bluer from afar)"):
 * one number, how gassy a galaxy is, 0 to 1, for the colour of its dot in the web seen from afar. It agrees with what
 * `field.ts` shows up close: the number is the mean of the field's own gas over the galaxy's volume (young), times how
 * much of that gas the galaxy has left at `f` of its life (field.ts's `gasShares`), so a galaxy that looks gassy from afar
 * IS gassy inside, and one that has burnt its gas away fades smoothly.
 *
 *   gassinessOf(kind, seed, f) -> 0..1
 *
 * `f` is the galaxy's age along its lit life, 0 (young) to 1 (spent), as `fate.ts` gives it (young to 0.25, burning to 0.6,
 * fading to 1). It is continuous: the share eases between stages, so a dot never pops at a stage's turn. An odd `f` (NaN,
 * negative, over 1, Infinity) reads as the nearest end (NaN as 0). Not read: `unlit` and `swallowed` (the caller shows no
 * dot's gas for those; `swallowed` has none, `unlit` is read as young).
 *
 * PURE: no DOM, no clock, no random, no engine; inputs never changed. The one-time cost per (kind, seed) is a sample of the
 * field (`SAMPLES` points, a few ms at most); it is then kept (`KEPT`, at most `MOST_KEPT` galaxies, oldest dropped), and
 * every later call is a lookup and a line of arithmetic (nanoseconds: the check measures it).
 *
 * The call site: `const gas = gassinessOf(spec.kind, seed, age)`; the web's haze colour mixes toward the gas hue by `gas`.
 * Warm it with `gassinessOf(kind, seed, 0)` when a galaxy first enters the web if a first-call stall matters.
 */
export const GAS_DRAW = {
  /** Points in the volume sample (a golden-angle spiral through the disc and up and down, fixed: no random). */
  samples: 1200,
  /** How far out (shares of the radius) and up (units, at scale 1) the sample reaches. */
  reach: 1.15,
  height: 300,
  /** The mean young gas that reads as 0.63 of the way to full (1 - 1/e): the number's curve is `1 - exp(-mean / this)`. */
  ref: 0.03,
} as const;

/** How many galaxies' samples are kept. */
export const MOST_KEPT = 4096;

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const STAGE_OF = (f: number): Stage => (f < 0.25 ? 'young' : f < 0.6 ? 'burning' : f < 1 ? 'fading' : 'spent');

/** The mean gas the field has over the galaxy's volume, young (all its gas): the one place this module reads field.ts. */
export function meanGasOf(kind: Kind, seed: number, samples: number = GAS_DRAW.samples): number {
  const R = RADIUS[kind];
  const field = fieldFor(kind, seed, R, 'young');
  const out = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  let sum = 0;
  for (let n = 0; n < samples; n += 1) {
    const r = R * GAS_DRAW.reach * Math.sqrt((n + 0.5) / samples);
    const th = n * GOLDEN;
    // Height: a second, unrelated golden walk, up and down.
    const y = (((n * 0.6180339887) % 1) * 2 - 1) * GAS_DRAW.height;
    sum += field.at(r * Math.cos(th), y, r * Math.sin(th), out).gas;
  }
  return sum / samples;
}

/** Per kind: seed -> the young mean gas squeezed to 0..1 (kept). */
const KEPT: Record<Kind, Map<number, number>> = { spiral: new Map(), dwarf: new Map(), giant: new Map() };

/** How gassy a galaxy is, 0 to 1: a galaxy of `kind` and `seed` at `f` of its life (0 young .. 1 spent). Pure; cached; smooth in `f`. */
export function gassinessOf(kind: Kind, seed: number, f: number): number {
  const kept = KEPT[kind];
  if (kept === undefined) return 0;
  let base = kept.get(seed);
  if (base === undefined) {
    if (kept.size >= MOST_KEPT) kept.delete(kept.keys().next().value as number);
    base = 1 - Math.exp(-meanGasOf(kind, seed) / GAS_DRAW.ref);
    kept.set(seed, base);
  }
  const age = Number.isFinite(f) ? (f < 0 ? 0 : f > 1 ? 1 : f) : f > 0 ? 1 : 0;
  const share = gasShares(STAGE_OF(age), age).gas;
  const v = base * share;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
