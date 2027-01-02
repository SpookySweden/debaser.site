/**
 * GALAXIES THAT LIVE, from among its suns: a galaxy's field (`field.ts`) as its life has made it by now (`form.ts`). Its sky, its far stars and the suns one goes by all ask this one field, so they all have the
 * same shape: a small untidy one has no band across its sky but a few bright heaps, and an old one's band is even. Where its suns stand never changes: only how much light there is.
 */
import { FIELD, fieldFor, type Field, type FieldAsked, type FieldAt } from './field';
import { lumpsOf, type Form } from './form-look';
import type { Kind } from './layout';
import type { Stage } from './phase-layer';

/** A form in the steps a sky is made anew at: far fewer than a picture's, for one takes a second of a helper's time. */
const STEPS = { size: 6, rag: 6, arms: 3, round: 3 } as const;
export const skyStep = ({ size, rag, arms, round }: Form): Form => ({ size: Math.round(size * STEPS.size) / STEPS.size, rag: Math.round(rag * STEPS.rag) / STEPS.rag, arms: Math.round(arms * STEPS.arms) / STEPS.arms, round: Math.round(round * STEPS.round) / STEPS.round });
const isWhole = ({ size, rag, arms, round }: Form): boolean => size === 1 && rag === 0 && arms === 1 && round === 0;
/** How thick a lump is in suns, gas, dust and young gas, at its middle; and how high it stands, in the galaxy's radii. */
const LUMP = { stars: 0.75, gas: 0.8, dust: 0.3, young: 0.8, high: 0.1 };
/** What an even disc has of all there is between an arm's line and the gap beside it. */
const EVEN = 0.45;

function formed(field: Field, form: Form): Field {
  const { size, arms, round } = form;
  // (A dwarf is lumps as it is: it only grows.)
  const rag = field.kind === 'dwarf' ? 0 : form.rag;
  const R = field.radius;
  const lumps = rag > 0 ? lumpsOf(field.seed, rag) : [];
  const even = field.kind === 'spiral' ? Math.max(1 - arms, round) : 0;
  const at = (x: number, y: number, z: number, out?: FieldAt, only?: FieldAsked): FieldAt => {
    // (Its height is a disc's from the first: it is its width that grows.)
    const o = field.at(x / size, y, z / size, out, only);
    // (A short read says nothing of the arms.)
    if (even > 0 && only === undefined && o.arm > 0) {
      const flat = 1 - even * (1 - EVEN) * Math.min(1, o.arm);
      o.gas *= flat;
      o.young *= flat;
      o.dust *= flat;
    }
    if (rag <= 0) return o;
    let thick = 0;
    for (const lump of lumps) {
      const d = ((x / size / R - lump.x) ** 2 + (z / size / R - lump.y) ** 2) / (1.5 * lump.wide * lump.wide) + (y / R / LUMP.high) ** 2;
      if (d < 8) thick += lump.much * Math.exp(-d);
    }
    thick = Math.min(1, thick);
    o.gas += (Math.min(1, LUMP.gas * thick + 0.3 * o.gas) - o.gas) * rag;
    if (only === 'gas') return o;
    o.stars += (Math.min(1, LUMP.stars * thick + 0.08 * o.stars) - o.stars) * rag;
    o.young += (Math.min(1, LUMP.young * thick) - o.young) * rag;
    o.dust += (LUMP.dust * thick - o.dust) * rag;
    return o;
  };
  return { ...field, at, form, gasMost: rag > 0 ? 1 : field.gasMost };
}

/** One per galaxy and step, kept: whoever asks again has the same one, and a sky knows its own by it. */
const KEPT = new Map<string, Field>();
export function formedField(kind: Kind, seed: number, radius: number, stage: Stage, form: Form | null | undefined): Field {
  const field = fieldFor(kind, seed, radius, stage);
  if (form === null || form === undefined) return field;
  const step = skyStep(form);
  if (isWhole(step) || (kind === 'giant' && step.rag === 0)) return field;
  const key = `${kind}|${seed}|${radius}|${stage}|${step.size}|${step.rag}|${step.arms}|${step.round}`;
  let f = KEPT.get(key);
  if (f === undefined) {
    if (KEPT.size >= 32) KEPT.delete(KEPT.keys().next().value as string);
    KEPT.set(key, (f = formed(field, step)));
  }
  return f;
}

/**
 * Of a galaxy's own grains (the suns one flies among), those that are lit by now: a bit for each, by its place and a luck of its own, so the same ones for everybody and none that comes and goes. Kept for the last one asked
 * (some milliseconds, when its shape goes on a step: by how its suns thin out with the way from its middle, not by a read of its field for each of forty thousand).
 */
const LAST = { of: null as Float32Array | null, key: '', bits: new Uint32Array(0) };
export function bornGrains(grains: { readonly n: number; readonly x: Float32Array; readonly z: Float32Array }, kind: Kind, seed: number, radius: number, form: Form): Uint32Array | null {
  const step = skyStep(form);
  const rag = kind === 'dwarf' ? 0 : step.rag;
  if (step.size === 1 && rag === 0) return null;
  const key = `${step.size}|${rag}`;
  if (LAST.of === grains.x && LAST.key === key) return LAST.bits;
  const bits = new Uint32Array((grains.n + 31) >> 5);
  const lumps = rag > 0 ? lumpsOf(seed, rag) : [];
  const falls = (1 / step.size - 1) / (kind === 'giant' ? FIELD.giantScale : FIELD.starsScale);
  for (let n = 0; n < grains.n; n += 1) {
    const [x, z] = [grains.x[n] / radius, grains.z[n] / radius];
    let is = Math.exp(-falls * Math.sqrt(x * x + z * z));
    if (rag > 0) {
      let thick = 0.05 * is;
      for (const lump of lumps) {
        const d = ((x / step.size - lump.x) ** 2 + (z / step.size - lump.y) ** 2) / (1.5 * lump.wide * lump.wide);
        if (d < 6) thick += lump.much * Math.exp(-d);
      }
      is += (Math.min(1, thick) - is) * rag;
    }
    if (is > ((Math.imul(n + 1, 0x9e3779b1) >>> 12) & 0xfffff) / 0xfffff) bits[n >> 5] |= 1 << (n & 31);
  }
  Object.assign(LAST, { of: grains.x, key, bits });
  return bits;
}
